// ============================================================================
// PARA ESTUDIAR: mockData.js (los datos simulados)
// ----------------------------------------------------------------------------
// QUÉ ES: los datos que SIGUEN simulados después de conectar el backend:
//   planes de Premium y constantes.
//   Usuarios, beats, comentarios, desafíos, entregas, toplines y ranking ya NO están acá: vienen
//   de la base de datos (ver data/api.js y docs/db/seed-demo.sql).
// POR QUÉ QUEDAN SIMULADOS: para la presentación se conectó el recorrido
//   principal (sesión, beats, comentarios, desafíos, entregas, toplines y ranking). Lo demás sigue
//   funcionando en memoria: se ve igual pero no se guarda en la base.
// QUIÉN LOS USA: los planes y las constantes se importan directo donde se usan.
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

// Jurado mixto de cada desafío y puntos que se reparten al cerrar.
export const JURY_WEIGHTS = { community: 30, verified: 30, guest: 40 }
export const PRIZE_POINTS = [500, 300, 150]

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
