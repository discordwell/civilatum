// Gamblor's face: the ball that won the big win, losing its mind as the win grows, and the parts of it his everyday face
// in the machine (host.ts) is made of. Drawn in the ball's own units, its middle at 0, 0 and its edge at 1, so one
// drawing serves every size.

export type Mood = 'smug' | 'grin' | 'tongue' | 'spiral' | 'puffed' | 'scream'

const TAU = Math.PI * 2
export const INK = '#4a0f2c'
const SKIN = '#ffc93f'

export interface Ball {
  x: number
  y: number
  r: number
  mood: Mood
  /** Seconds, for what wobbles; and how far down the beat has squashed it, -1 to 1. */
  t: number
  squash: number
  crown: boolean
  /** What he has on over it, in his own units. */
  wears?: (c: CanvasRenderingContext2D) => void
}

export const dot = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx) => {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, TAU)
}

export function drawFace(c: CanvasRenderingContext2D, b: Ball): void {
  c.save()
  c.translate(b.x, b.y)
  // Squashed on the beat, it keeps its weight; holding its breath it goes wide, screaming its jaw drops.
  const wide = b.mood === 'puffed' ? 1.1 : 1
  const tall = b.mood === 'scream' ? 1.05 : b.mood === 'puffed' ? 0.97 : 1
  c.scale(b.r * wide * (1 + b.squash * 0.05), b.r * tall * (1 - b.squash * 0.06))
  c.lineJoin = 'round'
  c.lineCap = 'round'
  body(c, b.mood === 'puffed' ? 1 : 0, b.mood !== 'scream')
  if (b.crown) crown(c)
  FACES[b.mood](c, b.t)
  b.wears?.(c)
  c.restore()
}

