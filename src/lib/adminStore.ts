import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type OrderStatus = 'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled'
export type ProductStatus = 'active' | 'out_of_stock'
export type StorageMode = 'demo' | 'supabase'

export interface OrderItem {
  id: string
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
} as const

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

const SEED_ORDERS: AdminOrder[] = [
  {
    orderId: 'NMD-2026-1044',
    transactionRef: 'TXN-9K4M2P7Q',
    placedAt: '23 Dec 2026, 11:20 am',
    createdAt: '2026-12-23T05:50:00.000Z',
    paymentMethod: 'Cash on Delivery (Pay at delivery)',
    shipping: {
      fullName: 'Meera Kulkarni',
      email: 'meera.kulkarni@example.in',
      phone: '9820411290',
      address: '14 Lane 6, Koregaon Park',
      city: 'Pune',
      state: 'Maharashtra',
      pinCode: '411001',
    },
    items: [
      { id: 'NOMAD ARC', name: 'NOMAD ARC', variant: 'Sandstone', quantity: 2, unitPrice: 3999, lineTotal: 7998 },
    ],
    subtotal: 7998,
    discount: 0,
    promoCode: null,
    grandTotal: 7998,
    status: 'Processing',
  },
  {
    orderId: 'NMD-2026-1043',
    transactionRef: 'TXN-5H8R3L1N',
    placedAt: '22 Dec 2026, 4:05 pm',
    createdAt: '2026-12-22T10:35:00.000Z',
    paymentMethod: 'Netbanking (HDFC Bank)',
    shipping: {
      fullName: 'Kabir Verma',
      email: 'kabir.verma@studio.in',
      phone: '9811245780',
      address: 'B-42 Greater Kailash I',
      city: 'New Delhi',
      state: 'Delhi',
      pinCode: '110048',
    },
    items: [
      { id: 'NOMAD RIDGE', name: 'NOMAD RIDGE', variant: 'Moss', quantity: 1, unitPrice: 6299, lineTotal: 6299 },
    ],
    subtotal: 6299,
    discount: 0,
    promoCode: null,
    grandTotal: 6299,
    status: 'Packed',
  },
  {
    orderId: 'NMD-2026-1042',
    transactionRef: 'TXN-7V2W9C4X',
    placedAt: '21 Dec 2026, 1:42 pm',
    createdAt: '2026-12-21T08:12:00.000Z',
    paymentMethod: 'Card (•••• 4821)',
    shipping: {
      fullName: 'Diya Nair',
      email: 'diya.nair@techmail.in',
      phone: '9945033812',
      address: '28 12th Main Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560038',
    },
    items: [
      { id: 'NOMAD VECTOR', name: 'NOMAD VECTOR', variant: 'Midnight', quantity: 1, unitPrice: 5499, lineTotal: 5499 },
    ],
    subtotal: 5499,
    discount: 0,
    promoCode: null,
    grandTotal: 5499,
    status: 'Shipped',
  },
  {
    orderId: 'NMD-2026-1041',
    transactionRef: 'TXN-3D6J8T2B',
    placedAt: '19 Dec 2026, 6:18 pm',
    createdAt: '2026-12-19T12:48:00.000Z',
    paymentMethod: 'UPI (Google Pay · aarav@okaxis)',
    shipping: {
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@example.com',
      phone: '9876543210',
      address: '402 Sea Breeze, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400050',
    },
    items: [
      { id: 'NOMAD X1', name: 'NOMAD X1', variant: 'Obsidian Black', quantity: 1, unitPrice: 8999, lineTotal: 8999 },
    ],
    subtotal: 8999,
    discount: 900,
    promoCode: 'NOMAD10',
    grandTotal: 8099,
    status: 'Delivered',
  },
]

