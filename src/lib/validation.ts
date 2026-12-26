export const INDIAN_STATES = [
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
] as const

const INDIAN_STATES_SET = new Set<string>(INDIAN_STATES)

export const SUPPORT_TOPICS = [
  'Product question',
  'Order & shipping support',
  'Warranty & repairs',
  'Partnership',
  'General enquiry',
] as const

const SUPPORT_TOPICS_SET = new Set<string>(SUPPORT_TOPICS)

export const CANCEL_REQUEST_REASONS = [
  'Changed my mind',
  'Ordered wrong bag / colour',
  'Wrong shipping address',
  'Delivery takes too long',
  'Other',
] as const

const CANCEL_REQUEST_REASONS_SET = new Set<string>(CANCEL_REQUEST_REASONS)

export function collapseSpaces(value: string): string {
  return String(value ?? '').trim().replace(/\s+/g, ' ')
}

export function sanitizeDigits(value: string, maxLength?: number): string {
  const digits = String(value ?? '').replace(/\D/g, '')
  return typeof maxLength === 'number' ? digits.slice(0, maxLength) : digits
}

export function sanitizePhoneInput(value: string): string {
  return String(value ?? '').replace(/[^0-9+\s-]/g, '').slice(0, 18)
}

export function normalizePhoneDigits(value: string): string {
  const stripped = String(value ?? '').replace(/[\s()-]/g, '')
  if (stripped.startsWith('+91')) return stripped.slice(3)
  if (stripped.startsWith('91') && stripped.length === 12) return stripped.slice(2)
  return stripped
}

export function focusFirstInvalid(containerSelector: string) {
  if (typeof document === 'undefined' || typeof requestAnimationFrame === 'undefined') return
  requestAnimationFrame(() => {
    const firstInvalid = document.querySelector(
      `${containerSelector} [aria-invalid="true"]`
    ) as HTMLElement | null
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstInvalid.focus({ preventScroll: true })
    }
  })
}

// ─── Field Validators (return '' when valid, or concise error message) ────────

const PERSON_NAME_RE = /^[A-Za-z][A-Za-z\s.'-]{1,59}$/
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/
const REPEATED_DIGIT_RE = /^(\d)\1{9}$/
const CITY_RE = /^[A-Za-z][A-Za-z\s-]{1,49}$/
const PIN_CODE_RE = /^[1-9]\d{5}$/
const UPI_RE = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/
const ORDER_ID_RE = /^NMD-\d{4}-\d{4,}$/i
const PROMO_CODE_RE = /^[A-Z0-9]{3,16}$/

export function validatePersonName(raw: string, label = 'Full name'): string {
  const clean = collapseSpaces(raw)
  if (!clean) return `${label} is required.`
  if (!PERSON_NAME_RE.test(clean)) {
    return `${label} must be 2–60 letters (spaces, dots, hyphens, and apostrophes only).`
  }
  return ''
}

export function validateEmail(raw: string): string {
  const clean = String(raw ?? '').trim().toLowerCase()
  if (!clean) return 'Email address is required.'
  if (/\s/.test(clean) || clean.includes('..') || !EMAIL_RE.test(clean)) {
    return 'Enter a valid email address (e.g. name@example.com).'
  }
  const [, domain = ''] = clean.split('@')
  if (domain.startsWith('.') || domain.startsWith('-') || domain.endsWith('-')) {
    return 'Enter a valid email address (e.g. name@example.com).'
  }
  return ''
}

export function validateIndianMobile(raw: string): string {
  const rawTrimmed = String(raw ?? '').trim()
  if (!rawTrimmed) return 'Phone number is required.'
  const normalized = normalizePhoneDigits(rawTrimmed)
  if (!INDIAN_MOBILE_RE.test(normalized)) {
    return 'Enter a valid 10-digit Indian mobile number starting with 6–9.'
  }
  if (REPEATED_DIGIT_RE.test(normalized)) {
    return 'Enter a valid Indian mobile number (cannot be all identical digits).'
  }
  return ''
}

export function validateStreetAddress(raw: string): string {
  const clean = collapseSpaces(raw)
  if (!clean) return 'Street address is required.'
  if (clean.length < 8 || clean.length > 160) {
    return 'Street address must be 8–160 characters.'
  }
  if (!/[A-Za-z0-9]/.test(clean) || !/[A-Za-z]{2,}/.test(clean) || clean.split(/\s+/).length < 2) {
    return 'Enter a complete street address (building, street, or area).'
  }
  return ''
}

export function validateCity(raw: string): string {
  const clean = collapseSpaces(raw)
  if (!clean) return 'City is required.'
  if (!CITY_RE.test(clean)) {
    return 'City must be 2–50 letters (spaces or hyphens only).'
  }
  return ''
}

export function validateIndianState(raw: string): string {
  const clean = String(raw ?? '').trim()
  if (!clean) return 'Please select a state.'
  if (!INDIAN_STATES_SET.has(clean)) return 'Please select a valid Indian state or UT.'
  return ''
}

export function validatePinCode(raw: string): string {
  const clean = String(raw ?? '').trim()
  if (!clean) return 'PIN code is required.'
  if (!PIN_CODE_RE.test(clean)) {
    return 'Enter a valid 6-digit Indian PIN code (cannot start with 0).'
  }
  return ''
}

export function validateUpiId(raw: string): string {
  const clean = String(raw ?? '').trim()
  if (!clean) return 'UPI ID is required.'
  if (/\s/.test(clean) || !UPI_RE.test(clean)) {
    return 'Enter a valid UPI ID (e.g., nomad@okaxis).'
  }
  return ''
}

export function validateCardNumber(raw: string): string {
  const digits = sanitizeDigits(raw)
  if (!digits) return 'Card number is required.'
  if (digits.length !== 16) return 'Enter a valid 16-digit card number.'
  return ''
}

export function validateCardExpiry(raw: string, now = new Date()): string {
  const clean = String(raw ?? '').trim()
  if (!clean) return 'Expiry date is required.'
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(clean)
  if (!match) return 'Enter a valid MM/YY expiry.'
  const expMonth = Number(match[1])
  const expYear = 2000 + Number(match[2])
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1
  if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
    return 'Card has expired. Enter a current or future MM/YY.'
  }
  return ''
}

