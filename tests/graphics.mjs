import { args } from './browser.mjs'
// Profile the built game through its public controls and browser WebGL calls.
// Run with OBC_VULKAN=1 on Linux for hardware-backed headless Chromium.
import { chromium } from 'playwright'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from '../server.mjs'
import assert from 'node:assert/strict'

const root = 'test-results/' + (process.env.OBC_LABEL || 'after')
const server = createServer()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ args })
const errors = []
const results = []
const viewport = {width:1440, height:900}
await mkdir(root, {recursive:true})

// Count complete frames, including shadow and environment passes. GPU queries
// are asynchronous to avoid forcing a readback or serializing the frame loop.
function instrument(quality) {
  localStorage.setItem('quality', quality)
  localStorage.setItem('muted', 'true')
  const proto = WebGL2RenderingContext.prototype
  const raw = HTMLCanvasElement.prototype.getContext
  let gl, timer, query, calls=0, triangles=0
  const storage = new Map(), queue = []
  const stats = window.profile = { frames: [], gpu: [], start:0 }
  HTMLCanvasElement.prototype.getContext = function(type, ...args) {
    const result = raw.call(this, type, ...args)
    if (type==='webgl2' && result && !gl) {
      gl=result
      const debug=gl.getExtension('WEBGL_debug_renderer_info')
      stats.renderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    }
    return result
  }
  for (const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
    const run=proto[name]
    proto[name]=function(...args) {
      if (this===gl) {
        calls++
        if (args[0]===gl.TRIANGLES) triangles += args[name.includes('Arrays')?2:1] / 3 *
          (name.endsWith('Instanced')?args.at(-1):1)
      }
      return run.apply(this,args)
    }
  }
  // Nominal storage of recognized immutable 2D textures, excluding driver
  // overhead, cube faces, renderbuffers and the swap chain.
  const alloc=proto.texStorage2D, free=proto.deleteTexture
  proto.texStorage2D=function(target,levels,format,w,h) {
    if (this===gl && target===gl.TEXTURE_2D) {
      const tex=gl.getParameter(gl.TEXTURE_BINDING_2D)
      const bytes=({[gl.RGBA8]:4,[gl.SRGB8_ALPHA8]:4,[gl.RGBA16F]:8,[gl.RGBA32F]:16,
        [gl.R8]:1,[gl.RG8]:2,[gl.DEPTH_COMPONENT24]:3,[gl.DEPTH_COMPONENT16]:2,[gl.DEPTH_COMPONENT32F]:4})[format]
      if (bytes) {
        let size=0
        for(let i=0;i<levels;i++) size+=Math.max(1,w>>i)*Math.max(1,h>>i)*bytes
        storage.set(tex,size)
      }
    }
    return alloc.apply(this,arguments)
  }
  proto.deleteTexture=function(tex) { storage.delete(tex); return free.call(this,tex) }
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = cb => raf(t => {
    if (gl && timer && stats.sample && !query) {
      const disjoint=gl.getParameter(timer.GPU_DISJOINT_EXT)
      while(queue.length && (disjoint || gl.getQueryParameter(queue[0],gl.QUERY_RESULT_AVAILABLE))) {
        const q=queue.shift()
        if (!disjoint) stats.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
        gl.deleteQuery(q)
      }
      query=gl.createQuery()
      gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
    }
    cb(t)
    if (query) {
      gl.endQuery(timer.TIME_ELAPSED_EXT)
      if (calls) queue.push(query)
      else gl.deleteQuery(query)
      query=null
    }
    if (calls) {
      stats.first ??= performance.now()
      stats.frames.push({t,calls,triangles,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
        bytes:[...storage.values()].reduce((a,b)=>a+b,0)})
      calls=triangles=0
    }
  })
}

async function measure(quality) {
  const page=await browser.newPage({viewport,reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{ if (m.type()==='error') errors.push(m.text()) })
  page.on('requestfailed',r=>errors.push(r.url()))
  await page.addInitScript(instrument,quality)
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  const click=key=>page.locator('[data-do="'+key+'"]:visible').click()
  await page.evaluate(()=>{ window.profile.start=performance.now(); document.querySelector('[data-do=practice]').click() })
  await page.waitForFunction(()=>window.profile.first)
  await click('menu')
  await click('scenes')
  await click('scene2')
  await page.waitForFunction(()=>document.querySelector('#title').textContent.includes('Hired'))
  await page.evaluate(()=>{ window.profile.frames=[] })
  const n=Number(process.env.OBC_FRAMES || 120)
  await page.waitForFunction(n=>window.profile.frames.length>=n,Math.min(90,n),{timeout:120000})
  await page.evaluate(()=>{window.profile.sample=true;window.profile.frames=[]})
  await page.waitForFunction(n=>window.profile.frames.length>n,n,{timeout:120000})
  const {frames,gpu,first,start,renderer}=await page.evaluate(()=>{window.profile.sample=false;return window.profile})
  const times=frames.slice(1).map((f,i)=>f.t-frames[i].t)
  const pct=(values,q=.5)=>values.length?+values.slice().sort((a,b)=>a-b)[Math.floor(q*values.length)].toFixed(2):null
  const {width,height,bytes}=frames.at(-1)
  const report={quality,renderer,viewport,buffer:[width,height],frames:times.length,
    firstDrawMs:Math.round(first-start),fps:+(times.length*1000/(frames.at(-1).t-frames[0].t)).toFixed(1),
    medianMs:pct(times),p95Ms:pct(times,.95),gpuMedianMs:pct(gpu),gpuSamples:gpu.length,
    calls:pct(frames.map(f=>f.calls)),triangles:pct(frames.map(f=>f.triangles)),textureBytes:bytes}
  console.log(report)
  results.push(report)
  await page.screenshot({path:root+'/interview-'+quality+'.png'})
  await page.close()
}
try {
  for(const preset of (process.env.OBC_PRESETS||'low medium high ultra').split(' ')) await measure(preset)
  await writeFile(root+'/graphics.json', JSON.stringify(results,null,2)+'\n')
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  server.close()
}
