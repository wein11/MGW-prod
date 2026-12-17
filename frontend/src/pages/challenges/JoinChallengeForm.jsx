// ============================================================================
// PARA ESTUDIAR: JoinChallengeForm.jsx (anotarse en un desafío)
// ----------------------------------------------------------------------------
// QUÉ ES: el formulario "Participar" del detalle de un desafío abierto.
// DOS CAMINOS (radios): mandar un beat que ya publicaste (sale del catálogo,
//   con su título, BPM y link reales) o cargar uno nuevo a mano. El nuevo
//   primero se PUBLICA (POST /api/beats, con el género del desafío) y después
//   se anota: así la entrega queda con título y BPM reales en la base.
// REGLAS: solo en desafíos abiertos, solo cuentas de artista, y una entrega
//   por persona (si ya estás anotado se muestra eso en vez del formulario).
// ESTADO: mode (qué camino), beatId / newBeat (los campos), errors, sending,
//   joined (título anotado, para el mensaje de éxito).
// DATOS: POST /api/challenges/{id}/submissions con el token y solo el link
//   del audio. El back saca quién sos del token y guarda la fila en
//   `submissions`. Después se releen las entregas (loadSubmissions) y el
//   formulario cambia a "Ya estás anotado". Sobrevive al F5.
// ERRORES DEL BACK: 409 = ya estabas anotado, 403 = el desafío cerró (o no
//   sos artista), 401 = sesión vencida.
// PREGUNTA PROBABLE: "¿Por qué un fieldset con legend?" → agrupa los radios:
//   el lector de pantalla anuncia la pregunta y se recorren con las flechas.
// ============================================================================
import { useState } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import FormField from '../../components/ui/FormField'
import { useApp } from '../../context/AppContext'
import { apiRequest } from '../../data/api'
import { focusFirstError, hasErrors } from '../../utils/form'
import { formatDate } from '../../utils/format'
import { isRequired, isValidBpm, isValidHttpsUrl } from '../../utils/validation'

const BPM_ERROR = 'El BPM tiene que estar entre 40 y 220. Revisalo y volvé a intentar.'

const EMPTY_NEW_BEAT = { title: '', bpm: '', audioUrl: '' }

// Mensaje para cada código de error del back al anotarse.
function joinErrorMessage(status) {
  if (status === 409) return 'Ya estás anotado en este desafío: se compite con una entrega por persona.'
  if (status === 403) return 'No se pudo anotar: el desafío ya cerró o tu cuenta no es de artista.'
  if (status === 401) return 'Tu sesión venció. Volvé a entrar para anotarte.'
  return 'No se pudo anotar. Revisá tu conexión y probá de nuevo.'
}

