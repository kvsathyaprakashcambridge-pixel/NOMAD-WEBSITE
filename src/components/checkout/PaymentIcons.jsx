export function PaymentProviderIcon({ method, compact = false }) {
  const sizeClass = compact ? 'checkout-icon--compact' : 'checkout-icon--badge'

  if (method === 'upi') {
    return (
      <span className={`checkout-provider-icon ${sizeClass}`} aria-hidden="true">
        <svg viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="0.5" y="0.5" width="47" height="31" rx="6" fill="#F8F7F3" stroke="rgba(17,19,18,0.1)" />
          <path d="M18.5 8L12.5 24H16.2L22.2 8H18.5Z" fill="#097939" />
          <path d="M23.5 8L17.5 24H21.2L27.2 8H23.5Z" fill="#ED752E" />
          <text x="27" y="19.5" fill="#111312" fontFamily="Manrope, Arial, sans-serif" fontSize="8" fontWeight="800" letterSpacing="0.02em">UPI</text>
        </svg>
      </span>
    )
  }

  if (method === 'card') {
    return (
      <span className={`checkout-provider-icon ${sizeClass}`} aria-hidden="true">
        <svg viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="0.5" y="0.5" width="47" height="31" rx="6" fill="#F8F7F3" stroke="rgba(17,19,18,0.1)" />
          <circle cx="19" cy="16" r="7" fill="#EB001B" fillOpacity="0.9" />
          <circle cx="29" cy="16" r="7" fill="#F79E1B" fillOpacity="0.9" />
          <path d="M24 10.6C25.55 11.88 26.5 13.82 26.5 16C26.5 18.18 25.55 20.12 24 21.4C22.45 20.12 21.5 18.18 21.5 16C21.5 13.82 22.45 11.88 24 10.6Z" fill="#FF5F00" />
        </svg>
      </span>
    )
  }

  if (method === 'netbanking') {
    return (
      <span className={`checkout-provider-icon ${sizeClass}`} aria-hidden="true">
        <svg viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="0.5" y="0.5" width="47" height="31" rx="6" fill="#F8F7F3" stroke="rgba(17,19,18,0.1)" />
          <path d="M24 7L14 12.2H34L24 7Z" stroke="#111312" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16.5 14.5V21.5M21.5 14.5V21.5M26.5 14.5V21.5M31.5 14.5V21.5" stroke="#111312" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M13.5 23.5H34.5" stroke="#c55d2d" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
    )
  }

  return (
    <span className={`checkout-provider-icon ${sizeClass}`} aria-hidden="true">
      <svg viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="0.5" y="0.5" width="47" height="31" rx="6" fill="#F8F7F3" stroke="rgba(17,19,18,0.1)" />
        <rect x="13" y="9" width="22" height="14" rx="2.5" stroke="#111312" strokeWidth="1.5" />
        <path d="M21 12.5H27M21 15H25.5C26.3 15 26.8 14.4 26.8 13.75C26.8 13.1 26.3 12.5 25.5 12.5M22.5 15L26.5 19.5" stroke="#c55d2d" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
