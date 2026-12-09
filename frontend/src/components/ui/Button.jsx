import { Link } from 'react-router-dom'
import './Button.css'

// Botón único: con "to" es un link (navega); sin "to" es un <button> (hace una acción).
// variant: 'primary' | 'secondary' | 'link'
function Button({ to, variant = 'primary', type = 'button', className = '', children, ...rest }) {
  const classes = `btn btn-${variant} ${className}`.trim()

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    )
  }

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  )
}

export default Button
