import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type OrderStatus = 'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled'
export type OrderTimelineStage = 'Placed' | OrderStatus
export type OrderStatusHistory = Partial<Record<OrderTimelineStage, string>>
export type ProductStatus = 'active' | 'out_of_stock'
export type StorageMode = 'demo' | 'supabase'

export interface OrderItem {
  id: string
  slug?: string
  name: string
  variant: string
  quantity: number
  unitPrice: number
  lineTotal: number
  img?: string
}

export interface ShippingInfo {
  fullName: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  pinCode: string
}

export interface AdminOrder {
  orderId: string
  transactionRef: string
  placedAt: string
  createdAt: string
  paymentMethod: string
  shipping: ShippingInfo
  items: OrderItem[]
  subtotal: number
  discount: number
  promoCode: string | null
  grandTotal: number
  status: OrderStatus
  statusHistory?: OrderStatusHistory
  cancelReason?: string
}

export interface AdminProduct {
  id: string
  sku: string
  name: string
  variant: string
  price: number
  stock: number
  status: ProductStatus
}

export interface AdminPromo {
  id: string
  code: string
  discountPercent: number
  active: boolean
  createdAt: string
}

export interface AdminMessage {
  id: string
  name: string
  email: string
  topic: string
  message: string
  resolved: boolean
  createdAt: string
}

export interface AdminSession {
  email: string
  mode: StorageMode
  signedInAt: string
}

const STORAGE_KEYS = {
  orders: 'nomad_orders',
  products: 'nomad_products',
  promos: 'nomad_promos',
  messages: 'nomad_messages',
  session: 'nomad_admin_session',
  userOrderIds: 'nomad_my_order_ids',
  legacyCleaned: 'nomad_legacy_seed_cleaned_v1',
} as const

const LEGACY_SEED_ORDER_IDS = new Set([
  'NMD-2026-1041',
  'NMD-2026-1042',
  'NMD-2026-1043',
  'NMD-2026-1044',
])

const LEGACY_SEED_MESSAGE_IDS = new Set(['msg-101', 'msg-102'])

export const AUTH_EVENT = 'nomad-admin-auth-change'
export const STORE_EVENT = 'nomad-admin-store-change'

// ─── Env Detection ────────────────────────────────────────────────────────────
const viteEnv =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env) ||
  {}

const procEnv =
  (typeof globalThis !== 'undefined' &&
    (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env) ||
  {}

const SUPABASE_URL =
  viteEnv.VITE_SUPABASE_URL ||
  viteEnv.NEXT_PUBLIC_SUPABASE_URL ||
  procEnv.VITE_SUPABASE_URL ||
  procEnv.NEXT_PUBLIC_SUPABASE_URL ||
  ''

const SUPABASE_ANON_KEY =
  viteEnv.VITE_SUPABASE_ANON_KEY ||
  viteEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  procEnv.VITE_SUPABASE_ANON_KEY ||
  procEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''

let supabaseClient: SupabaseClient | null = null
if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
}

export function isSupabaseMode(): boolean {
  return Boolean(supabaseClient)
}

export function getStorageMode(): StorageMode {
  return supabaseClient ? 'supabase' : 'demo'
}

