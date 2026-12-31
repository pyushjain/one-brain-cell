import * as THREE from 'three'

const finishes = {
  paint:   {roughness:.72, metalness:.02, envMapIntensity:.85},
  plastic: {roughness:.25, metalness:.04, envMapIntensity:1.15},
  wood:    {roughness:.52, metalness:.02, envMapIntensity:.9},
  fabric:  {roughness:.92, metalness:.0,  envMapIntensity:.45},
  rubber:  {roughness:.78, metalness:.04, envMapIntensity:.65},
  metal:   {roughness:.22, metalness:.82, envMapIntensity:1.35},
  glass:   {roughness:.08, metalness:.1,  transparent:true, opacity:.34, depthWrite:false},
  light:   {roughness:.35, emissiveIntensity:2.15},
}

// Object coordinates keep the grain attached to moving props. Fade the finest
// marks out at distance instead of letting them shimmer as the camera moves.
const grain = {
  wood: `
    vec3 p = surfacePosition;
    float stripe = (p.y + p.z) * 62.0 + 2.1 * sin(p.x * 3.7 + p.z * 11.0);
    float ring = sin(p.x * 19.0 + p.z * 7.0) * 0.5 + 0.5;
    float visible = 1.0 - smoothstep(1.1, 3.1, fwidth(stripe));
    diffuseColor.rgb *= 1.0 + visible * (0.045 * sin(stripe) + 0.02 * sin(1.7 * stripe) - 0.018 * ring);
  `,
  fabric: `
    vec2 thread = vec2(surfacePosition.x + surfacePosition.y, surfacePosition.z - surfacePosition.y) * 124.0;
    vec2 visible = 1.0 - smoothstep(vec2(1.0), vec2(3.0), fwidth(thread));
    diffuseColor.rgb *= 1.0 + .055 * dot(visible, sin(thread));
  `
}

// Soft velvety grazing sheen keeps bedding, cushions, and curtains tactile
// rather than reading as rigid plastic blocks.
const sheen = {
  fabric: `
    float clothEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    outgoingLight += pow(clothEdge, 2.3) * (0.14 * diffuseColor.rgb + vec3(0.055, 0.048, 0.062));
  `
}

export function surface(kind, color, extra = {}) {
  const material = new THREE.MeshStandardMaterial({
    color, ...finishes[kind], ...(kind === 'light' && {emissive:color}), ...extra
  })
  if ((grain[kind] || sheen[kind]) && !material.map) {
    material.customProgramCacheKey = () => kind + ':v2'
    material.onBeforeCompile = shader => {
      if (grain[kind]) {
        const varying = 'varying vec3 surfacePosition;\n'
        shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nsurfacePosition = position;')
        shader.fragmentShader = varying + shader.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\n' + grain[kind])
      }
      if (sheen[kind]) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
          sheen[kind] + '\n#include <opaque_fragment>')
      }
    }
  }
  return material
}

const presets = {
  low:    {dpr:1,    pixels: 900000, shadow:0,    textureWidth:768},
  medium: {dpr:1.25, pixels:1500000, shadow:768,  textureWidth:1280},
  high:   {dpr:1.65, pixels:2400000, shadow:1536, environment:true},
  ultra:  {dpr:2,    pixels:3000000, shadow:2048, environment:true, post:true},
}

function savedQuality() {
  try {
    return globalThis.window?.localStorage.getItem('quality')
  } catch {
    return null
  }
}

// Use wall time between presented game frames. Discard the first few frames
// after a pause, scene build, or resize. Recover more slowly than we downscale.
export function qualityControl() {
  const saved = savedQuality()
  let quality = Object.hasOwn(presets, saved) ? saved : 'high'
  let scale = 1, previous = 0, frames = 0, elapsed = 0

  function reset() {
    previous = elapsed = 0
    frames = -8
  }
  return {
    get name(){ return quality },
    get options(){ return presets[quality] },
    set(name) {
      if (!Object.hasOwn(presets, name) || name === quality) return false
      quality = name
      scale = 1
      reset()
      try { globalThis.window?.localStorage.setItem('quality', name) } catch { /* Private browsing. */ }
      return true
    },
    reset,
    sample(time) {
      const delta = time - previous
      previous = time
      if (delta <= 0 || delta > 250) { reset(); previous = time; return false }
      if (++frames <= 0) return false
      elapsed += delta
      if (elapsed < 1500) return false
      const mean = elapsed / frames
      const next = mean > 23 ? Math.max(.65, scale - .12)
        : mean < 17.8 ? Math.min(1, scale + .05) : scale
      elapsed = frames = 0
      if (scale === next) return false
      scale = next
      reset()
      return true
    },
    ratio(width, height, dpr) {
      const {pixels, dpr:cap} = presets[quality]
      return Math.min(dpr, cap, Math.sqrt(pixels / (width * height))) * scale
    },
  }
}
