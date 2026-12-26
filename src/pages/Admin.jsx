import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { adminStore, STORE_EVENT } from '../lib/adminStore.ts'
import {
  sanitizeDigits,
  focusFirstInvalid,
  validateProductPrice,
  validateProductStock,
  validatePromoCodeInput,
  validatePromoDiscountInput,
} from '../lib/validation.ts'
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
const CANCEL_REASON_PRESETS = ['Customer request', 'Out of stock', 'Unserviceable address']
const PER_PAGE_OPTIONS = [10, 25, 50]

function buildNotifyMailto(order) {
  const email = order?.shipping?.email || ''
  const name = order?.shipping?.fullName || 'Customer'
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const trackUrl = `${origin}/track?order=${encodeURIComponent(order.orderId)}`
  const subject = `NOMAD Order ${order.orderId} — ${order.status}`
  const body = [
    `Hi ${name},`,
    '',
    `Your NOMAD order (${order.orderId}) status is now: ${order.status}.`,
    order.status === 'Cancelled' && order.cancelReason ? `Reason: ${order.cancelReason}` : '',
    '',
    `Track your order anytime: ${trackUrl}`,
    '',
    'Thank you for carrying with NOMAD.',
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')

  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

function getOrderTimestamp(order) {
  if (order?.createdAt) {
    const ms = Date.parse(order.createdAt)
    if (!Number.isNaN(ms)) return ms
  }
  if (order?.placedAt) {
    const ms = Date.parse(order.placedAt)
    if (!Number.isNaN(ms)) return ms
  }
  return 0
}

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const pages = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)
  if (start > 2) pages.push('...')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < totalPages - 1) pages.push('...')
  pages.push(totalPages)
  return pages
}

