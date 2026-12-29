// Who is in the endings. Dot, sixty-three, night conductor of the number 07: short and stout, a set perm, big round
// glasses, a cap with a badge, and the tan gloves and striped cuffs that are all the player had ever seen of her. And
// the dead, in her own trade's coats, one of them in her cap. Built each frame on the bones of a pose (body.ts).
import { bonesOf, spineOf } from './body'
import type { Bones, Build, Limb, Pose } from './body'
import { STUFF, Sink, WORLD, add, along, atIn, ball, bend, box, clamp, cross, dice, dirIn, dot, facing, hex, len,
  lerp, mix3, mul, rod, shade, smooth, stamp, sub, tube, turned, unit, within } from './mesh'
import type { Frame, RGB, Ring, V3 } from './mesh'

const { cloth, skin: SKIN, leather, brass, glow, gloss, hair: HAIR, glass } = STUFF

const COAT = hex(0x6b8ba0)
const COAT_DARK = hex(0x4f6c80)
const TRIM = hex(0x1f2c38)
const CREAM = hex(0xf0e0b6)
const SKIRT = hex(0x34465a)
const STOCKING = hex(0x9a7468)
const SHOE = hex(0x3a2620)
const GLOVE = hex(0xd0914c)
const GLOVE_DARK = hex(0x9c6431)
const FACE = hex(0xf2c3a0)
const BLUSH = hex(0xe58d7c)
const PERM = hex(0xbfaed6)
const RED = hex(0xc8322f)
const GOLD = hex(0xf2b632)
const NAVY = hex(0x2a3b4d)
const LIP = hex(0xc62f3f)
const BLACK = hex(0x14161c)
const WHITE = hex(0xfdf8ea)

export const DOT: Build = { size: 1, thigh: 0.3, shin: 0.28, upper: 0.265, fore: 0.25, hips: 0.105, shoulders: 0.175,
  spine: 0.25, neck: 0.12, shoulderUp: 0.085, head: 0.215, ankle: 0.085 }
/** The dead are a head taller and all joints. */
export const DEAD: Build = { size: 1.16, thigh: 0.34, shin: 0.33, upper: 0.29, fore: 0.29, hips: 0.075,
  shoulders: 0.165, spine: 0.28, neck: 0.12, shoulderUp: 0.08, head: 0.19, ankle: 0.07 }

// ---- Parts made once ----

const made = <T>(make: () => T): (() => T) => {
  let it: T | null = null
  return () => (it ??= make())
}

const part = (build: (s: Sink) => void): (() => Sink) =>
  made(() => {
    const s = new Sink()
    build(s)
    return s
  })

const ringAt = (y: number, rx: number, rz = rx, x = 0, z = 0): Ring => ({ o: [x, y, z], x: [1, 0, 0], z: [0, 0, -1],
  rx, rz })

/** Her head without its features: a pear, wide in the jowl, with a second chin. */
const headPart = part((s) => {
  const rows = 20
  const segs = 26
  const at = (t: number, a: number): V3 => {
    const y = Math.cos(t)
    const r = Math.sin(t)
    const [x, z] = [r * Math.sin(a), r * Math.cos(a)]
    const jowl = smooth((0.25 - y) / 0.7) * smooth((y + 1) / 0.4)
    const cheek = Math.exp(-((y + 0.2) ** 2) * 7) * Math.max(0, z) * 0.012
    return [x * (0.175 + 0.022 * jowl), y * 0.2, z * (0.172 + cheek + 0.008 * jowl)]
  }
  for (let i = 0; i < rows; i++)
    for (let k = 0; k < segs; k++) {
      const c = (t: number, a: number): void => {
        const p = at(t, a)
        const n = unit([p[0] / 0.03, p[1] / 0.04, p[2] / 0.03])
        const b = Math.exp(-((Math.abs(p[0]) - 0.105) ** 2 + (p[1] + 0.045) ** 2) * 520) * (p[2] > 0.05 ? 1 : 0)
        s.corner(p[0], p[1], p[2], n[0], n[1], n[2], mix3(FACE, BLUSH, b * 0.85), SKIN)
      }
      s.room(6)
      const [t0, t1, a0, a1] = [(i / rows) * Math.PI, ((i + 1) / rows) * Math.PI, (k / segs) * 2 * Math.PI,
        ((k + 1) / segs) * 2 * Math.PI]
      for (const [t, a] of [[t0, a0], [t0, a1], [t1, a1], [t0, a0], [t1, a1], [t1, a0]] as const) c(t, a)
    }
  ball(s, { ...WORLD, o: [0, -0.155, 0.045] }, [0.1, 0.05, 0.095], FACE, SKIN, 16)
  // A nose with some history to it, and the ears under the curls.
  ball(s, turned([0, -0.022, 0.186], 0, -0.25), [0.03, 0.036, 0.034], mix3(FACE, BLUSH, 0.45), SKIN, 14)
  for (const x of [-1, 1]) {
    ball(s, { ...WORLD, o: [x * 0.022, -0.036, 0.182] }, [0.017, 0.014, 0.018], mix3(FACE, BLUSH, 0.4), SKIN, 10)
    ball(s, { ...WORLD, o: [x * 0.178, -0.055, 0.02] }, [0.018, 0.034, 0.024], mix3(FACE, BLUSH, 0.3), SKIN, 10)
    // A pearl in each.
    ball(s, { ...WORLD, o: [x * 0.187, -0.098, 0.03] }, [0.014, 0.014, 0.014], WHITE, gloss, 10)
  }
})

/** The perm: some seventy curls, set on Friday. */
const permPart = part((s) => {
  const n = 120
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n
    const a = i * 2.39996
    const r = Math.sqrt(1 - y * y)
    const d: V3 = [r * Math.cos(a), y, r * Math.sin(a)]
    if (y < -0.5 || (d[2] > 0.28 && y < 0.5) || (d[2] > 0.62 && y < 0.72)) continue
    const k = 0.047 + 0.016 * dice(i)
    ball(s, { ...WORLD, o: [d[0] * 0.196, d[1] * 0.205 + 0.012, d[2] * 0.19 - 0.012] }, [k, k * 0.92, k],
      shade(PERM, 0.86 + 0.24 * dice(i + 9)), HAIR, 9)
  }
})

/** Her cap: a red band, a wide navy crown piped in cream, a black peak and a brass 07 on a badge. */
const capPart = part((s) => {
  tube(s, [ringAt(-0.012, 0.19), ringAt(0.05, 0.192)], { c: RED, segs: 26, caps: false })
  tube(s, [ringAt(0.046, 0.196), ringAt(0.056, 0.199)], { c: CREAM, segs: 26 })
  tube(s, [ringAt(0.054, 0.195), ringAt(0.085, 0.225, 0.222, 0, 0.004), ringAt(0.112, 0.25, 0.245, 0, 0.008),
    ringAt(0.13, 0.244, 0.24, 0, 0.008), ringAt(0.142, 0.2, 0.2, 0, 0.004), ringAt(0.146, 0.08)], { c: NAVY, segs: 26 })
  const piping = Array.from({ length: 33 }, (_, i): V3 => {
    const a = (i / 32) * 2 * Math.PI
    return [Math.cos(a) * 0.251, 0.121, Math.sin(a) * 0.246 + 0.008]
  })
  tube(s, along(piping, () => 0.0065, [0, 1, 0]), { c: CREAM, segs: 6, caps: false })
  // The peak.
  const peak = (u: number, a: number, up: number): V3 => {
    const r = 0.186 + 0.095 * u * Math.cos(a * 0.92)
    return [Math.sin(a) * r, 0.004 + up - 0.045 * u * u - 0.03 * u, Math.cos(a) * r]
  }
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 4; j++) {
      const [a0, a1] = [-1.25 + (2.5 * i) / 14, -1.25 + (2.5 * (i + 1)) / 14]
      const [u0, u1] = [j / 4, (j + 1) / 4]
      const n = unit([Math.sin((a0 + a1) / 2) * 0.5, 0.85, Math.cos((a0 + a1) / 2) * 0.5])
      s.quad(peak(u0, a0, 0.006), peak(u0, a1, 0.006), peak(u1, a1, 0.006), peak(u1, a0, 0.006), n, BLACK, gloss)
      s.quad(peak(u0, a0, -0.004), peak(u0, a1, -0.004), peak(u1, a1, -0.004), peak(u1, a0, -0.004), mul(n, -1),
        BLACK, leather)
    }
  // The badge: a brass shield, and the number stands on it.
  const b = turned([0, 0.052, 0.204], 0, -0.3)
  ball(s, b, [0.036, 0.042, 0.012], GOLD, brass, 16)
  tube(s, along(Array.from({ length: 13 }, (_, i): V3 => atIn(b, [-0.012 + Math.cos((i / 12) * 6.283) * 0.008,
    Math.sin((i / 12) * 6.283) * 0.014, 0.012])), () => 0.0032, [0, 1, 0]), { c: NAVY, segs: 5 })
  tube(s, along([[0.004, 0.014, 0.012], [0.021, 0.014, 0.012],
    [0.011, -0.015, 0.012]].map((p) => atIn(b, p as unknown as V3)), () => 0.0032, [0, 1, 0]), { c: NAVY, segs: 5 })
})

