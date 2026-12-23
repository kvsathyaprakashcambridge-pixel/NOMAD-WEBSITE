import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'

const NUM_PARTICLES = 1500
const TILT_X = (12 * Math.PI) / 180

const UPPER_PALETTE = [
  [232, 106, 31], // #E86A1F
  [200, 90, 23],  // #C85A17
  [245, 158, 11], // #F59E0B
]

const EQUATOR_PALETTE = [
  [148, 163, 184], // #94A3B8
  [226, 232, 240], // #E2E8F0
  [214, 122, 62],  // muted warm orange
]

const LOWER_PALETTE = [
  [37, 99, 235],  // #2563EB
  [59, 130, 246], // #3B82F6
  [29, 78, 216],  // #1D4ED8
]

function lerp(a, b, t) {
  return a + (b - a) * t
}

// Deterministic pseudo-random helper in [0, 1) so particle distribution is stable across renders
function seededHash(index) {
  const x = Math.sin(index * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function getDualHemisphereColor(y, index) {
  const variant = Math.floor(seededHash(index + 7) * 3)
  const upper = UPPER_PALETTE[variant]
  const equator = EQUATOR_PALETTE[variant]
  const lower = LOWER_PALETTE[variant]

  // Map y in [-1, 1] across upper (y < 0), equator (y ~ 0), and lower (y > 0)
  if (y < -0.18) {
    const iceChance = seededHash(index + 19)
    if (iceChance > 0.94) return [244, 241, 233]
    return upper
  }
  if (y < 0) {
    const t = (y + 0.18) / 0.18 // 0 -> upper, 1 -> equator
    return [
      Math.round(lerp(upper[0], equator[0], t)),
      Math.round(lerp(upper[1], equator[1], t)),
      Math.round(lerp(upper[2], equator[2], t)),
    ]
  }
  if (y <= 0.18) {
    const t = y / 0.18 // 0 -> equator, 1 -> lower
    return [
      Math.round(lerp(equator[0], lower[0], t)),
      Math.round(lerp(equator[1], lower[1], t)),
      Math.round(lerp(equator[2], lower[2], t)),
    ]
  }
  const iceChance = seededHash(index + 31)
  if (iceChance > 0.95) return [226, 232, 240]
  return lower
}

// Precompute 1,500 Fibonacci sphere micro-particles with slight organic jitter
const BASE_POINTS = Array.from({ length: NUM_PARTICLES }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / NUM_PARTICLES)
  const theta = Math.PI * (1 + Math.sqrt(5)) * i
  const jitterTheta = (seededHash(i * 3 + 1) - 0.5) * 0.08
  const jitterPhi = (seededHash(i * 3 + 2) - 0.5) * 0.05
  const radialScale = 0.965 + seededHash(i * 3 + 3) * 0.055

  const p = phi + jitterPhi
  const th = theta + jitterTheta
  const x = Math.sin(p) * Math.cos(th) * radialScale
  const y = -Math.cos(p) * radialScale // negative y = top hemisphere of screen
  const z = Math.sin(p) * Math.sin(th) * radialScale

  const [r, g, b] = getDualHemisphereColor(y, i)
  return { x, y, z, r, g, b }
})

/**
 * High-density 3D rotating micro-particle sphere inside a 3-layer concentric bezel.
 * status: 'idle' | 'typing' | 'error' | 'success'
 */
