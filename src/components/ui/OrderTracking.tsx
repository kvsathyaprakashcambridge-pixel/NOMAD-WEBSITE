import { AlertCircle, Check } from 'lucide-react'

export interface OrderTrackingStep {
  name: string
  timestamp: string
  isCompleted: boolean
  isCurrent?: boolean
}

export interface OrderTrackingCancelled {
  timestamp: string
  reason?: string
}

export interface OrderTrackingProps {
  steps: OrderTrackingStep[]
  cancelled?: OrderTrackingCancelled
  className?: string
}

export default function OrderTracking({
  steps,
  cancelled,
  className = '',
}: OrderTrackingProps) {
  return (
    <section
      className={`order-tracking-card${className ? ` ${className}` : ''}`}
      aria-label="Order milestone timeline"
    >
      <div className="order-tracking-card-head">
        <span className="order-tracking-kicker">Shipment Timeline</span>
        <h2 className="order-tracking-title">Order Tracking</h2>
      </div>

      {cancelled && (
        <div className="order-tracking-cancelled-banner" role="status">
          <div className="order-tracking-cancelled-icon" aria-hidden="true">
            <AlertCircle size={18} strokeWidth={2.2} />
          </div>
          <div className="order-tracking-cancelled-copy">
            <div className="order-tracking-cancelled-top">
              <strong>Order Cancelled</strong>
              <span className="order-tracking-cancelled-time">{cancelled.timestamp}</span>
            </div>
            {cancelled.reason && (
              <p className="order-tracking-cancelled-reason">
                Reason: {cancelled.reason}
              </p>
            )}
          </div>
        </div>
      )}

      <ol className="order-tracking-list">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1
          const isCurrent = Boolean(step.isCurrent) && !cancelled
          const isCompleted = Boolean(step.isCompleted)
          const nextStep = steps[index + 1]
          const isSegmentCompleted =
            isCompleted && Boolean(nextStep?.isCompleted || (nextStep?.isCurrent && !cancelled))

          const stateClass = isCurrent
            ? 'is-current'
            : isCompleted
              ? 'is-completed'
              : 'is-pending'

          return (
            <li key={step.name} className={`order-tracking-step ${stateClass}`}>
              <div className="order-tracking-rail" aria-hidden="true">
                <span className={`order-tracking-node ${stateClass}`}>
                  {isCompleted && !isCurrent ? (
                    <Check size={14} strokeWidth={2.6} />
                  ) : isCurrent ? (
                    <span className="order-tracking-pulse-dot" />
                  ) : (
                    <span className="order-tracking-hollow-dot" />
                  )}
                </span>

                {!isLast && (
                  <span
                    className={`order-tracking-connector${
                      isSegmentCompleted ? ' is-completed' : ' is-pending'
                    }`}
                  />
                )}
              </div>

              <div className="order-tracking-content">
                <span className="order-tracking-step-name">{step.name}</span>
                <span className="order-tracking-step-time">{step.timestamp}</span>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