// ─── Seed Data (Mode A) ───────────────────────────────────────────────────────
const SEED_PRODUCTS: AdminProduct[] = [
  { id: 'arc', sku: 'NMD-ARC-01', name: 'NOMAD ARC', variant: 'Sandstone', price: 3999, stock: 24, status: 'active' },
  { id: 'vector', sku: 'NMD-VEC-02', name: 'NOMAD VECTOR', variant: 'Midnight', price: 5499, stock: 18, status: 'active' },
  { id: 'ridge', sku: 'NMD-RDG-03', name: 'NOMAD RIDGE', variant: 'Moss', price: 6299, stock: 12, status: 'active' },
  { id: 'x1', sku: 'NMD-X1-01', name: 'NOMAD X1', variant: 'Obsidian Black', price: 8999, stock: 15, status: 'active' },
  { id: 'armor', sku: 'NMD-X1-02', name: 'X1 ARMOR', variant: 'Obsidian Black', price: 11499, stock: 10, status: 'active' },
  { id: 'facet', sku: 'NMD-X1-03', name: 'X1 FACET', variant: 'Obsidian Black', price: 10299, stock: 14, status: 'active' },
  { id: 'layer', sku: 'NMD-X1-04', name: 'X1 LAYER', variant: 'Obsidian Black', price: 9499, stock: 16, status: 'active' },
  { id: 'module', sku: 'NMD-X1-05', name: 'X1 MODULE', variant: 'Obsidian Black', price: 12999, stock: 9, status: 'active' },
  { id: 'roll', sku: 'NMD-X1-06', name: 'X1 ROLL', variant: 'Obsidian Black', price: 9999, stock: 19, status: 'active' },
]

const SEED_PROMOS: AdminPromo[] = [
  {
    id: 'promo-nomad10',
    code: 'NOMAD10',
    discountPercent: 10,
    active: true,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
]

// ─── LocalStorage Helpers ─────────────────────────────────────────────────────
function cleanupLegacySeedsOnce() {
  try {
    if (localStorage.getItem(STORAGE_KEYS.legacyCleaned) === '1') return

    const rawOrders = localStorage.getItem(STORAGE_KEYS.orders)
    if (rawOrders !== null) {
      const parsedOrders = JSON.parse(rawOrders)
      if (Array.isArray(parsedOrders)) {
        const cleanedOrders = parsedOrders.filter(
          (o: AdminOrder) => !LEGACY_SEED_ORDER_IDS.has(o?.orderId)
        )
        if (cleanedOrders.length !== parsedOrders.length) {
          localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(cleanedOrders))
        }
      }
    }

    const rawMessages = localStorage.getItem(STORAGE_KEYS.messages)
    if (rawMessages !== null) {
      const parsedMessages = JSON.parse(rawMessages)
      if (Array.isArray(parsedMessages)) {
        const cleanedMessages = parsedMessages.filter(
          (m: AdminMessage) => !LEGACY_SEED_MESSAGE_IDS.has(m?.id)
        )
        if (cleanedMessages.length !== parsedMessages.length) {
          localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(cleanedMessages))
        }
      }
    }

    localStorage.setItem(STORAGE_KEYS.legacyCleaned, '1')
  } catch {
    // ignore storage cleanup errors
  }
}

function readOrSeed<T>(key: string, seed: T[]): T[] {
  try {
    if (key === STORAGE_KEYS.orders || key === STORAGE_KEYS.messages) {
      cleanupLegacySeedsOnce()
    }
    const raw = localStorage.getItem(key)
    if (raw === null) {
      localStorage.setItem(key, JSON.stringify(seed))
      return seed
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : seed
  } catch {
    return seed
  }
}

function writeStorage<T>(key: string, value: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key } }))
  } catch (e) {
    console.warn(`Failed to write ${key} to localStorage`, e)
  }
}

function readProductsOrMergeSeed(): AdminProduct[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.products)
    if (raw === null) {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(SEED_PRODUCTS))
      return SEED_PRODUCTS
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(SEED_PRODUCTS))
      return SEED_PRODUCTS
    }
    const byId = new Map<string, AdminProduct>(parsed.map((p: AdminProduct) => [p.id, p]))
    let changed = false
    const merged: AdminProduct[] = SEED_PRODUCTS.map((seedItem) => {
      const existing = byId.get(seedItem.id)
      if (existing) return existing
      changed = true
      return seedItem
    })
    // Preserve any extra custom products added beyond SEED_PRODUCTS
    parsed.forEach((p: AdminProduct) => {
      if (!SEED_PRODUCTS.some((s) => s.id === p.id)) {
        merged.push(p)
      }
    })
    if (changed) {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(merged))
    }
    return merged
  } catch {
    return SEED_PRODUCTS
  }
}

