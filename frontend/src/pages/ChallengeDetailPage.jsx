// ============================================================================
// PARA ESTUDIAR: ChallengeDetailPage.jsx (ruta "/desafios/:id")
// ----------------------------------------------------------------------------
// QUÉ ES: el detalle de UN desafío. Se entra desde cualquier fila de la lista
//   de /desafios, con o sin sesión (mirar no exige estar logueado).
// useParams(): lee el ":id" de la URL. Devuelve TEXTO, por eso Number(id)
//   antes de compararlo con challenge.id (que es número).
// QUÉ SE PUEDE HACER según el estado:
//   - abierto: anotarse (JoinChallengeForm) y votar las entregas.
//   - cerrado: ver las entregas; los puntos ya están en el Ranking.
// HIJOS: JoinChallengeForm (participar) y ChallengeEntries (entregas + voto),
//   el mismo bloque que usa /desafios.
// DATOS: el desafío viene del backend (GET /api/challenges vía AppContext);
//   las entregas siguen simuladas.
// PREGUNTA PROBABLE: "¿Qué pasa si pongo /desafios/999?" → find() devuelve
//   undefined y se muestra "Este desafío no existe" con un link a la lista.
// ============================================================================
import { useParams } from 'react-router-dom'
import JuryBand from '../components/layout/JuryBand'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { useApp } from '../context/AppContext'
import { JURY_WEIGHTS, PRIZE_POINTS } from '../data/mockData'
import { formatDate } from '../utils/format'
import ChallengeEntries from './challenges/ChallengeEntries'
import JoinChallengeForm from './challenges/JoinChallengeForm'
import './challenges/Challenges.css'

// Estado del desafío en palabras, para el encabezado.
const STATUS_TEXT = { OPEN: 'Abierto', CLOSED: 'Cerrado' }

function ChallengeDetailPage() {
  const { id } = useParams()
  const { challenges, submissions, loading } = useApp()
  const challenge = challenges.find(item => item.id === Number(id))

  if (!challenge) {
    // Mientras llegan los datos del back todavía no hay desafíos: no es que
    // no exista, es que no cargó.
    if (loading) {
      return <PageHeader title="Cargando desafío…" />
    }
    return (
      <>
        <PageHeader title="Desafío no encontrado" description="Puede que lo hayan dado de baja o que el link esté mal." />
        <section className="section">
          <div className="container">
            <EmptyState title="Este desafío no existe">
              <p>Volvé al listado para ver los desafíos abiertos.</p>
              <Button to="/desafios">Ir a Desafíos</Button>
            </EmptyState>
          </div>
        </section>
      </>
    )
  }

  const entryCount = submissions.filter(submission => submission.challengeId === challenge.id).length

  return (
    <>
      <PageHeader
        title={challenge.title}
        description={`${challenge.genre} / ${challenge.bpmRange} / ${challenge.rules}`}
        stats={[
          { label: 'Estado', value: STATUS_TEXT[challenge.status] },
          { label: 'Entregas', value: entryCount },
          { label: challenge.status === 'CLOSED' ? 'Terminó' : 'Cierra', value: formatDate(challenge.closesAt) },
          { label: '1er premio', value: challenge.prize },
        ]}
      >
        <Button variant="link" to="/desafios">
          <span aria-hidden="true">←</span> Volver a desafíos
        </Button>
      </PageHeader>

      <JuryBand>
        El voto de la comunidad pesa el {JURY_WEIGHTS.community}%, el del jurado verificado otro{' '}
        {JURY_WEIGHTS.verified}% y el invitado el {JURY_WEIGHTS.guest}%. Al cerrar se reparten{' '}
        {PRIZE_POINTS.join(', ')} puntos.
      </JuryBand>

      <JoinChallengeForm challenge={challenge} />

      <ChallengeEntries challenge={challenge} />

      {challenge.status === 'CLOSED' && (
        <section className="section">
          <div className="container">
            <p>
              Este desafío ya cerró y sus puntos están sumados en el ranking.{' '}
              <Button variant="link" to="/ranking">Ver ranking</Button>
            </p>
          </div>
        </section>
      )}
    </>
  )
}

export default ChallengeDetailPage
