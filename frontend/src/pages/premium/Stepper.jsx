// Indicador de los 3 pasos (<ol>); el actual lleva aria-current="step".
const STEPS = ['Plan', 'Pago', 'Listo']

function Stepper({ current }) {
  return (
    <div className="container">
      <ol className="stepper" aria-label="Pasos para pasar a Premium">
        {STEPS.map((label, index) => {
          const number = index + 1
          const state = number < current ? 'done' : number === current ? 'current' : 'todo'
          return (
            <li
              key={label}
              className={`stepper-item stepper-${state}`}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span aria-hidden="true">{state === 'done' ? '✓' : number}</span> {label}
              {state === 'done' && <span className="visually-hidden"> (completado)</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default Stepper