export function ensureDemoSeeded() {
  if (isSupabaseMode()) return
  cleanupLegacySeedsOnce()
  readOrSeed(STORAGE_KEYS.orders, [])
  readProductsOrMergeSeed()
  readOrSeed(STORAGE_KEYS.promos, SEED_PROMOS)
  readOrSeed(STORAGE_KEYS.messages, [])
}

// Synchronous helper for storefront UI (products / auth)
export function getProductsSync(): AdminProduct[] {
  if (isSupabaseMode()) return SEED_PRODUCTS
  return readProductsOrMergeSeed()
}

// ─── Auth Layer ───────────────────────────────────────────────────────────────
export function getDemoSession(): AdminSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.session)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AdminSession
    return parsed?.email ? parsed : null
  } catch {
    return null
  }
}

export function isAdminAuthenticatedSync(): boolean {
  if (supabaseClient) {
    // Cached flag kept in sync on signIn/signOut/getAdminSession
    return Boolean(getDemoSession())
  }
  return Boolean(getDemoSession())
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (supabaseClient) {
    const { data } = await supabaseClient.auth.getSession()
    const user = data.session?.user
    if (user?.email) {
      const session: AdminSession = {
        email: user.email,
        mode: 'supabase',
        signedInAt: data.session?.user.last_sign_in_at || new Date().toISOString(),
      }
      try {
        localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session))
      } catch {
        // ignore
      }
      return session
    }
    localStorage.removeItem(STORAGE_KEYS.session)
    return null
  }
  return getDemoSession()
}

export async function signInAdmin(email: string, password: string): Promise<AdminSession> {
  const cleanEmail = email.trim().toLowerCase()

  if (supabaseClient) {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })
    if (error || !data.user) {
      throw new Error(error?.message || 'Invalid admin credentials.')
    }
    const session: AdminSession = {
      email: data.user.email || cleanEmail,
      mode: 'supabase',
      signedInAt: new Date().toISOString(),
    }
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session))
    window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { session } }))
    return session
  }

  // Demo Mode Auth
  await new Promise((r) => setTimeout(r, 450))
  if (cleanEmail === 'sathiya360@gmail.com' && password === 'S@th12peace!06') {
    ensureDemoSeeded()
    const session: AdminSession = {
      email: 'Sathiya360@gmail.com',
      mode: 'demo',
      signedInAt: new Date().toISOString(),
    }
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session))
    window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { session } }))
    return session
  }

  throw new Error('Invalid email or password.')
}

export async function signOutAdmin(): Promise<void> {
  if (supabaseClient) {
    await supabaseClient.auth.signOut()
  }
  localStorage.removeItem(STORAGE_KEYS.session)
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { session: null } }))
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export function formatTrackingTimestamp(input?: string | number | Date): string {
  try {
    const date = input ? new Date(input) : new Date()
    if (Number.isNaN(date.getTime())) {
      return new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    }
    return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return ''
  }
}

export function normalizeOrderHistory(order: AdminOrder): OrderStatusHistory {
  const placedFallback = order.placedAt || formatTrackingTimestamp(order.createdAt)
  const history: OrderStatusHistory = {
    ...(order.statusHistory || {}),
  }
  if (!history.Placed) history.Placed = placedFallback
  if (!history.Processing) history.Processing = history.Placed
  if (order.status !== 'Processing' && !history[order.status]) {
    history[order.status] = placedFallback
  }
  return history
}

