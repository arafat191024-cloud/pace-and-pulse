// Shrinks every image before it is uploaded to Supabase Storage, so the
// store stays fast and inside the free storage / bandwidth quota.
// Product photos: max 1600px, aim for <= 350 KB.
// Banners: max 2400px wide, aim for <= 500 KB.

const PRESETS = {
  product: { max: 1600, target: 350 * 1024 },
  banner: { max: 2400, target: 500 * 1024 },
}
const QUALITIES = [0.85, 0.78, 0.7, 0.62, 0.55]
const SHRINK_STEPS = [1, 0.8, 0.65, 0.5]

export async function toUploadFile(file, kind = 'product') {
  const preset = PRESETS[kind] || PRESETS.product
  const original = {
    blob: file,
    ext: (file.name?.split('.').pop() || 'jpg').toLowerCase(),
    type: file.type || 'image/jpeg',
  }
  // GIFs may be animated, SVGs are already tiny vectors: leave them alone.
  if (/image\/(gif|svg)/.test(file.type)) return original

  const image = await loadImage(file)
  if (!image) return original

  const format = (await supports('image/webp')) ? { type: 'image/webp', ext: 'webp' } : { type: 'image/jpeg', ext: 'jpg' }
  let best = null
  for (const shrink of SHRINK_STEPS) {
    const max = Math.round(preset.max * shrink)
    const scale = Math.min(1, max / Math.max(image.width, image.height))
    const canvas = draw(image, scale, format.type === 'image/jpeg')
    if (!canvas) break
    for (const quality of QUALITIES) {
      const blob = await encode(canvas, format.type, quality)
      if (!blob) break
      if (!best || blob.size < best.size) best = blob
      if (blob.size <= preset.target) return { blob, ext: format.ext, type: format.type, before: file.size, after: blob.size }
    }
  }
  if (!best) return original
  // Never upload something bigger than what the admin picked.
  if (best.size >= file.size && /image\/(jpeg|png|webp)/.test(file.type)) return { ...original, before: file.size, after: file.size }
  return { blob: best, ext: format.ext, type: format.type, before: file.size, after: best.size }
}

function loadImage(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    image.src = url
  })
}

function draw(image, scale, flatten) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const context = canvas.getContext('2d')
  if (!context) return null
  if (flatten) {
    // JPEG has no transparency: put PNG cut-outs on white instead of black.
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

function encode(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob && blob.type === type ? blob : null), type, quality)
  })
}

let webpSupport
function supports(type) {
  if (webpSupport === undefined) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    webpSupport = encode(canvas, type, 0.8).then(Boolean)
  }
  return webpSupport
}
