// ============================================================================
// PARA ESTUDIAR: CreateChallengeForm.jsx (formulario "Crear desafío")
// ----------------------------------------------------------------------------
// QUÉ ES: el formulario con el que una DISCOGRÁFICA crea un desafío nuevo.
//   Va arriba de la página Desafíos.
// QUIÉN LO VE: solo una cuenta de discográfica (LABEL en el front, DISCOGRAFICA
//   en el back) o un admin. A cualquier otro usuario el componente no le
//   muestra nada (return null). El back lo vuelve a controlar: si otro rol
//   intenta crear, responde 403.
// ARTISTA INVITADO (opcional): el select arranca en "Sin artista invitado".
//   Las opciones son los artistas que publicaron beats (salen de `beats`, que
//   ya está en el Context), así no hace falta pedirle al back otra lista.
//   Si se elige uno, se manda su id como guestArtistId; si no, no se manda.
// FECHA DE CIERRE: input type="date" → el navegador muestra un calendario.
//   `min` es mañana, así no se puede elegir una fecha que ya pasó.
// AL CREAR (conectado al backend):
//   1. POST /api/challenges con el token y los datos del form.
//   2. Si responde 201: reloadChallenges() vuelve a pedir la lista y el
//      desafío nuevo aparece en la página.
//   3. 403: la cuenta no puede crear desafíos. 401: la sesión venció.
// ============================================================================
import { useState } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import FormField from '../../components/ui/FormField'
import { useApp } from '../../context/AppContext'
import { apiRequest } from '../../data/api'
import { GENRES } from '../../data/mockData'
import { focusFirstError, hasErrors } from '../../utils/form'
import { isRequired, isValidBpm } from '../../utils/validation'

const GENRE_OPTIONS = GENRES.map(genre => ({ value: genre, label: genre }))

const EMPTY_CHALLENGE = {
  title: '', genre: GENRES[0], bpm: '', theme: '', deadline: '', prizeFirst: '', guestArtistId: '',
}

// Fecha de mañana en formato "AAAA-MM-DD", que es el que usa input type="date".
function tomorrow() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function CreateChallengeForm() {
  const { user, token, beats, reloadChallenges } = useApp()
  const [form, setForm] = useState(EMPTY_CHALLENGE)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [created, setCreated] = useState('')
  const [sendError, setSendError] = useState('')

  // Solo discográficas y admins crean desafíos (misma regla que el back).
  if (!user || (user.role !== 'LABEL' && user.role !== 'ADMIN')) {
    return null
  }

  // Un artista por id, aunque haya publicado varios beats.
  const artistOptions = [{ value: '', label: 'Sin artista invitado' }]
  for (const beat of beats) {
    if (beat.ownerId && !artistOptions.some(option => option.value === String(beat.ownerId))) {
      artistOptions.push({ value: String(beat.ownerId), label: beat.ownerName })
    }
  }

  function setField(key) {
    return value => setForm(current => ({ ...current, [key]: value }))
  }

  function validate() {
    const found = {}
    if (!isRequired(form.title)) {
      found.title = 'Ingresá el título del desafío.'
    }
    if (!isValidBpm(form.bpm)) {
      found.bpm = 'El BPM tiene que estar entre 40 y 220.'
    }
    // Las fechas "AAAA-MM-DD" se pueden comparar como texto.
    if (!form.deadline) {
      found.deadline = 'Elegí la fecha de cierre.'
    } else if (form.deadline < tomorrow()) {
      found.deadline = 'La fecha de cierre tiene que ser a partir de mañana.'
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setCreated('')
    setSendError('')
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    // Los nombres de los campos son los de la entidad Challenge del back.
    // deadline: el back guarda un instante (fecha + hora), así que el desafío
    // cierra a las 23:59 del día elegido (hora de la compu del usuario).
    const result = await apiRequest('/api/challenges', {
      method: 'POST',
      token,
      body: {
        title: form.title.trim(),
        genre: form.genre,
        bpm: Number(form.bpm),
        theme: form.theme.trim() || null,
        deadline: new Date(`${form.deadline}T23:59:00`).toISOString(),
        prizeFirst: form.prizeFirst.trim() || null,
        guestArtistId: form.guestArtistId ? Number(form.guestArtistId) : null,
      },
    })
    if (!result.ok) {
      setSending(false)
      if (result.status === 403) {
        setSendError('Tu cuenta no puede crear desafíos.')
      } else if (result.status === 401) {
        setSendError('Tu sesión venció. Volvé a entrar para crear el desafío.')
      } else {
        setSendError('No se pudo crear el desafío. Revisá tu conexión y probá de nuevo.')
      }
      return
    }
    await reloadChallenges()
    setSending(false)
    setCreated(result.data.title)
    setForm(EMPTY_CHALLENGE)
  }

  return (
    <section className="section" aria-labelledby="create-challenge-title">
      <div className="container">
        <div className="section-head">
          <h2 id="create-challenge-title">Crear desafío</h2>
          <p className="tag">Visible solo para discográficas</p>
        </div>
        <form className="publish-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <FormField
              id="title"
              label="Título"
              value={form.title}
              onChange={setField('title')}
              error={errors.title}
              placeholder="Ej: El próximo hit de RKT"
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
              placeholder="Ej: 100"
              required
            />
            <FormField
              id="deadline"
              label="Fecha de cierre"
              type="date"
              min={tomorrow()}
              value={form.deadline}
              onChange={setField('deadline')}
              error={errors.deadline}
              required
            />
          </div>
          <div className="form-grid">
            <FormField
              id="theme"
              label="Consigna (opcional)"
              value={form.theme}
              onChange={setField('theme')}
              placeholder="Ej: usar un sample de tango"
            />
            <FormField
              id="prizeFirst"
              label="Premio al 1er puesto (opcional)"
              value={form.prizeFirst}
              onChange={setField('prizeFirst')}
              placeholder="Ej: Sesión de estudio"
            />
          </div>
          <FormField
            id="guestArtistId"
            label="Artista invitado (opcional)"
            type="select"
            value={form.guestArtistId}
            onChange={setField('guestArtistId')}
            options={artistOptions}
            hint="Si elegís uno, actúa como jurado y elige su entrega favorita."
          />
          <Button type="submit" disabled={sending}>
            {sending ? 'Enviando…' : 'Crear desafío'}
          </Button>
        </form>
        {sendError && <Alert kind="error">{sendError}</Alert>}
        {created && (
          <Alert kind="success">El desafío &quot;{created}&quot; ya está publicado.</Alert>
        )}
      </div>
    </section>
  )
}

export default CreateChallengeForm
