import { createServer as http } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomInt } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { WebSocketServer } from 'ws'
import { createGame, step, controls, rolesFor, gestures, BUTTONS } from './game/simulation.js'

const mime = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  woff2: 'font/woff2'
}
function sameOrigin(req) {
  if (!req.headers.origin) return true
  let origin
  try { origin = new URL(req.headers.origin) } catch { return false }
  if (origin.protocol !== 'http:' && origin.protocol !== 'https:') return false
  const hosts = [req.headers.host, req.headers['x-forwarded-host']]
    .filter(Boolean)
    .flatMap(v => String(v).split(','))
    .map(v => v.trim().toLowerCase())
    .filter(h => h && !/[\s/?#@]/.test(h))
  return hosts.some(h => {
    try { return new URL(origin.protocol + '//' + h).host === origin.host } catch { return false }
  })
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode = () => Array.from({length:4},()=>alphabet[randomInt(alphabet.length)]).join('')
const send = (socket,payload) => {
  if (socket.readyState === 1 && socket.bufferedAmount < 256000) socket.send(JSON.stringify(payload))
}
const broadcast = (r,payload) => r.players.forEach(p=>send(p.socket,payload))
function snapshot(r) {
  broadcast(r,{type:'state',code:r.code,host:r.host,game:r.game,
    players:r.players.map(({id,name,roles})=>({id,name,roles}))})
}
function assign(r) {
  r.players.forEach((p,i)=>{
    p.roles = rolesFor(i,r.players.length)
    p.input = {}
    p.taps = {}
  })
  snapshot(r)
}
export function createServer() {
  const rooms = new Map()
  let counter = 0
  const server = http(async (req,res)=>{
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return }
    try {
      let path = new URL(req.url,'http://local').pathname
      if (path === '/') path = '/index.html'
      const type = mime[path.split('.').pop()]
      if (!type || !/^\/(assets\/)?[A-Za-z0-9._-]+$/.test(path)) throw Error()
      const body = await readFile(new URL('./dist'+path,import.meta.url))
      res.writeHead(200,{'Content-Type':type,'Content-Length':body.length,'X-Content-Type-Options':'nosniff'})
      res.end(req.method === 'HEAD' ? undefined : body)
    } catch { res.writeHead(404).end() }
  })
  const ws = new WebSocketServer({server,path:'/play',maxPayload:2048})
  ws.on('connection',(socket,req)=>{
    if (!sameOrigin(req)) {
      socket.close(1008); return
    }
    socket.alive = true
    socket.on('pong', () => { socket.alive = true })
    const player = {id:String(++counter),socket,taps:{},input:{},last:0}
    let room, lastPing = 0, since = Date.now(), count = 0
    const error = message => send(socket,{type:'error',message})
    socket.on('error',()=>socket.terminate())
    socket.on('message',buf=>{
      const now = Date.now()
      if (now-since >= 1000) { since=now; count=0 }
      if (++count>120) return socket.close(1008)
      let m
      try { m=JSON.parse(buf) } catch { return }
      if (!m || typeof m !== 'object') return
      if (!room) {
        if (m.type!=='join' || !['join','quick','create'].includes(m.mode)) return
        if (m.mode==='join') {
          const match = rooms.get(String(m.code).toUpperCase())
          if (!match) return error('Room not found. Check the code.')
          if (match.players.length===4) return error('That room is full.')
          room = match
        } else if (m.mode==='quick') {
          room = [...rooms.values()].find(r=>r.public && r.players.length<4 && r.game.phase!=='done')
        }
        if (!room) {
          if (rooms.size>=100) return error('All rooms are busy. Try solo practice.')
          let code
          do { code=makeCode() } while (rooms.has(code))
          room = {code,players:[],host:player.id,public:m.mode==='quick',game:m.mode==='quick'?createGame():null}
          rooms.set(code,room)
        }
        player.name = typeof m.name==='string' && m.name.trim().slice(0,16) || 'Player'
        room.players.push(player)
        send(socket,{type:'welcome',id:player.id})
        return assign(room)
      }
      if (m.type==='input') {
        const next = controls(player.roles,m)
        for (const k of BUTTONS) if (next[k] && !player.input[k]) player.taps[k]=true
        player.input = next
        player.last = now
      }
      if (m.type==='ping' && gestures.includes(m.text) && now-lastPing>800) {
        broadcast(room,{type:'ping',id:player.id,text:m.text})
        lastPing=now
      }
      if (player.id !== room.host) return
      if (m.type==='shuffle' && !room.game) {
        room.players.push(room.players.shift())
        assign(room)
      }
      if ((m.type==='start' && !room.game) || (m.type==='again' && room.game?.phase==='done')) {
        room.game=createGame()
        assign(room)
      }
    })
    socket.on('close',()=>{
      if (!room) return
      room.players=room.players.filter(p=>p!==player)
      if (!room.players.length) rooms.delete(room.code)
      else {
        if (player.id===room.host) room.host=room.players[0].id
        assign(room)
      }
    })
  })
  // Simulate at a fixed 60 Hz, transmitting one snapshot per three ticks.
  let previous=performance.now(), bank=0, frame=0
  const timer = setInterval(()=>{
    const now=performance.now()
    bank += Math.min(250,now-previous)
    previous = now
    while (bank >= 1000/60) {
      bank -= 1000/60
      frame++
      for (const r of rooms.values()) {
        if (!r.game || r.game.phase==='done') continue
        const input = {}
        for (const p of r.players) {
          if (Date.now()-p.last < 600) Object.assign(input,p.input,p.taps)
          p.taps={}
        }
        step(r.game,input,1/60)
        if (frame%3===0 || r.game.phase==='done') snapshot(r)
      }
    }
  },1000/60)
  const heartbeat = setInterval(()=>{
    for (const client of ws.clients) {
      if (client.readyState !== 1) continue
      if (client.alive === false) { client.terminate(); continue }
      client.alive = false
      client.ping()
    }
  },25000)
  server.on('close',()=>{clearInterval(timer);clearInterval(heartbeat);ws.close()})
  return server
}
if (import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.PORT||4173), host=process.env.HOST||'0.0.0.0'
  createServer().listen(port,host,()=>console.log('One Brain Cell • http://'+host+':'+port))
}
