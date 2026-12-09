// Formulario "Publicar beat".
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

// Solo un ARTIST publica. Las claves de "errors" son los id de los campos (focusFirstError).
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
