import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Each scene has its own time-of-day sun angle, warm key, cool sky fill,
// colored floor bounce, and subtle back-rim so every room feels distinct.
const lightByScene = [
  // 0: 7:00 AM Rise & Shine — peach sunrise streaming low from left
  { key:0xffdab3, keyInt:2.62, pos:[-7.2, 8.9, 5.2], sky:0xc2e2ff, ground:0xf0bca1, rim:0xffe2be, rimInt:.55, exp:1.09 },
  // 1: 7:45 AM Breakfast Rush — crisp sunny buttercream morning
  { key:0xffecd0, keyInt:2.52, pos:[-6.1, 9.8, 5.0], sky:0xc7ecff, ground:0xecd2ab, rim:0xfff0cc, rimInt:.48, exp:1.08 },
  // 2: 9:30 AM You're Hired — sunny bright studio office morning
  { key:0xffe8c9, keyInt:2.58, pos:[-6.4, 9.5, 4.9], sky:0xc2e0ff, ground:0xcbd8e4, rim:0xfff0d4, rimInt:.52, exp:1.08 },
  // 3: 1:00 PM Lunch Break — high warm Mediterranean trattoria noon
  { key:0xffe3b5, keyInt:2.74, pos:[-3.4, 11.4, 4.4], sky:0xd4ebff, ground:0xe7a77f, rim:0xffcf99, rimInt:.58, exp:1.09 },
  // 4: 6:00 PM Gym Bro — dramatic golden-hour sunset over cool slate-blue
  { key:0xffb273, keyInt:2.82, pos:[-8.0, 7.4, 4.6], sky:0x9fc2ff, ground:0x7685b8, rim:0x8be2ff, rimInt:.74, exp:1.12 },
  // 5: 10:00 PM Good Night — silver-lavender moonlight against amber lamps
  { key:0xa8baff, keyInt:1.58, pos:[-6.4, 9.1, 4.6], sky:0x9c9de8, ground:0x6e5c9e, rim:0xffc785, rimInt:.46, exp:1.05 },
]

// Stylized soft wrap-bounce + dual-side rim light keeps characters vibrant,
// dimensional, and readable from across the room without washing out contrast.
export function addRim(root) {
  const seen = new Set()
  root.traverse(mesh => {
    const mat = mesh.material
    if (!mat?.isMeshStandardMaterial || seen.has(mat) || mat.transparent) return
    seen.add(mat)
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + ':rim2'
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 vDir = normalize(vViewPosition);
        float edge = 1.0 - clamp(dot(normal, vDir), 0.0, 1.0);
        float fresnel = pow(edge, 1.85);
        float sunKick = max(dot(normal, vec3(-.72, .68, .12)), 0.0);
        float skyKick = max(dot(normal, vec3(.65, .45, -.25)), 0.0);
        float shadowWrap = smoothstep(.15, -.65, dot(normal, vec3(-.6, .8, .2)));
        // Gentle cool-lavender shadow lift prevents muddy dark faces/sleeves.
        outgoingLight += shadowWrap * diffuseColor.rgb * vec3(.07, .065, .13);
        outgoingLight += fresnel * sunKick * (vec3(.24, .18, .11) + .46 * diffuseColor.rgb);
        outgoingLight += fresnel * skyKick * (vec3(.08, .13, .22) + .18 * diffuseColor.rgb);
        #include <opaque_fragment>
      `)
    }
  })
}

export function createLighting(renderer, scene) {
  const sun = new THREE.DirectionalLight()
  const rim = new THREE.DirectionalLight()
  const sky = new THREE.HemisphereLight(0xffffff, 0xcebaff)
  scene.add(sun, rim, sky)
  sun.position.set(-6.4, 9.5, 4.9)
  rim.position.set(7.5, 5.2, -6.5)
  const shadow = sun.shadow
  Object.assign(shadow.camera, {left:-10, right:10, top:10, bottom:-10, near:1, far:28})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias = .024
  shadow.bias = -.00024
  shadow.intensity = .86

  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.08
  const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
  let probe, post

  function setQuality(options) {
    if (shadow.mapSize.width !== options.shadow) {
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.setScalar(options.shadow)
      shadow.radius = options.shadow * .00275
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
    scene.environmentIntensity = .21
    sky.intensity = scene.environment ? 1.08 : 1.48
    if (hdr && options.post && !post) post = ultraPass(renderer)
    if (!options.post && post) {
      post.dispose()
      post = null
    }
  }
  return {
    setQuality,
    setStage(stage) {
      const mood = lightByScene[stage] || lightByScene[0]
      sun.color.setHex(mood.key)
      sun.intensity = mood.keyInt
      sun.position.set(...mood.pos)
      sky.color.setHex(mood.sky)
      sky.groundColor.setHex(mood.ground)
      rim.color.setHex(mood.rim)
      rim.intensity = mood.rimInt
      renderer.toneMappingExposure = mood.exp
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
// and a second traversal of the room. Crisp comic-navy contours, grounded
// crevice occlusion, selective emissive bloom, and subtle vibrance grade.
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
      return c * smoothstep(1.25, 2.2, max(c.r, max(c.g,c.b)));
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
      return smoothstep(.012, .11, delta.x + delta.y) * (1. - smoothstep(.18, .44, range));
    }
    void main() {
      vec4 c = texture2D(image, coord);
      float z = distanceAt(vec2(0.));
      float farthest = max(
        max(max(distanceAt(vec2(1.,0.)), distanceAt(vec2(-1.,0.))),
            max(distanceAt(vec2(0.,1.)), distanceAt(vec2(0.,-1.)))),
        max(max(distanceAt(vec2(1.,1.)), distanceAt(vec2(-1.,1.))),
            max(distanceAt(vec2(1.,-1.)), distanceAt(vec2(-1.,-1.))))
      );
      float contour = smoothstep(.11, .38, farthest - z);
      float radius = clamp(.095 / (pixel.y * z), 2., 14.);
      float ao = occlusion(z, vec2(radius, 0.)) + occlusion(z, vec2(0., radius))
               + occlusion(z, vec2(.5, .5)*radius) + occlusion(z, vec2(.5,-.5)*radius);
      vec3 bloom = vec3(0.);
      for (int i = -1; i <= 1; ++i)
        for (int j = -1; j <= 1; ++j)
          bloom += texture2D(bright, coord + vec2(i,j) * pixel * 5.5).rgb;
      vec3 color = c.rgb / max(.001,c.a);
      // Warm-navy crevice occlusion + crisp comic ink silhouette contour.
      color *= 1. - ao * vec3(.145, .128, .088);
      color = mix(color, vec3(.014, .016, .048), .44 * contour);
      // Subtle comic-book vibrance boost without crushing highlights.
      float luma = dot(color, vec3(.2126, .7152, .0722));
      color = mix(vec3(luma), color, 1.07);
      gl_FragColor = vec4(color + bloom * .042, c.a);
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
