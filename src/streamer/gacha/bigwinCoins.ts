// The coins of Gacha Gamblor's big win: a spinning coin drawn once in eight turns, the heap they pile into drawn once
// per size, and streams of them worked out from the second alone, so any moment draws the same however it is reached.

const TAU = Math.PI * 2
const INK = '#5a1c14'

/** A number in 0..1 for the n-th of anything. */
export function hash(seed: number, n: number): number {
  let x = (seed | 0) ^ Math.imul(n + 0x632be5ab, 0x9e3779b9)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

const TURNS = 8
const PAD = 1.25
const sheets = new Map<string, HTMLCanvasElement[]>()

/** A thick coin with the ball's face stamped on it, at eight steps of half a turn. */
function coinSheet(r: number, dpr: number): HTMLCanvasElement[] {
  const key = `${r.toFixed(1)}:${dpr}`
  const old = sheets.get(key)
  if (old) return old
  if (sheets.size > 8) sheets.clear()
  const sheet = Array.from({ length: TURNS }, (_, k) => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = Math.ceil(r * PAD * 2 * dpr)
    const c = cv.getContext('2d')!
    c.scale(dpr * r, dpr * r)
    c.translate(PAD, PAD)
    const a = (k / TURNS) * Math.PI
    const w = Math.max(0.1, Math.abs(Math.cos(a)))
    const edge = Math.sin(a) * 0.24
    const side = Math.cos(a) >= 0 ? 1 : -1
    // Its edge first, then the face that looks at us, set off to one side of it.
    c.fillStyle = '#b8560f'
    c.strokeStyle = INK
    c.lineWidth = 0.13
    c.beginPath()
    c.ellipse(-side * edge * 0.5, 0, w, 1, 0, 0, TAU)
    c.rect(-edge * 0.5, -1, edge, 2)
    c.ellipse(side * edge * 0.5, 0, w, 1, 0, 0, TAU)
    c.stroke()
    c.fill()
    c.translate(side * edge * 0.5, 0)
    c.scale(w, 1)
    const face = c.createLinearGradient(-0.7, -0.9, 0.6, 0.9)
    face.addColorStop(0, '#fffbd0')
    face.addColorStop(0.35, '#ffdc4a')
    face.addColorStop(1, '#f79a1c')
    c.fillStyle = face
    c.beginPath()
    c.arc(0, 0, 0.97, 0, TAU)
    c.fill()
    c.strokeStyle = 'rgba(176, 84, 10, 0.75)'
    c.lineWidth = 0.09
    c.beginPath()
    c.arc(0, 0, 0.74, 0, TAU)
    c.stroke()
    c.fillStyle = '#a34a0c'
    c.beginPath()
    c.ellipse(-0.24, -0.16, 0.1, 0.16, 0, 0, TAU)
    c.ellipse(0.24, -0.16, 0.1, 0.16, 0, 0, TAU)
    c.fill()
    c.strokeStyle = '#a34a0c'
    c.lineCap = 'round'
    c.lineWidth = 0.11
    c.beginPath()
    c.arc(0, 0.06, 0.38, 0.25, Math.PI - 0.25)
    c.stroke()
    c.strokeStyle = 'rgba(255, 255, 240, 0.95)'
    c.lineWidth = 0.1
    c.beginPath()
    c.arc(0, 0, 0.86, Math.PI * 1.08, Math.PI * 1.45)
    c.stroke()
    return cv
  })
  sheets.set(key, sheet)
  return sheet
}

/** A coin of radius `r` at x, y, `turn` half turns into its spin and leaning `lean`. */
export function drawCoin(
  c: CanvasRenderingContext2D,
  dpr: number,
  x: number,
  y: number,
  r: number,
  turn: number,
  lean: number,
): void {
  const step = Math.max(6, Math.round(r / 4) * 4) // a few sizes of sprite serve every size of coin
  const cv = coinSheet(step, dpr)[((Math.floor(turn * TURNS) % TURNS) + TURNS) % TURNS]!
  const half = r * PAD
  c.save()
  c.translate(x, y)
  c.rotate(lean)
  c.drawImage(cv, -half, -half, half * 2, half * 2)
  c.restore()
}

/**
 * The top of the full heap over `x` (0 to 1 of the width), as a share of its height: low in the middle, up both
 * sides.
 */
export function heapAt(x: number): number {
  const side = Math.abs(x * 2 - 1)
  return 0.34 + 0.58 * side ** 1.7 + 0.045 * Math.sin(x * 17 + 1) + 0.03 * Math.sin(x * 41)
}

let heap: { key: string; cv: HTMLCanvasElement } | null = null

/** The full heap, `w` wide and `h` high, coin on coin, darker the deeper. */
export function heapSprite(w: number, h: number, r: number, dpr: number): HTMLCanvasElement {
  const key = `${Math.round(w)}x${Math.round(h)}:${r.toFixed(1)}:${dpr}`
  if (heap?.key === key) return heap.cv
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(w * dpr)
  cv.height = Math.ceil(h * dpr)
  const c = cv.getContext('2d')!
  c.scale(dpr, dpr)
  c.fillStyle = '#8a3510'
  c.beginPath()
  c.moveTo(0, h)
  for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * w, h - heapAt(i / 40) * h + r * 1.4)
  c.lineTo(w, h)
  c.fill()
  // From the back of the heap down to its foot, so each coin lies on the ones behind it.
  const rowH = r * 0.72
  const colW = r * 1.35
  for (let row = 0; row * rowH < h + r; row++)
    for (let col = -1; col * colW < w + r; col++) {
      const n = row * 997 + col
      const x = (col + (row % 2) * 0.5 + (hash(5, n) - 0.5) * 0.7) * colW
      const y = row * rowH + (hash(6, n) - 0.5) * r * 0.6
      if (y < h - heapAt(x / w) * h + r * 0.6) continue
      drawCoin(c, dpr, x, y, r * (0.9 + hash(7, n) * 0.25), hash(8, n) * 0.36 + (hash(9, n) < 0.5 ? 0 : 0.64), (hash(10, n) - 0.5) * 2.4)
    }
  c.globalCompositeOperation = 'source-atop'
  const deep = c.createLinearGradient(0, h * 0.12, 0, h)
  deep.addColorStop(0, 'rgba(120, 20, 60, 0)')
  deep.addColorStop(0.5, 'rgba(120, 20, 60, 0.32)')
  deep.addColorStop(1, 'rgba(60, 6, 50, 0.72)')
  c.fillStyle = deep
  c.fillRect(0, 0, w, h)
  heap = { key, cv }
  return cv
}

/**
 * The members of a stream alive at `t`: born between `from` and `to`, up to `most` a second and `rate(birth)` of them
 * at each moment, each for `life` seconds. `each` gets its number and its age.
 */
export function stream(
  t: number,
  o: { from: number; to: number; most: number; rate: (birth: number) => number; life: number; seed: number },
  each: (n: number, age: number) => void,
): void {
  const last = Math.floor((Math.min(t, o.to) - o.from) * o.most)
  for (let n = Math.max(0, Math.floor((t - o.life - o.from) * o.most)); n <= last; n++) {
    const birth = o.from + (n + hash(o.seed, n)) / o.most
    const age = t - birth
    if (age < 0 || age > o.life || birth > o.to || hash(o.seed + 1, n) * o.most > o.rate(birth)) continue
    each(n, age)
  }
}
