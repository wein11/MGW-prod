import { Link } from 'react-router-dom'
import JuryBand from '../components/layout/JuryBand'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import StatusBadge from '../components/ui/StatusBadge'
import { useApp } from '../context/AppContext'
import { PRIZE_POINTS } from '../data/mockData'
import { formatDate, plural } from '../utils/format'
import ChallengeEntries from './challenges/ChallengeEntries'
import CreateChallengeForm from './challenges/CreateChallengeForm'
import Podium from './challenges/Podium'
import './challenges/Challenges.css'

// Días que faltan para una fecha ISO. Devuelve 0 si ya pasó.
// Se compara a mediodía para que el cambio de huso no corra un día.
function daysUntil(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const target = new Date(year, month - 1, day, 12)
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const days = Math.round((target - today) / 86400000)
  return days > 0 ? days : 0
}

// El destacado es el desafío que está en votación, porque es donde hay algo
// para hacer ahora. Si no hay ninguno, el próximo en cerrar de los abiertos.
function pickFeatured(list) {
  const voting = list.find(challenge => challenge.status === 'VOTING')
  if (voting) return voting

  const open = list.filter(challenge => challenge.status === 'OPEN')
  if (open.length === 0) return null
  return open.reduce((soonest, challenge) =>
    challenge.closesAt < soonest.closesAt ? challenge : soonest
  )
}

// Desafíos: destacado, lista con link al detalle, entregas con voto y podio del cerrado.
function ChallengesPage() {
  const { challenges, submissions, loading, loadError } = useApp()

  const featured = pickFeatured(challenges)
  const closed = challenges.find(challenge => challenge.status === 'CLOSED' && challenge.podium)
  const entries = featured
    ? submissions.filter(submission => submission.challengeId === featured.id)
    : []

  if (!featured) {
    return (
      <>
        <PageHeader title="Desafíos" description="Competí con tu beat y sumá puntos." />
        <CreateChallengeForm />
        <section className="section">
          <div className="container">
            <EmptyState title={loading ? 'Cargando…' : loadError ? 'Sin conexión' : 'No hay desafíos abiertos'}>
              <p>{loadError || 'Cuando se publique uno nuevo lo vas a ver acá.'}</p>
            </EmptyState>
          </div>
        </section>
      </>
    )
  }

  const days = daysUntil(featured.closesAt)
  const stats = [
    // Si la fecha ya pasó, "0 días para el cierre" no dice nada útil: en ese
    // caso el dato que importa es en qué etapa está el desafío.
    days > 0
      ? { value: days, label: 'Días para el cierre' }
      : { value: featured.status === 'VOTING' ? 'En votación' : 'Cerrado', label: 'Estado' },
    { value: entries.length, label: 'Entregas' },
    { value: featured.prize, label: '1er premio' },
  ]

  return (
    <>
      <PageHeader
        title={featured.title}
        description={`${featured.genre} / ${featured.bpmRange} / ${featured.rules}`}
        stats={stats}
      >
        <Button to={`/desafios/${featured.id}`}>Ver desafío</Button>
        {/* <a> común y no Button: el Link del router cambia la URL pero no
            baja hasta la sección. El navegador sí lo hace con un ancla. */}
        <a className="btn btn-secondary" href="#entregas">Ver entregas</a>
      </PageHeader>

      {/* Cómo se reparte el puntaje. Va pegado al destacado porque explica de
          dónde salen los números que se ven arriba. */}
      <JuryBand>
        Al cerrar se reparten {PRIZE_POINTS.join(', ')} puntos. Ganar un desafío verifica tu
        perfil.
      </JuryBand>

      {/* Solo se ve con una cuenta de discográfica (el componente decide). */}
      <CreateChallengeForm />

      <section className="section" aria-labelledby="challenges-title">
        <div className="container">
          <div className="section-head">
            <h2 id="challenges-title">Desafíos</h2>
            <p>{plural(challenges.length, 'desafío', 'desafíos')}</p>
          </div>

          <ul className="item-list">
            {challenges.map(challenge => (
              <li key={challenge.id} className="topline-row">
                <div>
                  <h3>
                    {/* El título es el link al detalle: se entra con o sin
                        sesión, porque mirar un desafío no exige estar logueado. */}
                    <Link to={`/desafios/${challenge.id}`}>{challenge.title}</Link>
                  </h3>
                  <p className="beat-meta">
                    {challenge.status === 'CLOSED' ? 'Terminó el ' : 'Cierra el '}
                    <time dateTime={challenge.closesAt}>{formatDate(challenge.closesAt)}</time>
                  </p>
                </div>
                <div className="topline-actions">
                  <StatusBadge status={challenge.status} />
                  <span className="beat-meta">{challenge.genre} &middot; {challenge.bpmRange}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Entregas del destacado y su votación (mismo bloque que el detalle). */}
      <ChallengeEntries challenge={featured} />

      {closed && <Podium challenge={closed} />}
    </>
  )
}

export default ChallengesPage
