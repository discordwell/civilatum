// Gacha Gamblor's big win, drawn: a pure picture of one moment of it, worked out from the second alone (bigwin.ts has
// the times). The ball that won climbs out of its bin and loses its mind; the names slam in under it, the counter
// rolls, and the coins come up until they fill the machine.
import { COUNT_FROM, COUNT_TO, LEAVE, SLAM, TIERS, beatAt, climb, counted, tierAt } from './bigwin'
import type { BigWin, Box } from './bigwin'
import { drawCoin, hash, heapAt, heapSprite, stream } from './bigwinCoins'
import { drawFace } from './bigwinFace'
import { wearGuise } from './duel/dress'
import type { Guise } from './duel/dress'
import type { Mood } from './bigwinFace'
import { SLOT_LOOK } from './draw'

export interface Stage {
  /** The stage in CSS pixels: the game's window above its buttons. The context is already scaled to them. */
  w: number
  h: number
  dpr: number
  /** The clear part of it: the words stay inside this. */
  words: Box
  /** The middle of the bin the ball landed in: it all bursts from here. */
  from: { x: number; y: number }
  /** The player asked for less motion. */
  still: boolean
  /** Who he says he is today: he has it on. */
  guise?: Guise
}

const FONT = '"Archivo Variable", "Archivo", system-ui, sans-serif'
const TAU = Math.PI * 2
const INK = '#2c0626'
const CONFETTI = ['#ff4fa3', '#ffd15c', '#5fd8ff', '#5cf0a8', '#a98bff', '#fff7d1']

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const mix = (a: number, b: number, p: number) => a + (b - a) * p
/** 0 to 1 between two seconds, easing at both ends. */
const during = (t: number, from: number, to: number) => {
  const p = clamp((t - from) / (to - from))
  return p * p * (3 - 2 * p)
}
/** 0 to 1 with a kick past the end. */
const kick = (p: number) => {
  const q = clamp(p) - 1
  return 1 + 2.9 * q ** 3 + 1.9 * q ** 2
}

/** Each name's colours, hotter as they go: the glow and the rays behind the ball, and the letters from top to foot. */
interface Heat {
  glow: string
  rays: readonly [string, string]
  letters: readonly [string, string, string]
}
const PINK: Heat = { glow: '#c81f8f', rays: ['#ff62c4', '#8a4bff'], letters: ['#fff0fb', '#ff8ad6', '#e0289a'] }
const ORANGE: Heat = { glow: '#e0561a', rays: ['#ffab3d', '#ff4f8b'], letters: ['#fff9d8', '#ffc04a', '#f2561d'] }
const RED: Heat = { glow: '#d81f35', rays: ['#ff5a36', '#ffd23f'], letters: ['#fff3b8', '#ff8a3a', '#d6123f'] }
const VIOLET: Heat = { glow: '#7a2bff', rays: ['#57d9ff', '#ff4fd0'], letters: ['#f2fdff', '#74e2ff', '#7a3bff'] }
const GOLD: Heat = { glow: '#ff3d9a', rays: ['#ffe45c', '#ff5fb4'], letters: ['#fffef0', '#ffe04f', '#ff8a1f'] }
const HEATS = { legendary: [PINK, ORANGE, RED, GOLD], jackpot: [PINK, ORANGE, RED, VIOLET, GOLD] } as const
const MOODS: { legendary: readonly Mood[]; jackpot: readonly Mood[] } = {
  legendary: ['smug', 'grin', 'tongue', 'scream'],
  jackpot: ['smug', 'grin', 'tongue', 'spiral', 'scream'],
}

const glows = new Map<string, HTMLCanvasElement>()
/** A soft round light, drawn once per colour and stretched to fit. */
function glow(
  c: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha: number,
): void {
  if (alpha <= 0.004) return
  let cv = glows.get(color)
  if (!cv) {
    cv = document.createElement('canvas')
    cv.width = cv.height = 256
    const g = cv.getContext('2d')!
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    gr.addColorStop(0, color)
    gr.addColorStop(0.45, `${color}88`)
    gr.addColorStop(1, `${color}00`)
    g.fillStyle = gr
    g.fillRect(0, 0, 256, 256)
    glows.set(color, cv)
  }
  c.globalAlpha = alpha
  c.drawImage(cv, x - rx, y - ry, rx * 2, ry * 2)
  c.globalAlpha = 1
}

