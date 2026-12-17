import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import ConfirmDelete from '../../components/ui/ConfirmDelete'
import EmptyState from '../../components/ui/EmptyState'
import FormField from '../../components/ui/FormField'
import StatusBadge from '../../components/ui/StatusBadge'
import { useApp } from '../../context/AppContext'
import { actionErrorMessage, apiRequest } from '../../data/api'
import { TOPLINE_STATUS } from '../../data/mockData'
import { formatDate, plural } from '../../utils/format'

// Propuestas a mis beats, agrupadas por beat. Pendiente: aceptar, rechazar o quitar;
// aceptada: borrar topline (con confirmación); rechazada: quitar.
function ProposalsSection({ myBeats }) {
  const { token, toplines, reloadToplines } = useApp()
  const [statusFilter, setStatusFilter] = useState('ALL')
  // Mensaje de confirmación de la última acción. Se muestra con <Alert>, que
  // tiene role="status": el lector de pantalla lo lee solo.
  const [message, setMessage] = useState('')
  // Error del back en la última acción ('' = sin error).
  const [actionError, setActionError] = useState('')

  const myBeatIds = myBeats.map(beat => beat.id)
  const received = toplines.filter(topline => myBeatIds.includes(topline.beatId))
  const visible =
    statusFilter === 'ALL' ? received : received.filter(topline => topline.status === statusFilter)

  // Solo los beats que tienen alguna propuesta visible con el filtro actual.
  const groups = myBeats
    .map(beat => ({ beat, items: visible.filter(topline => topline.beatId === beat.id) }))
    .filter(group => group.items.length > 0)

  // Decidir = cambiar el estado de la colaboración (no del topline).
  async function changeStatus(topline, status) {
    setMessage('')
    setActionError('')
    const result = await apiRequest(`/api/collaborations/${topline.collaborationId}?status=${status}`, {
      method: 'PUT',
      token,
    })
    if (!result.ok) {
      setActionError(actionErrorMessage(result.status, 'decidir esta propuesta'))
      return
    }
    await reloadToplines()
    const action = status === TOPLINE_STATUS.ACCEPTED ? 'Aceptaste' : 'Rechazaste'
    setMessage(`${action} la propuesta de ${topline.artistName}.`)
  }

  // Quitar la propuesta = borrar la colaboración. El topline queda en la base,
  // pero sin colaboración ya no aparece en ninguna bandeja.
  async function remove(topline) {
    setMessage('')
    setActionError('')
    const result = await apiRequest(`/api/collaborations/${topline.collaborationId}`, {
      method: 'DELETE',
      token,
    })
    if (!result.ok) {
      setActionError(actionErrorMessage(result.status, 'quitar la propuesta'))
      return
    }
    await reloadToplines()
    setMessage(`Quitaste la propuesta de ${topline.artistName}.`)
  }

  return (
    <section className="section" aria-labelledby="proposals-title">
      <div className="container">
        <div className="section-head">
          <h2 id="proposals-title">Propuestas sobre mis beats</h2>
          <p>{plural(visible.length, 'propuesta')}</p>
        </div>

        {message && <Alert kind="success">{message}</Alert>}
        {actionError && <Alert kind="error">{actionError}</Alert>}

        <div className="collab-filter">
          <FormField
            id="status-filter"
            label="Estado"
            type="select"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'Todas' },
              { value: TOPLINE_STATUS.PENDING, label: 'Pendiente' },
              { value: TOPLINE_STATUS.ACCEPTED, label: 'Aceptada' },
              { value: TOPLINE_STATUS.REJECTED, label: 'Rechazada' },
            ]}
          />
        </div>

        {groups.length === 0 ? (
          <EmptyState title="No hay propuestas con ese estado">
            <p>Probá con otro estado o volvé a &ldquo;Todas&rdquo;.</p>
          </EmptyState>
        ) : (
          groups.map(({ beat, items }) => (
            <article key={beat.id} className="collab-group">
              <div className="collab-group-head">
                <h3>
                  <Link to={`/beats/${beat.id}`}>{beat.title}</Link>
                </h3>
                <p className="beat-meta">
                  {beat.genre} &middot; {beat.bpm} BPM &middot; {beat.key}
                </p>
              </div>

              <ul className="item-list">
                {items.map(topline => (
                  <li key={topline.id} className="topline-row">
                    <div>
                      <h4>{topline.artistName}</h4>
                      <p className="beat-meta">
                        <time dateTime={topline.createdAt}>{formatDate(topline.createdAt)}</time>
                      </p>
                    </div>

                    <div className="topline-actions">
                      <StatusBadge status={topline.status} />
                      <a href={topline.audioUrl} target="_blank" rel="noopener noreferrer">
                        Escuchar topline
                        <span className="visually-hidden">
                          {' '}de {topline.artistName} para {beat.title} (se abre en otra pestaña)
                        </span>
                      </a>

                      {topline.status === TOPLINE_STATUS.PENDING && (
                        <>
                          <Button onClick={() => changeStatus(topline, TOPLINE_STATUS.ACCEPTED)}>
                            Aceptar
                            <span className="visually-hidden"> propuesta de {topline.artistName}</span>
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => changeStatus(topline, TOPLINE_STATUS.REJECTED)}
                          >
                            Rechazar
                            <span className="visually-hidden"> propuesta de {topline.artistName}</span>
                          </Button>
                        </>
                      )}

                      {topline.status === TOPLINE_STATUS.ACCEPTED ? (
                        <ConfirmDelete
                          label={`el topline de ${topline.artistName} para "${beat.title}"`}
                          buttonText="Borrar topline"
                          onConfirm={() => remove(topline)}
                        />
                      ) : (
                        <Button variant="secondary" onClick={() => remove(topline)}>
                          Quitar propuesta
                          <span className="visually-hidden"> de {topline.artistName}</span>
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
      </div>
    </section>
  )
}

export default ProposalsSection
