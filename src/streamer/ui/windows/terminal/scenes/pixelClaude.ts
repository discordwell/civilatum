// The pixel Claude: a canvas, a pose and a second, and he is drawn. All of him is worked out from the second, so any
// moment can be drawn on its own and he stands still while the game is paused. He is about 58 of his own pixels wide
// and 35 high, 48 with a hat; whoever draws him larger scales the canvas by a whole number first. The terminals have
// him on their bar (Guy.tsx), ONESHOT makes a gunslinger of him (gunslinger.ts).
import { box, clamp01, noise, outBack, outCubic, puff, span, sprite, turned } from './pixels'
import type { Ctx, Inks, Rows } from './pixels'

/** His colours, and those of what he holds. */
export const INK = {
  body: '#d77d5c',
  light: '#eda183',
  shade: '#a9553b',
  deep: '#7c3a29',
  eye: '#1d1210',
  hat: '#5b3322',
  hatLight: '#7d4a31',
  hatDark: '#3b2017',
  band: '#f2c14e',
  bandLight: '#ffe193',
  bandDark: '#b98320',
  steel: '#c9d2dc',
  steelDark: '#6d7886',
  grip: '#4a2c1e',
  wood: '#a9713f',
  cream: '#fff1d6',
  good: '#54e0a0',
  goodDark: '#249a6a',
} as const

export const BODY = { w: 42, h: 27, leg: 8 } as const

/** On a building site white is for whoever is in charge. */
export type Hat = 'cowboy' | 'hard' | 'boss' | 'none'

/** How he stands at one second. */
export interface Stance {
  x: number // the middle of him
  ground: number
  bob: number // up is positive
  squash: number // pixels shorter and wider
  lean: number // pixels the top is pushed right
  step: number // 0..1 of a walk cycle; -1 standing
  knees: number // pixels a foot lifts as he walks
  sits: boolean
  eyes: 'open' | 'narrow' | 'shut' | 'wink' | 'wide' | 'happy' | 'sad'
  look: number // -1, 0, 1: where the eyes go
  mouth: 'none' | 'smirk' | 'o' | 'grin' | 'frown' | 'small'
  cheeks: number // 0..1 puffed
  wears: Hat
  tie: boolean // nobody has to be asked any more
  hat: number // pixels it is lifted
  hatTilt: number // pixels
  left: [number, number] // his hands, from the middle of the body
  right: [number, number]
}

export const standing = (x: number, ground: number, wears: Hat = 'none'): Stance => ({
  x, ground, bob: 0, squash: 0, lean: 0, step: -1, knees: 3, sits: false, eyes: 'open', look: 0, mouth: 'none', cheeks: 0,
  wears, tie: false, hat: 0, hatTilt: 0, left: [-25, 8], right: [25, 8],
})

export function arm(g: Ctx, sx: number, sy: number, hx: number, hy: number): void {
  const n = Math.max(2, Math.ceil(Math.hypot(hx - sx, hy - sy) / 2))
  for (let i = 0; i <= n; i++) {
    const u = i / n
    box(g, sx + (hx - sx) * u - 3, sy + (hy - sy) * u - 2, 6, 6, INK.shade)
  }
  for (let i = 0; i <= n; i++) {
    const u = i / n
    box(g, sx + (hx - sx) * u - 3, sy + (hy - sy) * u - 3, 6, 5, INK.body)
  }
  box(g, hx - 4, hy - 4, 8, 8, INK.shade)
  box(g, hx - 4, hy - 4, 8, 6, INK.light)
}

