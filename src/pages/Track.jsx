import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { adminStore, STORE_EVENT, normalizeOrderHistory } from '../lib/adminStore.ts'
import { validateTrackQuery, focusFirstInvalid } from '../lib/validation.ts'
import { resolveCatalogProduct } from '../data/productCatalog'
import OrderTracking from '../components/ui/OrderTracking.tsx'
import ProductPrice from '../components/ProductPrice'
import '../styles/track.css'

const MILESTONE_ORDER = ['Processing', 'Packed', 'Shipped', 'Delivered']

function formatINR(amount) {
  return `₹${Math.round(amount || 0).toLocaleString('en-IN')}`
}

function buildTrackingProps(order) {
  const history = normalizeOrderHistory(order)
  const placedTime = history.Placed || order.placedAt

  if (order.status === 'Cancelled') {
    const cancelTime = history.Cancelled || order.placedAt
    const steps = [
      {
        name: 'Order Placed',
        timestamp: placedTime,
        isCompleted: true,
        isCurrent: false,
      },
      ...MILESTONE_ORDER.map((stage) => {
        const recorded = history[stage]
        return {
          name: stage,
          timestamp: recorded || 'Cancelled',
          isCompleted: Boolean(recorded),
          isCurrent: false,
        }
      }),
    ]

    return {
      steps,
      cancelled: {
        timestamp: cancelTime,
        reason: order.cancelReason || 'Cancelled by store administrator',
      },
    }
  }

  const activeStageIndex = MILESTONE_ORDER.indexOf(order.status)
  const isFullyDelivered = order.status === 'Delivered'

  const steps = [
    {
      name: 'Order Placed',
      timestamp: placedTime,
      isCompleted: true,
      isCurrent: false,
    },
    ...MILESTONE_ORDER.map((stage, idx) => {
      if (isFullyDelivered) {
        return {
          name: stage,
          timestamp: history[stage] || placedTime,
          isCompleted: true,
          isCurrent: false,
        }
      }
      if (idx < activeStageIndex) {
        return {
          name: stage,
          timestamp: history[stage] || placedTime,
          isCompleted: true,
          isCurrent: false,
        }
      }
      if (idx === activeStageIndex) {
        return {
          name: stage,
          timestamp: history[stage] || placedTime,
          isCompleted: false,
          isCurrent: true,
        }
      }
      return {
        name: stage,
        timestamp: 'Pending',
        isCompleted: false,
        isCurrent: false,
      }
    }),
  ]

  return { steps, cancelled: undefined }
}

