import { useState } from 'react'
import LoginForm from './components/LoginForm'
import { loadParticipant, saveParticipant } from './storage/participant'

function Gate({ children }) {
  const [participant, setParticipant] = useState(() => loadParticipant())

  function login(code) {
    saveParticipant(code)
    setParticipant(code)
  }

  if (!participant) return <LoginForm onLogin={login} />
  return children
}

export default Gate