/** Where everything stands on this stage. */
interface Plan {
  jackpot: boolean
  /** The middle of the words, the counter's type size and each name's, and their middles. */
  cx: number
  digits: number
  digitsY: number
  title: number
  titles: number[]
  titleY: number
  /** The ball as the counter starts, as it sticks, and at the slam. */
  ball: { from: number; to: number; slam: number; foot: number }
  coin: number
  heap: number
}

function plan(c: CanvasRenderingContext2D, g: Stage, win: BigWin): Plan {
  const jackpot = win.slot === 'jackpot'
  const b = g.words
  const small = clamp((440 - g.h) / 260)
  c.font = `900 100px ${FONT}`
  c.fontStretch = 'expanded'
  const amountW = digitCells(c, dollars(win.amount)).width / 100
  c.font = `italic 900 100px ${FONT}`
  c.fontStretch = 'expanded'
  const digits = Math.min((b.w * 0.92) / amountW, g.h * ((jackpot ? 0.215 : 0.19) + 0.05 * small), b.h * 0.42)
  const title = Math.min(digits * 0.78, b.h * 0.28)
  const titles = TIERS[win.slot].map((x) => Math.min(title, (b.w * 90) / c.measureText(x.name).width))
  const digitsY = b.y + b.h - digits * 0.56 - g.h * 0.035
  const titleY = digitsY - digits * 0.5 - title * 0.52
  const foot = titleY - title * 0.42 // the ball's chin rests a little behind the name
  const room = Math.max(foot, g.h * 0.3)
  const to = Math.min(room * (jackpot ? 0.52 : 0.5), b.w * 0.36, g.w * 0.3)
  const coin = clamp(Math.min(g.w, g.h) * 0.027, 6, 18) * (jackpot ? 1.2 : 1)
  return {
    jackpot,
    cx: b.x + b.w / 2,
    digits,
    digitsY,
    title,
    titles,
    titleY,
    ball: { from: to * 0.62, to, slam: Math.min(to * (jackpot ? 1.5 : 1.28), g.w * 0.42), foot },
    coin,
    heap: g.h * (jackpot ? 0.72 : 0.4),
  }
}

/** How much of the heap has come up: with the counter, then all of it at the slam, and out through the floor. */
const heaped = (t: number): number =>
  0.72 * climb(t) ** 1.5 + 0.28 * during(t, SLAM, SLAM + 1.1) - 1.15 * during(t, LEAVE, 14.95)

