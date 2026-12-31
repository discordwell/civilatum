import { add, along, atIn, hex, mix3, mul, stamp, tube, turned, unit, WORLD, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, Distant, partOf, puff } from '../../../roll/props/kit'
import { tyre } from '../../../roll/props/road'
import { seagull } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { sized } from '../../cast/paint'
import { beats, quiet, which, type Beat } from '../../isle/beat'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Prop, type Site } from '../../types'

// The tree one remembers, on the hill by the bell: a bonsai off somebody's desk, in its pot, and as tall as all the others. One of its branches is still wired. A kite has caught in it, and somebody has
// hung a tyre on it. In that sits a gull, and waits for somebody to push it.

export const BONSAI = { x: 92, z: 132.5, yaw: 0.35 } as const
const GLAZE = hex(0x1f7f8e), RIM = hex(0x59b7ba), EARTH = hex(0x5b4030), MOSS = hex(0x86ad3c), BARK = hex(0x8a5a3c), DARK = hex(0x5d3b2c), COPPER = hex(0xd9824a), NEEDLE = hex(0x2f8a55), TIP = hex(0x7cc05a), DEEP = hex(0x14523f)
const { gloss, dirt, leaves, cloth, metal, rubber, matt } = STUFF

/** The trunk in its bows, and the branches: each goes from a point of it out to a pillow of leaves. */
const TRUNK: readonly V3[] = [[-0.9, 1.4, 0], [-0.55, 2.5, 0.1], [0.75, 3.9, 0.2], [1.15, 5.1, 0], [0.3, 6.5, -0.2], [-0.55, 7.7, 0], [-0.35, 8.8, 0.1]]
interface Bough { from: V3; to: V3; pad: V3; wide: V3 }
const BOUGHS: readonly Bough[] = [
  { from: [0.9, 4.2, 0.2], to: [4.4, 4.6, 0.9], pad: [5.2, 5.1, 1], wide: [2.5, 0.95, 2] },
  { from: [0.95, 5.3, 0], to: [-2.6, 5.6, -0.7], pad: [-3.7, 6.2, -0.8], wide: [2.4, 0.95, 1.9] },
  { from: [0.2, 6.6, -0.2], to: [2.6, 7.4, 0.4], pad: [3, 7.9, 0.3], wide: [1.9, 0.85, 1.6] },
  { from: [0.7, 4, 0.2], to: [0.7, 5, -2.6], pad: [0.8, 5.5, -3], wide: [1.7, 0.75, 1.5] },
  { from: [-0.4, 8.6, 0.1], to: [-0.4, 9, 0.1], pad: [-0.5, 9.5, 0.1], wide: [2.3, 1.15, 1.9] },
]
/** Ticks after the push at which the gull lets go, the first and the second time, and ticks it flies; and how high it is when it sticks in the grass. */
const LETS = [9, 14], FLIES = 40, STUCK = 0.62
/** The way the tyre swings, against the pot. */
const TURNED = 0.9
/** Where the kite hangs, and where the tyre is tied on. */
const CAUGHT: V3 = [1.7, 11.2, 0.9], TIED: V3 = [5, 4.6, 1.1]

