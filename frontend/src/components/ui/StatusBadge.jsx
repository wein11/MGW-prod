import './StatusBadge.css'

const LABELS = {
  PENDING: 'Pendiente',
  ACCEPTED: 'Aceptada',
  REJECTED: 'Rechazada',
  OPEN: 'Abierto',
  VOTING: 'En votación',
  CLOSED: 'Cerrado',
}

// Etiqueta de estado: el texto siempre se ve, no depende solo del color.
function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{LABELS[status]}</span>
}

export default StatusBadge
