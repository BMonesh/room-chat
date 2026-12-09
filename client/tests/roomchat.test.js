import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { after, before, test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { io } from 'socket.io-client'

const WAIT_MS = 5000
const OBSERVATION_MS = 200
const accepted = { ok: true }
let backend
let url

before(async () => {
  const entry = fileURLToPath(new URL('../../server/index.js', import.meta.url))
  backend = spawn(process.execPath, [entry], {
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
    windowsHide: true,
  })

  const lines = createInterface({ input: backend.stdout })
  const ready = new Promise((resolve, reject) => {
    backend.once('error', reject)
    lines.once('close', () => reject(new Error('Backend exited before reporting its port')))
    lines.on('line', (line) => {
      const match = line.match(/^RoomChat server listening on port (\d+)$/)
      if (match) resolve(Number(match[1]))
    })
  })

  try {
    const port = await Promise.race([
      ready,
      delay(WAIT_MS, undefined, { ref: false }).then(() => {
        throw new Error('Timed out waiting for the RoomChat backend to start')
      }),
    ])
    url = `http://127.0.0.1:${port}`
  } finally {
    lines.close()
    backend.stdout.resume()
  }
})

after(async () => {
  if (!backend?.pid || backend.exitCode !== null || backend.signalCode !== null) return

  const exited = once(backend, 'exit', { signal: AbortSignal.timeout(WAIT_MS) })
  backend.kill('SIGKILL')
  await exited
})

async function connect(socket) {
  const connected = once(socket, 'connect', { signal: AbortSignal.timeout(WAIT_MS) })
  socket.connect()
  await connected
}

async function peer(t) {
  const socket = io(url, { autoConnect: false, forceNew: true, reconnection: false, timeout: WAIT_MS })
  t.after(() => socket.disconnect())

  const inbox = []
  socket.on('message:new', (message) => inbox.push(message))
  await connect(socket)
  return { socket, inbox }
}

function request(peer, event, ...args) {
  return peer.socket.timeout(WAIT_MS).emitWithAck(event, ...args)
}

async function join(peer, displayName, roomName) {
  const reply = await request(peer, 'room:join', { displayName, roomName })
  assert.deepEqual(reply, { ok: true, roomName: roomName.trim().toLowerCase() })
}

async function send(peer, text) {
  assert.deepEqual(await request(peer, 'message:send', { text }), accepted)
}

function assertRejected(reply) {
  assert.equal(reply.ok, false)
  assert.match(reply.error, /\S/)
}

async function expectDelivery(peers, expectedCounts, action) {
  const startingCounts = peers.map(({ inbox }) => inbox.length)
  await action()

  const counts = () => peers.map(({ inbox }, index) => inbox.length - startingCounts[index])
  const deadline = Date.now() + WAIT_MS
  while (counts().some((count, index) => count < expectedCounts[index])) {
    if (Date.now() >= deadline) assert.fail(`Timed out waiting for delivery. Received ${counts()}`)
    await delay(10)
  }

  // Give duplicate or misrouted events time to arrive before checking counts.
  await delay(OBSERVATION_MS)
  assert.deepEqual(counts(), expectedCounts)
  return peers.map(({ inbox }, index) => inbox.slice(startingCounts[index]))
}

test('health endpoint and Socket.IO connections are available', async (t) => {
  const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(WAIT_MS) })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })

  const [alice, bob] = await Promise.all([peer(t), peer(t)])
  assert.ok(alice.socket.id && bob.socket.id)
  assert.notEqual(alice.socket.id, bob.socket.id)
})

test('rejects invalid room joins and sending before a join', async (t) => {
  const [alice, bob] = await Promise.all([peer(t), peer(t)])
  await join(bob, 'Bob', 'validation')

  const invalidJoins = [
    null, [], 42, {}, { roomName: 'validation' },
    { displayName: ' ', roomName: 'validation' },
    { displayName: 'A'.repeat(33), roomName: 'validation' },
    { displayName: 'Alice', roomName: ' ' },
    { displayName: 'Alice', roomName: 'r'.repeat(41) },
    { displayName: 'Alice', roomName: 'invalid room' },
  ]
  for (const payload of invalidJoins) assertRejected(await request(alice, 'room:join', payload))
  assertRejected(await request(alice, 'room:join'))

  await expectDelivery([alice, bob], [0, 0], async () => {
    assertRejected(await request(alice, 'message:send', { text: 'Unjoined', roomName: 'validation' }))
  })
})