function mapSupabaseOrderRow(row: any): AdminOrder {
  const mapped: AdminOrder = {
    orderId: row.order_id,
    transactionRef: row.transaction_ref,
    placedAt: row.placed_at || formatTrackingTimestamp(row.created_at),
    createdAt: row.created_at,
    paymentMethod: row.payment_method,
    shipping: row.shipping_address,
    items: row.items || [],
    subtotal: row.subtotal,
    discount: row.discount,
    promoCode: row.promo_code,
    grandTotal: row.grand_total,
    status: row.status,
    statusHistory: row.status_history || undefined,
    cancelReason: row.cancel_reason || undefined,
  }
  return {
    ...mapped,
    statusHistory: normalizeOrderHistory(mapped),
  }
}

export async function getOrders(): Promise<AdminOrder[]> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data || []).map(mapSupabaseOrderRow)
  }
  return readOrSeed<AdminOrder>(STORAGE_KEYS.orders, []).map((order) => ({
    ...order,
    statusHistory: normalizeOrderHistory(order),
  }))
}

export async function getOrderById(orderId: string): Promise<AdminOrder | null> {
  const cleanId = orderId.trim()
  if (!cleanId) return null

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('orders')
      .select('*')
      .ilike('order_id', cleanId)
      .limit(1)
    if (error) throw new Error(error.message)
    if (!data || data.length === 0) return null
    return mapSupabaseOrderRow(data[0])
  }

  const normalized = cleanId.toUpperCase()
  const orders = await getOrders()
  return orders.find((o) => o.orderId?.toUpperCase() === normalized) || null
}

export async function findOrdersByQuery(rawQuery: string): Promise<AdminOrder[]> {
  const clean = rawQuery.trim()
  if (!clean) return []

  if (supabaseClient) {
    const isEmail = clean.includes('@')
    const queryBuilder = supabaseClient
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    const { data, error } = isEmail
      ? await queryBuilder.ilike('customer_email', clean)
      : await queryBuilder.ilike('order_id', clean)

    if (error) throw new Error(error.message)
    return (data || []).map(mapSupabaseOrderRow)
  }

  const orders = await getOrders()
  const lower = clean.toLowerCase()
  const upper = clean.toUpperCase()
  return orders
    .filter((o) => {
      const idMatch = o.orderId?.trim().toUpperCase() === upper
      const emailMatch = o.shipping?.email?.trim().toLowerCase() === lower
      return Boolean(idMatch || emailMatch)
    })
    .sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || ''))
}

export function recordUserOrderId(orderId: string) {
  const cleanId = orderId.trim()
  if (!cleanId) return
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.userOrderIds)
    const existing: string[] = raw ? JSON.parse(raw) : []
    const list = Array.isArray(existing) ? existing : []
    const deduped = [cleanId, ...list.filter((id) => id.toUpperCase() !== cleanId.toUpperCase())].slice(0, 20)
    localStorage.setItem(STORAGE_KEYS.userOrderIds, JSON.stringify(deduped))
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key: 'userOrderIds' } }))
  } catch {
    // ignore storage errors
  }
}

export async function getUserRecentOrders(): Promise<AdminOrder[]> {
  let savedIds: string[] = []
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.userOrderIds)
    const parsed = raw ? JSON.parse(raw) : []
    if (Array.isArray(parsed)) savedIds = parsed.filter((x) => typeof x === 'string' && x.trim())
  } catch {
    savedIds = []
  }

  if (supabaseClient) {
    if (savedIds.length === 0) return []
    const { data, error } = await supabaseClient
      .from('orders')
      .select('*')
      .in('order_id', savedIds)
      .order('created_at', { ascending: false })
    if (error) return []
    return (data || []).map(mapSupabaseOrderRow)
  }

  const allOrders = await getOrders()
  if (savedIds.length === 0) {
    // Existing real locally placed orders before nomad_my_order_ids tracking was added
    return allOrders.slice(0, 10)
  }
  const byUpper = new Map(allOrders.map((o) => [o.orderId.toUpperCase(), o]))
  const matched: AdminOrder[] = []
  for (const id of savedIds) {
    const found = byUpper.get(id.toUpperCase())
    if (found) matched.push(found)
  }
  // Include any other locally placed orders not yet in savedIds (newest first)
  for (const order of allOrders) {
    if (!matched.some((m) => m.orderId.toUpperCase() === order.orderId.toUpperCase())) {
      matched.push(order)
    }
  }
  return matched.slice(0, 10)
}