/** All of him but his arms: whoever draws him draws those with what they hold. */
export function figure(g: Ctx, p: Stance): { top: number; bodyY: number } {
  const w = BODY.w + p.squash * 2
  const h = BODY.h - p.squash
  const leg = p.sits ? 1 : BODY.leg
  const bottom = p.ground - leg - p.bob
  const y = bottom - h
  const x = p.x - w / 2
  // Four legs, two and two.
  if (!p.sits)
    for (let i = 0; i < 4; i++) {
      const lx = x + 4 + [0, 8, w - 21, w - 13][i]!
      const ph = p.step < 0 ? 0 : Math.sin(2 * Math.PI * (p.step + (i % 2 ? 0.5 : 0)))
      const up = Math.max(0, Math.round(ph * p.knees))
      box(g, lx + Math.round(ph * 2), bottom - 1, 6, leg + p.bob + 1 - up, INK.shade)
      box(g, lx + Math.round(ph * 2), bottom - 1, 4, leg + p.bob + 1 - up, INK.body)
    }
  // The body, leaning in steps.
  for (let r = 0; r < h; r++) {
    const off = Math.round(p.lean * (1 - r / h))
    const in1 = r === 0 || r === h - 1 ? 1 : 0
    box(g, x + off + in1, y + r, w - in1 * 2, 1, r < 3 ? INK.light : r > h - 5 ? INK.shade : INK.body)
    box(g, x + off + w - 4, y + r, 3, 1, INK.shade)
  }
  const lean = (r: number): number => Math.round(p.lean * (1 - r / h))
  // Sitting, his feet point at you.
  if (p.sits)
    for (const fx of [x + 4, x + 12, x + w - 18, x + w - 10]) {
      box(g, fx, bottom - 5, 6, 7, INK.shade)
      box(g, fx, bottom - 5, 6, 5, INK.light)
    }
  if (p.tie) {
    // From under his chin to over his knees.
    const kx = p.x + lean(h - 8)
    box(g, kx - 3, bottom - 8, 6, 3, '#e0455a')
    box(g, kx - 2, bottom - 5, 4, 2, '#a92438')
    for (let r = 0; r < (p.sits ? 4 : 8); r++) box(g, kx - 2 - (r > 2 ? 1 : 0), bottom - 3 + r, r > 6 ? 4 : r > 2 ? 6 : 4, 1, r % 4 === 1 ? '#ff8a96' : '#c93148')
  }
  if (p.wears === 'cowboy') {
    // The holster, on a belt.
    box(g, x + lean(h - 4) + 1, bottom - 5, w - 2, 3, INK.hatDark)
    box(g, x + lean(h - 4) + w / 2 - 3, bottom - 6, 6, 5, INK.band)
  }
  face(g, p, y, w, lean)
  hat(g, p, y, lean(0))
  return { top: y - (p.wears === 'none' ? 0 : 13), bodyY: y }
}

function face(g: Ctx, p: Stance, y: number, w: number, lean: (r: number) => number): void {
  const fy = y + 5
  const fx = p.x + lean(9) + p.look * 2
  const eye = (ex: number, kind: Stance['eyes'], side: number): void => {
    if (kind === 'open') box(g, ex, fy, 4, 7, INK.eye), box(g, ex, fy, 2, 2, INK.cream)
    else if (kind === 'wide') box(g, ex - 1, fy - 2, 6, 10, INK.eye), box(g, ex, fy - 1, 2, 3, INK.cream)
    else if (kind === 'narrow') box(g, ex - 1, fy + 3, 6, 3, INK.eye), box(g, ex - 1, fy + 1, 6, 2, INK.shade)
    else if (kind === 'shut') box(g, ex - 1, fy + 4, 6, 1, INK.eye), box(g, ex - 2, fy + 3, 1, 1, INK.eye), box(g, ex + 5, fy + 3, 1, 1, INK.eye)
    else if (kind === 'happy') box(g, ex - 1, fy + 3, 1, 2, INK.eye), box(g, ex, fy + 2, 4, 1, INK.eye), box(g, ex + 4, fy + 3, 1, 2, INK.eye)
    else if (kind === 'sad') {
      box(g, ex, fy + 2, 4, 6, INK.eye)
      box(g, ex, fy + 2, 2, 2, INK.cream)
      // The brows go up in the middle.
      for (let i = 0; i < 6; i++) box(g, ex - 1 + i, fy - 1 - Math.floor((side < 0 ? i : 5 - i) / 2), 1, 2, INK.deep)
    }
  }
  eye(fx - 11, p.eyes === 'wink' ? 'happy' : p.eyes, -1)
  if (p.eyes === 'wink') {
    for (let i = 0; i < 3; i++) box(g, fx + 7 + i, fy + 2 + i, 2, 1, INK.eye), box(g, fx + 7 + i, fy + 6 - i, 2, 1, INK.eye)
  } else eye(fx + 7, p.eyes, 1)
  if (p.cheeks > 0) {
    const c = Math.round(2 + p.cheeks * 4)
    box(g, p.x + lean(16) - w / 2 - c + 3, fy + 6 - c / 2, c + 2, c + 3, INK.light)
    box(g, p.x + lean(16) + w / 2 - 5, fy + 6 - c / 2, c + 2, c + 3, INK.light)
    box(g, fx - 15, fy + 9, 5, 2, '#e8806a')
    box(g, fx + 11, fy + 9, 5, 2, '#e8806a')
  }
  if (p.mouth === 'smirk') box(g, fx - 2, fy + 11, 8, 1, INK.eye), box(g, fx + 6, fy + 10, 1, 1, INK.eye), box(g, fx + 7, fy + 9, 1, 1, INK.eye)
  else if (p.mouth === 'o') box(g, fx - 1, fy + 9, 5, 5, INK.eye), box(g, fx, fy + 10, 3, 3, '#6d2a22')
  else if (p.mouth === 'grin') box(g, fx - 5, fy + 9, 13, 5, INK.eye), box(g, fx - 4, fy + 9, 11, 2, INK.cream)
  else if (p.mouth === 'small') box(g, fx - 1, fy + 11, 5, 1, INK.eye)
  else if (p.mouth === 'frown') box(g, fx - 1, fy + 10, 5, 1, INK.eye), box(g, fx - 2, fy + 11, 1, 2, INK.eye), box(g, fx + 4, fy + 11, 1, 2, INK.eye)
}

