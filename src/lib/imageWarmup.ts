import modeCreatorImg from '../assets/mode-creator.webp'
import modeEscapeImg from '../assets/mode-escape.webp'
import backViewImg from '../assets/nomad-x1-back-view.webp'
import interiorViewImg from '../assets/nomad-x1-interior-view.webp'
import arcImg from '../assets/replace arc.webp'
import vectorImg from '../assets/replace vector.webp'
import ridgeImg from '../assets/replace ridge.webp'
import x1FrontImg from '../assets/nomad-x1 front first.webp'
import arcFrontViewImg from '../assets/FONT VIEW.webp'

const WARMUP_URLS = [
  backViewImg,
  interiorViewImg,
  modeCreatorImg,
  modeEscapeImg,
  arcImg,
  vectorImg,
  ridgeImg,
  x1FrontImg,
  arcFrontViewImg,
]

let scheduled = false
const warmedUrls = new Set<string>()

function warmUrl(url: string) {
  if (!url || warmedUrls.has(url)) return
  warmedUrls.add(url)
  const img = new Image()
  img.decoding = 'async'
  img.src = url
}

function shouldSkipWarmup(): boolean {
  if (typeof navigator === 'undefined') return true
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
  }).connection
  if (!conn) return false
  if (conn.saveData) return true
  return conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g'
}

function runIdleWarmup() {
  if (shouldSkipWarmup()) return
  const queue = [...WARMUP_URLS]
  const idleFn = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }
  ).requestIdleCallback

  const step = () => {
    const batch = queue.splice(0, 3)
    batch.forEach(warmUrl)
    if (queue.length > 0) {
      if (idleFn) {
        idleFn(step, { timeout: 2500 })
      } else {
        globalThis.setTimeout(step, 350)
      }
    }
  }

  if (idleFn) {
    idleFn(step, { timeout: 3000 })
  } else {
    globalThis.setTimeout(step, 1500)
  }
}

export function scheduleImageWarmup(): void {
  if (scheduled || typeof window === 'undefined') return
  scheduled = true

  if (document.readyState === 'complete') {
    runIdleWarmup()
  } else {
    window.addEventListener('load', runIdleWarmup, { once: true })
  }
}