/** A shoe for standing in all night: her size, a low heel, three laces. */
const shoePart = part((s) => {
  const r = (z: number, w: number, h: number): Ring => ({ o: [0, h / 2 + 0.014, z], x: [1, 0, 0], z: [0, 1, 0], rx: w,
    rz: h / 2 })
  tube(s, [r(-0.074, 0.02, 0.04), r(-0.066, 0.042, 0.075), r(-0.03, 0.05, 0.088), r(0.02, 0.052, 0.082),
    r(0.065, 0.063, 0.068), r(0.11, 0.064, 0.058), r(0.145, 0.047, 0.05), r(0.163, 0.018, 0.03)],
    { c: SHOE, stuff: gloss, segs: 18, square: 2.5 })
  const sole = (z: number, w: number): Ring => ({ o: [0, 0.009, z], x: [1, 0, 0], z: [0, 1, 0], rx: w, rz: 0.011 })
  tube(s, [sole(-0.078, 0.03), sole(-0.06, 0.049), sole(0.02, 0.05), sole(0.075, 0.068), sole(0.13, 0.06),
    sole(0.17, 0.02)], { c: BLACK, stuff: leather, segs: 12, square: 4 })
  box(s, { ...WORLD, o: [0, 0.006, -0.045] }, [0.044, 0.014, 0.034], BLACK, leather)
  for (const z of [0.022, 0.044, 0.066]) rod(s, [-0.032, 0.093 - z * 0.33, z], [0.032, 0.093 - z * 0.33, z + 0.006],
    0.0055, CREAM)
  for (const x of [-1, 1]) ball(s, turned([x * 0.022, 0.09, 0.012], x * 0.7, 0.3, x * 0.5), [0.02, 0.006, 0.011],
    CREAM, cloth, 8)
})

/** The ticket machine: brass and leather, a dial, a crank, and a strip of tickets hanging out of it. */
const machinePart = part((s) => {
  const r = (y: number, x: number, z: number, c?: RGB, stuff?: number): Ring => ({ ...ringAt(y, x, z), c, stuff })
  tube(s, [r(-0.085, 0.062, 0.034, hex(0x5a3420), leather), r(-0.078, 0.07, 0.04), r(0.03, 0.07, 0.04, GOLD, brass),
    r(0.04, 0.074, 0.044), r(0.07, 0.074, 0.044, hex(0x5a3420), leather), r(0.078, 0.062, 0.034)],
    { c: SHOE, segs: 20, square: 5 })
  tube(s, along([[0, -0.018, 0.038], [0, -0.018, 0.05]], () => 0.036, [1, 0, 0]), { c: GOLD, stuff: brass, segs: 18 })
  tube(s, along([[0, -0.018, 0.049], [0, -0.018, 0.053]], () => 0.027, [1, 0, 0]), { c: CREAM, segs: 18 })
  rod(s, [0, -0.018, 0.056], [0.014, -0.002, 0.056], 0.003, RED, cloth, 5)
})

// ---- Hands ----

export interface Grip {
  /** 0 open, 1 shut. */
  fist: number
  /** The first finger stays out. */
  point: number
  /** The fingers apart. */
  spread?: number
  /** Each finger's own curl added: first, middle, ring, little; and the thumb's. */
  each?: readonly [number, number, number, number, number]
}

/** Which way a hand goes: its frame's y runs down the fingers and its z out of the palm. */
export function handFrame(limb: Limb, side: -1 | 1, ribs: Frame, bendBack: number, twist: number): Frame {
  const y = unit(sub(limb.to, limb.bend))
  // Hanging, the palm looks at the thigh; the twist turns it about the arm.
  const inward = unit(add(mul(ribs.x, -side), ribs.z, 0.25))
  const z0 = unit(sub(inward, mul(y, dot(inward, y))))
  const x0 = cross(y, z0)
  const z1 = add(mul(z0, Math.cos(twist)), x0, Math.sin(twist))
  const x = cross(y, z1)
  const y2 = add(mul(y, Math.cos(bendBack)), z1, Math.sin(bendBack))
  return { o: limb.to, x, y: y2, z: cross(x, y2) }
}

/** A gloved hand (or a dead one), its wrist at the frame's own place. `thumb` is the side the thumb is on. */
export function hand(s: Sink, f: Frame, k: number, thumb: -1 | 1, g: Grip,
  look: { c: RGB; dark: RGB; stuff: number; cuff: boolean; bone?: boolean }): void {
  const { c, dark, stuff } = look
  const thin = look.bone ? 0.78 : 1
  const long = look.bone ? 1.35 : 1
  const P = (x: number, y: number, z: number): V3 => atIn(f, [x * k * thumb, y * k, z * k])
  if (look.cuff) {
    const r = (y: number, w: number, tint?: RGB): Ring => ({ o: P(0, y, 0), x: f.x, z: f.z, rx: w * k,
      rz: w * k * 0.82, c: tint })
    tube(s, [r(-0.055, 0.047, dark), r(-0.047, 0.049, c), r(-0.012, 0.038), r(0.012, 0.034)], { c, stuff, segs: 14 })
  }
  const palm = (y: number, w: number, d: number): Ring => ({ o: P(0.002, y, 0), x: f.x, z: f.z,
    rx: w * k * (look.bone ? 0.9 : 1), rz: d * k })
  tube(s, [palm(-0.006, 0.026, 0.02), palm(0.018, 0.037, 0.024), palm(0.048, 0.043, 0.025), palm(0.078, 0.043, 0.022),
    palm(0.094, 0.036, 0.016)], { c, stuff, segs: 14, square: 2.6 })
  const spread = g.spread ?? 0.25
  const curlOf = (i: number): number => clamp(g.fist * (i === 0 ? 1 - g.point : 1) + (g.each?.[i] ?? 0), -0.2, 1.15)
  for (let i = 0; i < 4; i++) {
    const curl = curlOf(i)
    const out = (1.5 - i) * 0.12 * spread * (1 - curl)
    const l = [0.052, 0.057, 0.053, 0.043][i]! * long
    const r = [0.0165, 0.017, 0.0165, 0.015][i]! * thin
    const base: V3 = [0.032 - 0.0215 * i, 0.086 - (i === 3 ? 0.008 : 0), 0]
    const [a1, a2] = [curl * 1.35, curl * 1.35 + curl * 1.7]
    const mid = add(base, [out * l, Math.cos(a1) * l, Math.sin(a1) * l])
    const tip = add(mid, [out * l * 0.8, Math.cos(a2) * l * 0.85, Math.sin(a2) * l * 0.85])
    const line = bend(P(...base), P(...mid), P(...tip), 5, 0.4)
    tube(s, along(line, (u) => r * k * (1 - 0.14 * u), f.x), { c, stuff, segs: 8, caps: false })
    ball(s, { ...f, o: line[5]! }, [r * k * 0.87, r * k * 0.87, r * k * 0.87], c, stuff, 8)
    // A seam over each knuckle.
    if (!look.bone) ball(s, { ...f, o: P(base[0], base[1] - 0.004, -0.013) }, [0.012 * k, 0.012 * k, 0.012 * k], dark,
      stuff, 7)
  }
  const tc = clamp(g.fist * 0.9 + (g.each?.[4] ?? 0), -0.3, 1.2)
  const b: V3 = [0.03, 0.022, 0.006]
  const m = add(b, [0.036 * (1 - tc * 0.55), 0.028, 0.012 + 0.022 * tc])
  const e = add(m, [0.016 - 0.05 * tc, 0.036 - 0.008 * tc, 0.004 + 0.012 * tc])
  const line = bend(P(...b), P(...m), P(...e), 5, 0.5)
  tube(s, along(line, (u) => (0.021 - 0.004 * u) * k * thin, f.z), { c, stuff, segs: 8, caps: false })
  ball(s, { ...f, o: line[5]! }, [0.0172 * k * thin, 0.0172 * k * thin, 0.0172 * k * thin], c, stuff, 8)
}