test('broadcasts one server-authored copy to each member of the normalized room', async (t) => {
  const peers = await Promise.all([peer(t), peer(t), peer(t)])
  const [alice, bob, carol] = peers
  await join(alice, '  Alice  ', '  GAMING  ')
  await join(bob, 'Bob', 'gaming')
  await join(carol, 'Carol', 'music')

  const spoof = { id: 'fake', displayName: 'Carol', roomName: 'music', sentAt: '2000-01-01T00:00:00.000Z' }
  const earliest = Date.now()
  const [[first], [copy]] = await expectDelivery(peers, [1, 1, 0], async () => {
    assert.deepEqual(await request(alice, 'message:send', { ...spoof, text: '  Hi\nthere  ' }), accepted)
  })
  assert.deepEqual(first, copy)
  assert.deepEqual(first, {
    id: first.id, displayName: 'Alice', roomName: 'gaming', text: 'Hi\nthere', sentAt: first.sentAt,
  })
  assert.match(first.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  const sentAt = new Date(first.sentAt)
  assert.equal(sentAt.toISOString(), first.sentAt)
  assert.ok(sentAt.getTime() >= earliest && sentAt.getTime() <= Date.now())

  const [[second]] = await expectDelivery(peers, [1, 1, 0], () => send(alice, 'Next'))
  assert.notEqual(second.id, first.id)
})

test('validates message payloads and the Unicode code-point limit', async (t) => {
  const peers = await Promise.all([peer(t), peer(t)])
  const [alice, bob] = peers
  await join(alice, 'Alice', 'length')
  await join(bob, 'Bob', 'length')

  const emoji = '🚀'
  await expectDelivery(peers, [0, 0], async () => {
    const invalid = [null, [], 'text', {}, { text: 42 }, { text: '' }, { text: ' \n ' },
      { text: 'x'.repeat(501) }, { text: emoji.repeat(501) }]
    for (const payload of invalid) assertRejected(await request(alice, 'message:send', payload))
    assertRejected(await request(alice, 'message:send'))
  })

  const boundary = emoji.repeat(500)
  const [[message], [copy]] = await expectDelivery(peers, [1, 1], () => send(alice, ` ${boundary} `))
  assert.equal(message.text, boundary)
  assert.deepEqual(copy, message)
})

test('routes sends after a switch, preserves rejected switches, and blocks sends after leave', async (t) => {
  const peers = await Promise.all([peer(t), peer(t), peer(t)])
  const [alice, bob, carol] = peers
  await join(alice, 'Alice', 'old')
  await join(bob, 'Bob', 'old')
  await join(carol, 'Carol', 'new')

  assertRejected(await request(alice, 'room:join', { displayName: 'Changed', roomName: 'invalid room' }))
  const [[original]] = await expectDelivery(peers, [1, 1, 0], () => send(alice, 'Still in old'))
  assert.equal(original.roomName, 'old')
  assert.equal(original.displayName, 'Alice')

  await join(alice, 'Alice', 'new')
  const [[switched]] = await expectDelivery(peers, [1, 0, 1], () => send(alice, 'Now in new'))
  assert.equal(switched.roomName, 'new')

  assert.deepEqual(await request(alice, 'room:leave'), accepted)
  await expectDelivery(peers, [0, 0, 0], async () => {
    assertRejected(await request(alice, 'message:send', { text: 'After leaving' }))
  })
})

test('repeat joins deliver once and reconnecting requires another join', async (t) => {
  const peers = await Promise.all([peer(t), peer(t)])
  const [alice, bob] = peers
  await join(alice, 'Alice', 'repeat')
  await join(bob, 'Bob', 'repeat')
  await join(alice, 'Alice Updated', ' REPEAT ')

  const [[message]] = await expectDelivery(peers, [1, 1], () => send(alice, 'One copy'))
  assert.equal(message.displayName, 'Alice Updated')

  const oldId = alice.socket.id
  alice.socket.disconnect()
  await connect(alice.socket)
  assert.notEqual(alice.socket.id, oldId)
  await expectDelivery(peers, [0, 1], async () => {
    assertRejected(await request(alice, 'message:send', { text: 'Before rejoining' }))
    await send(bob, 'Only the remaining member gets this')
  })

  await join(alice, 'Alice', 'repeat')
  await expectDelivery(peers, [1, 1], () => send(alice, 'After rejoining'))
})
