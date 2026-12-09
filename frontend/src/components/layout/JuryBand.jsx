import { JURY_WEIGHTS } from '../../data/mockData'
import './JuryBand.css'

const SOURCES = [
  { label: 'Comunidad', value: JURY_WEIGHTS.community },
  { label: 'Verificados', value: JURY_WEIGHTS.verified },
  { label: 'Invitado', value: JURY_WEIGHTS.guest },
]

// Franja con el reparto del puntaje de un desafío (30/30/40). Usa <dl>: fuente -> porcentaje.
function JuryBand({ children }) {
  return (
    <section className="jury" aria-labelledby="jury-title">
      <div className="container jury-inner">
        <h2 id="jury-title" className="label-caps jury-title">Jurado</h2>
        <dl className="jury-weights">
          {SOURCES.map(source => (
            <div key={source.label}>
              <dt className="label-caps">{source.label}</dt>
              <dd>{source.value}%</dd>
            </div>
          ))}
        </dl>
        <p className="jury-note">{children}</p>
      </div>
    </section>
  )
}

export default JuryBand