const GLOVES = { c: GLOVE, dark: GLOVE_DARK, stuff: leather, cuff: true }

/** A sleeve from shoulder to wrist, ending in her cuff: dark, cream, dark. */
export function sleeve(s: Sink, l: Limb, x: V3, k: number, thick = 1): void {
  const pts = bend(l.from, l.bend, l.to, 12, 0.42)
  const rings = along(pts,
    (u) => lerp(0.074, 0.053, smooth(u * 1.1)) * k * thick * (1 + 0.1 * Math.exp(-(((u - 0.5) / 0.12) ** 2))), x)
  tube(s, rings.slice(0, 11), { c: COAT, segs: 14 })
  const back = unit(sub(pts[12]!, pts[10]!))
  const cuff = (d: number, r: number, c?: RGB): Ring => ({ ...rings[12]!, o: add(l.to, back, -d * k),
    rx: r * k * thick, rz: r * k * thick, c })
  tube(s, [cuff(0.105, 0.057, TRIM), cuff(0.084, 0.064), cuff(0.076, 0.064, CREAM), cuff(0.05, 0.065, TRIM),
    cuff(0.03, 0.065), cuff(0.026, 0.055)], { c: TRIM, segs: 16 })
}

// ---- Dot ----

/** What follows her: the same pose a little earlier, so cloth, curls and gear come after the body that carries them. */
export interface Late {
  hem: Pose
  curls: Pose
  gear: Pose
}
export interface DotGear {
  /** The cap: on her head, or wherever it is. */
  cap: Frame | 'on' | null
  /** Its tilt on her head, forward and aside. */
  capTilt: readonly [number, number]
  /** The punch in her hand, shut this far; null when it is away. */
  punch: number | null
  /** A ticket in the other. */
  ticket: boolean
  gripA?: Grip
  gripB?: Grip
  /** Squashed by a landing: under 1 is shorter and wider. */
  squash: number
  /** The wind of a spin under her skirt. */
  flare: number
  gold: number
}

