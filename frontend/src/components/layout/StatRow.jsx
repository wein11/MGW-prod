import './StatRow.css'

// Los textos largos (fechas, premios) van más chicos para que no se pisen entre sí.
const SHORT_LENGTH = 6

// Fila de números con su etiqueta. <dl> porque son pares nombre-valor; el CSS pone el número arriba.
function StatRow({ stats }) {
  return (
    <dl className="stat-row">
      {stats.map(stat => (
        <div
          key={stat.label}
          className={String(stat.value).length > SHORT_LENGTH ? 'stat stat-long' : 'stat'}
        >
          <dt className="label-caps">{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default StatRow
