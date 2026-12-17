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
