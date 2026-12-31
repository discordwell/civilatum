import { add, along, atIn, box, hex, rod, tube, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, lathe } from '../../../roll/props/kit'
import { STUFF, type Actor, type Cone, type Prop, type Site } from '../../types'
import { outAt, smooth, tea } from './shape'

// The mountain has one way up, and one sees it from the road: two desk lamps shine on it, day and night. The other one leads along the foot of the keyboard to somebody's tea: tea lights stand beside it, and
// where there is no way up lies what lies before every keyboard, something long and soft to rest one's wrists on. It is higher than he jumps and without a corner: he rolls along it and is on the way.
// Before, bricks lay there, and one stood in the dark behind them and jumped at the keys (a stranger, fifteen seconds and seven jumps, 2026-12-31).

// ---- the lamps

/** Where each stands, which way it bends over, and what it shines on: how far before it and how wide. */
const LAMPS = [{ x: 26, z: 99.4, to: [14, 95], r: 6.4 }, { x: 42.4, z: 84.6, to: [31, 78.6], r: 5.4 }] as const
const HIGH = 11, WARM: RGB = [6.5, 4.4, 1.9]
const enamel = hex(0x2f9e8f), steel = hex(0xb9bcc6), BULB: RGB = [1.9, 1.5, 0.85]
/** Its knee, and its head, `far` metres before its foot. */
const arms = (far: number): { knee: V3; neck: V3 } => ({ knee: [-2.6, HIGH * 0.5, 0], neck: [far * 0.72, HIGH, 0] })
function lampOf(far: number): Prop {
  const { knee, neck } = arms(far)
  const foot = (s: Sink): void => lathe(s, turned([0, 0, 0], 0), [[0, 2.3], [0.42, 2.3], [0.6, 2.1], [0.66, 0.4]], enamel, 26, STUFF.gloss, 'top')
  const lower = (s: Sink): void => { for (const k of [-0.32, 0.32]) rod(s, [0, 0.5, k], [knee[0], knee[1], k], 0.17, steel, STUFF.metal, 8) }
  return {
    id: `heap.lamp.${far.toFixed(1)}`, floor: 'metal', seen: 900, plain: 60,
    solid(s) { foot(s); lower(s) },
    draw(s) {
      foot(s)
      lower(s)
      for (const k of [-0.32, 0.32]) rod(s, [knee[0], knee[1], k], [neck[0], neck[1], k], 0.17, steel, STUFF.metal, 8)
      for (const p of [knee, neck]) rod(s, [p[0], p[1], -0.56], [p[0], p[1], 0.56], 0.42, enamel, STUFF.gloss, 12)
      // Its springs.
      for (const [a, b] of [[[0, 0.9, 0], [knee[0] * 0.8 + 0.5, knee[1] * 0.8, 0]], [knee, [knee[0] + (neck[0] - knee[0]) * 0.4, knee[1] + (neck[1] - knee[1]) * 0.4 - 0.4, 0]]] as const) rod(s, a as V3, b as V3, 0.09, steel, STUFF.metal, 5)
      // Its head hangs down over the road, and is white inside.
      lathe(s, at({ o: neck, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0.8, -0.1, 0]), [[1.3, 0.6], [0.5, 0.8], [-0.3, 1.35], [-1.75, 2.75], [-1.87, 2.75, BULB, STUFF.glow], [-1.65, 2.55, BULB, STUFF.glow], [-0.3, 1.15, BULB, STUFF.glow], [0.1, 0.15, BULB, STUFF.glow]], enamel, 26, STUFF.gloss, 'top')
    },
  }
}

// ---- the way to the tea

