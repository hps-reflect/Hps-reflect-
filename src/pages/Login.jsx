import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

function Login() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [registerSuccess, setRegisterSuccess] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (tab === 'login') {
      const { error } = await signIn(email, password)
      if (error) {
        setError('E-Mail oder Passwort ungültig.')
      } else {
        navigate('/dashboard')
      }
    } else {
      if (!name.trim()) {
        setError('Bitte gib deinen Namen ein.')
        setLoading(false)
        return
      }
      if (password.length < 6) {
        setError('Passwort muss mindestens 6 Zeichen haben.')
        setLoading(false)
        return
      }
      const { error } = await signUp(email, password, name.trim())
      if (error) {
        setError(error.message || 'Registrierung fehlgeschlagen.')
      } else {
        setRegisterSuccess(true)
      }
    }

    setLoading(false)
  }

  if (registerSuccess) {
    return (
      <div className="login-wrap">
        <div className="login-box">
          <div className="login-logo">
            <div className="login-logo-title">HPS</div>
            <div className="login-logo-sub">Reflect</div>
          </div>
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <span style={{ fontSize: '2rem', color: 'var(--success)' }}>✓</span>
            <p style={{ color: 'var(--light)', fontSize: '0.95rem' }}>
              Konto erstellt. Bitte bestätige deine E-Mail-Adresse und melde dich dann an.
            </p>
            <button
              className="btn-ghost"
              onClick={() => { setTab('login'); setRegisterSuccess(false) }}
            >
              Zur Anmeldung
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="login-wrap">
      <div className="login-box">
        <div className="login-logo">
          <div className="login-logo-title">HPS</div>
          <div className="login-logo-sub">Reflect</div>
          <div className="login-logo-desc">Dein persönliches Coaching-Reflexionstool</div>
        </div>

        <div className="login-tabs">
          <button
            className={`login-tab${tab === 'login' ? ' login-tab--active' : ''}`}
            onClick={() => { setTab('login'); setError(null) }}
            type="button"
          >
            Anmelden
          </button>
          <button
            className={`login-tab${tab === 'register' ? ' login-tab--active' : ''}`}
            onClick={() => { setTab('register'); setError(null) }}
            type="button"
          >
            Registrieren
          </button>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {tab === 'register' && (
            <label>
              Name
              <input
                type="text"
                placeholder="Dein vollständiger Name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </label>
          )}

          <label>
            E-Mail
            <input
              type="email"
              placeholder="deine@email.de"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          <label>
            Passwort
            <input
              type="password"
              placeholder={tab === 'register' ? 'Mindestens 6 Zeichen' : '••••••••'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {error && <div className="error-box">{error}</div>}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ marginTop: '0.5rem' }}
          >
            {loading
              ? 'Bitte warten …'
              : tab === 'login' ? 'Anmelden' : 'Konto erstellen'
            }
          </button>
        </form>
      </div>
    </div>
  )
}

export default Login
