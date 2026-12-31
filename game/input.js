import { BUTTONS, controls } from './simulation.js'

const buttons={KeyQ:'left',KeyE:'right',Space:'jump',KeyF:'talk',KeyZ:'leanLeft',KeyX:'leanRight',
  KeyW:'up',KeyA:'west',KeyS:'down',KeyD:'east',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}

export function createInput({active, onChange, pad, commands}) {
  const held = new Map(), pending = new Set()
  let dx=0,dz=0
  function press(id,action,down) {
    if (down) {
      held.set(id,action)
      if (BUTTONS.includes(action)) pending.add(action)
    } else held.delete(id)
    commands.querySelectorAll('button').forEach(el=>{
      el.classList.toggle('pressed',Array.from(held.values()).includes(el.dataset.key))
    })
    onChange()
  }
  for (const type of ['keydown','keyup']) window.addEventListener(type,e=>{
    if (e.metaKey||e.ctrlKey||e.altKey||!buttons[e.code]||!active()) return
    e.preventDefault()
    if (!e.repeat) press(e.code,buttons[e.code],type==='keydown')
  })
  commands.onpointerdown=e=>{
    const key=e.target.closest('button')?.dataset.key
    if (!key||!active()) return
    commands.setPointerCapture(e.pointerId)
    press(e.pointerId,key,true)
  }
  commands.onlostpointercapture=e=>press(e.pointerId,null,false)
  commands.onclick=e=>{
    const key=e.target.closest('button')?.dataset.key
    if (!key||e.detail!==0||!active()) return
    press('key',key,true)
    press('key',null,false)
  }
  function move(x,z) {
    dx=x;dz=z
    pad.firstChild.style.transform='translate('+x*75+'%,'+z*75+'%)'
    onChange(true)
  }
  pad.onpointerdown=e=>{
    pad.setPointerCapture(e.pointerId)
    pad.onpointermove(e)
  }
  pad.onpointermove=e=>{
    if (!pad.hasPointerCapture(e.pointerId)) return
    const rect=pad.getBoundingClientRect()
    const x=e.clientX-rect.x-rect.width/2,z=e.clientY-rect.y-rect.height/2
    const div=Math.max(Math.hypot(x,z),rect.width*.32)
    move(x/div,z/div)
  }
  pad.onlostpointercapture=()=>move(0,0)
  function clear() {
    held.clear()
    pending.clear()
    commands.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'))
    move(0,0)
  }
  window.addEventListener('blur',clear)
  return {clear,read(roles,yaw){
    const actions=new Set([...held.values(),...pending])
    pending.clear()
    const key=name=>Number(actions.has(name))
    const x=dx+key('east')-key('west'),z=dz+key('down')-key('up')
    const data={x:x*Math.cos(yaw)+z*Math.sin(yaw),z:z*Math.cos(yaw)-x*Math.sin(yaw),
      lean:key('leanRight')-key('leanLeft')}
    for (const button of BUTTONS) data[button]=actions.has(button)
    return controls(roles,data)
  }}
}