/** Its middle, over the land. */
const line = (site: Site): V3[] => smooth(tea.points.map((p): V3 => { const [x, z] = [p[0], p.at(-1)!]; return [x, site.land(x, z), z] }), 1).map(([x, , z]): V3 => [x, site.land(x, z), z])
/** Beside it, `side` metres from its middle, to the right of whoever goes to the tea: that is away from the mountain. */
function beside(points: readonly V3[], i: number, side: number): V3 {
  const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, [x, y, z] = points[i]!
  return [x - ((b[2] - a[2]) / l) * side, y, z + ((b[0] - a[0]) / l) * side]
}
/** Between it and the mountain, in metres along the way: from there to there. It is so far from the middle, so high over the way and so thick. */
const REST = { from: 5, to: 33, aside: -4.25, high: 1.35, up: 2.05, deep: 1.45 }
/** So near to it he leans on it, in metres; so far round it still turns him, and so fast, in radians and radians a tick. */
const LEANS = 1.9, TURNS = { most: 2.2, fast: 0.04 } as const
const GEL: RGB = hex(0xa9d8c6)
const CUP: RGB = hex(0xc9cbd3), WAX: RGB = hex(0xfff4de), WICK: RGB = hex(0x2a211e)
/** The tea lights: metres along the way from one to the next, and beside its middle. One is the size of a real one: he is eight centimetres high. */
const EACH = 3.1, ASIDE = 2.75, CUPS = { r: 0.42, high: 0.36 }
const light: Prop = {
  id: 'heap.tealight', floor: 'metal', seen: 300, plain: 24,
  draw: (s) => {
    lathe(s, turned([0, 0, 0], 0), [[0, CUPS.r * 0.93], [CUPS.high, CUPS.r], [CUPS.high + 0.03, CUPS.r + 0.03], [CUPS.high + 0.03, CUPS.r - 0.03, WAX, STUFF.matt], [CUPS.high - 0.08, CUPS.r - 0.05, WAX, STUFF.matt]], CUP, 18, STUFF.metal, 'top')
    rod(s, [0, CUPS.high - 0.08, 0], [0.02, CUPS.high + 0.09, 0], 0.025, WICK, 0, 5)
  },
}
/** Sugar, from there on up to the folder, along the outside: with W alone he had rolled off it five metres before the tea. */
const SUGAR = { from: 25, to: 47, aside: 2.75, half: 0.3 }, WHITE: RGB = hex(0xf4efe6)
/** A flame: a drop, white inside. */
function flame(s: Sink, f: Frame, k: number): void {
  lathe(s, f, [[0, 0.02], [0.08 * k, 0.085], [0.2 * k, 0.07], [0.42 * k, 0]], [3.4, 1.5, 0.35], 8, STUFF.glow, 'none')
  lathe(s, f, [[0.02, 0.015], [0.09 * k, 0.045], [0.22 * k, 0]], [4, 3.4, 2], 6, STUFF.glow, 'none')
}

/** Does something large lie between the road round the mountain and the way to the tea, or on where one leans? It would hide the way, and take the light from it. Not farther up than there: beside it stands the
 * carton he falls through in the film (film/reels/cardboard.ts). */
const UP_THERE = -42
export function clearOfTea(x: number, z: number): boolean {
  let [least, near] = [Infinity, tea.points[0]!]
  for (let i = 0; i + 1 < tea.points.length; i++) for (let k = 0; k < 6; k++) {
    const [p, q] = [tea.points[i]!, tea.points[i + 1]!], u = k / 6, a = [p[0] + (q[0] - p[0]) * u, p.at(-1)! + (q.at(-1)! - p.at(-1)!) * u] as const, d = Math.hypot(a[0] - x, a[1] - z)
    if (d < least) [least, near] = [d, [a[0], a[1]]]
  }
  return near[0]! > UP_THERE || least > (outAt(x, z) > outAt(near[0], near[1]!) ? 13 : 7.6)
}

