// ============================================================================
// PARA ESTUDIAR: PremiumPage.jsx (ruta "/premium", compra en 3 pasos)
// ----------------------------------------------------------------------------
// QUÉ ES: el flujo para pasar del plan Free al Premium: 1 Plan → 2 Pago → 3 Listo.
//   Todo en la misma ruta; el paso actual es un useState `step` (1, 2 o 3).
// CONTROL DE ACCESO (returns tempranos):
//   - Sin sesión → mensaje "Entrá para pasar a Premium" con botón Entrar.
//     Es un mensaje y no una redirección a Login para que "Salir" estando
//     acá lleve al inicio (si redirigiera, al salir te mandaría a Login).
//   - Discográfica → "Premium es solo para artistas" (igual que en el backend).
// COMPONENTES HIJOS: Stepper (indicador de pasos), PlanStep, PaymentStep,
//   DoneStep. Esta página decide cuál mostrar según `step`.
// COMUNICACIÓN HIJO → PADRE: PaymentStep recibe onPaid por props. Cuando el
//   formulario es válido, lo llama con la tarjeta enmascarada; handlePaid sube
//   el plan en el back (upgradeToPremium del Context → POST
//   /api/subscriptions/upgrade), guarda "•••• 1111" y pasa al paso 3. Si el
//   back falla devuelve false y PaymentStep muestra el error.
// HEADERS: un objeto con el título de cada paso; el <h1> cambia con el paso.
// PREGUNTA PROBABLE: "¿Dónde queda guardado el número de tarjeta?"
//   → En ningún lado: vive en el estado de PaymentStep y se descarta al pasar
//     al paso 3. Afuera solo sale "•••• 1111".
// ============================================================================
import { useState } from 'react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { useApp } from '../context/AppContext'
import { formatPrice } from '../utils/format'
import { plans } from '../data/mockData'
import DoneStep from './premium/DoneStep'
import PaymentStep from './premium/PaymentStep'
import PlanStep from './premium/PlanStep'
import Stepper from './premium/Stepper'
import './premium/Premium.css'

const PREMIUM = plans.find(plan => plan.id === 'PREMIUM')

// Textos del encabezado de cada paso (el h1 cambia con el paso).
const HEADERS = {
  1: {
    title: 'Elegí tu plan',
    description: 'Compará los dos planes y seguí con el que mejor se ajuste a lo que producís.',
    stats: [
      { value: '50', label: 'Producciones en Free' },
      { value: 'Sin límite', label: 'Producciones en Premium' },
    ],
  },
  2: {
    title: 'Datos de pago',
    description: 'Es un pago simulado: no se hace ningún cobro real.',
  },
  3: {
    title: 'Bienvenido a Premium',
    stats: [
      { value: formatPrice(PREMIUM.price), label: 'Por mes' },
      { value: 'Sin límite', label: 'Producciones' },
    ],
  },
}

// Premium en 3 pasos dentro de una sola ruta (/premium): 1 plan, 2 pago,
// 3 confirmación. El paso es estado local; el formulario de pago vive en su
// propio componente para que sus datos se descarten al salir del paso 2.
function PremiumPage() {
  const { user, upgradeToPremium } = useApp()
  const [step, setStep] = useState(1)
  const [maskedCard, setMaskedCard] = useState('')

  // Sin sesión no se puede pagar: se avisa y se ofrece entrar. Es un mensaje
  // y no una redirección para que "Salir" desde esta página lleve al inicio.
  if (!user) {
    return (
      <>
        <PageHeader title="Premium" description="El plan Premium amplía las producciones que puede publicar un artista." />
        <section className="section">
          <div className="container">
            <EmptyState title="Entrá para pasar a Premium.">
              <p>Necesitás una cuenta de artista para elegir un plan.</p>
              <Button to="/login">Entrar</Button>
            </EmptyState>
          </div>
        </section>
      </>
    )
  }

  // Igual que en el backend, los planes son solo para artistas: una
  // discográfica no publica producciones, así que no tiene nada que ampliar.
  if (user.role !== 'ARTIST') {
    return (
      <>
        <PageHeader title="Premium" description="El plan Premium amplía las producciones que puede publicar un artista." />
        <section className="section">
          <div className="container">
            <EmptyState title="Premium es solo para artistas.">
              <p>Tu cuenta es de discográfica. Podés seguir los desafíos y el ranking para encontrar productores.</p>
              <Button to="/desafios">Ver desafíos</Button>
            </EmptyState>
          </div>
        </section>
      </>
    )
  }

  // Devuelve true/false para que PaymentStep sepa si mostrar un error.
  async function handlePaid(card) {
    const upgraded = await upgradeToPremium()
    if (!upgraded) return false
    setMaskedCard(card)
    setStep(3)
    return true
  }

  const header = HEADERS[step]
  return (
    <>
      <Stepper current={step} />
      <PageHeader title={header.title} description={header.description} stats={header.stats} />
      {step === 1 && <PlanStep currentPlan={user.plan} onContinue={() => setStep(2)} />}
      {step === 2 && <PaymentStep onBack={() => setStep(1)} onPaid={handlePaid} />}
      {step === 3 && <DoneStep maskedCard={maskedCard} />}
    </>
  )
}

export default PremiumPage
