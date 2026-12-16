// ============================================================================
// PARA ESTUDIAR: PaymentStep.jsx (paso 2: datos de la tarjeta)
// ----------------------------------------------------------------------------
// QUÉ ES: el formulario de pago simulado (nombre, número, vencimiento, CVV y
//   aceptar la política).
// FORMATO MIENTRAS SE ESCRIBE: formatCardNumber agrupa de a 4 dígitos.
//   setField(key, format) aplica el formato antes de guardar en el estado.
// VENCIMIENTO: <input type="month"> (calendario de mes y año) con min = mes
//   actual, así no se puede escribir texto libre ni elegir un mes vencido.
// VALIDACIONES: Luhn (isValidCardNumber), vencimiento no vencido
//   (isValidExpiry), CVV de 3 o 4 dígitos, privacidad aceptada.
// AUTOCOMPLETE (cc-name, cc-number...): le dice al navegador qué dato es cada
//   campo para ofrecer autocompletar la tarjeta guardada.
// DATOS SENSIBLES: los datos viven SOLO en este componente: la tarjeta NO se
//   manda al back (el cobro es simulado). Al terminar se llama a
//   onPaid(maskCard(numero)) → hacia afuera solo sale "•••• 1111". onPaid
//   devuelve false si el back no pudo pasar el plan a Premium.
//   Al pasar al paso 3 este componente se desmonta y React borra su estado.
// "Volver" (onBack) también descarta lo escrito.
// ============================================================================
import { useState } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import FormField from '../../components/ui/FormField'
import PrivacyConsent from '../../components/ui/PrivacyConsent'
import { focusFirstError, hasErrors } from '../../utils/form'
import { formatPrice } from '../../utils/format'
import {
  isRequired,
  isValidCardNumber,
  isValidCvv,
  isValidExpiry,
  MAX_CARD_YEARS,
  maskCard,
} from '../../utils/validation'
import { plans } from '../../data/mockData'

const PREMIUM = plans.find(plan => plan.id === 'PREMIUM')

// Ayuda de tipeo: deja solo dígitos y arma el formato mientras se escribe,
// así la persona no tiene que poner los espacios a mano.
function formatCardNumber(value) {
  return value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
}

// Mes actual en formato "AAAA-MM", el que usa <input type="month">.
// Es el mínimo del calendario de vencimiento: una tarjeta que vence este mes
// todavía sirve, una del mes pasado no.
function currentMonth() {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
}

// Último mes que se puede elegir: diciembre de dentro de MAX_CARD_YEARS años.
// Es el máximo del calendario (no deja elegir, por ejemplo, 2150).
function lastAllowedMonth() {
  return `${new Date().getFullYear() + MAX_CARD_YEARS}-12`
}

