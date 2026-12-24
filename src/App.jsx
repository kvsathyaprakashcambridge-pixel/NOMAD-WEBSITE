import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import ScrollToTop from './components/ScrollToTop'
import Header from './components/Header'
import Footer from './components/Footer'
import MobileMenu from './components/MobileMenu'
import BackTop from './components/BackTop'
import ManifestPanel from './components/ManifestPanel'
import Home from './pages/Home'
import Product from './pages/Product'
import Features from './pages/Features'
import Story from './pages/Story'
import Contact from './pages/Contact'
import X1 from './pages/X1'
import { LoaderProvider } from './context/LoaderContext'
import { CartProvider } from './context/CartContext'
import { adminStore } from './lib/adminStore.ts'
import { scheduleImageWarmup } from './lib/imageWarmup.ts'
import './styles/globals.css'
import './styles/home.css'

const Checkout = lazy(() => import('./pages/Checkout'))
const Track = lazy(() => import('./pages/Track'))
const Login = lazy(() => import('./pages/Login'))
const Admin = lazy(() => import('./pages/Admin'))

function ProtectedAdminRoute({ children }) {
  if (!adminStore.isAdminAuthenticatedSync()) {
    return <Navigate to="/login" replace />
  }
  return children
}

// Inner component
function AppInner() {
  const location = useLocation()
  const isStandaloneShell =
    location.pathname === '/login' || location.pathname.startsWith('/admin')

  return (
    <>
      <ScrollToTop />

      {/* Site chrome — hidden on standalone /login and /admin routes */}
      {!isStandaloneShell && <Header />}

      <Suspense fallback={<div style={{ minHeight: '100svh', background: 'var(--paper, #f4f1e9)' }} />}>
        <Routes>
          <Route path="/"              element={<Home />} />
          <Route path="/product"       element={<Product />} />
          <Route path="/features"      element={<Features />} />
          <Route path="/story"         element={<Story />} />
          <Route path="/contact"       element={<Contact />} />
          <Route path="/x1"            element={<X1 />} />
          <Route path="/x1/x1"         element={<Navigate to="/x1" replace />} />
          <Route path="/x1/:variantId" element={<X1 />} />
          <Route path="/checkout"      element={<Checkout />} />
          <Route path="/track"         element={<Track />} />
          <Route path="/login"         element={<Login />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <Admin />
              </ProtectedAdminRoute>
            }
          />
        </Routes>
      </Suspense>

      {!isStandaloneShell && <Footer />}
      {!isStandaloneShell && <MobileMenu />}
      {!isStandaloneShell && <ManifestPanel />}
      {!isStandaloneShell && <BackTop />}
    </>
  )
}

function App() {
  useEffect(() => {
    scheduleImageWarmup()
  }, [])

  return (
    <BrowserRouter>
      <LoaderProvider>
        <CartProvider>
          <AppInner />
        </CartProvider>
      </LoaderProvider>
    </BrowserRouter>
  )
}

export default App