export function paintBigWin(c: CanvasRenderingContext2D, g: Stage, win: BigWin, t: number): void {
  c.save()
  const p = plan(c, g, win)
  const tier = tierAt(win.slot, t)
  const heat = HEATS[win.slot][Math.max(0, tier)]!
  const moods = MOODS[win.slot]
  const slammed = t >= SLAM
  const hush = during(t, COUNT_TO, COUNT_TO + 0.25) * (slammed ? 0 : 1)
  const leaving = during(t, LEAVE, 14.85)
  /** Seconds since the last name slammed in, and how hard that still shows. */
  const since = tier < 0 ? t : t - TIERS[win.slot][tier]!.at
  const pulse = g.still ? 0 : Math.cos(TAU * (slammed ? (t - SLAM) * 2.4 : beatAt(t)))

  // The machine goes dark, and darker still for the hush.
  c.fillStyle = `rgba(13, 2, 30, ${0.84 + 0.08 * hush})`
  c.fillRect(0, 0, g.w, g.h)

  const ball = ballAt(g, p, t, tier, hush, leaving)
  // The light behind it: a glow in the name's colour, and rays that turn.
  const reach = Math.max(g.w, g.h) * 0.75
  const lit = tier < 0 ? 0 : (0.5 + 0.5 * climb(t)) * (1 - 0.65 * hush)
  glow(c, heat.glow, ball.x, ball.y, reach, reach, 0.75 * lit)
  if (tier >= 0) rays(c, g, p, heat, ball, reach * 1.25, t, lit)

  // Out of the bin: a shock of light, and a column of it for the ball to climb.
  const out = 1 - during(t, 0.9, 1.7)
  if (out > 0) {
    const flare = during(t, 0, 0.12) * out
    const color = p.jackpot ? '#ffc23d' : SLOT_LOOK[win.slot].glow
    glow(c, color, g.from.x, g.from.y - g.h * 0.42, Math.max(30, g.w * 0.085), g.h * 0.62, 0.85 * flare)
    glow(c, '#ffffff', g.from.x, g.from.y - g.h * 0.3, Math.max(12, g.w * 0.03), g.h * 0.5, 0.6 * flare)
    glow(c, color, g.from.x, g.from.y, g.w * 0.3, g.h * 0.22, flare)
    ring(c, g.from.x, g.from.y, g.w * 0.55, t / 0.8, '#fff3c0', g.h * 0.03)
  }

  rain(c, g, p, win, t)
  drawFace(c, {
    ...ball,
    mood: hush > 0 ? 'puffed' : leaving > 0 ? 'grin' : moods[Math.max(0, tier)]!,
    t: g.still ? 0 : t,
    squash: pulse * (tier < 0 ? 0 : 1) * (1 - hush),
    crown: p.jackpot,
    wears: (c) => wearGuise(c, g.guise ?? 'himself', pulse * 0.5, g.still ? 0 : t),
  })
  if (tier >= 0 && since < 0.9) {
    const y = mix(p.titleY, p.digitsY, 0.4)
    ring(c, p.cx, y, reach * (slammed ? 1.2 : 0.8), since / 0.7, heat.letters[1], g.h * 0.05)
    if (slammed) ring(c, p.cx, y, reach * 1.2, (since - 0.16) / 0.8, '#ffffff', g.h * 0.03)
  }
  fountains(c, g, p, win, t)
  heapUp(c, g, p, win, t)
  hose(c, g, p, win, t, ball)
  confetti(c, g, p, win, t)
  words(c, g, p, win, t, tier, heat, since, leaving, ball)

  // One soft flash as a name lands, and a brighter one at the slam: never white over the whole stage.
  if (tier >= 0 && !g.still) {
    const f = Math.max(0, 1 - since / (slammed ? 0.6 : 0.35)) ** 2 * (slammed ? 0.34 : 0.2)
    if (f > 0) {
      c.fillStyle = slammed ? `rgba(255, 236, 170, ${f})` : `rgba(255, 170, 220, ${f})`
      c.fillRect(0, 0, g.w, g.h)
    }
  }
  // All of it comes up out of the live machine, and goes back into it.
  const here = during(t, 0, 0.3) * (1 - during(t, 14.5, 14.98))
  if (here < 1) {
    c.globalCompositeOperation = 'destination-in'
    c.fillStyle = `rgba(0, 0, 0, ${here})`
    c.fillRect(0, 0, g.w, g.h)
  }
  c.restore()
}

function ballAt(
  g: Stage,
  p: Plan,
  t: number,
  tier: number,
  hush: number,
  leaving: number,
): { x: number; y: number; r: number } {
  const b = p.ball
  let r = mix(b.from, b.to, climb(t) ** 0.8)
  // It jumps a size as each name lands, and settles.
  if (tier >= 0 && t < SLAM) r *= 1 + 0.1 * Math.max(0, 1 - (t - TIERS[p.jackpot ? 'jackpot' : 'legendary'][tier]!.at) / 0.3)
  if (t < SLAM) r *= 1 + 0.1 * hush
  else r = mix(b.to * 1.1, b.slam, kick((t - SLAM) / 0.32))
  // Its chin stays behind the name; the bigger it gets the more of it hangs over the top.
  let x = p.cx
  let y = Math.max(b.foot - r * 0.8, r * (t < SLAM ? 0.95 : p.jackpot ? 0.72 : 0.86))
  const up = clamp((t - 0.12) / 1.15)
  if (up < 1) {
    const rise = 1 - (1 - up) ** 3
    x = mix(g.from.x, x, rise)
    y = mix(g.from.y, y, rise)
    r = mix(b.from * 0.12, r, kick(up))
  }
  if (leaving > 0) {
    y = mix(y, g.h * 1.15 + r, leaving ** 1.6)
    r = mix(r, b.from, leaving)
  }
  return { x, y, r }
}