function hat(g: Ctx, p: Stance, y: number, lean: number): void {
  const hx = p.x + lean
  const hy = y - Math.round(p.hat)
  const t = p.hatTilt
  if (p.wears === 'hard' || p.wears === 'boss') {
    const [mid, light, dark] = p.wears === 'boss' ? ['#e6edee', '#ffffff', '#a9b9bd'] : [INK.band, INK.bandLight, INK.bandDark]
    // A dome with a ridge down the middle, and a brim.
    for (let r = 0; r < 9; r++) {
      const half = [7, 10, 12, 13, 14, 15, 15, 16, 16][r]!
      box(g, hx - half, hy - 8 + r, half * 2, 1, mid)
      box(g, hx - half, hy - 8 + r, 3, 1, light)
      box(g, hx + half - 4, hy - 8 + r, 4, 1, dark)
    }
    box(g, hx - 3, hy - 10, 6, 9, light)
    box(g, hx + 1, hy - 10, 2, 9, mid)
    box(g, hx - 21, hy, 42, 3, mid)
    box(g, hx - 21, hy + 2, 42, 1, dark)
    box(g, hx - 21, hy, 42, 1, light)
  }
  if (p.wears !== 'cowboy') return
  for (let i = -26; i < 26; i++) {
    const curl = Math.abs(i) > 20 ? 2 : Math.abs(i) > 14 ? 1 : 0
    const ty = Math.round((i / 26) * -t)
    box(g, hx + i, hy - curl + ty, 1, 3, INK.hat)
    box(g, hx + i, hy - curl + ty, 1, 1, INK.hatLight)
  }
  for (let r = 0; r < 13; r++) {
    const cw = r > 9 ? 26 : r > 3 ? 24 : 24 - (3 - r) * 2
    const ty = Math.round(t * 0.25)
    box(g, hx - cw / 2 + Math.round(t * 0.4 * (1 - r / 13)), hy - 13 + r + ty, cw, 1, r >= 9 && r < 12 ? INK.band : INK.hat)
    if (r === 1) box(g, hx - 3 + Math.round(t * 0.4), hy - 13 + r + ty, 6, 1, INK.hatDark)
    if (r < 9) box(g, hx - cw / 2 + Math.round(t * 0.4 * (1 - r / 13)), hy - 13 + r + ty, 3, 1, INK.hatLight)
  }
}

// ---------- what he holds ----------

const HAMMER: Rows = [
  '..........dssl',
  '..........dssl',
  'wwwwwwwwwwdssl',
  'wwwwwwwwwwdssl',
  '..........dssl',
  '..........dssl',
]
const HAMMER_INK: Inks = { w: INK.wood, s: INK.steel, d: INK.steelDark, l: INK.cream }