export function drawDot(s: Sink, clear: Sink, p: Pose, late: Late, g: DotGear): Bones {
  const b = DOT
  const j = bonesOf(p, b)
  const hem = bonesOf(late.hem, b)
  const gear = bonesOf(late.gear, b)

  // Legs and shoes.
  for (const [l, f] of [[j.legL, j.footL], [j.legR, j.footR]] as const) {
    const pts = bend(l.from, l.bend, l.to, 11, 0.4)
    tube(s, along(pts, (u) => lerp(0.098, 0.05,
      smooth(u * 1.05)) + 0.017 * Math.exp(-(((u - 0.68) / 0.13) ** 2)) - 0.006 * Math.exp(-(((u - 0.5) / 0.06) ** 2)), j.root.x), { c: STOCKING, segs: 14 })
    stamp(s, shoePart(), f, 1.16)
  }

  // Body: hips, belly and chest in one, the coat buttoned over it.
  const line = spineOf(j, b, 14, 0.1)
  const profile = (u: number): [number, number] => {
    const k: readonly (readonly [number, number, number])[] = [[0, 0.284, 0.246], [0.16, 0.266, 0.232],
      [0.34, 0.244, 0.226], [0.5, 0.222, 0.208], [0.66, 0.212, 0.186], [0.8, 0.198, 0.158], [0.9, 0.152, 0.126],
      [0.96, 0.095, 0.092], [1, 0.07, 0.072]]
    let i = 0
    while (i < k.length - 2 && k[i + 1]![0] < u) i++
    const [a, c] = [k[i]!, k[i + 1]!]
    const w = smooth((u - a[0]) / (c[0] - a[0]))
    return [lerp(a[1], c[1], w), lerp(a[2], c[2], w)]
  }
  // The belly comes after the hips.
  const lag = clamp(dot(sub(gear.pelvis.o, j.pelvis.o), j.pelvis.x), -0.05, 0.05)
  const rings = line.map((q, i): Ring => {
    const [rx, rz] = profile(q.u)
    const soft = Math.exp(-(((q.u - 0.3) / 0.2) ** 2))
    return { o: add(q.o, q.x, lag * 0.5 * soft), x: q.x, z: mul(q.z, -1), rx: rx * (g.squash < 1 ? 2 - g.squash : 1),
      rz: rz * (1 + 0.04 * soft), c: i === 0 ? TRIM : COAT }
  })
  /** A place on the coat: `u` up it, `a` round it from the front towards the picture's right; `out` off the cloth. */
  const onCoat = (u: number, a: number, out = 0): { o: V3; n: V3 } => {
    const i = clamp(u) * 14
    const [r, q] = [rings[Math.floor(i)]!, rings[Math.min(14, Math.floor(i) + 1)]!]
    const w = i - Math.floor(i)
    const o = mix3(r.o, q.o, w)
    const x = unit(mix3(r.x, q.x, w))
    const z = unit(mix3(mul(r.z, -1), mul(q.z, -1), w))
    const [rx, rz] = [lerp(r.rx, q.rx, w), lerp(r.rz, q.rz, w)]
    const n = unit(add(mul(x, Math.sin(a) / rx), z, Math.cos(a) / rz))
    return { o: add(add(add(o, x, Math.sin(a) * rx), z, Math.cos(a) * rz), n, out), n }
  }
  tube(s, rings.slice(0, 13), { c: COAT, segs: 26 })
  // Collar, scarf, neck.
  tube(s, [{ ...rings[12]!, rx: 0.118, rz: 0.112 }, { ...rings[13]!, rx: 0.108, rz: 0.104 },
    { ...rings[14]!, o: add(rings[14]!.o, j.ribs.y, 0.006), rx: 0.092, rz: 0.092 }], { c: RED, segs: 16 })
  rod(s, add(rings[13]!.o, j.ribs.y, -0.02), add(j.head.o, j.head.y, -0.1), 0.066, FACE, SKIN, 14)
  // The front: a dark edge to the coat, brass buttons, lapels, epaulettes, a belt.
  const edge = Array.from({ length: 11 }, (_, i) => onCoat(0.03 + 0.082 * i, 0.02, 0.002).o)
  tube(s, along(edge, () => 0.0065, j.ribs.x, 0.6), { c: TRIM, segs: 6 })
  for (let i = 0; i < 5; i++)
    for (const a of [-0.3, 0.3]) {
      const q = onCoat(0.2 + 0.135 * i, a, 0.004)
      ball(s, facing(q.o, q.n), [0.0155, 0.0155, 0.01], GOLD, brass, 10)
    }
  const belt = line.filter((_, i) => i >= 6 && i <= 7).map((q,
    i): Ring => ({ ...rings[6 + i]!, rx: rings[6 + i]!.rx + 0.008, rz: rings[6 + i]!.rz + 0.008 }))
  belt[1]!.o = mix3(belt[0]!.o, belt[1]!.o, 0.75)
  tube(s, belt, { c: TRIM, stuff: leather, segs: 26 })
  const buckle = onCoat(0.455, 0, 0.012)
  box(s, facing(buckle.o, buckle.n, j.ribs.y), [0.028, 0.022, 0.006], GOLD, brass)
  for (const side of [-1, 1] as const) {
    const [q, r] = [onCoat(0.9, side * 0.42, 0.012), onCoat(0.66, side * 0.12, 0.01)]
    tube(s, along([q.o, mix3(q.o, r.o, 0.5), r.o], (u) => lerp(0.034, 0.006, u), j.ribs.x, 0.3),
      { c: COAT_DARK, segs: 8 })
    const l = side < 0 ? j.armA : j.armB
    const top = add(add(l.from, j.ribs.y, 0.066), j.ribs.x, side * 0.008)
    box(s, { o: top, x: unit(add(j.ribs.x, j.ribs.y, -side * 0.35)), y: unit(add(j.ribs.y, j.ribs.x, side * 0.35)),
      z: j.ribs.z }, [0.052, 0.008, 0.026], TRIM, cloth)
    ball(s, { ...j.ribs, o: add(add(top, j.ribs.x, -side * 0.034), j.ribs.y, 0.018) }, [0.011, 0.008, 0.011], GOLD,
      brass, 8)
    ball(s, { ...j.ribs, o: l.from }, [0.08, 0.078, 0.08], COAT, cloth, 14)
  }

  // The skirt: it hangs from the hips, its hem comes after them, and it lies over the legs wherever they go.
  const n = 10
  const top = add(j.pelvis.o, j.pelvis.y, 0.05)
  const drop = 0.17
  const behind = add(mul(sub(hem.root.o, j.root.o), 0.5), sub(sub(hem.pelvis.o, hem.root.o),
    sub(j.pelvis.o, j.root.o)), 1.35)
  const hemAt = add(add(j.pelvis.o, behind, Math.min(1, 0.13 / Math.max(1e-6, len(behind)))), [0, 1, 0],
    -0.05 - drop + 0.12 * g.flare)
  const hx = unit(mix3(hem.root.x, hem.pelvis.x, 0.7))
  const hz = unit(sub(hem.root.z, mul(hx, dot(hx, hem.root.z))))
  const legs = [j.legL, j.legR].flatMap((l) => bend(l.from, l.bend, l.to, 12, 0.4).slice(1,
    8).map((o, i) => ({ o, r: lerp(0.122, 0.105, i / 6) })))
  const skirt = Array.from({ length: n }, (_, i): Ring => {
    const u = i / (n - 1)
    const o = mix3(top, hemAt, u)
    const x = unit(mix3(j.pelvis.x, hx, u))
    const z = unit(mix3(j.pelvis.z, hz, u))
    // The first ring is under the coat; from the second on it lies over whatever is there.
    const e = smooth(u) - (i === 0 ? 0.35 : 0)
    return { o, x, z: mul(z, -1), rx: lerp(0.256, 0.3 + 0.24 * g.flare, e), rz: lerp(0.224, 0.262 + 0.24 * g.flare, e) }
  })
  /** How far out the cloth lies at each ring and angle: its own hang, or over a leg. */
  const over = (r: Ring): ((a: number) => number) => {
    const up = unit(cross(r.z, r.x))
    const near = legs.flatMap(({ o, r: thick }) => {
      const d = sub(o, r.o)
      const w = 1 - (dot(d, up) / 0.15) ** 2
      return w > 0 ? [{ x: dot(d, r.x), z: dot(d, r.z), r: thick * Math.sqrt(w) }] : []
    })
    return (a) => {
      const [px, pz] = [Math.cos(a) * r.rx, Math.sin(a) * r.rz]
      const l = Math.hypot(px, pz)
      let far = l
      for (const q of near) far = Math.max(far, (q.x * px + q.z * pz) / l + q.r)
      return far / l - 1
    }
  }
  // The hem's cream line is the last eighth of the last step.
  const last = skirt[n - 1]!
  const before = skirt[n - 2]!
  const edgeRing: Ring = { ...last, o: mix3(before.o, last.o, 0.62), rx: lerp(before.rx, last.rx, 0.62),
    rz: lerp(before.rz, last.rz, 0.62), c: CREAM }
  const cloths = [...skirt.slice(0, n - 1), edgeRing, last]
  const drape = cloths.map((r, i) => (i ? over(r) : () => 0))
  tube(s, cloths, { c: SKIRT, segs: 44, caps: false,
    wave: (a, i) => drape[i]!(a) + 0.045 * (i / n) * Math.cos(a * 10) + 0.02 * g.flare * Math.cos(a * 4 + i) })

  // Strap and ticket machine, on the hip on the picture's right.
  const front = [0.93, 0.82, 0.7, 0.58, 0.46, 0.34, 0.24].map((u, i) => onCoat(u, lerp(-0.75, 1.35, i / 6), 0.01).o)
  tube(s, along(front, () => 0.017, j.ribs.y, 0.35), { c: hex(0x6b3d22), stuff: leather, segs: 8 })
  const rear = [0.93, 0.8, 0.66, 0.5, 0.36, 0.24].map((u, i) => onCoat(u, lerp(-0.9, -4.7, i / 5), 0.01).o)
  tube(s, along(rear, () => 0.017, j.ribs.y, 0.35), { c: hex(0x6b3d22), stuff: leather, segs: 8 })
  const hang = onCoat(0.12, 1.3, 0.055)
  const swung = sub(gear.pelvis.o, j.pelvis.o)
  const swing = mul(swung, Math.min(1, 0.15 / Math.max(1e-6, len(swung))))
  const m = facing(add(add(hang.o, swing, 0.55), j.root.y, -0.02 + 0.5 * Math.max(0, swing[1])),
    unit(add(hang.n, j.root.z, 0.8)), unit(add(j.root.y, swing, -2.2)))
  stamp(s, machinePart(), m, 1.05)
  const crank = p.hx * 9
  rod(s, atIn(m, [0.076, 0, 0]), atIn(m, [0.1, 0, 0]), 0.008, GOLD, brass)
  rod(s, atIn(m, [0.098, 0, 0]), atIn(m, [0.098, Math.sin(crank) * 0.045, Math.cos(crank) * 0.045]), 0.007, GOLD, brass)
  ball(s, { ...m, o: atIn(m, [0.108, Math.sin(crank) * 0.045, Math.cos(crank) * 0.045]) }, [0.014, 0.012, 0.012], RED,
    gloss, 8)
  const strip = Array.from({ length: 6 }, (_, i): V3 => add(atIn(m,
    [-0.03, -0.085 - 0.032 * i, 0.03 + 0.003 * i * i]), swing, 0.12 * i))
  tube(s, along(strip, () => 0.019, m.x, 0.1), { c: CREAM, segs: 6 })

  // Arms.
  for (const [l, side] of [[j.armA, -1], [j.armB, 1]] as const) {
    sleeve(s, l, j.ribs.z, 1)
    const [bendBack, twist, fist, point] = side < 0 ? [p.aw, p.at, p.af, p.ap] : [p.bw, p.bt, p.bf, p.bp]
    const f = handFrame(l, side, j.ribs, bendBack, side * twist)
    hand(s, f, 1.22, side < 0 ? 1 : -1, (side < 0 ? g.gripA : g.gripB) ?? { fist, point }, GLOVES)
    if (side < 0 && g.punch !== null) punch(s, f, g.punch)
    if (side > 0 && g.ticket) {
      const t = turned([0.0, 0.165, 0.035], 0.1, 0.5)
      box(s, within(f, t), [0.032, 0.056, 0.0022], CREAM, cloth)
      box(s, within(within(f, t), { ...WORLD, o: [0, 0.03, 0.003] }), [0.026, 0.01, 0.001], RED, cloth)
    }
  }

  // Head.
  const h = j.head
  const squash: V3 = [2 - g.squash, g.squash, 2 - g.squash]
  stamp(s, headPart(), h, squash)
  const w = bonesOf(late.curls, b)
  const slip = dirBack(h, sub(sub(w.head.o, w.root.o), sub(h.o, j.root.o)))
  const wob: Frame = { ...h, x: h.x, y: unit(add(add(h.y, h.x, clamp(slip[0] * 2.2, -0.28, 0.28)), h.z,
    clamp(slip[2] * 2.2, -0.28, 0.28))), o: add(h.o, h.y, clamp(slip[1] * 0.7, -0.03, 0.04)) }
  stamp(s, permPart(), wob, squash)
  if (g.cap === 'on') stamp(s, capPart(), capOn(h, g.capTilt, squash[1]), 1)
  else if (g.cap) stamp(s, capPart(), g.cap, 1)
  face(s, clear, h, p, g.gold)
  return j
}

