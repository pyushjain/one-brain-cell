import '@fontsource-variable/nunito'
import '@fontsource/lilita-one/latin-400.css'
import * as THREE from 'three'
import { buildCharacter } from './character.js'
import { addRim } from './lighting.js'
import { createGame } from './simulation.js'

const canvas = document.querySelector('canvas')
const pose = document.querySelector('select')
const views = document.querySelectorAll('[data-view]')
const toggle = document.querySelector('#toggle')
const renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true })
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.NeutralToneMapping
renderer.toneMappingExposure = 1.06
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(27, 1, .1, 30)
const actor = buildCharacter()
addRim(actor)
const sun = new THREE.DirectionalLight(0xffecd6, 2.45)
sun.position.set(-4,7,5)
const edge = new THREE.DirectionalLight(0xd9ecff, 1.35)
edge.position.set(4,4,-6)
scene.add(actor, new THREE.HemisphereLight(0xfffaff,0xc8cef8,1.55), sun, edge)

let yaw = 0, pitch = .34, drag
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches
let t = .12, previous = performance.now()
function draw() {
  const game = createGame(2)
  const b = game.body
  b.z = 0
  if (pose.value === 'Talk') b.talk = .64 - t % .64
  if (pose.value === 'Jump') { b.y = .42 + .14 * Math.sin(4*t); b.tilt = .33 }
  if (pose.value === 'Walk') { b.vz = 4; b.stride = t*10 }
  if (pose.value === 'Stumble') { b.tilt = .67; b.wobble = 2.7; b.right = .39 }
  if (pose.value === 'Celebrate') { game.phase = 'break'; game.results.push(true) }
  actor.userData.update(game,t)
  const center = 1.5 + b.y * .67
  const radius = Math.max(7.2, (pose.value === 'Jump' ? 7.25 : 4.57) / camera.aspect)
  camera.position.set(radius*Math.cos(pitch)*Math.sin(yaw),center + radius*Math.sin(pitch),radius*Math.cos(pitch)*Math.cos(yaw))
  camera.lookAt(0,center,0)
  renderer.render(scene,camera)
}
function setView(angle, elevation) {
  yaw = angle
  pitch = elevation
  for (const view of views) view.setAttribute('aria-pressed',String(yaw === THREE.MathUtils.degToRad(+view.dataset.view)))
  draw()
}
for (const view of views) view.onclick = () => setView(THREE.MathUtils.degToRad(+view.dataset.view),.34)
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId)
  drag = { x:e.clientX, y:e.clientY, yaw, pitch }
}
canvas.onlostpointercapture = () => { drag = null }
canvas.onpointermove = e => {
  if (!drag) return
  setView(drag.yaw + (drag.x-e.clientX)*.009,THREE.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.008,-.4,1.23))
}
pose.onchange = draw
toggle.textContent = paused ? 'Play' : 'Pause'
toggle.onclick = () => {
  paused = !paused
  toggle.textContent = paused ? 'Play' : 'Pause'
}
new ResizeObserver(() => {
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  camera.aspect = canvas.clientWidth/canvas.clientHeight
  camera.updateProjectionMatrix()
  draw()
}).observe(canvas)
renderer.setAnimationLoop(now => {
  if (!paused) {
    t += Math.min(.05,(now-previous)/1000)
    draw()
  }
  previous = now
})
