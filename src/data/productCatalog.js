import arcImg from '../assets/replace arc.webp'
import vectorImg from '../assets/replace vector.webp'
import ridgeImg from '../assets/replace ridge.webp'
import { X1_VARIANTS } from './x1-variants'

export const PRODUCT_CATALOG = [
  { slug: 'arc', name: 'NOMAD ARC', img: arcImg },
  { slug: 'vector', name: 'NOMAD VECTOR', img: vectorImg },
  { slug: 'ridge', name: 'NOMAD RIDGE', img: ridgeImg },
  ...X1_VARIANTS.map((variant) => ({
    slug: variant.id,
    name: variant.name,
    img: variant.img,
  })),
]

const PRODUCT_BY_KEY = new Map()
for (const entry of PRODUCT_CATALOG) {
  const slugKey = entry.slug.toLowerCase()
  const nameKey = entry.name.toLowerCase()
  PRODUCT_BY_KEY.set(slugKey, entry)
  PRODUCT_BY_KEY.set(nameKey, entry)
  PRODUCT_BY_KEY.set(`nomad ${slugKey}`, entry)
  PRODUCT_BY_KEY.set(nameKey.replace(/^nomad\s+/, ''), entry)
}

export function resolveCatalogProduct(item) {
  if (!item || typeof item !== 'object') return null

  const candidates = [item.slug, item.id, item.name]
    .filter((value) => typeof value === 'string' && value.trim())
    .map((value) => value.trim().toLowerCase())

  for (const key of candidates) {
    const exact = PRODUCT_BY_KEY.get(key)
    if (exact) return exact
  }

  for (const key of candidates) {
    for (const entry of PRODUCT_CATALOG) {
      const slug = entry.slug.toLowerCase()
      if (key === slug || key.endsWith(` ${slug}`) || key.endsWith(`-${slug}`)) {
        return entry
      }
    }
  }

  return null
}

export function normalizeCartItem(item) {
  if (!item || typeof item !== 'object') return item
  const matched = resolveCatalogProduct(item)
  if (!matched) {
    return {
      ...item,
      addedAt: typeof item.addedAt === 'number' ? item.addedAt : Date.now(),
    }
  }
  return {
    ...item,
    slug: matched.slug,
    name: matched.name,
    img: matched.img,
    addedAt: typeof item.addedAt === 'number' ? item.addedAt : Date.now(),
  }
}
