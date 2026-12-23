import { motion, AnimatePresence } from 'framer-motion'
import ProductPrice from '../ProductPrice'
import { PaymentProviderIcon } from './PaymentIcons'

function parseNumericPrice(price) {
  if (typeof price === 'number') return price
  return parseInt(String(price).replace(/[^0-9]/g, ''), 10) || 0
}

function formatINR(amount) {
  return `₹${amount.toLocaleString('en-IN')}`
}

export default function PaymentSummary({
  items,
  totalItems,
  subtotal,
  discount,
  grandTotal,
  paymentTab,
  upiApp,
  cardNumber,
  bank,
  promoInput,
  onChangePromoInput,
  appliedPromo,
  promoError,
  onApplyPromo,
  onRemovePromo,
  processing,
}) {
  const promoApplied = Boolean(appliedPromo)
  const getLiveMethodName = () => {
    if (paymentTab === 'upi') return `UPI · ${upiApp}`
    if (paymentTab === 'card') {
      const digits = cardNumber.replace(/\D/g, '')
      return digits.length >= 4 ? `Card ·••• ${digits.slice(-4)}` : 'Credit / Debit Card'
    }
    if (paymentTab === 'netbanking') return `Netbanking · ${bank}`
    return 'Cash on Delivery'
  }

  return (
    <motion.aside
      className="checkout-card checkout-summary"
      aria-label="Payment details"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
    >
      <h2 className="checkout-card-title checkout-summary-title">Payment Details</h2>

      {/* Live Selected Payment Method Row */}
      <div className="checkout-summary-method">
        <span className="checkout-summary-muted">Payment Method</span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={`${paymentTab}-${upiApp}-${bank}`}
            className="checkout-summary-method-val"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
          >
            <PaymentProviderIcon method={paymentTab} compact />
            <span>{getLiveMethodName()}</span>
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Compact Bag Breakdown */}
      <div className="checkout-items">
        {items.map((item) => {
          const unit = parseNumericPrice(item.price)
          return (
            <div key={`${item.id}-${item.variant}`} className="checkout-item">
              <div className="checkout-item-thumb">
                <img src={item.img} alt={item.name} />
              </div>
              <div className="checkout-item-meta">
                <h3 className="checkout-item-name">{item.name}</h3>
                <p className="checkout-item-sub">{item.variant} · Qty {item.quantity}</p>
              </div>
              <div className="checkout-item-price">
                <ProductPrice priceString={unit * item.quantity} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Promo Code Row */}
      <div className="checkout-promo">
        <label className="checkout-label" htmlFor="checkout-promo" style={{ display: 'block', marginBottom: '7px' }}>
          Promo Code
        </label>
        <div className="checkout-promo-row">
          <input
            id="checkout-promo"
            name="promoCode"
            type="text"
            autoComplete="off"
            className="checkout-input"
            placeholder="Try NOMAD10"
            value={promoInput}
            disabled={promoApplied}
            onChange={(e) => onChangePromoInput(e.target.value)}
          />
          <button
            type="button"
            className={`checkout-promo-btn${promoApplied ? ' is-applied' : ''}`}
            onClick={onApplyPromo}
            disabled={promoApplied}
          >
            {promoApplied ? 'APPLIED' : 'Apply'}
          </button>
        </div>
        {promoError && (
          <span className="checkout-error" role="alert" style={{ display: 'block', marginTop: '6px' }}>
            {promoError}
          </span>
        )}
        {appliedPromo && (
          <div className="checkout-promo-success" role="status">
            <span>✓ {appliedPromo.code} applied ({appliedPromo.discountPercent}% off)</span>
            <button
              type="button"
              className="checkout-promo-remove"
              onClick={onRemovePromo}
            >
              Remove
            </button>
          </div>
        )}
      </div>

      {/* Breakdown Rows */}
      <div className="checkout-totals">
        <div className="checkout-total-row">
          <span>Subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})</span>
          <span className="checkout-total-amount">{formatINR(subtotal)}</span>
        </div>

        <AnimatePresence initial={false}>
          {appliedPromo && (
            <motion.div
              className="checkout-total-row checkout-total-row--discount"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <span>Discount ({appliedPromo.code})</span>
              <span className="checkout-semantic-green">−{formatINR(discount)}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="checkout-total-row">
          <span>Shipping</span>
          <span className="checkout-semantic-green">Free</span>
        </div>

        <div className="checkout-dashed-divider" aria-hidden="true" />

        <div className="checkout-total-row checkout-total-row--grand">
          <span>Total (incl. GST)</span>
          <motion.span
            key={grandTotal}
            initial={{ opacity: 0.5, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            {formatINR(grandTotal)}
          </motion.span>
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
        Demo Checkout — No real money is charged
      </p>
    </motion.aside>
  )
}
