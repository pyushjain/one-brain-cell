import * as THREE from 'three'
import {buildCharacter} from './character.js'
import {buildWorld} from './world.js'
import {target, distance, action} from './simulation.js'

function disposeTree(root) {
  const resources = new Set()
  root.traverse(o=>{
    if (o.geometry) resources.add(o.geometry)
    for (const m of [o.material].flat()) if (m) {
      resources.add(m)
      if (m.map) resources.add(m.map)
      if (m.gradientMap) resources.add(m.gradientMap)
    }
  })
  resources.forEach(r=>r.dispose())
  root.removeFromParent()
}

export function createView(container,marker) {
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=THREE.PCFShadowMap
  const camera = new THREE.PerspectiveCamera(38,1,.1,120)
  const scene = new THREE.Scene()
  const hero = buildCharacter()
  const sun = new THREE.DirectionalLight(0xfff2dd,2.07)
  sun.position.set(-6,10,4)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:1,far:27})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.normalBias=.025
  sun.shadow.bias=-.00035
  sun.shadow.intensity=.54
  sun.shadow.radius=2
  hero.traverse(o=>{ if (o.isMesh && !o.material.transparent) o.castShadow=true })
  scene.add(new THREE.HemisphereLight(0xfffbff,0xb6ccff,1.24),sun,hero)
  const canvas=renderer.domElement
  container.replaceChildren(canvas)
  let yaw=0, dragStart, zoom=1, stage, world, w,h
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function draw(g,t) {
    if (w!==innerWidth || h!==innerHeight) {
      w=innerWidth; h=innerHeight
      renderer.setSize(w,h)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
    }
    if (g.stage !== stage) {
      if (world) disposeTree(world)
      world=buildWorld(g)
      world.traverse(o=>{
        if (!o.isMesh || o.material.transparent) return
        o.receiveShadow=true
        // Keep the large floor and wall panels from blanketing the room in shade.
        o.geometry.computeBoundingSphere()
        o.castShadow=o.geometry.boundingSphere.radius<2.7
      })
      scene.add(world)
      stage=g.stage
      zoom=1
    }
    const portrait=w/h<1
    const b=g.body
    const focusX=b.x*(portrait ? .35 : .24)*zoom
    const focusZ=b.z*.25*zoom
    const distanceBack=Math.max(11.1,10.7/camera.aspect)/zoom
    camera.position.set(focusX+Math.sin(yaw)*distanceBack,.72+distanceBack*.73,focusZ+Math.cos(yaw)*distanceBack)
    camera.lookAt(focusX,portrait ? .2 : .72,focusZ)
    world.userData.update(g,t)
    hero.userData.update(g,t)
    renderer.render(scene,camera)
    const o=target(g)
    marker.hidden=!o
    if (!o) return
    const bob=reduced?0:Math.sin(t*5)*.1
    const y=o.kind ? o.y+.65 : g.stage===2 && g.task<2 ? 2.95 : 1.64
    point.set(o.x,y+bob,o.z).project(camera)
    const dx=(1+point.x)*w/2,dy=(1-point.y)*h/2
    marker.style.left=limit(dx,22,w-22)+'px'
    marker.style.top=limit(dy,87,h-95)+'px'
    marker.classList.toggle('near',distance(o,b)<(action(g)==='talk'?2.6:1.9))
  }
  return {
    draw,
    get yaw(){return yaw},
    reset(){ yaw=0; zoom=1; stage=undefined }
  }
}
