import { useEffect } from 'react'
import StatRow from './StatRow'
import Waveform from './Waveform'
import './PageHeader.css'

// Encabezado de página: título (el único h1), bajada, números y acciones.
// También actualiza el título de la pestaña.
function PageHeader({ title, description, stats, children, wave = true }) {
  useEffect(() => {
    document.title = `${title} | MGW Prod`
  }, [title])

  return (
    <header className="page-header">
      <div className="container">
        <h1>{title}</h1>
        {description && <p className="page-header-description">{description}</p>}
        {children && <div className="page-header-actions">{children}</div>}
        {stats && <StatRow stats={stats} />}
      </div>
      {wave && <Waveform />}
    </header>
  )
}

export default PageHeader
