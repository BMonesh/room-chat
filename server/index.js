import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import express from 'express'
import { Server } from 'socket.io'

const app = express()
const server = createServer(app)
const io = new Server(server)
const port = Number(process.env.PORT || 3000)

function validateRoomJoin(payload) {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Room join requires an object with a display name and room name.' }
  }

  if (typeof payload.displayName !== 'string' || typeof payload.roomName !== 'string') {
    return { error: 'Display name and room name must be strings.' }
  }

  const displayName = payload.displayName.trim()
  const roomName = payload.roomName.trim()

  if (!displayName || [...displayName].length > 32) {
    return { error: 'Display name must contain 1 to 32 characters.' }
  }

  if (roomName.length < 1 || roomName.length > 40) {
    return { error: 'Room name must contain 1 to 40 characters.' }
  }

  if (!/^[A-Za-z0-9_-]+$/.test(roomName)) {
    return { error: 'Room name may contain only ASCII letters, digits, hyphens, and underscores.' }
  }

  return { displayName, roomName: roomName.toLowerCase() }
}

function validateMessage(payload) {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Message requires an object with a text field.' }
  }

  if (typeof payload.text !== 'string') {
    return { error: 'Message text must be a string.' }
  }

  const text = payload.text.trim()

  if (!text) return { error: 'Message text cannot be empty.' }
  if ([...text].length > 500) return { error: 'Message text must contain at most 500 characters.' }

  return { text }
}

function acknowledge(callback, result) {
  if (typeof callback === 'function') callback(result)
}

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' })
})

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`)

  socket.on('room:join', (payload, callback) => {
    // Socket.IO passes the ack as the first argument when the payload is omitted.
    const reply = typeof payload === 'function' ? payload : callback
    const { displayName, roomName, error } = validateRoomJoin(payload)

    if (error) {
      acknowledge(reply, { ok: false, error })
      return
    }

    const previousRoom = socket.data.roomName

    if (previousRoom !== roomName) {
      if (previousRoom) socket.leave(`chat:${previousRoom}`)
      socket.join(`chat:${roomName}`)
    }

    socket.data.roomName = roomName
    socket.data.displayName = displayName
    acknowledge(reply, { ok: true, roomName })
  })

  socket.on('room:leave', (callback) => {
    const { roomName } = socket.data

    if (roomName) socket.leave(`chat:${roomName}`)
    delete socket.data.roomName
    delete socket.data.displayName
    acknowledge(callback, { ok: true })
  })

  socket.on('message:send', (payload, callback) => {
    const reply = typeof payload === 'function' ? payload : callback
    const { roomName, displayName } = socket.data
    const room = `chat:${roomName}`

    if (!roomName || !displayName || !socket.rooms.has(room)) {
      acknowledge(reply, { ok: false, error: 'Join a room before sending a message.' })
      return
    }

    const { text, error } = validateMessage(payload)

    if (error) {
      acknowledge(reply, { ok: false, error })
      return
    }

    io.to(room).emit('message:new', {
      id: randomUUID(),
      roomName,
      displayName,
      text,
      sentAt: new Date().toISOString(),
    })
    acknowledge(reply, { ok: true })
  })

  socket.on('disconnect', (reason) => {
    console.log(`Socket disconnected: ${socket.id} (${reason})`)
  })
})

server.listen(port, () => {
  console.log(`RoomChat server listening on port ${server.address().port}`)
})
