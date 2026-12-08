import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { useApp } from '../../context/AppContext'
import { JURY_WEIGHTS } from '../../data/mockData'
import { plural } from '../../utils/format'
import VoteForm from './VoteForm'

// Entregas de un desafío y, si está en votación, el formulario para votarlas.
// Vive en un componente propio porque lo usan dos pantallas: el destacado de
// /desafios y el detalle /desafios/:id. Las dos secciones van juntas acá
// (y no en dos componentes) porque comparten estado: el link "Votar" de cada
// fila elige qué entrega aparece seleccionada en el formulario de abajo.
function ChallengeEntries({ challenge }) {
  const { user, submissions, setSubmissions } = useApp()
  // Cuántos votos se enviaron en esta visita. Sirve de dos cosas: saber si hay
  // que mostrar la confirmación, y como key del Alert, para que al votar dos
  // veces seguidas el mensaje se vuelva a montar y el lector de pantalla lo
  // anuncie de nuevo aunque el texto sea el mismo.
  const [votesSent, setVotesSent] = useState(0)
  // Entrega elegida para votar. Vive acá porque la eligen tanto el link
  // "Votar" de la lista como el select del formulario.
  const [voteTarget, setVoteTarget] = useState(null)

  const entries = submissions.filter(submission => submission.challengeId === challenge.id)
  // Solo se vota en la etapa de votación: en uno abierto todavía se compite y
  // en uno cerrado ya está el podio.
  const isVoting = challenge.status === 'VOTING'

  // Quién puede votar qué: hace falta sesión, no haber votado ya y que la
  // entrega no sea propia. El backend real lo vuelve a controlar; acá es para
  // no ofrecer un botón que después rebota.
  function canVote(submission) {
    return Boolean(user) && !submission.votedByMe && submission.producerName !== user.name
  }

  const votableOptions = entries.filter(canVote).map(submission => ({
    value: submission.id,
    label: `${submission.beatTitle}, ${submission.producerName}`,
  }))

  // Si la entrega elegida ya no se puede votar, se usa la primera disponible.
  const selectedOption = votableOptions.find(option => option.value === voteTarget) ?? votableOptions[0]

  function registerVote(submissionId) {
    setSubmissions(current =>
      current.map(submission =>
        submission.id === submissionId ? { ...submission, votedByMe: true } : submission
      )
    )
    setVotesSent(count => count + 1)
  }

  // Texto de la derecha de cada entrega: o se puede votar, o se explica por qué no.
  function entryAction(submission) {
    if (!isVoting) return null
    if (submission.producerName === user?.name) return <span className="beat-meta">Es tu entrega</span>
    if (submission.votedByMe) return <span className="beat-meta">Ya votaste</span>
    if (!user) {
      return <Link to="/login">Entrá para votar</Link>
    }
    return (
      <a href="#votar" onClick={() => setVoteTarget(submission.id)}>
        Votar<span className="visually-hidden"> {submission.beatTitle}</span>
      </a>
    )
  }

  return (
    <>
      <section className="section" id="entregas" aria-labelledby="entries-title">
        <div className="container">
          <div className="section-head">
            <h2 id="entries-title">Entregas</h2>
            <p>{plural(entries.length, 'entrega')}</p>
          </div>

          {entries.length === 0 ? (
            <p>Todavía no hay entregas en este desafío.</p>
          ) : (
            <ul className="item-list">
              {entries.map(submission => (
                <li key={submission.id} className="topline-row">
                  <div>
                    <h3>{submission.beatTitle}</h3>
                    <p className="beat-meta">por {submission.producerName}</p>
                  </div>
                  <div className="topline-actions">
                    <span className="beat-meta">{submission.bpm} BPM</span>
                    {/* Toda entrega trae su link al audio: no se puede
                        puntuar de 1 a 10 algo que no se escuchó. Se abre en
                        otra pestaña porque es un sitio externo. */}
                    {submission.audioUrl && (
                      <a href={submission.audioUrl} target="_blank" rel="noopener noreferrer">
                        Escuchar<span className="visually-hidden"> {submission.beatTitle} (se abre en otra pestaña)</span>
                      </a>
                    )}
                    {entryAction(submission)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {isVoting && (
        <section className="section" id="votar" aria-labelledby="vote-title">
          <div className="container">
            <div className="section-head">
              <h2 id="vote-title">Votar</h2>
              <p>{plural(votableOptions.length, 'entrega')} para votar</p>
            </div>

            {votesSent > 0 && (
              <Alert key={votesSent} kind="success">Tu voto se registró.</Alert>
            )}

            {!user && (
              <EmptyState title="Entrá para votar">
                <p>El voto de la comunidad pesa el {JURY_WEIGHTS.community}% del puntaje final.</p>
                <Button to="/login">Entrar</Button>
              </EmptyState>
            )}

            {user && votableOptions.length === 0 && (
              <EmptyState title="No te queda ninguna entrega por votar">
                <p>Ya votaste todas las entregas que no son tuyas en este desafío.</p>
              </EmptyState>
            )}

            {user && votableOptions.length > 0 && (
              // key: al votar, la entrega sale de la lista y el formulario tiene
              // que volver a arrancar con la primera opción que quede.
              <VoteForm
                key={votableOptions.map(option => option.value).join('-')}
                options={votableOptions}
                selected={selectedOption.value}
                onSelect={setVoteTarget}
                onVote={registerVote}
              />
            )}
          </div>
        </section>
      )}
    </>
  )
}

export default ChallengeEntries
