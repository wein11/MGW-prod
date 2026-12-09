import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AuthLayout from './components/layout/AuthLayout'
import Layout from './components/layout/Layout'
import AboutPage from './pages/AboutPage'
import BeatDetailPage from './pages/BeatDetailPage'
import BeatsPage from './pages/BeatsPage'
import ChallengeDetailPage from './pages/ChallengeDetailPage'
import ChallengesPage from './pages/ChallengesPage'
import CollaborationsPage from './pages/CollaborationsPage'
import ContactPage from './pages/ContactPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import PremiumPage from './pages/PremiumPage'
import PrivacyPage from './pages/PrivacyPage'
import RankingPage from './pages/RankingPage'
import RegisterPage from './pages/RegisterPage'

// Rutas: con menú van en <Layout>; Login y Registro en <AuthLayout>; "*" es la 404.
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Grupo 1: páginas con Header y Footer (Layout). */}
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/beats" element={<BeatsPage />} />
          {/* :id es dinámico: /beats/1, /beats/2, etc. */}
          <Route path="/beats/:id" element={<BeatDetailPage />} />
          <Route path="/colaboraciones" element={<CollaborationsPage />} />
          <Route path="/desafios" element={<ChallengesPage />} />
          <Route path="/desafios/:id" element={<ChallengeDetailPage />} />
          <Route path="/ranking" element={<RankingPage />} />
          <Route path="/premium" element={<PremiumPage />} />
          <Route path="/nosotros" element={<AboutPage />} />
          <Route path="/contacto" element={<ContactPage />} />
          <Route path="/privacidad" element={<PrivacyPage />} />
          {/* Cualquier otra dirección: página 404. */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        {/* Grupo 2: Login y Registro, sin menú (AuthLayout). */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/recuperar" element={<ForgotPasswordPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
