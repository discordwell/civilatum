// The little guy, drawn a pixel at a time on a small canvas that is blown up hard-edged. Everything is worked out from the
// second of the scene, so any moment of it can be drawn on its own and nothing moves while the game is paused.

/** Colours of the picture. */
const C = {
  body: '#d77d5c',
  light: '#eda183',
  shade: '#a9553b',
  deep: '#7c3a29',
  eye: '#1d1210',
  hat: '#5b3322',
  hatLight: '#7d4a31',
  hatDark: '#3b2017',
  band: '#f2c14e',
  steel: '#c9d2dc',
  steelDark: '#6d7886',
  grip: '#4a2c1e',
  cream: '#fff1d6',
  word: '#ffd35c',
  wordEdge: '#c2491d',
  wordDeep: '#5a1d14',
  smoke: ['#fff6e6', '#ead9c6', '#c3a894'],
} as const

type Ctx = CanvasRenderingContext2D
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))
/** 0..1 of the way through [a, b]. */
const span = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a))
const outCubic = (x: number): number => 1 - (1 - x) ** 3
const outBack = (x: number): number => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2
const inOut = (x: number): number => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
/** Still the same number for the same n: every speck of dust has its own. */
const noise = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** The scene's beats, in seconds. */
export const BEAT = {
  stop: 1.7, // he has walked in
  fire: 2.25,
  word: 2.5,
  twirl: 3.4,
  caught: 5.3,
  raise: 5.7,
  blow: 6.9,
  again: 9.4, // the second time, slower: a ring
  holster: 11.7,
  tip: 12.5,
  iris: 13.9,
  end: 15,
} as const

// ---------- the word ----------