// Paso 2: datos de la tarjeta. IMPORTANTE (datos sensibles): el número, el
// vencimiento y el CVV viven solo en el estado de este componente. Nunca se
// escriben en localStorage/sessionStorage ni en la consola, y al pasar al
// paso 3 el componente se desmonta, así que React los descarta. Hacia afuera
// solo sale el número enmascarado ("•••• 1111").
function PaymentStep({ onBack, onPaid }) {
  const [form, setForm] = useState({ cardName: '', cardNumber: '', cardExpiry: '', cardCvv: '' })
  const [accepted, setAccepted] = useState(false)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')

  function setField(key, format = value => value) {
    return value => setForm(current => ({ ...current, [key]: format(value) }))
  }

  // Las claves se agregan en el orden de los campos en pantalla: así
  // focusFirstError lleva el foco al primero que falló.
  function validate() {
    const found = {}
    if (!isRequired(form.cardName)) {
      found.cardName = 'Ingresá el nombre como figura en la tarjeta.'
    }
    if (!isRequired(form.cardNumber)) {
      found.cardNumber = 'Ingresá el número de tarjeta.'
    } else if (!isValidCardNumber(form.cardNumber)) {
      found.cardNumber = 'El número de tarjeta no es válido. Revisalo.'
    }
    // El calendario ya no deja escribir texto ni elegir meses pasados; esta
    // validación queda de respaldo (por ejemplo, navegadores sin calendario).
    if (!isRequired(form.cardExpiry)) {
      found.cardExpiry = 'Elegí el mes y el año de vencimiento.'
    } else if (!isValidExpiry(form.cardExpiry)) {
      found.cardExpiry = `La tarjeta está vencida o la fecha no es válida (máximo ${MAX_CARD_YEARS} años desde hoy).`
    }
    if (!isRequired(form.cardCvv)) {
      found.cardCvv = 'Ingresá el código de seguridad.'
    } else if (!isValidCvv(form.cardCvv)) {
      found.cardCvv = 'El CVV tiene 3 o 4 dígitos.'
    }
    if (!accepted) {
      found.privacy = 'Tenés que aceptar la Política de privacidad para pagar.'
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setSendError('')
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    const paid = await onPaid(maskCard(form.cardNumber))
    if (!paid) {
      setSending(false)
      setSendError('No se pudo activar Premium. Revisá tu conexión y probá de nuevo.')
    }
  }

  return (
    <section className="section" aria-label="Pago">
      <div className="container payment">
        <form className="payment-form" onSubmit={handleSubmit} noValidate aria-label="Datos de la tarjeta">
          {hasErrors(errors) && (
            <Alert kind="error">Revisá los campos marcados antes de pagar.</Alert>
          )}
          {sendError && <Alert kind="error">{sendError}</Alert>}
          <FormField
            id="cardName"
            label="Nombre en la tarjeta"
            value={form.cardName}
            onChange={setField('cardName')}
            error={errors.cardName}
            placeholder="Como figura en la tarjeta"
            autoComplete="cc-name"
            required
          />
          <FormField
            id="cardNumber"
            label="Número de tarjeta"
            value={form.cardNumber}
            onChange={setField('cardNumber', formatCardNumber)}
            error={errors.cardNumber}
            placeholder="0000 0000 0000 0000"
            autoComplete="cc-number"
            inputMode="numeric"
            required
          />
          <div className="field-row">
            {/* type="month": el navegador muestra un calendario de mes y año,
                así no se puede escribir cualquier cosa. min = mes actual (los
                meses anteriores aparecen deshabilitados) y max = tope de años. */}
            <FormField
              id="cardExpiry"
              label="Vencimiento"
              type="month"
              min={currentMonth()}
              max={lastAllowedMonth()}
              value={form.cardExpiry}
              onChange={setField('cardExpiry')}
              error={errors.cardExpiry}
              autoComplete="cc-exp"
              required
            />
            <FormField
              id="cardCvv"
              label="CVV"
              type="password"
              value={form.cardCvv}
              onChange={setField('cardCvv', value => value.replace(/\D/g, '').slice(0, 4))}
              error={errors.cardCvv}
              placeholder="123"
              autoComplete="cc-csc"
              inputMode="numeric"
              required
            />
          </div>
          <PrivacyConsent checked={accepted} onChange={setAccepted} error={errors.privacy} />
          <p className="field-hint">No guardamos ningún dato de tu tarjeta.</p>
          <div className="form-actions">
            <Button type="submit" disabled={sending}>
              {sending ? 'Enviando…' : `Pagar ${formatPrice(PREMIUM.price)}`}
            </Button>
            <Button variant="secondary" onClick={onBack} disabled={sending}>Volver</Button>
          </div>
        </form>

        <aside className="summary" aria-labelledby="summary-title">
          <h2 id="summary-title">Resumen</h2>
          <dl>
            <div><dt>Plan Premium</dt><dd>{formatPrice(PREMIUM.price)} / mes</dd></div>
            <div><dt>Facturación</dt><dd>mensual</dd></div>
          </dl>
          <p className="summary-total">
            <span>Total</span> <strong>{formatPrice(PREMIUM.price)}</strong>
          </p>
        </aside>
      </div>
    </section>
  )
}

export default PaymentStep
