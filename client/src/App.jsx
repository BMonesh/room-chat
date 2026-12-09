import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { socket } from './socket.js'
import './App.css'

const ACK_TIMEOUT = 5000
const NEAR_BOTTOM = 48
const UNCONFIRMED_DELIVERY = 'Delivery could not be confirmed. Your message may already have been sent.'
const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

function formatMessageTime(sentAt) {
  if (typeof sentAt !== 'string') return null

  const date = new Date(sentAt)
  if (Number.isNaN(date.getTime()) || date.toISOString() !== sentAt) return null

  return timeFormatter.format(date)
}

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
  const transcriptRef = useRef(null)
  const followLatest = useRef(true)

  useEffect(() => {
    function handleConnect() {
      setConnectionStatus('Connected')
    }

    function handleDisconnect() {
      const sendWasPending = pendingRequest.current?.event === 'message:send'
      activeRoom.current = null
      pendingRequest.current = null
      setConnectionStatus('Disconnected')
      setMembership(null)
      setMessages([])
      setDraft('')
      setPending(null)
      setError(sendWasPending ? UNCONFIRMED_DELIVERY : '')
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

  useLayoutEffect(() => {
    const transcript = transcriptRef.current
    if (followLatest.current) transcript.scrollTop = transcript.scrollHeight
  }, [messages])

  function handleTranscriptScroll(event) {
    const { scrollHeight, clientHeight, scrollTop } = event.currentTarget
    followLatest.current = scrollHeight - clientHeight - scrollTop <= NEAR_BOTTOM
  }

  function request(event, args, onSuccess) {
    if (!socket.connected || pendingRequest.current) return

    // A disconnect invalidates this token before another request can start.
    const token = { event }
    pendingRequest.current = token
    setPending(event)
    setError('')

    socket.timeout(ACK_TIMEOUT).emit(event, ...args, (ackError, result) => {
      if (pendingRequest.current !== token || !socket.connected) return

      pendingRequest.current = null
      setPending(null)

      if (ackError) {
        if (event === 'message:send') {
          setError(UNCONFIRMED_DELIVERY)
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
        followLatest.current = true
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
      <header className="app-header">
        <h1>RoomChat</h1>
        <p className="connection-status" role="status" data-state={connectionStatus}>
          <span className="status-dot" aria-hidden="true" />
          Connection status: {connectionStatus}
        </p>
      </header>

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
          <button className="primary" type="submit" disabled={!connected || busy}>
            {pending === 'room:join' ? 'Joining…' : membership ? 'Switch Room' : 'Join Room'}
          </button>
          <button type="button" onClick={handleLeave} disabled={!canChat || busy}>
            {pending === 'room:leave' ? 'Leaving…' : 'Leave Room'}
          </button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="chat-panel" aria-labelledby="messages-title">
        <div className="room-header">
          <h2 id="messages-title">Messages</h2>
          <p role="status">
            {membership ? `Active room: ${membership.roomName} · Joined as ${membership.displayName}` : 'No active room'}
          </p>
        </div>
        <div
          className="transcript"
          ref={transcriptRef}
          onScroll={handleTranscriptScroll}
          role="log"
          aria-labelledby="messages-title"
          tabIndex={0}
        >
          {messages.length ? (
            <ul>
              {messages.map(({ id, displayName, text, sentAt }) => {
                const time = formatMessageTime(sentAt)

                return (
                  <li key={id}>
                    <div className="message-meta">
                      <strong>{displayName}</strong>
                      {time && <time dateTime={sentAt}>{time}</time>}
                    </div>
                    <p className="message-text">{text}</p>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="empty-transcript">No messages yet.</p>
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
            aria-describedby="message-shortcuts"
          />
        </label>
        <div className="composer-actions">
          <p id="message-shortcuts">Enter to send · Shift+Enter for a new line</p>
          <button className="primary" type="submit" disabled={!canChat || busy}>
            {pending === 'message:send' ? 'Sending…' : 'Send'}
          </button>
        </div>
      </form>
    </main>
  )
}