export default function ParticleSphereAvatar({ status = 'idle' }) {
  const canvasRef = useRef(null)
  const statusRef = useRef(status)
  statusRef.current = status

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let displaySize = canvas.clientWidth || 138
    const syncCanvasResolution = () => {
      const nextSize = canvas.clientWidth || 138
      displaySize = nextSize
      const dpr = window.devicePixelRatio || 1
      const targetW = Math.round(nextSize * dpr)
      const targetH = Math.round(nextSize * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncCanvasResolution()
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncCanvasResolution)
        : null
    resizeObserver?.observe(canvas)

    const cosTilt = Math.cos(TILT_X)
    const sinTilt = Math.sin(TILT_X)

    let angleY = 0
    let speed = 0.0045
    let errorMix = 0
    let successMix = 0
    let rafId = 0

    const projected = new Array(NUM_PARTICLES)

    const render = () => {
      const curr = statusRef.current
      const targetSpeed =
        curr === 'typing'
          ? 0.0155
          : curr === 'error'
            ? 0.02
            : curr === 'success'
              ? 0.009
              : 0.0045

      speed += (targetSpeed - speed) * 0.08
      angleY += speed

      errorMix += ((curr === 'error' ? 1 : 0) - errorMix) * 0.16
      successMix += ((curr === 'success' ? 1 : 0) - successMix) * 0.12

      const size = displaySize
      const cx = size / 2
      const cy = size / 2
      const sphereRadius = size * 0.415

      ctx.clearRect(0, 0, size, size)

      const cosY = Math.cos(angleY)
      const sinY = Math.sin(angleY)

      for (let i = 0; i < NUM_PARTICLES; i++) {
        const p = BASE_POINTS[i]
        // Y-axis rotation
        const rx = p.x * cosY - p.z * sinY
        const rz = p.z * cosY + p.x * sinY
        // Slight ~12° X-axis tilt
        const ry = p.y * cosTilt - rz * sinTilt
        const z2 = rz * cosTilt + p.y * sinTilt

        const perspective = 3.2 / (3.2 - z2)
        const sx = cx + rx * sphereRadius * perspective
        const sy = cy + ry * sphereRadius * perspective

        // Back hemisphere (z < 0): 0.15..0.35 alpha; Front hemisphere (z >= 0): 0.65..1.0 alpha
        const alpha =
          z2 < 0
            ? 0.15 + Math.max(0, 1 + z2) * 0.2
            : 0.65 + Math.min(1, z2) * 0.35

        // Micro-particle size strictly between 1.0px and 1.8px scaled with Z-depth
        const depthNorm = Math.max(0, Math.min(1, (z2 + 1) * 0.5))
        const dotSize = 1.0 + depthNorm * 0.8

        projected[i] = {
          sx,
          sy,
          z: z2,
          alpha,
          dotSize,
          r: p.r,
          g: p.g,
          b: p.b,
        }
      }

      projected.sort((a, b) => a.z - b.z)

      for (let i = 0; i < NUM_PARTICLES; i++) {
        const pt = projected[i]
        let r = pt.r
        let g = pt.g
        let b = pt.b

        if (errorMix > 0.01) {
          r = Math.round(lerp(r, 239, errorMix))
          g = Math.round(lerp(g, 68, errorMix))
          b = Math.round(lerp(b, 68, errorMix))
        }
        if (successMix > 0.01) {
          r = Math.round(lerp(r, 16, successMix))
          g = Math.round(lerp(g, 185, successMix))
          b = Math.round(lerp(b, 129, successMix))
        }

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${pt.alpha.toFixed(3)})`
        ctx.fillRect(
          pt.sx - pt.dotSize * 0.5,
          pt.sy - pt.dotSize * 0.5,
          pt.dotSize,
          pt.dotSize
        )
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
    }
  }, [])

  return (
    <motion.div
      className="login-orb-shell"
      aria-hidden="true"
      animate={
        status === 'error'
          ? { scale: [1, 1.04, 0.98, 1] }
          : { scale: 1 }
      }
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Ring 1: Outermost housing (176px circle, subtle rim, zero blur glow) */}
      <div className="login-orb-outer">
        {/* Ring 2: Middle dashed counter-rotating ring (inset 8px) */}
        <svg
          className="login-orb-dashed"
          viewBox="0 0 160 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="80"
            cy="80"
            r="79"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        </svg>

        {/* Ring 3: Inner hairline ring (inset 16px) framing the clipped canvas */}
        <div
          className={`login-orb-inner${
            status === 'error'
              ? ' is-error'
              : status === 'success'
                ? ' is-success'
                : ''
          }`}
        >
          <div className="login-orb-canvas-clip">
            <canvas ref={canvasRef} className="login-orb-canvas" />
          </div>

          <AnimatePresence>
            {status === 'success' && (
              <motion.div
                className="login-orb-check"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <Check size={34} strokeWidth={2.75} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
