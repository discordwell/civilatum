// What every VTuber's face is made of, drawn from the same rig as the cartoon face (senses/avatar/rig.ts), so all
// that moves that face moves these: the camera, the = and - keys, the voice. Each part comes back as the SVG
// attributes it has now, by the part's name; a character adds its own (ears, a visor, a beak). Pure: no DOM, no
// clock.
//
// Coordinates are those of a 400 x 340 drawing: the head turns about the neck at (200, 262) and the shoulders run off
// the bottom edge. "Left" is the screen's left.
import type { Rig } from '../avatar/rig'

export type Attrs = Record<string, string>
export type Painted = Record<string, Attrs>
export type Side = 'L' | 'R'

export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)
export const mix = (a: number, b: number, u: number): number => a + (b - a) * u
/** A number as an attribute: a tenth of a unit is under half a pixel at the largest these are drawn. */
export const n = (x: number): string => String(Math.round(x * 10) / 10)
/** A scale as an attribute, finer. */
export const n2 = (x: number): string => String(Math.round(x * 100) / 100)

export type EyeSpec = {
  x: number
  y: number
  /** Half the width and half the height of the open eye. */
  w: number
  h: number
  /** 2 is an ellipse; higher is squarer. */
  box?: number
  /** How far the pupil travels. */
  look: number
  /** The lash at the outer corner, how far out and up. */
  lash?: [number, number]
}
export type MouthSpec = {
  x: number
  y: number
  /** Half the width of a wide mouth, and how far the lips part at most. */
  w: number
  gap: number
  /** The rows of teeth, in units. */
  teeth?: number
}
export type BrowSpec = { inner: number; outer: number; y: number; lift: number; arch: number }
export type Spec = {
  eyes: Record<Side, EyeSpec>
  mouth?: MouthSpec
  brow?: BrowSpec
  /** How far the face slides across the head at a full turn and a full nod. */
  turn: number
  nod: number
  /** The top and the bottom of the face, for the red that climbs it in a rage. */
  top: number
  chin: number
  /** Half the head's width at the ears, and their height: where steam comes out. */
  ear: [number, number]
}

const STEPS = 18
/** Points along a lip or a lid, close together at the corners, where they curve most. -1 is the screen's left. */
const ALONG = Array.from({ length: STEPS + 1 }, (_, i) => -Math.cos((i / STEPS) * Math.PI))
const arch = (q: number, box: number): number => Math.max(0, 1 - Math.abs(q) ** box) ** (1 / box)

type Pt = [number, number]
const line = (ps: Pt[]): string => ps.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('')
const area = (top: Pt[], low: Pt[]): string => `${line([...top, ...[...low].reverse()])}Z`

/**
 * One eye: `eyeL` is the open part (its white and its clip), `lidL` the line along its top, `lowL` along its bottom,
 * `irisL` where the pupil is. A smile shuts it into ^, sleep into a sagging line; anger slants the lid down to the nose
 * and shrinks the pupil; boredom cuts it flat.
 */
export function eye(r: Rig, e: EyeSpec, side: Side, name: string = side): Painted {
  const box = e.box ?? 2
  const open = clamp(side === 'L' ? r.eyeL : r.eyeR, 0, 1)
  const H = e.h * open * (1 + 0.26 * Math.max(r.fly, r.rage * 0.8, r.loud * 0.4))
  const shut = (1 - open) ** 2
  const joy = shut * clamp(r.smile * 1.5 + r.laugh, 0, 1)
  const bend = (-joy * 0.95 + (shut - joy) * 0.36) * Math.min(e.h, e.w)
  const inner = side === 'L' ? 1 : -1
  const cutIn = clamp(r.gloom * 0.32 + r.furrow * 0.38 + r.rage * 0.08, 0, 0.8)
  const cutOut = clamp(r.gloom * 0.32 - r.rage * 0.1, 0, 0.8)
  const push = clamp(r.smile * 0.3 + r.laugh * 0.3 - r.fly, 0, 0.5)
  const top: Pt[] = []
  const low: Pt[] = []
  for (const q of ALONG) {
    const x = e.x + q * e.w
    const mid = e.y + bend * (1 - q * q) + joy * e.h * 0.35
    const k = (1 + q * inner) / 2
    const up = Math.max(mid - H * arch(q, box), mid - H + 2 * H * mix(cutOut, cutIn, k))
    const down = Math.min(mid + H * arch(q, box), mid + H - 2 * H * push * (1 - 0.5 * q * q))
    top.push([x, up])
    low.push([x, Math.max(up, down)])
  }
  const lid = [...top]
  if (e.lash) {
    const [lx, ly] = e.lash
    if (side === 'L') lid.unshift([e.x - e.w - lx, top[0]![1] - ly * (1 - joy)])
    else lid.push([e.x + e.w + lx, top[STEPS]![1] - ly * (1 - joy)])
  }
  const small = 1 - Math.max(r.fly * 0.4, r.rage * 0.5) + r.laugh * 0.1
  return {
    [`eye${name}`]: { d: area(top, low) },
    [`lid${name}`]: { d: line(lid) },
    [`low${name}`]: { d: line(low), opacity: n(open) },
    [`iris${name}`]: {
      transform: `translate(${n(e.x + r.lookX * e.look)} ${n(e.y - r.lookY * e.look * 0.8)}) scale(${n2(small)})`,
    },
  }
}

