// ============================================================================
// PARA ESTUDIAR: ForgotPasswordPage.jsx (ruta "/recuperar")
// ----------------------------------------------------------------------------
// QUÉ ES: "¿Olvidaste tu contraseña?". Se llega desde el link del Login.
// DOS PASOS EN LA MISMA PÁGINA (useState `step`):
//   1. 'email': la persona escribe su email → POST /api/auth/forgot-password.
//      El back genera un código de 6 dígitos que vence en 15 minutos. Como no
//      hay servidor de mail, el "envío" se SIMULA: el código se imprime en la
//      consola del backend ([MAIL SIMULADO] ...). En la demo se copia de ahí.
//      El back responde 200 aunque el email no exista (para no revelar qué
//      emails tienen cuenta), así que el front siempre pasa al paso 2.
//   2. 'code': código + contraseña nueva →
//      POST /api/auth/reset-password?code=123456 con { email, password }.
//      200 → contraseña cambiada, se muestra el link para entrar.
//      400 → código incorrecto, vencido o ya usado.
// El email se guarda en el estado entre un paso y otro, así no hay que
//   escribirlo dos veces.
// ============================================================================
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import FormField from '../components/ui/FormField'
import { apiRequest } from '../data/api'
import { focusFirstError, hasErrors } from '../utils/form'
import { isRequired, isValidEmail, isValidPassword } from '../utils/validation'
import './AuthPages.css'

function ForgotPasswordPage() {
  // 'email' → pedir el código; 'code' → escribir código y contraseña nueva;
  // 'done' → contraseña cambiada.
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [failed, setFailed] = useState('')
  const [sending, setSending] = useState(false)

  async function handleEmailSubmit(event) {
    event.preventDefault()
    if (sending) return
    setFailed('')
    const found = {}
    if (!isRequired(email)) {
      found.email = 'Ingresá tu email.'
    } else if (!isValidEmail(email)) {
      found.email = 'El email no es válido. Ejemplo: nombre@correo.com'
    }
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    const result = await apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: email.trim().toLowerCase() },
    })
    setSending(false)
    if (!result.ok) {
      setFailed('No se pudo conectar con el servidor. Probá de nuevo en un rato.')
      return
    }
    setStep('code')
  }

  async function handleCodeSubmit(event) {
    event.preventDefault()
    if (sending) return
    setFailed('')
    const found = {}
    if (!/^\d{6}$/.test(code.trim())) {
      found.code = 'El código tiene 6 números.'
    }
    if (!isRequired(password)) {
      found.password = 'Ingresá una contraseña nueva.'
    } else if (!isValidPassword(password)) {
      found.password = 'La contraseña tiene que tener al menos 8 caracteres.'
    }
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    // El código va en la URL (?code=) y el email + la contraseña en el body,
    // igual que lo espera AuthController.resetPassword.
    const result = await apiRequest(`/api/auth/reset-password?code=${encodeURIComponent(code.trim())}`, {
      method: 'POST',
      body: { email: email.trim().toLowerCase(), password },
    })
    setSending(false)
    if (result.status === 400) {
      setFailed('El código no es correcto o ya venció. Revisalo o pedí uno nuevo.')
      return
    }
    if (!result.ok) {
      setFailed('No se pudo conectar con el servidor. Probá de nuevo en un rato.')
      return
    }
    setPassword('')
    setStep('done')
  }

  if (step === 'done') {
    return (
      <div className="auth-page">
        <PageHeader title="Contraseña actualizada" wave={false} />
        <Alert kind="success">Listo, ya podés entrar con tu contraseña nueva.</Alert>
        <Button to="/login" className="auth-submit">Ir a iniciar sesión</Button>
      </div>
    )
  }

  if (step === 'code') {
    return (
      <div className="auth-page">
        <PageHeader title="Ingresá el código" wave={false} />
        <p>
          Si <strong>{email}</strong> tiene una cuenta, le enviamos un código de 6 números.
          Vence en 15 minutos.
        </p>
        <form onSubmit={handleCodeSubmit} noValidate aria-label="Cambiar contraseña">
          <FormField
            id="code"
            label="Código"
            value={code}
            onChange={setCode}
            error={errors.code}
            placeholder="123456"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
          />
          <FormField
            id="password"
            label="Contraseña nueva"
            type="password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            hint="Al menos 8 caracteres."
            autoComplete="new-password"
            required
          />
          <Button type="submit" disabled={sending} className="auth-submit">
            {sending ? 'Enviando…' : 'Cambiar contraseña'}
          </Button>
          {failed && <Alert kind="error">{failed}</Alert>}
        </form>
        <p>
          ¿No te llegó? <button type="button" className="link-button" onClick={() => setStep('email')}>Pedir otro código</button>
        </p>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <PageHeader title="Recuperar contraseña" wave={false} />
      <p>Escribí el email de tu cuenta y te mandamos un código para crear una contraseña nueva.</p>
      <form onSubmit={handleEmailSubmit} noValidate aria-label="Recuperar contraseña">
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
        <Button type="submit" disabled={sending} className="auth-submit">
          {sending ? 'Enviando…' : 'Enviar código'}
        </Button>
        {failed && <Alert kind="error">{failed}</Alert>}
      </form>
      <p>
        <Link to="/login">Volver a iniciar sesión</Link>
      </p>
    </div>
  )
}

export default ForgotPasswordPage