const dirBack = (f: Frame, d: V3): V3 => [dot(f.x, d), dot(f.y, d), dot(f.z, d)]

export const capOn = (h: Frame, tilt: readonly [number, number], k = 1): Frame => within(h,
  turned([-tilt[1] * 0.14, (0.124 - Math.abs(tilt[0]) * 0.05) * k, -0.012 + tilt[0] * 0.1], 0, tilt[0], tilt[1]))

/** The cap on a head other than hers. */
export const stampCap = (s: Sink, h: Frame, tilt: readonly [number, number] = [-0.08, 0.2]): void => stamp(s,
  capPart(), capOn(h, tilt), 1)

/** Her ticket punch: two brass levers, a jaw. */
function punch(s: Sink, f: Frame, shut: number): void {
  const p = within(f, turned([0, 0.075, 0.04], 0, -0.35))
  for (const side of [-1, 1]) {
    const a = side * lerp(0.2, 0.05, shut)
    const at = (x: number, y: number): V3 => atIn(p,
      [Math.cos(a) * x + side * 0.01, y, Math.sin(a) * x + side * lerp(0.012, 0.004, shut)])
    tube(s, along([at(0.1, -0.06), at(0.03, -0.02), at(-0.05, 0.045), at(-0.115, 0.075)],
      (u) => lerp(0.012, 0.015, u), p.z), { c: GOLD, stuff: brass, segs: 8 })
  }
  ball(s, { ...p, o: atIn(p, [-0.05, 0.045, 0]) }, [0.02, 0.02, 0.024], GOLD, brass, 10)
}

/** Everything that moves in her face, and the glasses over it. */
function face(s: Sink, clear: Sink, h: Frame, p: Pose, gold: number): void {
  for (const side of [-1, 1] as const) {
    const eye = atIn(h, [side * 0.072, 0.03, 0.136])
    const f = within({ ...h, o: eye }, turned([0, 0, 0], side * 0.16, 0))
    ball(s, f, [0.043, 0.045, 0.043], WHITE, gloss, 14)
    const aside = clamp(p.look, -1, 1) * 0.45
    const gaze = within(f, turned([0, 0, 0], aside, 0.02))
    ball(s, { ...gaze, o: atIn(gaze, [0, 0, 0.028]) }, [0.021, 0.022, 0.018], hex(0x3f6f8f), gloss, 12)
    ball(s, { ...gaze, o: atIn(gaze, [0, 0, 0.037]) }, [0.0125, 0.0135, 0.0115], BLACK, gloss, 10)
    ball(s, { ...gaze, o: atIn(gaze, [0.007, 0.009, 0.046]) }, [0.0042, 0.0042, 0.003], WHITE, glow, 6)
    // The lids: a cap of skin that rolls down over the eye, blue on it; and one that comes up when she winks or smiles.
    const down = clamp(p.lid + (side > 0 ? p.wink : 0), 0, 1)
    const lid = within(f, turned([0, 0, 0], 0, lerp(-0.65, 0.92, down)))
    ball(s, lid, [0.0475, 0.0495, 0.0485], hex(0x8fa9c9), SKIN, 14, 0, 0.5)
    const up = clamp(p.smile * 0.55 + (side > 0 ? p.wink * 0.8 : 0))
    const under = within(f, turned([0, 0, 0], 0, Math.PI - lerp(-0.72, 0.42, up)))
    ball(s, under, [0.0465, 0.049, 0.0475], FACE, SKIN, 12, 0, 0.5)
    // Glasses.
    const g = within(h, turned([side * 0.083, 0.022, 0.186], side * 0.14, 0.04))
    const rim = Array.from({ length: 23 }, (_, i): V3 => atIn(g,
      [Math.cos((i / 22) * 2 * Math.PI) * 0.069, Math.sin((i / 22) * 2 * Math.PI) * 0.066, 0]))
    tube(s, along(rim, () => 0.0095, g.z), { c: hex(0x2b1d2c), stuff: gloss, segs: 8, caps: false })
    rod(s, atIn(g, [side * 0.07, 0.012, 0]), atIn(h, [side * 0.182, 0.02, 0.03]), 0.007, hex(0x2b1d2c), gloss, 6)
    lens(clear, g)
    // Brows, over the rims.
    const lift = side < 0 ? p.ba : p.bb
    const brow = [-1, -0.4, 0.2, 1].map((u, i): V3 => atIn(h, [side * (0.078 + 0.04 * u),
      0.098 + 0.034 * lift + [0, 0.011, 0.012, -0.004][i]! + (u < 0 ? -0.012 * Math.max(0, -lift) : 0),
      0.158 - 0.012 * Math.max(0, u)]))
    tube(s, along(brow, (u) => 0.0105 - 0.005 * u, h.y), { c: shade(PERM, 0.62), stuff: HAIR, segs: 7 })
  }
  tube(s, along([-1, -0.5, 0, 0.5, 1].map((u): V3 => atIn(h, [u * 0.018, 0.034 + 0.008 * (1 - u * u), 0.196])),
    () => 0.0075, h.y), { c: hex(0x2b1d2c), stuff: gloss, segs: 6 })

  // The mouth: a small red line, until it is not.
  const sm = clamp(p.smile, -0.4, 1)
  const open = Math.max(clamp((sm - 0.35) / 0.65), p.jaw)
  const wide = lerp(0.034, 0.078, clamp(sm))
  const at = (u: number, y: number, out = 0): V3 => {
    const x = u * wide
    return atIn(h, [x, -0.094 + y, 0.166 - 1.7 * x * x + out])
  }
  const upper = (u: number): number => (u * u - 0.35) * 0.034 * sm - (1 - u * u) * 0.002
  const lower = (u: number): number => upper(u) - (1 - u * u) * 0.036 * open - 0.004
  const us = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]
  if (open > 0.04)
    for (let i = 0; i < 8; i++) {
      const [a, b] = [us[i]!, us[i + 1]!]
      const tooth = i === 5 && gold > 0
      s.quad(at(a, upper(a), 0.004), at(b, upper(b), 0.004), at(b, lower(b), 0.003), at(a, lower(a), 0.003), h.z,
        hex(0x4a1420), cloth)
      const [ta, tb] = [mix(upper(a), lower(a), 0.62), mix(upper(b), lower(b), 0.62)]
      s.quad(at(a + 0.012, upper(a), 0.007), at(b - 0.012, upper(b), 0.007), at(b - 0.012, tb, 0.007),
        at(a + 0.012, ta, 0.007), h.z, tooth ? GOLD : WHITE, tooth ? brass : gloss)
    }
  tube(s, along(us.map((u) => at(u, upper(u), 0.006)),
    (u) => 0.0085 * (1 - 0.5 * Math.abs(2 * u - 1) ** 3) * lerp(1.15, 0.9, clamp(sm)), h.y),
    { c: LIP, stuff: gloss, segs: 8 })
  tube(s, along(us.map((u) => at(u, lower(u), 0.006)),
    (u) => 0.0098 * (1 - 0.5 * Math.abs(2 * u - 1) ** 3) * lerp(1.15, 0.9, clamp(sm)), h.y),
    { c: LIP, stuff: gloss, segs: 8 })
}
const mix = lerp

