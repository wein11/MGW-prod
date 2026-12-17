import cover1 from '../assets/covers/cover-1.svg'
import cover2 from '../assets/covers/cover-2.svg'
import cover3 from '../assets/covers/cover-3.svg'
import cover4 from '../assets/covers/cover-4.svg'

// Dirección del backend de Spring Boot (server.port=8080 en application.properties).
export const API_URL = 'http://localhost:8080'

// Request al back. Devuelve siempre { ok, status, data } (status 0 si el back no respondió).
export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    const response = await fetch(API_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
    // Algunas respuestas de error no traen cuerpo: por eso se lee como texto y
    // solo se convierte a JSON si vino algo.
    const text = await response.text()
    const data = text ? JSON.parse(text) : null
    return { ok: response.ok, status: response.status, data }
  } catch {
    // El back está apagado o no se pudo conectar: no hay status HTTP.
    return { ok: false, status: 0, data: null }
  }
}

// El back no guarda imagen de portada: se elige una de las 4 locales según el
// género, así un mismo género siempre tiene la misma portada.
const COVER_BY_GENRE = {
  Trap: cover1,
  Cumbia: cover2,
  'Boom bap': cover3,
  'Lo-fi': cover4,
  'Reggaetón': cover2,
  'R&B': cover4,
}

// Las fechas del back vienen como "2026-10-12T20:40:49Z" (Instant de Java).
// Las pantallas usan solo la parte de la fecha: "2026-10-12".
function toDateOnly(isoDateTime) {
  return isoDateTime ? isoDateTime.slice(0, 10) : ''
}

// Beat del back → beat como lo usan las pantallas.
export function toBeat(beat) {
  return {
    id: beat.id,
    title: beat.title,
    genre: beat.genre,
    bpm: beat.bpm,
    key: beat.key ?? '',
    audioUrl: beat.audioUrl,
    description: beat.description ?? '',
    // producer viene de la relación @ManyToOne de Beat (solo lectura).
    ownerName: beat.producer?.displayName ?? '',
    // id del productor: lo usa "Crear desafío" para elegir artista invitado.
    ownerId: beat.producer?.id ?? null,
    publishedAt: toDateOnly(beat.createdAt),
    cover: COVER_BY_GENRE[beat.genre] ?? cover1,
  }
}

// Comentario del back → comentario como lo usa CommentsSection.
// beatId se pasa aparte porque el back no lo repite en cada comentario.
export function toComment(comment, beatId) {
  return {
    id: comment.id,
    beatId,
    authorName: comment.author?.displayName ?? '',
    text: comment.text,
    createdAt: toDateOnly(comment.createdAt),
  }
}

// Entrega del back → entrega como la usan Desafíos y el detalle de un desafío.
// El back guarda solo quién entregó y el link del audio. El título y el BPM no
// se guardan en la entrega: los completa AppContext buscando el beat publicado
// con ese mismo link (withBeatData).
// votedByMe arranca en false: los votos siguen simulados en memoria.
export function toSubmission(submission) {
  return {
    id: submission.id,
    challengeId: submission.challenge?.id ?? null,
    // producer viene de la relación @ManyToOne de Submission (solo lectura).
    producerId: submission.producerId,
    producerName: submission.producer?.displayName ?? '',
    audioUrl: submission.audioUrl,
    votedByMe: false,
  }
}

// Topline del back → topline como lo usan el detalle del beat y Colaboraciones.
// El back guarda el estado (PENDING/ACCEPTED/REJECTED) en OTRA tabla,
// collaborations, que apunta al topline con toplineId. Acá se juntan: se busca
// la colaboración de este topline y se copian su estado y su id (el id hace
// falta para aceptar, rechazar o quitar la propuesta).
export function toTopline(topline, collaborations) {
  const collaboration = collaborations.find(c => c.toplineId === topline.id)
  return {
    id: topline.id,
    beatId: topline.beat?.id ?? null,
    artistId: topline.artistId,
    // artist viene de la relación @ManyToOne de Topline (solo lectura).
    artistName: topline.artist?.displayName ?? '',
    audioUrl: topline.audioUrl,
    createdAt: toDateOnly(topline.createdAt),
    status: collaboration?.status ?? null,
    collaborationId: collaboration?.id ?? null,
  }
}

// Mensaje para los errores más comunes del back al modificar algo con token.
// action: qué se quería hacer, por ejemplo 'aceptar la propuesta'.
export function actionErrorMessage(status, action) {
  if (status === 401) return `Tu sesión venció. Volvé a entrar para ${action}.`
  if (status === 403) return `No podés ${action}: no tenés permiso o ya se decidió.`
  if (status === 404) return 'Ya no existe: puede que alguien lo haya borrado.'
  return `No se pudo ${action}. Revisá tu conexión y probá de nuevo.`
}

// Desafío del back → desafío como lo usan Desafíos, Inicio y la barra superior.
// El back no guarda un "estado": se calcula comparando el deadline con ahora.
export function toChallenge(challenge) {
  const isOpen = new Date(challenge.deadline) > new Date()
  return {
    id: challenge.id,
    title: challenge.title,
    genre: challenge.genre,
    bpmRange: `${challenge.bpm} BPM`,
    rules: challenge.theme ?? 'libre',
    closesAt: toDateOnly(challenge.deadline),
    prize: challenge.prizeFirst ?? 'A definir',
    status: isOpen ? 'OPEN' : 'CLOSED',
  }
}

// Los roles tienen nombres distintos en cada lado: el back usa DISCOGRAFICA y
// el front LABEL (así estaban hechas las pantallas). ARTIST y ADMIN son iguales.
export function toFrontRole(role) {
  return role === 'DISCOGRAFICA' ? 'LABEL' : role
}

export function toBackRole(role) {
  return role === 'LABEL' ? 'DISCOGRAFICA' : role
}