export function validateCardCvv(raw: string): string {
  const clean = String(raw ?? '').trim()
  if (!clean) return 'CVV is required.'
  if (!/^\d{3}$/.test(clean)) return 'Enter a valid 3-digit CVV.'
  return ''
}

export function validateContactTopic(raw: string): string {
  const clean = String(raw ?? '').trim()
  if (!clean || !SUPPORT_TOPICS_SET.has(clean)) {
    return 'Please select a valid topic.'
  }
  return ''
}

export function validateContactMessage(raw: string): string {
  const clean = String(raw ?? '').trim()
  if (!clean) return 'Message is required.'
  if (clean.length < 10) return 'Message must be at least 10 characters.'
  if (clean.length > 1000) return 'Message cannot exceed 1000 characters.'
  return ''
}

export function validateTrackQuery(raw: string): string {
  const clean = String(raw ?? '').trim()
  if (!clean) {
    return 'Enter a valid Order ID (e.g. NMD-2026-2952) or Email address.'
  }
  if (ORDER_ID_RE.test(clean)) return ''
  if (!validateEmail(clean)) return ''
  return 'Enter a valid Order ID (e.g. NMD-2026-2952) or Email address.'
}

export function validateCancelRequestReason(reason: string): string {
  const clean = String(reason ?? '').trim()
  if (!clean || !CANCEL_REQUEST_REASONS_SET.has(clean)) {
    return 'Please select a cancellation reason.'
  }
  return ''
}

export function validateCancelRequestNote(reason: string, note: string): string {
  const cleanNote = collapseSpaces(note)
  if (reason === 'Other' && cleanNote.length < 5) {
    return 'Please share a brief reason (at least 5 characters) when selecting Other.'
  }
  if (cleanNote.length > 240) {
    return 'Note cannot exceed 240 characters.'
  }
  return ''
}

export function validateProductPrice(raw: string | number): string {
  const clean = String(raw ?? '').trim()
  if (!clean || !/^\d+$/.test(clean)) {
    return 'Price must be a whole number between ₹100 and ₹99,999.'
  }
  const value = Number(clean)
  if (value < 100 || value > 99999) {
    return 'Price must be between ₹100 and ₹99,999.'
  }
  return ''
}

export function validateProductStock(raw: string | number): string {
  const clean = String(raw ?? '').trim()
  if (!clean || !/^\d+$/.test(clean)) {
    return 'Stock count must be a whole number between 0 and 9,999.'
  }
  const value = Number(clean)
  if (value < 0 || value > 9999) {
    return 'Stock count must be between 0 and 9,999.'
  }
  return ''
}

export function validatePromoCodeInput(raw: string, existingCodes: string[] = []): string {
  const clean = String(raw ?? '').trim().toUpperCase()
  if (!clean) return 'Promo code is required.'
  if (!PROMO_CODE_RE.test(clean)) {
    return 'Promo code must be 3–16 uppercase letters or numbers.'
  }
  if (existingCodes.some((c) => c.trim().toUpperCase() === clean)) {
    return `Promo code "${clean}" already exists.`
  }
  return ''
}

export function validatePromoDiscountInput(raw: string | number): string {
  const clean = String(raw ?? '').trim()
  if (!clean || !/^\d+$/.test(clean)) {
    return 'Discount must be a whole number between 1% and 90%.'
  }
  const value = Number(clean)
  if (value < 1 || value > 90) {
    return 'Discount must be between 1% and 90%.'
  }
  return ''
}
