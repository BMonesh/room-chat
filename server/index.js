import { createServer } from 'node:http'
import express from 'express'

const app = express()
const server = createServer(app)
const port = Number(process.env.PORT || 3000)

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' })
})

server.listen(port, () => {
  console.log(`RoomChat server listening on port ${server.address().port}`)
})
