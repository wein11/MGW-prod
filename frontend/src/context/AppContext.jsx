// ============================================================================
// PARA ESTUDIAR: AppContext.jsx (estado compartido de toda la app)
// ----------------------------------------------------------------------------
// QUÉ ES: un Context de React. Sirve para que muchos componentes lean y
//   modifiquen los mismos datos sin pasarlos por props de página en página
//   (eso se llama "prop drilling" y es lo que evitamos).
// LAS 3 PIEZAS:
//   1. createContext(null): crea el "canal" (AppContext).
//   2. <AppProvider>: componente que guarda los datos con useState y los
//      publica con <AppContext.Provider value={...}>. Se usa una sola vez,
//      en main.jsx, envolviendo toda la app.
//   3. useApp(): hook propio que hace useContext(AppContext). Cualquier
//      componente escribe `const { user, beats } = useApp()` y listo.
// QUÉ GUARDA:
//   - user + token: la sesión. login() y register() llaman al back; el token
//     que devuelve el login se manda después en los requests que lo necesitan
//     (publicar, comentar). Se copia a localStorage, así al apretar F5 se
//     sigue logueado (hasta que el token vence a las 24 h o se toca "Salir").
//   - beats, comments, challenges, submissions (entregas), toplines (con el
//     estado de su colaboración) y ranking: vienen del BACKEND (MySQL) con
//     fetch, a través de las funciones de data/api.js.
//   - los votos de los desafíos: siguen simulados en memoria (no se conectaron
//     en esta entrega).
// CÓMO SE CARGAN LOS DATOS (useEffect + fetch):
//   useEffect(() => { ... }, []) ejecuta el código UNA vez, cuando la app se
//   monta (el [] vacío = "sin dependencias, no se vuelve a ejecutar").
//   OJO en desarrollo: main.jsx usa <StrictMode>, que monta los componentes dos
//   veces a propósito para detectar errores. Por eso en la pestaña Network se
//   ven los requests duplicados con `npm run dev`; en el build final va una vez. Ahí se
//   piden los datos al back; cuando llegan, se guardan con setBeats(...), etc.,
//   y React re-dibuja las pantallas que los usan.
//   Mientras tanto `loading` es true (las pantallas muestran "Cargando…"), y si
//   el back no responde, `loadError` tiene un mensaje para mostrar.
// POR QUÉ ACÁ Y NO EN CADA PÁGINA: si se publica un beat, el cambio tiene que
//   verse en el listado, en Inicio y en la barra "En vivo". Con un solo lugar
//   que guarda los datos, todos ven lo mismo.
// PREGUNTA PROBABLE: "¿Qué pasa cuando llamo a setBeats?"
//   → React guarda el nuevo array y vuelve a dibujar todos los componentes que
//     usan beats (por eso el listado se actualiza solo).
// PREGUNTA PROBABLE: "¿Por qué setX(nuevoArray) y no beats.push(...)?"
//   → Porque en React el estado no se modifica directo: hay que darle un valor
//     NUEVO al setter. Si mutás el array, React no se entera y no re-dibuja.
// PREGUNTA PROBABLE: "¿Por qué el ranking hace un request por productor?"
//   → GET /api/ranking devuelve solo { producerId, totalPoints }. Para mostrar
//     el nombre, se pide GET /api/users/{id} de cada uno (son pocos). No se
//     cambió el back del módulo de desafíos para no tocar código de otro
//     integrante.
// ============================================================================
import { createContext, useContext, useEffect, useState } from 'react'
import { apiRequest, toBackRole, toBeat, toChallenge, toComment, toFrontRole, toSubmission, toTopline } from '../data/api'

// Estado compartido de toda la app: la sesión y los datos. Vive arriba de las
// rutas para que un cambio hecho en una pantalla se vea también en las otras
// sin pasar props por cada página. Beats, comentarios, desafíos, entregas,
// toplines y ranking salen del backend; los votos siguen simulados en memoria.
const AppContext = createContext(null)

// Clave con la que se guarda la sesión en localStorage.
const SESSION_KEY = 'mgw-session'