/** A pillow of needles: dark below, light where the sun comes on it. */
function pillow(s: Sink, { pad, wide }: Bough, n: number): void {
  const lump = (o: V3, r: V3, light: number): void => {
    const from = s.n
    puff(s, turned(o, 0), r, NEEDLE, n, leaves)
    for (let i = from; i < s.n; i += 10) {
      const u = Math.min(1, Math.max(0, ((s.data[i + 1]! - pad[1]) / wide[1] + 0.8) / 1.7 + light)), c: RGB = mix3(DEEP, u > 0.5 ? mix3(NEEDLE, TIP, (u - 0.5) * 2) : NEEDLE, Math.min(1, u * 2))
      s.data[i + 6] = c[0]; s.data[i + 7] = c[1]; s.data[i + 8] = c[2]
    }
  }
  lump(pad, wide, 0)
  lump(add(pad, [wide[0] * 0.46, 0.35 * wide[1], wide[2] * 0.3]), mul(wide, 0.56), 0.08)
  lump(add(pad, [-wide[0] * 0.5, 0.25 * wide[1], -wide[2] * 0.26]), mul(wide, 0.6), 0.04)
}
/** The pot: a box with round corners, `r` wide at its rim. */
function pot(s: Sink, n: number): void {
  const row = (y: number, k: number, c?: RGB) => ({ o: [0, y, 0] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 3.6 * k, rz: 2.5 * k, ...(c && { c }) })
  tube(s, [row(0.32, 0.8), row(1.25, 0.97, RIM), row(1.26, 1.06), row(1.62, 1.06), row(1.64, 0.96, GLAZE), row(1.4, 0.94)], { c: GLAZE, segs: n, square: 4, stuff: gloss, caps: false })
  tube(s, [row(1.44, 0.95), row(1.62, 0.6, MOSS), row(1.75, 0.12)], { c: EARTH, segs: n, square: 4, stuff: dirt })
  for (const x of [-1, 1]) for (const z of [-1, 1]) puff(s, turned([x * 2.2, 0.2, z * 1.4], 0), [0.6, 0.42, 0.45], GLAZE, 8, gloss)
}
const tree = (s: Sink): void => {
  const fine = !(s instanceof Distant), n = fine ? 10 : 6
  pot(s, fine ? 24 : 10)
  tube(s, along(TRUNK, (u) => 0.92 * (1 - u) ** 0.8 + 0.16, [1, 0, 0]), { c: BARK, segs: n, stuff: matt })
  if (fine) for (const [a, x, z] of [[0.4, 0.9, 0.7], [2.2, -1.9, 0.9], [3.9, -1.7, -0.9], [5.3, 0.3, -1]] as const)
    tube(s, along([[-0.8, 2.1, 0], [x * 0.6 - 0.4, 1.72, z * 0.6], [x, 1.55, z]], (u) => 0.36 - 0.26 * u, [Math.cos(a), 0, 0.3]), { c: DARK, segs: 6, caps: false, stuff: matt })
  for (const b of BOUGHS) {
    const mid = add(mix3(b.from, b.to, 0.5), [0, 0.35, 0])
    tube(s, along([b.from, mid, b.to, b.pad], (u) => 0.32 - 0.2 * u, [0, 1, 0]), { c: BARK, segs: fine ? 6 : 4, caps: false, stuff: matt })
    pillow(s, b, fine ? 11 : 7)
  }
  if (!fine) return
  // The wire that is to teach the lowest branch.
  const { from, to } = BOUGHS[0]!, way = unit(add(to, from, -1)), side = unit([way[2], 0, -way[0]]), up: V3 = [0, 1, 0]
  tube(s, along(Array.from({ length: 41 }, (_, i): V3 => {
    const u = i / 40, a = u * 36, r = 0.36 - 0.12 * u, o = add(mix3(from, to, u), [0, 0.7 * u * (1 - u) * 2, 0])
    return add(add(o, up, Math.cos(a) * r), side, Math.sin(a) * r)
  }), () => 0.045, up), { c: COPPER, segs: 4, caps: false, stuff: metal })
}
const prop: Prop = {
  // Not "tree": where one of those has its crown the eye makes way (ride/crowns.ts), and this one's would begin in its pot.
  id: 'ring.bonsai', plain: 42, seen: 420, floor: 'wood', draw: tree, far: tree,
  solid(s) {
    const row = (y: number, k: number) => ({ o: [0, y, 0] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 3.7 * k, rz: 2.6 * k })
    tube(s, [row(0, 1), row(1.62, 1)], { c: GLAZE, segs: 10, square: 4 })
    tube(s, along(TRUNK.slice(0, 4), () => 0.7), { c: BARK, segs: 6 })
  },
}

