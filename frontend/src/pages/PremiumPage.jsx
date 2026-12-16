// Página Premium (ruta "/premium"): compra en 3 pasos.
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

// 3 pasos en una sola ruta. El pago va en su propio componente para que sus datos
// se descarten al salir del paso 2.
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