/** A lens: a shallow dome that only shows what shines on it. */
function lens(s: Sink, g: Frame): void {
  const n = 18
  const p = (r: number, i: number): V3 => atIn(g,
    [Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r, 0.012 * (1 - (r / 0.068) ** 2)])
  const nr = (r: number, i: number): V3 => unit(dirIn(g, [(Math.cos((i / n) * 2 * Math.PI) * r) / 0.068,
    (Math.sin((i / n) * 2 * Math.PI) * r) / 0.068, 1.6]))
  s.room(n * 12)
  for (let i = 0; i < n; i++)
    for (const [r0, r1] of [[0, 0.036], [0.036, 0.068]] as const)
      for (const [r, k] of [[r0, i], [r1, i], [r1, i + 1], [r0, i], [r1, i + 1], [r0, i + 1]] as const) {
        const [a, m] = [p(r, k), nr(r, k)]
        s.corner(a[0], a[1], a[2], m[0], m[1], m[2], WHITE, glass)
      }
}

// ---- The dead ----

const ROT = [hex(0x9fb98a), hex(0x8fae9c), hex(0xb3b58a), hex(0x93a9b5), hex(0xa5b37f)] as const
const RAGS = [hex(0x5b6b78), hex(0x7a4a3f), hex(0x4c5a4a), hex(0x6a5a7a), hex(0x7b6a48)] as const

/** Bathing suits with hoops, and rubber caps. */
const SUITS = [hex(0x2f5f8a), hex(0xc8452f), hex(0x2c6b52), hex(0x7d3f6a), hex(0xd08a2f)] as const
const CAPS = [hex(0xe0b04a), hex(0xf0e8d0), hex(0xd8768a), hex(0x5fc3c0), hex(0xc8452f)] as const
const HOOP = hex(0xf3ead0)

export interface DeadGear {
  /** Which one: his colours, his hair, what is torn. */
  who: number
  /** 0 shut to 1 hanging open. */
  jaw: number
  cap: boolean
  capTilt?: readonly [number, number]
  gripA?: Grip
  gripB?: Grip
  /** The arm on the picture's left ends at the elbow; what came off is somewhere else (armOff). */
  lost?: boolean
  /** Fewer corners, for one at the back. */
  rough?: boolean
  /** He has come for a swim: a suit with hoops, a cap, goggles, and no boots. */
  bather?: boolean
}

export function drawDead(s: Sink, p: Pose, late: Pose, g: DeadGear): Bones {
  const b = DEAD
  const k = b.size
  const j = bonesOf(p, b)
  const w = bonesOf(late, b)
  const c = ROT[g.who % 5]!
  const rag = RAGS[g.who % 5]!
  const dark = shade(rag, 0.62)
  const suit = SUITS[g.who % 5]!
  const segs = g.rough ? 10 : 14

  // Trousers, one leg torn at the knee, and what is left of the boots.
  for (const [l, f, side] of [[j.legL, j.footL, -1], [j.legR, j.footR, 1]] as const) {
    const pts = bend(l.from, l.bend, l.to, 9, 0.3)
    const torn = side * (g.who % 2 ? 1 : -1) > 0
    tube(s, along(pts, (u) => lerp(0.07, 0.03, u) * k, j.root.x), { c: shade(c, 0.85), stuff: SKIN, segs })
    if (g.bather) {
      const short = along(pts, (u) => lerp(0.092, 0.07, u) * k, j.root.x).slice(0, 5)
      tube(s, short.map((r, i) => ({ ...r, c: i % 2 ? HOOP : suit })), { c: suit, segs, caps: false })
      bareFoot(s, f, k, shade(c, 0.9))
      continue
    }
    const legging = along(pts, (u) => lerp(0.088, 0.062, u) * k, j.root.x).slice(0, torn ? 6 : 9)
    tube(s, legging, { c: shade(dark, 0.8), segs, caps: false,
      wave: (a, i) => (i === legging.length - 1 ? 0.16 * Math.cos(a * 5) : 0) })
    stamp(s, shoePart(), f, [1.12 * k, 1.05 * k, 1.35 * k])
  }

  // The body, thin, in an open coat.
  const line = spineOf(j, b, 9, 0.09)
  const radius = (u: number): [number, number] => [lerp(0.135, 0.15, Math.sin(u * 2.6)) * (u > 0.86 ? lerp(1, 0.36,
    (u - 0.86) / 0.14) : 1), lerp(0.1, 0.108, Math.sin(u * 2.6)) * (u > 0.86 ? lerp(1, 0.45, (u - 0.86) / 0.14) : 1)]
  const rings = line.map((q): Ring => ({ o: q.o, x: q.x, z: mul(q.z, -1), rx: radius(q.u)[0] * k,
    rz: radius(q.u)[1] * k }))
  if (g.bather) tube(s, rings.map((r, i) => ({ ...r, rx: r.rx * 1.05, rz: r.rz * 1.07, c: i > 7 ? c : i % 2 ? HOOP : suit })), { c, segs: 16 })
  else tube(s, rings, { c: g.who % 2 ? hex(0xcfc7ad) : hex(0xb7a98c), segs: 16 })
  // Ribs, where the shirt has gone.
  for (let i = 0; i < 3 && !g.bather; i++) {
    const q = line[4 + i]!
    const [rx, rz] = radius(q.u)
    for (const side of [-1, 1]) {
      const pts = [0.12, 0.35, 0.62].map((a): V3 => add(add(q.o, q.x, side * Math.sin(a) * rx * k * 1.03), q.z,
        Math.cos(a) * rz * k * 1.05))
      tube(s, along(pts, () => 0.009 * k, j.ribs.y), { c: hex(0xe9e2c8), segs: 6 })
    }
  }
  for (const side of g.bather ? [] : [-1, 1]) {
    // Each half of the coat: from the back round the side, open in front, its hem swinging after him.
    const rows = 7
    const cols = 6
    const at = (r: number, q: number): { o: V3; n: V3 } => {
      const u = 1 - r / (rows - 1)
      const low = r > 4 ? (r - 4) / 2 : 0
      const f = line[Math.round(clamp(0.18 + 0.74 * u) * 9)]!
      const a = lerp(Math.PI, 0.5 + 0.1 * low, q / cols)
      const [rx, rz] = radius(clamp(0.18 + 0.72 * u))
      const flare = 1.16 + 0.3 * low
      const swing = low * 1.4
      const o = add(add(add(f.o, f.x, side * Math.sin(a) * rx * k * flare), f.z, Math.cos(a) * rz * k * flare),
        j.pelvis.y, -0.15 * low * k)
      return { o: add(o, sub(w.pelvis.o, j.pelvis.o), swing), n: unit(add(mul(f.x, side * Math.sin(a)), f.z,
        Math.cos(a))) }
    }
    for (let r = 0; r < rows - 1; r++)
      for (let q = 0; q < cols; q++) {
        const [a, b2, c2, d] = [at(r, q), at(r, q + 1), at(r + 1, q + 1), at(r + 1, q)]
        s.room(6)
        for (const v of [a, b2, c2, a, c2, d]) s.corner(v.o[0], v.o[1], v.o[2], v.n[0], v.n[1], v.n[2],
          r === rows - 2 ? dark : rag, cloth)
      }
  }

  // Arms: a torn sleeve to the elbow, bone and skin after it.
  for (const [l, side] of [[j.armA, -1], [j.armB, 1]] as const) {
    const lost = side < 0 && g.lost
    const pts = bend(l.from, l.bend, l.to, 10, 0.25)
    ball(s, { ...j.ribs, o: l.from }, [0.066 * k, 0.066 * k, 0.066 * k], g.bather ? suit : rag, cloth, 10)
    const cut = along(pts, (u) => lerp(0.064, 0.056, u) * k, j.ribs.z).slice(0, lost ? 5 : g.bather ? 4 : g.who % 3 === 0 ? 9 : 6)
    tube(s, g.bather ? cut.map((r, i) => ({ ...r, c: i % 2 ? HOOP : suit })) : cut, { c: rag, segs, caps: false,
      wave: (a, i) => (i === cut.length - 1 && !g.bather ? 0.2 * Math.cos(a * 5 + g.who) : 0) })
    if (lost) {
      ball(s, { ...j.ribs, o: pts[4]! }, [0.035 * k, 0.035 * k, 0.035 * k], hex(0xe9e2c8), cloth, 8)
      continue
    }
    tube(s, along(pts, (u) => lerp(0.04, 0.026, u) * k, j.ribs.z).slice(g.bather ? 2 : 3), { c, stuff: SKIN, segs: 10 })
    const [bb, tw, fist, point] = side < 0 ? [p.aw, p.at, p.af, p.ap] : [p.bw, p.bt, p.bf, p.bp]
    hand(s, handFrame(l, side, j.ribs, bb, side * tw), 1.3 * k, side < 0 ? 1 : -1,
      (side < 0 ? g.gripA : g.gripB) ?? { fist, point, spread: 0.7 },
      { c, dark: shade(c, 0.6), stuff: SKIN, cuff: false, bone: true })
  }

  // Neck and head.
  const h = j.head
  tube(s, along(bend(add(rings[9]!.o, j.ribs.y, -0.03), add(rings[9]!.o, j.ribs.y, 0.03 * k),
    add(h.o, h.y, -0.08 * k), 4), () => 0.042 * k, j.ribs.x), { c: shade(c, 0.9), stuff: SKIN, segs: 10 })
  deadHead(s, h, k, c, g)
  if (g.cap) stamp(s, capPart(), capOn({ ...h, o: add(h.o, h.y, 0.012) }, g.capTilt ?? [-0.05, 0.22]), 1.0)
  return j
}

