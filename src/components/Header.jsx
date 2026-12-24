import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCart } from '../context/CartContext'
import { adminStore, AUTH_EVENT } from '../lib/adminStore.ts'
import TransitionLink from './ui/TransitionLink'

const SEARCH_CATALOG = [
  { names: ['x1 armor', 'armor'], path: '/x1/armor' },
  { names: ['x1 facet', 'facet'], path: '/x1/facet' },
  { names: ['x1 layer', 'layer'], path: '/x1/layer' },
  { names: ['x1 module', 'module'], path: '/x1/module' },
  { names: ['x1 roll', 'roll'], path: '/x1/roll' },
  { names: ['nomad x1', 'x1', 'original'], path: '/x1' },
  { names: ['nomad arc', 'arc', 'city'], path: '/product?q=arc' },
  { names: ['nomad vector', 'vector', 'tech'], path: '/product?q=vector' },
  { names: ['nomad ridge', 'ridge', 'trail'], path: '/product?q=ridge' },
  { names: ['our story', 'story', 'founder', 'origin'], path: '/story' },
  { names: ['features', 'feature', 'specs'], path: '/features' },
  { names: ['track', 'track order', 'order status', 'tracking'], path: '/track' },
  { names: ['contact', 'faq', 'enquiry', 'support'], path: '/contact' },
  { names: ['product', 'products', 'bags', 'bag', 'backpack', 'backpacks', 'lineup'], path: '/product' },
]

