import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Footer from './Footer'
import Header from './Header'
import LiveBar from './LiveBar'
import './Layout.css'

// Estructura de las páginas con menú. "Saltar al contenido" evita recorrer el menú con Tab.
function Layout() {
  const { pathname } = useLocation()

  // Al cambiar de página, volver arriba (si no, se mantiene el scroll anterior).
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a href="#main" className="skip-link">Saltar al contenido</a>
      <LiveBar />
      <Header />
      <main id="main" tabIndex="-1">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

export default Layout
