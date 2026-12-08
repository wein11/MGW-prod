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
import Podium from './challenges/Podium'
import './challenges/Challenges.css'

// Estado del desafío en palabras, para el recuadro de datos del encabezado.
const ESTADOS = { OPEN: 'Abierto', VOTING: 'En votación', CLOSED: 'Cerrado' }

// Detalle de un desafío (/desafios/:id). Se entra desde cualquier fila de la
// lista, con o sin sesión: mirar un desafío no exige estar logueado. Según el
// estado cambia qué se puede hacer: en uno abierto se compite, en uno en
// votación se vota y en uno cerrado se ve el podio.
function ChallengeDetailPage() {
  const { id } = useParams()
  const { challenges, submissions } = useApp()
  // useParams devuelve texto: se pasa a número para comparar con challenge.id.
  const challenge = challenges.find(item => item.id === Number(id))

  if (!challenge) {
    return (
      <>
        <PageHeader title="Desafío no encontrado" description="Puede que lo hayan dado de baja o que el link esté mal." />
        <section className="section">
          <div className="container">
            <EmptyState title="Este desafío no existe">
              <p>Volvé al listado para ver los desafíos abiertos y en votación.</p>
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
          { label: 'Estado', value: ESTADOS[challenge.status] },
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

      {challenge.podium && <Podium challenge={challenge} />}
    </>
  )
}

export default ChallengeDetailPage