/**
 * The mouth: `mouth` is the open part (its dark and its clip), `lip` its edge or, shut, its line, `teeth` and
 * `teethLow` the rows, `tongue`, and `grit` the line of clenched teeth. A laugh is a wide D, a rage a square with
 * both rows, a yawn an O, a mutter through the teeth a grille.
 */
export function mouth(r: Rig, m: MouthSpec): Painted {
  const grit = clamp(r.furrow * 1.5 - 0.5, 0, 1) * clamp(1 - r.open * 2, 0, 1) * (1 - r.smile)
  const cx = m.x + r.shiftX * m.w * 0.4
  const w =
    m.w *
    clamp(
      0.56 + r.smile * 0.44 + r.rage * 0.42 + r.loud * 0.2 + r.laugh * 0.16 + grit * 0.42 + r.open * 0.14 - r.pucker * 0.4,
      0.24,
      1.5,
    )
  const curve = m.w * (r.smile * 0.6 - r.frown * 0.42 - r.rage * 0.4)
  const gap = m.gap * clamp(r.open * 0.88 + r.drop * 0.28 + r.smile * (1 - r.frown) * 0.12 + grit * 0.36, 0, 1.2)
  const box = 2 + r.rage * 2 + grit * 2.4
  const flat = 1 - 0.6 * clamp(r.open * 1.5, 0, 1) * r.smile
  const up = mix(0.06, 0.42, clamp(Math.max(r.rage, r.pucker, r.loud * (1 - r.smile), grit), 0, 1))
  const corner = m.y - curve * 0.5
  const top: Pt[] = []
  const low: Pt[] = []
  for (const q of ALONG) {
    const y = corner + curve * flat * (1 - q * q) - gap * up * arch(q, box)
    top.push([cx + q * w, y])
    low.push([cx + q * w, y + gap * arch(q, box)])
  }
  const mid = STEPS / 2
  const tall = low[mid]![1] - top[mid]![1]
  const row = (m.teeth ?? m.gap * 0.2) * (1 - r.pucker * 0.4)
  const half = grit > 0.4 ? tall / 2 + 0.5 : Math.min(row, tall * 0.42)
  const teeth = area(top.map(([x, y]) => [x, y - 3]), top.map(([x, y]) => [x, y + half]))
  const teethLow = area(low.map(([x, y]) => [x, y - (grit > 0.4 ? half : half * 0.8)]), low.map(([x, y]) => [x, y + 3]))
  const between: string[] = [line(top.map(([x, y], i) => [x, (y + low[i]![1]) / 2]))]
  for (const q of [-0.66, -0.33, 0, 0.33, 0.66]) between.push(`M${n(cx + q * w)} ${n(m.y - m.gap)}V${n(m.y + m.gap)}`)
  const ry = m.gap * (0.12 + r.open * 0.14 + r.drop * 0.12)
  return {
    mouth: { d: area(top, low) },
    lip: { d: tall < 3.5 ? line(top) : area(top, low) },
    teeth: { d: teeth },
    teethLow: { d: teethLow, opacity: n(clamp(r.rage * 1.6 + r.loud * (1 - r.smile) + grit * 2 - 0.3, 0, 1)) },
    grit: { d: between.join(''), opacity: n(clamp(grit * 2 - 0.4, 0, 1)) },
    tongue: { cx: n(cx), cy: n(low[mid]![1] - ry * 0.35), rx: n(w * 0.56), ry: n(ry) },
    // Where a fang hangs, a quarter in from each corner of the upper lip.
    fangL: { transform: `translate(${n(top[5]![0])} ${n(top[5]![1])}) scale(${n2(1 + r.rage * 0.7)})` },
    fangR: { transform: `translate(${n(top[13]![0])} ${n(top[13]![1])}) scale(${n2(1 + r.rage * 0.7)})` },
  }
}