/** Two fans of rays, one turning each way; the Jackpot's run slowly from cyan round to orange. */
function rays(
  c: CanvasRenderingContext2D,
  g: Stage,
  p: Plan,
  heat: Heat,
  at: { x: number; y: number; r: number },
  reach: number,
  t: number,
  lit: number,
): void {
  const turn = g.still ? 0 : t < COUNT_TO ? t * 0.22 : COUNT_TO * 0.22 + Math.max(0, t - SLAM) * 0.42
  const rainbow = p.jackpot && t >= TIERS.jackpot[1]!.at
  c.save()
  if (!rainbow) c.globalCompositeOperation = 'lighter' // added up, the rainbow's colours go grey
  c.translate(at.x, at.y)
  for (const [fan, n, wide] of [
    [0, 12, 0.5],
    [1, 9, 0.3],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (fan === 0 ? turn : -turn * 0.7)
      const half = (Math.PI / n) * wide
      const hue = 190 + (((i / n) * 200 + t * 14) % 200) // cyan round to orange: yellow and green go olive in the dark
      const gr = c.createRadialGradient(0, 0, at.r * 0.6, 0, 0, reach)
      gr.addColorStop(0, rainbow ? `hsl(${hue} 100% 60%)` : heat.rays[fan]!)
      gr.addColorStop(1, rainbow ? `hsl(${hue} 100% 60% / 0)` : `${heat.rays[fan]!}00`)
      c.fillStyle = gr
      c.globalAlpha = (fan === 0 ? 0.6 : 0.34) * lit
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(Math.cos(a - half) * reach, Math.sin(a - half) * reach)
      c.lineTo(Math.cos(a + half) * reach, Math.sin(a + half) * reach)
      c.fill()
    }
  }
  c.restore()
}

function ring(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  reach: number,
  k: number,
  color: string,
  thick: number,
): void {
  if (k <= 0 || k >= 1) return
  const o = 1 - (1 - k) ** 2.4
  c.globalAlpha = (1 - k) ** 1.4
  c.strokeStyle = color
  c.lineWidth = Math.max(0.5, thick * (1 - k))
  c.beginPath()
  c.ellipse(x, y, reach * o, reach * o * 0.72, 0, 0, TAU)
  c.stroke()
  c.globalAlpha = 1
}

/** Coins a second, by how far the names have climbed: `steps` from the first of them to the slam. */
const flow = (win: BigWin, steps: readonly number[]) => (birth: number): number =>
  birth > COUNT_TO && birth < SLAM ? 0 : (steps[tierAt(win.slot, birth)] ?? 0)
const most = (g: Stage, steps: readonly number[]) => Math.max(...steps) / (g.still ? 3 : 1)

/** The heap's top over `x`, in pixels. */
const heapTop = (g: Stage, p: Plan, x: number, t: number): number =>
  g.h - Math.max(0, heapAt(clamp(x / g.w)) - 1 + heaped(t)) * p.heap

/** From both bottom corners, over the words' shoulders and into the heap. */
function fountains(c: CanvasRenderingContext2D, g: Stage, p: Plan, win: BigWin, t: number): void {
  const steps = p.jackpot ? [10, 34, 66, 90, 130] : [7, 22, 56, 100]
  const rate = flow(win, steps)
  const G = g.h * 2.1
  stream(t, { from: COUNT_FROM, to: LEAVE, most: most(g, steps), rate, life: 1.9, seed: win.id * 31 + 1 }, (n, age) => {
    const s = n % 2 ? 1 : -1
    const u = hash(win.id + 11, n)
    const v = hash(win.id + 12, n)
    const x = (s < 0 ? 0 : g.w) + s * p.coin - s * g.w * (0.05 + 0.36 * u) * age
    const vy = g.h * (1.05 + 0.85 * v)
    const y = g.h + p.coin * 2 - vy * age + (G * age * age) / 2
    if (vy < G * age && y > heapTop(g, p, x, t) + p.coin) return // it has landed
    drawCoin(c, g.dpr, x, y, p.coin * (0.85 + 0.5 * hash(win.id + 13, n)), age * (1.5 + 3 * u) + v, (v - 0.5) * 2 + age * 2 * (u - 0.5))
  })
}