const SEED_MESSAGES: AdminMessage[] = [
  {
    id: 'msg-101',
    name: 'Rohan Mehta',
    email: 'rohan@mehtastudio.in',
    topic: 'Product question',
    message: 'Does the NOMAD VECTOR laptop sleeve accommodate a 16-inch MacBook Pro along with a compact USB-C GaN charger?',
    resolved: false,
    createdAt: '2026-12-23T06:45:00.000Z',
  },
  {
    id: 'msg-102',
    name: 'Ananya Iyer',
    email: 'ananya.iyer@designlab.co',
    topic: 'Order & shipping support',
    message: 'Checking estimated dispatch timelines for Indiranagar, Bengaluru deliveries ahead of the weekend.',
    resolved: true,
    createdAt: '2026-12-21T11:15:00.000Z',
  },
]

// ─── LocalStorage Helpers ─────────────────────────────────────────────────────
function readOrSeed<T>(key: string, seed: T[]): T[] {
  try {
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
  readOrSeed(STORAGE_KEYS.orders, SEED_ORDERS)
  readProductsOrMergeSeed()
  readOrSeed(STORAGE_KEYS.promos, SEED_PROMOS)
  readOrSeed(STORAGE_KEYS.messages, SEED_MESSAGES)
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
  if (cleanEmail === 'admin@nomadcarry.com' && password === 'nomad2026') {
    ensureDemoSeeded()
    const session: AdminSession = {
      email: cleanEmail,
      mode: 'demo',
      signedInAt: new Date().toISOString(),
    }
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session))
    window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { session } }))
    return session
  }

  throw new Error('Invalid credentials. Use admin@nomadcarry.com / nomad2026')
}

export async function signOutAdmin(): Promise<void> {
  if (supabaseClient) {
    await supabaseClient.auth.signOut()
  }
  localStorage.removeItem(STORAGE_KEYS.session)
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { session: null } }))
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export async function getOrders(): Promise<AdminOrder[]> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data || []).map((row) => ({
      orderId: row.order_id,
      transactionRef: row.transaction_ref,
      placedAt: row.placed_at || new Date(row.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
      createdAt: row.created_at,
      paymentMethod: row.payment_method,
      shipping: row.shipping_address,
      items: row.items || [],
      subtotal: row.subtotal,
      discount: row.discount,
      promoCode: row.promo_code,
      grandTotal: row.grand_total,
      status: row.status,
    }))
  }
  return readOrSeed<AdminOrder>(STORAGE_KEYS.orders, SEED_ORDERS)
}

export async function addOrder(
  order: Omit<AdminOrder, 'status' | 'createdAt'> & { status?: OrderStatus; createdAt?: string }
): Promise<AdminOrder> {
  const fullOrder: AdminOrder = {
    ...order,
    status: order.status || 'Processing',
    createdAt: order.createdAt || new Date().toISOString(),
  }

  if (supabaseClient) {
    const { error } = await supabaseClient.from('orders').insert({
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
    })
    if (error) throw new Error(error.message)
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key: 'orders' } }))
    return fullOrder
  }

  const orders = readOrSeed<AdminOrder>(STORAGE_KEYS.orders, SEED_ORDERS)
  const next = [fullOrder, ...orders]
  writeStorage(STORAGE_KEYS.orders, next)
  return fullOrder
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<AdminOrder[]> {
  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('orders')
      .update({ status })
      .eq('order_id', orderId)
    if (error) throw new Error(error.message)
    return getOrders()
  }

  const orders = readOrSeed<AdminOrder>(STORAGE_KEYS.orders, SEED_ORDERS)
  const next = orders.map((o) => (o.orderId === orderId ? { ...o, status } : o))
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
  return readOrSeed<AdminMessage>(STORAGE_KEYS.messages, SEED_MESSAGES)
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

  const messages = readOrSeed<AdminMessage>(STORAGE_KEYS.messages, SEED_MESSAGES)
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

  const messages = readOrSeed<AdminMessage>(STORAGE_KEYS.messages, SEED_MESSAGES)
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

  const messages = readOrSeed<AdminMessage>(STORAGE_KEYS.messages, SEED_MESSAGES)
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
  addOrder,
  updateOrderStatus,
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