const MUG: Rows = [
  'wwwwwwwww...',
  'wbbbbbbbw...',
  'wwwwwwwwwwww',
  'wwwwwwwww..w',
  'wwwwwwwww..w',
  'wwwwwwwwwwww',
  'wwwwwwwww...',
  'wwwwwwwss...',
  '.sssssss....',
]
const MUG_INK: Inks = { w: '#eef3f3', b: '#4a2c1e', s: '#aebcbd' }

const STAMP: Rows = ['..wv..', '.wwwv.', '..wv..', '..wv..', '.dddd.', 'dddddd', 'gggggg']
const STAMP_INK: Inks = { w: INK.wood, v: '#7d5029', d: '#33424a', g: INK.goodDark }
const OK: Rows = ['.gg..g..g', 'g..g.g.g.', 'g..g.gg..', 'g..g.g.g.', '.gg..g..g']

/** The sheet he holds before him, and what stands on it once it is stamped. */
function drawSheet(g: Ctx, x: number, y: number, stamped: boolean): void {
  box(g, x - 15, y, 30, 21, '#9fb0b3')
  box(g, x - 15, y, 30, 20, '#f7f4ea')
  for (const [i, w] of [20, 24, 14].entries()) box(g, x - 12, y + 3 + i * 3, w, 1, '#b9c4c4')
  if (stamped) turned(g, OK, { g: INK.goodDark }, [4, 2], x + 2, y + 13, -0.18, 2)
}

/** A flag on its pole, planted at (x, ground) for `t` seconds: it goes in, and waves back over what is done. */
export function drawFlag(g: Ctx, x: number, ground: number, t: number): void {
  const up = Math.round(6 * (1 - outBack(span(t, 0, 0.18))))
  const top = ground - 25 - up
  box(g, x - 1, top, 2, 25 + up, INK.cream)
  for (let i = 0; i < 15; i++) {
    const wave = Math.round(Math.sin(i * 0.55 - t * 5) * (i / 9))
    box(g, x - 2 - i, top + 1 + wave, 1, 10, i % 7 < 5 ? INK.good : INK.goodDark)
  }
}

const Z: Rows = ['zzzzz', '...zz', '..zz.', '.zz..', 'zzzzz']

/** They go up and out, and where there is little over him more out than up. */
function snores(g: Ctx, x: number, y: number, t: number): void {
  const up = Math.max(6, Math.min(26, y - 5))
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.32 + i / 3) % 1
    const k = u < 0.4 ? 1 : 2
    g.globalAlpha = Math.min(1, u * 8) * (1 - u) ** 0.6
    turned(g, Z, { z: '#cfe3e6' }, [2, 2], x + u * (34 - up) + Math.round(Math.sin(u * 9) * 2), y - u * up, 0, k)
    g.globalAlpha = 1
  }
}

// ---------- the poses ----------

/**
 * hammer: at work, a step and a blow, `dir` the way he goes. walk, march (the hammer on his shoulder, very sure of
 * it). plant: once, in half a second, a flag goes in at his hand. hold: both hands up, for what he shows. lift: the
 * same, glad. coffee, broke (pockets out), sleep, sit (awake again). fall: he notices, then he drops, turning. For
 * hint: one hand goes on holding it up, and the other points at what is under him. stamp: once, he allows himself what is on his
 * sheet (STAMP_SEC). For the gunslinger's hat: climb, pull (a lever that stands at his right hand, PULL_SEC a pull), tip (once).
 */
export type ClaudePose =
  | 'stand' | 'walk' | 'hammer' | 'march' | 'plant' | 'hold' | 'lift' | 'coffee' | 'broke' | 'sleep' | 'sit' | 'fall'
  | 'climb' | 'pull' | 'tip' | 'hint' | 'stamp'

/** Where he stands, the way he faces, and what he wears. */
export interface Place {
  x: number
  ground: number
  dir?: 1 | -1
  hat?: Hat
  boss?: boolean // his hard hat is a white one, and he has a tie on
  reach?: number // plant: how far from his middle the flag goes in; FLAG_REACH at the most
}

/** Where his hands and the top of his head are, on the same canvas, for what is drawn with him. */
export interface Spots {
  top: number
  left: [number, number]
  right: [number, number]
}