/** From above, behind the ball; bills among them for the Jackpot. */
function rain(c: CanvasRenderingContext2D, g: Stage, p: Plan, win: BigWin, t: number): void {
  const steps = p.jackpot ? [0, 14, 34, 64, 120] : [0, 0, 26, 70]
  const rate = flow(win, steps)
  stream(t, { from: COUNT_FROM, to: LEAVE, most: most(g, steps), rate, life: 1.7, seed: win.id * 31 + 2 }, (n, age) => {
    const u = hash(win.id + 21, n)
    const v = hash(win.id + 22, n)
    const x = u * g.w
    if (p.jackpot && n % 6 === 0) {
      const y = -p.coin * 2 + g.h * 0.62 * age
      const sway = Math.sin(age * 4 + v * 9)
      if (y < heapTop(g, p, x, t) + p.coin) bill(c, x + sway * p.coin * 2, y, p.coin * 3.4, sway * 0.6, Math.cos(age * 5 + u * 9))
      return
    }
    const y = -p.coin * 2 + g.h * (0.3 * age + 0.55 * age * age)
    if (y < heapTop(g, p, x, t) + p.coin) drawCoin(c, g.dpr, x, y, p.coin * (0.6 + 0.4 * v), age * (2 + 2 * v) + u, (u - 0.5) * 3)
  })
}

function bill(c: CanvasRenderingContext2D, x: number, y: number, w: number, lean: number, fold: number): void {
  c.save()
  c.translate(x, y)
  c.rotate(lean)
  c.scale(1, 0.35 + 0.65 * Math.abs(fold))
  c.fillStyle = fold > 0 ? '#8ff2b4' : '#5fd394'
  c.strokeStyle = '#0c4a3a'
  c.lineWidth = w * 0.05
  c.beginPath()
  c.roundRect(-w / 2, -w * 0.27, w, w * 0.54, w * 0.06)
  c.fill()
  c.stroke()
  c.strokeStyle = 'rgba(12, 74, 58, 0.55)'
  c.lineWidth = w * 0.03
  c.strokeRect(-w * 0.41, -w * 0.18, w * 0.82, w * 0.36)
  c.beginPath()
  c.arc(0, 0, w * 0.12, 0, TAU)
  c.fillStyle = '#ffd84d'
  c.fill()
  c.stroke()
  c.restore()
}

/** Out of the screaming mouth, at us: they grow as they come. */
function hose(
  c: CanvasRenderingContext2D,
  g: Stage,
  p: Plan,
  win: BigWin,
  t: number,
  ball: { x: number; y: number; r: number },
): void {
  if (t < SLAM) return
  const rate = p.jackpot ? 120 : 80
  const o = { from: SLAM, to: LEAVE - 0.1, most: rate / (g.still ? 3 : 1), rate: () => rate, life: 1.25, seed: win.id * 31 + 3 }
  stream(t, o, (n, age) => {
    const u = hash(win.id + 31, n) - 0.5
    const v = hash(win.id + 32, n)
    const x = ball.x + u * ball.r * 0.7 + u * g.w * 1.15 * age
    const y = ball.y + ball.r * (0.35 + 0.2 * v) - g.h * (0.55 * v - 0.12) * age + g.h * 1.15 * age * age
    if (y > g.h + p.coin * 2) return
    drawCoin(c, g.dpr, x, y, p.coin * mix(0.6, 1.9, clamp(age / 0.8)), age * (2 + 3 * v) + v, u * 4)
  })
}

function heapUp(c: CanvasRenderingContext2D, g: Stage, p: Plan, win: BigWin, t: number): void {
  const up = heaped(t)
  if (up <= 0) return
  c.drawImage(heapSprite(g.w, p.heap, p.coin, g.dpr), 0, g.h - p.heap * up, g.w, p.heap)
  // It glitters: a few points of light that swell and go.
  for (let n = 0; n < 16; n++) {
    const u = hash(win.id + 41, n)
    const beat = (t * 0.7 + hash(win.id + 42, n)) % 1
    const x = u * g.w
    const y = heapTop(g, p, x, t) + p.coin * (0.6 + 5 * hash(win.id + 43, n + Math.floor(t * 0.7 + hash(win.id + 42, n)) * 16))
    if (y < g.h) glint(c, x, y, p.coin * 1.5 * Math.sin(Math.PI * beat) ** 2)
  }
}