/** Bare, and long in the toes. */
function bareFoot(s: Sink, f: Frame, k: number, c: RGB): void {
  ball(s, within(f, turned([0, 0.04 * k, 0.035 * k], 0)), [0.05 * k, 0.042 * k, 0.12 * k], c, SKIN, 12)
  for (let i = 0; i < 4; i++) ball(s, within(f, turned([(i - 1.5) * 0.026 * k, 0.026 * k, (0.15 - 0.008 * i) * k], 0)), [0.015 * k, 0.017 * k, 0.034 * k], c, SKIN, 7)
}

/** A leg that sticks up out of the water from the hip, leaning so far to the side, its toes pointed. */
export function bathingLeg(s: Sink, hip: V3, side: -1 | 1, lean: number, who: number): void {
  const k = DEAD.size
  const c = shade(ROT[who % 5]!, 1.05)
  const to = (d: number, forward = 0): V3 => add(hip, [side * 0.08 + Math.sin(lean) * d, Math.cos(lean) * d, forward], k)
  const pts = [to(0), to(0.18, 0.01), to(0.34, 0.02), to(0.5, 0.012), to(0.66), to(0.8, 0.01), to(0.9, 0.03)]
  const thick = [0.09, 0.075, 0.052, 0.056, 0.036, 0.04, 0.012]
  tube(s, along(pts, (u) => thick[Math.round(u * 6)]! * k), { c, stuff: SKIN, segs: 12 })
  tube(s, along(pts.slice(0, 2), () => 0.094 * k), { c: SUITS[who % 5]!, segs: 12, caps: false })
}

/** What the lit windows of her tram show of whoever rides home in it: head and shoulders, flat against the pane. */
export function rider(s: Sink, o: V3, who: number, tilt: number, bather: boolean): void {
  const f = turned(o, 0, 0, tilt)
  const P = (x: number, y: number, z: number): Frame => within(f, turned([x, y, z], 0))
  const c = ROT[who % 5]!
  const suit = (bather ? SUITS : RAGS)[who % 5]!
  ball(s, P(0, -0.34, 0), [0.27, 0.15, 0.05], suit, cloth, 14)
  if (bather) box(s, P(0, -0.31, 0.045), [0.24, 0.022, 0.01], HOOP, cloth)
  ball(s, P(0, -0.02, 0.01), [0.155, 0.19, 0.06], c, SKIN, 16)
  ball(s, P(0, -0.115, 0.065), [0.075, 0.035, 0.012], BLACK, cloth, 10)
  for (let i = -1; i <= 1; i++) box(s, P(i * 0.04, -0.1, 0.078), [0.013, 0.016, 0.004], HOOP, gloss)
  for (const x of [-1, 1]) {
    ball(s, P(x * 0.062, 0.025, 0.06), bather ? [0.058, 0.05, 0.02] : [0.042, 0.042, 0.016], BLACK, gloss, 10)
    ball(s, P(x * 0.062, 0.025, 0.08), bather ? [0.04, 0.034, 0.008] : [0.016, 0.016, 0.006], bather ? hex(0xa8ffe6) : hex(0xffd23f), glow, 8)
  }
  const cap = CAPS[who % 5]!
  if (bather) {
    ball(s, P(0, 0.05, 0.012), [0.168, 0.165, 0.066], cap, gloss, 16, 0, 0.5)
    return
  }
  // Still with the number that was never called.
  const card = P(0.07, -0.33, 0.07)
  box(s, card, [0.135, 0.088, 0.008], [hex(0xf4ecd2), hex(0x9ec9e8), hex(0xf3d063), hex(0xa9d99b), hex(0xf09a8c)][who % 5]!, cloth)
  for (const x of [-0.075, 0, 0.075]) box(s, within(card, turned([x, 0, 0.01], 0)), [0.022, 0.046, 0.003], BLACK, cloth)
  // Hats, as people wear them to an office.
  if (who % 3 === 0) box(s, P(0, 0.115, 0.03), [0.23, 0.016, 0.03], cap, cloth)
  ball(s, P(0, who % 3 ? 0.075 : 0.12, 0.015), who % 3 === 1 ? [0.17, 0.12, 0.066] : [0.145, 0.13, 0.06], cap, cloth, 14, 0, 0.5)
}

