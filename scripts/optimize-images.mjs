import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SRC_DIR = path.join(ROOT, 'src')
const ASSETS_DIR = path.join(SRC_DIR, 'assets')
const MANIFEST_PATH = path.join(__dirname, '.image-opt-manifest.json')

const HERO_FILES = new Set(['REPLACE-HERO.webp', 'founder replace.webp'])

function collectImportedAssetNames(dir, out = new Set()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'assets') continue
      collectImportedAssetNames(fullPath, out)
      continue
    }
    if (!/\.(jsx?|tsx?|css|html)$/i.test(entry.name)) continue
    const content = fs.readFileSync(fullPath, 'utf8')
    const regex = /assets\/([^'"`)\n]+?\.(?:webp|png|jpe?g))/gi
    let match
    while ((match = regex.exec(content)) !== null) {
      out.add(path.basename(match[1]))
    }
  }
  return out
}

function getProfile(filename) {
  if (HERO_FILES.has(filename)) {
    return { kind: 'hero', maxWidth: 1000, maxBytes: 79 * 1024, qualities: [80, 78, 74] }
  }
  if (/-480\.webp$/i.test(filename)) {
    return { kind: 'thumb-480', maxWidth: 480, maxBytes: 28 * 1024, qualities: [78, 74] }
  }
  if (/nomad-eye-logo\.png$/i.test(filename)) {
    return { kind: 'icon', maxWidth: 128, maxBytes: 20 * 1024 }
  }
  if (/\.png$/i.test(filename)) {
    return { kind: 'png-fallback', maxWidth: 600, maxBytes: 40 * 1024 }
  }
  return { kind: 'card', maxWidth: 700, maxBytes: 39.5 * 1024, qualities: [80, 76, 72, 68] }
}

async function encodeWebpWithinBudget(inputBuf, width, qualities, maxBytes, preserveAlpha) {
  let best = null
  for (const q of qualities) {
    const out = await sharp(inputBuf)
      .resize({ width, withoutEnlargement: true })
      .webp({
        quality: q,
        alphaQuality: preserveAlpha ? Math.min(95, q + 14) : 85,
        effort: 6,
      })
      .toBuffer()
    best = out
    if (out.length <= maxBytes) break
  }
  return best
}

async function main() {
  const usedNames = collectImportedAssetNames(SRC_DIR)
  const htmlContent = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  const htmlMatch = htmlContent.match(/assets\/([^'"`]+?\.(?:webp|png|jpe?g))/gi) || []
  for (const hit of htmlMatch) usedNames.add(path.basename(hit))

  let manifest = {}
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    } catch {
      manifest = {}
    }
  }

  let changedCount = 0
  let totalSaved = 0

  for (const name of [...usedNames].sort()) {
    const filePath = path.join(ASSETS_DIR, name)
    if (!fs.existsSync(filePath)) continue

    const stat = fs.statSync(filePath)
    const prev = manifest[name]
    const profile = getProfile(name)

    // Fast path: unchanged file already checked and within dimension limits
    if (prev && prev.size === stat.size && prev.maxWidth === profile.maxWidth) {
      continue
    }

    const inputBuf = fs.readFileSync(filePath)
    const meta = await sharp(inputBuf).metadata()
    const needsResize = (meta.width || 0) > profile.maxWidth
    const needsShrink = stat.size > profile.maxBytes

    if (!needsResize && !needsShrink) {
      manifest[name] = { size: stat.size, width: meta.width, height: meta.height, maxWidth: profile.maxWidth }
      continue
    }

    let outputBuf
    if (profile.kind === 'icon' || profile.kind === 'png-fallback') {
      outputBuf = await sharp(inputBuf)
        .resize({ width: profile.maxWidth, withoutEnlargement: true })
        .png({ compressionLevel: 9, palette: true, quality: 80 })
        .toBuffer()
    } else {
      const targetWidth = Math.min(meta.width || profile.maxWidth, profile.maxWidth)
      outputBuf = await encodeWebpWithinBudget(
        inputBuf,
        targetWidth,
        profile.qualities,
        profile.maxBytes,
        Boolean(meta.hasAlpha)
      )
    }

    // Only write if we actually reduced size or dimensions cleanly
    if (outputBuf && (needsResize || outputBuf.length < stat.size)) {
      fs.writeFileSync(filePath, outputBuf)
      const outMeta = await sharp(outputBuf).metadata()
      totalSaved += stat.size - outputBuf.length
      changedCount += 1
      manifest[name] = {
        size: outputBuf.length,
        width: outMeta.width,
        height: outMeta.height,
        maxWidth: profile.maxWidth,
      }
      console.log(
        `[optimize-images] ${name}: ${(stat.size / 1024).toFixed(1)} KB (${meta.width}x${meta.height}) -> ${(outputBuf.length / 1024).toFixed(1)} KB (${outMeta.width}x${outMeta.height})`
      )
    } else {
      manifest[name] = { size: stat.size, width: meta.width, height: meta.height, maxWidth: profile.maxWidth }
    }
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2))
  if (changedCount > 0) {
    console.log(
      `[optimize-images] Optimized ${changedCount} asset(s), saved ${(totalSaved / 1024).toFixed(1)} KB total.`
    )
  }
}

main().catch((err) => {
  console.error('[optimize-images] Failed:', err)
  process.exit(1)
})
