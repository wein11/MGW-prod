import { useApp } from '../../context/AppContext'
import './LiveBar.css'

// Franja oscura de arriba con datos "en vivo" calculados de los datos del backend.
function LiveBar() {
  const { beats, challenges } = useApp()
  const openChallenges = challenges.filter(c => c.status !== 'CLOSED').length

  return (
    <p className="live-bar">
      <span className="live-dot" aria-hidden="true" />
      En vivo · {openChallenges} desafíos abiertos · {beats.length} beats publicados
    </p>
  )
}

export default LiveBar
