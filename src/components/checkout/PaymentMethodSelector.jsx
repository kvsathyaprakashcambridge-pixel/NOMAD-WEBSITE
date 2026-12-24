import { useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { collapseSpaces, sanitizeDigits } from '../../lib/validation.ts'
import { PaymentProviderIcon } from './PaymentIcons'

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm']
const NETBANKING_BANKS = ['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank', 'Kotak Mahindra']

const PAYMENT_OPTIONS = [
  {
    id: 'upi',
    title: 'UPI (GPay / PhonePe / Paytm)',
    subtitle: 'Instant payment via any UPI app',
  },
  {
    id: 'card',
    title: 'Credit / Debit Card',
    subtitle: 'Pay with Visa, Mastercard, or RuPay',
  },
  {
    id: 'netbanking',
    title: 'Netbanking',
    subtitle: 'All major Indian banks supported',
  },
  {
    id: 'cod',
    title: 'Cash on Delivery',
    subtitle: 'Pay when your NOMAD gear arrives',
  },
]

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(.{4})/g, '$1 ').trim()
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

export default function PaymentMethodSelector({
  paymentTab,
  onSelectTab,
  upiApp,
  onSelectUpiApp,
  upiId,
  onChangeUpiId,
  card,
  onChangeCard,
  bank,
  onChangeBank,
  errors,
  clearFieldError,
}) {
  const cardInputRef = useRef(null)

  const handleAddNewMethod = () => {
    onSelectTab('card')
    setTimeout(() => {
      cardInputRef.current?.focus()
    }, 180)
  }

  return (
    <motion.section
      className="checkout-card checkout-step"
      aria-labelledby="step-payment"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="checkout-card-header">
        <div>
          <span className="checkout-step-kicker">Step 02</span>
          <h2 id="step-payment" className="checkout-card-title">Choose how to pay</h2>
        </div>
        <button
          type="button"
          className="checkout-add-method-btn"
          onClick={handleAddNewMethod}
        >
          + Add new method
        </button>
      </div>

      <div className="checkout-method-stack" role="radiogroup" aria-label="Payment method">
        {PAYMENT_OPTIONS.map((option) => {
          const isSelected = paymentTab === option.id
          return (
            <div
              key={option.id}
              className={`checkout-method-option${isSelected ? ' is-selected' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-expanded={isSelected}
                className="checkout-method-trigger"
                onClick={() => onSelectTab(option.id)}
              >
                <div className="checkout-method-logo">
                  <PaymentProviderIcon method={option.id} />
                </div>

                <div className="checkout-method-copy">
                  <span className="checkout-method-title">{option.title}</span>
                  <span className="checkout-method-subtitle">{option.subtitle}</span>
                </div>

                <span className={`checkout-radio${isSelected ? ' is-selected' : ''}`} aria-hidden="true">
                  <AnimatePresence>
                    {isSelected && (
                      <motion.span
                        className="checkout-radio-dot"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                      />
                    )}
                  </AnimatePresence>
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isSelected && (
                  <motion.div
                    key={`${option.id}-panel`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div className="checkout-method-panel">
                      {option.id === 'upi' && (
                        <div className="checkout-pay-body">
                          <div className="checkout-chip-row" aria-label="Quick-select UPI app">
                            {UPI_APPS.map((app) => (
                              <button
                                key={app}
                                type="button"
                                className={`checkout-chip${upiApp === app ? ' is-active' : ''}`}
                                aria-pressed={upiApp === app}
                                onClick={() => onSelectUpiApp(app)}
                              >
                                {app}
                              </button>
                            ))}
                          </div>

                          <div className="checkout-field">
                            <label className="checkout-label" htmlFor="checkout-upiId">UPI ID *</label>
                            <input
                              id="checkout-upiId"
                              name="upiId"
                              type="text"
                              autoComplete="off"
                              className="checkout-input"
                              placeholder="nomad@okaxis"
                              value={upiId}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\s/g, '')
                                onChangeUpiId(val)
                                clearFieldError('upiId', val)
                              }}
                              onBlur={(e) => {
                                const trimmed = e.target.value.trim()
                                if (trimmed !== upiId) onChangeUpiId(trimmed)
                              }}
                              aria-invalid={!!errors.upiId}
                            />
                            {errors.upiId && (
                              <span className="checkout-error" aria-live="polite">{errors.upiId}</span>
                            )}
                            <p className="checkout-helper">Demo: try nomad@okaxis</p>
                          </div>
                        </div>
                      )}

                      {option.id === 'card' && (
                        <div className="checkout-pay-body">
                          <div className="checkout-form-grid">
                            <div className="checkout-field checkout-field--full">
                              <label className="checkout-label" htmlFor="checkout-cardNumber">Card Number *</label>
                              <input
                                ref={cardInputRef}
                                id="checkout-cardNumber"
                                name="cardNumber"
                                type="text"
                                autoComplete="cc-number"
                                inputMode="numeric"
                                maxLength={19}
                                className="checkout-input"
                                placeholder="XXXX XXXX XXXX XXXX"
                                value={card.number}
                                onChange={(e) => {
                                  const formatted = formatCardNumber(e.target.value)
                                  onChangeCard({ ...card, number: formatted })
                                  clearFieldError('cardNumber', formatted)
                                }}
                                aria-invalid={!!errors.cardNumber}
                              />
                              {errors.cardNumber && (
                                <span className="checkout-error" aria-live="polite">{errors.cardNumber}</span>
                              )}
                            </div>

                            <div className="checkout-field">
                              <label className="checkout-label" htmlFor="checkout-cardExpiry">Expiry (MM/YY) *</label>
                              <input
                                id="checkout-cardExpiry"
                                name="cardExpiry"
                                type="text"
                                autoComplete="cc-exp"
                                inputMode="numeric"
                                maxLength={5}
                                className="checkout-input"
                                placeholder="12/28"
                                value={card.expiry}
                                onChange={(e) => {
                                  const formatted = formatExpiry(e.target.value)
                                  onChangeCard({ ...card, expiry: formatted })
                                  clearFieldError('cardExpiry', formatted)
                                }}
                                aria-invalid={!!errors.cardExpiry}
                              />
                              {errors.cardExpiry && (
                                <span className="checkout-error" aria-live="polite">{errors.cardExpiry}</span>
                              )}
                            </div>

                            <div className="checkout-field">
                              <label className="checkout-label" htmlFor="checkout-cardCvv">CVV *</label>
                              <input
                                id="checkout-cardCvv"
                                name="cardCvv"
                                type="password"
                                autoComplete="cc-csc"
                                inputMode="numeric"
                                maxLength={3}
                                className="checkout-input"
                                placeholder="123"
                                value={card.cvv}
                                onChange={(e) => {
                                  const digits = sanitizeDigits(e.target.value, 3)
                                  onChangeCard({ ...card, cvv: digits })
                                  clearFieldError('cardCvv', digits)
                                }}
                                aria-invalid={!!errors.cardCvv}
                              />
                              {errors.cardCvv && (
                                <span className="checkout-error" aria-live="polite">{errors.cardCvv}</span>
                              )}
                            </div>

                            <div className="checkout-field checkout-field--full">
                              <label className="checkout-label" htmlFor="checkout-cardName">Name on Card *</label>
                              <input
                                id="checkout-cardName"
                                name="cardName"
                                type="text"
                                autoComplete="cc-name"
                                className="checkout-input"
                                placeholder="AARAV SHARMA"
                                value={card.name}
                                onChange={(e) => {
                                  onChangeCard({ ...card, name: e.target.value })
                                  clearFieldError('cardName', e.target.value)
                                }}
                                onBlur={(e) => {
                                  const clean = collapseSpaces(e.target.value)
                                  if (clean !== card.name) onChangeCard({ ...card, name: clean })
                                }}
                                aria-invalid={!!errors.cardName}
                              />
                              {errors.cardName && (
                                <span className="checkout-error" aria-live="polite">{errors.cardName}</span>
                              )}
                            </div>
                          </div>
                          <p className="checkout-helper">Demo only — enter any 16 digits</p>
                        </div>
                      )}

                      {option.id === 'netbanking' && (
                        <div className="checkout-pay-body">
                          <div className="checkout-field">
                            <label className="checkout-label" htmlFor="checkout-bank">Select Bank *</label>
                            <select
                              id="checkout-bank"
                              name="netbankingBank"
                              className="checkout-select"
                              value={bank}
                              onChange={(e) => {
                                onChangeBank(e.target.value)
                                clearFieldError('bank')
                              }}
                              aria-invalid={!!errors.bank}
                            >
                              {NETBANKING_BANKS.map((b) => (
                                <option key={b} value={b}>{b}</option>
                              ))}
                            </select>
                            {errors.bank && (
                              <span className="checkout-error" aria-live="polite">{errors.bank}</span>
                            )}
                          </div>
                          <p className="checkout-helper">Simulated bank gateway — no credentials required.</p>
                        </div>
                      )}

                      {option.id === 'cod' && (
                        <div className="checkout-cod-box">
                          <strong>Pay at delivery</strong>
                          <p>Settle via cash or UPI when your NOMAD loadout arrives at your doorstep.</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </motion.section>
  )
}