export const FLAG_REACH = 27
export const PLANT_SEC = 0.8
export const HAMMER_SEC = 0.62
export const PULL_SEC = 1.3
export const STAMP_SEC = 2.4
/** The stamp comes down. */
const THUMP = 0.5
/** He hangs in the air this long before he falls. */
const NOTICE = 0.55

const blinks = (t: number): boolean => t % 3.4 > 3.28

function stanceOf(pose: ClaudePose, t: number, at: Place): Stance {
  const works = pose === 'hammer' || pose === 'march' || pose === 'plant'
  const hat = at.hat ?? (works || pose === 'stamp' ? 'hard' : 'none')
  const p = standing(at.x, at.ground, at.boss && hat === 'hard' ? 'boss' : hat)
  p.tie = at.boss === true
  if (blinks(t)) p.eyes = 'shut'
  const wave = Math.sin(t * 12)
  switch (pose) {
    case 'walk':
      p.step = (t * 1.9) % 1
      p.bob = Math.round(Math.abs(Math.sin(t * 1.9 * Math.PI * 2)) * 2)
      p.lean = Math.sin(t * 1.9 * Math.PI) * 3
      p.look = 1
      p.left = [-25 + wave * 2, 8]
      p.right = [25 + wave * 2, 8]
      break
    case 'hammer': {
      const u = (t / HAMMER_SEC) % 1
      const down = u > 0.62
      p.step = Math.floor(t / HAMMER_SEC) % 2 ? 0.25 * (1 - span(u, 0, 0.3)) : 0.75 * (1 - span(u, 0, 0.3)) || -1
      if (u > 0.3) p.step = -1
      p.lean = down ? 4 : -2 * span(u, 0, 0.5)
      p.squash = down && u < 0.8 ? 2 : 0
      p.look = 1
      p.eyes = down && u < 0.75 ? 'shut' : p.eyes
      p.mouth = 'small'
      p.left = [-24, 7]
      p.right = down ? [25, 4] : [26, 4 - 4 * outCubic(span(u, 0.1, 0.55))] // the hammer stays under the top of his hat
      break
    }
    case 'march':
      p.step = (t * 1.5) % 1
      p.knees = 6
      p.bob = Math.round(Math.abs(Math.sin(t * 1.5 * Math.PI * 2)) * 3)
      p.lean = -2
      p.look = 1
      p.eyes = 'happy'
      p.mouth = 'smirk'
      p.left = [-21, -3]
      p.right = [24 + Math.round(Math.sin(t * 1.5 * Math.PI * 2) * 5), 5]
      break
    case 'plant': {
      const u = span(t, 0.16, 0.3)
      p.squash = u >= 1 && t < 0.45 ? 3 : 0
      p.lean = 3 * u
      p.look = 1
      p.mouth = t > 0.3 ? 'grin' : 'none'
      p.eyes = t > 0.45 ? 'happy' : 'open'
      p.right = [at.reach ?? FLAG_REACH, -16 + 18 * u]
      break
    }
    case 'hold':
      p.left = [-17, -20]
      p.right = [17, -20]
      p.mouth = 'small'
      break
    case 'hint': {
      // Twice, and he looks at you.
      const jab = Math.max(0, Math.sin(t * 9))
      p.left = [-17, -20]
      p.right = [26, 11 + Math.round(jab * 4)]
      p.lean = 2
      p.eyes = 'open'
      p.mouth = 'grin'
      break
    }
    case 'stamp': {
      const up = outCubic(span(t, 0.05, 0.32))
      const down = span(t, 0.38, THUMP) ** 2
      const off = outCubic(span(t, 0.9, 1.15))
      p.squash = t > THUMP && t < 0.75 ? 4 : 0
      p.eyes = t > 0.42 && t < 0.85 ? 'shut' : t > 1.1 ? 'happy' : 'open'
      p.mouth = t > 1 ? 'grin' : 'small'
      p.left = [-17, 9]
      p.right = [24 - 20 * down + 22 * off, 6 - 27 * up + 24 * down - 12 * off]
      break
    }
    case 'lift':
      p.bob = Math.round(Math.abs(Math.sin(t * 7)) * 3)
      p.eyes = 'happy'
      p.mouth = 'grin'
      p.left = [-15, -19]
      p.right = [15, -19]
      break
    case 'coffee': {
      const sip = Math.max(0, Math.sin(t * 1.5) - 0.55) / 0.45
      p.sits = true
      p.eyes = sip > 0.3 ? 'shut' : p.eyes
      p.left = [-23, 9]
      p.right = [24 - 17 * sip, 7 - 5 * sip]
      p.mouth = sip > 0.2 ? 'none' : 'smirk'
      break
    }
    case 'broke':
      p.eyes = 'sad'
      p.mouth = 'frown'
      p.squash = 1
      p.left = [-31, -1]
      p.right = [31, -1]
      break
    case 'sit':
      p.sits = true
      p.mouth = 'small'
      break
    case 'sleep':
      p.sits = true
      p.squash = 3 + Math.round(Math.sin(t * 1.9) * 1.4)
      p.eyes = 'shut'
      p.mouth = 'small'
      p.left = [-25, 9]
      p.right = [25, 9]
      break
    case 'fall':
      p.eyes = 'wide'
      p.mouth = t > NOTICE * 0.5 ? 'o' : 'none'
      p.look = 0
      p.left = t < NOTICE ? [-26, 6] : [-25, -14 + wave * 5]
      p.right = t < NOTICE ? [26, 6] : [25, -14 - wave * 5]
      p.step = t < NOTICE ? (t * 4) % 1 : -1
      p.ground += Math.max(0, t - NOTICE) ** 2 * 240
      break
    case 'climb': {
      const u = Math.sin(t * 7)
      p.step = (t * 1.1) % 1
      p.knees = 5
      p.lean = u * 2
      p.left = [-20, -14 + u * 7]
      p.right = [20, -14 - u * 7]
      break
    }
    case 'pull': {
      // Down with all of him, and it springs back up.
      const u = (t / PULL_SEC) % 1
      const down = u < 0.42 ? outCubic(span(u, 0.12, 0.42)) : 1 - outBack(span(u, 0.55, 0.85))
      p.right = [27, -15 + 21 * down]
      p.squash = Math.round(4 * clamp01(down))
      p.lean = 4 * clamp01(down)
      p.look = 1
      p.eyes = down > 0.6 ? 'narrow' : p.eyes
      p.mouth = down > 0.6 ? 'grin' : 'smirk'
      break
    }
    case 'tip': {
      const lift = outBack(span(t, 0, 0.35)) * (1 - span(t, 1.1, 1.4))
      p.hat = 7 * lift
      p.hatTilt = -5 * lift
      p.left = [-25 + lift, 8 - 27 * lift]
      p.eyes = t > 0.45 && t < 1.4 ? 'wink' : 'open'
      p.mouth = t > 0.45 ? 'grin' : 'smirk'
      break
    }
  }
  return p
}

