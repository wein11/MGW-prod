// ============================================================================
// PARA ESTUDIAR: RankingPage.jsx (ruta "/ranking")
// ----------------------------------------------------------------------------
// QUÉ ES: la tabla de productores ordenada por puntos (el "Music Score").
// SEMÁNTICA (criterio 3): es un <table> de verdad con <caption>, <thead>,
//   <th scope="col"> y filas. Para datos tabulares se usa una tabla; si fuera
//   un montón de <div>, el lector de pantalla no podría decir "fila 4,
//   columna Puntos".
// El encabezado explica cómo se ganan los puntos (PRIZE_POINTS: 500/300/150
//   por puesto del podio) y muestra los puntos del primero.
// Si hay sesión, se destaca la fila del usuario (renderizado condicional).
// DATOS: el ranking viene del backend (GET /api/ranking) a través de
//   AppContext. "Productores" es cuántos tienen puntos en el ranking.
// ============================================================================
import PageHeader from '../components/layout/PageHeader'
import Alert from '../components/ui/Alert'
import { useApp } from '../context/AppContext'
import { PRIZE_POINTS } from '../data/mockData'
import './ranking/Ranking.css'

// Ranking (wireframe 6). Es una tabla de verdad: tres columnas de datos con
// encabezado, no una lista maquetada. Eso le da a un lector de pantalla el
// "fila 4, puesto 4, productor Luna Sur, puntos 800" sin que lo armemos a mano.
function RankingPage() {
  const { user, ranking, loading, loadError } = useApp()
  // Mientras carga, el ranking está vacío: el ?. evita romper con ranking[0] undefined.
  const leaderPoints = ranking[0]?.points ?? 0

  return (
    <>
      <PageHeader
        title="Ranking"
        description={`Cada podio suma ${PRIZE_POINTS.join(', ')} puntos según el puesto en el desafío.`}
        stats={[
          { value: ranking.length, label: 'Productores' },
          { value: leaderPoints, label: 'Puntos del primero' },
        ]}
      />
      {/* Aviso si el back no respondió o todavía está cargando. */}
      {(loading || loadError) && (
        <section className="section">
          <div className="container">
            <Alert kind={loadError ? 'error' : 'info'}>{loadError || 'Cargando…'}</Alert>
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="producers-title">
        <div className="container">
          <div className="section-head">
            <h2 id="producers-title">Productores</h2>
            <p>Top {ranking.length}</p>
          </div>

          {/* A 375 px la tabla no entra: este contenedor la deja desplazarse
              sola en horizontal, sin que se mueva la página entera. */}
          <div className="table-scroll">
            <table className="ranking-table">
              {/* El caption nombra la tabla para quien no ve el h2 de arriba.
                  Se oculta a la vista para no repetir el título dos veces. */}
              <caption className="visually-hidden">
                Ranking de productores: los {ranking.length} primeros, con su puesto y sus puntos.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Puesto</th>
                  <th scope="col">Productor</th>
                  <th scope="col" className="ranking-points">Puntos</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map(entry => {
                  const isMe = user?.name === entry.name
                  return (
                    <tr key={entry.position} className={isMe ? 'ranking-me' : undefined}>
                      {/* th scope="row": el puesto identifica la fila. */}
                      <th scope="row">{entry.position}</th>
                      <td>
                        {entry.name}
                        {/* "(vos)" va en el texto y no solo en el color de
                            fondo: el resalte no se puede leer en voz alta. */}
                        {isMe && ' (vos)'}
                      </td>
                      <td className="ranking-points">{entry.points}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {!user && (
            <p className="ranking-hint">
              Entrá con tu cuenta para encontrarte más rápido en la tabla.
            </p>
          )}
        </div>
      </section>
    </>
  )
}

export default RankingPage
