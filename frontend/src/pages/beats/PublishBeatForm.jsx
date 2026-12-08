// ============================================================================
// PARA ESTUDIAR: PublishBeatForm.jsx (formulario "Publicar beat")
// ----------------------------------------------------------------------------
// QUÉ ES: el formulario de arriba de la página Beats.
// QUIÉN PUEDE PUBLICAR (returns tempranos):
//   - Sin sesión → EmptyState con botón Entrar.
//   - Discográfica → se explica que solo publican los artistas.
//   - Artista → se muestra el formulario.
// VALIDACIONES: título obligatorio, link https (isValidHttpsUrl), BPM entre 40
//   y 220 (isValidBpm) y tonalidad obligatoria.
// AL PUBLICAR (conectado al backend):
//   1. POST /api/beats con el token de la sesión y los datos del form.
//      No se manda id, fecha ni dueño: los pone el back (id lo genera MySQL,
//      la fecha @PrePersist y el dueño sale del token).
//   2. Si responde 201 (creado): reloadBeats() vuelve a pedir la lista, así el
//      beat nuevo aparece con los datos reales de la base. Se limpia el form y
//      se muestra "Tu beat ya está publicado".
//   3. Si responde 403: el back no lo deja (no es artista o llegó al límite de
//      producciones del plan Free). 401: la sesión venció. Otro: error general.
//   Por eso se puede apretar F5 y el beat sigue ahí: quedó guardado en MySQL.
// BPM_ERROR se exporta porque ManageBeat (editar) usa el mismo mensaje.
// ============================================================================
import { useState } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import FormField from '../../components/ui/FormField'
import { useApp } from '../../context/AppContext'
import { apiRequest } from '../../data/api'
import { GENRES } from '../../data/mockData'
import { focusFirstError, hasErrors } from '../../utils/form'
import { isRequired, isValidBpm, isValidHttpsUrl } from '../../utils/validation'

const GENRE_OPTIONS = GENRES.map(genre => ({ value: genre, label: genre }))

const EMPTY_BEAT = { title: '', genre: GENRES[0], audioUrl: '', bpm: '', key: '', description: '' }

// Mensaje exacto del wireframe: lo pide la consigna del equipo.
export const BPM_ERROR = 'El BPM tiene que estar entre 40 y 220. Revisalo y volvé a intentar.'

// Formulario "Publicar beat". Solo un ARTIST puede publicar: a un visitante
// se le pide entrar y a una discográfica se le explica por qué no puede.
// Las claves de "errors" son iguales a los id de los campos, así
// focusFirstError lleva el foco al primer campo con problema.
function PublishBeatForm() {
  const { user, token, reloadBeats } = useApp()
  const [form, setForm] = useState(EMPTY_BEAT)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [published, setPublished] = useState('')
  // Mensaje si el back rechazó la publicación ('' = sin error).
  const [sendError, setSendError] = useState('')

  if (!user) {
    return (
      <EmptyState title="Publicar beat">
        <p>Para publicar un beat tenés que entrar con tu cuenta de artista.</p>
        <Button to="/login">Entrar</Button>
      </EmptyState>
    )
  }

  if (user.role !== 'ARTIST') {
    return (
      <EmptyState title="Publicar beat">
        <p>Solo las cuentas de artista pueden publicar beats. Desde una discográfica podés explorarlos y comentarlos.</p>
      </EmptyState>
    )
  }

  // Devuelve una función que actualiza un solo campo del formulario.
  function setField(key) {
    return value => setForm(current => ({ ...current, [key]: value }))
  }

  function validate() {
    const found = {}
    if (!isRequired(form.title)) {
      found.title = 'Ingresá el título del beat.'
    }
    if (!isValidHttpsUrl(form.audioUrl)) {
      found.audioUrl = 'El link tiene que empezar con https:// (por ejemplo, de SoundCloud).'
    }
    if (!isValidBpm(form.bpm)) {
      found.bpm = BPM_ERROR
    }
    if (!isRequired(form.key)) {
      found.key = 'Ingresá la tonalidad (por ejemplo, Dm).'
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setPublished('')
    setSendError('')
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    // Los nombres de los campos son los de la entidad Beat del back.
    const result = await apiRequest('/api/beats', {
      method: 'POST',
      token,
      body: {
        title: form.title.trim(),
        genre: form.genre,
        bpm: Number(form.bpm),
        key: form.key.trim(),
        audioUrl: form.audioUrl.trim(),
        description: form.description.trim(),
      },
    })
    if (!result.ok) {
      setSending(false)
      if (result.status === 403) {
        setSendError('Tu cuenta no puede publicar más beats: llegaste al límite de tu plan.')
      } else if (result.status === 401) {
        setSendError('Tu sesión venció. Volvé a entrar para publicar.')
      } else {
        setSendError('No se pudo publicar el beat. Revisá tu conexión y probá de nuevo.')
      }
      return
    }
    // Se vuelve a pedir la lista: el beat nuevo es el más reciente, así que
    // queda primero.
    await reloadBeats()
    setSending(false)
    setPublished(result.data.title)
    setForm(EMPTY_BEAT)
  }

  return (
    <section aria-labelledby="publish-title">
      <div className="section-head">
        <h2 id="publish-title">Publicar beat</h2>
        <p className="tag">Visible solo para artistas</p>
      </div>
      <form className="publish-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <FormField
            id="title"
            label="Título"
            value={form.title}
            onChange={setField('title')}
            error={errors.title}
            placeholder="Ej: Noche en Palermo"
            required
          />
          <FormField
            id="genre"
            label="Género"
            type="select"
            value={form.genre}
            onChange={setField('genre')}
            options={GENRE_OPTIONS}
          />
        </div>
        <FormField
          id="audioUrl"
          label="Link al audio"
          type="url"
          value={form.audioUrl}
          onChange={setField('audioUrl')}
          error={errors.audioUrl}
          placeholder="https://soundcloud.com/tu-usuario/tu-beat"
          required
        />
        <div className="form-grid">
          <FormField
            id="bpm"
            label="BPM"
            type="number"
            inputMode="numeric"
            value={form.bpm}
            onChange={setField('bpm')}
            error={errors.bpm}
            hint="Entre 40 y 220."
            placeholder="Ej: 140"
            required
          />
          <FormField
            id="key"
            label="Tonalidad"
            value={form.key}
            onChange={setField('key')}
            error={errors.key}
            placeholder="Dm"
            required
          />
        </div>
        <FormField
          id="description"
          label="Descripción (opcional)"
          type="textarea"
          value={form.description}
          onChange={setField('description')}
          placeholder="Ej: Trap oscuro con 808 largos, pensado para una voz melódica."
        />
        <Button type="submit" disabled={sending}>
          {sending ? 'Enviando…' : 'Publicar beat'}
        </Button>
      </form>
      {sendError && <Alert kind="error">{sendError}</Alert>}
      {published && (
        <Alert kind="success">
          Tu beat &quot;{published}&quot; ya está publicado y aparece primero en la lista.
        </Alert>
      )}
    </section>
  )
}

export default PublishBeatForm
