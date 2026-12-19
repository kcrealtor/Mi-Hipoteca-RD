import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
const outDir = path.join(root, 'public', 'icons')

function iconSvg({ maskable = false } = {}) {
  const pad = maskable ? 96 : 48
  const size = 512
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${maskable ? 0 : 96}" fill="#FAF6F0"/>
  <rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}" rx="72" fill="#141414"/>
  <path d="M156 292 L256 196 L356 292" fill="none" stroke="#C5A059" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M186 286 V356 H326 V286" fill="none" stroke="#C5A059" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="232" y="308" width="48" height="48" rx="6" fill="#C5A059"/>
  <text x="256" y="168" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="#F3ECE1">MH</text>
</svg>`
}

async function writePng(svg, file, size) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(outDir, file))
}

await mkdir(outDir, { recursive: true })
const standard = iconSvg()
const maskable = iconSvg({ maskable: true })

await writePng(standard, 'icon-192.png', 192)
await writePng(standard, 'icon-512.png', 512)
await writePng(maskable, 'icon-512-maskable.png', 512)
await writePng(standard, 'apple-touch-icon.png', 180)
await sharp(Buffer.from(standard)).resize(32, 32).png().toFile(path.join(root, 'public', 'favicon-32.png'))

console.log('Generated PWA icons in public/icons')
