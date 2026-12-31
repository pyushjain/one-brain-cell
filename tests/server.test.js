import assert from 'node:assert/strict'
import { on, once } from 'node:events'
import test from 'node:test'
import WebSocket from 'ws'
import { createServer } from '../server.mjs'

async function openServer(t) {
  const server = createServer()
  const clients = new Set()
  t.after(async () => {
    for (const socket of clients) socket.terminate()
    await new Promise(resolve => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = `ws://127.0.0.1:${server.address().port}/play`

  return async function connect() {
    const socket = new WebSocket(address)
    clients.add(socket)
    socket.once('close', () => clients.delete(socket))
    const messages = on(socket, 'message', { close: ['close'], signal: AbortSignal.timeout(4500) })
    await once(socket, 'open')

    async function next(matches) {
      while (true) {
        const { value, done } = await messages.next()
        assert.equal(done, false, 'Socket closed before the expected message')
        const message = JSON.parse(value[0])
        if (matches(message)) return message
      }
    }

    return {
      send(message) {
        socket.send(JSON.stringify(message))
      },
      next,
      state(matches = () => true) {
        return next(message => message.type === 'state' && matches(message))
      },
      async close() {
        const closed = once(socket, 'close')
        socket.close()
        await closed
      },
    }
  }
}

async function join(client, mode, name, code) {
  client.send({ type: 'join', mode, name, code })
  const welcome = await client.next(message => message.type === 'welcome' || message.type === 'error')
  assert.equal(welcome.type, 'welcome', welcome.message)
  return { id: welcome.id, state: await client.state() }
}

function roster(state) {
  return state.players.map(({ id, roles }) => [id, roles])
}

test('private lobby joins by code, reserves host controls, shuffles roles and migrates the host', { timeout: 5000 }, async t => {
  const connect = await openServer(t)
  const owner = await connect()
  const guest = await connect()
  const lobby = await join(owner, 'create', '  Host  ')
  assert.equal(lobby.state.host, lobby.id)
  assert.equal(lobby.state.game, null)
  assert.equal(lobby.state.players[0].name, 'Host')

  guest.send({ type: 'join', mode: 'join', name: 'Guest', code: '!' })
  assert.match((await guest.next(message => message.type === 'error')).message, /room not found/i)
  const guestLobby = await join(guest, 'join', 'Guest', lobby.state.code.toLowerCase())
  assert.equal(guestLobby.state.code, lobby.state.code)
  assert.equal(guestLobby.state.host, lobby.id)
  assert.deepEqual(roster(guestLobby.state), [[lobby.id, ['legs', 'head']], [guestLobby.id, ['left', 'right']]])

  guest.send({ type: 'shuffle' })
  guest.send({ type: 'start' })
  guest.send({ type: 'ping', text: 'Wait!' })
  const barrier = await guest.next(message => message.type === 'state' || message.type === 'ping')
  assert.deepEqual(barrier, { type: 'ping', id: guestLobby.id, text: 'Wait!' })

  owner.send({ type: 'shuffle' })
  const shuffled = await guest.state()
  assert.equal(shuffled.host, lobby.id)
  assert.equal(shuffled.game, null)
  assert.deepEqual(roster(shuffled), [[guestLobby.id, ['legs', 'head']], [lobby.id, ['left', 'right']]])

  await owner.close()
  const migrated = await guest.state(state => state.players.length === 1)
  assert.equal(migrated.host, guestLobby.id)
  assert.deepEqual(roster(migrated), [[guestLobby.id, ['legs', 'head', 'left', 'right']]])
  guest.send({ type: 'start' })
  const started = await guest.state(state => state.game !== null)
  assert.equal(started.game.phase, 'playing')
  assert.equal(started.game.stage, 0)
})

test('quick play fills a running public room while private lobbies accept code joins', { timeout: 5000 }, async t => {
  const connect = await openServer(t)
  const privateHost = await connect()
  const privateLobby = await join(privateHost, 'create', 'Private')
  const first = await connect()
  const publicRoom = await join(first, 'quick', 'Quick host')
  assert.notEqual(publicRoom.state.code, privateLobby.state.code)
  assert.equal(publicRoom.state.game.phase, 'playing')

  const publicPlayers = [publicRoom.id]
  for (let size = 2; size <= 4; size++) {
    const client = await connect()
    const member = await join(client, 'quick', `Player ${size}`)
    publicPlayers.push(member.id)
    assert.equal(member.state.code, publicRoom.state.code)
    assert.equal(member.state.host, publicRoom.id)
    assert.deepEqual(member.state.players.map(player => player.id), publicPlayers)
    assert.equal(member.state.game.phase, 'playing')
    if (size === 4) {
      assert.deepEqual(roster(member.state), publicPlayers.map((id, index) => [id, [['legs'], ['head'], ['left'], ['right']][index]]))
    }
  }

  const overflow = await connect()
  overflow.send({ type: 'join', mode: 'join', code: publicRoom.state.code })
  assert.match((await overflow.next(message => message.type === 'error')).message, /room is full/i)
  const newRoom = await join(overflow, 'quick', 'New host')
  assert.notEqual(newRoom.state.code, publicRoom.state.code)
  assert.notEqual(newRoom.state.code, privateLobby.state.code)
  assert.equal(newRoom.state.host, newRoom.id)
  assert.equal(newRoom.state.players.length, 1)
  assert.equal(newRoom.state.game.phase, 'playing')

  const invited = await connect()
  const invitedLobby = await join(invited, 'join', 'Invited', privateLobby.state.code)
  assert.deepEqual(invitedLobby.state.players.map(player => player.id), [privateLobby.id, invitedLobby.id])
  assert.equal(invitedLobby.state.game, null)
})

test('server enforces role controls, preserves a brief button press and expires movement input', { timeout: 5000 }, async t => {
  const connect = await openServer(t)
  const legs = await connect()
  const arms = await connect()
  const lobby = await join(legs, 'create', 'Legs and head')
  await join(arms, 'join', 'Arms', lobby.state.code)
  legs.send({ type: 'start' })
  const started = await legs.state(state => state.game !== null)

  arms.send({ type: 'input', x: 1, z: -1, jump: true, talk: true })
  arms.send({ type: 'ping', text: 'Go!' })
  await legs.next(message => message.type === 'ping' && message.text === 'Go!')
  const stationary = await legs.state(state => state.game.clock < started.game.clock - 0.15)
  assert.equal(stationary.game.body.x, 0)
  assert.equal(stationary.game.body.y, 0)
  assert.equal(stationary.game.body.z, 1)
  assert.equal(stationary.game.body.talk, 0)

  // Send both events in the same turn so the server can receive press and release between ticks.
  arms.send({ type: 'input', left: true })
  arms.send({ type: 'input', left: false })
  const reached = await legs.state(state => state.game.body.left > 0)
  assert.equal(reached.game.notice, 'Move a little closer!')

  legs.send({ type: 'input', x: 1, jump: true, right: true })
  const jumping = await legs.state(state => state.game.body.y > 0.15 && state.game.body.vx > 0)
  assert.equal(jumping.game.body.right, 0)
  const stopped = await legs.state(state => state.game.clock < jumping.game.clock - 1.2)
  assert.ok(stopped.game.body.x > 1, 'A single authorized movement packet moves the body')
  assert.ok(stopped.game.body.x < 4, 'The body must stop before reaching the edge with stale movement')
  assert.ok(Math.abs(stopped.game.body.vx) < 0.1, 'Stale movement stops accelerating the body')
  assert.equal(stopped.game.body.y, 0)
})

test('websocket origin check allows reverse-proxy HTTPS hosts and rejects cross-origin clients', { timeout: 5000 }, async t => {
  const server = createServer()
  const clients = new Set()
  t.after(async () => {
    for (const socket of clients) socket.terminate()
    await new Promise(resolve => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = `ws://127.0.0.1:${server.address().port}/play`

  async function attempt(headers) {
    const socket = new WebSocket(address, { headers })
    clients.add(socket)
    socket.once('close', () => clients.delete(socket))
    await once(socket, 'open')
    socket.send(JSON.stringify({ type: 'join', mode: 'create', name: 'Proxy' }))
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for server response')), 2000)
      socket.once('message', buf => {
        clearTimeout(timer)
        resolve({ accepted: true, message: JSON.parse(buf) })
        socket.close()
      })
      socket.once('close', code => {
        clearTimeout(timer)
        resolve({ accepted: false, code })
      })
    })
  }

  const directHttps = await attempt({
    Host: 'one-brain-cell.up.railway.app',
    Origin: 'https://one-brain-cell.up.railway.app',
    'X-Forwarded-Proto': 'https',
  })
  assert.equal(directHttps.accepted, true)
  assert.equal(directHttps.message.type, 'welcome')

  const defaultPort = await attempt({
    Host: 'one-brain-cell.up.railway.app:443',
    Origin: 'https://one-brain-cell.up.railway.app',
    'X-Forwarded-Proto': 'https',
  })
  assert.equal(defaultPort.accepted, true)

  const forwardedHost = await attempt({
    Host: '127.0.0.1:8080',
    'X-Forwarded-Host': 'one-brain-cell.up.railway.app',
    'X-Forwarded-Proto': 'https',
    Origin: 'https://one-brain-cell.up.railway.app',
  })
  assert.equal(forwardedHost.accepted, true)

  const crossOrigin = await attempt({
    Host: 'one-brain-cell.up.railway.app',
    Origin: 'https://evil.example',
  })
  assert.equal(crossOrigin.accepted, false)
  assert.equal(crossOrigin.code, 1008)
})
