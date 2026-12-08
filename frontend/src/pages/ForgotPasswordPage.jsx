import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import FormField from '../components/ui/FormField'
import { useApp } from '../context/AppContext'
import { fakeRequest } from '../data/fakeRequest'
import { focusFirstError, hasErrors } from '../utils/form'
import { isRequired, isValidEmail } from '../utils/validation'
import './AuthPages.css'

// Recuperar contraseña. La respuesta es la MISMA exista o no la cuenta: si
// dijéramos "ese email no está registrado", cualquiera podría averiguar qué
// direcciones tienen cuenta en la plataforma probando de a una. Por eso esta
// pantalla nunca consulta las cuentas del Context.
function ForgotPasswordPage() {
  const { user } = useApp()
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  // Con sesión iniciada no tiene sentido recuperar la contraseña.
  if (user) return <Navigate to="/" replace />

  function validate() {
    const found = {}
    if (!isRequired(email)) {
      found.email = 'Ingresá tu email.'
    } else if (!isValidEmail(email)) {
      found.email = 'El email no es válido. Ejemplo: nombre@correo.com'
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    await fakeRequest(600)
    setSending(false)
    setSent(true)
  }

  return (
    <div className="auth-page">
      <PageHeader title="Recuperar contraseña" wave={false} />
      {sent ? (
        <>
          <Alert kind="success">
            Si hay una cuenta con ese email, te enviamos las instrucciones para cambiar la
            contraseña. Revisá tu correo y la carpeta de spam.
          </Alert>
          <Button to="/login" className="auth-submit">Volver a iniciar sesión</Button>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate aria-label="Recuperar contraseña">
          <FormField
            id="email"
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            error={errors.email}
            hint="Te mandamos un link para cambiar la contraseña."
            placeholder="tu@email.com"
            autoComplete="email"
            required
          />
          <Button type="submit" disabled={sending} className="auth-submit">
            {sending ? 'Enviando…' : 'Enviar instrucciones'}
          </Button>
        </form>
      )}
      <p>
        ¿Te acordaste? <Link to="/login">Iniciar sesión</Link>
      </p>
      <p className="field-hint">
        Entrega sin backend: el envío del correo está simulado.
      </p>
    </div>
  )
}

export default ForgotPasswordPage
