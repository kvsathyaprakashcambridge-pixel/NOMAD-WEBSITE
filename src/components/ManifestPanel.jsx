import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '../context/CartContext'
import ProductPrice from './ProductPrice'

const EASE = [0.22, 1, 0.36, 1]

export default function ManifestPanel() {
  const { state, dispatch, totalPrice } = useCart()
  const { items, panelOpen } = state
  const navigate = useNavigate()

  // Format timestamp using real local time when added
  const formatTime = (ts) => {
    const date = ts ? new Date(ts) : new Date()
    const validDate = Number.isNaN(date.getTime()) ? new Date() : date
    return validDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const proceedToCheckout = () => {
    if (items.length === 0) return
    dispatch({ type: 'TOGGLE_PANEL', payload: false })
    navigate('/checkout')
  }

  // Close on Escape
  useEffect(() => {
    if (!panelOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') dispatch({ type: 'TOGGLE_PANEL', payload: false })
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [panelOpen, dispatch])

  // Prevent background scrolling when panel is open
  useEffect(() => {
    if (panelOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [panelOpen])

  return (
    <AnimatePresence>
      {panelOpen && (
        <>
          <motion.div
            className="manifest-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            onClick={() => dispatch({ type: 'TOGGLE_PANEL', payload: false })}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.4)',
              backdropFilter: 'blur(4px)',
              zIndex: 90
            }}
          />
          <motion.div
            className="manifest-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.5, ease: EASE }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              width: 'min(100vw, 480px)',
              height: '100dvh',
              maxHeight: '100dvh',
              backgroundColor: '#111312',
              color: '#f4f1e9',
              zIndex: 100,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 40px rgba(0,0,0,0.3)',
            }}
          >
            {/* Header */}
            <header className="manifest-header" style={{ padding: '40px 32px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p className="eyebrow" style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>Your loadout</p>
                <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '28px', margin: 0 }}>The Manifest</h2>
              </div>
              <button 
                type="button"
                className="manifest-close-btn"
                onClick={() => dispatch({ type: 'TOGGLE_PANEL', payload: false })}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '8px', margin: '-8px', minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                aria-label="Close Manifest"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </header>

            {/* Body */}
            <div className="manifest-body" style={{ flexGrow: 1, overflowY: 'auto', padding: '0 32px' }}>
              {items.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', gap: '20px', color: 'rgba(255,255,255,0.4)', fontFamily: 'Manrope, sans-serif' }}>
                  <span>Nothing logged yet</span>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'TOGGLE_PANEL', payload: false })
                      navigate('/product')
                    }}
                    style={{
                      padding: '12px 24px',
                      background: '#fff',
                      color: '#111312',
                      border: 'none',
                      fontFamily: "'Manrope', 'Inter', sans-serif",
                      fontSize: '13px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      cursor: 'pointer',
                    }}
                  >
                    Explore Lineup
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.div 
                        key={`${item.id}-${item.variant}`}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0, overflow: 'hidden', padding: 0, border: 'none', transition: { duration: 0.2 } }}
                        style={{ 
                          padding: '24px 0', 
                          borderBottom: '1px solid rgba(255,255,255,0.12)' 
                        }}
                      >
                        <time style={{ 
                          display: 'block', 
                          color: '#E26D3F', 
                          fontSize: '12px', 
                          fontWeight: 700, 
                          letterSpacing: '0.08em', 
                          marginBottom: '12px', 
                          fontFamily: "'Manrope', 'Inter', sans-serif",
                          fontVariantNumeric: 'tabular-nums',
                        }}>
                          {formatTime(item.addedAt)}
                        </time>
                        
                        <div style={{ display: 'flex', gap: '16px' }}>
                          <div style={{ flexShrink: 0, width: '70px', height: '70px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <img
                              src={item.img}
                              alt={item.name}
                              width="70"
                              height="70"
                              loading="lazy"
                              decoding="async"
                              style={{ width: '80%', height: 'auto', objectFit: 'contain' }}
                            />
                          </div>
                          
                          <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <div>
                                <h3 style={{ fontFamily: "'Manrope', 'Inter', sans-serif", fontWeight: 700, fontSize: '17px', margin: '0 0 4px', lineHeight: 1.2 }}>{item.name}</h3>
                                <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)', margin: 0 }}>{item.variant}</p>
                              </div>
                              <div style={{ fontWeight: 600, fontSize: '15px' }}>
                                <ProductPrice priceString={item.price} />
                              </div>
                            </div>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '16px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px' }}>
                                <button 
                                  type="button"
                                  className="manifest-qty-btn"
                                  onClick={() => dispatch({ type: 'DECREMENT', payload: item })}
                                  style={{ background: 'none', border: 'none', color: '#fff', padding: '4px 12px', cursor: 'pointer' }}
                                  aria-label="Decrease quantity"
                                >−</button>
                                <span style={{ fontSize: '13px', width: '24px', textAlign: 'center', fontWeight: 600, fontFamily: "'Manrope', 'Inter', sans-serif", fontVariantNumeric: 'tabular-nums' }}>{item.quantity}</span>
                                <button 
                                  type="button"
                                  className="manifest-qty-btn"
                                  onClick={() => dispatch({ type: 'INCREMENT', payload: item })}
                                  style={{ background: 'none', border: 'none', color: '#fff', padding: '4px 12px', cursor: 'pointer' }}
                                  aria-label="Increase quantity"
                                >+</button>
                              </div>
                              
                              <button 
                                type="button"
                                onClick={() => dispatch({ type: 'REMOVE_ITEM', payload: item })}
                                style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', textDecoration: 'underline', fontSize: '12px', cursor: 'pointer', padding: 0 }}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Footer */}
            <footer 
              className="manifest-footer"
              style={{ 
                flexShrink: 0, 
                padding: '24px 32px calc(24px + max(12px, env(safe-area-inset-bottom)))', 
                borderTop: '2px solid rgba(255,255,255,0.2)',
                background: '#111312',
                paddingBottom: 'calc(max(24px, 90px + env(safe-area-inset-bottom)))'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', fontSize: '18px', fontWeight: 700, fontFamily: "'Manrope', 'Inter', sans-serif", fontVariantNumeric: 'tabular-nums' }}>
                <span>Total</span>
                <span><ProductPrice priceString={totalPrice} /></span>
              </div>
              
              <button 
                type="button"
                disabled={items.length === 0}
                onClick={proceedToCheckout}
                style={{
                  width: '100%',
                  padding: '16px',
                  background: items.length === 0 ? 'rgba(255,255,255,0.18)' : '#fff',
                  color: items.length === 0 ? 'rgba(255,255,255,0.45)' : '#111312',
                  border: 'none',
                  borderRadius: '0',
                  fontFamily: "'Manrope', 'Inter', sans-serif",
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: '14px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  cursor: items.length === 0 ? 'not-allowed' : 'pointer',
                  marginBottom: '16px',
                  transition: 'background-color 0.2s, color 0.2s',
                }}
                onMouseOver={(e) => {
                  if (items.length > 0) e.currentTarget.style.backgroundColor = 'var(--paper, #f4f1e9)'
                }}
                onMouseOut={(e) => {
                  if (items.length > 0) e.currentTarget.style.backgroundColor = '#fff'
                }}
              >
                PROCEED TO CHECKOUT
              </button>
              
              <p style={{ 
                fontSize: '11px', 
                color: 'rgba(255,255,255,0.4)', 
                lineHeight: 1.5, 
                textAlign: 'center', 
                margin: 0 
              }}>
                NOMAD X1 is a fictional product concept made for an academic demonstration — no real order will be placed.
              </p>
            </footer>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