/** A brow: it lifts, tips into a V, and past a real one flies off the head. */
function brow(r: Rig, b: BrowSpec, side: Side): Painted {
  const dir = side === 'L' ? -1 : 1
  const raise = side === 'L' ? r.browL : r.browR
  const ix = 200 + dir * b.inner * (1 - r.furrow * 0.4)
  const ox = 200 + dir * b.outer
  const iy = b.y - raise * b.lift + r.furrow * b.lift * 1.05 - r.frown * (1 - r.furrow) * b.lift * 0.5
  const oy = b.y - raise * b.lift * 1.1 - r.furrow * b.lift * 0.5 + r.gloom * b.lift * 0.4
  const ay = Math.min(iy, oy) - b.arch * (1 - r.furrow * 0.7)
  const f = r.fly
  const cx = (ix + ox) / 2
  return {
    [`brow${side}`]: {
      d: `M${n(ix)} ${n(iy)}Q${n(mix(ix, ox, 0.55))} ${n(ay)} ${n(ox)} ${n(oy)}`,
      transform: `translate(${n(dir * f * 26)} ${n(-f * 58)}) rotate(${n(dir * f * 16)} ${n(cx)} ${n(b.y)})`,
    },
  }
}

/** Steam from the ears in a rage: four puffs rising and fading in turn. */
function steam(r: Rig, t: number, i: number, [ex, ey]: [number, number]): Attrs {
  const phase = (t * 0.9 + i * 0.27) % 1
  const x = 200 + (i % 2 === 0 ? -1 : 1) * (ex + 6 + phase * 26)
  const a = clamp((r.rage - 0.5) * 2.5, 0, 1) * (1 - phase * 0.9)
  return { transform: `translate(${n(x)} ${n(ey - phase * 56)}) scale(${n(9 + phase * 13)})`, opacity: n(a) }
}

/** The head's lag behind its own movement, in degrees: what hangs from it swings by this. */
export const swing = (v: Rig): number => clamp(-(v.roll * 0.12 + v.yaw * 0.08), -16, 16)

