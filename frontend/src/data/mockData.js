// ============================================================================
// PARA ESTUDIAR: mockData.js (los datos simulados)
// ----------------------------------------------------------------------------
// QUÉ ES: los datos que SIGUEN simulados después de conectar el backend:
//   toplines, entregas de desafíos (votación), planes de Premium y constantes.
//   Usuarios, beats, comentarios, desafíos y ranking ya NO están acá: vienen
//   de la base de datos (ver data/api.js y docs/db/seed-demo.sql).
// POR QUÉ QUEDAN SIMULADOS: para la presentación se conectó el recorrido
//   principal (sesión, beats, comentarios, desafíos y ranking). Lo demás sigue
//   funcionando en memoria: se ve igual pero no se guarda en la base.
// QUIÉN LOS USA: AppContext copia toplines y submissions a useState (cambian
//   cuando el usuario sube un topline o vota). Los planes y las constantes se
//   importan directo.
// CONSTANTES EN MAYÚSCULA (GENRES, TOPLINE_STATUS, JURY_WEIGHTS...): valores
//   fijos que se usan en varias pantallas. Están en un solo lugar para no
//   escribir 'PENDING' a mano en 10 archivos y equivocarse en uno.
// ============================================================================
// Datos simulados que quedan (ver arriba). Están armados con los mismos ejemplos
// que el wireframe. Las fechas van en formato ISO (AAAA-MM-DD).

export const GENRES = ['Trap', 'Cumbia', 'Boom bap', 'Lo-fi', 'Reggaetón', 'R&B']

// Un topline es la voz de un artista sobre un beat ajeno. Al subirlo se crea
// una propuesta de colaboración que el dueño del beat acepta o rechaza.
export const TOPLINE_STATUS = { PENDING: 'PENDING', ACCEPTED: 'ACCEPTED', REJECTED: 'REJECTED' }

export const toplines = [
  { id: 1, beatId: 1, artistName: 'Kira Beats', audioUrl: 'https://soundcloud.com/kirabeats/topline-noche', status: 'PENDING', createdAt: '2026-10-18' },
  { id: 2, beatId: 1, artistName: 'Tomi Loop', audioUrl: 'https://soundcloud.com/tomiloop/topline-noche', status: 'ACCEPTED', createdAt: '2026-10-15' },
  { id: 3, beatId: 1, artistName: 'Luna Sur', audioUrl: 'https://soundcloud.com/lunasur/topline-noche', status: 'REJECTED', createdAt: '2026-10-14' },
  { id: 4, beatId: 5, artistName: 'Luna Sur', audioUrl: 'https://soundcloud.com/lunasur/topline-domingo', status: 'REJECTED', createdAt: '2026-10-14' },
  { id: 5, beatId: 2, artistName: 'DJ Nova', audioUrl: 'https://soundcloud.com/kira/cumbia-lunar-v2', status: 'PENDING', createdAt: '2026-10-20' },
  { id: 6, beatId: 4, artistName: 'DJ Nova', audioUrl: 'https://soundcloud.com/djnova/topline-madrugada', status: 'ACCEPTED', createdAt: '2026-10-12' },
]

// Jurado mixto de cada desafío y puntos que se reparten al cerrar.
export const JURY_WEIGHTS = { community: 30, verified: 30, guest: 40 }
export const PRIZE_POINTS = [500, 300, 150]

// Entregas de los desafíos. votedByMe simula que el usuario actual ya votó.
export const submissions = [
  { id: 1, challengeId: 1, beatTitle: 'Madrugada Fría', producerName: 'Kira Beats', bpm: 150, votedByMe: false },
  { id: 2, challengeId: 1, beatTitle: 'Calle Oscura', producerName: 'Tomi Loop', bpm: 142, votedByMe: true },
  { id: 3, challengeId: 1, beatTitle: 'Noche en Palermo', producerName: 'DJ Nova', bpm: 140, votedByMe: false },
]

export const plans = [
  {
    id: 'FREE', name: 'Free', price: 0, productionLimit: 50,
    features: ['Hasta 50 producciones', 'Participar en desafíos', 'Aparecer en el ranking'],
    missing: ['Sin beats destacados'],
  },
  {
    id: 'PREMIUM', name: 'Premium', price: 15000, productionLimit: null,
    features: ['Producciones sin límite', 'Participar en desafíos', 'Aparecer en el ranking', 'Beats destacados en el listado'],
    missing: [],
  },
]

// Producciones usadas por el usuario de demo (beats + toplines, histórico).
export const DEMO_PRODUCTIONS_USED = 12
