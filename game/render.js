import * as THREE from 'three'
import {buildCharacter} from './character.js'
import {buildWorld} from './world.js'
import {qualityControl} from './graphics.js'
import {createLighting, addRim} from './lighting.js'
import {createTargetRing} from './atmosphere.js'
import {target} from './simulation.js'
import {canReach} from './hud.js'
import {batchScenery} from './batch.js'
import {createEffects} from './effects.js'

function disposeTree(root) {
  const resources = new Set()
  root.traverse(o=>{
    if (o.isInstancedMesh || o.isLight && o.dispose) resources.add(o)
    if (o.geometry) resources.add(o.geometry)
    for (const m of [o.material].flat()) if (m) {
      resources.add(m)
      for (const value of Object.values(m)) if (value?.isTexture) resources.add(value)
    }
  })
  resources.forEach(r=>r.dispose())
  root.removeFromParent()
}

export function createView(container,marker,sound=()=>{}) {
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true})
  const quality = qualityControl()
  const camera = new THREE.PerspectiveCamera(38,1,.35,70)
  const scene = new THREE.Scene()
  const effects = createEffects(scene,sound)
  const targetRing = createTargetRing(scene)
  const lights = createLighting(renderer,scene)
  lights.setQuality(quality.options)
  const hero = buildCharacter()
  addRim(hero)
  hero.traverse(o=>{ if (o.isMesh && !o.material.transparent) o.castShadow=true })
  scene.add(hero)
  const canvas=renderer.domElement
  canvas.style.width=canvas.style.height='100%'
  container.replaceChildren(canvas)
  let yaw=0, dragStart, zoom=1, stage, world, npc, w,h,dpr
  const point = new THREE.Vector3()
  const limit=THREE.MathUtils.clamp
  canvas.onpointerdown = e=>{
    canvas.setPointerCapture(e.pointerId)
    dragStart = {x:e.clientX,y:e.clientY,yaw,zoom}
  }
  canvas.onlostpointercapture = ()=>{dragStart=null}
  canvas.onpointermove = e=>{
    if (!dragStart) return
    yaw=limit(dragStart.yaw+(dragStart.x-e.clientX)*.0035,-.55,.55)
    zoom=limit(dragStart.zoom+(dragStart.y-e.clientY)*.003,.75,1.5)
  }
  canvas.ondblclick = ()=>{yaw=0;zoom=1}
  canvas.onwheel = e=>{zoom=limit(zoom-e.deltaY*.001,.75,1.5)}
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function draw(g,t,shake) {
    if (w!==innerWidth || h!==innerHeight || dpr!==devicePixelRatio || quality.sample(t*1000)) {
      w=innerWidth; h=innerHeight; dpr=devicePixelRatio
      quality.reset()
      renderer.setDrawingBufferSize(w,h,quality.ratio(w,h,dpr))
      camera.aspect=w/h
      camera.updateProjectionMatrix()
    }
    if (g.stage !== stage) {
      if (world) disposeTree(world)
      effects.reset()
      quality.reset()
      lights.setStage(g.stage)
      world=buildWorld(g)
      npc=world.getObjectByName('Interviewer')
      if (npc) addRim(npc)
      world.traverse(o=>{
        o.material?.userData.setDetail?.(quality.options.textureWidth)
        if (!o.isMesh || o.material.transparent) return
        o.receiveShadow=true
        // Keep the large floor and wall panels from blanketing the room in shade.
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
        const radius=o.geometry.boundingSphere.radius
        o.castShadow=radius>.065 && radius<2.7 && !o.material.isMeshBasicMaterial
      })
      batchScenery(world)
      scene.add(world)
      stage=g.stage
      zoom=1
    }
    const portrait=camera.aspect<1
    const b=g.body
    const closer = limit((zoom-1)*2,0,1)
    const focusX=b.x*(portrait ? .68 : .24+.44*closer)
    const focusZ=b.z*(portrait ? .48 : .25+.42*closer)
    // Bring portrait framing slightly closer & shift look target upward so the
    // room fills tall phones without leaving an empty blue void above the thumb controls.
    const distanceBack=Math.max(11.1,(portrait ? 9.75 : 10.7)/camera.aspect)/zoom
    camera.position.set(focusX+Math.sin(yaw)*distanceBack,(portrait ? .45 : .72)+distanceBack*(portrait ? .71 : .73),focusZ+Math.cos(yaw)*distanceBack)
    camera.lookAt(focusX,portrait ? .05 : .72,focusZ+(portrait ? .42 : 0))
    const bite=world.userData.update(g,t)
    hero.userData.update(g,t,npc?.position,bite)
    effects.update(g,t,camera,shake,npc?.position)
    const o=target(g)
    const near=canReach(g)
    const destination = o ? (npc && g.task < 2 ? npc.position : o) : null
    targetRing.update(destination, near, t, reduced.matches, Boolean(o && !o.kind))
    lights.render(camera)
    marker.hidden=!o
    if (!o) return
    const bob=reduced.matches?0:Math.sin(t*5)*.1
    const y=o.kind ? o.y+.65 : g.stage===2 && g.task<2 ? 2.95 : 1.64
    point.set(destination.x,y+bob,destination.z).project(camera)
    const dx=(1+point.x)*w/2,dy=(1-point.y)*h/2
    const edge=dx<19?-1:dx>w-19?1:0
    // Leave room below the objective on short phones. Point sideways at
    // the interviewer's shoulder when there is no space above their head.
    const side = !edge && npc && g.task<2 && (h<390 || portrait && h<700)
    const direction = side ? (dx>w/2?1:-1) : edge
    const x = side ? dx-direction*Math.min(51,w*.14) : dx
    const yMin = portrait ? (h<700?160:195) : Math.min(130,h*.3)
    marker.style.left=limit(x,28,w-28)+'px'
    marker.style.top=limit(side?dy+h*.094:dy,yMin,h-95)+'px'
    marker.style.transform=direction?'translate(-50%,-50%) rotate('+(-90*direction)+'deg)':''
    marker.classList.toggle('near',near)
  }
  return {
    draw,
    get quality(){return quality.name},
    setQuality(name){
      if (!quality.set(name)) return
      lights.setQuality(quality.options)
      world?.traverse(o=>o.material?.userData.setDetail?.(quality.options.textureWidth))
      w=undefined
    },
    dispose(){
      if (world) disposeTree(world)
      disposeTree(hero)
      targetRing.dispose()
      effects.dispose()
      lights.dispose()
      renderer.dispose()
      canvas.remove()
    },
    get yaw(){return yaw},
    reset(){ yaw=0; zoom=1; stage=undefined }
  }
}