export default function Track() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('order') || searchParams.get('q') || ''

  const [queryInput, setQueryInput] = useState(initialQuery)
  const [matchedOrders, setMatchedOrders] = useState([])
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [recentOrders, setRecentOrders] = useState([])
  const [lookupError, setLookupError] = useState('')
  const [searching, setSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(Boolean(initialQuery.trim()))

  const loadRecentOrders = useCallback(async () => {
    try {
      adminStore.ensureDemoSeeded()
      const list = await adminStore.getUserRecentOrders()
      setRecentOrders(list)
    } catch {
      setRecentOrders([])
    }
  }, [])

  const performLookup = useCallback(async (rawQuery) => {
    const cleanQuery = String(rawQuery || '').trim()
    if (!cleanQuery) {
      setMatchedOrders([])
      setSelectedOrderId('')
      setHasSearched(false)
      setLookupError('Enter an Order ID (e.g. NMD-2026-2928) or your Email address.')
      return
    }

    setSearching(true)
    setLookupError('')
    try {
      adminStore.ensureDemoSeeded()
      const matches = await adminStore.findOrdersByQuery(cleanQuery)
      setHasSearched(true)
      if (matches.length > 0) {
        setMatchedOrders(matches)
        setSelectedOrderId((prev) => {
          const stillPresent = matches.some((m) => m.orderId === prev)
          return stillPresent ? prev : matches[0].orderId
        })
        setLookupError('')
      } else {
        setMatchedOrders([])
        setSelectedOrderId('')
        setLookupError(
          `No orders found matching "${cleanQuery}". Check your Order ID or email address from checkout.`
        )
      }
    } catch {
      setMatchedOrders([])
      setSelectedOrderId('')
      setLookupError('Unable to look up order status right now. Please try again.')
    } finally {
      setSearching(false)
    }
  }, [])

  // Load recent orders on mount and sync query param
  useEffect(() => {
    loadRecentOrders()
  }, [loadRecentOrders])

  useEffect(() => {
    const paramQuery = searchParams.get('order') || searchParams.get('q') || ''
    setQueryInput(paramQuery)
    if (paramQuery.trim()) {
      performLookup(paramQuery)
    } else {
      setMatchedOrders([])
      setSelectedOrderId('')
      setHasSearched(false)
      setLookupError('')
    }
  }, [searchParams, performLookup])

  // Live refresh both Recent Orders and active lookup when /admin updates an order
  useEffect(() => {
    const syncLive = () => {
      loadRecentOrders()
      const activeQuery = (searchParams.get('order') || searchParams.get('q') || '').trim()
      if (activeQuery) {
        adminStore.findOrdersByQuery(activeQuery).then((matches) => {
          if (matches.length > 0) {
            setMatchedOrders(matches)
            setLookupError('')
          }
        }).catch(() => {})
      }
    }

    window.addEventListener(STORE_EVENT, syncLive)
    window.addEventListener('storage', syncLive)
    return () => {
      window.removeEventListener(STORE_EVENT, syncLive)
      window.removeEventListener('storage', syncLive)
    }
  }, [loadRecentOrders, searchParams])

  const trackedOrder = useMemo(() => {
    if (matchedOrders.length === 0) return null
    return matchedOrders.find((o) => o.orderId === selectedOrderId) || matchedOrders[0]
  }, [matchedOrders, selectedOrderId])

  const handleSubmit = (e) => {
    e.preventDefault()
    const cleanQuery = queryInput.trim()
    setQueryInput(cleanQuery)
    const err = validateTrackQuery(cleanQuery)
    if (err) {
      setMatchedOrders([])
      setSelectedOrderId('')
      setHasSearched(false)
      setLookupError(err)
      focusFirstInvalid('.track-lookup-card')
      return
    }
    setSearchParams({ order: cleanQuery })
  }

  const handleSelectOrderCard = (orderId) => {
    setSelectedOrderId(orderId)
    setSearchParams({ order: orderId })
  }

  const timelineProps = useMemo(
    () => (trackedOrder ? buildTrackingProps(trackedOrder) : null),
    [trackedOrder]
  )

  return (
    <main className="track-page">
      <div className="track-container">
        <header className="track-hero">
          <p className="track-eyebrow">NOMAD / ORDER TRACKING</p>
          <h1 className="track-title">Track Your Loadout.</h1>
          <p className="track-sub">
            Search with your Order ID or checkout Email address to inspect live dispatch and delivery milestones.
          </p>
        </header>

        {/* ─── Lookup Card ─── */}
        <section className="track-card track-lookup-card" aria-label="Look up order">
          <form noValidate onSubmit={handleSubmit}>
            <label className="track-lookup-label" htmlFor="track-order-id">
              Order ID or Email Address
            </label>
            <div className="track-lookup-row">
              <input
                id="track-order-id"
                name="orderQuery"
                type="text"
                autoComplete="off"
                className="track-lookup-input"
                placeholder="e.g. NMD-2026-2928 or aarav@example.com"
                value={queryInput}
                onChange={(e) => {
                  const val = e.target.value
                  setQueryInput(val)
                  if (lookupError && !validateTrackQuery(val)) setLookupError('')
                }}
                onBlur={(e) => {
                  const trimmed = e.target.value.trim()
                  if (trimmed !== queryInput) setQueryInput(trimmed)
                }}
                aria-invalid={Boolean(lookupError)}
              />
              <button
                type="submit"
                className="track-lookup-btn"
                disabled={searching}
              >
                {searching ? 'Checking...' : 'Track Order'}
              </button>
            </div>
            {lookupError && (
              <p className="track-lookup-error" role="alert">
                {lookupError}
              </p>
            )}
          </form>
        </section>

        {/* ─── Your Recent Orders Shortcut List ─── */}
        {recentOrders.length > 0 && (
          <section className="track-recent-section" aria-label="Your recent orders">
            <div className="track-recent-head">
              <h2 className="track-recent-title">Your Recent Orders</h2>
              <span className="track-recent-count">{recentOrders.length} saved on this device</span>
            </div>

            <div className="track-recent-grid">
              {recentOrders.map((order) => {
                const isSelected = trackedOrder?.orderId === order.orderId
                return (
                  <button
                    key={order.orderId}
                    type="button"
                    className={`track-recent-card${isSelected ? ' is-selected' : ''}`}
                    onClick={() => handleSelectOrderCard(order.orderId)}
                    aria-pressed={isSelected}
                  >
                    <div className="track-recent-top">
                      <span className="track-recent-id">{order.orderId}</span>
                      <span className={`track-status-pill track-status-pill--${order.status}`}>
                        {order.status}
                      </span>
                    </div>
                    <div className="track-recent-bottom">
                      <span className="track-recent-date">{order.placedAt}</span>
                      <span className="track-recent-total">{formatINR(order.grandTotal)}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* ─── Multiple Email Matches Picker ─── */}
        {matchedOrders.length > 1 && (
          <section className="track-card track-matches-card" aria-label="Matching orders for email">
            <span className="track-order-kicker">
              Found {matchedOrders.length} matching orders
            </span>
            <div className="track-matches-pills">
              {matchedOrders.map((order) => {
                const isCurrent = trackedOrder?.orderId === order.orderId
                return (
                  <button
                    key={order.orderId}
                    type="button"
                    className={`track-match-pill${isCurrent ? ' is-active' : ''}`}
                    onClick={() => handleSelectOrderCard(order.orderId)}
                  >
                    <span>{order.orderId}</span>
                    <span className="track-match-pill-meta">
                      {formatINR(order.grandTotal)} · {order.status}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* ─── Live Order View ─── */}
        {trackedOrder && timelineProps && (
          <div className="track-results-stack">
            <section className="track-card" aria-label="Order summary">
              <div className="track-order-header">
                <div>
                  <span className="track-order-kicker">Order Reference</span>
                  <h2 className="track-order-id">{trackedOrder.orderId}</h2>
                </div>
                <span className={`track-status-pill track-status-pill--${trackedOrder.status}`}>
                  {trackedOrder.status}
                </span>
              </div>

              <div className="track-meta-grid">
                <div className="track-meta-item">
                  <span className="track-meta-label">Destination</span>
                  <span className="track-meta-value">
                    {trackedOrder.shipping?.city}, {trackedOrder.shipping?.state}
                  </span>
                </div>
                <div className="track-meta-item">
                  <span className="track-meta-label">Placed On</span>
                  <span className="track-meta-value">{trackedOrder.placedAt}</span>
                </div>
                <div className="track-meta-item">
                  <span className="track-meta-label">Payment Method</span>
                  <span className="track-meta-value">{trackedOrder.paymentMethod}</span>
                </div>
                <div className="track-meta-item">
                  <span className="track-meta-label">Order Total</span>
                  <span className="track-meta-value">{formatINR(trackedOrder.grandTotal)}</span>
                </div>
              </div>
            </section>

            <OrderTracking
              steps={timelineProps.steps}
              cancelled={timelineProps.cancelled}
            />

            <section className="track-card" aria-label="Items in order">
              <h2 className="track-items-title">Items in This Order</h2>
              <div className="track-items-list">
                {(trackedOrder.items || []).map((item, idx) => {
                  const resolved = resolveCatalogProduct(item)
                  const itemImg = resolved?.img || item.img
                  const itemName = resolved?.name || item.name
                  return (
                    <div key={`${item.id}-${item.variant}-${idx}`} className="track-item-row">
                      <div className="track-item-thumb">
                        {itemImg && (
                          <img
                            src={itemImg}
                            alt={itemName}
                            width="56"
                            height="56"
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                      </div>
                      <div className="track-item-meta">
                        <h3 className="track-item-name">{itemName}</h3>
                        <p className="track-item-sub">
                          {item.variant} · Qty {item.quantity}
                        </p>
                      </div>
                      <div className="track-item-price">
                        <ProductPrice priceString={item.lineTotal} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
        )}

        {!trackedOrder && hasSearched && !lookupError && !searching && (
          <section className="track-card" style={{ textAlign: 'center', padding: '32px 20px' }}>
            <p style={{ margin: '0 0 14px', color: '#656a63' }}>
              Need help locating your order confirmation?
            </p>
            <Link to="/contact?topic=Order%20%26%20shipping%20support" className="track-lookup-btn" style={{ display: 'inline-flex', alignItems: 'center' }}>
              Contact Support
            </Link>
          </section>
        )}
      </div>
    </main>
  )
}