function glint(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  if (r < 0.5) return
  c.fillStyle = '#fffef0'
  c.beginPath()
  c.moveTo(x, y - r)
  c.quadraticCurveTo(x, y, x + r, y)
  c.quadraticCurveTo(x, y, x, y + r)
  c.quadraticCurveTo(x, y, x - r, y)
  c.quadraticCurveTo(x, y, x, y - r)
  c.fill()
}

/** A burst of paper as each name lands, more each time, and two cannons at the slam. */
function confetti(c: CanvasRenderingContext2D, g: Stage, p: Plan, win: BigWin, t: number): void {
  TIERS[win.slot].forEach((x, i) => {
    const age = t - x.at
    if (age < 0 || age > 2.6) return
    const slam = x.at === SLAM
    const n = (slam ? 130 : 26 + i * 16) * (p.jackpot ? 1.35 : 1) * (g.still ? 0.35 : 1)
    const size = clamp(g.h * 0.012, 3, 8)
    c.globalAlpha = clamp((2.6 - age) / 0.6)
    for (let k = 0; k < n; k++) {
      const u = hash(win.id + 51 + i, k)
      const v = hash(win.id + 61 + i, k)
      const s = k % 2 ? 1 : -1
      // Paper leaves fast and then hangs: the air stops it.
      const go = (1 - Math.exp(-3.2 * age)) / 3.2
      const a = slam ? -Math.PI / 2 - s * (0.15 + 0.75 * u) : u * TAU
      const speed = g.h * (slam ? 2.2 + 2.2 * v : 1.1 + 2 * v)
      const px = (slam ? (s < 0 ? 0 : g.w) : p.cx) + Math.cos(a) * speed * go * (slam ? 1.5 : 1.6) + Math.sin(age * 5 + k) * size
      const py = (slam ? g.h * 0.8 : p.titleY) + Math.sin(a) * speed * go + g.h * 0.12 * age * age
      c.save()
      c.translate(px, py)
      c.rotate(u * 9 + age * (v - 0.5) * 9)
      c.scale(1, Math.cos(age * (4 + 5 * v) + k))
      c.fillStyle = CONFETTI[k % CONFETTI.length]!
      c.fillRect(-size, -size * 0.55, size * 2, size * 1.1)
      c.restore()
    }
    c.globalAlpha = 1
  })
}

const dollars = (n: number): string => `$${n.toLocaleString('en-US')}`

/** The digits each in a cell of one width, so a rolling number holds still. */
function digitCells(c: CanvasRenderingContext2D, text: string): { width: number; at: number[] } {
  const cell = c.measureText('0').width
  let width = 0
  const at = [...text].map((ch) => {
    const w = ch >= '0' && ch <= '9' ? cell : c.measureText(ch).width
    width += w
    return width - w / 2
  })
  return { width, at }
}