function isNavActive(pathname, to) {
  if (to === '/x1') return pathname === '/x1' || pathname.startsWith('/x1/')
  return pathname === to
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchError, setSearchError] = useState('')
  const [isAdminAuthed, setIsAdminAuthed] = useState(() => adminStore.isAdminAuthenticatedSync())
  const searchRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()
  
  const { state, dispatch, totalItems } = useCart()

  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 20)
          ticking = false
        })
        ticking = true
      }
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Lock background page scroll while full-screen mobile menu or Manifest drawer is open
  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    const shouldLock = menuOpen || state.panelOpen
    document.body.style.overflow = shouldLock ? 'hidden' : ''
    return () => {
      document.body.classList.remove('menu-open')
      document.body.style.overflow = ''
    }
  }, [menuOpen, state.panelOpen])

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
    setSearchError('')
  }, [location])

  // Mutual exclusion: opening Manifest closes Search popover and Mobile Menu
  useEffect(() => {
    if (state.panelOpen) {
      setSearchOpen(false)
      setMenuOpen(false)
    }
  }, [state.panelOpen])

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setSearchOpen(false)
        setSearchError('')
        if (state.panelOpen) {
          dispatch({ type: 'TOGGLE_PANEL', payload: false })
        }
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [state.panelOpen, dispatch])

  useEffect(() => {
    let cancelled = false
    adminStore.getAdminSession().then((session) => {
      if (!cancelled) setIsAdminAuthed(Boolean(session))
    })
    const syncAuth = () => setIsAdminAuthed(adminStore.isAdminAuthenticatedSync())
    window.addEventListener(AUTH_EVENT, syncAuth)
    window.addEventListener('storage', syncAuth)
    return () => {
      cancelled = true
      window.removeEventListener(AUTH_EVENT, syncAuth)
      window.removeEventListener('storage', syncAuth)
    }
  }, [])

  const handleToggleManifest = () => {
    const nextOpen = !state.panelOpen
    if (nextOpen) {
      setSearchOpen(false)
      setMenuOpen(false)
    }
    dispatch({ type: 'TOGGLE_PANEL', payload: nextOpen })
  }

  const handleToggleSearch = () => {
    setSearchOpen((prev) => {
      const next = !prev
      if (next) {
        setMenuOpen(false)
        setSearchError('')
        if (state.panelOpen) dispatch({ type: 'TOGGLE_PANEL', payload: false })
      }
      return next
    })
  }

  const handleToggleMenu = () => {
    setMenuOpen((prev) => {
      const next = !prev
      if (next) {
        setSearchOpen(false)
        if (state.panelOpen) dispatch({ type: 'TOGGLE_PANEL', payload: false })
      }
      return next
    })
  }

  const handleSearch = (e) => {
    e.preventDefault()
    const q = searchQuery.trim().toLowerCase()
    if (!q) return

    const match =
      SEARCH_CATALOG.find(item => item.names.some(n => n === q)) ||
      SEARCH_CATALOG.find(item => item.names.some(n => q.includes(n))) ||
      SEARCH_CATALOG.find(item => item.names.some(n => n.includes(q)))

    if (match) {
      setSearchError('')
      setSearchOpen(false)
      setSearchQuery('')
      navigate(match.path)
    } else {
      setSearchError('No products found matching your search.')
    }
  }

  const navLinks = [
    { label: 'HOME', to: '/' },
    { label: 'PRODUCT', to: '/product' },
    { label: 'X1', to: '/x1' },
    { label: 'FEATURES', to: '/features' },
    { label: 'OUR STORY', to: '/story' },
    { label: 'CONTACT', to: '/contact' },
  ]

  return (
    <header className={`site-header${scrolled ? ' scrolled' : ''}`}>
      <nav className="nav container" aria-label="Primary">
        <Link className="logo" to="/" aria-label="NOMAD home">
          <span className="brand">NOMAD</span>
        </Link>

        <div className={`nav-links${menuOpen ? ' open' : ''}`}>
          {navLinks.map(({ label, to }) => (
            <TransitionLink
              key={to}
              to={to}
              className={isNavActive(location.pathname, to) ? 'active' : ''}
            >
              {label}
            </TransitionLink>
          ))}
          <TransitionLink
            to="/track"
            className={`nav-links__track-mobile${isNavActive(location.pathname, '/track') ? ' active' : ''}`}
          >
            Track an Order &rarr;
          </TransitionLink>
        </div>

        <div className="nav-actions">
          <button
            id="manifest-nav-icon"
            type="button"
            className="nav-action"
            aria-label="Toggle Manifest"
            onClick={handleToggleManifest}
            style={{ position: 'relative' }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: '20px', height: '20px' }}>
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 6h18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 10a4 4 0 0 1-8 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {totalItems > 0 && (
              <motion.span 
                key={state.lastAddedTimestamp}
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.3, 1] }}
                transition={{ duration: 0.3 }}
                style={{
                  position: 'absolute',
                  top: '2px',
                  right: '1px',
                  width: '8px',
                  height: '8px',
                  background: '#E26D3F',
                  borderRadius: '50%',
                  pointerEvents: 'none'
                }}
              />
            )}
          </button>

          <button
            className="nav-action nav-search-toggle"
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={handleToggleSearch}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7"/>
              <path d="m20 20-4-4"/>
            </svg>
          </button>

          <Link
            className="nav-action"
            to={isAdminAuthed ? '/admin' : '/login'}
            aria-label={isAdminAuthed ? 'Open NOMAD Admin Dashboard' : 'Admin sign in'}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5"/>
              <path d="M5.5 21a6.5 6.5 0 0 1 13 0"/>
            </svg>
          </Link>

          {searchOpen && (
            <form
              ref={searchRef}
              className="header-search header-search-popover open"
              role="search"
              onSubmit={handleSearch}
            >
              <div style={{ display: 'flex', width: '100%' }}>
                <input
                  id="header-search-input"
                  name="q"
                  type="search"
                  autoComplete="off"
                  aria-label="Search NOMAD"
                  placeholder="Search bags, features, story…"
                  value={searchQuery}
                  style={{
                    minWidth: 0, flex: 1, padding: '9px 11px',
                    border: 0, background: '#f4f2ed', color: '#111312', outline: 0,
                  }}
                  autoFocus
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    if (searchError) setSearchError('')
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '0 14px', border: 0,
                    background: '#111312', color: '#fff', fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  Go
                </button>
              </div>
              {searchError && (
                <div style={{ padding: '8px 4px 0', color: '#E26D3F', fontSize: '0.85rem' }}>
                  {searchError}
                </div>
              )}
            </form>
          )}
        </div>

        <button
          type="button"
          className={`nav-action nav-toggle${menuOpen ? ' is-open' : ''}`}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={handleToggleMenu}
        >
          <span />
        </button>
      </nav>
    </header>
  )
}
