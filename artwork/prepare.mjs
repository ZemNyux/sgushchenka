import sharp from 'sharp'
import { readdir, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('.', import.meta.url))
const dest = fileURLToPath(new URL('../public/images/', import.meta.url))
await mkdir(dest, { recursive: true })
for (const name of await readdir(root)) {
  if (!name.endsWith('.png') || name === 'label.png') continue
  const img = sharp(root + name)
  const target = dest + name.replace('.png', '.webp')
  const label = name.startsWith('label')
  const result = await img
    .webp({ quality: label ? 94 : 90, alphaQuality: 95, effort: 6, smartSubsample: true })
    .toFile(target)
  console.log(name, result.width, result.height, Math.round(result.size / 1024) + 'KB')
}