export async function addOrder(
  order: Omit<AdminOrder, 'status' | 'createdAt'> & { status?: OrderStatus; createdAt?: string }
): Promise<AdminOrder> {
  const createdAt = order.createdAt || new Date().toISOString()
  const placedStamp = order.placedAt || formatTrackingTimestamp(createdAt)
  const status = order.status || 'Processing'
  const baseHistory: OrderStatusHistory = {
    Placed: placedStamp,
    Processing: placedStamp,
    ...(order.statusHistory || {}),
  }
  if (!baseHistory[status]) {
    baseHistory[status] = placedStamp
  }

  const fullOrder: AdminOrder = {
    ...order,
    status,
    placedAt: placedStamp,
    createdAt,
    statusHistory: baseHistory,
  }

  if (supabaseClient) {
    const payload = {
      order_id: fullOrder.orderId,
      transaction_ref: fullOrder.transactionRef,
      customer_name: fullOrder.shipping.fullName,
      customer_email: fullOrder.shipping.email,
      customer_phone: fullOrder.shipping.phone,
      shipping_address: fullOrder.shipping,
      payment_method: fullOrder.paymentMethod,
      items: fullOrder.items,
      subtotal: fullOrder.subtotal,
      discount: fullOrder.discount,
      promo_code: fullOrder.promoCode,
      grand_total: fullOrder.grandTotal,
      status: fullOrder.status,
      placed_at: fullOrder.placedAt,
      status_history: fullOrder.statusHistory,
      cancel_reason: fullOrder.cancelReason || null,
    }
    const { error } = await supabaseClient.from('orders').insert(payload)
    if (error) throw new Error(error.message)
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key: 'orders' } }))
    return fullOrder
  }

  const orders = readOrSeed<AdminOrder>(STORAGE_KEYS.orders, [])
  const next = [fullOrder, ...orders]
  writeStorage(STORAGE_KEYS.orders, next)
  return fullOrder
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  options?: { cancelReason?: string }
): Promise<AdminOrder[]> {
  const stamp = formatTrackingTimestamp(new Date())

  if (supabaseClient) {
    const existing = await getOrderById(orderId)
    if (
      existing &&
      (existing.status === 'Shipped' || existing.status === 'Delivered') &&
      status === 'Cancelled'
    ) {
      throw new Error('Shipped or delivered orders cannot be cancelled.')
    }
    const nextHistory: OrderStatusHistory = {
      ...(existing ? normalizeOrderHistory(existing) : {}),
      [status]: stamp,
    }
    const updatePayload: Record<string, unknown> = {
      status,
      status_history: nextHistory,
    }
    if (status === 'Cancelled') {
      updatePayload.cancel_reason = options?.cancelReason?.trim() || 'Cancelled by admin'
    }
    const { error } = await supabaseClient
      .from('orders')
      .update(updatePayload)
      .eq('order_id', orderId)
    if (error) throw new Error(error.message)
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key: 'orders' } }))
    return getOrders()
  }

  const orders = readOrSeed<AdminOrder>(STORAGE_KEYS.orders, [])
  const target = orders.find((o) => o.orderId === orderId)
  if (target && (target.status === 'Shipped' || target.status === 'Delivered') && status === 'Cancelled') {
    throw new Error('Shipped or delivered orders cannot be cancelled.')
  }

  const next = orders.map((o) => {
    if (o.orderId !== orderId) return o
    const nextHistory: OrderStatusHistory = {
      ...normalizeOrderHistory(o),
      [status]: stamp,
    }
    const updated: AdminOrder = {
      ...o,
      status,
      statusHistory: nextHistory,
    }
    if (status === 'Cancelled') {
      updated.cancelReason = options?.cancelReason?.trim() || 'Cancelled by admin'
    } else {
      delete updated.cancelReason
    }
    return updated
  })
  writeStorage(STORAGE_KEYS.orders, next)
  return next
}

