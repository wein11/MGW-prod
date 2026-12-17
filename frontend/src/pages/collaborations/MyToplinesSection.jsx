// ============================================================================
// PARA ESTUDIAR: MyToplinesSection.jsx (toplines que subí yo)
// ----------------------------------------------------------------------------
// QUÉ ES: la segunda bandeja de Colaboraciones: mis toplines en beats ajenos.
// EDICIÓN EN LÍNEA: al tocar "Editar link" aparece un mini formulario en la
//   misma fila. editingId (useState) guarda QUÉ topline se está editando
//   (null = ninguno). Solo la fila con ese id muestra el formulario:
//   {editingId === topline.id && <form>...}.
//   draftUrl guarda lo que se va escribiendo, sin tocar el dato real hasta
//   "Guardar". "Cancelar" descarta el borrador.
// GUARDAR: valida https, muestra "Enviando…", manda PUT /api/toplines/{id}
//   con el link nuevo, relee los toplines y deja el mensaje "El link se actualizó.".
// BORRAR: ConfirmDelete → DELETE /api/toplines/{id} (la colaboración se borra
//   sola por ON DELETE CASCADE) + mensaje "Borraste tu topline para ...".
// beatsById: un objeto { id: beat } que arma la página padre para buscar el
//   título del beat rápido sin recorrer el array cada vez.
// ============================================================================
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import ConfirmDelete from '../../components/ui/ConfirmDelete'
import FormField from '../../components/ui/FormField'
import StatusBadge from '../../components/ui/StatusBadge'
import { useApp } from '../../context/AppContext'
import { actionErrorMessage, apiRequest } from '../../data/api'
import { formatDate, plural } from '../../utils/format'
import { focusFirstError, hasErrors } from '../../utils/form'
import { isValidHttpsUrl } from '../../utils/validation'

// Los toplines que subió el usuario a beats ajenos. Puede corregir el link
// (se edita en la misma fila, sin cambiar de pantalla, porque es un cambio
// de un solo campo) o borrarlo.
function MyToplinesSection({ myToplines, beatsById }) {
  const { token, reloadToplines } = useApp()
  // Id del topline que se está editando: solo uno a la vez.
  const [editingId, setEditingId] = useState(null)
  const [draftUrl, setDraftUrl] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  // Mensaje de confirmación de la última acción. Se muestra con <Alert>, que
  // tiene role="status": el lector de pantalla lo lee solo.
  const [message, setMessage] = useState('')
  // Error del back en la última acción ('' = sin error).
  const [actionError, setActionError] = useState('')

  function startEditing(topline) {
    setEditingId(topline.id)
    setDraftUrl(topline.audioUrl)
    setErrors({})
    setMessage('')
  }

  function cancelEditing() {
    setEditingId(null)
    setErrors({})
  }

  async function save(event, toplineId) {
    event.preventDefault()
    if (saving) return

    const found = {}
    if (!isValidHttpsUrl(draftUrl)) {
      found['topline-url'] = 'El link tiene que empezar con https:// (por ejemplo, de SoundCloud).'
    }
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }

    setSaving(true)
    setActionError('')
    // PUT parcial: el back solo cambia el link (lo único editable de un topline).
    const result = await apiRequest(`/api/toplines/${toplineId}`, {
      method: 'PUT',
      token,
      body: { audioUrl: draftUrl.trim() },
    })
    if (!result.ok) {
      setSaving(false)
      setActionError(actionErrorMessage(result.status, 'guardar el link'))
      return
    }
    await reloadToplines()
    setSaving(false)
    setEditingId(null)
    setMessage('El link se actualizó.')
  }

  async function remove(toplineId, beatTitle) {
    setMessage('')
    setActionError('')
    const result = await apiRequest(`/api/toplines/${toplineId}`, { method: 'DELETE', token })
    if (!result.ok) {
      setActionError(actionErrorMessage(result.status, 'borrar el topline'))
      return
    }
    await reloadToplines()
    setMessage(`Borraste tu topline para "${beatTitle}".`)
  }

  return (
    <section className="section" aria-labelledby="my-toplines-title">
      <div className="container">
        <div className="section-head">
          <h2 id="my-toplines-title">Mis toplines</h2>
          <p>{plural(myToplines.length, 'topline')} subido{myToplines.length === 1 ? '' : 's'} por vos</p>
        </div>

        {message && <Alert kind="success">{message}</Alert>}
        {actionError && <Alert kind="error">{actionError}</Alert>}

        {myToplines.length === 0 ? (
          <p>
            Todavía no subiste ninguno. Entrá a <Link to="/beats">un beat</Link> y subí tu topline.
          </p>
        ) : (
          <ul className="item-list">
            {myToplines.map(topline => {
              const beat = beatsById[topline.beatId]
              const beatTitle = beat ? beat.title : 'Beat borrado'

              return (
                <li key={topline.id} className="my-topline">
                  <div className="topline-row">
                    <div>
                      <h3>
                        {beat ? <Link to={`/beats/${beat.id}`}>{beatTitle}</Link> : beatTitle}
                      </h3>
                      <p className="beat-meta">
                        <time dateTime={topline.createdAt}>{formatDate(topline.createdAt)}</time>
                      </p>
                    </div>

                    <div className="topline-actions">
                      <StatusBadge status={topline.status} />
                      <Button variant="secondary" onClick={() => startEditing(topline)}>
                        Editar link
                        <span className="visually-hidden"> de tu topline para {beatTitle}</span>
                      </Button>
                      <ConfirmDelete
                        label={`tu topline para "${beatTitle}"`}
                        buttonText="Borrar topline"
                        onConfirm={() => remove(topline.id, beatTitle)}
                      />
                    </div>
                  </div>

                  {editingId === topline.id && (
                    <form
                      className="inline-edit"
                      onSubmit={event => save(event, topline.id)}
                      noValidate
                      aria-label={`Editar el link del topline para ${beatTitle}`}
                    >
                      <FormField
                        id="topline-url"
                        label="Link al audio"
                        type="url"
                        value={draftUrl}
                        onChange={setDraftUrl}
                        error={errors['topline-url']}
                        placeholder="https://…"
                        required
                      />
                      <div className="inline-edit-actions">
                        <Button type="submit" disabled={saving}>
                          {saving ? 'Enviando…' : 'Guardar'}
                        </Button>
                        <Button variant="secondary" onClick={cancelEditing}>
                          Cancelar
                        </Button>
                      </div>
                    </form>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default MyToplinesSection
