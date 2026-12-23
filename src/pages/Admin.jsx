import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { adminStore, STORE_EVENT } from '../lib/adminStore.ts'
import arcImg from '../assets/replace arc.webp'
import vectorImg from '../assets/replace vector.webp'
import ridgeImg from '../assets/replace ridge.webp'
import obsidianImg from '../assets/nomad-x1-obsidian-uploaded.webp'
import armorImg from '../assets/x1-armor.webp'
import facetImg from '../assets/x1-facet.webp'
import layerImg from '../assets/x1-layer.webp'
import moduleImg from '../assets/x1-module.webp'
import rollImg from '../assets/x1-roll.webp'
import '../styles/admin.css'

const PRODUCT_THUMBS = {
  arc: arcImg,
  vector: vectorImg,
  ridge: ridgeImg,
  x1: obsidianImg,
  armor: armorImg,
  facet: facetImg,
  layer: layerImg,
  module: moduleImg,
  roll: rollImg,
}

const ORDER_STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled']
const ORDER_FILTER_PILLS = ['All', ...ORDER_STATUSES]

const BAG_REVENUE_KEYS = [
  'NOMAD X1',
  'X1 ARMOR',
  'X1 FACET',
  'X1 LAYER',
  'X1 MODULE',
  'X1 ROLL',
  'NOMAD RIDGE',
  'NOMAD VECTOR',
  'NOMAD ARC',
]

function formatINR(amount) {
  return `₹${Math.round(amount || 0).toLocaleString('en-IN')}`
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return iso
  }
}

