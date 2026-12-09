import { useEffect, useRef, useState } from 'react'
import { socket } from './socket.js'
import './App.css'

const ACK_TIMEOUT = 5000

export default function App() {
  const [connectionStatus, setConnectionStatus] = useState('Connecting')
  const [displayName, setDisplayName] = useState('')
  const [roomName, setRoomName] = useState('')
  const [membership, setMembership] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')

  const activeRoom = useRef(null)
  const pendingRequest = useRef(null)

  useEffect(() => {
    function handleConnect() {
      setConnectionStatus('Connected')
    }

    function handleDisconnect() {
      activeRoom.current = null
      pendingRequest.current = null
      setConnectionStatus('Disconnected')
      setMembership(null)
      setMessages([])
      setDraft('')
      setPending(null)
      setError('')
    }

    function handleConnectError() {
      setConnectionStatus('Connection error')
    }

    function handleMessage(message) {
      if (!activeRoom.current || message.roomName !== activeRoom.current) return

      setMessages((previous) =>
        previous.some(({ id }) => id === message.id) ? previous : [...previous, message],
      )
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)
    socket.on('message:new', handleMessage)
    socket.connect()

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
      socket.off('message:new', handleMessage)
      activeRoom.current = null
      pendingRequest.current = null
      socket.disconnect()
    }
  }, [])

  function request(event, args, onSuccess) {
    if (!socket.connected || pendingRequest.current) return

    // A disconnect invalidates this token before another request can start.
    const token = Symbol(event)
    pendingRequest.current = token
    setPending(event)
    setError('')

    socket.timeout(ACK_TIMEOUT).emit(event, ...args, (ackError, result) => {
      if (pendingRequest.current !== token || !socket.connected) return

      pendingRequest.current = null
      setPending(null)

      if (ackError) {
        if (event === 'message:send') {
          setError('Delivery could not be confirmed. Your message may already have been sent.')
        } else {
          socket.disconnect()
          setConnectionStatus('Connecting')
          setError('The room change could not be confirmed. The connection was reset. Please join again.')
          socket.connect()
        }
        return
      }

      if (!result?.ok) {
        setError(result?.error || 'The server could not complete the request.')
        return
      }

      onSuccess(result)
    })
  }

  function handleJoin(event) {
    event.preventDefault()
    const name = displayName.trim()
    const room = roomName.trim()

    if (!name || [...name].length > 32) {
      setError('Display name must contain 1 to 32 characters.')
      return
    }

    if (!/^[A-Za-z0-9_-]{1,40}$/.test(room)) {
      setError('Room name must contain 1 to 40 ASCII letters, digits, hyphens, or underscores.')
      return
    }

    request('room:join', [{ displayName: name, roomName: room }], (result) => {
      if (activeRoom.current !== result.roomName) {
        setMessages([])
        setDraft('')
      }
      activeRoom.current = result.roomName
      setMembership({ roomName: result.roomName, displayName: name })
    })
  }

  function handleLeave() {
    if (!activeRoom.current) return

    request('room:leave', [], () => {
      activeRoom.current = null
      setMembership(null)
      setMessages([])
      setDraft('')
    })
  }

  function handleSend(event) {
    event.preventDefault()
    if (!activeRoom.current) return

    const text = draft.trim()
    if (!text || [...text].length > 500) {
      setError('Message must contain 1 to 500 characters.')
      return
    }

    request('message:send', [{ text }], () => setDraft(''))
  }

  function handleMessageKeyDown(event) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return

    event.preventDefault()
    if (!event.repeat && !pendingRequest.current) event.currentTarget.form.requestSubmit()
  }

  const connected = connectionStatus === 'Connected'
  const busy = pending !== null
  const canChat = connected && membership !== null

  return (
    <main>
      <h1>RoomChat</h1>
      <p role="status">Connection status: {connectionStatus}</p>

      <form className="room-form" onSubmit={handleJoin}>
        <label>
          Display name
          <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} readOnly={busy} />
        </label>
        <label>
          Room name
          <input value={roomName} onChange={(event) => setRoomName(event.target.value)} readOnly={busy} />
        </label>
        <div className="room-actions">
          <button type="submit" disabled={!connected || busy}>
            {pending === 'room:join' ? 'Joining…' : membership ? 'Switch Room' : 'Join Room'}
          </button>
          <button type="button" onClick={handleLeave} disabled={!canChat || busy}>
            {pending === 'room:leave' ? 'Leaving…' : 'Leave Room'}
          </button>
        </div>
      </form>

      <p role="status">
        {membership ? `Active room: ${membership.roomName} · Joined as ${membership.displayName}` : 'No active room'}
      </p>
      {error && <p className="error" role="alert">{error}</p>}

      <section aria-labelledby="messages-title">
        <h2 id="messages-title">Messages</h2>
        <div className="transcript" role="log" aria-labelledby="messages-title" tabIndex={0}>
          {messages.length ? (
            <ul>
              {messages.map(({ id, displayName, text }) => (
                <li key={id}>
                  <strong>{displayName}</strong>
                  <p className="message-text">{text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>No messages yet.</p>
          )}
        </div>
      </section>

      <form className="message-form" onSubmit={handleSend}>
        <label>
          Message
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleMessageKeyDown}
            disabled={!canChat}
            readOnly={busy}
            rows={3}
          />
        </label>
        <button type="submit" disabled={!canChat || busy}>
          {pending === 'message:send' ? 'Sending…' : 'Send'}
        </button>
      </form>
    </main>
  )
}
