import { useEffect, useState } from 'react'
import { socket } from './socket.js'

export default function App() {
  const [connectionStatus, setConnectionStatus] = useState('Connecting')

  useEffect(() => {
    function handleConnect() {
      setConnectionStatus('Connected')
    }

    function handleDisconnect() {
      setConnectionStatus('Disconnected')
    }

    function handleConnectError() {
      setConnectionStatus('Connection error')
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)
    socket.connect()

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
      socket.disconnect()
    }
  }, [])

  return (
    <main>
      <h1>RoomChat</h1>
      <p>A real-time chat app with rooms.</p>
      <p role="status">Connection status: {connectionStatus}</p>
    </main>
  )
}