// Anotarse en un desafío abierto. Hay dos caminos y el artista elige con un
// par de radios: mandar un beat que ya publicó (lo más común, y así la entrega
// queda con el título y el BPM reales del catálogo) o cargar uno nuevo a mano,
// para un beat hecho especialmente para el desafío que todavía no publicó.
function JoinChallengeForm({ challenge }) {
  const { user, token, beats, reloadBeats, submissions, loadSubmissions } = useApp()
  const [mode, setMode] = useState('catalog')
  const [beatId, setBeatId] = useState('')
  const [newBeat, setNewBeat] = useState(EMPTY_NEW_BEAT)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [joined, setJoined] = useState('')
  const [sendError, setSendError] = useState('')

  // Solo se compite mientras el desafío está abierto. Cerrado, esta sección
  // no existe (el back también rechaza entregas pasado el deadline).
  if (challenge.status !== 'OPEN') return null

  if (!user) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState title="Participar">
            <p>Para anotarte en este desafío tenés que entrar con tu cuenta de artista.</p>
            <Button to="/login">Entrar</Button>
          </EmptyState>
        </div>
      </section>
    )
  }

  if (user.role !== 'ARTIST') {
    return (
      <section className="section">
        <div className="container">
          <EmptyState title="Participar">
            <p>Compiten las cuentas de artista. Con la cuenta de discográfica podés crear desafíos y seguir las entregas.</p>
          </EmptyState>
        </div>
      </section>
    )
  }

  const myEntry = submissions.find(
    submission => submission.challengeId === challenge.id && submission.producerId === user.id
  )

  if (myEntry) {
    // Acá cae también quien acaba de anotarse: al crear la entrega, el
    // formulario de abajo deja de dibujarse. Por eso la confirmación va en
    // esta rama y no junto al formulario, donde nunca llegaría a verse.
    return (
      <section className="section">
        <div className="container">
          {joined && (
            <Alert kind="success">
              Anotamos &quot;{joined}&quot; en {challenge.title}. Ya aparece en las entregas.
            </Alert>
          )}
          <EmptyState title="Ya estás anotado">
            <p>Mandaste &quot;{myEntry.beatTitle}&quot; a este desafío. Se compite con una entrega por persona.</p>
          </EmptyState>
        </div>
      </section>
    )
  }

  const myBeats = beats.filter(beat => beat.ownerName === user.name)
  const beatOptions = myBeats.map(beat => ({
    value: String(beat.id),
    label: `${beat.title} (${beat.bpm} BPM)`,
  }))
  // Si todavía no publicó ningún beat, el único camino posible es cargarlo
  // a mano: no tiene sentido ofrecerle un select vacío.
  const usandoCatalogo = mode === 'catalog' && beatOptions.length > 0

  function setNewField(key) {
    return value => setNewBeat(current => ({ ...current, [key]: value }))
  }

  function validate() {
    const found = {}
    if (usandoCatalogo) {
      if (!isRequired(beatId)) {
        found.beatId = 'Elegí cuál de tus beats querés anotar.'
      }
      return found
    }
    if (!isRequired(newBeat.title)) {
      found.newTitle = 'Ingresá el título del beat.'
    }
    if (!isValidBpm(newBeat.bpm)) {
      found.newBpm = BPM_ERROR
    }
    if (!isValidHttpsUrl(newBeat.audioUrl)) {
      found.newAudioUrl = 'El link tiene que empezar con https:// (por ejemplo, de SoundCloud).'
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setJoined('')
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    setSendError('')

    let title
    let audioUrl
    if (usandoCatalogo) {
      const chosen = myBeats.find(beat => String(beat.id) === beatId)
      title = chosen.title
      // El link viaja con la entrega: el jurado la escucha desde el desafío.
      audioUrl = chosen.audioUrl
    } else {
      // Beat nuevo: primero se publica en el catálogo (así quedan guardados su
      // título y BPM) y después se anota con su link.
      title = newBeat.title.trim()
      audioUrl = newBeat.audioUrl.trim()
      const published = await apiRequest('/api/beats', {
        method: 'POST',
        token,
        body: { title, genre: challenge.genre, bpm: Number(newBeat.bpm), audioUrl },
      })
      if (!published.ok) {
        setSending(false)
        setSendError(published.status === 403
          ? 'No se pudo publicar el beat: llegaste al límite de producciones de tu plan.'
          : joinErrorMessage(published.status))
        return
      }
      await reloadBeats()
    }

    const result = await apiRequest(`/api/challenges/${challenge.id}/submissions`, {
      method: 'POST',
      token,
      body: { audioUrl },
    })
    if (!result.ok) {
      setSending(false)
      setSendError(joinErrorMessage(result.status))
      return
    }
    // Se releen las entregas de MySQL: aparece la nueva y, como ya hay una
    // tuya, el componente pasa a la rama "Ya estás anotado".
    await loadSubmissions(challenge.id)
    setSending(false)
    setJoined(title)
    setBeatId('')
    setNewBeat(EMPTY_NEW_BEAT)
  }

  return (
    <section className="section" aria-labelledby="join-title">
      <div className="container">
        <div className="section-head">
          <h2 id="join-title">Participar</h2>
          <p>Una entrega por persona. Cierra el {formatDate(challenge.closesAt)}.</p>
        </div>

        <form className="publish-form" onSubmit={handleSubmit} noValidate aria-label="Anotarse en el desafío">
          {sendError && <Alert kind="error">{sendError}</Alert>}
          {beatOptions.length > 0 && (
            // Radios de verdad dentro de un fieldset: el lector de pantalla
            // anuncia el grupo y se recorre con las flechas.
            <fieldset className="join-mode">
              <legend className="label-caps">Qué beat vas a mandar</legend>
              <label>
                <input
                  type="radio"
                  name="join-mode"
                  value="catalog"
                  checked={mode === 'catalog'}
                  onChange={event => setMode(event.target.value)}
                />
                <span>Uno que ya publiqué</span>
              </label>
              <label>
                <input
                  type="radio"
                  name="join-mode"
                  value="new"
                  checked={mode === 'new'}
                  onChange={event => setMode(event.target.value)}
                />
                <span>Cargar uno nuevo</span>
              </label>
            </fieldset>
          )}

          {usandoCatalogo ? (
            <FormField
              id="beatId"
              label="Tu beat"
              type="select"
              value={beatId}
              onChange={setBeatId}
              error={errors.beatId}
              options={[{ value: '', label: 'Elegí un beat' }, ...beatOptions]}
              hint={`${challenge.genre} / ${challenge.bpmRange} / ${challenge.rules}`}
              required
            />
          ) : (
            <>
              {beatOptions.length === 0 && (
                <p className="field-hint">Todavía no publicaste ningún beat, así que cargá los datos del que querés anotar.</p>
              )}
              <p className="field-hint">El beat también se publica en tu catálogo, con el género del desafío ({challenge.genre}).</p>
              <FormField
                id="newTitle"
                label="Título del beat"
                value={newBeat.title}
                onChange={setNewField('title')}
                error={errors.newTitle}
                placeholder="Ej: Madrugada Fría"
                required
              />
              <div className="form-grid">
                <FormField
                  id="newBpm"
                  label="BPM"
                  type="number"
                  inputMode="numeric"
                  value={newBeat.bpm}
                  onChange={setNewField('bpm')}
                  error={errors.newBpm}
                  hint={`El desafío pide ${challenge.bpmRange}.`}
                  placeholder="Ej: 140"
                  required
                />
                <FormField
                  id="newAudioUrl"
                  label="Link al audio"
                  type="url"
                  value={newBeat.audioUrl}
                  onChange={setNewField('audioUrl')}
                  error={errors.newAudioUrl}
                  placeholder="https://soundcloud.com/tu-usuario/tu-beat"
                  required
                />
              </div>
            </>
          )}

          <Button type="submit" disabled={sending}>
            {sending ? 'Enviando…' : 'Anotarme en el desafío'}
          </Button>
        </form>
      </div>
    </section>
  )
}

export default JoinChallengeForm
