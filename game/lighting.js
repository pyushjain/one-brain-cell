import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Keep direct light and the sky separate. A cool fill keeps shadowed details
// legible, while the dressing and sunlight change with the time of day.
const lightByScene = [
  [0xffe4cd, 0xcbe1ff, 2.55], // sunrise
  [0xffefd7, 0xcde4ff, 2.45],
  [0xffeed8, 0xcde4ff, 2.45],
  [0xfff5e9, 0xd5e9ff, 2.55], // noon
  [0xffd0a0, 0xc8ddff, 2.55],
  [0xb2baff, 0xc9c9ff, 1.78], // moonlight
]

export function addRim(root) {
  const seen = new Set()
  root.traverse(mesh => {
    const mat = mesh.material
    if (!mat?.isMeshStandardMaterial || seen.has(mat) || mat.transparent) return
    seen.add(mat)
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + ':rim'
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float kick = max(dot(normal, vec3(-.72, .69, 0.0)), 0.0);
        outgoingLight += .11 * diffuseColor.rgb + edge * edge * kick *
          (vec3(.21, .15, .10) + .42 * diffuseColor.rgb);
        #include <opaque_fragment>
      `)
    }
  })
}

export function createLighting(renderer, scene) {
  const sun = new THREE.DirectionalLight()
  const sky = new THREE.HemisphereLight(0xffffff, 0xcebaff)
  scene.add(sun, sky)
  sun.position.set(-6, 10, 5)
  const shadow = sun.shadow
  Object.assign(shadow.camera, {left:-10, right:10, top:10, bottom:-10, near:1, far:27})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias = .026
  shadow.bias = -.00026
  shadow.intensity = .89

  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.075
  const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
  let probe, post

  function setQuality(options) {
    if (shadow.mapSize.width !== options.shadow) {
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.setScalar(options.shadow)
      shadow.radius = options.shadow * .00265
    }
    renderer.shadowMap.enabled = sun.castShadow = !!options.shadow
    if (hdr && options.environment && !probe) {
      const studio = new RoomEnvironment()
      const pmrem = new THREE.PMREMGenerator(renderer)
      probe = pmrem.fromScene(studio, 0, .1, 100, {size:64})
      studio.dispose()
      pmrem.dispose()
    }
    scene.environment = options.environment && probe ? probe.texture : null
    scene.environmentIntensity = .115
    sky.intensity = scene.environment ? 1.21 : 1.68
    if (hdr && options.post && !post) post = ultraPass(renderer)
    if (!options.post && post) {
      post.dispose()
      post = null
    }
  }
  return {
    setQuality,
    setStage(stage) {
      const [key, fill, intensity] = lightByScene[stage] || lightByScene[0]
      sun.color.setHex(key)
      sun.intensity = intensity
      sky.color.setHex(fill)
    },
    render(camera) {
      if (post) post.render(scene, camera)
      else renderer.render(scene, camera)
    },
    dispose() {
      shadow.dispose()
      probe?.dispose()
      post?.dispose()
    },
  }
}

// Ultra shares one linear HDR frame and its depth. Avoid a normal pre-pass
// and a second traversal of the room. Only bright highlights feed the glow.
function ultraPass(renderer) {
  const gl = renderer.getContext()
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const frame = new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType, depthTexture:new THREE.DepthTexture(1,1),
    samples:samples?.length ? Math.min(2, samples[0]) : 0
  })
  const glow = new THREE.WebGLRenderTarget(1,1,{depthBuffer:false})
  const size = new THREE.Vector2()
  const uniforms = {
    image:{value:frame.texture}, depth:{value:frame.depthTexture}, bright:{value:glow.texture},
    pixel:{value:new THREE.Vector2()}, clip:{value:new THREE.Vector2()}
  }
  const vertexShader = `
    varying vec2 coord;
    void main() {
      coord = uv;
      gl_Position = vec4(position.xy, 0., 1.);
    }
  `
  function material(fragmentShader) {
    return new THREE.ShaderMaterial({uniforms, vertexShader, fragmentShader, depthWrite:false, depthTest:false})
  }
  const highlights = material(`
    uniform sampler2D image;
    uniform vec2 pixel;
    varying vec2 coord;
    vec3 highlight(vec2 offset) {
      vec3 c = texture2D(image, coord + pixel * offset).rgb;
      return c * smoothstep(1.6, 2.5, max(c.r, max(c.g,c.b)));
    }
    void main() {
      gl_FragColor = vec4(.25 * (
        highlight(vec2(-1.,-1.)) + highlight(vec2(1.,-1.)) +
        highlight(vec2(-1., 1.)) + highlight(vec2(1., 1.))
      ),1.);
    }
  `)
  const composite = material(`
    uniform sampler2D image, depth, bright;
    uniform vec2 pixel, clip;
    varying vec2 coord;
    float distanceAt(vec2 offset) {
      float z = texture2D(depth, coord + offset * pixel).r;
      return clip.x * clip.y / (clip.y - z * (clip.y - clip.x));
    }
    // Opposing directions cancel a planar depth slope. Reject samples beyond
    // the local contact radius to avoid halos around silhouettes.
    float occlusion(float center, vec2 axis) {
      vec2 delta = center - vec2(distanceAt(axis), distanceAt(-axis));
      float range = max(abs(delta.x), abs(delta.y));
      return smoothstep(.014, .12, delta.x + delta.y) * (1. - smoothstep(.19, .46, range));
    }
    void main() {
      vec4 c = texture2D(image, coord);
      float z = distanceAt(vec2(0.));
      float farthest = max(max(distanceAt(vec2(1.,0.)), distanceAt(vec2(-1.,0.))),
                           max(distanceAt(vec2(0.,1.)), distanceAt(vec2(0.,-1.))));
      float contour = smoothstep(.13,.45,farthest - z);
      float radius = clamp(.08 / (pixel.y * z), 2., 12.);
      float ao = occlusion(z, vec2(radius, 0.)) + occlusion(z, vec2(0., radius))
               + occlusion(z, vec2(.42, .42)*radius) + occlusion(z, vec2(.42,-.42)*radius);
      vec3 bloom = vec3(0.);
      for (int i = -1; i <= 1; ++i)
        for (int j = -1; j <= 1; ++j)
          bloom += texture2D(bright, coord + vec2(i,j) * pixel * 5.).rgb;
      vec3 color = c.rgb / max(.001,c.a);
      color *= 1. - ao * vec3(.085,.077,.052);
      color = mix(color, vec3(.009,.011,.033), .29 * contour);
      gl_FragColor = vec4(color + bloom * .026, c.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb *= c.a;
    }
  `)
  const quad = new FullScreenQuad(highlights)
  return {
    render(scene, camera) {
      renderer.getDrawingBufferSize(size)
      frame.setSize(size.x, size.y)
      glow.setSize(Math.ceil(size.x/4), Math.ceil(size.y/4))
      uniforms.pixel.value.set(1/size.x, 1/size.y)
      uniforms.clip.value.set(camera.near, camera.far)
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
      renderer.setRenderTarget(glow)
      quad.material = highlights
      quad.render(renderer)
      renderer.setRenderTarget(null)
      quad.material = composite
      quad.render(renderer)
    },
    dispose() {
      frame.dispose()
      glow.dispose()
      quad.dispose()
      highlights.dispose()
      composite.dispose()
    },
  }
}
