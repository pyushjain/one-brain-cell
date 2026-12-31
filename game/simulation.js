// Metres, seconds, +Z towards the camera. Used on the server and in solo practice.
export const ROLES = ['legs', 'head', 'left', 'right']
export const BUTTONS = ['left', 'right', 'jump', 'talk']
export const gestures = ['Here!', 'Wait!', 'Go!', 'Oops!', 'Nice!', 'Help!']
export const jobs = {
  left: 'Left arm', right: 'Right arm', head: 'Head & torso', legs: 'Legs'
}
export function rolesFor(i, count) {
  if (count === 1) return ROLES
  if (count === 2) return i ? ['left','right'] : ['legs','head']
  if (count === 3) return i ? [ROLES[i+1]] : ['legs','head']
  return [ROLES[i]]
}
export function controls(roles, input = {}) {
  const axis = v => Number.isFinite(v) ? Math.min(1, Math.max(-1,v)) : 0
  const out = {}
  if (roles.includes('legs')) Object.assign(out,{ x:axis(input.x), z:axis(input.z), jump:input.jump === true })
  if (roles.includes('head')) Object.assign(out,{ lean:axis(input.lean), talk:input.talk === true })
  for (const side of ['left','right']) if (roles.includes(side)) out[side] = input[side] === true
  return out
}
export const scenes = [
  {title:'Rise & Shine', time:'7:00 AM', room:'bedroom', limit:60,
    tasks:['Grab the ringing alarm clock','Drop the alarm in the laundry basket'],
    objects:[['alarm',-2,-1.3],['pillow',2.5,2],['book',-3.7,1.6]], goal:['basket',3.5,-1.7],
    win:'Silence at last.', fail:'The alarm is still going.'},
  {title:'Breakfast Rush', time:'7:45 AM', room:'kitchen', limit:80,
    tasks:['Grab the bread','Drop the bread into the toaster','Grab the coffee and take a sip'],
    objects:[['bread',-3.4,1.3],['coffee',-2,-2.4],['banana',3,2.3]], goal:['toaster',3,-1.5],
    win:'Breakfast of champions.', fail:'Running on fumes.'},
  {title:"You're Hired", time:'9:30 AM', room:'office', limit:90,
    tasks:["Shake the interviewer's hand",'Say hello to the interviewer','Jump onto the chair to sit down'],
    objects:[['laptop',-2.3,-.4],['coffee',-3,1.9],['book',4,1.7]], goal:['chair',-3.5,-2.2],
    win:'Hired on the spot!', fail:'“We’ll be in touch.”'},
  {title:'Lunch Break', time:'1:00 PM', room:'kitchen', limit:75,
    tasks:['Grab a slice of pizza and eat it','Grab the banana and eat it','Grab the coffee and take a sip'],
    objects:[['pizza',2,1.4],['banana',-3,-2],['coffee',3.9,-2.5],['book',-3,2.4]],
    win:'Clean plate club.', fail:'Five-second rule expired.'},
  {title:'Gym Bro', time:'6:00 PM', room:'gym', limit:80,
    tasks:['Grab a dumbbell','Grab the other dumbbell with your free hand','Jump with both weights!'],
    objects:[['weight',-3,-1.6],['weight',3,1.2],['ball',3.7,-2.5],['ball',-3,2.3]],
    win:'Leg day accomplished.', fail:'Cancelled the membership.'},
  {title:'Good Night', time:'10:00 PM', room:'bedroom', limit:60,
    tasks:['Grab your pillow','Jump onto the bed with the pillow'],
    objects:[['pillow',3,-2.3],['alarm',-2,1.6],['book',3.4,2.4]], goal:['bed',-3.6,-1.6],
    win:'Out like a light.', fail:'Sleeping on the floor tonight.'}
]
export const interviewer = { x:2.5, z:-1.8 }
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
export const goalAt = scene => scene.goal && {x:scene.goal[1],z:scene.goal[2]}
export function target(g) {
  const s = g.stage, n = g.task
  if (g.phase !== 'playing') return null
  const item = (kind) => g.items.find(o => o.kind === kind && !o.gone && !o.hand)
  if (s === 2 && n < 2) return interviewer
  if (s === 4) return item('weight')
  if (s === 3) return item(['pizza','banana','coffee'][n])
  if (s === 1 && n === 2) return item('coffee')
  if (n === 0) return item(['alarm','bread',null,null,null,'pillow'][s])
  return goalAt(scenes[s])
}
export function action(g) {
  if (g.phase !== 'playing') return ''
  const {stage:s,task:n} = g
  if (s === 2) return ['shake','talk','jump'][n]
  if ((s === 4 && n === 2) || (s === 5 && n === 1)) return 'jump'
  if ((s === 1 && n === 2) || s === 3) return target(g) ? 'grab' : 'eat'
  return n === 1 && (s === 0 || s === 1) ? 'drop' : 'grab'
}
function enter(g) {
  const scene = scenes[g.stage]
  g.items = scene.objects.map(([kind,x,z]) => ({
    kind,x,z,y:.34,vx:0,vy:0,vz:0,spin:0,hand:null
  }))
  g.body = {x:0,y:0,z:1,vx:0,vy:0,vz:0,yaw:0,lean:0,tilt:0,wobble:0,fall:0,
    stride:0,talk:0,left:0,right:0}
  Object.assign(g,{phase:'playing',task:0,clock:scene.limit,notice:'',flash:0,previous:{}})
}
export function createGame(stage = 0) {
  const g = {stage,score:0,throws:0,falls:0,results:Array(stage).fill(null),employability:100}
  enter(g)
  return g
}
function say(g,text) {
  g.notice = text
  g.flash = 1.65
}
function finish(g,win) {
  const s = scenes[g.stage]
  if (g.stage === 2 && g.employability < 50) {
    win = false
    g.employability = 0
  }
  g.results.push(win)
  g.phase = 'break'
  g.clock = 3
  say(g,g.employability === 0 && g.stage === 2 ? 'Security will see you out.' : win ? s.win : s.fail)
}
function advance(g) {
  g.score += 100
  if (++g.task === scenes[g.stage].tasks.length) finish(g,true)
  else say(g,'+100')
}
const clamp = (n,l,h) => Math.min(h,Math.max(l,n))
const weight = o => o.kind === 'weight' ? 2.5 : 1
export function handPoint(b,side) {
  const sign = side === 'left' ? 1 : -1
  return {x:b.x+Math.cos(b.yaw)*sign*.78+Math.sin(b.yaw)*.72+b.lean*.52,
    z:b.z-Math.sin(b.yaw)*sign*.78+Math.cos(b.yaw)*.72,y:b.y+1.1}
}
function useArm(g,side) {
  const b = g.body, s = g.stage
  b[side] = .42
  const held = g.items.find(o => o.hand === side)
  if (held) {
    held.hand = null
    const goal = goalAt(scenes[s])
    if (g.task === 1 && ((s === 0 && held.kind === 'alarm') || (s === 1 && held.kind === 'bread'))
        && (distance(b,goal) < 1.9 || distance(held,goal) < 1.3)) {
      held.x = goal.x
      held.z = goal.z
      held.y = 1
      held.gone = true
      advance(g)
      return
    }
    held.vx = b.vx + Math.sin(b.yaw)*6
    held.vz = b.vz + Math.cos(b.yaw)*6
    held.vy = 4
    g.throws++
    b.wobble -= (side === 'left' ? 1 : -1)*1.6*weight(held)
    return
  }
  if (s === 2 && g.task === 0 && distance(b,interviewer) < 2) {
    b.yaw = Math.atan2(interviewer.x-b.x,interviewer.z-b.z)
    b[side] = .85
    advance(g)
    return
  }
  const next = target(g)
  const nearby = g.items.filter(o => !o.hand && !o.gone && distance(b,o) < 1.9)
  const obj = nearby.includes(next) ? next : nearby.sort((a,c)=>distance(a,b)-distance(c,b))[0]
  if (!obj) return say(g,'Move a little closer!')
  obj.hand = side
  if (obj.kind === 'laptop' && s === 2) {
    g.employability = Math.max(0,g.employability-35)
    say(g,'That’s company property!')
  }
}
function integrateItem(o,b,dt) {
  if (o.gone) return
  if (o.hand) {
    // A damped spring lets heavier props pull behind the hand on turns.
    const aim = handPoint(b,o.hand)
    for (const key of ['x','z','y']) {
      const v = 'v'+key
      o[v] += ((aim[key]-o[key])*170/weight(o)-o[v]*15)*dt
      o[key] += o[v]*dt
    }
    o.spin *= 1-dt*10
  } else {
    o.vy -= 17*dt
    o.y += o.vy*dt
    o.x += o.vx*dt
    o.z += o.vz*dt
    if (o.y < .32) {
      o.y = .32
      o.vy = Math.abs(o.vy) > .6 ? -o.vy*.38 : 0
      o.vx *= .86
      o.vz *= .86
    }
    for (const [k,limit] of [['x',5.45],['z',3.55]]) {
      if (Math.abs(o[k]) > limit) {
        o[k] = Math.sign(o[k])*limit
        o['v'+k] *= -.62
      }
    }
    if (o.y > .4) o.spin += dt*8
    else o.spin *= .8
  }
}
export function step(g,input,dt) {
  if (g.phase === 'done') return
  g.clock -= dt
  if (g.phase === 'break') {
    if (g.clock <= 0) {
      if (g.stage === scenes.length-1) g.phase = 'done'
      else { g.stage++; enter(g) }
    }
    return
  }
  if (g.clock <= 0) return finish(g,false)
  g.flash = Math.max(0,g.flash-dt)
  const b = g.body, held = g.items.filter(o=>o.hand)
  const mass = held.reduce((n,o)=>n+weight(o),0)
  const previous = g.previous
  const tap = k => input[k] && !previous[k]
  const x = input.x || 0, z = input.z || 0
  const speed = 4.6 / (Math.max(1,Math.hypot(x,z)) * (1+mass*.1))
  for (const k of ['talk','left','right','fall']) b[k] = Math.max(0,b[k]-dt)
  const walking = b.fall === 0 && (x||z)
  if (walking) {
    const a = Math.atan2(x,z)-b.yaw
    b.yaw += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*14)
  }
  const ax = ((walking ? speed*x : 0)-b.vx)*9
  b.vx += ax*dt
  b.vz += ((walking ? speed*z : 0)-b.vz)*9*dt
  b.x = clamp(b.x+b.vx*dt,-5.4,5.4)
  b.z = clamp(b.z+b.vz*dt,-3.5,3.5)
  b.lean += ((input.lean||0)-b.lean)*dt*10
  b.stride += Math.hypot(b.vx,b.vz)*dt*3.2
  b.wobble += (ax*.22 + b.lean*16 - b.tilt*30 - b.wobble*5)*dt
  b.tilt += b.wobble*dt
  if (!b.fall && Math.abs(b.tilt) > .74) {
    b.fall = 1.15
    b.tilt = b.wobble = 0
    g.falls++
    for (const obj of held) {
      obj.vx = b.vx + (obj.hand === 'left' ? 2 : -2)
      obj.vy = 2
      obj.vz = b.vz
      obj.hand = null
    }
    if (g.stage === 4 || (g.task === 1 && [0,1,5].includes(g.stage))) g.task = 0
    if (g.stage === 2) g.employability = Math.max(0,g.employability-20)
    say(g,held.length ? 'Butterfingers!' : 'Who moved the floor?')
  }
  if (!b.fall) {
    if (tap('jump') && b.y < .01) b.vy = 5.7
    for (const side of ['left','right']) if (tap(side) && g.phase==='playing') useArm(g,side)
    if (tap('talk')) b.talk = .64
  }
  b.vy -= 15*dt
  b.y = Math.max(0,b.y+b.vy*dt)
  if (!b.y) b.vy = 0
  g.previous = {...input}
  for (const o of g.items) integrateItem(o,b,dt)
  if (g.phase !== 'playing' || b.fall) return
  const s=g.stage, n=g.task, goal=goalAt(scenes[s])
  const has = kind => g.items.find(o => o.hand && o.kind === kind)
  if ((s === 0 || s === 1 || s === 5) && n < 2) {
    const got = has(['alarm','bread',null,null,null,'pillow'][s])
    if (got && !n) g.task = 1
    else if (!got && n) g.task = 0
    else if (got && s === 5 && b.y > .32 && distance(b,goal)<1.8) advance(g)
  } else if (s === 1 || s === 3) {
    const food = has(s === 1 ? 'coffee' : ['pizza','banana','coffee'][n])
    if (food && tap('talk')) {
      food.gone = true
      food.hand = null
      advance(g)
    }
  } else if (s === 2) {
    if (n === 1 && tap('talk') && distance(b,interviewer)<2.6) advance(g)
    else if (n === 2 && b.y > .32 && distance(b,goal)<1.6) advance(g)
  } else if (s === 4) {
    g.task = g.items.filter(o => o.hand && o.kind === 'weight').length
    if (g.task === 2 && b.y > .32) advance(g)
  }
}
