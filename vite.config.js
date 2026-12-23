import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function heroPreloadPlugin() {
  return {
    name: 'nomad-hero-preload',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        let heroHref = '/src/assets/REPLACE-HERO.webp'
        if (ctx && ctx.bundle) {
          const heroAsset = Object.values(ctx.bundle).find(
            (chunk) =>
              chunk.type === 'asset' &&
              /REPLACE-HERO.*\.webp$/i.test(chunk.fileName || '')
          )
          if (heroAsset && heroAsset.fileName) {
            heroHref = `/${heroAsset.fileName}`
          }
        }
        return [
          {
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'image',
              type: 'image/webp',
              href: heroHref,
              fetchpriority: 'high',
            },
            injectTo: 'head',
          },
        ]
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), heroPreloadPlugin()],
})
