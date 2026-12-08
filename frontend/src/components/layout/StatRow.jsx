import './StatRow.css'

// La fila se diseñó para números cortos (128, 3, 48), pero también muestra
// textos: fechas, nombres y premios. A 3rem en Arial Black, "12/10/2026" o
// "Sesión de estudio" quedan tan anchos que el ojo no distingue dónde termina
// un dato y empieza el otro, así que los valores largos bajan de tamaño.
const LARGO_CORTO = 6

// Fila de números grandes con su etiqueta (ej. "128 / beats publicados").
// Se usa <dl>: cada dato es un par término-valor. El orden visual (número
// arriba) se logra con CSS, sin romper el orden semántico dt -> dd.
function StatRow({ stats }) {
  return (
    <dl className="stat-row">
      {stats.map(stat => (
        <div
          key={stat.label}
          className={String(stat.value).length > LARGO_CORTO ? 'stat stat-long' : 'stat'}
        >
          <dt className="label-caps">{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default StatRow
