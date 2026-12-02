import { useState } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import FormField from '../../components/ui/FormField'
import { useApp } from '../../context/AppContext'
import { fakeRequest } from '../../data/fakeRequest'
import { GENRES } from '../../data/mockData'
import { focusFirstError, hasErrors } from '../../utils/form'
import { todayIso } from '../../utils/format'
import { nextId } from '../../utils/ids'
import { isRequired, isValidBpm } from '../../utils/validation'

const GENRE_OPTIONS = GENRES.map(genre => ({ value: genre, label: genre }))

const EMPTY_CHALLENGE = {
  title: '',
  genre: GENRES[0],
  bpmFrom: '',
  bpmTo: '',
  rules: '',
  closesAt: '',
  prize: '',
}

const BPM_ERROR = 'El BPM tiene que estar entre 40 y 220. Revisalo y volvé a intentar.'

// Fecha mínima de cierre: mañana. Un desafío que cierra hoy o ayer no se
// puede competir, así que el calendario no deja elegirlas.
function tomorrowIso() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// Formulario "Crear desafío". Solo una discográfica (LABEL) puede crearlos:
// es lo que promete la tarjeta de ese rol en el Registro. A un visitante se
// le pide entrar y a un artista se le explica por qué no puede.
// Las claves de "errors" son iguales a los id de los campos, así
// focusFirstError lleva el foco al primer campo con problema.
function CreateChallengeForm() {
  const { user, challenges, setChallenges } = useApp()
  const [form, setForm] = useState(EMPTY_CHALLENGE)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [created, setCreated] = useState('')

  // Los tres estados van dentro de .section > .container, igual que el resto
  // de los bloques de la página: si no, el aviso queda pegado a los bordes.
  if (!user) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState title="Crear desafío">
            <p>Para crear un desafío tenés que entrar con tu cuenta de discográfica.</p>
            <Button to="/login">Entrar</Button>
          </EmptyState>
        </div>
      </section>
    )
  }

  if (user.role !== 'LABEL') {
    return (
      <section className="section">
        <div className="container">
          <EmptyState title="Crear desafío">
            <p>Solo las discográficas crean desafíos. Con tu cuenta de artista podés competir en los que estén abiertos y votar las entregas.</p>
          </EmptyState>
        </div>
      </section>
    )
  }

  function setField(key) {
    return value => setForm(current => ({ ...current, [key]: value }))
  }

  function validate() {
    const found = {}
    if (!isRequired(form.title)) {
      found.title = 'Ingresá el título del desafío.'
    }
    if (!isValidBpm(form.bpmFrom)) {
      found.bpmFrom = BPM_ERROR
    }
    if (!isValidBpm(form.bpmTo)) {
      found.bpmTo = BPM_ERROR
    } else if (isValidBpm(form.bpmFrom) && Number(form.bpmTo) <= Number(form.bpmFrom)) {
      found.bpmTo = 'El BPM máximo tiene que ser mayor que el mínimo.'
    }
    if (!isRequired(form.rules)) {
      found.rules = 'Escribí las reglas (por ejemplo, "libre" o "sin samples").'
    }
    if (!isRequired(form.closesAt)) {
      found.closesAt = 'Elegí la fecha de cierre.'
    } else if (form.closesAt <= todayIso()) {
      // Las fechas ISO (AAAA-MM-DD) se comparan como texto sin pasar por Date.
      found.closesAt = 'La fecha de cierre tiene que ser posterior a hoy.'
    }
    if (!isRequired(form.prize)) {
      found.prize = 'Ingresá el premio del primer puesto.'
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setCreated('')
    const found = validate()
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    await fakeRequest(600)
    const newChallenge = {
      id: nextId(challenges),
      title: form.title.trim(),
      genre: form.genre,
      // La lista y el encabezado muestran el rango como texto, igual que los
      // desafíos de demo: "130 a 160 BPM".
      bpmRange: `${Number(form.bpmFrom)} a ${Number(form.bpmTo)} BPM`,
      rules: form.rules.trim(),
      status: 'OPEN',
      closesAt: form.closesAt,
      prize: form.prize.trim(),
      createdBy: user.name,
    }
    setChallenges(current => [...current, newChallenge])
    setSending(false)
    setCreated(newChallenge.title)
    setForm(EMPTY_CHALLENGE)
  }

  return (
    <section className="section" aria-labelledby="create-challenge-title">
      <div className="container">
        <div className="section-head">
          <h2 id="create-challenge-title">Crear desafío</h2>
          <p className="tag">Visible solo para discográficas</p>
        </div>
        <form className="challenge-form" onSubmit={handleSubmit} noValidate>
          <FormField
            id="title"
            label="Título"
            value={form.title}
            onChange={setField('title')}
            error={errors.title}
            placeholder="Ej: Mejor beat de trap"
            required
          />
          <div className="challenge-grid">
            <FormField
              id="genre"
              label="Género"
              type="select"
              value={form.genre}
              onChange={setField('genre')}
              options={GENRE_OPTIONS}
            />
            <FormField
              id="prize"
              label="Premio del primer puesto"
              value={form.prize}
              onChange={setField('prize')}
              error={errors.prize}
              placeholder="Ej: Sesión de estudio"
              required
            />
          </div>
          <div className="challenge-grid">
            <FormField
              id="bpmFrom"
              label="BPM desde"
              type="number"
              inputMode="numeric"
              value={form.bpmFrom}
              onChange={setField('bpmFrom')}
              error={errors.bpmFrom}
              hint="Entre 40 y 220."
              placeholder="Ej: 130"
              required
            />
            <FormField
              id="bpmTo"
              label="BPM hasta"
              type="number"
              inputMode="numeric"
              value={form.bpmTo}
              onChange={setField('bpmTo')}
              error={errors.bpmTo}
              placeholder="Ej: 160"
              required
            />
          </div>
          <div className="challenge-grid">
            <FormField
              id="rules"
              label="Reglas"
              value={form.rules}
              onChange={setField('rules')}
              error={errors.rules}
              placeholder="Ej: sin samples"
              required
            />
            <FormField
              id="closesAt"
              label="Cierra el"
              type="date"
              value={form.closesAt}
              onChange={setField('closesAt')}
              error={errors.closesAt}
              min={tomorrowIso()}
              required
            />
          </div>
          <Button type="submit" disabled={sending}>
            {sending ? 'Enviando…' : 'Crear desafío'}
          </Button>
        </form>
        {created && (
          <Alert kind="success">
            El desafío &quot;{created}&quot; quedó abierto y ya aparece en la lista.
          </Alert>
        )}
      </div>
    </section>
  )
}

export default CreateChallengeForm