// Lee la sesión guardada en localStorage al abrir la app (o al apretar F5).
// localStorage es una memoria del navegador que NO se borra al recargar la
// página (useState sí). Guarda solo texto, por eso se usa JSON.parse.
// Devuelve null si no hay sesión, si venció (el back la da por vencida a las
// 24 h: no tiene sentido arrancar logueado con un token que ya no sirve) o si
// el navegador no deja leer localStorage (por eso el try/catch).
function loadStoredSession() {
  try {
    const stored = JSON.parse(localStorage.getItem(SESSION_KEY))
    if (!stored || new Date(stored.expiresAt) <= new Date()) return null
    return stored
  } catch {
    return null
  }
}

// { children } = todo lo que va entre <AppProvider> y </AppProvider> (la app).
export function AppProvider({ children }) {
  // user: { id, name, role: 'ARTIST' | 'LABEL' | 'ADMIN', plan: 'FREE' | 'PREMIUM' }
  // o null si no hay sesión.
  // useState(() => ...): la función corre UNA sola vez, al montar. Así la
  // sesión arranca con lo que haya en localStorage (sobrevive al F5).
  const [user, setUser] = useState(() => loadStoredSession()?.user ?? null)
  // token: el string que devuelve POST /api/auth/login. Se manda en cada
  // request que necesita sesión (header Authorization: Bearer <token>).
  const [token, setToken] = useState(() => loadStoredSession()?.token ?? null)
  // Cuándo vence el token (lo manda el back en el login). Se guarda para no
  // recuperar una sesión vencida al recargar.
  const [expiresAt, setExpiresAt] = useState(() => loadStoredSession()?.expiresAt ?? null)
  // Datos que vienen del backend: arrancan vacíos y se llenan en el useEffect.
  const [beats, setBeats] = useState([])
  const [comments, setComments] = useState([])
  const [challenges, setChallenges] = useState([])
  const [ranking, setRanking] = useState([])
  // Entregas a los desafíos, tal como las manda el back (sin título ni BPM).
  const [submissions, setSubmissions] = useState([])
  // true mientras se espera la primera respuesta del back.
  const [loading, setLoading] = useState(true)
  // Mensaje para mostrar si el back no respondió ('' = sin error).
  const [loadError, setLoadError] = useState('')
  // Toplines ya juntados con el estado de su colaboración (ver toTopline).
  const [toplines, setToplines] = useState([])

  // Pide los comentarios de UN beat y reemplaza solo los de ese beat en el
  // estado (los de los otros beats quedan como estaban). Se usa al cargar la
  // app y después de comentar.
  async function loadComments(beatId) {
    const result = await apiRequest(`/api/beats/${beatId}/comments`)
    if (!result.ok) return
    const fresh = result.data.map(comment => toComment(comment, beatId))
    setComments(current => [...current.filter(c => c.beatId !== beatId), ...fresh])
  }

  // Pide todos los beats al back. Se ordenan del más nuevo al más viejo porque
  // las pantallas muestran primero lo último publicado. Se ordena por id (lo
  // genera MySQL en orden creciente) y no por fecha, porque la fecha no tiene
  // hora y dos beats del mismo día quedarían en cualquier orden. Después trae los
  // comentarios de cada beat, porque el listado muestra cuántos tiene cada uno.
  // Devuelve true/false para que quien la llama sepa si salió bien.
  async function reloadBeats() {
    const result = await apiRequest('/api/beats')
    if (!result.ok) return false
    // b.id - a.id: número negativo = a va antes. Id más grande = más nuevo = primero.
    const list = result.data.map(toBeat).sort((a, b) => b.id - a.id)
    setBeats(list)
    // Promise.all espera a que terminen todos los pedidos de comentarios.
    await Promise.all(list.map(beat => loadComments(beat.id)))
    return true
  }

  // Ranking: el back da { producerId, totalPoints } ya ordenado de mayor a
  // menor. Se busca el nombre de cada productor con GET /api/users/{id}.
  async function loadRanking() {
    const result = await apiRequest('/api/ranking')
    if (!result.ok) return
    const entries = await Promise.all(result.data.map(async (entry, index) => {
      const userResult = await apiRequest(`/api/users/${entry.producerId}`)
      return {
        position: index + 1,
        name: userResult.ok ? userResult.data.displayName : `Productor ${entry.producerId}`,
        points: entry.totalPoints,
      }
    }))
    setRanking(entries)
  }

  // Pide las entregas de UN desafío y reemplaza solo las de ese desafío (igual
  // que loadComments con los beats). Se usa al cargar los desafíos y después
  // de anotarse. Si ya habías votado una entrega, se conserva la marca: los
  // votos siguen simulados y el back no sabe quién votó qué.
  async function loadSubmissions(challengeId) {
    const result = await apiRequest(`/api/challenges/${challengeId}/submissions`)
    if (!result.ok) return
    setSubmissions(current => {
      const votedIds = current.filter(s => s.votedByMe).map(s => s.id)
      const fresh = result.data
        .map(toSubmission)
        .map(s => ({ ...s, votedByMe: votedIds.includes(s.id) }))
      return [...current.filter(s => s.challengeId !== challengeId), ...fresh]
    })
  }

  // Pide los toplines y las colaboraciones (dos tablas en el back) y los junta
  // con toTopline. Se usa al abrir la app y después de subir, editar, borrar,
  // aceptar o rechazar. Un topline sin colaboración (el dueño del beat quitó
  // la propuesta) no se muestra. Devuelve true/false como reloadBeats.
  async function reloadToplines() {
    // Promise.all: los dos pedidos salen a la vez y se espera a que lleguen ambos.
    const [toplinesResult, collaborationsResult] = await Promise.all([
      apiRequest('/api/toplines'),
      apiRequest('/api/collaborations'),
    ])
    if (!toplinesResult.ok || !collaborationsResult.ok) return false
    const list = toplinesResult.data
      .map(topline => toTopline(topline, collaborationsResult.data))
      .filter(topline => topline.status !== null)
    setToplines(list)
    return true
  }

  // Pide la lista de desafíos. Se usa al abrir la app y después de que una
  // discográfica crea uno nuevo (CreateChallengeForm). Después trae las
  // entregas de cada uno, porque las tarjetas muestran cuántas tiene.
  async function reloadChallenges() {
    const result = await apiRequest('/api/challenges')
    if (!result.ok) return
    const list = result.data.map(toChallenge)
    setChallenges(list)
    await Promise.all(list.map(challenge => loadSubmissions(challenge.id)))
  }

  // Copia la sesión a localStorage cada vez que cambia (login, Premium,
  // logout). [user, token, expiresAt] = "volvé a ejecutar esto cuando cambie
  // alguno de estos tres". Sin sesión (logout) se borra la copia.
  // Se guarda id, nombre, rol, plan, token y vencimiento: nunca la contraseña.
  useEffect(() => {
    try {
      if (user && token) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ user, token, expiresAt }))
      } else {
        localStorage.removeItem(SESSION_KEY)
      }
    } catch {
      // Navegador sin localStorage (por ejemplo, modo privado estricto): la
      // sesión sigue funcionando, solo que no sobrevive al F5.
    }
  }, [user, token, expiresAt])

  // Se ejecuta una sola vez al abrir la app ([] = sin dependencias).
  // La función async va adentro porque useEffect no puede recibir una función
  // async directamente (tiene que devolver nada o una función de limpieza).
  useEffect(() => {
    async function loadAll() {
      const beatsOk = await reloadBeats()
      if (!beatsOk) {
        setLoadError('No se pudo conectar con el servidor. Revisá que el backend esté corriendo en el puerto 8080.')
      }
      await Promise.all([reloadChallenges(), reloadToplines(), loadRanking()])
      setLoading(false)
    }
    loadAll()
  }, [])

  // Login real: POST /api/auth/login con email y contraseña. El back compara el
  // hash de la contraseña y, si coincide, crea una sesión y devuelve
  // { token, user, expiresAt }. Guardamos el token y los datos del usuario.
  // Devuelve 'ok', 'invalid' (401: email o contraseña incorrectos) o 'error'
  // (el back no respondió u otro problema), para que LoginPage muestre el
  // mensaje que corresponde a cada caso.
  // En la sesión del front va id, nombre, rol y plan: nunca la contraseña.
  async function login(email, password) {
    const result = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: email.trim().toLowerCase(), password },
    })
    if (result.status === 401) return 'invalid'
    if (!result.ok) return 'error'
    const backUser = result.data.user
    const newToken = result.data.token
    // El plan se le pide al back (GET /api/subscriptions/me) con el token
    // recién recibido. Solo los artistas tienen plan: a una discográfica el
    // back le contesta 403, y ahí queda FREE.
    let plan = 'FREE'
    if (backUser.role === 'ARTIST') {
      const subscription = await apiRequest('/api/subscriptions/me', { token: newToken })
      if (subscription.ok) plan = subscription.data.plan
    }
    setToken(newToken)
    setExpiresAt(result.data.expiresAt)
    setUser({
      id: backUser.id,
      name: backUser.displayName,
      role: toFrontRole(backUser.role),
      plan,
    })
    return 'ok'
  }

  // Registro real: POST /api/auth/register. Los nombres de los campos son los
  // de la entidad User del back (displayName, no name) y el rol se traduce
  // (LABEL → DISCOGRAFICA). Si sale bien (201), inicia sesión con login().
  // Devuelve 'ok', 'exists' (409: email repetido) o 'error' (cualquier otro caso).
  async function register({ name, email, password, role, city }) {
    const result = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        displayName: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: toBackRole(role),
        city: city?.trim() || null,
      },
    })
    if (result.status === 409) return 'exists'
    if (!result.ok) return 'error'
    // La cuenta ya quedó creada: si el login de después falla, igual se
    // devuelve 'error' y RegisterPage muestra el mensaje general.
    const loggedIn = await login(email, password)
    return loggedIn === 'ok' ? 'ok' : 'error'
  }

  // Pasar a Premium: POST /api/subscriptions/upgrade con el token. El back
  // "cobra" con su pasarela simulada y guarda el plan PREMIUM en MySQL (así
  // también se levanta el límite de producciones al publicar beats).
  // Devuelve true si quedó Premium, false si el back no respondió bien.
  async function upgradeToPremium() {
    const result = await apiRequest('/api/subscriptions/upgrade', { method: 'POST', token })
    if (!result.ok || result.data.plan !== 'PREMIUM') return false
    setUser({ ...user, plan: 'PREMIUM' })
    return true
  }

  // Cerrar sesión = olvidar el usuario y el token. Las páginas que miran
  // `user` se re-dibujan solas (por ejemplo, el Header vuelve a mostrar "Entrar").
  // El useEffect de arriba ve user = null y borra la copia de localStorage.
  function logout() {
    setUser(null)
    setToken(null)
    setExpiresAt(null)
  }

  // La entrega del back no trae título ni BPM: se completan con el beat
  // publicado que tiene el mismo link y el mismo productor. Se calcula en cada
  // render (no se guarda en otro useState), así nunca queda desactualizado
  // respecto de beats. Si no se encuentra el beat, se muestra el productor.
  function withBeatData(submission) {
    const beat = beats.find(
      b => b.ownerId === submission.producerId && b.audioUrl === submission.audioUrl
    )
    return {
      ...submission,
      beatTitle: beat?.title ?? `Entrega de ${submission.producerName}`,
      bpm: beat?.bpm ?? null,
    }
  }

  // Todo lo que se publica en el Context. Lo que no está acá (loadRanking)
  // queda privado: solo se usa adentro de este archivo.
  const value = {
    user, token, login, register, upgradeToPremium, logout,
    // Beats y comentarios no se cambian a mano desde las páginas: después de
    // publicar, editar o borrar se llama a reloadBeats() y se relee de MySQL.
    beats, reloadBeats,
    comments, loadComments,
    challenges, reloadChallenges, ranking,
    loading, loadError,
    toplines, reloadToplines,
    // setSubmissions queda solo para marcar votos (simulados) en memoria.
    submissions: submissions.map(withBeatData), setSubmissions, loadSubmissions,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// Hook propio: atajo para no escribir useContext(AppContext) en cada página.
// Por convención, todo lo que empieza con "use" es un hook.
export function useApp() {
  return useContext(AppContext)
}