export function foot(site: Site): void {
  const cones: Cone[] = LAMPS.map(({ x, z, to, r }) => {
    const far = Math.hypot(to[0] - x, to[1] - z), f = site.put(lampOf(far), x, z, { yaw: Math.atan2(z - to[1], to[0] - x), y: -0.1 }), { neck } = arms(far), head = atIn(f, [neck[0] + 0.8, neck[1] - 1.5, 0]), y = site.land(head[0], head[2])
    return { at: [head[0], y, head[2]], r, high: head[1] - y, hue: WARM, air: 0.6 }
  })
  const points = line(site), long = points.length - 1, cups: V3[] = []
  for (let d = 2; d < SUGAR.from - 1; d += EACH) { const [x, , z] = beside(points, Math.round(d), ASIDE); cups.push([x, site.land(x, z) - 0.02, z]) }
  for (const [x, y, z] of cups) site.put(light, x, z, { y, abs: true })
  // It bends with the way, is as soft at its ends as in its middle, and one sees the seam.
  const mids = Array.from({ length: REST.to - REST.from + 1 }, (_, i) => add(beside(points, Math.min(long, REST.from + i), REST.aside), [0, 1, 0], REST.high - 0.35)), ends = (u: number): number => Math.sqrt(Math.max(0.02, 1 - Math.max(0, Math.abs(u * 2 - 1) - 0.9) ** 2 * 100))
  const pad = (s: Sink, segs: number): void => tube(s, along(mids, (u) => REST.deep * ends(u), [0, 0, 1], REST.up / REST.deep), { c: GEL, segs, stuff: STUFF.cloth })
  site.draw((s) => pad(s, 18), { seen: 420 })
  site.draw((s) => pad(s, 10), { solid: 'only', floor: 'rubber' })
  const lumps: Frame[] = []
  for (let d = SUGAR.from; d < Math.min(SUGAR.to, long); d += SUGAR.half * 2.16) {
    const i = Math.floor(d), [a, b] = [beside(points, i, SUGAR.aside), beside(points, Math.min(long, i + 1), SUGAR.aside)], u = d - i, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, n = lumps.length
    lumps.push(turned([x, Math.max(site.land(x, z), points[i]![1] - 0.1) + SUGAR.half * 0.9, z], Math.atan2(a[2] - b[2], b[0] - a[0]) + 0.16 * Math.sin(n * 5.1), 0, 0.05 * Math.sin(n * 3.3)))
  }
  site.draw((s) => lumps.forEach((f, i) => { block(s, f, [SUGAR.half, SUGAR.half, SUGAR.half], WHITE, 0.05); if (i % 4 === 1) block(s, { ...f, o: atIn(f, [0.2, SUGAR.half * 1.95, 0.03]) }, [SUGAR.half * 0.96, SUGAR.half * 0.96, SUGAR.half * 0.96], WHITE, 0.05) }), { seen: 200 })
  // One wall for whoever rolls along it.
  site.draw((s) => lumps.forEach((f) => box(s, { ...f, o: add(f.o, [0, 1, 0], 0.1) }, [SUGAR.half * 1.25, SUGAR.half * 1.3, SUGAR.half], WHITE)), { solid: 'only', floor: 'stone' })
  const actor: Actor<0> = {
    id: 'heap.foot', at: [0, 8, 88], wakes: 200, seen: 240, begin: () => 0,
    // Whoever leans on it with nothing but W is turned the way up, and not back down: who had jumped onto the way from below was thrown off it again.
    step(_me, s) {
      const r = s.ride
      if (r.kind !== 'wheel' || s.fall || s.held || s.auto || s.input.drive <= 0 || Math.abs(s.input.lean) > 0.3) return
      let [near, best] = [REST.deep + LEANS, -1]
      mids.forEach((p, i) => { const d = Math.hypot(p[0] - r.at[0], p[2] - r.at[2]); if (d < near && Math.abs(p[1] - r.at[1]) < 4) [near, best] = [d, i] })
      if (best < 0) return
      const a = mids[Math.max(0, best - 1)]!, b = mids[Math.min(mids.length - 1, best + 2)]!, by = Math.atan2(a[2] - b[2], b[0] - a[0]) - r.yaw, off = Math.atan2(Math.sin(by), Math.cos(by))
      if (Math.abs(off) < TURNS.most) r.yaw += Math.max(-TURNS.fast, Math.min(TURNS.fast, off * 0.14))
    },
    lights: () => cones,
    draw(_me, sink, s, { at: eye }) {
      for (const [i, c] of cups.entries()) {
        if (Math.hypot(c[0] - eye[0], c[2] - eye[2]) > 120) continue
        const t = s.tick / 60 + i * 1.7, k = 1.7 + 0.2 * Math.sin(t * 7.3) + 0.1 * Math.sin(t * 12.9), sway = 0.1 * Math.sin(t * 2.3 + i)
        flame(sink, turned([c[0], c[1] + CUPS.high + 0.04, c[2]], i, sway, 0.08 * Math.sin(t * 3.1)), k)
      }
    },
  }
  site.actor(actor)
}
