// Four real WebSocket clients. Observe the server's broadcasts, but act only
// via the same keyboard controls as players. No test hooks in the game.
import { chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from '../server.mjs'
import { args } from './browser.mjs'
import { target, distance, ROLES } from '../game/simulation.js'

const server=createServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({args})
const clients=[], errors=[]
const click=(p,key)=>p.locator('[data-do="'+key+'"]:visible').click()
const folder='test-results/coop'
await mkdir(folder,{recursive:true})
async function join(i,code) {
  const page=await browser.newPage({viewport:{width:960,height:600}})
  const client={page,states:new Map()}
  clients.push(client)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',req=>errors.push(req.url()))
  page.on('console',m=>{if (m.type()==='error') errors.push(m.text())})
  page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const msg=JSON.parse(payload)
    if (msg.type==='state' && msg.game) {
      const g=msg.game
      client.game=g
      client.states.set([g.stage,g.phase,g.clock].join('/'),JSON.stringify(g))
      if (client.states.size>45) client.states.delete(client.states.keys().next().value)
    }
  }))
  await page.addInitScript(quality=>{
    localStorage.setItem('muted','true')
    localStorage.setItem('quality',quality)
  },i===0?'high':'low')
  await page.goto(url)
  await page.locator('#name').fill('Coop '+i)
  await click(page,i===0?'create':'join')
  if (code) {
    await page.locator('#code').fill(code)
    await click(page,'enter')
  }
  await page.waitForSelector('.invite strong')
  return page
}
async function waitUntil(check, label, timeout=10000) {
  const deadline=Date.now()+timeout
  while (Date.now()<deadline) {
    if(clients.every(c=>c.game && check(c.game))) return
    await new Promise(resolve=>setTimeout(resolve,20))
  }
  throw Error('Timed out at '+label+' '+JSON.stringify(clients[0].game))
}

function synced(label) {
  const latest=Array.from(clients[0].states.keys()).reverse().find(k=>clients.every(c=>c.states.has(k)))
  assert.ok(latest,label)
  assert.equal(new Set(clients.map(c=>c.states.get(latest))).size,1,label)
  console.log(label,'identical snapshot',latest)
}
try {
  const legs=await join(0)
  const code=await legs.locator('.invite strong').innerText()
  const head=await join(1,code), left=await join(2,code), right=await join(3,code)
  await legs.waitForSelector('.member:nth-child(4)')
  await click(legs,'start')
  await Promise.all(clients.map(async({page},i)=>{
    await page.waitForSelector('#focus:visible')
    const groups=page.locator('#commands .controls')
    assert.equal(await groups.count(),1)
    assert.ok(await groups.evaluate((el,name)=>el.classList.contains(name),ROLES[i]))
  }))
  async function approach() {
    const point=target(clients[0].game)
    for (let attempt=0;attempt<3;attempt++) {
      for(const [axis,negative,positive] of [['z','w','s'],['x','a','d']]) {
        const delta=point[axis]-clients[0].game.body[axis]
        if (Math.abs(delta)<.57) continue
        const dir=Math.sign(delta), key=dir>0?positive:negative
        await legs.keyboard.down(key)
        try {
          await waitUntil(g=>dir*(point[axis]-g.body[axis])<.57,'walking '+key,3500)
        } finally { await legs.keyboard.up(key) }
        await waitUntil(g=>Math.abs(g.body['v'+axis])<.6,'braking')
      }
      if (distance(point,clients[0].game.body)<1.14) return
    }
    throw Error('Missed '+JSON.stringify(point))
  }
  async function act(player,key,stage,task) {
    await player.keyboard.press(key)
    await waitUntil(g=>g.stage===stage && g.task===task, 'stage '+stage+' task '+task)
    synced('Stage '+stage+' task '+task)
  }
  await approach()
  await act(left,'q',0,1)
  await approach()
  await act(left,'q',0,2)
  await waitUntil(g=>g.stage===1,'breakfast')
  await approach()
  await act(right,'e',1,1)
  await approach()
  await act(right,'e',1,2)
  await approach()
  await left.keyboard.press('q')
  await waitUntil(g=>g.items.some(o=>o.kind==='coffee' && o.hand==='left'),'pick up coffee')
  await act(head,'f',1,3)
  await waitUntil(g=>g.stage===2,'interview')
  await Promise.all(clients.map(({page})=>page.waitForFunction(()=>document.querySelector('#title').textContent.includes('Hired'))))
  await approach()
  await act(right,'e',2,1)
  await act(head,'f',2,2)
  await approach()
  await act(legs,'Space',2,3)
  await waitUntil(g=>g.phase==='break' && g.results[2] && g.clock<1.9,'hired')
  await Promise.all(clients.map(({page},i)=>page.screenshot({path:folder+'/'+ROLES[i]+'.png'})))
  await waitUntil(g=>g.stage===3,'lunch')
  synced('Lunch')
  for (const [index,kind] of ['pizza','banana','coffee'].entries()) {
    await approach()
    const useLeft=index!==1
    await (useLeft ? left : right).keyboard.press(useLeft ? 'q' : 'e')
    await waitUntil(g=>g.items.some(o=>o.kind===kind && o.hand===(useLeft?'left':'right')),'hold '+kind)
    await act(head,'f',3,index+1)
  }
  await waitUntil(g=>g.stage===4,'gym')
  await approach()
  await act(left,'q',4,1)
  await approach()
  await act(right,'e',4,2)
  await act(legs,'Space',4,3)
  await waitUntil(g=>g.stage===5,'bedroom')
  await approach()
  await act(right,'e',5,1)
  await approach()
  await act(legs,'Space',5,2)
  await waitUntil(g=>g.phase==='done','results')
  synced('Final results')
  await Promise.all(clients.map(async ({page,game})=>{
    assert.deepEqual(game.results,[true,true,true,true,true,true])
    await page.getByRole('heading',{name:'Monday survived!'}).waitFor()
    assert.equal(await page.getByText('✓ Done',{exact:true}).count(),6)
  }))
  await legs.screenshot({path:folder+'/results.png'})
  assert.deepEqual(errors,[])
  console.log('Four players completed all six scenes with matching results')
} finally {
  await browser.close()
  server.close()
}