function AdminPaginationBar({
  totalItems,
  currentPage,
  perPage,
  onPageChange,
  onPerPageChange,
  selectId,
  selectName,
  label,
}) {
  if (totalItems === 0) return null
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const startIdx = (safePage - 1) * perPage + 1
  const endIdx = Math.min(totalItems, safePage * perPage)
  const pageNumbers = getPageNumbers(safePage, totalPages)

  return (
    <div className="admin-pagination" aria-label={label}>
      <span className="admin-pagination-info">
        Showing {startIdx}–{endIdx} of {totalItems}
      </span>

      <div className="admin-pagination-right">
        <label className="admin-per-page-wrap" htmlFor={selectId}>
          <span>Per page</span>
          <select
            id={selectId}
            name={selectName}
            className="admin-per-page-select"
            value={perPage}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
          >
            {PER_PAGE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </label>

        <div className="admin-page-controls">
          <button
            type="button"
            className="admin-page-btn"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            Prev
          </button>

          {pageNumbers.map((item, idx) =>
            item === '...' ? (
              <span key={`ellipsis-${idx}`} className="admin-page-ellipsis" aria-hidden="true">…</span>
            ) : (
              <button
                key={item}
                type="button"
                className={`admin-page-btn${safePage === item ? ' is-active' : ''}`}
                aria-current={safePage === item ? 'page' : undefined}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            className="admin-page-btn"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}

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

  // Orders filter, sort, pagination & expanded state
  const [orderSearch, setOrderSearch] = useState('')
  const [orderFilter, setOrderFilter] = useState('All')
  const [orderSort, setOrderSort] = useState('newest')
  const [orderDateFilter, setOrderDateFilter] = useState('all')
  const [orderPage, setOrderPage] = useState(1)
  const [orderPerPage, setOrderPerPage] = useState(10)
  const [expandedOrderId, setExpandedOrderId] = useState(null)
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState(null)
  const [cancelModalOrder, setCancelModalOrder] = useState(null)
  const [cancelReason, setCancelReason] = useState('Customer request')
  const [cancelModalError, setCancelModalError] = useState('')
  const [adminToast, setAdminToast] = useState(null)

  // Messages pagination state
  const [messagePage, setMessagePage] = useState(1)
  const [messagePerPage, setMessagePerPage] = useState(10)

  // Products draft edits & errors
  const [productDrafts, setProductDrafts] = useState({})
  const [productErrors, setProductErrors] = useState({})
  const [savedProductId, setSavedProductId] = useState('')

  // Promo form state
  const [newPromoCode, setNewPromoCode] = useState('')
  const [newPromoDiscount, setNewPromoDiscount] = useState('15')
  const [newPromoActive, setNewPromoActive] = useState(true)
  const [promoFieldErrors, setPromoFieldErrors] = useState({ code: '', discount: '' })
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

  // ─── Filtered & Sorted Orders ───────────────────────────────────────────────
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase()
    const now = new Date()
    const nowMs = now.getTime()
    const startOfTodayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const dayMs = 24 * 60 * 60 * 1000

    const matching = orders.filter((order) => {
      const matchesStatus = orderFilter === 'All' || order.status === orderFilter
      if (!matchesStatus) return false

      if (orderDateFilter !== 'all') {
        const orderMs = getOrderTimestamp(order)
        if (!orderMs) return false
        if (orderDateFilter === 'today' && orderMs < startOfTodayMs) return false
        if (orderDateFilter === '7d' && nowMs - orderMs > 7 * dayMs) return false
        if (orderDateFilter === '30d' && nowMs - orderMs > 30 * dayMs) return false
      }

      if (!q) return true
      const idMatch = order.orderId?.toLowerCase().includes(q)
      const nameMatch = order.shipping?.fullName?.toLowerCase().includes(q)
      return Boolean(idMatch || nameMatch)
    })

    const sorted = [...matching]
    sorted.sort((a, b) => {
      if (orderSort === 'oldest') return getOrderTimestamp(a) - getOrderTimestamp(b)
      if (orderSort === 'highest') return (b.grandTotal || 0) - (a.grandTotal || 0)
      if (orderSort === 'lowest') return (a.grandTotal || 0) - (b.grandTotal || 0)
      return getOrderTimestamp(b) - getOrderTimestamp(a)
    })

    return sorted
  }, [orders, orderSearch, orderFilter, orderDateFilter, orderSort])

  // Auto-reset Orders pagination when search, filters, sort, or page size change
  useEffect(() => {
    setOrderPage(1)
  }, [orderSearch, orderFilter, orderDateFilter, orderSort, orderPerPage])

  // Clamp pagination pages if total items shrink
  useEffect(() => {
    const maxOrderPage = Math.max(1, Math.ceil(filteredOrders.length / orderPerPage))
    if (orderPage > maxOrderPage) setOrderPage(maxOrderPage)
  }, [filteredOrders.length, orderPerPage, orderPage])

  useEffect(() => {
    const maxMessagePage = Math.max(1, Math.ceil(messages.length / messagePerPage))
    if (messagePage > maxMessagePage) setMessagePage(maxMessagePage)
  }, [messages.length, messagePerPage, messagePage])

  const paginatedOrders = useMemo(() => {
    const start = (orderPage - 1) * orderPerPage
    return filteredOrders.slice(start, start + orderPerPage)
  }, [filteredOrders, orderPage, orderPerPage])

  const paginatedMessages = useMemo(() => {
    const start = (messagePage - 1) * messagePerPage
    return messages.slice(start, start + messagePerPage)
  }, [messages, messagePage, messagePerPage])

  // ─── Order Actions ──────────────────────────────────────────────────────────
  const showAdminToast = (message, orderId = '') => {
    setAdminToast({ message, orderId })
  }

  useEffect(() => {
    if (!adminToast) return
    const timer = setTimeout(() => setAdminToast(null), 4500)
    return () => clearTimeout(timer)
  }, [adminToast])

  const handleOrderStatusChange = async (order, nextStatus) => {
    if (nextStatus === order.status) return

    if ((order.status === 'Shipped' || order.status === 'Delivered') && nextStatus === 'Cancelled') {
      showAdminToast(`Order ${order.orderId} is already ${order.status} and cannot be cancelled.`)
      return
    }

    if (nextStatus === 'Cancelled') {
      setCancelModalOrder(order)
      setCancelReason('Customer request')
      setCancelModalError('')
      return
    }

    const updated = await adminStore.updateOrderStatus(order.orderId, nextStatus)
    setOrders(updated)

    if (nextStatus === 'Packed' || nextStatus === 'Shipped' || nextStatus === 'Delivered') {
      showAdminToast(`Order ${order.orderId} marked ${nextStatus} — live on /track`, order.orderId)
    }
  }

  const handleConfirmCancelOrder = async (e) => {
    e.preventDefault()
    if (!cancelModalOrder) return
    const trimmedReason = cancelReason.trim()
    if (!trimmedReason) {
      setCancelModalError('Select or enter a cancellation reason.')
      return
    }

    try {
      const updated = await adminStore.updateOrderStatus(cancelModalOrder.orderId, 'Cancelled', {
        cancelReason: trimmedReason,
      })
      setOrders(updated)
      showAdminToast(`Order ${cancelModalOrder.orderId} cancelled — synced on /track`, cancelModalOrder.orderId)
      setCancelModalOrder(null)
      setCancelReason('Customer request')
      setCancelModalError('')
    } catch (err) {
      setCancelModalError(err?.message || 'Unable to cancel this order.')
    }
  }

  const handleDeleteOrder = async (orderId) => {
    const updated = await adminStore.deleteOrder(orderId)
    setOrders(updated)
    setConfirmDeleteOrderId(null)
    if (expandedOrderId === orderId) setExpandedOrderId(null)
  }

  const handleResolveCancelRequest = async (order, action) => {
    try {
      const updated = await adminStore.resolveOrderCancelRequest(order.orderId, action)
      setOrders(updated)
      showAdminToast(
        action === 'approve'
          ? `Cancellation approved for ${order.orderId} — live on /track`
          : `Cancellation request rejected for ${order.orderId} — live on /track`,
        order.orderId
      )
    } catch (err) {
      showAdminToast(err?.message || `Unable to update cancellation request for ${order.orderId}.`)
    }
  }

  const handleExportOrdersCsv = () => {
    if (filteredOrders.length === 0) return
    const headers = [
      'Order ID',
      'Date',
      'Customer',
      'Email',
      'Phone',
      'City',
      'State',
      'Payment Method',
      'Status',
      'Total INR',
    ]
    const rows = filteredOrders.map((o) => [
      o.orderId,
      o.placedAt || o.createdAt,
      o.shipping?.fullName || '',
      o.shipping?.email || '',
      o.shipping?.phone || '',
      o.shipping?.city || '',
      o.shipping?.state || '',
      o.paymentMethod || '',
      o.status || '',
      o.grandTotal ?? 0,
    ])
    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n')

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `nomad-orders-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // ─── Product Actions ────────────────────────────────────────────────────────
  const handleProductDraftChange = (id, field, value) => {
    const nextValue =
      field === 'price'
        ? sanitizeDigits(value, 5)
        : field === 'stock'
          ? sanitizeDigits(value, 4)
          : value

    setProductDrafts((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: nextValue,
      },
    }))

    if (field === 'price' || field === 'stock') {
      setProductErrors((prev) => {
        const current = prev[id]
        if (!current?.[field]) return prev
        const msg = field === 'price'
          ? validateProductPrice(nextValue)
          : validateProductStock(nextValue)
        return msg ? prev : { ...prev, [id]: { ...current, [field]: '' } }
      })
    }
  }

  const handleProductFieldBlur = (id, field) => {
    const draft = productDrafts[id]
    if (!draft) return
    const val = String(draft[field] ?? '').trim()
    const msg = field === 'price' ? validateProductPrice(val) : validateProductStock(val)
    if (msg || productErrors[id]?.[field]) {
      setProductErrors((prev) => ({
        ...prev,
        [id]: { ...(prev[id] || {}), [field]: msg },
      }))
    }
  }

  const handleSaveProduct = async (productId) => {
    const draft = productDrafts[productId]
    if (!draft) return

    const priceErr = validateProductPrice(draft.price)
    const stockErr = validateProductStock(draft.stock)
    if (priceErr || stockErr) {
      setProductErrors((prev) => ({
        ...prev,
        [productId]: { price: priceErr, stock: stockErr },
      }))
      focusFirstInvalid(`.admin-product-card[data-product-id="${productId}"]`)
      return
    }

    const price = parseInt(draft.price, 10)
    const stock = parseInt(draft.stock, 10)
    const status = stock === 0 ? 'out_of_stock' : draft.status

    setProductErrors((prev) => ({ ...prev, [productId]: {} }))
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
    setNewPromoCode(code)

    const existingCodes = promos.map((p) => p.code)
    const codeErr = validatePromoCodeInput(code, existingCodes)
    const discountErr = validatePromoDiscountInput(newPromoDiscount)

    setPromoFieldErrors({ code: codeErr, discount: discountErr })
    if (codeErr || discountErr) {
      setPromoFormError(codeErr || discountErr)
      focusFirstInvalid('.admin-promo-form')
      return
    }

    const discountPercent = parseInt(newPromoDiscount, 10)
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
      setPromoFieldErrors({ code: '', discount: '' })
      setPromoFormError('')
    } catch (err) {
      setPromoFieldErrors((prev) => ({ ...prev, code: err?.message || 'Duplicate or invalid code.' }))
      setPromoFormError(err?.message || 'Unable to create promo code.')
      focusFirstInvalid('.admin-promo-form')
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
                        <p style={{ color: '#656a63', margin: 0 }}>No orders yet.</p>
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
                    <div className="admin-toolbar-top">
                      <input
                        id="admin-order-search"
                        name="orderSearch"
                        type="search"
                        autoComplete="off"
                        aria-label="Search orders by Order ID or customer name"
                        className="admin-search-input"
                        placeholder="Search Order ID or customer..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                      />

                      <div className="admin-toolbar-controls">
                        <select
                          id="admin-order-date-filter"
                          name="orderDateFilter"
                          aria-label="Filter orders by date range"
                          className="admin-toolbar-select"
                          value={orderDateFilter}
                          onChange={(e) => setOrderDateFilter(e.target.value)}
                        >
                          <option value="all">All Time</option>
                          <option value="today">Today</option>
                          <option value="7d">Last 7 Days</option>
                          <option value="30d">Last 30 Days</option>
                        </select>

                        <select
                          id="admin-order-sort"
                          name="orderSort"
                          aria-label="Sort orders"
                          className="admin-toolbar-select"
                          value={orderSort}
                          onChange={(e) => setOrderSort(e.target.value)}
                        >
                          <option value="newest">Newest First</option>
                          <option value="oldest">Oldest First</option>
                          <option value="highest">Highest Total (₹)</option>
                          <option value="lowest">Lowest Total (₹)</option>
                        </select>

                        <button
                          type="button"
                          className="admin-export-btn"
                          onClick={handleExportOrdersCsv}
                          disabled={filteredOrders.length === 0}
                        >
                          Export CSV
                        </button>
                      </div>
                    </div>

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

                  {orders.length === 0 ? (
                    <div className="admin-empty-box">
                      No orders yet
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="admin-empty-box">
                      No orders match your current filter.
                    </div>
                  ) : (
                    <>
                      <div className="admin-orders-list">
                        {paginatedOrders.map((order) => {
                          const isExpanded = expandedOrderId === order.orderId
                          const isConfirmingDelete = confirmDeleteOrderId === order.orderId
                          return (
                            <article key={order.orderId} className="admin-order-card">
                              <div className="admin-order-summary">
                                <div>
                                  <span className="admin-order-id">{order.orderId}</span>
                                  <span className="admin-order-date">{order.placedAt}</span>
                                  {order.cancelRequest?.status === 'Pending' && (
                                    <span className="admin-status-pill admin-status-pill--cancel-requested" style={{ marginTop: '6px' }}>
                                      Cancel Requested
                                    </span>
                                  )}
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
                                    onChange={(e) => handleOrderStatusChange(order, e.target.value)}
                                  >
                                    {ORDER_STATUSES.map((st) => {
                                      const disableCancel =
                                        st === 'Cancelled' &&
                                        (order.status === 'Shipped' || order.status === 'Delivered')
                                      return (
                                        <option key={st} value={st} disabled={disableCancel}>
                                          {st}
                                        </option>
                                      )
                                    })}
                                  </select>
                                </div>

                                <button
                                  type="button"
                                  className="admin-details-btn"
                                  aria-expanded={isExpanded}
                                  onClick={() => {
                                    setExpandedOrderId(isExpanded ? null : order.orderId)
                                    setConfirmDeleteOrderId(null)
                                  }}
                                >
                                  {isExpanded ? 'Hide' : 'Details'}
                                </button>
                              </div>

                              {isExpanded && (
                                <div className="admin-order-details-wrap">
                                  {order.cancelRequest?.status === 'Pending' && (
                                    <div className="admin-cancel-request-banner" role="region" aria-label="Pending cancellation request">
                                      <div className="admin-cancel-request-copy">
                                        <span className="admin-status-pill admin-status-pill--cancel-requested">
                                          Cancel Requested
                                        </span>
                                        <p className="admin-cancel-request-reason">
                                          <strong>Customer Reason:</strong> {order.cancelRequest.reason}
                                          {order.cancelRequest.note ? ` — ${order.cancelRequest.note}` : ''}
                                        </p>
                                      </div>
                                      <div className="admin-cancel-request-actions">
                                        <button
                                          type="button"
                                          className="admin-btn-danger"
                                          onClick={() => handleResolveCancelRequest(order, 'approve')}
                                        >
                                          Approve Cancel
                                        </button>
                                        <button
                                          type="button"
                                          className="admin-btn-ghost"
                                          onClick={() => handleResolveCancelRequest(order, 'reject')}
                                        >
                                          Reject Request
                                        </button>
                                      </div>
                                    </div>
                                  )}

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
                                        {order.status === 'Cancelled' && order.cancelReason && (
                                          <>
                                            <br />
                                            <span style={{ color: '#b93829', fontWeight: 700 }}>
                                              Cancel Reason: {order.cancelReason}
                                            </span>
                                          </>
                                        )}
                                        {order.cancelRequest?.status === 'Rejected' && (
                                          <>
                                            <br />
                                            <span style={{ color: '#656a63', fontWeight: 600 }}>
                                              Cancel Request: Rejected ({order.cancelRequest.reason})
                                            </span>
                                          </>
                                        )}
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

                                  <div className="admin-order-details-footer">
                                    <a
                                      href={buildNotifyMailto(order)}
                                      className="admin-btn-ghost admin-notify-link"
                                    >
                                      Notify Customer
                                    </a>
                                    <Link
                                      to={`/track?order=${encodeURIComponent(order.orderId)}`}
                                      className="admin-btn-ghost admin-notify-link"
                                    >
                                      View /track
                                    </Link>
                                    {isConfirmingDelete ? (
                                      <>
                                        <span className="admin-delete-confirm-text">
                                          Remove {order.orderId} permanently?
                                        </span>
                                        <button
                                          type="button"
                                          className="admin-btn-ghost"
                                          onClick={() => setConfirmDeleteOrderId(null)}
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          className="admin-btn-danger"
                                          onClick={() => handleDeleteOrder(order.orderId)}
                                        >
                                          Confirm Delete
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        className="admin-btn-danger"
                                        onClick={() => setConfirmDeleteOrderId(order.orderId)}
                                      >
                                        Delete Order
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </article>
                          )
                        })}
                      </div>

                      <AdminPaginationBar
                        totalItems={filteredOrders.length}
                        currentPage={orderPage}
                        perPage={orderPerPage}
                        onPageChange={setOrderPage}
                        onPerPageChange={(n) => {
                          setOrderPerPage(n)
                          setOrderPage(1)
                        }}
                        selectId="admin-orders-per-page"
                        selectName="ordersPerPage"
                        label="Orders pagination"
                      />
                    </>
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
                    const errMap = productErrors[product.id] || {}
                    return (
                      <article key={product.id} data-product-id={product.id} className="admin-product-card">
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
                              type="text"
                              inputMode="numeric"
                              maxLength={5}
                              className="admin-input"
                              value={draft.price}
                              aria-invalid={Boolean(errMap.price)}
                              onChange={(e) => handleProductDraftChange(product.id, 'price', e.target.value)}
                              onBlur={() => handleProductFieldBlur(product.id, 'price')}
                            />
                          </div>

                          <div className="admin-field">
                            <label htmlFor={`stock-${product.id}`}>Stock Count</label>
                            <input
                              id={`stock-${product.id}`}
                              name={`stock-${product.id}`}
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              className="admin-input"
                              value={draft.stock}
                              aria-invalid={Boolean(errMap.stock)}
                              onChange={(e) => handleProductDraftChange(product.id, 'stock', e.target.value)}
                              onBlur={() => handleProductFieldBlur(product.id, 'stock')}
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

                        {(errMap.price || errMap.stock) && (
                          <p className="admin-inline-error" role="alert" style={{ margin: 0 }}>
                            {errMap.price || errMap.stock}
                          </p>
                        )}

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
                          maxLength={16}
                          className="admin-input"
                          placeholder="NOMAD20"
                          value={newPromoCode}
                          aria-invalid={Boolean(promoFieldErrors.code)}
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 16)
                            setNewPromoCode(cleaned)
                            const err = validatePromoCodeInput(cleaned, promos.map((p) => p.code))
                            if (promoFieldErrors.code && !err) {
                              setPromoFieldErrors((prev) => ({ ...prev, code: '' }))
                              if (!promoFieldErrors.discount) setPromoFormError('')
                            }
                          }}
                          onBlur={() => {
                            const trimmed = newPromoCode.trim().toUpperCase()
                            setNewPromoCode(trimmed)
                          }}
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="promo-discount-input">Discount %</label>
                        <input
                          id="promo-discount-input"
                          name="promoDiscount"
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          className="admin-input"
                          value={newPromoDiscount}
                          aria-invalid={Boolean(promoFieldErrors.discount)}
                          onChange={(e) => {
                            const digits = sanitizeDigits(e.target.value, 2)
                            setNewPromoDiscount(digits)
                            const err = validatePromoDiscountInput(digits)
                            if (promoFieldErrors.discount && !err) {
                              setPromoFieldErrors((prev) => ({ ...prev, discount: '' }))
                              if (!promoFieldErrors.code) setPromoFormError('')
                            }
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
                <div>
                  {messages.length === 0 ? (
                    <div className="admin-empty-box">
                      No messages yet
                    </div>
                  ) : (
                    <>
                      <div className="admin-list-stack" style={{ marginTop: 0 }}>
                        {paginatedMessages.map((msg) => (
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
                        ))}
                      </div>

                      <AdminPaginationBar
                        totalItems={messages.length}
                        currentPage={messagePage}
                        perPage={messagePerPage}
                        onPageChange={setMessagePage}
                        onPerPageChange={(n) => {
                          setMessagePerPage(n)
                          setMessagePage(1)
                        }}
                        selectId="admin-messages-per-page"
                        selectName="messagesPerPage"
                        label="Customer messages pagination"
                      />
                    </>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* ─── Cancel Reason Guardrail Dialog ─── */}
      {cancelModalOrder && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <form className="admin-modal-card" noValidate onSubmit={handleConfirmCancelOrder}>
            <span className="admin-eyebrow" style={{ marginBottom: '6px' }}>
              Confirm Cancellation
            </span>
            <h2 id="cancel-dialog-title" className="admin-modal-title">
              Cancel {cancelModalOrder.orderId}?
            </h2>
            <p className="admin-modal-sub">
              Customer: <strong>{cancelModalOrder.shipping?.fullName}</strong> ({formatINR(cancelModalOrder.grandTotal)}). Choose or enter a reason shown on /track:
            </p>

            <div className="admin-reason-presets" role="group" aria-label="Preset cancellation reasons">
              {CANCEL_REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`admin-filter-pill${cancelReason === preset ? ' is-active' : ''}`}
                  onClick={() => {
                    setCancelReason(preset)
                    if (cancelModalError) setCancelModalError('')
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="admin-field">
              <label htmlFor="admin-cancel-reason-input">Cancellation Reason *</label>
              <input
                id="admin-cancel-reason-input"
                name="cancelReason"
                type="text"
                autoComplete="off"
                className="admin-input"
                placeholder="Enter cancellation reason..."
                value={cancelReason}
                aria-invalid={Boolean(cancelModalError)}
                onChange={(e) => {
                  const val = e.target.value
                  setCancelReason(val)
                  if (cancelModalError && val.trim()) setCancelModalError('')
                }}
                onBlur={(e) => {
                  const trimmed = e.target.value.trim()
                  if (trimmed !== cancelReason) setCancelReason(trimmed)
                }}
              />
            </div>
            {cancelModalError && (
              <p className="admin-inline-error" role="alert">{cancelModalError}</p>
            )}

            <div className="admin-modal-actions">
              <button
                type="button"
                className="admin-btn-ghost"
                onClick={() => {
                  setCancelModalOrder(null)
                  setCancelModalError('')
                }}
              >
                Keep Order
              </button>
              <button type="submit" className="admin-btn-danger">
                Confirm Cancellation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── Status Toast ─── */}
      {adminToast && (
        <div className="admin-toast" role="status" aria-live="polite">
          <span>{adminToast.message}</span>
          {adminToast.orderId && (
            <Link
              to={`/track?order=${encodeURIComponent(adminToast.orderId)}`}
              className="admin-toast-link"
            >
              Open /track
            </Link>
          )}
          <button
            type="button"
            className="admin-toast-close"
            aria-label="Dismiss notification"
            onClick={() => setAdminToast(null)}
          >
            &times;
          </button>
        </div>
      )}
    </div>
  )
}
