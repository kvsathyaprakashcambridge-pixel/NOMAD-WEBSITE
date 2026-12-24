import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Check, Eye, EyeOff } from 'lucide-react'
import { adminStore } from '../lib/adminStore.ts'
import { validateEmail, focusFirstInvalid } from '../lib/validation.ts'
import ParticleSphereAvatar from '../components/ui/ParticleSphereAvatar'
import '../styles/login.css'

export default function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [verified, setVerified] = useState(false)
  const [errors, setErrors] = useState({})
  const [authError, setAuthError] = useState('')

  // Particle-sphere reactive states
  const [isFocused, setIsFocused] = useState(false)
  const [isTypingPulse, setIsTypingPulse] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [errorPulse, setErrorPulse] = useState(false)

  const typingTimerRef = useRef(null)
  const shakeTimerRef = useRef(null)
  const errorTimerRef = useRef(null)
  const redirectTimerRef = useRef(null)

  // Redirect directly to /admin if already authenticated on initial load
  useEffect(() => {
    let cancelled = false
    adminStore.getAdminSession().then((session) => {
      if (!cancelled && session) {
        navigate('/admin', { replace: true })
      }
    })
    return () => {
      cancelled = true
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current)
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current)
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current)
    }
  }, [navigate])

  const triggerTypingPulse = () => {
    setIsTypingPulse(true)
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => {
      setIsTypingPulse(false)
    }, 650)
  }

  const triggerErrorFeedback = () => {
    setShaking(false)
    requestAnimationFrame(() => setShaking(true))
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current)
    shakeTimerRef.current = setTimeout(() => setShaking(false), 420)

    setErrorPulse(true)
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current)
    errorTimerRef.current = setTimeout(() => {
      setErrorPulse(false)
    }, 900)
  }

  const validate = (emailVal = email, passVal = password) => {
    const next = {}
    const emailErr = validateEmail(emailVal)
    if (emailErr) next.email = emailErr
    if (!passVal.trim()) {
      next.password = 'Password is required.'
    }
    return next
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading || verified) return

    const trimmedEmail = email.trim().toLowerCase()
    setEmail(trimmedEmail)
    setAuthError('')
    const nextErrors = validate(trimmedEmail, password)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      triggerErrorFeedback()
      focusFirstInvalid('.login-form')
      return
    }

    setLoading(true)
    try {
      await adminStore.signInAdmin(trimmedEmail, password)
      setErrorPulse(false)
      setErrors({})
      setAuthError('')
      setVerified(true)
      redirectTimerRef.current = setTimeout(() => {
        navigate('/admin', { replace: true })
      }, 820)
    } catch (err) {
      setAuthError(err?.message || 'Unable to sign in.')
      triggerErrorFeedback()
    } finally {
      setLoading(false)
    }
  }

  const orbStatus = verified
    ? 'success'
    : errorPulse
      ? 'error'
      : isFocused || isTypingPulse
        ? 'typing'
        : 'idle'

  return (
    <main className="login-page">
      <div className="login-topbar">
        <Link to="/" className="login-store-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Store</span>
        </Link>
      </div>

      <motion.section
        className="login-card"
        aria-labelledby="admin-login-heading"
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Top Center Animated Particle-Sphere Avatar */}
        <div className="login-orb-wrap">
          <ParticleSphereAvatar status={orbStatus} />
        </div>

        <AnimatePresence mode="wait">
          {verified ? (
            <motion.div
              key="access-granted"
              className="login-granted"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <span className="login-granted-pill">
                <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                Verified
              </span>
              <h1 id="admin-login-heading" className="login-granted-title">Access Granted</h1>
              <p className="login-granted-sub">Access Granted — Opening Console...</p>
            </motion.div>
          ) : (
            <motion.div
              key="login-form-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <header className="login-head">
                <p className="login-eyebrow">NOMAD / ADMIN GATE</p>
                <h1 id="admin-login-heading" className="login-title">Admin Sign In</h1>
              </header>

              <motion.form
                className="login-form"
                noValidate
                onSubmit={handleSubmit}
                animate={shaking ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : { x: 0 }}
                transition={{ duration: 0.38, ease: 'easeInOut' }}
              >
                <div className="login-field">
                  <label className="login-label" htmlFor="login-email">Email *</label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className="login-input"
                    value={email}
                    disabled={loading}
                    onFocus={() => setIsFocused(true)}
                    onBlur={(e) => {
                      setIsFocused(false)
                      const cleaned = e.target.value.trim().toLowerCase()
                      if (cleaned !== email) setEmail(cleaned)
                      if (errors.email || cleaned) {
                        const msg = validateEmail(cleaned)
                        setErrors((prev) => ({ ...prev, email: msg }))
                      }
                    }}
                    onChange={(e) => {
                      const val = e.target.value
                      setEmail(val)
                      triggerTypingPulse()
                      if (errors.email && !validateEmail(val)) {
                        setErrors((prev) => ({ ...prev, email: '' }))
                      }
                      if (authError) setAuthError('')
                      if (errorPulse) setErrorPulse(false)
                    }}
                    aria-invalid={Boolean(errors.email)}
                    data-invalid={errors.email ? 'true' : 'false'}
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
                      value={password}
                      disabled={loading}
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                      onChange={(e) => {
                        const val = e.target.value
                        setPassword(val)
                        triggerTypingPulse()
                        if (errors.password && val.trim()) setErrors((prev) => ({ ...prev, password: '' }))
                        if (authError) setAuthError('')
                        if (errorPulse) setErrorPulse(false)
                      }}
                      aria-invalid={Boolean(errors.password)}
                      data-invalid={errors.password ? 'true' : 'false'}
                    />
                    <button
                      type="button"
                      className="login-pass-toggle"
                      onClick={() => setShowPass((s) => !s)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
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
                  {loading ? 'Verifying...' : 'Sign In'}
                </button>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </main>
  )
}
