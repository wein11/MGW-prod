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
//   - user + token: la sesión (ver login/register más abajo).
//   - beats, comments, challenges, ranking: vienen del BACKEND (MySQL) con
//     fetch, a través de las funciones de data/api.js.
//   - toplines, submissions: siguen simulados con mockData.js (no se conectaron
//     en esta entrega).
// CÓMO SE CARGAN LOS DATOS (useEffect + fetch):
//   useEffect(() => { ... }, []) ejecuta el código UNA vez, cuando la app se
//   monta (el [] vacío = "sin dependencias, no se vuelve a ejecutar"). Ahí se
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
import { apiRequest, toBeat, toChallenge, toComment } from '../data/api'
import * as mock from '../data/mockData'

// Estado compartido de toda la app: la sesión y los datos. Vive arriba de las
// rutas para que un cambio hecho en una pantalla se vea también en las otras
// sin pasar props por cada página. Beats, comentarios, desafíos y ranking salen
// del backend; toplines y entregas siguen simulados en memoria.
const AppContext = createContext(null)

// { children } = todo lo que va entre <AppProvider> y </AppProvider> (la app).
export function AppProvider({ children }) {
  // user: { name, role: 'ARTIST' | 'LABEL', plan: 'FREE' | 'PREMIUM' } o null si no hay sesión.
  const [user, setUser] = useState(null)
  // Cuentas de esta visita: las de demo más las creadas en Registro. Cada una
  // guarda su plan, así un usuario que pasó a Premium sigue Premium si sale y
  // vuelve a entrar. Como todo lo demás, un F5 las vuelve a las de demo.
  // .map(u => ({ ...u, plan: 'FREE' })) copia cada usuario y le agrega plan.
  const [accounts, setAccounts] = useState(mock.users.map(u => ({ ...u, plan: 'FREE' })))
  // Datos que vienen del backend: arrancan vacíos y se llenan en el useEffect.
  const [beats, setBeats] = useState([])
  const [comments, setComments] = useState([])
  const [challenges, setChallenges] = useState([])
  const [ranking, setRanking] = useState([])
  // true mientras se espera la primera respuesta del back.
  const [loading, setLoading] = useState(true)
  // Mensaje para mostrar si el back no respondió ('' = sin error).
  const [loadError, setLoadError] = useState('')
  // Datos que siguen simulados (no se conectaron en esta entrega).
  const [toplines, setToplines] = useState(mock.toplines)
  const [submissions, setSubmissions] = useState(mock.submissions)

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
  // las pantallas muestran primero lo último publicado. Después trae los
  // comentarios de cada beat, porque el listado muestra cuántos tiene cada uno.
  // Devuelve true/false para que quien la llama sepa si salió bien.
  async function reloadBeats() {
    const result = await apiRequest('/api/beats')
    if (!result.ok) return false
    const list = result.data.map(toBeat).sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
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

  async function loadChallenges() {
    const result = await apiRequest('/api/challenges')
    if (result.ok) setChallenges(result.data.map(toChallenge))
  }

  // Se ejecuta una sola vez al abrir la app ([] = sin dependencias).
  // La función async va adentro porque useEffect no puede recibir una función
  // async directamente (tiene que devolver nada o una función de limpieza).
  useEffect(() => {
    async function loadAll() {
      const beatsOk = await reloadBeats()
      if (!beatsOk) {
        setLoadError('No se pudo conectar con el servidor. Revisá que el backend esté corriendo en el puerto 8080.')
      }
      await Promise.all([loadChallenges(), loadRanking()])
      setLoading(false)
    }
    loadAll()
  }, [])

  // Busca una cuenta por email. trim() saca espacios y toLowerCase() pasa a
  // minúsculas, así " Artista@MGW.com " encuentra a "artista@mgw.com".
  function findAccount(email) {
    return accounts.find(a => a.email === email.trim().toLowerCase())
  }

  // Devuelve true si el email y la contraseña coinciden con una cuenta.
  // En la sesión solo va nombre, rol y plan: nunca el email ni la contraseña.
  // LoginPage usa el true/false para mostrar el error o entrar.
  function login(email, password) {
    const found = findAccount(email)
    if (!found || found.password !== password) return false
    setUser({ name: found.name, role: found.role, plan: found.plan })
    return true
  }

  // Alta simulada: con los datos ya validados, crea la cuenta e inicia la
  // sesión. Devuelve false si el email ya tiene una cuenta.
  function register({ name, email, password, role }) {
    if (findAccount(email)) return false
    const account = { name: name.trim(), email: email.trim().toLowerCase(), password, role, plan: 'FREE' }
    // [...accounts, account] = array nuevo con todas las cuentas + la nueva.
    setAccounts([...accounts, account])
    setUser({ name: account.name, role, plan: 'FREE' })
    return true
  }

  // Se llama al terminar el pago simulado de Premium. Cambia el plan en dos
  // lugares: en la cuenta (para que dure si sale y vuelve a entrar) y en la
  // sesión actual (para que se vea ya).
  function upgradeToPremium() {
    setAccounts(accounts.map(a => (a.name === user.name ? { ...a, plan: 'PREMIUM' } : a)))
    setUser({ ...user, plan: 'PREMIUM' })
  }

  // Cerrar sesión = volver user a null. Las páginas que miran `user` se
  // re-dibujan solas (por ejemplo, el Header vuelve a mostrar "Entrar").
  function logout() {
    setUser(null)
  }

  // Todo lo que se publica en el Context. Lo que no está acá (accounts,
  // findAccount) queda privado: solo se usa adentro de este archivo.
  const value = {
    user, login, register, upgradeToPremium, logout,
    // setBeats/setComments siguen publicados para ManageBeat (editar/borrar),
    // que sigue simulado: cambia la pantalla pero no la base.
    beats, setBeats, reloadBeats,
    comments, setComments, loadComments,
    challenges, ranking,
    loading, loadError,
    toplines, setToplines,
    submissions, setSubmissions,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// Hook propio: atajo para no escribir useContext(AppContext) en cada página.
// Por convención, todo lo que empieza con "use" es un hook.
export function useApp() {
  return useContext(AppContext)
}