export async function deleteOrder(orderId: string): Promise<AdminOrder[]> {
  if (supabaseClient) {
    const { error } = await supabaseClient.from('orders').delete().eq('order_id', orderId)
    if (error) throw new Error(error.message)
    return getOrders()
  }

  const orders = readOrSeed<AdminOrder>(STORAGE_KEYS.orders, [])
  const next = orders.filter((o) => o.orderId !== orderId)
  writeStorage(STORAGE_KEYS.orders, next)
  return next
}

// ─── Products & Inventory ─────────────────────────────────────────────────────
export async function getProducts(): Promise<AdminProduct[]> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient.from('products').select('*').order('sku', { ascending: true })
    if (error) throw new Error(error.message)
    return (data && data.length > 0 ? data : SEED_PRODUCTS) as AdminProduct[]
  }
  return readProductsOrMergeSeed()
}

export async function updateProduct(
  productId: string,
  updates: Partial<Pick<AdminProduct, 'price' | 'stock' | 'status'>>
): Promise<AdminProduct[]> {
  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('products')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', productId)
    if (error) throw new Error(error.message)
    return getProducts()
  }

  const products = readProductsOrMergeSeed()
  const next = products.map((p) => {
    if (p.id !== productId) return p
    const merged = { ...p, ...updates }
    if (typeof updates.stock === 'number' && updates.stock <= 0 && !updates.status) {
      merged.status = 'out_of_stock'
    }
    return merged
  })
  writeStorage(STORAGE_KEYS.products, next)
  return next
}

// ─── Promo Codes ──────────────────────────────────────────────────────────────
export async function getPromos(): Promise<AdminPromo[]> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('promo_codes')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data || []).map((row) => ({
      id: row.id,
      code: row.code,
      discountPercent: row.discount_percent,
      active: row.active,
      createdAt: row.created_at,
    }))
  }
  return readOrSeed<AdminPromo>(STORAGE_KEYS.promos, SEED_PROMOS)
}

export async function validatePromo(rawCode: string): Promise<AdminPromo | null> {
  const code = rawCode.trim().toUpperCase()
  if (!code) return null
  const promos = await getPromos()
  return promos.find((p) => p.code.toUpperCase() === code && p.active) || null
}

export async function addPromo(input: {
  code: string
  discountPercent: number
  active: boolean
}): Promise<AdminPromo[]> {
  const cleanCode = input.code.trim().toUpperCase()
  const discountPercent = Math.min(90, Math.max(1, Math.round(input.discountPercent)))

  if (supabaseClient) {
    const { error } = await supabaseClient.from('promo_codes').insert({
      code: cleanCode,
      discount_percent: discountPercent,
      active: input.active,
    })
    if (error) throw new Error(error.message)
    return getPromos()
  }

  const promos = readOrSeed<AdminPromo>(STORAGE_KEYS.promos, SEED_PROMOS)
  if (promos.some((p) => p.code.toUpperCase() === cleanCode)) {
    throw new Error(`Promo code "${cleanCode}" already exists.`)
  }
  const newPromo: AdminPromo = {
    id: `promo-${Date.now()}`,
    code: cleanCode,
    discountPercent,
    active: input.active,
    createdAt: new Date().toISOString(),
  }
  const next = [newPromo, ...promos]
  writeStorage(STORAGE_KEYS.promos, next)
  return next
}

