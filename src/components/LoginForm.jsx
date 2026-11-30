import { useState } from 'react'

const PATTERN = /^[\p{L}\p{N}_-]{2,20}$/u

function LoginForm({ onLogin }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  function submit(e) {
    e.preventDefault()
    const value = code.trim()
    if (!PATTERN.test(value)) {
      setError(
        '2 ile 20 karakter arasında olmalı; harf, rakam, _ ve - kullanabilirsin.'
      )
      return
    }
    onLogin(value)
  }

  return (
    <div className="login">
      <form className="card login-card" onSubmit={submit}>
        <h2>Python Mikro Öğrenme</h2>
        <p className="intro">
          Başlamak için bir katılımcı kodu veya takma ad yaz. Gerçek adını
          yazman gerekmez. Sonuçların yalnızca bu tarayıcıda saklanır.
        </p>
        <input
          className="login-input"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Örnek: ece01"
          maxLength={20}
          autoFocus
        />
        {error && <p className="error">{error}</p>}
        <button className="next" type="submit">
          Başla
        </button>
      </form>
    </div>
  )
}

export default LoginForm