function words(
  c: CanvasRenderingContext2D,
  g: Stage,
  p: Plan,
  win: BigWin,
  t: number,
  tier: number,
  heat: Heat,
  since: number,
  leaving: number,
  ball: { x: number; y: number; r: number },
): void {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  const slammed = t >= SLAM
  const gone = 1 - leaving
  if (gone <= 0.02) return
  // A pool of dark for them to stand in, over the coins.
  const dark = during(t, COUNT_FROM - 0.3, COUNT_FROM + 0.3) * gone
  glow(c, '#16021f', p.cx, mix(p.titleY, p.digitsY, 0.6), g.words.w * 0.56, (p.title + p.digits) * 1.15, 0.9 * dark)

  if (tier < 0) {
    // What the bin pays, up out of it with the ball.
    const k = during(t, 0.35, 0.8) * (1 - during(t, 1.15, COUNT_FROM))
    if (k <= 0) return
    c.save()
    c.globalAlpha = k
    c.translate(ball.x, Math.min(ball.y + ball.r * 1.05, p.digitsY))
    c.scale(mix(0.5, 1, k), mix(0.5, 1, k))
    letters(c, SLOT_LOOK[win.slot].label, p.digits, true, [0], p.jackpot ? GOLD.letters : PINK.letters, 0)
    c.restore()
    return
  }

  const name = TIERS[win.slot][tier]!.name
  const land = clamp(since / 0.18)
  const big = g.still ? 1 : slammed ? mix(2.6, 1, kick(land)) : mix(2, 1, kick(land))
  c.save()
  c.globalAlpha = clamp(land * 2.5) * clamp(gone * 2)
  c.translate(p.cx, p.titleY)
  c.scale(big * gone, big * gone)
  letters(c, name, p.titles[tier]!, true, [0], heat.letters, p.jackpot && slammed ? t : 0)
  c.restore()

  const swell = slammed ? 1 + (g.still ? 0 : 0.09 * Math.max(0, 1 - since / 0.4) ** 2) : mix(0.74, 0.9, climb(t))
  c.save()
  c.globalAlpha = clamp((t - COUNT_FROM) / 0.15) * clamp(gone * 2)
  c.translate(p.cx, p.digitsY)
  c.scale(swell * gone, swell * gone)
  c.font = `900 ${p.digits}px ${FONT}`
  c.fontStretch = 'expanded'
  const text = dollars(counted(win, t))
  const cells = digitCells(c, text)
  const gold = slammed ? (['#ffffff', '#fff3a0', '#ffc21f'] as const) : (['#ffffff', '#fff6c8', '#ffd24a'] as const)
  letters(c, text, p.digits, false, cells.at.map((x) => x - cells.width / 2), gold, 0)
  c.restore()
}

/**
 * Big solid letters around 0, 0, set like the machine's logo: a dark outline, a block of colour under them, a
 * gradient from top to foot (or a slow rainbow across, from `rainbow` seconds), and a shine along their tops. `at`
 * places each character, or the whole word when there is one place.
 */
function letters(
  c: CanvasRenderingContext2D,
  text: string,
  size: number,
  italic: boolean,
  at: readonly number[],
  fill: Heat['letters'],
  rainbow: number,
): void {
  c.font = `${italic ? 'italic ' : ''}900 ${size}px ${FONT}`
  c.fontStretch = 'expanded'
  const chars = at.length === 1 ? [text] : [...text]
  const each = (paint: (s: string, x: number) => void) => chars.forEach((s, i) => paint(s, at[i]!))
  const deep = size * 0.1
  c.strokeStyle = INK
  c.lineWidth = size * 0.2
  for (const y of [deep, deep * 0.5, 0]) each((s, x) => c.strokeText(s, x, y))
  c.fillStyle = fill[2]
  for (let y = deep; y > 0; y -= Math.max(1, size * 0.02)) each((s, x) => c.fillText(s, x, y))
  c.fillStyle = 'rgba(44, 6, 38, 0.45)'
  each((s, x) => c.fillText(s, x, deep))
  c.strokeStyle = INK
  c.lineWidth = size * 0.05
  each((s, x) => c.strokeText(s, x, 0))
  let gr = c.createLinearGradient(0, -size * 0.4, 0, size * 0.38)
  gr.addColorStop(0, fill[0])
  gr.addColorStop(0.45, fill[1])
  gr.addColorStop(1, fill[2])
  if (rainbow) {
    const half = c.measureText(text).width / 2
    gr = c.createLinearGradient(-half, 0, half, 0)
    const shift = 360 - ((rainbow * 90) % 360)
    for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, `hsl(${(i * 60 + shift) % 360} 100% ${i % 2 ? 62 : 68}%)`)
  }
  c.fillStyle = gr
  each((s, x) => c.fillText(s, x, 0))
  c.save()
  c.beginPath()
  c.rect(-size * 20, -size, size * 40, size * 0.86)
  c.clip()
  c.globalAlpha *= 0.4
  c.fillStyle = '#ffffff'
  each((s, x) => c.fillText(s, x, 0))
  c.restore()
}
