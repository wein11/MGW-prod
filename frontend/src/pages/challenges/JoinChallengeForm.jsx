// ============================================================================
// PARA ESTUDIAR: JoinChallengeForm.jsx (anotarse en un desafío)
// ----------------------------------------------------------------------------
// QUÉ ES: el formulario "Participar" del detalle de un desafío abierto.
// DOS CAMINOS (radios): mandar un beat que ya publicaste (sale del catálogo,
//   con su título, BPM y link reales) o cargar uno nuevo a mano.
// REGLAS: solo en desafíos abiertos, solo cuentas de artista, y una entrega
//   por persona (si ya estás anotado se muestra eso en vez del formulario).
// ESTADO: mode (qué camino), beatId / newBeat (los campos), errors, sending,
//   joined (título anotado, para el mensaje de éxito).
// DATOS: las entregas siguen SIMULADAS como en el resto de Desafíos: la nueva
//   se agrega a submissions del AppContext y se pierde con F5. El back ya
//   tiene POST /api/challenges/{id}/submissions para conectarlo más adelante.
// PREGUNTA PROBABLE: "¿Por qué un fieldset con legend?" → agrupa los radios:
//   el lector de pantalla anuncia la pregunta y se recorren con las flechas.
// ============================================================================
import { useState } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import FormField from '../../components/ui/FormField'
import { useApp } from '../../context/AppContext'
import { fakeRequest } from '../../data/fakeRequest'
import { focusFirstError, hasErrors } from '../../utils/form'
import { formatDate } from '../../utils/format'
import { nextId } from '../../utils/ids'
import { isRequired, isValidBpm, isValidHttpsUrl } from '../../utils/validation'

const BPM_ERROR = 'El BPM tiene que estar entre 40 y 220. Revisalo y volvé a intentar.'

const EMPTY_NEW_BEAT = { title: '', bpm: '', audioUrl: '' }

// Anotarse en un desafío abierto. Hay dos caminos y el artista elige con un
// par de radios: mandar un beat que ya publicó (lo más común, y así la entrega
// queda con el título y el BPM reales del catálogo) o cargar uno nuevo a mano,
// para un beat hecho especialmente para el desafío que todavía no publicó.
function JoinChallengeForm({ challenge }) {
  const { user, beats, submissions, setSubmissions } = useApp()
  const [mode, setMode] = useState('catalog')
  const [beatId, setBeatId] = useState('')
  const [newBeat, setNewBeat] = useState(EMPTY_NEW_BEAT)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [joined, setJoined] = useState('')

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
    submission => submission.challengeId === challenge.id && submission.producerName === user.name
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
    await fakeRequest(600)

    const chosen = myBeats.find(beat => String(beat.id) === beatId)
    const entry = usandoCatalogo
      ? {
          id: nextId(submissions),
          challengeId: challenge.id,
          beatTitle: chosen.title,
          producerName: user.name,
          bpm: chosen.bpm,
          // El link viaja con la entrega: el jurado la escucha desde el
          // desafío, sin tener que ir a buscar el beat al catálogo.
          audioUrl: chosen.audioUrl,
          votedByMe: false,
        }
      : {
          id: nextId(submissions),
          challengeId: challenge.id,
          beatTitle: newBeat.title.trim(),
          producerName: user.name,
          bpm: Number(newBeat.bpm),
          audioUrl: newBeat.audioUrl.trim(),
          votedByMe: false,
        }

    setSubmissions(current => [...current, entry])
    setSending(false)
    setJoined(entry.beatTitle)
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
