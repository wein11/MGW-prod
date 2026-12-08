// ============================================================================
// PARA ESTUDIAR: CommentsSection.jsx (comentarios de un beat)
// ----------------------------------------------------------------------------
// QUÉ ES: la lista de comentarios del beat y el formulario para agregar uno.
// PROPS: beatId (lo pasa BeatDetailPage).
// beatComments = comments.filter(...) → solo los de este beat.
// QUIÉN COMENTA: cualquiera con sesión (artista o discográfica). Sin sesión
//   se muestra un link para entrar.
// VALIDACIÓN: obligatorio y máximo 500 caracteres (MAX_LENGTH).
// AL ENVIAR (conectado al backend): POST /api/beats/{beatId}/comments con el
//   token de la sesión y solo el texto (el autor y la fecha los pone el back).
//   Si responde 201, loadComments(beatId) vuelve a pedir los comentarios de
//   este beat y se muestra "Tu comentario se publicó". El contador del listado
//   se actualiza solo (sale del mismo Context). 401 = la sesión venció.
// ============================================================================
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import FormField from '../../components/ui/FormField'
import { useApp } from '../../context/AppContext'
import { apiRequest } from '../../data/api'
import { formatDate, plural } from '../../utils/format'
import { focusFirstError, hasErrors } from '../../utils/form'

const MAX_LENGTH = 500

// Comentarios de un beat: la lista y el formulario para sumar uno.
// Comenta cualquier usuario con sesión (artista o discográfica).
function CommentsSection({ beatId }) {
  const { user, token, comments, loadComments } = useApp()
  const [text, setText] = useState('')
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  // Mensaje si el back rechazó el comentario ('' = sin error).
  const [sendError, setSendError] = useState('')

  const beatComments = comments.filter(comment => comment.beatId === beatId)

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    setSent(false)
    setSendError('')
    const length = text.trim().length
    const found = {}
    if (length === 0) {
      found.comment = 'Escribí tu comentario antes de enviarlo.'
    } else if (length > MAX_LENGTH) {
      found.comment = `El comentario puede tener hasta ${MAX_LENGTH} caracteres (tiene ${length}).`
    }
    setErrors(found)
    if (hasErrors(found)) {
      focusFirstError(found)
      return
    }
    setSending(true)
    const result = await apiRequest(`/api/beats/${beatId}/comments`, {
      method: 'POST',
      token,
      body: { text: text.trim() },
    })
    if (!result.ok) {
      setSending(false)
      setSendError(result.status === 401
        ? 'Tu sesión venció. Volvé a entrar para comentar.'
        : 'No se pudo publicar el comentario. Probá de nuevo.')
      return
    }
    // Se vuelven a pedir los comentarios de este beat para mostrar el nuevo
    // tal como quedó guardado en la base.
    await loadComments(beatId)
    setSending(false)
    setSent(true)
    setText('')
  }

  return (
    <section className="section" aria-labelledby="comments-title">
      <div className="container">
        <div className="section-head">
          <h2 id="comments-title">Comentarios</h2>
          <p>{plural(beatComments.length, 'comentario')}</p>
        </div>

        {beatComments.length === 0 ? (
          <p>Todavía nadie comentó este beat.</p>
        ) : (
          <ul className="item-list">
            {beatComments.map(comment => (
              <li key={comment.id} className="comment">
                <p className="comment-head">
                  <strong>{comment.authorName}</strong>
                  <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
                </p>
                <p>{comment.text}</p>
              </li>
            ))}
          </ul>
        )}

        {user ? (
          <form className="narrow-form" onSubmit={handleSubmit} noValidate>
            <FormField
              id="comment"
              label="Tu comentario"
              type="textarea"
              value={text}
              onChange={setText}
              error={errors.comment}
              hint={`Hasta ${MAX_LENGTH} caracteres.`}
              placeholder="Contale al productor qué te pareció"
              required
            />
            <Button type="submit" disabled={sending}>
              {sending ? 'Enviando…' : 'Comentar'}
            </Button>
            {sent && <Alert kind="success">Tu comentario se publicó.</Alert>}
            {sendError && <Alert kind="error">{sendError}</Alert>}
          </form>
        ) : (
          <p>
            <Link to="/login">Entrá</Link> para dejar un comentario.
          </p>
        )}
      </div>
    </section>
  )
}

export default CommentsSection
