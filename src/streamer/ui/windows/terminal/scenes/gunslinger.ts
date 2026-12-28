// The little guy (pixelClaude.ts) blows the smoke off his gun, on a small canvas that is blown up hard-edged.
// Everything is worked out from the second of the scene, so any moment of it can be drawn on its own and nothing
// moves while the game is paused.
import { BODY, INK, arm, figure, standing } from './pixelClaude'
import type { Stance } from './pixelClaude'
import { box, inOut, noise, outBack, outCubic, puff, span, turned } from './pixels'
import type { Ctx, Inks } from './pixels'

/** Colours of the picture that are not his. */
const C = {
  word: '#ffd35c',
  wordEdge: '#c2491d',
  wordDeep: '#5a1d14',
  smoke: ['#fff6e6', '#ead9c6', '#c3a894'],
} as const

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
const GUN_INK: Inks = { s: INK.steel, d: INK.steelDark, g: INK.grip, l: INK.cream }

/** The gun turned by `a` radians about its trigger guard at (x, y). Returns where the muzzle is. */
function gun(g: Ctx, x: number, y: number, a: number, k: number): [number, number] {
  turned(g, GUN, GUN_INK, GUN_AT, x, y, a, k)
  const mx = (11.5 - GUN_AT[0]) * k
  const my = (1.5 - GUN_AT[1]) * k
  return [x + Math.cos(a) * mx - Math.sin(a) * my, y + Math.sin(a) * mx + Math.cos(a) * my]
}

/** His shadow, long, away from the low sun. */
function shadow(g: Ctx, p: Stance): void {
  const w = BODY.w + p.squash * 2
  g.fillStyle = 'rgba(40, 10, 20, 0.4)'
  for (let i = 0; i < 30; i++) g.fillRect(Math.round(p.x - w / 2 + 2 + i * 1.6), p.ground + Math.floor(i / 6), Math.round(w - i * 0.6), 1)
}

// ---------- the smoke ----------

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

/**
 * The columns he and the word have to themselves; `over`: they are his alone, and the word stands about this row,
 * wide.
 */
export interface Stage {
  from: number
  to: number
  over: number | null
  ground: number // the row the street begins at
}
/** Where the street begins in a picture `H` high with nothing in the way. */
export const groundOf = (H: number): number => H - Math.max(14, Math.round(H * 0.1))

/** Draws second `t` of it on a canvas of W x H pixels. `calm`: no shaking and no flash (prefers-reduced-motion). */
export function drawOneShot(g: Ctx, W: number, H: number, t: number, calm: boolean, room: Stage): void {
  g.imageSmoothingEnabled = false
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalAlpha = 1
  const { ground, over } = room
  const wideRoom = room.to - room.from
  const home = room.from + Math.round(wideRoom * (room.over === null ? 0.47 : 0.5))

  const since = t - BEAT.fire
  const slam = t - BEAT.word - 0.16
  const jolt = calm ? 0 : (since > 0 ? Math.max(0, 1 - since / 0.3) * 4 : 0) + (slam > 0 ? Math.max(0, 1 - slam / 0.35) * 5 : 0)
  const sx = Math.round(Math.sin(t * 95) * jolt)
  const sy = Math.round(Math.cos(t * 81) * jolt)
  g.save()
  g.translate(sx, sy)
  dusk(g, W, H, ground, room.from + Math.round(wideRoom * 0.24), t)

  // ---- how he stands at this second ----
  const p = standing(home, ground + 7, 'cowboy')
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
  const sizeOf = (lines: string[]): number =>
    Math.floor(Math.min(((over === null ? wideRoom : W) - 8) / Math.max(...lines.map(wide)), (over === null ? ground - 43 : over * 0.68) / (lines.length * (LH + 1.5))))
  // On one line, unless two make it larger.
  const lines = over !== null || sizeOf(['ONESHOT']) >= sizeOf(['ONE', 'SHOT']) ? ['ONESHOT'] : ['ONE', 'SHOT']
  const k = Math.max(1, sizeOf(lines))
  const lh = LH * k + Math.round(k * 1.6)
  const hatTop = ground + 7 - BODY.leg - BODY.h - 13
  const wy = over === null ? Math.max(3, Math.min(Math.round(H * 0.05) + 2, hatTop - lines.length * lh + k * 2)) : Math.round(over * 0.66)
  const wx = over === null ? room.from + Math.max(4, Math.round(wideRoom * 0.03) + 2) : 4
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
  shadow(g, p)
  const { bodyY } = figure(g, p)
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
      for (let i = 0; i < 26; i++) box(g, RX + Math.cos(a + i * 0.12) * 17, RY + Math.sin(a + i * 0.12) * 17, 2, 2, INK.cream)
      g.globalAlpha = 1
    } else a = -Math.PI / 2 * outBack(span(t, BEAT.caught + 0.4, BEAT.raise + 0.2))
    arm(g, p.x + 18, armY + 2, RX, RY)
    muzzle = gun(g, RX, RY, a, 1.7)
    box(g, RX - 4, RY - 1, 8, 6, INK.light)
    box(g, RX - 4, RY + 4, 8, 2, INK.shade)
  } else if (t >= BEAT.holster && t < BEAT.tip) {
    // Two turns down, and home.
    const u = span(t, BEAT.holster, BEAT.tip - 0.25)
    if (u < 1) gun(g, RX + 2, RY - 14 + 14 * u, -Math.PI / 2 - u * Math.PI * 4.5, 1.7)
    arm(g, p.x + 18, armY + 2, RX, RY - (1 - u) * 10)
  } else arm(g, p.x + 18, armY + 2, RX, RY)
  if (t >= BEAT.holster + 0.55) box(g, p.x + BODY.w / 2 - 6, bodyY + BODY.h - 9, 6, 9, INK.grip)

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
    box(g, cx, cy, turn ? 2 : 5, turn ? 5 : 2, INK.band)
    box(g, cx, cy, turn ? 2 : 1, turn ? 1 : 2, INK.cream)
  }

  // ---- the smoke, in front of everything: it is what he came for ----
  if (muzzle) {
    const blown = (t > BEAT.blow && t < BEAT.blow + 1.5) || (t > BEAT.again && t < BEAT.again + 0.9)
    if (since > 0.15 && !blown && (t < BEAT.twirl || t > BEAT.caught)) wisp(g, muzzle[0], muzzle[1], t, Math.min(1, since) * (t > BEAT.again ? 0.4 : 1))
  }
  const mouthX = home + 8
  const mouthY = bodyY + 20
  if (t > BEAT.blow) plume(g, home + 27, mouthY - 16, t, BEAT.blow, 0.95, Math.min(W * 0.36, W - home - 36))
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