const RED = hex(0xef4335), GOLD = hex(0xffc62e), SAIL = [RED, GOLD, hex(0x2f7fd6), hex(0xfff3dc)] as const
/** `out`: the gull is on its way out of the tyre, or sits in the grass and wants more: since when, from where, to where, which way it looks, and whether it came down on its `head`. */
interface Swings { swing: number; fast: number; beat?: Beat; out?: { tick: number; from: V3; to: V3; yaw: number; head?: boolean } | null }
export function bonsai(site: Site): void {
  const { x, z, yaw } = BONSAI
  const y = Math.min(...[[-3, -2], [3, -2], [3, 2], [-3, 2]].map(([a, b]) => site.land(x + a!, z + b!))) - 0.05
  site.put(prop, x, z, { yaw, y, abs: true })
  const f = turned([x, y, z], yaw)
  const hanging = (swing: number) => turned(atIn(f, TIED), yaw + TURNED, 0, swing)
  // Lying flat it is a ring round its own axis: turned up, it hangs.
  const ring = partOf((s) => tyre(s, { o: [0, -3.1, 0.28], x: WORLD.x, y: [0, 0, -1], z: WORLD.y }))
  const me: Actor<Swings> = {
    id: 'ring.swing', at: [x, y + 4, z], wakes: 90, seen: 130, sudden: true,
    begin: () => ({ swing: 0.12, fast: 0 }),
    step(m, s, w) {
      // Whoever comes by closely makes it swing; and it never quite stands still. The first time the gull lets go too soon. The second time he has pushed too hard: over the top it goes, and the gull comes down again without it, on its head.
      const p = atIn(f, [TIED[0], 1.4, TIED[2]]), r = s.ride, near = Math.hypot(r.at[0] - p[0], r.at[2] - p[2])
      const beat = (m.beat ??= quiet()), t = s.tick - beat.tick
      if (near < 2.3 && Math.abs(r.at[1] - p[1]) < 2.5 && Math.abs(r.v) > 2 && t > 260) {
        beats(beat, s)
        const over = which(beat, 2) === 1
        // The way he goes, so that it stays beside him for as long as it can.
        m.fast = (Math.cos(r.yaw - yaw - TURNED) < 0 ? -1 : 1) * (over ? 11.6 : 2.7)
        say(s, 'whee', 3, p, 1)
        say(s, over ? 'springs' : 'creak', 2, p, 0.8)
      }
      if (t === LETS[which(beat, 2)]) {
        const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], ahead = 5.5 + Math.abs(r.v) * (FLIES / 60), gx = r.at[0] + c * ahead - n * 2.4, gz = r.at[2] + n * ahead + c * 2.4, from = atIn(hanging(m.swing), [0, -3.6, 0])
        m.out = { tick: s.tick, from, to: [gx, w.solid.under(gx, r.at[1] + 4, gz)?.y ?? site.land(gx, gz), gz], yaw: r.yaw + 2.4, head: which(beat, 2) === 1 }
      }
      if (m.out && s.tick === m.out.tick + FLIES) say(s, 'plonk', 2, m.out.to, 0.7), say(s, 'gull', 2, m.out.to, 1)
      if (m.out && s.tick - m.out.tick > 300 && Math.hypot(r.at[0] - m.out.to[0], r.at[2] - m.out.to[2]) > 45) m.out = null
      m.fast += (-m.swing * 3.6 - m.fast * (Math.abs(m.swing) > 1.4 ? 0.5 : 0.16) + Math.sin(s.tick / 47) * 0.12) / 60
      m.swing += m.fast / 60
    },
    draw(m, sink) {
      const hangs = hanging(m.swing)
      tube(sink, along([atIn(f, add(TIED, [0, 0.2, 0])), atIn(hangs, [0, -2.35, 0])], () => 0.05), { c: hex(0xe8d3a4), segs: 5, caps: false, stuff: cloth })
      stamp(sink, ring, hangs)
    },
  }
  site.actor(me)
  // Each by itself: together with a kite so high up the tyre is as large as a house, and those stay even when they come back through the eye (draw/way.ts).
  const by = { wakes: 90, seen: 130, sudden: true, begin: () => 0, step() {} }
  site.actor<number>({ ...by, id: 'ring.kite', at: [x, y + 11, z], draw(_me, sink, s) { kite(sink, atIn(f, CAUGHT), s.tick / 60) } })
  site.actor<number>({
    ...by, id: 'ring.gull', at: [x, y + 2, z],
    draw(_me, sink, s) {
      const m = s.cast[me.id] as Swings | undefined
      if (!m) return
      const live = lives(s, m, 5)
      if (m.out) {
        const { tick, from, to, yaw: looks, head } = m.out, u = Math.min(1, (s.tick - tick) / FLIES), after = s.tick - tick - FLIES
        const flies: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + 4 * (head ? 0.6 : 2.6) * u * (1 - u), from[2] + (to[2] - from[2]) * u]
        // Up to its neck in the grass, and it rows with its wings and does not get out.
        if (head) return void seagull(sink, sized(turned(add(flies, [0, STUCK * u, 0]), looks + (1 - u) * 5, u < 1 ? 0 : 0.16 * Math.sin(after * 0.35) * Math.exp(-after / 90), u * 10.996), 1.3), { flap: u < 1 ? 1 : after < 14 ? 0 : 0.5 + 0.5 * Math.sin(after * 0.5), live })
        // Head over heels, and there it sits, hops and holds its wings up: once more.
        const hop = after > 16 ? Math.abs(Math.sin((after - 16) * 0.16)) : 0
        return void seagull(sink, sized(turned(add(flies, [0, 0.35 * hop, 0]), looks + (1 - u) * 5, 0, u < 1 ? u * 6.283 : 0), 1.1), { flap: u < 1 ? 0.7 + 0.3 * Math.sin(s.tick * 1.3) : 0.25 + 0.6 * hop, live, steal: after > 16 ? 0.4 * hop : 0 })
      }
      // It sits in the hole and looks at whoever comes.
      const t = m.beat ? s.tick - m.beat.tick : 1e6, up = Math.min(1, Math.abs(m.fast) / 2.2) * Math.min(1, t / 4)
      seagull(sink, sized(at(hanging(m.swing), [0, -3.66, 0], Math.PI / 2 + (Math.abs(m.swing) > 1.4 ? 0 : 0.2 * Math.sin(s.tick / 60))), 0.8), { flap: t < 260 ? 0.25 + 0.75 * up : 0, live })
    },
  })
}
/** Four fields of cloth on a cross of straws, and a tail that has not given up. */
function kite(s: Sink, o: V3, t: number): void {
  const f = turned(o, 0.9 + 0.05 * Math.sin(t * 2.1), -0.35, 0.45 + 0.04 * Math.sin(t * 2.9)), p = (u: number, v: number, w = 0): V3 => atIn(f, [w * 1.5, v * 1.5, u * 1.5])
  const [top, low, left, right, mid] = [p(0, 1.5), p(0, -2.3), p(-1.3, 0.3), p(1.3, 0.3), p(0, 0.25, 0.16 + 0.05 * Math.sin(t * 5))]
  s.room(12)
  for (const [i, [a, b]] of ([[top, right], [right, low], [low, left], [left, top]] as const).entries()) for (const q of [mid, a, b]) s.corner(q[0], q[1], q[2], f.x[0], f.x[1], f.x[2], SAIL[i]!, cloth)
  for (const [a, b] of [[top, low], [left, right]] as const) tube(s, along([a, add(mid, f.x, -0.05), b], () => 0.045, f.x), { c: hex(0xf6ead0), segs: 4, caps: false, stuff: rubber })
  const tail = Array.from({ length: 9 }, (_, i): V3 => { const u = i / 8; return add(low, [0.8 * u * 3.4 + 0.25 * Math.sin(t * 5 - i) * u, -u * 1.5 + 0.35 * Math.sin(t * 4.2 - i * 0.9) * u, 0.6 * u * 3.4 + 0.5 * Math.sin(t * 4.7 - i * 1.1) * u]) })
  tube(s, along(tail, () => 0.035, [0, 1, 0]), { c: hex(0xf6ead0), segs: 4, caps: false, stuff: cloth })
  for (let i = 2; i < 9; i += 2) for (const k of [-1, 1]) { const q = tail[i]!, c = SAIL[(i / 2) % 3]!; s.room(3); for (const v of [q, add(q, [0.1 * k, 0.32, 0.34 * k]), add(q, [0.1 * k, -0.24, 0.4 * k])]) s.corner(v[0], v[1], v[2], 0.6, 0.5, 0.6, c, cloth) }
}
