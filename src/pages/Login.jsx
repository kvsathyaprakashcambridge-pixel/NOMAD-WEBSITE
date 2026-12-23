import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FaEye, FaEyeSlash } from 'react-icons/fa'
import { adminStore } from '../lib/adminStore.ts'
import '../styles/login.css'

export default function Login() {
  const navigate = useNavigate()
  const storageMode = adminStore.getStorageMode()
  const isSupabase = storageMode === 'supabase'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [authError, setAuthError] = useState('')

  // Redirect directly to /admin if already authenticated
  useEffect(() => {
    let cancelled = false
    adminStore.getAdminSession().then((session) => {
      if (!cancelled && session) {
        navigate('/admin', { replace: true })
      }
    })
    return () => {
      cancelled = true
    }
  }, [navigate])

  const validate = () => {
    const next = {}
    if (!email.trim()) {
      next.email = 'Email address is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.'
    }
    if (!password) {
      next.password = 'Password is required.'
    }
    return next
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return

    setAuthError('')
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    try {
      await adminStore.signInAdmin(email, password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setAuthError(err?.message || 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  const handleFillDemoAdmin = () => {
    setEmail('admin@nomadcarry.com')
    setPassword('nomad2026')
    setErrors({})
    setAuthError('')
  }

  return (
    <main className="login-page">
      <div className="login-topbar">
        <Link to="/" className="login-store-link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          <span>Back to Store</span>
        </Link>

        <span className="login-mode-badge">
          <span className={`login-mode-dot${isSupabase ? ' is-live' : ''}`} aria-hidden="true" />
          {isSupabase ? 'Supabase Live' : 'Demo Mode'}
        </span>
      </div>

      <motion.section
        className="login-card"
        aria-labelledby="admin-login-heading"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="login-eyebrow">NOMAD / ADMIN GATE</p>
        <h1 id="admin-login-heading" className="login-title">Admin Sign In</h1>
        <p className="login-subtitle">
          Access orders, inventory, promo codes, and customer support messages.
        </p>

        <form className="login-form" noValidate onSubmit={handleSubmit}>
          <div className="login-field">
            <label className="login-label" htmlFor="login-email">Email *</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              className="login-input"
              placeholder="admin@nomadcarry.com"
              value={email}
              disabled={loading}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errors.email) setErrors(prev => ({ ...prev, email: '' }))
                if (authError) setAuthError('')
              }}
              aria-invalid={!!errors.email}
            />
            {errors.email && (
              <span className="login-error" aria-live="polite">{errors.email}</span>
            )}
          </div>

          <div className="login-field">
            <label className="login-label" htmlFor="login-password">Password *</label>
            <div className="login-input-wrap">
              <input
                id="login-password"
                name="password"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                className="login-input login-input--password"
                placeholder="••••••••"
                value={password}
                disabled={loading}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errors.password) setErrors(prev => ({ ...prev, password: '' }))
                  if (authError) setAuthError('')
                }}
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                className="login-pass-toggle"
                onClick={() => setShowPass(s => !s)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
              </button>
            </div>
            {errors.password && (
              <span className="login-error" aria-live="polite">{errors.password}</span>
            )}
          </div>

          {authError && (
            <div className="login-alert" role="alert">
              {authError}
            </div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {!isSupabase && (
          <div className="login-demo-footer">
            <span className="login-demo-hint">
              Demo: <code>admin@nomadcarry.com</code> / <code>nomad2026</code>
            </span>
            <button
              type="button"
              className="login-quickfill-btn"
              onClick={handleFillDemoAdmin}
            >
              Fill Demo Admin
            </button>
          </div>
        )}
      </motion.section>
    </main>
  )
}
