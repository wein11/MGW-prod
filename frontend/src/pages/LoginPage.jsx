import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import FormField from '../components/ui/FormField'
import { useApp } from '../context/AppContext'
import { focusFirstError, hasErrors } from '../utils/form'
import { isRequired, isValidEmail } from '../utils/validation'
import './AuthPages.css'

// Login contra el backend: si el email y la contraseña son correctos,
// AppContext guarda la sesión (usuario + token) y esta página redirige al inicio.
function LoginPage() {
  const { user, login } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  // '' = sin error; si no, el texto del Alert (credenciales o conexión).
  const [failed, setFailed] = useState('')
  const [sending, setSending] = useState(false)

  // Con sesión iniciada no tiene sentido ver el login: va al inicio.
  if (user) return <Navigate to="/" replace />

  function validate() {
    const found = {}
    if (!isRequired(email)) {
      found.email = 'Ingresá tu email.'
    } else if (!isValidEmail(email)) {
      found.email = 'El email no es válido. Ejemplo: nombre@correo.com'
    }
    if (!isRequired(password)) {
      found.password = 'Ingresá tu contraseña.'
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setFailed('')
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    // await: login() es async (hace un fetch), hay que esperar su respuesta:
    // 'ok', 'invalid' (credenciales) o 'error' (el back no respondió).
    const result = await login(email, password)
    if (result === 'error') {
      setSending(false)
      setFailed('No se pudo conectar con el servidor. Probá de nuevo en un rato.')
      return
    }
    if (result === 'invalid') {
      // Credenciales incorrectas: se avisa, se borra la contraseña y el foco
      // vuelve a ese campo para reintentar sin tocar el mouse.
      setSending(false)
      setFailed('El email o la contraseña no son correctos.')
      setPassword('')
      document.getElementById('password')?.focus()
    }
    // Si salió bien, user cambia y el <Navigate> de arriba redirige al inicio.
  }

  return (
    <div className="auth-page">
      <PageHeader title="Iniciar sesión" wave={false} />
      <form onSubmit={handleSubmit} noValidate aria-label="Iniciar sesión">
        <FormField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          error={errors.email}
          placeholder="tu@email.com"
          autoComplete="email"
          required
        />
        <FormField
          id="password"
          label="Contraseña"
          type="password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          autoComplete="current-password"
          required
        />
        <p className="auth-forgot">
          <Link to="/recuperar">¿Olvidaste tu contraseña?</Link>
        </p>
        <Button type="submit" disabled={sending} className="auth-submit">
          {sending ? 'Enviando…' : 'Entrar'}
        </Button>
        {failed && <Alert kind="error">{failed}</Alert>}
      </form>
      <p>
        ¿No tenés cuenta? <Link to="/registro">Registrate</Link>
      </p>
    </div>
  )
}

export default LoginPage
