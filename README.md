# RoomChat

RoomChat is a browser-based real-time chat application with named rooms. It was built in milestones as an AI-assisted software engineering interview assignment.

## Features

- Join, switch, and leave named rooms with a display name.
- Send live messages to the active room, including one copy for the sender.
- Validate room names, display names, and messages on the server.
- Assign message IDs and UTC timestamps on the server. Display timestamps in the browser's local time.
- Show connection status and reconnect automatically. Users explicitly rejoin their room after a disconnect.
- Handle acknowledgement timeouts and warn when message delivery is uncertain.
- Use a responsive layout, keyboard shortcuts, and a transcript that follows new messages when the reader is near the bottom.

## Technology stack

| Technology | Purpose |
| --- | --- |
| React | Renders the chat interface and manages local UI state. |
| Vite | Runs the frontend development server, proxies Socket.IO, and builds static frontend assets. |
| Node.js | Runs the backend and integration tests. |
| Express | Serves the HTTP health endpoint on the same HTTP server as Socket.IO. |
| Socket.IO | Manages live connections, room membership, broadcasts, acknowledgements, and reconnects. |
| Plain CSS | Styles the layout, transcript, forms, and focus states. |
| Node.js test runner | Runs the integration suite against the actual backend and Socket.IO clients. |

## Prerequisites

- **Minimum documented setup:** Node.js 22.12.0 with its bundled npm 10.9.0. This baseline meets the locked frontend tooling's Node requirement and supports the test script's glob on Windows. Use a supported Node.js release with its bundled npm. [Vite requirements](https://vite.dev/guide/#scaffolding-your-first-vite-project) · [Node.js 22.12.0 test runner](https://nodejs.org/download/release/v22.12.0/docs/api/test.html#running-tests-from-the-command-line) · [Node.js release index](https://nodejs.org/dist/index.json)
- **Development and verification:** Node.js 22.20.0 and npm 11.6.2.

## Installation and running locally

Install both packages from the repository root using their lockfiles:

```sh
npm --prefix server ci
npm --prefix client ci
```

Start the backend and frontend in separate terminals, both opened at the repository root:

**Terminal 1**

```sh
npm --prefix server start
```

**Terminal 2**

```sh
npm --prefix client run dev
```

- Open the [RoomChat frontend](http://localhost:5173/).
- The backend listens on port `3000` by default. [GET /health](http://localhost:3000/health) returns HTTP 200 with `{"status":"ok"}`.
- If you set a custom backend `PORT`, update the proxy target in `client/vite.config.js` to match.
- Press **Ctrl+C** in each terminal to stop the servers.

## Demonstration

1. Open three tabs. Join `gaming` in two tabs with different display names, and join `music` in the third.
2. Send a message from a `gaming` tab. Both `gaming` tabs show one copy with the sender name and local timestamp. The `music` tab stays empty.
3. Switch the sending tab to `music`. Its old transcript clears. Send again and check that only the two `music` tabs receive the new message.
4. Click **Leave Room** in one `music` tab. Its transcript clears and **Send** becomes unavailable.

## Architecture

The React client connects to its own origin. During development, Vite forwards `/socket.io` traffic, including WebSocket upgrades, to the Node HTTP server on port `3000`. Express serves `/health`, and Socket.IO uses the same server for room membership and messaging. Each socket belongs to at most one chat room. Internal room keys use a `chat:` prefix.

```text
room-chat/
├── client/
│   ├── src/                  # React UI, CSS, and shared Socket.IO client
│   ├── tests/roomchat.test.js  # Integration suite
│   ├── vite.config.js
│   └── package-lock.json
├── server/
│   ├── index.js              # Express and Socket.IO backend
│   └── package-lock.json
├── README.md
└── PROMPTS.md
```

### Socket.IO events

| Event | Direction | Payload | Successful acknowledgement |
| --- | --- | --- | --- |
| `room:join` | Client → server | `{ displayName, roomName }` | `{ ok: true, roomName }` with the normalized room name |
| `room:leave` | Client → server | No payload | `{ ok: true }`, including when the socket is already outside a room |
| `message:send` | Client → server | `{ text }` | `{ ok: true }` after the server emits the broadcast |
| `message:new` | Server → active room | `{ id, roomName, displayName, text, sentAt }` | — |

Rejected join and send requests receive `{ ok: false, error }`, where `error` is a human-readable message. The server trims inputs, accepts display names of 1–32 Unicode code points and messages of 1–500 code points, and normalizes room names to lowercase. Room names accept 1–40 ASCII letters, digits, hyphens, or underscores after trimming. Broadcasts contain a server-generated UUID and an ISO-8601 UTC `sentAt` value.

## Testing

After installing both packages, run these commands from the repository root:

```sh
npm --prefix client test
npm --prefix client run build
```

The integration suite starts an isolated backend on a dynamically assigned port, waits for readiness, and connects real Socket.IO clients. It closes its clients and child process when finished. The production frontend build is written to `client/dist/`.

The six automated test groups cover:

1. Health endpoint and Socket.IO connections.
2. Invalid room joins and rejection of sends before joining.
3. Room normalization, exact delivery counts, isolation, and server-controlled message metadata.
4. Message validation and the 500-code-point Unicode boundary.
5. Room switching, preserving membership after a rejected switch, and rejecting sends after leaving.
6. Repeat joins, reconnecting without membership, and sending after an explicit rejoin.

Separate development checks used real browser tabs for the UI, scrolling, local timestamps, and reconnection. Controlled browser diagnostics exercised timeouts and stale acknowledgements. The permanent suite covers the backend protocol.

## Engineering decisions

- **Server-owned membership and metadata.** The server validates room membership before accepting a send. It takes the sender and room from socket state and generates the ID and timestamp.
- **Render broadcasts.** The frontend adds messages only through `message:new` and deduplicates by message ID. The acknowledgement controls the pending UI and draft.
- **Guard stale callbacks.** The client associates a token with each pending request and clears it on disconnect. A callback from an earlier connection cannot update the new session.
- **Reset ambiguous membership.** If a join or leave acknowledgement times out, the client resets the connection and asks the user to join again. The server may already have acted.
- **Avoid automatic message retries.** A missing acknowledgement may follow a successful broadcast. The client warns about uncertain delivery and leaves any resend to the user.
- **Keep room state in memory.** Socket.IO's default adapter is sufficient for a single-server interview demo.

## Known limitations

- Users choose display names freely. There is no authentication or unique user identity.
- Messages have no persistent history or replay. A disconnected client can miss messages, and the local transcript clears when the client disconnects or changes rooms.
- Delivery is best-effort. An acknowledgement confirms server acceptance. Recipients send no delivery receipts.
- The server has no rate limiting, and the client transcript can grow for as long as a tab stays in a room.
- Room membership uses a single server and the default in-memory Socket.IO adapter.
- The Vite proxy is development configuration. Production hosting would need to serve the frontend and route Socket.IO traffic.

See [PROMPTS.md](PROMPTS.md) for the AI-assisted workflow, original milestone prompts, and development reflection.
