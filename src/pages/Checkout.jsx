import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import ProductPrice from '../components/ProductPrice'
import '../styles/checkout.css'

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
]

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm']
const NETBANKING_BANKS = ['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank', 'Kotak Mahindra']

const PROCESSING_STEPS = [
  'Connecting to payment gateway...',
  'Verifying transaction...',
  'Confirming order...',
]

const ORDER_STORAGE_KEY = 'nomad-confirmed-order'

function parseNumericPrice(price) {
  if (typeof price === 'number') return price
  return parseInt(String(price).replace(/[^0-9]/g, ''), 10) || 0
}

function formatINR(amount) {
  return `₹${amount.toLocaleString('en-IN')}`
}

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(.{4})/g, '$1 ').trim()
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

function generateOrderId() {
  const digits = Math.floor(1000 + Math.random() * 9000)
  return `NMD-2026-${digits}`
}

function generateTransactionRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return `TXN-${code}`
}

function loadConfirmedOrder() {
  try {
    const raw = sessionStorage.getItem(ORDER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && parsed.orderId && Array.isArray(parsed.items)) {
      return parsed
    }
  } catch (e) {
    console.warn('Failed to read saved checkout receipt')
  }
  return null
}

export default function Checkout() {
  const navigate = useNavigate()
  const { state, dispatch, totalPrice } = useCart()
  const { items } = state

  const [confirmedOrder, setConfirmedOrder] = useState(() => {
    // Only restore receipt if cart is currently empty (prevents showing old receipt for a new cart)
    return items.length === 0 ? loadConfirmedOrder() : null
  })

  const [shipping, setShipping] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
  })

  const [paymentTab, setPaymentTab] = useState('upi') // 'upi' | 'card' | 'netbanking' | 'cod'
  const [upiApp, setUpiApp] = useState('Google Pay')
  const [upiId, setUpiId] = useState('')
  const [card, setCard] = useState({
    number: '',
    expiry: '',
    cvv: '',
    name: '',
  })
  const [bank, setBank] = useState('HDFC Bank')

  const [promoInput, setPromoInput] = useState('')
  const [promoApplied, setPromoApplied] = useState(false)
  const [promoError, setPromoError] = useState('')

  const [errors, setErrors] = useState({})
  const [processing, setProcessing] = useState(false)
  const [processingStep, setProcessingStep] = useState(0)
  const timersRef = useRef([])

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  }, [])

  const discount = promoApplied ? Math.round(totalPrice * 0.1) : 0
  const grandTotal = Math.max(0, totalPrice - discount)

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const handleShippingChange = (e) => {
    const { name, value } = e.target
    setShipping(prev => ({ ...prev, [name]: value }))
    clearFieldError(name)
  }

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase()
    if (!code) {
      setPromoError('Enter a promo code to apply.')
      return
    }
    if (code === 'NOMAD10') {
      setPromoApplied(true)
      setPromoError('')
    } else {
      setPromoApplied(false)
      setPromoError('Invalid promo code. Try NOMAD10 for 10% off.')
    }
  }

  const handleRemovePromo = () => {
    setPromoApplied(false)
    setPromoInput('')
    setPromoError('')
  }

  const validateAll = () => {
    const nextErrors = {}

    if (!shipping.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!shipping.email.trim()) nextErrors.email = 'Email address is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }

    const normalizedPhone = shipping.phone.replace(/[\s-]/g, '').replace(/^\+91/, '')
    if (!shipping.phone.trim()) nextErrors.phone = 'Phone number is required.'
    else if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.'
    }

    if (!shipping.address.trim()) nextErrors.address = 'Street address is required.'
    if (!shipping.city.trim()) nextErrors.city = 'City is required.'
    if (!shipping.state) nextErrors.state = 'Please select a state.'

    const normalizedPin = shipping.pinCode.trim()
    if (!normalizedPin) nextErrors.pinCode = 'PIN code is required.'
    else if (!/^[1-9]\d{5}$/.test(normalizedPin)) {
      nextErrors.pinCode = 'Enter a valid 6-digit Indian PIN code.'
    }

    if (paymentTab === 'upi') {
      if (!upiId.trim()) nextErrors.upiId = 'UPI ID is required.'
      else if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
        nextErrors.upiId = 'Enter a valid UPI ID (e.g., nomad@okaxis).'
      }
    } else if (paymentTab === 'card') {
      const cardDigits = card.number.replace(/\D/g, '')
      if (cardDigits.length !== 16) {
        nextErrors.cardNumber = 'Enter a valid 16-digit card number.'
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry.trim())) {
        nextErrors.cardExpiry = 'Enter a valid MM/YY expiry.'
      }
      if (!/^\d{3}$/.test(card.cvv.trim())) {
        nextErrors.cardCvv = 'Enter a valid 3-digit CVV.'
      }
      if (!card.name.trim()) {
        nextErrors.cardName = 'Name on card is required.'
      }
    } else if (paymentTab === 'netbanking') {
      if (!bank) nextErrors.bank = 'Select your bank.'
    }

    return nextErrors
  }

  const getPaymentSummaryLabel = () => {
    if (paymentTab === 'upi') return `UPI (${upiApp} · ${upiId.trim()})`
    if (paymentTab === 'card') {
      const digits = card.number.replace(/\D/g, '')
      return `Card (•••• ${digits.slice(-4)})`
    }
    if (paymentTab === 'netbanking') return `Netbanking (${bank})`
    return 'Cash on Delivery (Pay at delivery)'
  }

  const handleSubmitOrder = (e) => {
    e.preventDefault()
    if (processing || items.length === 0) return

    const nextErrors = validateAll()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setProcessing(true)
    setProcessingStep(0)

    const orderSnapshot = {
      orderId: generateOrderId(),
      transactionRef: generateTransactionRef(),
      placedAt: new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      paymentMethod: getPaymentSummaryLabel(),
      shipping: { ...shipping },
      items: items.map(item => ({
        id: item.id,
        name: item.name,
        variant: item.variant,
        quantity: item.quantity,
        unitPrice: parseNumericPrice(item.price),
        lineTotal: parseNumericPrice(item.price) * item.quantity,
        img: item.img,
      })),
      subtotal: totalPrice,
      discount,
      promoCode: promoApplied ? 'NOMAD10' : null,
      grandTotal,
    }

    timersRef.current.forEach(clearTimeout)
    timersRef.current = [
      setTimeout(() => setProcessingStep(1), 600),
      setTimeout(() => setProcessingStep(2), 1200),
      setTimeout(() => {
        try {
          sessionStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orderSnapshot))
        } catch (err) {
          console.warn('Unable to store confirmed order in sessionStorage')
        }
        setConfirmedOrder(orderSnapshot)
        dispatch({ type: 'CLEAR_CART' })
        setProcessing(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }, 1800),
    ]
  }

  const handleContinueShopping = () => {
    try {
      sessionStorage.removeItem(ORDER_STORAGE_KEY)
    } catch (e) {
      // ignore
    }
    setConfirmedOrder(null)
    navigate('/product')
  }

  return (
    <main className="checkout-page">
      <div className="checkout-container">
        <header className="checkout-header">
          <div>
            <p className="checkout-eyebrow">NOMAD / CHECKOUT</p>
            <h1 className="checkout-title">
              {confirmedOrder ? 'Order Confirmed.' : 'Complete Your Loadout.'}
            </h1>
          </div>
          <div className="checkout-demo-pill" role="note">
            <span className="checkout-demo-dot" aria-hidden="true" />
            DEMO CHECKOUT — NO REAL MONEY IS CHARGED
          </div>
        </header>

        {/* ─── ORDER CONFIRMED RECEIPT ─── */}
        {confirmedOrder ? (
          <section className="checkout-receipt" aria-label="Order confirmation receipt">
            <div className="checkout-receipt-top">
              <div>
                <div className="checkout-receipt-badge">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  Payment Verified · Order Confirmed
                </div>
                <h2 className="checkout-receipt-title">Thank you, {confirmedOrder.shipping.fullName}.</h2>
                <p style={{ color: 'rgba(244,241,233,0.68)', margin: 0 }}>
                  A simulated confirmation receipt has been generated below for {confirmedOrder.shipping.email}.
                </p>
              </div>
              <div className="checkout-receipt-ids">
                <span>Order ID: <strong>{confirmedOrder.orderId}</strong></span>
                <span>Transaction Ref: <strong>{confirmedOrder.transactionRef}</strong></span>
                <span>Date: <strong>{confirmedOrder.placedAt}</strong></span>
              </div>
            </div>

            <div className="checkout-receipt-meta">
              <div className="checkout-receipt-block">
                <h3>Shipping Address</h3>
                <p>
                  {confirmedOrder.shipping.fullName}<br />
                  {confirmedOrder.shipping.address}<br />
                  {confirmedOrder.shipping.city}, {confirmedOrder.shipping.state} — {confirmedOrder.shipping.pinCode}<br />
                  Phone: {confirmedOrder.shipping.phone}
                </p>
              </div>
              <div className="checkout-receipt-block">
                <h3>Payment Method</h3>
                <p>
                  {confirmedOrder.paymentMethod}<br />
                  Status: Simulated Paid ({formatINR(confirmedOrder.grandTotal)})
                </p>
              </div>
            </div>

            <div className="checkout-items">
              {confirmedOrder.items.map(item => (
                <div key={`${item.id}-${item.variant}`} className="checkout-item">
                  <div className="checkout-item-thumb">
                    <img src={item.img} alt={item.name} />
                  </div>
                  <div className="checkout-item-meta">
                    <h3 className="checkout-item-name">{item.name}</h3>
                    <p className="checkout-item-sub">{item.variant} · Qty {item.quantity}</p>
                  </div>
                  <div className="checkout-item-price">{formatINR(item.lineTotal)}</div>
                </div>
              ))}
            </div>

            <div className="checkout-totals">
              <div className="checkout-total-row">
                <span>Subtotal</span>
                <span>{formatINR(confirmedOrder.subtotal)}</span>
              </div>
              {confirmedOrder.discount > 0 && (
                <div className="checkout-total-row checkout-total-row--discount">
                  <span>Discount ({confirmedOrder.promoCode})</span>
                  <span>−{formatINR(confirmedOrder.discount)}</span>
                </div>
              )}
              <div className="checkout-total-row checkout-total-row--free">
                <span>Shipping</span>
                <strong>FREE</strong>
              </div>
              <div className="checkout-total-row checkout-total-row--grand">
                <span>Total Paid</span>
                <span>{formatINR(confirmedOrder.grandTotal)}</span>
              </div>
            </div>

            <div className="checkout-receipt-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.print()}
              >
                Print / Save Receipt
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleContinueShopping}
              >
                Continue Shopping
              </button>
            </div>
          </section>
        ) : items.length === 0 ? (
          /* ─── EMPTY CART GUARD ─── */
          <section className="checkout-empty" aria-label="Empty Manifest">
            <h2>Your Manifest is empty.</h2>
            <p>Add a NOMAD backpack to The Manifest before proceeding to checkout.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/product')}
            >
              Explore Lineup
            </button>
          </section>
        ) : (
          /* ─── 2-COLUMN CHECKOUT FLOW ─── */
          <form className="checkout-grid" noValidate onSubmit={handleSubmitOrder}>
            <div>
              {/* STEP 1: SHIPPING & CONTACT */}
              <section className="checkout-panel checkout-step" aria-labelledby="step-shipping">
                <div className="checkout-step-head">
                  <span className="checkout-step-num">01</span>
                  <h2 id="step-shipping" className="checkout-step-title">Shipping &amp; Contact</h2>
                </div>

                <div className="checkout-form-grid">
                  <div className="checkout-field checkout-field--full">
                    <label className="checkout-label" htmlFor="checkout-fullName">Full Name *</label>
                    <input
                      id="checkout-fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      className="checkout-input"
                      placeholder="Aarav Sharma"
                      value={shipping.fullName}
                      onChange={handleShippingChange}
                      aria-invalid={!!errors.fullName}
                    />
                    <span className="checkout-error" aria-live="polite">{errors.fullName || ''}</span>
                  </div>

                  <div className="checkout-field">
                    <label className="checkout-label" htmlFor="checkout-email">Email Address *</label>
                    <input
                      id="checkout-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      className="checkout-input"
                      placeholder="aarav@example.com"
                      value={shipping.email}
                      onChange={handleShippingChange}
                      aria-invalid={!!errors.email}
                    />
                    <span className="checkout-error" aria-live="polite">{errors.email || ''}</span>
                  </div>

                  <div className="checkout-field">
                    <label className="checkout-label" htmlFor="checkout-phone">Phone Number *</label>
                    <input
                      id="checkout-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      className="checkout-input"
                      placeholder="98765 43210"
                      value={shipping.phone}
                      onChange={handleShippingChange}
                      aria-invalid={!!errors.phone}
                    />
                    <span className="checkout-error" aria-live="polite">{errors.phone || ''}</span>
                  </div>

                  <div className="checkout-field checkout-field--full">
                    <label className="checkout-label" htmlFor="checkout-address">Street Address *</label>
                    <input
                      id="checkout-address"
                      name="address"
                      type="text"
                      autoComplete="street-address"
                      className="checkout-input"
                      placeholder="12th Main Road, Indiranagar"
                      value={shipping.address}
                      onChange={handleShippingChange}
                      aria-invalid={!!errors.address}
                    />
                    <span className="checkout-error" aria-live="polite">{errors.address || ''}</span>
                  </div>

                  <div className="checkout-field">
                    <label className="checkout-label" htmlFor="checkout-city">City *</label>
                    <input
                      id="checkout-city"
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      className="checkout-input"
                      placeholder="Bengaluru"
                      value={shipping.city}
                      onChange={handleShippingChange}
                      aria-invalid={!!errors.city}
                    />
                    <span className="checkout-error" aria-live="polite">{errors.city || ''}</span>
                  </div>

                  <div className="checkout-field">
                    <label className="checkout-label" htmlFor="checkout-state">State *</label>
                    <select
                      id="checkout-state"
                      name="state"
                      className="checkout-select"
                      value={shipping.state}
                      onChange={handleShippingChange}
                      aria-invalid={!!errors.state}
                    >
                      <option value="">Select state</option>
                      {INDIAN_STATES.map(st => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <span className="checkout-error" aria-live="polite">{errors.state || ''}</span>
                  </div>

                  <div className="checkout-field">
                    <label className="checkout-label" htmlFor="checkout-pinCode">PIN Code *</label>
                    <input
                      id="checkout-pinCode"
                      name="pinCode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      autoComplete="postal-code"
                      className="checkout-input"
                      placeholder="560038"
                      value={shipping.pinCode}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 6)
                        setShipping(prev => ({ ...prev, pinCode: digits }))
                        clearFieldError('pinCode')
                      }}
                      aria-invalid={!!errors.pinCode}
                    />
                    <span className="checkout-error" aria-live="polite">{errors.pinCode || ''}</span>
                  </div>
                </div>
              </section>

              {/* STEP 2: PAYMENT METHOD */}
              <section className="checkout-panel checkout-step" aria-labelledby="step-payment">
                <div className="checkout-step-head">
                  <span className="checkout-step-num">02</span>
                  <h2 id="step-payment" className="checkout-step-title">Payment Method</h2>
                </div>

                <div className="checkout-pay-tabs" role="tablist" aria-label="Payment method">
                  {[
                    { id: 'upi', label: 'UPI' },
                    { id: 'card', label: 'Card' },
                    { id: 'netbanking', label: 'Netbanking' },
                    { id: 'cod', label: 'COD' },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={paymentTab === tab.id}
                      className={`checkout-pay-tab${paymentTab === tab.id ? ' is-active' : ''}`}
                      onClick={() => setPaymentTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {paymentTab === 'upi' && (
                  <div className="checkout-pay-body" role="tabpanel">
                    <div className="checkout-chip-row" aria-label="Quick-select UPI app">
                      {UPI_APPS.map(app => (
                        <button
                          key={app}
                          type="button"
                          className={`checkout-chip${upiApp === app ? ' is-active' : ''}`}
                          aria-pressed={upiApp === app}
                          onClick={() => setUpiApp(app)}
                        >
                          {app}
                        </button>
                      ))}
                    </div>

                    <div className="checkout-field">
                      <label className="checkout-label" htmlFor="checkout-upiId">UPI ID *</label>
                      <input
                        id="checkout-upiId"
                        type="text"
                        className="checkout-input"
                        placeholder="nomad@okaxis"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value)
                          clearFieldError('upiId')
                        }}
                        aria-invalid={!!errors.upiId}
                      />
                      <span className="checkout-error" aria-live="polite">{errors.upiId || ''}</span>
                      <p className="checkout-helper">Demo: try nomad@okaxis</p>
                    </div>
                  </div>
                )}

                {paymentTab === 'card' && (
                  <div className="checkout-pay-body" role="tabpanel">
                    <div className="checkout-form-grid">
                      <div className="checkout-field checkout-field--full">
                        <label className="checkout-label" htmlFor="checkout-cardNumber">Card Number *</label>
                        <input
                          id="checkout-cardNumber"
                          type="text"
                          inputMode="numeric"
                          maxLength={19}
                          className="checkout-input"
                          placeholder="XXXX XXXX XXXX XXXX"
                          value={card.number}
                          onChange={(e) => {
                            setCard(prev => ({ ...prev, number: formatCardNumber(e.target.value) }))
                            clearFieldError('cardNumber')
                          }}
                          aria-invalid={!!errors.cardNumber}
                        />
                        <span className="checkout-error" aria-live="polite">{errors.cardNumber || ''}</span>
                      </div>

                      <div className="checkout-field">
                        <label className="checkout-label" htmlFor="checkout-cardExpiry">Expiry (MM/YY) *</label>
                        <input
                          id="checkout-cardExpiry"
                          type="text"
                          inputMode="numeric"
                          maxLength={5}
                          className="checkout-input"
                          placeholder="12/28"
                          value={card.expiry}
                          onChange={(e) => {
                            setCard(prev => ({ ...prev, expiry: formatExpiry(e.target.value) }))
                            clearFieldError('cardExpiry')
                          }}
                          aria-invalid={!!errors.cardExpiry}
                        />
                        <span className="checkout-error" aria-live="polite">{errors.cardExpiry || ''}</span>
                      </div>

                      <div className="checkout-field">
                        <label className="checkout-label" htmlFor="checkout-cardCvv">CVV *</label>
                        <input
                          id="checkout-cardCvv"
                          type="password"
                          inputMode="numeric"
                          maxLength={3}
                          className="checkout-input"
                          placeholder="123"
                          value={card.cvv}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 3)
                            setCard(prev => ({ ...prev, cvv: digits }))
                            clearFieldError('cardCvv')
                          }}
                          aria-invalid={!!errors.cardCvv}
                        />
                        <span className="checkout-error" aria-live="polite">{errors.cardCvv || ''}</span>
                      </div>

                      <div className="checkout-field checkout-field--full">
                        <label className="checkout-label" htmlFor="checkout-cardName">Name on Card *</label>
                        <input
                          id="checkout-cardName"
                          type="text"
                          className="checkout-input"
                          placeholder="AARAV SHARMA"
                          value={card.name}
                          onChange={(e) => {
                            setCard(prev => ({ ...prev, name: e.target.value }))
                            clearFieldError('cardName')
                          }}
                          aria-invalid={!!errors.cardName}
                        />
                        <span className="checkout-error" aria-live="polite">{errors.cardName || ''}</span>
                      </div>
                    </div>
                    <p className="checkout-helper">Demo only — enter any 16 digits</p>
                  </div>
                )}

                {paymentTab === 'netbanking' && (
                  <div className="checkout-pay-body" role="tabpanel">
                    <div className="checkout-field">
                      <label className="checkout-label" htmlFor="checkout-bank">Select Bank *</label>
                      <select
                        id="checkout-bank"
                        className="checkout-select"
                        value={bank}
                        onChange={(e) => {
                          setBank(e.target.value)
                          clearFieldError('bank')
                        }}
                        aria-invalid={!!errors.bank}
                      >
                        {NETBANKING_BANKS.map(b => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                      <span className="checkout-error" aria-live="polite">{errors.bank || ''}</span>
                    </div>
                    <p className="checkout-helper">Simulated bank redirect — no credentials required.</p>
                  </div>
                )}

                {paymentTab === 'cod' && (
                  <div className="checkout-pay-body" role="tabpanel">
                    <div className="checkout-cod-box">
                      <strong>Cash on Delivery (COD)</strong>
                      <p>Pay at delivery — settle via cash or UPI when your NOMAD loadout arrives.</p>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN: ORDER SUMMARY */}
            <aside className="checkout-panel checkout-summary" aria-label="Order summary">
              <div className="checkout-step-head">
                <span className="checkout-step-num">03</span>
                <h2 className="checkout-step-title">Order Summary</h2>
              </div>

              <div className="checkout-items">
                {items.map(item => {
                  const unit = parseNumericPrice(item.price)
                  return (
                    <div key={`${item.id}-${item.variant}`} className="checkout-item">
                      <div className="checkout-item-thumb">
                        <img src={item.img} alt={item.name} />
                      </div>
                      <div className="checkout-item-meta">
                        <h3 className="checkout-item-name">{item.name}</h3>
                        <p className="checkout-item-sub">{item.variant} × {item.quantity}</p>
                      </div>
                      <div className="checkout-item-price">
                        <ProductPrice priceString={unit * item.quantity} />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="checkout-promo">
                <label className="checkout-label" htmlFor="checkout-promo" style={{ display: 'block', marginBottom: '7px' }}>
                  Promo Code
                </label>
                <div className="checkout-promo-row">
                  <input
                    id="checkout-promo"
                    type="text"
                    className="checkout-input"
                    placeholder="Try NOMAD10"
                    value={promoInput}
                    disabled={promoApplied}
                    onChange={(e) => {
                      setPromoInput(e.target.value)
                      if (promoError) setPromoError('')
                    }}
                  />
                  <button
                    type="button"
                    className="checkout-promo-btn"
                    onClick={handleApplyPromo}
                    disabled={promoApplied}
                  >
                    {promoApplied ? 'Applied' : 'Apply'}
                  </button>
                </div>
                {promoError && (
                  <span className="checkout-error" role="alert" style={{ display: 'block', marginTop: '6px' }}>
                    {promoError}
                  </span>
                )}
                {promoApplied && (
                  <div className="checkout-promo-success" role="status">
                    <span>✓ NOMAD10 applied (10% off)</span>
                    <button
                      type="button"
                      className="checkout-promo-remove"
                      onClick={handleRemovePromo}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="checkout-totals">
                <div className="checkout-total-row">
                  <span>Subtotal</span>
                  <span>{formatINR(totalPrice)}</span>
                </div>
                {promoApplied && (
                  <div className="checkout-total-row checkout-total-row--discount">
                    <span>Discount (NOMAD10)</span>
                    <span>−{formatINR(discount)}</span>
                  </div>
                )}
                <div className="checkout-total-row checkout-total-row--free">
                  <span>Shipping</span>
                  <strong>FREE</strong>
                </div>
                <div className="checkout-total-row checkout-total-row--grand">
                  <span>Grand Total</span>
                  <span>{formatINR(grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="checkout-pay-cta"
                disabled={processing}
              >
                {processing
                  ? 'Processing...'
                  : paymentTab === 'cod'
                    ? `Place Order — ${formatINR(grandTotal)}`
                    : `Pay ${formatINR(grandTotal)}`}
              </button>

              <p className="checkout-summary-note">
                Simulated transaction for academic demonstration — no real payment is processed.
              </p>
            </aside>
          </form>
        )}
      </div>

      {/* ─── PROCESSING OVERLAY ─── */}
      {processing && (
        <div className="checkout-processing-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="processing-title">
          <div className="checkout-processing-card">
            <div className="checkout-spinner" aria-hidden="true" />
            <h2 id="processing-title" className="checkout-processing-title">Processing Simulated Payment</h2>
            <p className="checkout-processing-status">{PROCESSING_STEPS[processingStep]}</p>
          </div>
        </div>
      )}
    </main>
  )
}
