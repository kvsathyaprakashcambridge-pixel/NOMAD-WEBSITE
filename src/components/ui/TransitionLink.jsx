import { Link } from 'react-router-dom'

/**
 * Wraps react-router-dom <Link> for clean, non-blocking navigation
 * without a full-screen solid black transition blocker.
 */
export default function TransitionLink({ to, children, className, ...rest }) {
  return (
    <Link to={to} className={className} {...rest}>
      {children}
    </Link>
  )
}