/** Every part the characters share. `v` is how fast each channel of the rig moves; `live` is 0 for reduced motion. */
export function paintFace(s: Spec, r: Rig, v: Rig, t: number, live: number): Painted {
  const yaw = clamp(r.yaw / 45, -1, 1)
  const pitch = clamp(r.pitch / 30, -1, 1)
  const away = 1 - clamp(r.present, -0.2, 1.2)
  const shakeX = live * r.shake * 4.5 * Math.sin(t * 71) * Math.cos(t * 23)
  const shakeR = live * r.shake * 1.8 * Math.sin(t * 53)
  const bounce = live * r.laugh * -8 * Math.abs(Math.sin(t * Math.PI * 3.6))
  const breath = live * Math.sin(t * 1.7) * 1.4
  const grow = 1 + r.lean * 0.08 + r.rage * 0.05
  const tall = grow * (1 + r.drop * 0.035 - r.slump * 0.035)
  const [ex, ey] = s.ear
  const flushTop = s.chin - clamp((r.rage - 0.25) / 0.6, 0, 1) * (s.chin - s.top)
  const zzz = (i: number): Attrs => {
    const p = (t * 0.32 + i / 3) % 1
    const x = 200 + ex * 0.8 + p * 34 + Math.sin(p * 9) * 5
    return {
      transform: `translate(${n(x)} ${n(ey - 40 - p * 62)}) scale(${n2(0.5 + p * 0.8)})`,
      opacity: n(r.gloom * Math.sin(p * Math.PI)),
    }
  }
  const spark = (i: number): Attrs => {
    const p = Math.abs(Math.sin(t * 2.6 + i * 1.7))
    return { transform: `scale(${n2(p * (r.blush + r.laugh * 0.6))})`, opacity: n(clamp(r.blush * 1.6, 0, 1)) }
  }
  const tear = (side: Side): Attrs => {
    const dir = side === 'L' ? -1 : 1
    const e = s.eyes[side]
    const p = (t * 1.6 + (side === 'L' ? 0 : 0.5)) % 1
    const y = -12 * Math.sin(p * Math.PI) + p * 20
    return {
      transform: `translate(${n(e.x + dir * (e.w + 4 + p * 26))} ${n(e.y + y)})`,
      opacity: n(clamp((r.laugh - 0.35) * 2, 0, 1) * (1 - p)),
    }
  }
  return {
    who: {
      transform: `translate(${n(away * 420)} ${n(r.slump * 20 + breath)})`,
      visibility: r.present < 0.02 ? 'hidden' : 'visible',
    },
    body: { transform: `translate(${n(yaw * 5 + r.roll * 0.25)} ${n(r.lean * 5)})` },
    head: {
      transform:
        `translate(${n(yaw * 9 + shakeX)} ${n(r.lean * 10 + bounce + pitch * 5)}) ` +
        `rotate(${n(r.roll * 0.85 + r.slump * 4 + shakeR)} 200 262) ` +
        `translate(200 262) scale(${Math.round(grow * 1000) / 1000} ${Math.round(tall * 1000) / 1000}) translate(-200 -262)`,
    },
    // The back of the head goes the other way, which is what makes a flat drawing turn.
    back: { transform: `translate(${n(-yaw * s.turn * 0.45)} ${n(-pitch * s.nod * 0.35)})` },
    front: { transform: `translate(${n(yaw * s.turn * 0.45)} ${n(pitch * s.nod * 0.5)})` },
    features: { transform: `translate(${n(yaw * s.turn)} ${n(pitch * s.nod)})` },
    nose: { transform: `translate(${n(yaw * s.turn * 0.4)} ${n(pitch * s.nod * 0.3)})` },
    ...eye(r, s.eyes.L, 'L'),
    ...eye(r, s.eyes.R, 'R'),
    ...(s.brow ? { ...brow(r, s.brow, 'L'), ...brow(r, s.brow, 'R') } : {}),
    ...(s.mouth ? mouth(r, s.mouth) : {}),
    blush: { opacity: n(clamp(r.blush * 0.9 + r.rage * 0.2, 0, 1)) },
    flush: { y: n(flushTop), height: n(Math.max(0, s.chin + 60 - flushTop)), opacity: n(clamp((r.rage - 0.2) * 1.8, 0, 0.85)) },
    gloom: { opacity: n(r.gloom * 0.55) },
    vein: {
      opacity: n(clamp((r.rage - 0.34) * 3, 0, 1)),
      transform: `translate(${n(200 + ex * 0.72)} ${n(ey - 58)}) scale(${n2(2.1 + 0.3 * Math.sin(t * 12) * live)})`,
    },
    steam0: steam(r, t, 0, s.ear),
    steam1: steam(r, t, 1, s.ear),
    steam2: steam(r, t, 2, s.ear),
    steam3: steam(r, t, 3, s.ear),
    tearL: tear('L'),
    tearR: tear('R'),
    zzz0: zzz(0),
    zzz1: zzz(1),
    zzz2: zzz(2),
    spark0: spark(0),
    spark1: spark(1),
    spark2: spark(2),
    shout: { opacity: n(clamp(r.loud, 0, 1)), transform: `translate(0 ${n(-live * Math.abs(Math.sin(t * 20)) * 3)})` },
  }
}

/** Two colours mixed, each '#rrggbb'. */
export function blend(a: string, b: string, u: number): string {
  const at = (c: string, i: number): number => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2].map((i) => Math.round(mix(at(a, i), at(b, i), clamp(u, 0, 1))).toString(16).padStart(2, '0')).join('')}`
}
