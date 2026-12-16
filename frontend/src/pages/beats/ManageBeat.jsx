// ============================================================================
// PARA ESTUDIAR: ManageBeat.jsx ("Gestionar mi beat": editar y borrar)
// ----------------------------------------------------------------------------
// QUÉ ES: el bloque que ve SOLO el dueño en el detalle del beat.
// EDITAR: el formulario arranca con los datos actuales del beat (useState con
//   valores iniciales). Al guardar valida y manda PUT /api/beats/{id} con el
//   token (lo atiende BeatController.updateBeat). Si sale bien, reloadBeats()
//   vuelve a pedir la lista a MySQL: la pantalla muestra lo que quedó guardado.
// BORRAR (handleDelete): manda DELETE /api/beats/{id} con el token. El back
//   responde 204 (sin cuerpo). Los comentarios y toplines del beat los borra
//   MySQL solo (ON DELETE CASCADE en schema.sql). Los toplines del front siguen
//   simulados, así que se sacan también de la memoria con setToplines.
//   Después navega a /beats pasando el título en `state` para mostrar el
//   mensaje "El beat X se borró" allá.
// ERRORES: 403 = no sos el dueño, 401 = sesión vencida, 404 = ya no existe,
//   0 = el back está apagado (ver apiRequest en data/api.js).
// Los ids de los campos llevan el prefijo "edit-" para no repetirse con otros
//   formularios de la misma página (un id tiene que ser único en el HTML).
// ============================================================================
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import ConfirmDelete from '../../components/ui/ConfirmDelete'
import FormField from '../../components/ui/FormField'
import { useApp } from '../../context/AppContext'
import { apiRequest } from '../../data/api'
import { GENRES } from '../../data/mockData'
import { focusFirstError, hasErrors } from '../../utils/form'
import { isRequired, isValidBpm } from '../../utils/validation'
import { BPM_ERROR } from './PublishBeatForm'

const GENRE_OPTIONS = GENRES.map(genre => ({ value: genre, label: genre }))

// Arma el mensaje de error según el código HTTP que devolvió el back.
function errorMessage(status, action) {
  if (status === 403) return `No podés ${action}: el beat no es tuyo.`
  if (status === 401) return `Tu sesión venció. Volvé a entrar para ${action}.`
  if (status === 404) return 'Este beat ya no existe.'
  return `No se pudo ${action}. Revisá tu conexión y probá de nuevo.`
}

// "Gestionar mi beat": editar y borrar. Solo se dibuja para el dueño (lo
// decide BeatDetailPage). Los id de los campos llevan el prefijo "edit-"
// para no chocar con otros formularios de la misma página.
function ManageBeat({ beat }) {
  const { token, reloadBeats, setToplines } = useApp()
  const navigate = useNavigate()
  // El formulario arranca con los datos actuales del beat.
  const [form, setForm] = useState({
    'edit-title': beat.title,
    'edit-genre': beat.genre,
    'edit-bpm': String(beat.bpm),
    'edit-key': beat.key,
  })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [sendError, setSendError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  function setField(key) {
    return value => setForm(current => ({ ...current, [key]: value }))
  }

  function validate() {
    const found = {}
    if (!isRequired(form['edit-title'])) found['edit-title'] = 'El título no puede quedar vacío.'
    if (!isValidBpm(form['edit-bpm'])) found['edit-bpm'] = BPM_ERROR
    if (!isRequired(form['edit-key'])) found['edit-key'] = 'Ingresá la tonalidad (por ejemplo, Dm).'
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setSaved(false)
    setSendError('')
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    // Solo se mandan los campos que se editan: el back (BeatService.update)
    // cambia los que vienen y deja igual los demás (audioUrl, descripción).
    const result = await apiRequest(`/api/beats/${beat.id}`, {
      method: 'PUT',
      token,
      body: {
        title: form['edit-title'].trim(),
        genre: form['edit-genre'],
        bpm: Number(form['edit-bpm']),
        key: form['edit-key'].trim(),
      },
    })
    if (!result.ok) {
      setSending(false)
      setSendError(errorMessage(result.status, 'guardar los cambios'))
      return
    }
    // Se vuelve a pedir la lista para mostrar lo que quedó guardado en MySQL.
    await reloadBeats()
    setSending(false)
    setSaved(true)
  }

  async function handleDelete() {
    setDeleteError('')
    const result = await apiRequest(`/api/beats/${beat.id}`, { method: 'DELETE', token })
    if (!result.ok) {
      setDeleteError(errorMessage(result.status, 'borrar el beat'))
      return
    }
    // Comentarios y toplines guardados en MySQL se borran por ON DELETE
    // CASCADE. Los toplines del front siguen en memoria: se sacan a mano.
    setToplines(current => current.filter(topline => topline.beatId !== beat.id))
    await reloadBeats()
    navigate('/beats', { state: { deletedTitle: beat.title } })
  }

  return (
    <section className="section" aria-labelledby="manage-title">
      <div className="container">
        <div className="section-head">
          <h2 id="manage-title">Gestionar mi beat</h2>
          <p className="tag">Solo para el dueño</p>
        </div>

        <div className="manage-grid">
          <form onSubmit={handleSubmit} noValidate aria-labelledby="edit-heading">
            <h3 id="edit-heading">Editar datos</h3>
            <div className="form-grid">
              <FormField
                id="edit-title"
                label="Título"
                value={form['edit-title']}
                onChange={setField('edit-title')}
                error={errors['edit-title']}
                required
              />
              <FormField
                id="edit-genre"
                label="Género"
                type="select"
                value={form['edit-genre']}
                onChange={setField('edit-genre')}
                options={GENRE_OPTIONS}
              />
              <FormField
                id="edit-bpm"
                label="BPM"
                type="number"
                inputMode="numeric"
                value={form['edit-bpm']}
                onChange={setField('edit-bpm')}
                error={errors['edit-bpm']}
                required
              />
              <FormField
                id="edit-key"
                label="Tonalidad"
                value={form['edit-key']}
                onChange={setField('edit-key')}
                error={errors['edit-key']}
                required
              />
            </div>
            <Button type="submit" disabled={sending}>
              {sending ? 'Enviando…' : 'Guardar cambios'}
            </Button>
            {saved && <Alert kind="success">Los cambios del beat se guardaron.</Alert>}
            {sendError && <Alert kind="error">{sendError}</Alert>}
          </form>

          <div className="manage-delete">
            <h3>Borrar beat</h3>
            <p>Al hacer clic se pide una confirmación antes de borrar.</p>
            <ConfirmDelete label={`"${beat.title}"`} buttonText="Borrar beat" onConfirm={handleDelete} />
            {deleteError && <Alert kind="error">{deleteError}</Alert>}
          </div>
        </div>
      </div>
    </section>
  )
}

export default ManageBeat
