import { plural } from '../../utils/format'

// Podio del desafío cerrado. <ol> en orden 1-2-3; el CSS lo muestra 2-1-3.
function Podium({ challenge }) {
  return (
    <section className="section" aria-labelledby="podium-title">
      <div className="container">
        <div className="section-head">
          <h2 id="podium-title">Podio</h2>
          <p>{challenge.title} &middot; cerrado</p>
        </div>

        <ol className="podium">
          {challenge.podium.map(place => (
            <li key={place.place} className={`podium-place podium-place-${place.place}`}>
              <p className="podium-name">{place.name}</p>
              <p className="podium-points">{plural(place.points, 'punto')}</p>
              <p className="podium-number" aria-hidden="true">{place.place}</p>
              <span className="visually-hidden">Puesto {place.place}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default Podium