export default function Admin() {
  const navigate = useNavigate()

  const [checkingAuth, setCheckingAuth] = useState(true)
  const [session, setSession] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')

  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [promos, setPromos] = useState([])
  const [messages, setMessages] = useState([])

  // Orders filter & expanded state
  const [orderSearch, setOrderSearch] = useState('')
  const [orderFilter, setOrderFilter] = useState('All')
  const [expandedOrderId, setExpandedOrderId] = useState(null)

  // Products draft edits
  const [productDrafts, setProductDrafts] = useState({})
  const [savedProductId, setSavedProductId] = useState('')

  // Promo form state
  const [newPromoCode, setNewPromoCode] = useState('')
  const [newPromoDiscount, setNewPromoDiscount] = useState('15')
  const [newPromoActive, setNewPromoActive] = useState(true)
  const [promoFormError, setPromoFormError] = useState('')

  const loadAllData = async () => {
    try {
      adminStore.ensureDemoSeeded()
      const [ord, prod, prm, msg] = await Promise.all([
        adminStore.getOrders(),
        adminStore.getProducts(),
        adminStore.getPromos(),
        adminStore.getMessages(),
      ])
      setOrders(ord)
      setProducts(prod)
      setPromos(prm)
      setMessages(msg)

      const drafts = {}
      prod.forEach((p) => {
        drafts[p.id] = {
          price: String(p.price),
          stock: String(p.stock),
          status: p.status,
        }
      })
      setProductDrafts(drafts)
    } catch (err) {
      console.warn('Error loading admin data', err)
    }
  }

  // Verify admin session & load data
  useEffect(() => {
    let cancelled = false
    adminStore.getAdminSession().then((sess) => {
      if (cancelled) return
      if (!sess) {
        navigate('/login', { replace: true })
        return
      }
      setSession(sess)
      setCheckingAuth(false)
      loadAllData()
    })

    const onStoreChange = () => {
      loadAllData()
    }
    window.addEventListener(STORE_EVENT, onStoreChange)
    window.addEventListener('storage', onStoreChange)

    return () => {
      cancelled = true
      window.removeEventListener(STORE_EVENT, onStoreChange)
      window.removeEventListener('storage', onStoreChange)
    }
  }, [navigate])

  const handleSignOut = async () => {
    await adminStore.signOutAdmin()
    navigate('/login', { replace: true })
  }

  // ─── Overview KPIs & Revenue Breakdown ─────────────────────────────────────
  const kpis = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled')
    const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0)
    const pendingShipments = orders.filter(
      (o) => o.status === 'Processing' || o.status === 'Packed'
    ).length
    const unreadMessages = messages.filter((m) => !m.resolved).length

    return {
      totalRevenue,
      totalOrders: orders.length,
      pendingShipments,
      unreadMessages,
    }
  }, [orders, messages])

  const revenueByBag = useMemo(() => {
    const map = Object.fromEntries(
      BAG_REVENUE_KEYS.map((k) => [k, { revenue: 0, units: 0 }])
    )

    orders.forEach((order) => {
      if (order.status === 'Cancelled') return
      ;(order.items || []).forEach((item) => {
        const key = BAG_REVENUE_KEYS.find((k) => item.name?.toUpperCase().includes(k)) || 'NOMAD X1'
        const line = item.lineTotal || item.unitPrice * item.quantity || 0
        map[key].revenue += line
        map[key].units += item.quantity || 1
      })
    })

    const maxRevenue = Math.max(1, ...Object.values(map).map((m) => m.revenue))
    return BAG_REVENUE_KEYS.map((name) => ({
      name,
      revenue: map[name].revenue,
      units: map[name].units,
      pct: Math.round((map[name].revenue / maxRevenue) * 100),
    }))
  }, [orders])

  // ─── Filtered Orders ────────────────────────────────────────────────────────
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase()
    return orders.filter((order) => {
      const matchesStatus = orderFilter === 'All' || order.status === orderFilter
      if (!matchesStatus) return false
      if (!q) return true
      const idMatch = order.orderId?.toLowerCase().includes(q)
      const nameMatch = order.shipping?.fullName?.toLowerCase().includes(q)
      return Boolean(idMatch || nameMatch)
    })
  }, [orders, orderSearch, orderFilter])

  // ─── Order Actions ──────────────────────────────────────────────────────────
  const handleOrderStatusChange = async (orderId, nextStatus) => {
    const updated = await adminStore.updateOrderStatus(orderId, nextStatus)
    setOrders(updated)
  }

  // ─── Product Actions ────────────────────────────────────────────────────────
  const handleProductDraftChange = (id, field, value) => {
    setProductDrafts((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value,
      },
    }))
  }

  const handleSaveProduct = async (productId) => {
    const draft = productDrafts[productId]
    if (!draft) return
    const price = Math.max(0, parseInt(draft.price, 10) || 0)
    const stock = Math.max(0, parseInt(draft.stock, 10) || 0)
    const status = stock === 0 ? 'out_of_stock' : draft.status

    const updated = await adminStore.updateProduct(productId, { price, stock, status })
    setProducts(updated)
    setProductDrafts((prev) => ({
      ...prev,
      [productId]: {
        price: String(price),
        stock: String(stock),
        status,
      },
    }))
    setSavedProductId(productId)
    setTimeout(() => {
      setSavedProductId((curr) => (curr === productId ? '' : curr))
    }, 2000)
  }

  // ─── Promo Actions ──────────────────────────────────────────────────────────
  const handleCreatePromo = async (e) => {
    e.preventDefault()
    setPromoFormError('')
    const code = newPromoCode.trim().toUpperCase()
    const discountPercent = Number(newPromoDiscount)

    if (!code || !/^[A-Z0-9_-]{3,20}$/.test(code)) {
      setPromoFormError('Enter an alphanumeric promo code (3–20 characters).')
      return
    }
    if (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 90) {
      setPromoFormError('Discount must be between 1% and 90%.')
      return
    }

    try {
      const updated = await adminStore.addPromo({
        code,
        discountPercent,
        active: newPromoActive,
      })
      setPromos(updated)
      setNewPromoCode('')
      setNewPromoDiscount('15')
      setNewPromoActive(true)
    } catch (err) {
      setPromoFormError(err?.message || 'Unable to create promo code.')
    }
  }

  const handleTogglePromo = async (id) => {
    const updated = await adminStore.togglePromo(id)
    setPromos(updated)
  }

  const handleDeletePromo = async (id) => {
    const updated = await adminStore.deletePromo(id)
    setPromos(updated)
  }

  // ─── Message Actions ────────────────────────────────────────────────────────
  const handleToggleMessage = async (id) => {
    const updated = await adminStore.toggleMessageResolved(id)
    setMessages(updated)
  }

  const handleDeleteMessage = async (id) => {
    const updated = await adminStore.deleteMessage(id)
    setMessages(updated)
  }

  if (checkingAuth) {
    return (
      <main className="admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#656a63', fontWeight: 600 }}>Verifying admin session...</p>
      </main>
    )
  }

  const navTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: 'Orders', badge: orders.length },
    { id: 'products', label: 'Products & Inventory', badge: products.length },
    { id: 'promos', label: 'Promo Codes', badge: promos.filter(p => p.active).length },
    {
      id: 'messages',
      label: 'Customer Messages',
      badge: kpis.unreadMessages > 0 ? kpis.unreadMessages : undefined,
      alert: kpis.unreadMessages > 0,
    },
  ]

  const tabMeta = {
    overview: {
      title: 'Store Overview',
      note: 'Live revenue, order pipeline, and bag performance.',
    },
    orders: {
      title: 'Orders',
      note: 'Inspect shipping details and update fulfillment statuses.',
    },
    products: {
      title: 'Products & Inventory',
      note: 'Adjust INR pricing, stock counts, and availability across all 9 bags.',
    },
    promos: {
      title: 'Promo Codes',
      note: 'Manage discount codes synced live with /checkout.',
    },
    messages: {
      title: 'Customer Messages',
      note: 'Support requests and enquiries submitted through /contact.',
    },
  }

  return (
    <div className="admin-shell">
      {/* ─── Sidebar ─── */}
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <div>
          <div className="admin-sidebar-top">
            <div>
              <div className="admin-brand-row">
                <Link to="/" className="admin-brand-title">NOMAD</Link>
              </div>
              <span className="admin-console-label">Admin Console</span>
            </div>
          </div>

          <nav className="admin-nav" role="tablist" aria-label="Dashboard sections">
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`admin-nav-btn${isActive ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className={`admin-nav-badge${tab.alert ? ' admin-nav-badge--alert' : ''}`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          <p className="admin-sidebar-meta" title={session?.email}>
            Signed in as {session?.email}
          </p>
          <div className="admin-sidebar-actions">
            <Link to="/" className="admin-side-link">View Store</Link>
            <button type="button" className="admin-side-signout" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* ─── Main Workspace ─── */}
      <main className="admin-main">
        <div className="admin-main-inner">
          <header className="admin-header">
            <div>
              <p className="admin-eyebrow">NOMAD / ADMIN</p>
              <h1 className="admin-title">{tabMeta[activeTab].title}</h1>
            </div>
            <p className="admin-header-note">{tabMeta[activeTab].note}</p>
          </header>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* ═══ TAB 1: OVERVIEW ═══ */}
              {activeTab === 'overview' && (
                <div>
                  <div className="admin-kpi-grid">
                    <div className="admin-kpi-card">
                      <span className="admin-kpi-label">Total Revenue</span>
                      <p className="admin-kpi-value">{formatINR(kpis.totalRevenue)}</p>
                      <p className="admin-kpi-sub">Excludes cancelled orders</p>
                    </div>
                    <div className="admin-kpi-card">
                      <span className="admin-kpi-label">Total Orders</span>
                      <p className="admin-kpi-value">{kpis.totalOrders}</p>
                      <p className="admin-kpi-sub">Across all checkout methods</p>
                    </div>
                    <div className="admin-kpi-card">
                      <span className="admin-kpi-label">Pending Shipments</span>
                      <p className="admin-kpi-value">{kpis.pendingShipments}</p>
                      <p className="admin-kpi-sub">Processing or packed</p>
                    </div>
                    <div className="admin-kpi-card">
                      <span className="admin-kpi-label">Unread Messages</span>
                      <p className="admin-kpi-value">{kpis.unreadMessages}</p>
                      <p className="admin-kpi-sub">From /contact support</p>
                    </div>
                  </div>

                  <div className="admin-overview-grid">
                    <section className="admin-card">
                      <h2 className="admin-card-title">Revenue by Bag</h2>
                      <div className="admin-bars">
                        {revenueByBag.map((bag) => (
                          <div key={bag.name} className="admin-bar-row">
                            <div className="admin-bar-meta">
                              <span className="admin-bar-name">
                                {bag.name} <small style={{ color: '#656a63', fontWeight: 500 }}>({bag.units} sold)</small>
                              </span>
                              <span className="admin-bar-amount">{formatINR(bag.revenue)}</span>
                            </div>
                            <div className="admin-bar-track">
                              <motion.div
                                className="admin-bar-fill"
                                initial={{ width: 0 }}
                                animate={{ width: `${bag.pct}%` }}
                                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="admin-card">
                      <h2 className="admin-card-title">Recent Orders</h2>
                      {orders.length === 0 ? (
                        <p style={{ color: '#656a63', margin: 0 }}>No orders recorded yet.</p>
                      ) : (
                        <div className="admin-table-wrap">
                          <table className="admin-table">
                            <thead>
                              <tr>
                                <th>Order</th>
                                <th>Customer</th>
                                <th>Total</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {orders.slice(0, 5).map((order) => (
                                <tr
                                  key={order.orderId}
                                  className="admin-row-clickable"
                                  onClick={() => {
                                    setActiveTab('orders')
                                    setExpandedOrderId(order.orderId)
                                  }}
                                >
                                  <td>
                                    <span className="admin-order-id">{order.orderId}</span>
                                  </td>
                                  <td>{order.shipping?.fullName}</td>
                                  <td style={{ fontWeight: 700 }}>{formatINR(order.grandTotal)}</td>
                                  <td>
                                    <span className={`admin-status-pill admin-status-pill--${order.status}`}>
                                      {order.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              )}

              {/* ═══ TAB 2: ORDERS ═══ */}
              {activeTab === 'orders' && (
                <div>
                  <div className="admin-toolbar">
                    <input
                      id="admin-order-search"
                      name="orderSearch"
                      type="search"
                      autoComplete="off"
                      aria-label="Search orders by Order ID or customer name"
                      className="admin-search-input"
                      placeholder="Search NMD-... or customer name..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                    />

                    <div className="admin-filter-pills" role="group" aria-label="Filter orders by status">
                      {ORDER_FILTER_PILLS.map((status) => {
                        const count =
                          status === 'All'
                            ? orders.length
                            : orders.filter((o) => o.status === status).length
                        return (
                          <button
                            key={status}
                            type="button"
                            className={`admin-filter-pill${orderFilter === status ? ' is-active' : ''}`}
                            onClick={() => setOrderFilter(status)}
                          >
                            {status} ({count})
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="admin-empty-box">
                      No orders match your current filter.
                    </div>
                  ) : (
                    <div className="admin-orders-list">
                      {filteredOrders.map((order) => {
                        const isExpanded = expandedOrderId === order.orderId
                        return (
                          <article key={order.orderId} className="admin-order-card">
                            <div className="admin-order-summary">
                              <div>
                                <span className="admin-order-id">{order.orderId}</span>
                                <span className="admin-order-date">{order.placedAt}</span>
                              </div>

                              <div>
                                <span className="admin-order-customer">{order.shipping?.fullName}</span>
                                <span className="admin-order-email">{order.shipping?.city}, {order.shipping?.state}</span>
                              </div>

                              <div className="admin-order-total">
                                {formatINR(order.grandTotal)}
                              </div>

                              <div>
                                <select
                                  id={`order-status-${order.orderId}`}
                                  name={`status-${order.orderId}`}
                                  aria-label={`Order status for ${order.orderId}`}
                                  className="admin-status-select"
                                  value={order.status}
                                  onChange={(e) => handleOrderStatusChange(order.orderId, e.target.value)}
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>{st}</option>
                                  ))}
                                </select>
                              </div>

                              <button
                                type="button"
                                className="admin-details-btn"
                                aria-expanded={isExpanded}
                                onClick={() => setExpandedOrderId(isExpanded ? null : order.orderId)}
                              >
                                {isExpanded ? 'Hide' : 'Details'}
                              </button>
                            </div>

                            {isExpanded && (
                              <div className="admin-order-details">
                                <div className="admin-detail-block">
                                  <h4>Customer &amp; Shipping</h4>
                                  <p>
                                    {order.shipping?.fullName}<br />
                                    {order.shipping?.email}<br />
                                    {order.shipping?.phone}<br />
                                    {order.shipping?.address}, {order.shipping?.city}, {order.shipping?.state} — {order.shipping?.pinCode}
                                  </p>
                                </div>

                                <div className="admin-detail-block">
                                  <h4>Payment &amp; Promo</h4>
                                  <p>
                                    Method: {order.paymentMethod}<br />
                                    Ref: {order.transactionRef}<br />
                                    Promo: {order.promoCode ? `${order.promoCode} (−${formatINR(order.discount)})` : 'None'}
                                  </p>
                                </div>

                                <div className="admin-detail-block">
                                  <h4>Itemized Bags</h4>
                                  <ul>
                                    {(order.items || []).map((item, idx) => (
                                      <li key={`${item.id}-${idx}`}>
                                        <strong>{item.name}</strong> ({item.variant}) × {item.quantity} — {formatINR(item.lineTotal)}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            )}
                          </article>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ═══ TAB 3: PRODUCTS & INVENTORY ═══ */}
              {activeTab === 'products' && (
                <div className="admin-products-grid">
                  {products.map((product) => {
                    const draft = productDrafts[product.id] || {
                      price: String(product.price),
                      stock: String(product.stock),
                      status: product.status,
                    }
                    return (
                      <article key={product.id} className="admin-product-card">
                        <div className="admin-product-head">
                          <div className="admin-product-thumb">
                            <img src={PRODUCT_THUMBS[product.id] || obsidianImg} alt={product.name} width="72" height="72" loading="lazy" decoding="async" />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span className="admin-product-sku">{product.sku} · {product.variant}</span>
                            <h2 className="admin-product-name">{product.name}</h2>
                            <span
                              className={`admin-status-pill ${
                                product.status === 'active'
                                  ? 'admin-status-pill--active'
                                  : 'admin-status-pill--Cancelled'
                              }`}
                            >
                              {product.status === 'active' ? 'Active' : 'Out of Stock'}
                            </span>
                          </div>
                        </div>

                        <div className="admin-product-fields">
                          <div className="admin-field">
                            <label htmlFor={`price-${product.id}`}>Price (₹)</label>
                            <input
                              id={`price-${product.id}`}
                              name={`price-${product.id}`}
                              type="number"
                              min="0"
                              className="admin-input"
                              value={draft.price}
                              onChange={(e) => handleProductDraftChange(product.id, 'price', e.target.value)}
                            />
                          </div>

                          <div className="admin-field">
                            <label htmlFor={`stock-${product.id}`}>Stock Count</label>
                            <input
                              id={`stock-${product.id}`}
                              name={`stock-${product.id}`}
                              type="number"
                              min="0"
                              className="admin-input"
                              value={draft.stock}
                              onChange={(e) => handleProductDraftChange(product.id, 'stock', e.target.value)}
                            />
                          </div>

                          <div className="admin-field">
                            <label htmlFor={`status-${product.id}`}>Status</label>
                            <select
                              id={`status-${product.id}`}
                              name={`status-${product.id}`}
                              className="admin-select"
                              value={draft.status}
                              onChange={(e) => handleProductDraftChange(product.id, 'status', e.target.value)}
                            >
                              <option value="active">Active</option>
                              <option value="out_of_stock">Out of Stock</option>
                            </select>
                          </div>
                        </div>

                        <div className="admin-product-actions">
                          <button
                            type="button"
                            className="admin-btn-primary"
                            onClick={() => handleSaveProduct(product.id)}
                          >
                            Save Changes
                          </button>
                          {savedProductId === product.id && (
                            <span className="admin-saved-badge" role="status">✓ Saved</span>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}

              {/* ═══ TAB 4: PROMO CODES ═══ */}
              {activeTab === 'promos' && (
                <div>
                  <section className="admin-card">
                    <h2 className="admin-card-title">Create Promo Code</h2>
                    <form className="admin-promo-form" noValidate onSubmit={handleCreatePromo}>
                      <div className="admin-field">
                        <label htmlFor="promo-code-input">Promo Code</label>
                        <input
                          id="promo-code-input"
                          name="promoCode"
                          type="text"
                          autoComplete="off"
                          className="admin-input"
                          placeholder="NOMAD20"
                          value={newPromoCode}
                          onChange={(e) => {
                            setNewPromoCode(e.target.value.toUpperCase())
                            if (promoFormError) setPromoFormError('')
                          }}
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="promo-discount-input">Discount %</label>
                        <input
                          id="promo-discount-input"
                          name="promoDiscount"
                          type="number"
                          min="1"
                          max="90"
                          className="admin-input"
                          value={newPromoDiscount}
                          onChange={(e) => {
                            setNewPromoDiscount(e.target.value)
                            if (promoFormError) setPromoFormError('')
                          }}
                        />
                      </div>

                      <label className="admin-checkbox-label">
                        <input
                          id="promo-active-checkbox"
                          name="promoActive"
                          type="checkbox"
                          checked={newPromoActive}
                          onChange={(e) => setNewPromoActive(e.target.checked)}
                        />
                        <span>Active immediately</span>
                      </label>

                      <button type="submit" className="admin-btn-primary">
                        Create Promo
                      </button>
                    </form>
                    {promoFormError && (
                      <p className="admin-inline-error" role="alert">{promoFormError}</p>
                    )}
                  </section>

                  <div className="admin-list-stack">
                    {promos.length === 0 ? (
                      <div className="admin-empty-box">No promo codes configured.</div>
                    ) : (
                      promos.map((promo) => (
                        <div key={promo.id} className="admin-promo-row">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <span className="admin-promo-code">{promo.code}</span>
                            <span style={{ fontWeight: 700, color: '#c55d2d', fontSize: '0.86rem' }}>
                              {promo.discountPercent}% OFF
                            </span>
                            <span
                              className={`admin-status-pill ${
                                promo.active ? 'admin-status-pill--active' : 'admin-status-pill--inactive'
                              }`}
                            >
                              {promo.active ? 'Active' : 'Inactive'}
                            </span>
                          </div>

                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-btn-ghost"
                              onClick={() => handleTogglePromo(promo.id)}
                            >
                              {promo.active ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              className="admin-btn-danger"
                              onClick={() => handleDeletePromo(promo.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* ═══ TAB 5: CUSTOMER MESSAGES ═══ */}
              {activeTab === 'messages' && (
                <div className="admin-list-stack" style={{ marginTop: 0 }}>
                  {messages.length === 0 ? (
                    <div className="admin-empty-box">
                      No customer support messages yet. Submissions on /contact appear here.
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <article key={msg.id} className="admin-message-card">
                        <div className="admin-message-head">
                          <div>
                            <strong style={{ fontSize: '1rem', display: 'block' }}>{msg.name}</strong>
                            <span style={{ fontSize: '0.8rem', color: '#656a63' }}>
                              {msg.email} · {formatDate(msg.createdAt)}
                            </span>
                          </div>

                          <div className="admin-row-actions">
                            <span className="admin-status-pill admin-status-pill--Packed">
                              {msg.topic}
                            </span>
                            <span
                              className={`admin-status-pill ${
                                msg.resolved ? 'admin-status-pill--Delivered' : 'admin-status-pill--Processing'
                              }`}
                            >
                              {msg.resolved ? 'Resolved' : 'Unread'}
                            </span>
                          </div>
                        </div>

                        <p className="admin-message-body">{msg.message}</p>

                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-btn-ghost"
                            onClick={() => handleToggleMessage(msg.id)}
                          >
                            {msg.resolved ? 'Mark Unread' : 'Mark Resolved'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn-danger"
                            onClick={() => handleDeleteMessage(msg.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}