export function drawClaude(g: Ctx, pose: ClaudePose, t: number, at: Place): Spots {
  const p = stanceOf(pose, t, at)
  const dir = at.dir ?? 1
  g.save()
  if (dir < 0) {
    g.translate(2 * at.x, 0)
    g.scale(-1, 1)
  }
  const spun = pose === 'fall' ? Math.floor(Math.max(0, t - NOTICE) * 7) % 4 : 0
  if (spun) {
    // Quarter turns: his pixels stay square.
    const cy = Math.round(p.ground - 20)
    g.translate(at.x, cy)
    g.rotate((spun * Math.PI) / 2)
    g.translate(-at.x, -cy)
  }
  const w = p.squash
  // What is behind him.
  const handL: [number, number] = [0, 0]
  const handR: [number, number] = [0, 0]
  const bodyY = p.ground - (p.sits ? 1 : BODY.leg) - p.bob - (BODY.h - p.squash)
  const armY = bodyY + 14
  Object.assign(handL, [p.x + p.left[0], armY + p.left[1]])
  Object.assign(handR, [p.x + p.right[0], armY + p.right[1]])
  const { top } = figure(g, p)
  if (pose === 'broke') {
    // Nothing in the left one, nothing in the right one.
    for (const f of [-1, 1]) {
      const px = p.x + f * (BODY.w / 2 + w - 1)
      for (let i = 0; i < 9; i++) {
        box(g, f < 0 ? px - 2 - i : px + 2 + i - 7, armY + 5 + i, 7, 2, '#aebcbd')
        box(g, f < 0 ? px - 1 - i : px + 1 + i - 7, armY + 5 + i, 7, 1, '#f4f7f6')
      }
    }
  }
  if (pose === 'stamp') drawSheet(g, p.x, p.ground - 20, t > THUMP)
  if (pose === 'march') turned(g, HAMMER, HAMMER_INK, [2, 3], handL[0], handL[1], -2.3, 1.6)
  arm(g, p.x - 18, armY + 2, handL[0], handL[1])
  if (pose === 'hammer') {
    const u = (t / HAMMER_SEC) % 1
    const a = u > 0.62 ? 0.5 : u < 0.1 ? 0.5 - 2 * u : 0.3 - 2.45 * outCubic(span(u, 0.1, 0.55))
    turned(g, HAMMER, HAMMER_INK, [1, 3], handR[0], handR[1], a, 1.6)
    arm(g, p.x + 18, armY + 2, handR[0], handR[1])
    const hit = u - 0.62
    if (hit > 0 && hit < 0.2)
      for (let i = 0; i < 7; i++) {
        const b = -Math.PI * (0.08 + (i / 6) * 0.84)
        const d = 5 + hit * 60 * (0.6 + noise(i + Math.floor(t / HAMMER_SEC) * 7) * 0.7)
        box(g, handR[0] + 20 + Math.cos(b) * d, p.ground - 1 + Math.sin(b) * d, 2, 2, i % 2 ? INK.cream : INK.band)
      }
  } else if (pose === 'stamp') {
    turned(g, STAMP, STAMP_INK, [3, 5], handR[0] - 1, handR[1] + 7, 0, 2)
    arm(g, p.x + 18, armY + 2, handR[0], handR[1])
    const hit = t - THUMP
    if (hit > 0 && hit < 0.24)
      for (let i = 0; i < 10; i++) {
        const b = -Math.PI * (i / 9)
        const d = 10 + hit * 70
        box(g, handR[0] + Math.cos(b) * d, p.ground - 8 + Math.sin(b) * d * 0.7, 3, 2, i % 2 ? INK.cream : INK.good)
      }
  } else if (pose === 'coffee') {
    sprite(g, MUG, MUG_INK, handR[0] - 4, handR[1] - 11)
    arm(g, p.x + 18, armY + 2, handR[0], handR[1])
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.45 + i / 6) % 1
      puff(g, handR[0] + Math.sin(u * 7 + i) * 2, handR[1] - 13 - u * 15, 1 + u * 1.5, '#dfe8e9', (1 - u) * 0.6)
    }
  } else if (pose === 'plant') {
    drawFlag(g, handR[0], t < 0.3 ? handR[1] + 14 : p.ground, t < 0.3 ? 1 : t - 0.3)
    arm(g, p.x + 18, armY + 2, handR[0], handR[1])
  } else arm(g, p.x + 18, armY + 2, handR[0], handR[1])
  if (pose === 'sleep') {
    // The bubble at his nose, and what he says.
    const b = 2.4 + Math.sin(t * 1.9 + 2.6) * 2
    if (b > 1) {
      puff(g, p.x + 5 + b, bodyY + 15, b, '#a8dbe6', 0.85)
      box(g, p.x + 4 + b, bodyY + 14 - b / 2, 1, 1, '#ffffff')
    }
    snores(g, p.x + 28, top + 7, t)
  }
  if (pose === 'broke') {
    // A moth lived there.
    const u = (t % 3.6) / 3.6
    if (u > 0.12) {
      const mx = p.x + 32 + Math.sin(u * 15) * 5
      const my = armY + 4 - (u - 0.12) * 48
      const open = Math.floor(t * 12) % 2
      g.globalAlpha = 1 - span(u, 0.8, 1)
      const wing = open ? 4 : 2
      box(g, mx - wing, my - (open ? 2 : 0), wing, 3, INK.cream)
      box(g, mx + 2, my - (open ? 2 : 0), wing, 3, INK.cream)
      box(g, mx, my - 1, 2, 5, '#8a7a68')
      g.globalAlpha = 1
    }
  }
  g.restore()
  const seen = ([x, y]: [number, number]): [number, number] => [dir < 0 ? 2 * at.x - x : x, y]
  const [left, right] = dir < 0 ? [seen(handR), seen(handL)] : [handL, handR]
  return { top, left, right }
}