/** An rgb colour between two, each [r, g, b]. */
const tint = (a: readonly number[], b: readonly number[], k: number): string =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * k)).join(' ')})`

/** The ball itself: how full of air its cheeks are, 0 to 1 (it goes red with it), and whether it blushes. */
export function body(c: CanvasRenderingContext2D, puff: number, blush: boolean): void {
  if (puff > 0.05) {
    // Two cheeks full of air, out past the edge.
    for (const s of [-1, 1]) {
      c.fillStyle = tint([255, 181, 46], [255, 139, 74], puff)
      c.strokeStyle = INK
      c.lineWidth = 0.07
      dot(c, s * (0.6 + 0.18 * puff), 0.26, 0.4, 0.37)
      c.fill()
      c.stroke()
    }
  }
  const skin = c.createRadialGradient(-0.32, -0.42, 0.05, 0, 0, 1.02)
  skin.addColorStop(0, '#fffbd6')
  skin.addColorStop(0.28, tint([255, 224, 102], [255, 200, 103], puff))
  skin.addColorStop(0.7, tint([255, 181, 46], [255, 138, 60], puff))
  skin.addColorStop(1, tint([217, 105, 26], [216, 58, 44], puff))
  c.fillStyle = skin
  c.strokeStyle = INK
  c.lineWidth = 0.075
  dot(c, 0, 0, 1)
  c.fill()
  c.stroke()
  // The neon behind it lights its lower edge; the shine is hard candy's.
  c.strokeStyle = 'rgba(255, 110, 200, 0.6)'
  c.lineWidth = 0.05
  c.beginPath()
  c.arc(0, 0, 0.91, 0.35, Math.PI - 0.35)
  c.stroke()
  c.fillStyle = 'rgba(255, 255, 255, 0.85)'
  c.beginPath()
  c.ellipse(-0.5, -0.6, 0.2, 0.1, -0.7, 0, TAU)
  c.fill()
  dot(c, -0.72, -0.36, 0.055, 0.075)
  c.fill()
  if (blush && puff < 0.5) {
    c.fillStyle = 'rgba(255, 70, 110, 0.5)'
    for (const s of [-1, 1]) {
      dot(c, s * 0.66, 0.14, 0.17, 0.11)
      c.fill()
    }
  }
}

function crown(c: CanvasRenderingContext2D): void {
  c.save()
  c.translate(-0.02, -0.86)
  c.rotate(-0.09)
  const gold = c.createLinearGradient(0, -0.5, 0, 0.16)
  gold.addColorStop(0, '#fff6b0')
  gold.addColorStop(0.55, '#ffd23f')
  gold.addColorStop(1, '#ff9a2e')
  c.fillStyle = gold
  c.strokeStyle = INK
  c.lineWidth = 0.06
  c.beginPath()
  c.moveTo(-0.52, 0.16)
  c.lineTo(-0.66, -0.36)
  c.lineTo(-0.3, -0.12)
  c.lineTo(0, -0.5)
  c.lineTo(0.3, -0.12)
  c.lineTo(0.66, -0.36)
  c.lineTo(0.52, 0.16)
  c.quadraticCurveTo(0, 0.26, -0.52, 0.16)
  c.fill()
  c.stroke()
  for (const [x, y, r, fill] of [
    [-0.66, -0.38, 0.08, '#ff4fa3'],
    [0, -0.53, 0.09, '#5fe3ff'],
    [0.66, -0.38, 0.08, '#ff4fa3'],
    [-0.27, 0.06, 0.065, '#5cf0a8'],
    [0, 0.09, 0.08, '#ff4fa3'],
    [0.27, 0.06, 0.065, '#5cf0a8'],
  ] as const) {
    c.fillStyle = fill
    c.lineWidth = 0.04
    dot(c, x, y, r)
    c.fill()
    c.stroke()
  }
  c.restore()
}

/** One eye: the white, the pupil looking (lx, ly) of the way to its edge, a glint, and a lid down over `lid` of it. */
export function eye(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  o: { lx?: number; ly?: number; pupil?: number; lid?: number },
): void {
  const pr = r * (o.pupil ?? 0.5)
  c.save()
  c.fillStyle = '#fffdf4'
  dot(c, x, y, r)
  c.fill()
  c.clip()
  c.fillStyle = '#2b0a24'
  const px = x + (o.lx ?? 0) * (r - pr)
  const py = y + (o.ly ?? 0) * (r - pr)
  dot(c, px, py, pr)
  c.fill()
  c.fillStyle = '#ffffff'
  dot(c, px - pr * 0.32, py - pr * 0.36, pr * 0.32)
  c.fill()
  if (o.lid) {
    c.fillStyle = '#f39a2b'
    c.strokeStyle = INK
    c.lineWidth = 0.05
    c.beginPath()
    c.rect(x - r * 1.2, y - r * 1.2, r * 2.4, r * (0.2 + 2 * o.lid))
    c.fill()
    c.stroke()
  }
  c.restore()
  c.strokeStyle = INK
  c.lineWidth = 0.055
  dot(c, x, y, r)
  c.stroke()
}

export function brow(c: CanvasRenderingContext2D, x: number, y: number, w: number, lift: number, tilt: number): void {
  c.strokeStyle = INK
  c.lineWidth = 0.085
  c.beginPath()
  c.moveTo(x - w, y + tilt)
  c.quadraticCurveTo(x, y - lift, x + w, y - tilt)
  c.stroke()
}

/** An open mouth, `w` wide and `h` deep under its upper lip at `y`; `inside` draws what is in it, clipped to it. */
function mouth(c: CanvasRenderingContext2D, y: number, w: number, h: number, inside: () => void): void {
  const lips = new Path2D()
  lips.moveTo(-w, y)
  lips.quadraticCurveTo(0, y + h * 0.16, w, y)
  lips.bezierCurveTo(w * 1.02, y + h * 0.8, w * 0.5, y + h, 0, y + h)
  lips.bezierCurveTo(-w * 0.5, y + h, -w * 1.02, y + h * 0.8, -w, y)
  lips.closePath()
  c.save()
  c.fillStyle = '#3a0620'
  c.fill(lips)
  c.clip(lips)
  inside()
  c.restore()
  c.strokeStyle = INK
  c.lineWidth = 0.07
  c.stroke(lips)
}

export function teeth(c: CanvasRenderingContext2D, y: number, w: number, h: number, n: number, sag: number): void {
  c.fillStyle = '#fffdf0'
  c.strokeStyle = '#d9a37e'
  c.lineWidth = 0.02
  for (let i = 0; i < n; i++) {
    const x = -w + (i * 2 * w) / n
    const mid = 1 - Math.abs((i + 0.5) / n - 0.5) * 2
    c.beginPath()
    c.roundRect(x, y - 0.1 + sag * mid, (2 * w) / n, h + 0.1, 0.05)
    c.fill()
    c.stroke()
  }
}

const FACES: Record<Mood, (c: CanvasRenderingContext2D, t: number) => void> = {
  // It knew all along: lids half down, a look to the side, a smile up one cheek.
  smug(c) {
    eye(c, -0.32, -0.14, 0.2, { lx: 0.75, ly: 0.35, lid: 0.42 })
    eye(c, 0.32, -0.14, 0.2, { lx: 0.75, ly: 0.35, lid: 0.42 })
    brow(c, -0.33, -0.44, 0.2, 0.02, -0.04)
    brow(c, 0.34, -0.52, 0.2, 0.16, 0.02)
    c.strokeStyle = INK
    c.lineWidth = 0.075
    c.beginPath()
    c.moveTo(-0.3, 0.38)
    c.quadraticCurveTo(0.12, 0.56, 0.42, 0.24)
    c.stroke()
    c.lineWidth = 0.055
    c.beginPath()
    c.moveTo(0.33, 0.19)
    c.quadraticCurveTo(0.45, 0.2, 0.5, 0.31)
    c.stroke()
  },
  // Every tooth it has.
  grin(c) {
    eye(c, -0.31, -0.2, 0.23, { ly: 0.1, pupil: 0.52 })
    eye(c, 0.31, -0.2, 0.23, { ly: 0.1, pupil: 0.52 })
    brow(c, -0.33, -0.56, 0.2, 0.14, 0)
    brow(c, 0.33, -0.56, 0.2, 0.14, 0)
    mouth(c, 0.16, 0.62, 0.58, () => {
      teeth(c, 0.16, 0.62, 0.27, 8, 0.05)
      teeth(c, 0.52, 0.62, 0.3, 8, 0)
      c.strokeStyle = INK
      c.lineWidth = 0.035
      c.beginPath()
      c.moveTo(-0.7, 0.4)
      c.quadraticCurveTo(0, 0.56, 0.7, 0.4)
      c.stroke()
    })
  },
  // Eyes out on stalks, tongue out over its chin.
  tongue(c, t) {
    const sway = Math.sin(t * 5) * 0.05
    for (const s of [-1, 1]) {
      const x = s * 0.4 + sway
      const y = -0.86 - s * sway
      for (const [ink, w] of [
        [INK, 0.21],
        [SKIN, 0.1],
      ] as const) {
        c.strokeStyle = ink
        c.lineWidth = w
        c.beginPath()
        c.moveTo(s * 0.26, -0.3)
        c.quadraticCurveTo(s * 0.24, -0.6, x, y)
        c.stroke()
      }
      eye(c, x, y, s < 0 ? 0.27 : 0.23, { lx: Math.sin(t * 3 + s) * 0.7, ly: Math.cos(t * 3.4 + s) * 0.6, pupil: 0.4 })
    }
    mouth(c, 0.02, 0.6, 0.66, () => teeth(c, 0.02, 0.6, 0.2, 7, 0.05))
    const lick = Math.sin(t * 6) * 0.07
    c.fillStyle = '#ff5c86'
    c.strokeStyle = INK
    c.lineWidth = 0.06
    c.beginPath()
    c.moveTo(-0.23, 0.42)
    c.bezierCurveTo(-0.27, 0.8, -0.24 + lick, 1.06, 0.03 + lick, 1.07)
    c.bezierCurveTo(0.3 + lick, 1.06, 0.29, 0.8, 0.25, 0.42)
    c.quadraticCurveTo(0, 0.34, -0.23, 0.42)
    c.fill()
    c.stroke()
    c.strokeStyle = '#c42a5c'
    c.lineWidth = 0.035
    c.beginPath()
    c.moveTo(0.01, 0.5)
    c.quadraticCurveTo(0, 0.7, 0.02 + lick * 0.6, 0.88)
    c.stroke()
  },
  // Nobody home: spirals for eyes, tears of joy in two arcs.
  spiral(c, t) {
    for (const s of [-1, 1]) {
      c.lineCap = 'round'
      for (const [color, w] of [
        ['#1f7fc4', 0.17],
        ['#8be9ff', 0.1],
      ] as const) {
        c.strokeStyle = color
        c.lineWidth = w
        c.beginPath()
        c.moveTo(s * 0.52, 0)
        c.quadraticCurveTo(s * 1.0, -0.42 + Math.sin(t * 5) * 0.05, s * 1.34, 0.42)
        c.stroke()
      }
    }
    for (const s of [-1, 1]) {
      const r = s < 0 ? 0.31 : 0.27
      c.fillStyle = '#fffdf4'
      c.strokeStyle = INK
      c.lineWidth = 0.055
      dot(c, s * 0.34, -0.2, r)
      c.fill()
      c.stroke()
      c.strokeStyle = '#c2187a'
      c.lineWidth = 0.05
      c.beginPath()
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * TAU * 2.4
        const k = (i / 44) * r * 0.82
        c.lineTo(s * 0.34 + Math.cos(a - s * t * 4) * k, -0.2 + Math.sin(a - s * t * 4) * k * 1)
      }
      c.stroke()
    }
    brow(c, -0.36, -0.62, 0.2, 0.12, 0.08)
    brow(c, 0.36, -0.6, 0.2, 0.12, -0.08)
    mouth(c, 0.16, 0.58, 0.68, () => {
      teeth(c, 0.16, 0.58, 0.18, 7, 0.05)
      tongue(c, 0.86, 0.36, 0.26)
    })
  },
  // Holding it in.
  puffed(c, t) {
    const shiver = Math.sin(t * 40) * 0.008
    eye(c, -0.3 + shiver, -0.22, 0.27, { ly: 0.2, pupil: 0.24 })
    eye(c, 0.3 + shiver, -0.22, 0.27, { ly: 0.2, pupil: 0.24 })
    brow(c, -0.33, -0.64, 0.2, 0.1, 0.1)
    brow(c, 0.33, -0.64, 0.2, 0.1, -0.1)
    c.strokeStyle = 'rgba(255, 240, 200, 0.7)'
    c.lineWidth = 0.05
    for (const s of [-1, 1]) {
      c.beginPath()
      c.arc(s * 0.74, 0.26, 0.26, s < 0 ? Math.PI * 1.05 : -Math.PI * 0.45, s < 0 ? Math.PI * 1.45 : -Math.PI * 0.05)
      c.stroke()
    }
    c.fillStyle = '#c2305a'
    c.strokeStyle = INK
    c.lineWidth = 0.06
    dot(c, 0, 0.38, 0.13, 0.1)
    c.fill()
    c.stroke()
    c.lineWidth = 0.035
    for (const [x, y] of [
      [-0.2, 0.3],
      [-0.22, 0.42],
      [0.2, 0.3],
      [0.22, 0.42],
    ] as const) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x * 1.4, y + (y - 0.36) * 0.6)
      c.stroke()
    }
  },
  // And out it all comes.
  scream(c, t) {
    eye(c, -0.36, -0.42, 0.29, { lx: Math.sin(t * 9) * 0.25, ly: 0.1, pupil: 0.2 })
    eye(c, 0.35, -0.44, 0.24, { lx: Math.sin(t * 9 + 1) * 0.25, ly: -0.1, pupil: 0.24 })
    brow(c, -0.4, -0.84, 0.22, 0.12, 0.08)
    brow(c, 0.4, -0.82, 0.2, 0.12, -0.08)
    const gape = 0.86 + Math.sin(t * 7) * 0.02
    mouth(c, -0.04, 0.68, gape, () => {
      // The coins light the throat they come up.
      const throat = c.createRadialGradient(0, 0.42, 0.02, 0, 0.42, 0.55)
      throat.addColorStop(0, '#ffe98a')
      throat.addColorStop(0.45, '#e0621d')
      throat.addColorStop(1, 'rgba(58, 6, 32, 0)')
      c.fillStyle = throat
      c.fillRect(-1, -0.2, 2, 1.4)
      tongue(c, 0.86, 0.44, 0.24)
      teeth(c, -0.04, 0.68, 0.2, 8, 0.06)
    })
  },
}

export function tongue(c: CanvasRenderingContext2D, y: number, w: number, h: number): void {
  c.fillStyle = '#ff5c86'
  c.strokeStyle = '#c42a5c'
  c.lineWidth = 0.035
  dot(c, 0.02, y, w, h)
  c.fill()
  c.stroke()
  c.beginPath()
  c.moveTo(0.02, y - h * 0.8)
  c.lineTo(0.02, y)
  c.stroke()
}