/** Nine by ten: letters thick enough to be shot. */
const FONT: Record<string, string[]> = {
  O: ['.#######.', '#########', '###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '#########', '.#######.'],
  N: ['###...###', '####..###', '####..###', '#####.###', '#########', '#########', '###.#####', '###..####', '###..####', '###...###'],
  E: ['#########', '#########', '###......', '###......', '#######..', '#######..', '###......', '###......', '#########', '#########'],
  S: ['.########', '#########', '###......', '###......', '########.', '.########', '......###', '......###', '#########', '########.'],
  H: ['###...###', '###...###', '###...###', '###...###', '#########', '#########', '###...###', '###...###', '###...###', '###...###'],
  T: ['#########', '#########', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...'],
}
const LW = 9
const LH = 10
const GAP = 1
const wide = (word: string): number => word.length * LW + (word.length - 1) * GAP

function letters(g: Ctx, word: string, x: number, y: number, k: number, drop: (i: number) => number, colour: string): void {
  g.fillStyle = colour
  for (let i = 0; i < word.length; i++) {
    const rows = FONT[word[i]!]!
    const lx = x + i * (LW + GAP) * k
    const ly = Math.round(y + drop(i))
    for (let r = 0; r < LH; r++) {
      for (let c = 0; c < LW; c++) {
        if (rows[r]![c] !== '#') continue
        let c2 = c
        while (c2 + 1 < LW && rows[r]![c2 + 1] === '#') c2++
        g.fillRect(lx + c * k, ly + r * k, (c2 - c + 1) * k, k)
        c = c2
      }
    }
  }
}

// ---------- the gun ----------

/** Pointing right, its trigger guard (where a finger goes) at GUN_AT. s steel, d dark steel, g grip, l light. */
const GUN = [
  '...........d.',
  'dlllllllllls.',
  'dsssssssssss.',
  'dsddssdddddd.',
  'gsddssd......',
  'gggdd.d......',
  '.ggg.d.......',
  '.gggg........',
  '..ggg........',
  '..ggg........',
]
const GUN_AT = [5, 5] as const
const GUN_INK: Record<string, string> = { s: C.steel, d: C.steelDark, g: C.grip, l: C.cream }

/** The gun turned by `a` radians about its trigger guard at (x, y); `flip` points it left. Returns where the muzzle is. */
function gun(g: Ctx, x: number, y: number, a: number, k: number, flip = false): [number, number] {
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const f = flip ? -1 : 1
  const R = 14 * k
  for (let py = -R; py <= R; py++) {
    for (let px = -R; px <= R; px++) {
      const u = (cos * px * f + sin * py) / k + GUN_AT[0] + 0.5
      const v = (-sin * px * f + cos * py) / k + GUN_AT[1] + 0.5
      const ink = GUN_INK[GUN[Math.floor(v)]?.[Math.floor(u)] ?? '.']
      if (!ink) continue
      g.fillStyle = ink
      g.fillRect(Math.round(x + px), Math.round(y + py), 1, 1)
    }
  }
  const mx = (11.5 - GUN_AT[0]) * k
  const my = (1.5 - GUN_AT[1]) * k
  return [x + f * (cos * mx - sin * my), y + sin * mx + cos * my]
}

// ---------- the guy ----------

interface Pose {
  x: number // the middle of him
  ground: number
  bob: number // up is positive
  squash: number // pixels shorter and wider
  lean: number // pixels the top is pushed right
  step: number // 0..1 of a walk cycle; -1 standing
  eyes: 'open' | 'narrow' | 'shut' | 'wink' | 'wide' | 'happy'
  look: number // -1, 0, 1: where the eyes go
  mouth: 'none' | 'smirk' | 'o' | 'grin'
  cheeks: number // 0..1 puffed
  hat: number // pixels it is lifted
  hatTilt: number // pixels
  left: [number, number] // his hands, from the middle of the body
  right: [number, number]
}

const BW = 42
const BH = 27
const LEG = 8

function box(g: Ctx, x: number, y: number, w: number, h: number, ink: string): void {
  g.fillStyle = ink
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function arm(g: Ctx, sx: number, sy: number, hx: number, hy: number): void {
  const n = Math.max(2, Math.ceil(Math.hypot(hx - sx, hy - sy) / 2))
  for (let i = 0; i <= n; i++) {
    const u = i / n
    box(g, sx + (hx - sx) * u - 3, sy + (hy - sy) * u - 2, 6, 6, C.shade)
  }
  for (let i = 0; i <= n; i++) {
    const u = i / n
    box(g, sx + (hx - sx) * u - 3, sy + (hy - sy) * u - 3, 6, 5, C.body)
  }
  box(g, hx - 4, hy - 4, 8, 8, C.shade)
  box(g, hx - 4, hy - 4, 8, 6, C.light)
}

/** Draws him; the hand in front is drawn by the caller after whatever it holds. */
function guy(g: Ctx, p: Pose): { top: number; mid: number; bodyY: number } {
  const w = BW + p.squash * 2
  const h = BH - p.squash
  const feet = p.ground
  const bottom = feet - LEG - p.bob
  const y = bottom - h
  const x = p.x - w / 2
  // His shadow, long, away from the low sun.
  g.fillStyle = 'rgba(40, 10, 20, 0.4)'
  for (let i = 0; i < 30; i++) g.fillRect(Math.round(x + 2 + i * 1.6), feet + Math.floor(i / 6), Math.round(w - i * 0.6), 1)
  // Four legs, two and two.
  for (let i = 0; i < 4; i++) {
    const lx = x + 4 + [0, 8, w - 21, w - 13][i]!
    const ph = p.step < 0 ? 0 : Math.sin(2 * Math.PI * (p.step + (i % 2 ? 0.5 : 0)))
    const up = Math.max(0, Math.round(ph * 3))
    box(g, lx + Math.round(ph * 2), bottom - 1, 6, LEG + p.bob + 1 - up, C.shade)
    box(g, lx + Math.round(ph * 2), bottom - 1, 4, LEG + p.bob + 1 - up, C.body)
  }
  // The body, leaning in steps.
  for (let r = 0; r < h; r++) {
    const off = Math.round(p.lean * (1 - r / h))
    const in1 = r === 0 || r === h - 1 ? 1 : 0
    box(g, x + off + in1, y + r, w - in1 * 2, 1, r < 3 ? C.light : r > h - 5 ? C.shade : C.body)
    box(g, x + off + w - 4, y + r, 3, 1, C.shade)
  }
  const lean = (r: number): number => Math.round(p.lean * (1 - r / h))
  // The holster, on a belt.
  box(g, x + lean(h - 4) + 1, bottom - 5, w - 2, 3, C.hatDark)
  box(g, x + lean(h - 4) + w / 2 - 3, bottom - 6, 6, 5, C.band)
  // The face.
  const fy = y + 5
  const fx = p.x + lean(9) + p.look * 2
  const eye = (ex: number, kind: Pose['eyes']): void => {
    if (kind === 'open') box(g, ex, fy, 4, 7, C.eye), box(g, ex, fy, 2, 2, C.cream)
    else if (kind === 'wide') box(g, ex - 1, fy - 2, 6, 10, C.eye), box(g, ex, fy - 1, 2, 3, C.cream)
    else if (kind === 'narrow') box(g, ex - 1, fy + 3, 6, 3, C.eye), box(g, ex - 1, fy + 1, 6, 2, C.shade)
    else if (kind === 'shut') box(g, ex - 1, fy + 4, 6, 1, C.eye), box(g, ex - 2, fy + 3, 1, 1, C.eye), box(g, ex + 5, fy + 3, 1, 1, C.eye)
    else if (kind === 'happy') box(g, ex - 1, fy + 3, 1, 2, C.eye), box(g, ex, fy + 2, 4, 1, C.eye), box(g, ex + 4, fy + 3, 1, 2, C.eye)
  }
  eye(fx - 11, p.eyes === 'wink' ? 'happy' : p.eyes)
  if (p.eyes === 'wink') {
    for (let i = 0; i < 3; i++) box(g, fx + 7 + i, fy + 2 + i, 2, 1, C.eye), box(g, fx + 7 + i, fy + 6 - i, 2, 1, C.eye)
  } else eye(fx + 7, p.eyes)
  if (p.cheeks > 0) {
    const c = Math.round(2 + p.cheeks * 4)
    box(g, p.x + lean(16) - w / 2 - c + 3, fy + 6 - c / 2, c + 2, c + 3, C.light)
    box(g, p.x + lean(16) + w / 2 - 5, fy + 6 - c / 2, c + 2, c + 3, C.light)
    box(g, fx - 15, fy + 9, 5, 2, '#e8806a')
    box(g, fx + 11, fy + 9, 5, 2, '#e8806a')
  }
  if (p.mouth === 'smirk') box(g, fx - 2, fy + 11, 8, 1, C.eye), box(g, fx + 6, fy + 10, 1, 1, C.eye), box(g, fx + 7, fy + 9, 1, 1, C.eye)
  else if (p.mouth === 'o') box(g, fx - 1, fy + 9, 5, 5, C.eye), box(g, fx, fy + 10, 3, 3, '#6d2a22')
  else if (p.mouth === 'grin') box(g, fx - 5, fy + 9, 13, 5, C.eye), box(g, fx - 4, fy + 9, 11, 2, C.cream)
  // The hat.
  const hx = p.x + lean(0)
  const hy = y - Math.round(p.hat)
  const t = p.hatTilt
  for (let i = -26; i < 26; i++) {
    const curl = Math.abs(i) > 20 ? 2 : Math.abs(i) > 14 ? 1 : 0
    const ty = Math.round((i / 26) * -t)
    box(g, hx + i, hy - curl + ty, 1, 3, C.hat)
    box(g, hx + i, hy - curl + ty, 1, 1, C.hatLight)
  }
  for (let r = 0; r < 13; r++) {
    const cw = r > 9 ? 26 : r > 3 ? 24 - (r === 4 ? 0 : 0) : 24 - (3 - r) * 2
    const ty = Math.round(t * 0.25)
    const dent = r < 2 ? 4 : 0
    box(g, hx - cw / 2 + Math.round(t * 0.4 * (1 - r / 13)), hy - 13 + r + ty, cw, 1, r >= 9 && r < 12 ? C.band : C.hat)
    if (dent) box(g, hx - 3 + Math.round(t * 0.4), hy - 13 + r + ty, 6, 1, r === 0 ? 'rgba(0,0,0,0)' : C.hatDark)
    if (r < 9) box(g, hx - cw / 2 + Math.round(t * 0.4 * (1 - r / 13)), hy - 13 + r + ty, 3, 1, C.hatLight)
  }
  return { top: hy - 13, mid: y + h / 2, bodyY: y }
}

// ---------- the smoke ----------

function puff(g: Ctx, x: number, y: number, r: number, ink: string, alpha: number): void {
  if (r < 0.8 || alpha <= 0.02) return
  g.globalAlpha = Math.min(1, alpha)
  g.fillStyle = ink
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const half = Math.sqrt(Math.max(0, r * r - dy * dy))
    if (half > 0) g.fillRect(Math.round(x - half), Math.round(y + dy), Math.max(1, Math.round(half * 2)), 1)
  }
  g.globalAlpha = 1
}

/** A lazy curl off a hot barrel: from `from` for `age` seconds, rising. */
function wisp(g: Ctx, x: number, y: number, t: number, strength: number): void {
  for (let i = 0; i < 16; i++) {
    const life = (t * 0.55 + i / 16) % 1
    const sway = Math.sin(life * 7 + t * 1.3) * (2 + life * 7)
    puff(g, x + sway, y - life * 40, 0.8 + life * 2.6, C.smoke[life < 0.4 ? 0 : life < 0.75 ? 1 : 2]!, strength * (1 - life) * 0.9)
  }
}

/** What he blows off it: a jet that slows, swells and climbs. */
function plume(g: Ctx, x: number, y: number, t: number, from: number, len: number, reach: number): void {
  for (let i = 0; i < 64; i++) {
    const born = from + (i / 64) * len
    const age = t - born
    if (age <= 0 || age > 3.6) continue
    // Out fast, then it stops, swells, and drifts up and back across the word.
    const go = outCubic(Math.min(1, age / 1.1))
    const px = x + go * reach * (0.45 + noise(i) * 0.6) - Math.max(0, age - 1) ** 2 * 7
    const py = y - go * 6 - age * age * 7 + (noise(i + 50) - 0.5) * (4 + go * 20)
    puff(g, px, py, 1.4 + go * (4 + noise(i + 9) * 6), C.smoke[i % 3]!, (1 - age / 3.6) * 0.95)
  }
}

/** The ring: out of his mouth, wobbling, wider and wider, up over the word. */
function ring(g: Ctx, x: number, y: number, t: number, from: number, toX: number, toY: number): void {
  const age = t - from
  if (age <= 0 || age > 3.6) return
  const go = outCubic(age / 3.6)
  const cx = x + (toX - x) * go
  const cy = y + (toY - y) * go
  const R = 4 + go * 26
  const n = 40
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const wob = 1 + 0.09 * Math.sin(a * 3 + t * 3)
    puff(g, cx + Math.cos(a) * R * wob, cy + Math.sin(a) * R * 0.62 * wob, 1.6 + go * 2.2, C.smoke[i % 2]!, (1 - age / 3.6) * 0.9)
  }
}

// ---------- the scene ----------

function dusk(g: Ctx, W: number, H: number, ground: number, sunX: number, t: number): void {
  const bands = ['#2b1636', '#43203f', '#6a2c44', '#983d3f', '#c65a38', '#e88537', '#f7b04a']
  const top = ground
  bands.forEach((b, i) => box(g, 0, Math.floor((i / bands.length) ** 0.8 * top), W, top, b))
  const r = Math.round(Math.min(W, H) * 0.2)
  const sy = ground - Math.round(r * 0.35)
  for (let dy = -r; dy <= r; dy++) {
    if (sy + dy > ground) break
    const half = Math.sqrt(r * r - dy * dy)
    if (dy > 0 && dy % 4 === 3) continue // the haze lies across it
    box(g, sunX - half, sy + dy, half * 2, 1, '#fff0b0')
  }
  // Mesas, a cactus, and the street.
  for (const [mx, mw, mh] of [[0.02, 0.22, 0.12], [0.72, 0.34, 0.16], [0.4, 0.14, 0.06]] as const) {
    const h = Math.round(ground * mh)
    for (let i = 0; i < h; i++) box(g, mx * W - (h - i < 3 ? 0 : (i / h) * 4), ground - h + i, mw * W + (i / h) * 8, 1, '#7a2f3a')
  }
  const cx = Math.round(W * 0.9)
  const ch = Math.round(H * 0.16)
  box(g, cx, ground - ch, 5, ch, '#3f1d33')
  box(g, cx - 6, ground - ch * 0.75, 4, ch * 0.3, '#3f1d33')
  box(g, cx - 6, ground - ch * 0.5, 7, 4, '#3f1d33')
  box(g, cx + 7, ground - ch * 0.9, 4, ch * 0.35, '#3f1d33')
  box(g, cx + 4, ground - ch * 0.62, 7, 4, '#3f1d33')
  box(g, 0, ground, W, H - ground, '#8a3f2e')
  box(g, 0, ground, W, 1, '#f3a75a')
  for (let i = 0; i < 26; i++) box(g, noise(i) * W, ground + 3 + noise(i + 80) * (H - ground), 2 + noise(i + 7) * 6, 1, i % 2 ? '#a5533a' : '#6c2f26')
  // A tumbleweed, because of course.
  const tx = -14 + t * W * 0.14
  if (tx < W + 14) {
    const hop = Math.abs(Math.sin(t * 3.1)) * 7
    for (let i = 0; i < 26; i++) {
      const a = i * 0.9 + t * 5
      const rr = 3 + noise(i + 3) * 4
      box(g, tx + Math.cos(a) * rr, ground - 5 - hop + Math.sin(a) * rr, 2, 1, '#5c3524')
    }
  }
}

/** The room he needs to each side of his middle: an arm at the left, the gun at the right. */
const REACH = { left: 31, right: 52 }

/**
 * Draws second `t` of it on a canvas of W x H pixels. `calm`: no shaking and no flash (prefers-reduced-motion).
 * `face`: what your face covers of its width, at one side of it.
 */
export function drawOneShot(g: Ctx, W: number, H: number, t: number, calm: boolean, face: { from: number; to: number } | null): void {
  g.imageSmoothingEnabled = false
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalAlpha = 1
  const ground = H - Math.max(14, Math.round(H * 0.1))
  const usual = Math.round(W * 0.47)
  const atRight = face !== null && face.from + face.to > W
  const free = !face ? [0, W] as const : atRight ? [0, face.from] as const : [face.to, W] as const
  const home = Math.round(Math.max(free[0] + REACH.left, Math.min(usual, free[1] - REACH.right)))

  const since = t - BEAT.fire
  const slam = t - BEAT.word - 0.16
  const jolt = calm ? 0 : (since > 0 ? Math.max(0, 1 - since / 0.3) * 4 : 0) + (slam > 0 ? Math.max(0, 1 - slam / 0.35) * 5 : 0)
  const sx = Math.round(Math.sin(t * 95) * jolt)
  const sy = Math.round(Math.cos(t * 81) * jolt)
  g.save()
  g.translate(sx, sy)
  dusk(g, W, H, ground, Math.round(W * 0.24) + home - usual, t)

  // ---- how he stands at this second ----
  const p: Pose = { x: home, ground: ground + 7, bob: 0, squash: 0, lean: 0, step: -1, eyes: 'open', look: 0, mouth: 'none', cheeks: 0, hat: 0, hatTilt: 0, left: [-25, 8], right: [25, 8] }
  const breath = Math.sin(t * 2.4)
  if (t < BEAT.stop) {
    const u = t / BEAT.stop
    p.x = -34 + (home + 34) * (u < 0.86 ? (u / 0.86) * 0.96 : 0.96 + outBack(span(u, 0.86, 1)) * 0.04)
    p.step = (t * 1.9) % 1
    p.bob = Math.round(Math.abs(Math.sin(t * 1.9 * Math.PI * 2)) * 2)
    p.lean = Math.sin(t * 1.9 * Math.PI) * 4
    p.hat = p.bob ? 1 : 0
    p.eyes = 'narrow'
    p.look = 1
    p.left = [-25 + Math.sin(t * 12) * 2, 8 + Math.cos(t * 12) * 2]
    p.right = [25 + Math.sin(t * 12) * 2, 9 - Math.cos(t * 12) * 2]
  } else if (t < BEAT.fire) {
    // He looks at you. Then he sinks.
    p.eyes = 'narrow'
    p.squash = Math.round(outCubic(span(t, 1.95, 2.2)) * 4)
    p.right = [23, 12]
    p.hatTilt = 2
  } else if (t < BEAT.twirl) {
    const k = since < 0.09 ? 1 : Math.max(0, 1 - outBack(span(since, 0.09, 0.7)))
    p.x = home - Math.round(9 * k)
    p.lean = -6 * k
    p.squash = Math.round(3 * k)
    p.hat = since < 0.35 ? Math.round(8 * Math.sin(span(since, 0, 0.35) * Math.PI)) : 0
    p.eyes = since < 0.16 ? 'shut' : t < BEAT.word + 0.5 ? 'wide' : 'happy'
    p.look = 0
    p.mouth = t > BEAT.word + 0.5 ? 'smirk' : 'none'
    p.right = [22, -20]
  } else if (t < BEAT.caught + 0.4) {
    p.eyes = t < BEAT.caught ? 'happy' : 'narrow'
    p.mouth = 'smirk'
    p.look = 1
    p.bob = t < BEAT.caught ? Math.round(Math.abs(Math.sin(t * 9))) : 0
    p.right = [30, 0]
  } else if (t < BEAT.holster) {
    // Up it comes, in front of his face. In, and out. And once more, slower.
    const up = outBack(span(t, BEAT.caught + 0.4, BEAT.raise + 0.2))
    p.right = [30 - 6 * up, -6 * up + 2]
    p.look = 1
    p.mouth = 'smirk'
    p.eyes = 'narrow'
    const breathIn = (from: number, to: number): number => (t >= from && t < to ? inOut(span(t, from, to)) : 0)
    const blowing = (from: number, len: number): boolean => t >= from && t < from + len
    const draw1 = breathIn(BEAT.raise + 0.3, BEAT.blow)
    const draw2 = breathIn(BEAT.again - 0.9, BEAT.again)
    const full = Math.max(draw1, draw2)
    p.cheeks = full
    p.squash = Math.round(-3 * full)
    p.lean = -4 * full
    if (full > 0) p.eyes = 'shut', p.mouth = 'none'
    if (blowing(BEAT.blow, 1)) p.eyes = 'shut', p.mouth = 'o', p.lean = 6, p.cheeks = 0.4 * (1 - span(t, BEAT.blow, BEAT.blow + 1))
    else if (t >= BEAT.blow + 1 && t < BEAT.again - 0.9) p.eyes = 'happy', p.mouth = 'smirk'
    if (blowing(BEAT.again, 0.7)) p.eyes = 'happy', p.mouth = 'o', p.lean = 3
    else if (t >= BEAT.again + 0.7) p.eyes = 'happy', p.mouth = 'smirk', p.look = 0
  } else {
    p.eyes = 'open'
    p.mouth = 'smirk'
    p.right = [26, 10]
    if (t >= BEAT.tip) {
      const u = span(t, BEAT.tip, BEAT.tip + 0.35)
      const d = span(t, BEAT.tip + 1.1, BEAT.tip + 1.4)
      const lift = outBack(u) * (1 - d)
      p.hat = 7 * lift
      p.hatTilt = -5 * lift
      p.left = [-25 + 1 * lift, 8 - 27 * lift]
      p.eyes = t > BEAT.tip + 0.45 ? 'wink' : 'open'
      p.mouth = t > BEAT.tip + 0.45 ? 'grin' : 'smirk'
    }
  }
  if (p.step < 0 && t > BEAT.word + 0.6 && breath > 0.6) p.bob += 1

  // ---- the word, behind him ----
  const lines = W >= H * 1.7 ? ['ONESHOT'] : ['ONE', 'SHOT']
  const widest = Math.max(...lines.map(wide))
  const k = Math.max(1, Math.min(Math.floor((W - 8) / widest), Math.floor((ground - 50) / (lines.length * (LH + 1.5)))))
  const lh = LH * k + Math.round(k * 1.6)
  const hatTop = ground + 7 - LEG - BH - 13
  const wy = Math.max(3, Math.min(Math.round(H * 0.05) + 2, hatTop - lines.length * lh + k * 2))
  const wx = Math.max(4, Math.round(W * 0.03) + 2)
  if (t >= BEAT.word) {
    let n = 0
    for (const [li, line] of lines.entries()) {
      const at = n
      n += line.length
      const drop = (i: number): number => {
        const u = span(t, BEAT.word + (at + i) * 0.035, BEAT.word + (at + i) * 0.035 + 0.16)
        const settle = t - (BEAT.word + (at + i) * 0.035 + 0.16)
        return u < 1 ? -H * 0.7 * (1 - u * u) : settle < 0.5 ? -Math.abs(Math.sin(settle * 13)) * 5 * (1 - settle / 0.5) : 0
      }
      const y = wy + li * lh
      letters(g, line, wx + k, y + k + Math.ceil(k / 2), k, drop, C.wordDeep)
      letters(g, line, wx + Math.ceil(k / 2), y + Math.ceil(k / 2), k, drop, C.wordEdge)
      letters(g, line, wx, y, k, drop, C.word)
    }
    // The hole, through the first O's shoulder, with the sky in it.
    if (slam > 0) {
      const hx = wx + 1.2 * k
      const hy = wy + 1.2 * k
      puff(g, hx, hy, k * 1.25, C.wordDeep, 1)
      puff(g, hx, hy, k * 0.8, '#43203f', 1)
      g.fillStyle = C.wordDeep
      for (const [dx, dy, l] of [[1.5, 0.4, 2], [-0.6, 1.7, 1.5], [0.8, 1.6, 2.2]] as const) for (let i = 0; i < l * k; i++) g.fillRect(Math.round(hx + dx * k * 0.6 + i * dx * 0.5), Math.round(hy + dy * k * 0.6 + i * dy * 0.5), 1, 1)
    }
  }

  // ---- him, and what he holds ----
  const { bodyY } = guy(g, p)
  const armY = bodyY + 14
  const L = [p.x + p.left[0], armY + p.left[1]] as const
  arm(g, p.x - 18, armY + 2, L[0], L[1])
  const RX = p.x + p.right[0]
  const RY = armY + p.right[1]
  let muzzle: [number, number] | null = null
  if (t >= BEAT.fire && t < BEAT.holster) {
    let a: number
    if (t < BEAT.twirl) a = -1.25 - 0.5 * Math.max(0, 1 - since / 0.25)
    else if (t < BEAT.caught) {
      const u = span(t, BEAT.twirl, BEAT.caught)
      a = -1.25 - outCubic(u) * Math.PI * 2 * 5 + 1.25 * u
      // The spin leaves arcs.
      const fast = 1 - u
      g.globalAlpha = 0.5 * fast
      for (let i = 0; i < 26; i++) box(g, RX + Math.cos(a + i * 0.12) * 17, RY + Math.sin(a + i * 0.12) * 17, 2, 2, C.cream)
      g.globalAlpha = 1
    } else a = -Math.PI / 2 * outBack(span(t, BEAT.caught + 0.4, BEAT.raise + 0.2))
    arm(g, p.x + 18, armY + 2, RX, RY)
    muzzle = gun(g, RX, RY, a, 1.7)
    box(g, RX - 4, RY - 1, 8, 6, C.light)
    box(g, RX - 4, RY + 4, 8, 2, C.shade)
  } else if (t >= BEAT.holster && t < BEAT.tip) {
    // Two turns down, and home.
    const u = span(t, BEAT.holster, BEAT.tip - 0.25)
    if (u < 1) gun(g, RX + 2, RY - 14 + 14 * u, -Math.PI / 2 - u * Math.PI * 4.5, 1.7)
    arm(g, p.x + 18, armY + 2, RX, RY - (1 - u) * 10)
  } else arm(g, p.x + 18, armY + 2, RX, RY)
  if (t >= BEAT.holster + 0.55) box(g, p.x + BW / 2 - 6, bodyY + BH - 9, 6, 9, C.grip)

  // ---- the shot ----
  if (muzzle && since >= 0 && since < 0.12) {
    const [mx, my] = muzzle
    for (let i = 0; i < 9; i++) {
      const a = -1.25 + (i - 4) * 0.36
      const len = (i % 2 ? 14 : 26) * (1 - since / 0.2)
      for (let j = 0; j < len; j++) box(g, mx + Math.cos(a) * j - 1, my + Math.sin(a) * j - 1, j < len * 0.5 ? 4 : 2, j < len * 0.5 ? 4 : 2, j < len * 0.45 ? '#ffffff' : '#ffd35c')
    }
  }
  // The casing: out, down, bounces, and rolls about for ages.
  if (since > 0.05) {
    const u = since - 0.05
    const land = 0.75
    const cx = home + 18 + Math.min(u, land) * 34 + (u > land ? outCubic(span(u, land, 5)) * W * 0.13 : 0)
    const arc = u < land ? -70 * u + 125 * u * u : -Math.abs(Math.sin((u - land) * 7)) * 7 * Math.max(0, 1 - (u - land) / 1.1)
    const cy = u < land ? Math.min(ground + 9, armY - 8 + arc) : ground + 9 + arc
    const turn = Math.floor(u * (u < 1.8 ? 14 : 5)) % 2 && u < 5
    box(g, cx, cy, turn ? 2 : 5, turn ? 5 : 2, C.band)
    box(g, cx, cy, turn ? 2 : 1, turn ? 1 : 2, C.cream)
  }

  // ---- the smoke, in front of everything: it is what he came for ----
  if (muzzle) {
    const blown = (t > BEAT.blow && t < BEAT.blow + 1.5) || (t > BEAT.again && t < BEAT.again + 0.9)
    if (since > 0.15 && !blown && (t < BEAT.twirl || t > BEAT.caught)) wisp(g, muzzle[0], muzzle[1], t, Math.min(1, since) * (t > BEAT.again ? 0.4 : 1))
  }
  const mouthX = home + 8
  const mouthY = bodyY + 20
  if (t > BEAT.blow) plume(g, home + 27, mouthY - 16, t, BEAT.blow, 0.95, Math.min(W * 0.36, Math.max(24, free[1] - home - 36)))
  ring(g, mouthX + 10, mouthY - 12, t, BEAT.again + 0.1, W * 0.62, wy + lh * 0.9)
  // Feet kick up dust as he comes in, and where he stops.
  for (let i = 0; i < 7; i++) {
    const at = 0.2 + i * 0.26
    const age = t - at
    if (age > 0 && age < 0.7) puff(g, -34 + (home + 34) * (at / BEAT.stop) - 14 - age * 10, ground + 6 - age * 7, 2 + age * 6, '#d98f5e', 0.7 * (1 - age / 0.7))
  }
  // The wink has a star in it.
  const star = t - (BEAT.tip + 0.5)
  if (star > 0 && star < 0.6) {
    const r = Math.round(Math.sin((star / 0.6) * Math.PI) * 9)
    const x = p.x + 19
    const y = bodyY + 7
    for (let i = -r; i <= r; i++) box(g, x + i, y, 1, Math.abs(i) < 2 ? 2 : 1, '#ffffff'), box(g, x, y + i, Math.abs(i) < 2 ? 2 : 1, 1, '#ffffff')
  }
  g.restore()

  if (!calm && since >= 0 && since < 0.05) {
    g.fillStyle = 'rgba(255, 244, 214, 0.75)'
    g.fillRect(0, 0, W, H)
  }
  // The iris closes on the wink.
  if (t > BEAT.iris) {
    // Down to his face, a look at it, and shut.
    const face = 30
    const R = t < BEAT.end - 0.25 ? face + (Math.hypot(W, H) * 0.75 - face) * (1 - outCubic(span(t, BEAT.iris, BEAT.iris + 0.45))) : face * (1 - span(t, BEAT.end - 0.25, BEAT.end - 0.08))
    const cx = home + 2
    const cy = bodyY + 6
    g.fillStyle = '#120a10'
    for (let y = 0; y < H; y++) {
      const half = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2))
      if (half <= 0) g.fillRect(0, y, W, 1)
      else {
        g.fillRect(0, y, Math.max(0, Math.round(cx - half)), 1)
        g.fillRect(Math.round(cx + half), y, W, 1)
      }
    }
  }
}
