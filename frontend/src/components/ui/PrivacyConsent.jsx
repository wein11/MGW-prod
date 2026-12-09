import { Link } from 'react-router-dom'
import './PrivacyConsent.css'

// Checkbox obligatorio de la Política de privacidad (Registro, Contacto y Pago).
function PrivacyConsent({ checked, onChange, error }) {
  return (
    <div className={error ? 'privacy-consent field-error' : 'privacy-consent'}>
      <input
        type="checkbox"
        id="privacy"
        name="privacy"
        checked={checked}
        onChange={event => onChange(event.target.checked)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'privacy-error' : undefined}
        required
      />
      <label htmlFor="privacy">
        Leí y acepto la{' '}
        <Link to="/privacidad" target="_blank" rel="noopener">
          Política de privacidad
        </Link>
      </label>
      {error && <p id="privacy-error" className="field-message">{error}</p>}
    </div>
  )
}

export default PrivacyConsent
