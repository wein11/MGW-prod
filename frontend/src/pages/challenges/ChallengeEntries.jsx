import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { useApp } from '../../context/AppContext'
import { JURY_WEIGHTS } from '../../data/mockData'
import { plural } from '../../utils/format'
import VoteForm from './VoteForm'

function ChallengeEntries({ challenge }) {
  const { user, submissions, setSubmissions } = useApp()
  // Votos enviados en esta visita: muestra la confirmación y es la key del Alert
  // (así se vuelve a anunciar en cada voto).
  const [votesSent, setVotesSent] = useState(0)
  // Entrega elegida para votar. Vive acá porque la eligen tanto el link
  // "Votar" de la lista como el select del formulario.
  const [voteTarget, setVoteTarget] = useState(null)

  const entries = submissions.filter(submission => submission.challengeId === challenge.id)
  // El back no tiene una etapa "en votación": un desafío está abierto o
  // cerrado según su deadline. Cerrado ya tiene resultados, no se vota más.
  const canVoteHere = challenge.status !== 'CLOSED'

  // Quién puede votar qué. El backend real lo vuelve a controlar; acá es para
  // no ofrecer un botón que después rebota.
  function canVote(submission) {
    return canVoteHere && Boolean(user) && !submission.votedByMe && submission.producerId !== user.id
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
    if (!canVoteHere) return null
    if (submission.producerId === user?.id) return <span className="beat-meta">Es tu entrega</span>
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
                    {submission.bpm && <span className="beat-meta">{submission.bpm} BPM</span>}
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

      {canVoteHere && (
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
