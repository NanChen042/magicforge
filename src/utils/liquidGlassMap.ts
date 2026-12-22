export interface LiquidGlassMaps {
  displacementUrl: string
  specularUrl: string
  maxScale: number
}

const MAX_CACHE_ENTRIES = 40
const MAX_MAP_WIDTH = 360
const mapCache = new Map<string, LiquidGlassMaps>()

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

/** Rounded-rectangle signed distance function centered at origin (< 0 inside). */
function roundedRectSdf(px: number, py: number, hx: number, hy: number, r: number): number {
  const qx = Math.abs(px) - (hx - r)
  const qy = Math.abs(py) - (hy - r)
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  const inDist = Math.min(Math.max(qx, qy), 0)
  return outDist + inDist - r
}

/**
 * Generates physically based Snell's Law convex-squircle bezel displacement
 * and meniscus specular rim highlight maps for a given CSS box size.
 */
export function generateLiquidGlassMaps(
  width: number,
  height: number,
  radius: number,
  bezelWidth?: number,
): LiquidGlassMaps {
  if (typeof document === 'undefined' || width < 4 || height < 4) {
    return { displacementUrl: '', specularUrl: '', maxScale: 0 }
  }

  const qw = Math.max(4, Math.round(width / 4) * 4)
  const qh = Math.max(4, Math.round(height / 4) * 4)
  const qr = Math.round(clamp(radius, 0, Math.min(qw, qh) / 2))
  const qb = Math.round(
    clamp(
      bezelWidth ?? Math.min(22, Math.min(qw, qh) * 0.4),
      4,
      Math.min(qw, qh) * 0.5,
    ),
  )

  const key = `${qw}x${qh}:${qr}:${qb}`
  const cached = mapCache.get(key)
  if (cached) {
    return cached
  }

  const scaleFactor = qw > MAX_MAP_WIDTH ? MAX_MAP_WIDTH / qw : 1
  const mw = Math.max(8, Math.round(qw * scaleFactor))
  const mh = Math.max(8, Math.round(qh * scaleFactor))
  const hx = mw / 2
  const hy = mh / 2
  const mr = clamp(qr * scaleFactor, 0, Math.min(hx, hy))
  const mb = clamp(qb * scaleFactor, 2, Math.min(hx, hy))

  const dispCanvas = document.createElement('canvas')
  dispCanvas.width = mw
  dispCanvas.height = mh
  const dispCtx = dispCanvas.getContext('2d')

  const specCanvas = document.createElement('canvas')
  specCanvas.width = mw
  specCanvas.height = mh
  const specCtx = specCanvas.getContext('2d')

  if (!dispCtx || !specCtx) {
    return { displacementUrl: '', specularUrl: '', maxScale: 0 }
  }

  const dispImg = dispCtx.createImageData(mw, mh)
  const specImg = specCtx.createImageData(mw, mh)
  const dd = dispImg.data
  const sd = specImg.data

  const n1 = 1.0
  const n2 = 1.52
  const eps = 0.75

  // Normalized key light (top-left) and caustic counter-reflection (bottom-right)
  const lx1 = -0.58
  const ly1 = -0.81
  const lx2 = 0.55
  const ly2 = 0.83

  for (let y = 0; y < mh; y++) {
    const py = y + 0.5 - hy
    for (let x = 0; x < mw; x++) {
      const px = x + 0.5 - hx
      const idx = (y * mw + x) * 4

      const d = roundedRectSdf(px, py, hx, hy, mr)
      const dist = -d // >= 0 inside

      if (dist < -0.5) {
        // Outside shape: neutral displacement, transparent specular
        dd[idx] = 128
        dd[idx + 1] = 128
        dd[idx + 2] = 128
        dd[idx + 3] = 255
        sd[idx + 3] = 0
        continue
      }

      if (dist >= mb) {
        // Flat crystal-clear center: neutral displacement (zero text distortion)
        dd[idx] = 128
        dd[idx + 1] = 128
        dd[idx + 2] = 128
        dd[idx + 3] = 255
        sd[idx + 3] = 0
        continue
      }

      // Compute outward unit normal via finite differences
      const dx =
        roundedRectSdf(px + eps, py, hx, hy, mr) -
        roundedRectSdf(px - eps, py, hx, hy, mr)
      const dy =
        roundedRectSdf(px, py + eps, hx, hy, mr) -
        roundedRectSdf(px, py - eps, hx, hy, mr)
      const len = Math.hypot(dx, dy) || 1
      const gx = dx / len
      const gy = dy / len

      const clampedDist = Math.max(0, dist)
      const t = clamp(clampedDist / mb, 0.015, 1)

      // Convex squircle bezel profile: h(t) = (1 - (1 - t)^4)^(1/4)
      const omt = 1 - t
      const omt3 = omt * omt * omt
      const omt4 = omt3 * omt
      const base = Math.max(0.0001, 1 - omt4)
      const slope = clamp(omt3 * Math.pow(base, -0.75), 0, 6.0)

      // Snell's Law refraction angle deviation
      const theta1 = Math.atan(slope)
      const sinTheta2 = Math.min(0.99, (n1 / n2) * Math.sin(theta1))
      const theta2 = Math.asin(sinTheta2)
      const rawMag = Math.tan(theta1 - theta2) * (1 - t * 0.35)
      const mag = clamp(rawMag / 0.85, 0, 1)

      // Smooth fade at outer AA boundary (taper displacement to 0 within outer 1.5px so filter never samples out of bounds)
      const edgeFade = clamp((dist - 0.1) / 1.5, 0, 1)
      const finalMag = mag * edgeFade

      // Inward-pulling convex lens displacement vector encoded in R/G channels
      dd[idx] = Math.round(clamp(128 - gx * finalMag * 127, 0, 255))
      dd[idx + 1] = Math.round(clamp(128 - gy * finalMag * 127, 0, 255))
      dd[idx + 2] = 128
      dd[idx + 3] = 255

      // Razor-sharp Apple-style crystalline rim (1.5px-3px luminous edge, zero foggy white wash)
      const rimAlphaFade = clamp((dist + 0.4) / 0.9, 0, 1)
      const sharpRim = Math.exp(
        -Math.pow((clampedDist - 0.9 * scaleFactor) / Math.max(0.85, 1.15 * scaleFactor), 2),
      )
      const nDot1 = Math.max(0, gx * lx1 + gy * ly1)
      const nDot2 = Math.max(0, gx * lx2 + gy * ly2)

      const keySpec = Math.pow(nDot1, 1.8) * sharpRim * 0.98
      const causticSpec = Math.pow(nDot2, 2.0) * sharpRim * 0.72
      const baseContour = sharpRim * 0.34

      // Hair-thin chromatic prism glint right next to the outer lip
      const prismBand = Math.exp(
        -Math.pow((clampedDist - 2.1 * scaleFactor) / Math.max(0.85, 1.2 * scaleFactor), 2),
      )
      const prismAlpha = prismBand * (Math.pow(nDot1, 2.0) * 0.32 + Math.pow(nDot2, 2.0) * 0.38)

      const alpha =
        clamp(Math.max(keySpec, causticSpec, baseContour, prismAlpha), 0, 1) * rimAlphaFade

      if (alpha > 0.004) {
        let r = 255
        let g = 255
        let b = 255

        if (prismAlpha > keySpec && prismAlpha > causticSpec) {
          // Icy cyan (#bae6fd) -> faint lavender-blue (#c7d2fe) prism glint
          const mixRight = clamp(nDot2 / Math.max(0.001, nDot1 + nDot2), 0, 1)
          r = Math.round(186 + mixRight * 13)
          g = Math.round(230 - mixRight * 20)
          b = 254
        } else if (causticSpec > keySpec) {
          // Bottom-right opposing icy-cyan / lavender counter-reflection
          r = 199
          g = 228
          b = 254
        }

        sd[idx] = r
        sd[idx + 1] = g
        sd[idx + 2] = b
        sd[idx + 3] = Math.round(alpha * 255)
      }
    }
  }

  dispCtx.putImageData(dispImg, 0, 0)
  specCtx.putImageData(specImg, 0, 0)

  const maxScale = Math.min(36, Math.max(20, qb * 1.5))
  const result: LiquidGlassMaps = {
    displacementUrl: dispCanvas.toDataURL('image/png'),
    specularUrl: specCanvas.toDataURL('image/png'),
    maxScale,
  }

  if (mapCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = mapCache.keys().next().value
    if (oldestKey !== undefined) {
      mapCache.delete(oldestKey)
    }
  }
  mapCache.set(key, result)
  return result
}