/** A head with less in it than there was: deep eyes with a light in them, no nose, and a jaw that hangs and laughs. */
export function deadHead(s: Sink, h: Frame, k: number, c: RGB, g: Pick<DeadGear, 'jaw' | 'who' | 'cap' | 'bather'>): void {
  const P = (x: number, y: number, z: number): V3 => atIn(h, [x * k, y * k, z * k])
  const F = (x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): Frame => within(h,
    turned([x * k, y * k, z * k], yaw, pitch, roll))
  const R = (x: number, y: number, z: number): V3 => [x * k, y * k, z * k]
  const deep = shade(c, 0.28)
  const bone = hex(0xf1ead0)
  ball(s, F(0, 0.045, -0.012), R(0.138, 0.142, 0.152), c, SKIN, 20)
  // Cheekbones, brow, the hollow under them.
  ball(s, F(0, -0.03, 0.05), R(0.104, 0.085, 0.095), c, SKIN, 16)
  for (const x of [-1, 1]) {
    ball(s, F(x * 0.082, -0.012, 0.098, x * 0.5), R(0.038, 0.022, 0.03), shade(c, 1.12), SKIN, 10)
    ball(s, F(x * 0.056, 0.03, 0.112), R(0.041, 0.04, 0.032), deep, cloth, 14)
    ball(s, F(x * 0.055, 0.027, 0.133), R(0.022, 0.022, 0.02), hex(0xffd23f), glow, 14)
    ball(s, F(x * 0.053, 0.026, 0.1515), R(0.0075, 0.0085, 0.005), hex(0x3a0d05), cloth, 6)
    // Laughing pushes the brows up in the middle.
    tube(s, along([P(x * 0.018, 0.066 + 0.012 * g.jaw, 0.143), P(x * 0.055, 0.078 + 0.01 * g.jaw, 0.136),
      P(x * 0.1, 0.055, 0.1)], (u) => lerp(0.014, 0.008, u) * k, h.y), { c: shade(c, 0.8), stuff: SKIN, segs: 7 })
    ball(s, F(x * 0.142, 0.01, -0.005, x * 0.4), R(0.014, 0.036, 0.026), shade(c, 0.92), SKIN, 8)
    ball(s, F(x * 0.013, -0.018, 0.143), R(0.009, 0.016, 0.01), deep, cloth, 7)
  }
  // Teeth above, in the skull.
  for (let i = 0; i < 6; i++) {
    if ((i + g.who) % 5 === 3) continue
    const x = (i - 2.5) * 0.0215
    box(s, F(x, -0.066 - 0.004 * dice(i + g.who * 7), 0.128 - 9 * x * x, x * 6), R(0.0092, 0.015, 0.007), bone, gloss)
  }
  // The jaw turns on a hinge under the ears.
  const a = 0.1 + g.jaw * 0.62
  const jaw = within(h, turned([0, -0.022 * k, 0.0], 0, a))
  const J = (x: number, y: number, z: number): V3 => atIn(jaw, [x * k, y * k, z * k])
  tube(s, along([J(-0.098, -0.02, 0.01), J(-0.09, -0.06, 0.05), J(-0.05, -0.078, 0.11), J(0, -0.08, 0.128),
    J(0.05, -0.078, 0.11), J(0.09, -0.06, 0.05), J(0.098, -0.02, 0.01)],
    (u) => lerp(0.02, 0.029, Math.sin(u * Math.PI)) * k, h.y), { c, stuff: SKIN, segs: 10 })
  for (let i = 0; i < 6; i++) {
    if ((i * 3 + g.who) % 7 === 2) continue
    const x = (i - 2.5) * 0.02
    box(s, within(jaw, turned([x * k, -0.05 * k, (0.122 - 9 * x * x) * k], x * 6, 0)), R(0.0085, 0.013, 0.006), bone,
      gloss)
  }
  // The dark of the mouth, and a tongue that has seen better days.
  ball(s, F(0, -0.075 - 0.028 * g.jaw, 0.055), R(0.072, 0.03 + 0.05 * g.jaw, 0.06), hex(0x2a0a10), cloth, 12)
  tube(s, along([J(0, -0.062, 0.04), J(0.004, -0.05, 0.09), J(0.012, -0.056, 0.128 + 0.02 * g.jaw)], () => 0.02 * k,
    h.x, 0.45), { c: hex(0x8f4a63), stuff: gloss, segs: 8 })
  if (g.bather) {
    for (const x of [-1, 1]) {
      const rim = Array.from({ length: 13 }, (_, i): V3 => P(x * 0.056 + Math.cos((i / 12) * 2 * Math.PI) * 0.043, 0.03 + Math.sin((i / 12) * 2 * Math.PI) * 0.038, 0.142))
      tube(s, along(rim, () => 0.0095 * k, h.z), { c: BLACK, stuff: gloss, segs: 7, caps: false })
      tube(s, along([P(x * 0.098, 0.03, 0.135), P(x * 0.146, 0.034, 0.05), P(x * 0.15, 0.036, -0.05)], () => 0.01 * k, h.y), { c: BLACK, stuff: leather, segs: 6 })
    }
    rod(s, P(-0.016, 0.034, 0.15), P(0.016, 0.034, 0.15), 0.007 * k, BLACK, gloss, 6)
    if (g.cap) return
    // Pulled down over the ears, as the rules want it; one has flowers on his.
    const rubber = CAPS[g.who % 5]!
    ball(s, F(0, 0.05, -0.014), R(0.15, 0.152, 0.163), rubber, gloss, 20, 0, 0.5)
    tube(s, along(Array.from({ length: 17 }, (_, i): V3 => P(Math.cos((i / 16) * 2 * Math.PI) * 0.15, 0.052, Math.sin((i / 16) * 2 * Math.PI) * 0.163 - 0.014)), () => 0.009 * k, h.y),
      { c: shade(rubber, 0.8), stuff: gloss, segs: 6, caps: false })
    if (g.who === 2) for (let i = 0; i < 9; i++) {
      const [a, up] = [i * 2.4, 0.35 + 0.6 * dice(i + 4)]
      const d: V3 = unit([Math.cos(a) * (1 - up * 0.6), up, Math.sin(a) * (1 - up * 0.6)])
      ball(s, F(d[0] * 0.152, 0.05 + d[1] * 0.155, -0.014 + d[2] * 0.165), R(0.03, 0.022, 0.03), i % 2 ? HOOP : hex(0xffce3a), gloss, 8)
    }
    return
  }
  if (g.cap) return
  // Hair, where it held.
  for (let i = 0; i < 9; i++) {
    const y = 0.75 - 0.5 * dice(i + g.who * 11)
    const t = i * 2.1 + g.who
    const d: V3 = unit([Math.cos(t) * 0.8, y, Math.sin(t) * 0.7 - 0.35])
    const from = P(d[0] * 0.13, 0.045 + d[1] * 0.135, -0.012 + d[2] * 0.145)
    const to = add(add(from, dirIn(h, d), 0.07 * k), h.y, -0.03 * k + 0.05 * k * dice(i + 3))
    tube(s, along(bend(from, mix3(from, add(to, dirIn(h, d), 0.03 * k), 0.6), to, 4),
      (u) => 0.013 * (1 - 0.8 * u) * k, h.x), { c: [hex(0x2b2a33), hex(0x6b5a3a), hex(0x8a8f96), hex(0x4a2a22),
      hex(0x20262c)][g.who % 5]!, stuff: HAIR, segs: 5 })
  }
}

/** A forearm on its own, elbow at the frame's place, with its hand still going. */
export function armOff(s: Sink, f: Frame, who: number, fist: number): void {
  const k = DEAD.size
  const c = ROT[who % 5]!
  const to = atIn(f, [0, 0.28 * k, 0])
  tube(s, along([f.o, atIn(f, [0, 0.14 * k, 0.012]), to], (u) => lerp(0.04, 0.026, u) * k, f.x),
    { c, stuff: SKIN, segs: 10 })
  ball(s, f, [0.032 * k, 0.04 * k, 0.032 * k], hex(0xe9e2c8), cloth, 8)
  hand(s, { ...f, o: to }, 1.3 * k, 1, { fist, point: 0, spread: 0.8 },
    { c, dark: shade(c, 0.6), stuff: SKIN, cuff: false, bone: true })
}

/** Her two shoes and shins as she sees them lying down, toes up. */
export function herFeet(s: Sink, at: V3, k: number, twitch: number): void {
  for (const side of [-1, 1]) {
    const f = turned(add(at, [side * 0.15 * k, 0, 0]), Math.PI + side * 0.3,
      -Math.PI / 2 + 0.2 + twitch * (side > 0 ? 1 : 0.3), 0)
    // Toes up, laces to her face.
    stamp(s, shoePart(), f, 1.16 * k)
    const ankle = atIn(f, [0, 0.085 * k, -0.02 * k])
    tube(s, along([ankle, add(ankle, [side * 0.01, -0.02, 0.35 * k]), add(ankle, [side * 0.03, -0.09, 0.8 * k])],
      (u) => lerp(0.052, 0.085, u) * k, [1, 0, 0]), { c: STOCKING, segs: 14 })
  }
}

export { GLOVES, GLOVE, GOLD, CREAM, RED }
