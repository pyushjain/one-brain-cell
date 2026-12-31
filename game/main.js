import { icon } from './icons.js'
import { ROLES, gestures, scenes, createGame, step, jobs } from './simulation.js'
import { guidance } from './hud.js'
import { createInput } from './input.js'

const $ = id => document.getElementById(id)
const dlg = $('dialog')
const escapeText = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn = (key,text,style='') => '<button class="shell '+style+'" data-do="'+key+'">'+text+'</button>'
const primary = (key,text)=>btn(key,text,'main-action')
const set = (id,value)=>{if ($(id).textContent!==value) $(id).textContent=value}
const nickname = $('name')
const choose = a=>a[Math.floor(Math.random()*a.length)]
const randomName = ()=>choose(['Dizzy','Wobbly','Tiny','Soggy','Fancy','Jolly','Sleepy','Disco','Lucky','Toasty'])+
  choose(['Toast','Pickle','Noodle','Bean','Potato','Elbow','Pigeon','Muffin','Pants','Goose'])
let muted = localStorage.getItem('muted')==='true'
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let shake = localStorage.getItem('shake')!=='false'
nickname.value=localStorage.getItem('nickname') || ''
let audio
function effect(from=290,to=490,duration=.09) {
  if (muted || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state==='suspended') audio.resume()
  const t=audio.currentTime
  const vol=audio.createGain()
  vol.gain.setValueAtTime(.001,t)
  vol.gain.linearRampToValueAtTime(.11,t+.008)
  vol.gain.exponentialRampToValueAtTime(.001,t+duration)
  vol.connect(audio.destination)
  // Pair a warm body triangle with a light harmonic overtone for toy-like feedback.
  for (const [type, mult, gain] of [['triangle', 1, 1], ['sine', to > from ? 1.5 : 0.5, .32]]) {
    const osc=audio.createOscillator(), sub=audio.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(Math.max(24, from*mult),t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, to*mult),t+duration)
    sub.gain.setValueAtTime(gain,t)
    osc.connect(sub).connect(vol)
    osc.start(t); osc.stop(t+duration+.01)
  }
}
function soundIcon(){
  $('sound').innerHTML=icon(muted?'mute':'sound')
  $('sound').setAttribute('aria-label',muted?'Unmute sound':'Mute sound')
  $('sound').title=muted?'Unmute sound':'Mute sound'
}
soundIcon()
let view,loading,room,me,socket,solo=false,modal='',menuStatus='',lastState,lastUpdate,toastTimer,pingTimer
let lastPhase, lastTask, lastStage, lastControls='',lastSend=0, lastTime=0, bank=0
const host=()=>room?.host===me
const mine=()=>room?.players.find(p=>p.id===me)
const inGame=()=>!!room?.game && room.game.phase!=='done'
const send=msg=>{if (socket?.readyState===1) socket.send(JSON.stringify(msg))}
const input=createInput({
  active:()=>inGame()&&!dlg.open,
  onChange:analog=>{if (!solo && inGame()) transmit(!analog)},
  commands:$('commands'),pad:$('pad')
})
function transmit(force=false) {
  const now=performance.now()
  if (!force && now-lastSend<100) return
  const data = input.read(mine()?.roles || [],view?.yaw || 0)
  send({type:'input',...data})
  lastSend=now
}
function toast(text) {
  clearTimeout(toastTimer)
  set('toast',text)
  $('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,2200)
}
function close() {
  modal=''
  dlg.close()
}
function panel(key,content,dismiss=true) {
  if (!dlg.open) input.clear()
  modal=key
  dlg.innerHTML=(dismiss?'<button data-do="close" class="close" aria-label="Close">'+icon('close')+'</button>':'')+content
  if (!dlg.open) dlg.showModal()
}
const help = () => panel('help','<h2>How to play</h2><p>Share one body through six scenes. Follow the yellow arrow. It turns green when you’re close enough to act.</p>'+
  '<div class="guide"><p class="legs"><b>Legs</b> WASD or arrows to walk. Space to jump.</p>'+
  '<p class="left"><b>Left arm</b> Q to grab. Tap again to drop at a goal or throw.</p>'+
  '<p class="right"><b>Right arm</b> E to grab, drop or throw.</p>'+
  '<p class="head"><b>Head & torso</b> F to speak, eat or drink. Z / X to lean.</p></div>'+
  '<p>Drag the scene to adjust your camera. Tap the controls on screen or use the keyboard. C opens quick chat.</p>'+
  '<p>Play Now starts immediately. Others can join and share your controls. Solo Practice is just for you.</p>'+primary('close','Got it'))
function joinForm(code='',error='') {
  panel('join','<h2>Join Room</h2><p>Enter the four-character room code.</p><input id="code" class="shell" maxlength="4" autocomplete="off" autocapitalize="characters" aria-label="Room code" placeholder="ABCD"><p id="error" role="alert"></p>'+primary('enter','Join Room'))
  $('code').value=code
  $('code').focus()
  set('error',error)
}
const teamList = () => '<div class="list">'+room.players.map(p=>'<div class="member"><b>'+escapeText(p.name)+(p.id===me?' (you)':'')+'</b><span>'+
  p.roles.map(r=>'<em class="'+r+'">'+jobs[r]+'</em>').join('')+'</span></div>').join('')+'</div>'
const invite = () => '<div class="invite"><strong>'+room.code+'</strong>'+btn('copy',icon('copy')+'Copy link')+'</div>'
function lobby() {
  panel('lobby','<h2>Room lobby</h2><p>Share this code or invite up to three friends.</p>'+invite()+teamList()+
    (host()?'<div class="options">'+(room.players.length>1?btn('shuffle','Swap roles'):'')+primary('start','Start day')+'</div>':'<p>Waiting for the host to start…</p>')+
    '<button class="link" data-do="leave">Leave room</button>',false)
}
function gameMenu() {
  panel('menu','<h2>'+(solo?'Practice paused':'Your room')+'</h2>'+
    (solo?'':invite()+teamList()+'<p>The clock keeps going while you’re here.</p>')+
    primary('close','Resume')+(solo?btn('scenes','Practice a scene'):'')+btn('graphics','Graphics')+btn('help','How to play')+btn('sound',muted?'Enable sound':'Mute sound')+
    '<button class="link" data-do="leave">Back to title</button>')
}
function graphics() {
  const modes = [
    ['low','Low','Contact shadows · lighter on battery'],
    ['medium','Medium','Soft directional shadows'],
    ['high','High','Detailed shadows and reflections'],
    ['ultra','Ultra','Finest shadows and cinematic lighting']
  ]
  panel('graphicsSettings','<h2>Graphics</h2>'+
    '<fieldset class="quality"><legend>Picture quality</legend>'+
    modes.map(([value,name,desc])=>'<label><input type="radio" name="quality" value="'+value+'" '+
      (view?.quality===value?'checked':'')+'><span>'+name+'<small>'+desc+'</small></span></label>').join('')+
    '</fieldset><label class="shake"><input id="shake" type="checkbox" '+
    (reducedMotion.matches?'disabled':shake?'checked':'')+'>Camera shake'+
    (reducedMotion.matches?' · Reduced motion is on':'')+'</label>'+
    '<p>Resolution adapts as you play. These settings apply to this device.</p>'+primary('menu','Done'))
}
dlg.addEventListener('change',({target})=>{
  if (target.name==='quality') view?.setQuality(target.value)
  if (target.id==='shake') {
    shake=target.checked
    localStorage.setItem('shake',String(shake))
  }
})
function results(g) {
  const wins=g.results.filter(Boolean).length
  const rank=wins===6?'Suspiciously competent':wins>=4?'Mostly functional':wins>=2?'Barely employed':'Technically alive'
  panel('results','<h2>Monday survived!</h2><p class="rating">'+rank+'</p><div class="list">'+
    scenes.map((s,i)=>'<div class="member"><b>'+s.title+'</b><span>'+(g.results[i]===null?'Skipped':g.results[i]?'✓ Done':i===2&&g.employability===0?'Rejected':'Time’s up')+'</span></div>').join('')+
    '</div><p>'+g.score+' points · '+g.throws+' throws · '+g.falls+' falls</p>'+
    (host()?primary('again','Play again'):'<p>Waiting for the host to restart…</p>')+'<button data-do="leave" class="link">Back to title</button>',false)
}
function leave() {
  if (socket) {
    const old=socket
    socket=null
    old.close()
  }
  room=me=lastState=lastPhase=lastTask=null
  solo=false
  lastControls=menuStatus=''
  input.clear()
  close()
  view?.reset()
  $('home').hidden=false
  $('game').hidden=$('hud').hidden=$('menu').hidden=$('bubble').hidden=$('pings').hidden=$('toast').hidden=true
  $('sound').hidden=$('help').hidden=false
  togglePings(false)
  if (location.search) history.replaceState(null,'',location.pathname)
}
function pings(text,id) {
  const p=room?.players.find(p=>p.id===id)
  if (!p) return
  clearTimeout(pingTimer)
  set('bubble',p.name+' · '+text)
  $('bubble').hidden=false
  pingTimer=setTimeout(()=>$('bubble').hidden=true,2300)
  effect(580,800)
}
$('pings').innerHTML=gestures.map((s,i)=>btn('say'+i,s)).join('')
function connect(mode,code='') {
  const name=nickname.value.trim() || randomName()
  nickname.value=name
  localStorage.setItem('nickname',name)
  if (mode==='practice') {
    solo=true
    me='solo'
    update({host:me,players:[{id:me,name,roles:ROLES}],game:createGame()})
    return
  }
  panel('loading','<h2>Connecting…</h2><button data-do="leave" class="link">Cancel</button>',false)
  const ws = new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play')
  socket=ws
  const timeout=setTimeout(()=>{if (socket===ws&&!room) ws.close()},7000)
  ws.onopen=()=>send({type:'join',mode,name,code})
  ws.onmessage=e=>{
    if (ws!==socket) return
    const m=JSON.parse(e.data)
    if (m.type==='error') {
      leave()
      if (mode==='join') joinForm(code,m.message)
      else toast(m.message)
    }
    if (m.type==='welcome') me=m.id
    if (m.type==='state') update(m)
    if (m.type==='ping') pings(m.text,m.id)
  }
  ws.onclose=()=>{
    clearTimeout(timeout)
    if (ws!==socket) return
    leave()
    panel('disconnect','<h2>Lost connection</h2><p>Couldn’t reach the room server. Reconnect or play on your own.</p>'+primary('retry','Try again')+btn('practice','Solo Practice'))
    dlg.querySelector('[data-do=retry]').onclick=()=>connect(mode,code)
  }
}
async function loadView() {
  if (view || loading) return
  loading=true
  try {
    const {createView}=await import('./render.js')
    view=createView($('stage'),$('focus'),effect)
    if (modal==='graphicsSettings') graphics()
  } catch(e) {
    console.error(e)
    leave()
    panel('graphics','<h2>Graphics unavailable</h2><p>Couldn’t load the 3D scene. Check that WebGL 2 and hardware acceleration are enabled, then reload.</p>'+btn('close','Back'))
  } finally { loading=false }
}
function update(state) {
  lastState=room?.game
  lastUpdate=performance.now()
  room=state
  const g=room.game
  if (!g) {lobby();return}
  if (g.phase==='done') {results(g);lastPhase='done';return}
  if (!lastState || lastState.phase==='done') {
    bank=0
    lastPhase=lastTask=null
    close()
    $('home').hidden=$('help').hidden=$('sound').hidden=true
    $('game').hidden=false
    $('loading').hidden=!!view
    $('menu').hidden=$('hud').hidden=!view
    loadView()
  }
  const status=JSON.stringify([room.players,room.host])
  if (status!==menuStatus) {
    if (menuStatus) toast('Team updated · You control '+mine().roles.map(k=>jobs[k]).join(', '))
    if (modal==='menu') gameMenu()
    input.clear()
    menuStatus=status
    $('room').innerHTML=icon('team')+(solo?'Solo':room.players.length+'/4 · '+room.code)
  }
}
const compact=matchMedia('(max-width:870px), (pointer:coarse), (max-height:530px)')
function command(key,kbd,label) {
  const keycap='<kbd>'+kbd+'</kbd><span>'+label+'</span>'
  if (key==='walk') return '<div class="cmd walk" data-key="walk">'+keycap+'</div>'
  return '<button data-key="'+key+'" class="cmd" aria-keyshortcuts="'+kbd+'">'+keycap+'</button>'
}
function showCommands(roles,{labels,active}) {
  const id=roles.join('/')
  if (id!==lastControls) {
    lastControls=id
    const commands={
      legs:command('walk','WASD','Walk')+command('jump','Space','Jump'),
      left:command('left','Q','Grab'),
      right:command('right','E','Grab'),
      head:command('talk','F','Talk')+command('leanLeft','Z','Lean ‹')+command('leanRight','X','Lean ›')
    }
    $('commands').innerHTML=Object.keys(commands).filter(r=>roles.includes(r)).map(r=>
      '<div class="controls shell '+r+'" role="group" aria-label="'+jobs[r]+'">'+
      '<span class="role">'+icon(r)+jobs[r]+'</span>'+commands[r]+'</div>').join('')
    $('pad').hidden=!roles.includes('legs')
  }
  // Preserve held keys, touch capture and keyboard focus when a hand changes action.
  for (const el of $('commands').querySelectorAll('.cmd')) {
    const key=el.dataset.key
    if (labels[key] && el.lastElementChild.textContent!==labels[key]) el.lastElementChild.textContent=labels[key]
    el.classList.toggle('ready',active.includes(key))
  }
  $('pad').classList.toggle('ready',active.includes('walk'))
}
function hud(g) {
  const s=scenes[g.stage]
  const intermission=g.phase==='break'
  const time=Math.ceil(g.clock)
  const clock=$('clock')
  const roles=mine().roles
  const guidanceNow=guidance(g,roles,compact.matches)
  set('day',s.time+' · Scene '+(g.stage+1)+'/'+scenes.length)
  set('title',s.title)
  set('stat',g.stage===2?'Employability '+g.employability+'%':g.score+' pts')
  set('clock',Math.floor(time/60)+':'+String(time%60).padStart(2,'0'))
  clock.parentElement.classList.toggle('urgent',!intermission && time<=10)
  $('remaining').style.transform='scaleX('+(time/(intermission?3:s.limit))+')'
  $('hud').classList.toggle('intermission',intermission)
  set('step',intermission?(g.results.at(-1)?'✓':'!'):'Step '+(g.task+1)+'/'+s.tasks.length)
  set('objective',intermission?g.notice:s.tasks[g.task])
  set('hint',intermission?(scenes[g.stage+1]?'Up next · '+scenes[g.stage+1].title:'End of the day'):guidanceNow.hint)
  $('notice').hidden=!intermission && !g.flash
  set('notice',intermission?(g.results.at(-1)?'Nailed it!':g.stage===2&&g.employability===0?'Rejected!':'Time’s up!'):g.notice)
  if (lastPhase!==g.phase || lastTask!==g.task || lastStage!==g.stage) {
    if (intermission) effect(350,g.results.at(-1)?980:82,.42)
    else if (lastStage===g.stage && lastTask!==null && g.task>lastTask) effect(240,645,.16)
    if (!reducedMotion.matches) $('mission').animate([
      {scale:'.92',rotate:'-2deg'},{scale:'1.04',rotate:'1deg'},{scale:1,rotate:'0deg'}
    ],{duration:290,easing:'ease-out'})
    lastPhase=g.phase;lastTask=g.task;lastStage=g.stage
  }
  showCommands(roles,guidanceNow)
}
function between(g,t) {
  if (solo || !lastState || lastState.stage!==g.stage || g.phase!==lastState.phase) return g
  const f=Math.min(1,Math.max(0,(t-lastUpdate)/50))
  function blend(a,b,fields) {
    const result={...b}
    for (const key of fields) result[key]=a[key]+(b[key]-a[key])*f
    return result
  }
  return {...g,body:blend(lastState.body,g.body,['x','y','z','yaw','stride','lean','tilt']),
    items:g.items.map((o,i)=>blend(lastState.items[i],o,['x','y','z','spin']))}
}
function frame(now) {
  const elapsed=Math.min(200,now-lastTime)
  lastTime=now
  if (inGame() && view && !(solo && dlg.open)) {
    const g=room.game
    if (solo) {
      bank+=elapsed
      while (bank>=1000/60) {
        step(g,input.read(ROLES,view.yaw),1/60)
        bank-=1000/60
      }
      if (g.phase==='done') results(g)
    } else transmit()
    if (g.phase!=='done') {
      hud(g)
      view.draw(between(g,now),now*.001,shake && !reducedMotion.matches)
      if (!$('loading').hidden) {
        $('loading').hidden=true
        $('menu').hidden=$('hud').hidden=false
      }
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
async function copyLink() {
  const url=location.origin+location.pathname+'?room='+room.code
  try {
    await navigator.clipboard.writeText(url)
    const b=dlg.querySelector('[data-do=copy]')
    if (b) b.textContent='Copied!'
  } catch {
    const box=document.createElement('input')
    box.value=url;box.readOnly=true
    dlg.querySelector('.invite').replaceChildren(box)
    box.select()
  }
}
function togglePings(open=$('pings').hidden){
  $('pings').hidden=!open
  document.querySelector('[data-do=ping]').setAttribute('aria-expanded',String(open))
}
function scenePicker() {
  panel('picker','<h2>Practice a scene</h2><p>Start a fresh run from any point in the day.</p>'+
    scenes.map((scene,i)=>btn('scene'+i,scene.time+' · '+scene.title)).join(''))
}
const actions={
  scenes:scenePicker,
  dice:()=>{nickname.value=randomName()},
  quick:()=>connect('quick'), practice:()=>connect('practice'), create:()=>connect('create'),
  join:()=>joinForm(),enter:()=>{
    const code=$('code').value.trim().toUpperCase()
    if (!/^[A-Z0-9]{4}$/.test(code)) return set('error','Enter all four characters.')
    connect('join',code)
  },
  help,close,room:gameMenu,menu:gameMenu,graphics,copy:copyLink,leave,
  sound:()=>{
    muted=!muted
    soundIcon()
    localStorage.setItem('muted',String(muted))
    if (modal==='menu') gameMenu()
  },
  shuffle:()=>send({type:'shuffle'}),start:()=>send({type:'start'}),
  again:()=>solo?connect('practice'):send({type:'again'}),
  ping:togglePings
}
scenes.forEach((scene,i)=>actions['scene'+i]=()=>{
  bank=0
  room.game=createGame(i)
  view?.reset()
  close()
})
gestures.forEach((text,i)=>actions['say'+i]=()=>{
  if (solo) pings(text,me)
  else send({type:'ping',text})
  togglePings()
})
document.addEventListener('click',e=>{
  const key=e.target.closest('button')?.dataset.do
  if (!key) return
  actions[key]?.()
  effect()
})
document.addEventListener('keydown',e=>{
  if (e.repeat) return
  if (e.key==='Enter' && e.target.id==='code') actions.enter()
  else if (e.key==='Enter' && e.target===nickname) actions.quick()
  else if (inGame() && !dlg.open) {
    if (e.code==='KeyC') togglePings()
    if (e.key==='Escape') {
      e.preventDefault()
      if (!$('pings').hidden) togglePings()
      else gameMenu()
    }
  }
})
dlg.addEventListener('cancel',e=>{
  e.preventDefault()
  if (modal==='loading') leave()
  else if (!['lobby','results'].includes(modal)) close()
})
const invited=new URLSearchParams(location.search).get('room')
if (invited) joinForm(invited.slice(0,4).toUpperCase())