export async function togglePromo(id: string): Promise<AdminPromo[]> {
  if (supabaseClient) {
    const current = await getPromos()
    const target = current.find((p) => p.id === id)
    if (!target) return current
    const { error } = await supabaseClient
      .from('promo_codes')
      .update({ active: !target.active })
      .eq('id', id)
    if (error) throw new Error(error.message)
    return getPromos()
  }

  const promos = readOrSeed<AdminPromo>(STORAGE_KEYS.promos, SEED_PROMOS)
  const next = promos.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
  writeStorage(STORAGE_KEYS.promos, next)
  return next
}

export async function deletePromo(id: string): Promise<AdminPromo[]> {
  if (supabaseClient) {
    const { error } = await supabaseClient.from('promo_codes').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return getPromos()
  }

  const promos = readOrSeed<AdminPromo>(STORAGE_KEYS.promos, SEED_PROMOS)
  const next = promos.filter((p) => p.id !== id)
  writeStorage(STORAGE_KEYS.promos, next)
  return next
}

// ─── Customer Messages ────────────────────────────────────────────────────────
export async function getMessages(): Promise<AdminMessage[]> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      topic: row.topic,
      message: row.message,
      resolved: row.resolved,
      createdAt: row.created_at,
    }))
  }
  return readOrSeed<AdminMessage>(STORAGE_KEYS.messages, [])
}

export async function addMessage(input: {
  name: string
  email: string
  topic: string
  message: string
}): Promise<AdminMessage> {
  const newMsg: AdminMessage = {
    id: `msg-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim(),
    topic: input.topic.trim(),
    message: input.message.trim(),
    resolved: false,
    createdAt: new Date().toISOString(),
  }

  if (supabaseClient) {
    const { error } = await supabaseClient.from('contact_messages').insert({
      name: newMsg.name,
      email: newMsg.email,
      topic: newMsg.topic,
      message: newMsg.message,
      resolved: false,
    })
    if (error) throw new Error(error.message)
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key: 'messages' } }))
    return newMsg
  }

  const messages = readOrSeed<AdminMessage>(STORAGE_KEYS.messages, [])
  const next = [newMsg, ...messages]
  writeStorage(STORAGE_KEYS.messages, next)
  return newMsg
}

export async function toggleMessageResolved(id: string): Promise<AdminMessage[]> {
  if (supabaseClient) {
    const current = await getMessages()
    const target = current.find((m) => m.id === id)
    if (!target) return current
    const { error } = await supabaseClient
      .from('contact_messages')
      .update({ resolved: !target.resolved })
      .eq('id', id)
    if (error) throw new Error(error.message)
    return getMessages()
  }

  const messages = readOrSeed<AdminMessage>(STORAGE_KEYS.messages, [])
  const next = messages.map((m) => (m.id === id ? { ...m, resolved: !m.resolved } : m))
  writeStorage(STORAGE_KEYS.messages, next)
  return next
}

export async function deleteMessage(id: string): Promise<AdminMessage[]> {
  if (supabaseClient) {
    const { error } = await supabaseClient.from('contact_messages').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return getMessages()
  }

  const messages = readOrSeed<AdminMessage>(STORAGE_KEYS.messages, [])
  const next = messages.filter((m) => m.id !== id)
  writeStorage(STORAGE_KEYS.messages, next)
  return next
}

export const adminStore = {
  getStorageMode,
  isSupabaseMode,
  ensureDemoSeeded,
  getProductsSync,
  getAdminSession,
  isAdminAuthenticatedSync,
  signInAdmin,
  signOutAdmin,
  getOrders,
  getOrderById,
  findOrdersByQuery,
  recordUserOrderId,
  getUserRecentOrders,
  addOrder,
  updateOrderStatus,
  deleteOrder,
  normalizeOrderHistory,
  formatTrackingTimestamp,
  getProducts,
  updateProduct,
  getPromos,
  validatePromo,
  addPromo,
  togglePromo,
  deletePromo,
  getMessages,
  addMessage,
  toggleMessageResolved,
  deleteMessage,
}
