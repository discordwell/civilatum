import { add, box, cross, mix3, rod, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { mouths, type Mouth } from '../../isle/mouth'
import { say } from '../../ride/moments'
import { lineOf, onLine } from '../../ride/rails'
import { clamp, wrap } from '../../ride/tuning'
import { STUFF, type Actor, type Prop, type Rail, type Site } from '../../types'
import { DECK, DOWN, F, GATE, kick, LOOP, LOT, PIPE, PIPE_HIGH, PIPE_LIP, RAMP, RIM, slide, UP } from './plan'
import { arrows, C, closeBy, fittings, lattice, patch, slab, stops, strut, way, type Stop } from './shapes'

// What stands still in the park and carries one: the rim, the deck, two slides, the ramp, the loop, the half pipe.

/** A way straight along x, whose height and slope `line` gives. */
const straight = (x0: number, x1: number, z: number, n: number, line: (x: number) => { y: number; m: number }): Stop[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const x = ((x1 - x0) * i) / n
    const { y, m } = line(x)
    const l = Math.hypot(1, m)
    return { o: [x0 + x, F + y, z], up: [-m / l, 1 / l, 0], right: [0, 0, 1] }
  })

export function deck(site: Site): void {
  const { x0, x1, z0, z1, high } = DECK
  const y = F + high
  // On top one stands on planks; below nobody gets in.
  site.draw((s) => {
    const n = 16
    for (let i = 0; i < n; i++) {
      const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n]
      slab(s, x0, x1, y - 0.3, y, a, b, i % 2 ? C.blue : C.pale)
    }
  }, { solid: true, floor: 'wood' })
  site.draw((s) => slab(s, x0 + 0.1, x1 - 0.1, F - 0.2, y - 0.3, z0 + 0.1, z1 - 0.1, C.dark), { solid: 'only', floor: 'metal' })
  site.draw((s) => {
    lattice(s, [x1, z1], [x1, DOWN.line - DOWN.half], F, y - 0.3, 1, 3)
    lattice(s, [x1, DOWN.line - DOWN.half], [x1, DOWN.loop + DOWN.half], F, y - 0.3, 8, 3)
    lattice(s, [x0, z0], [x0, z1], F, y - 0.3, 12, 3)
    lattice(s, [x0, z0], [x1, z0], F, y - 0.3, 3, 3)
    lattice(s, [x0, z1], [x1, z1], F, y - 0.3, 3, 3)
    for (let i = 1; i < 4; i++) slab(s, x0 + 0.5, x1 - 0.5, F, y - 0.4, z0 + 12 * i, z0 + 12 * i + 0.3, C.dark)
  })
  // A rail on the side where there is nothing to fall into, and at the far end.
  site.draw((s) => {
    const post = (x: number, z: number) => slab(s, x - 0.12, x + 0.12, y, y + 1.1, z - 0.12, z + 0.12, C.white)
    for (let i = 0; i <= 12; i++) post(x0 + 0.15, z0 + 0.15 + ((z1 - z0 - 0.3) * i) / 12)
    for (let i = 1; i <= 2; i++) post(x0 + ((x1 - x0) * i) / 3, z0 + 0.15)
    slab(s, x0, x0 + 0.3, y + 0.85, y + 1.12, z0, z1, C.red)
    slab(s, x0, x1, y + 0.85, y + 1.12, z0, z0 + 0.3, C.red)
  }, { solid: true, floor: 'metal' })

  const [n, long] = [20, UP.z0 - UP.z1]
  const m = high / long
  const l = Math.hypot(1, m)
  const up: Stop[] = Array.from({ length: n + 1 }, (_, i) => ({ o: [(UP.x0 + UP.x1) / 2, F + (high * i) / n, UP.z0 - (long * i) / n], up: [0, 1 / l, m / l], right: [1, 0, 0] }))
  site.draw((s) => way(s, up, { half: (UP.x1 - UP.x0) / 2, down: F - 0.2 }), { solid: true, floor: 'wood' })
  // Paint is not solid: a wheel would trip over it.
  site.draw((s) => fittings(s, up, (UP.x1 - UP.x0) / 2))
  site.draw((s) => arrows(s, up, [4, 10, 16], 1.3, 0.6))

  for (const z of [DOWN.line, DOWN.loop]) {
    // Finely cut: at a coarse kink the cheese would lose the ground.
    const st = straight(DOWN.x0, DOWN.x1, z, 40, slide)
    site.draw((s) => way(s, st, { half: DOWN.half, down: F - 0.2, step: 2 }), { solid: true, floor: 'wood' })
    site.draw((s) => fittings(s, st, DOWN.half))
    site.draw((s) => arrows(s, st, [15, 23, 31], 2, 2.2))
  }
}

/** The way up to the deck had turned its side to the lot: an apron, from the floor up onto its first eight metres. */
export function apron(site: Site): void {
  const [n, long, out] = [8, 8, 5.4], high = (z: number): number => (DECK.high * (UP.z0 - z)) / (UP.z0 - UP.z1)
  site.draw((s) => {
    const p = (i: number, u: number): V3 => { const z = UP.z0 - (long * i) / n; return [UP.x1 - 0.05 + out * u, F + 0.02 + high(z) * (1 - u), z] }
    for (let i = 0; i < n; i++) for (const [a, b] of [[0, 0.5], [0.5, 1]] as const)
      s.quad(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a), unitUp(high(UP.z0 - (long * (i + 0.5)) / n) / out), i % 2 ? C.blue : C.pale, STUFF.wood)
    s.quad(p(n, 0), p(n, 1), [p(n, 1)[0], F - 0.2, p(n, 1)[2]], [p(n, 0)[0], F - 0.2, p(n, 0)[2]], [0, 0, -1], C.deep, STUFF.wood)
  }, { solid: true, floor: 'wood' })
}
const unitUp = (m: number): V3 => { const l = Math.hypot(m, 1, 0.2); return [m / l, 1 / l, 0.2 / l] }

export function ramp(site: Site): void {
  const st = straight(RAMP.x0, RAMP.x1, RAMP.z, 16, kick)
  site.draw((s) => way(s, st, { half: RAMP.half, down: F - 0.2, lip: true }), { solid: true, floor: 'wood' })
  site.draw((s) => fittings(s, st, RAMP.half))
  site.draw((s) => arrows(s, st, [4, 8, 12], 2, 1.1))
}

// ---- the loop

/** Its line, from its way in to its way out. */
const round = ((): { points: V3[]; ups: V3[] } => {
  const n = 32
  const [points, ups]: [V3[], V3[]] = [[], []]
  const { x, z0, z1, r } = LOOP
  for (const d of [-9, -6, -3]) (points.push([x + d, F + 0.05, z0]), ups.push([0, 1, 0]))
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * Math.PI
    // It goes over to the other side mostly while it is high up.
    const u = i / n
    const over = u * u * (3 - 2 * u)
    points.push([x + Math.sin(a) * r, F + 0.05 + r * (1 - Math.cos(a)), z0 + (z1 - z0) * over])
    ups.push([-Math.sin(a), Math.cos(a), 0])
  }
  for (const d of [3, 6, 9]) (points.push([x + d, F + 0.05, z1]), ups.push([0, 1, 0]))
  return { points, ups }
})()
/** Who is fast enough is carried round. Who is not rolls up a little way and back out again. */
export const LOOPS: readonly Rail[] = [
  { id: 'flips.loop', kind: 'loop', floor: 'wood', reach: 2.4, speed: 10, push: 15, ...round },
  { id: 'flips.loop.slow', kind: 'loop', floor: 'wood', reach: 2.4, speed: 2, ...round },
]

/** Years later it takes whoever comes, from both its ends and as slowly as he likes: he rolls at eight, and nobody has ever got into it from the floor (a stranger, 2026-12-31). */
const TAKES: Rail = { id: 'flips.loop', kind: 'loop', reach: 2.8, speed: 1.5, push: 15, both: true, ...round }
const MIDDLE: V3 = [LOOP.x, F, (LOOP.z0 + LOOP.z1) / 2]
const MOUTHS: readonly Mouth[] = [
  // From the side straight at it: under its ring it takes him as well (below). The way round to one of its ends had been five seconds of driving away from it.
  { at: MIDDLE, deep: 32, least: 6 },
  { at: [LOOP.x - 9, F, LOOP.z0], yaw: 0, seen: MIDDLE, deep: 32, least: 6 },
  { at: [LOOP.x + 9, F, LOOP.z1], yaw: Math.PI, seen: MIDDLE, deep: 32, least: 6 },
]
/** Whoever steers for the middle of the ring comes in under it from the side: he is on it from there, the way round he is more or less going. */
const under: Actor<Record<string, never>> = {
  id: 'flips.loop.under', at: MIDDLE, wakes: 40,
  begin: () => ({}),
  step(_me, s) {
    const r = s.ride, [x, y, z] = r.at
    if (r.kind !== 'wheel' || s.auto || r.v < 2 || r.air > 2 || s.fall || s.held || s.rail || Math.abs(x - LOOP.x) > 3.2 || z < LOOP.z0 - 2.4 || z > LOOP.z1 + 2.4 || Math.abs(y - F) > 1) return
    if (s.moments.some((m) => m.kind === 'off' && m.what === TAKES.id && s.tick - m.tick < 90)) return
    // First he turns into its line, quickly, and then it has him.
    const to = Math.cos(r.yaw) < 0 ? Math.PI : 0, turn = wrap(to - r.yaw)
    if (Math.abs(turn) > 0.45) return void (r.yaw = wrap(r.yaw + clamp(turn * 0.3, -0.13, 0.13)))
    const line = lineOf(TAKES), back = to > 0, along = clamp(back ? line.long - 9 - (x - LOOP.x) : 9 + x - LOOP.x, 0, line.long), p = onLine(line, along).at
    s.rail = { id: TAKES.id, along, v: Math.max(r.v, 7), back, since: s.tick, off: [x - p[0], y - p[1], z - p[2]] }
    say(s, 'rail', 3, r.at, 1, TAKES.id)
  },
  draw() {},
}

/** Whoever was too slow for it rolls back out, W or no W, and looks at you. */
const tooSlow: Actor<{ back: boolean }> = {
  id: 'flips.slow', at: [LOOP.x, F, LOOP.z0], wakes: 60,
  begin: () => ({ back: false }),
  step(me, s) {
    if (s.rail?.id !== LOOPS[1].id) return void (me.back = false)
    if (s.rail.v < 0) me.back = true
    if (me.back) s.rail.v = Math.min(s.rail.v, -1.4)
  },
  draw() {},
}

export const loop = (later: boolean) => (site: Site): void => {
  if (later) {
    site.rail(TAKES)
    mouths(site, 'flips.loop.mouths', MOUTHS)
    site.actor(under)
  } else {
    for (const r of LOOPS) site.rail(r)
    site.actor(tooSlow)
  }
  const st = stops(round.points, round.ups)
  site.draw((s) => {
    way(s, st, { half: LOOP.wide / 2, thick: 0.35, under: C.dark })
    // Ribs run across its back, and two beams along it.
    for (let i = 4; i < st.length - 4; i += 2) {
      const { o, up, right } = st[i], f = { o: add(o, up, -0.44), x: right, y: up, z: cross(right, up) }
      box(s, f, [LOOP.wide / 2 - 0.1, 0.1, 0.09], i % 4 ? C.deep : C.blue, STUFF.wood)
    }
    for (const k of [-1.35, 1.35]) for (let i = 3; i < st.length - 4; i++) strut(s, add(add(st[i].o, st[i].right, k), st[i].up, -0.5), add(add(st[i + 1].o, st[i + 1].right, k), st[i + 1].up, -0.5), 0.13, C.red, STUFF.wood)
    fittings(s, st, LOOP.wide / 2)
    arrows(s, st, [2, 6, 36], 1.2, 0.9)
  })
  if (later) return legs(site)
  // Two legs hold it up from outside, clear of the way in and the way out.
  site.draw((s) => {
    for (const k of [-1, 1]) {
      const x = LOOP.x + k * (LOOP.r + 1.1)
      const z = k < 0 ? LOOP.z1 - 0.2 : LOOP.z0 + 0.2
      slab(s, x - 0.35, x + 0.35, F - 0.2, F + LOOP.r + 1.6, z - 0.35, z + 0.35, C.red)
      slab(s, x - 1, x + 1, F - 0.2, F + 0.4, z - 1, z + 1, C.dark)
      slab(s, Math.min(x, x - k * 1.6), Math.max(x, x - k * 1.6), F + LOOP.r - 0.35, F + LOOP.r + 0.35, z - 0.35, z + 0.35, C.red)
    }
  }, { solid: true, floor: 'metal' })
}

/** On the island nothing red stands beside its mouths: each leg goes up behind it, on the side where nobody comes from, and is thin when he is behind it. */
const LEG: Prop = {
  id: 'loop-leg', floor: 'metal', seen: 400,
  // Its foot is in the origin; the loop hangs from its arm, four metres and a half along x.
  draw(s) {
    const high = LOOP.r + 1.2
    slab(s, -0.9, 0.9, -0.2, 0.35, -0.9, 0.9, C.dark)
    slab(s, -0.3, 0.3, 0.3, high, -0.3, 0.3, C.red)
    slab(s, -0.3, 4.6, high - 0.55, high, -0.26, 0.26, C.red)
    strut(s, [0, high - 2.6, 0], [2.4, high - 0.4, 0], 0.17, C.red, STUFF.metal)
  },
}
function legs(site: Site): void {
  // Its back to the north for the way in, to the south-east for the way out.
  for (const [x, z, yaw] of [[LOOP.x - LOOP.r - 0.6, LOOP.z0 - 5.6, -Math.PI / 2], [LOOP.x + LOOP.r + 0.6, LOOP.z0 - 5.6, -Math.PI / 2]] as const) {
    site.put(LEG, x, z, { yaw })
    site.draw((s) => slab(s, x - 0.35, x + 0.35, F - 0.2, F + LOOP.r, z - 0.35, z + 0.35, C.red), { solid: 'only', floor: 'metal', airy: true })
  }
}

// ---- the rim

/** The edge of the floor, going round: a point, and the way out there. It begins and ends at the gate. */
export function rimLine(): { x: number; z: number; n: readonly [number, number] }[] {
  const { x, z, half: [hx, hz], round: r } = LOT
  const out: { x: number; z: number; n: readonly [number, number] }[] = []
  const put = (cx: number, cz: number, a: number) => out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, n: [Math.cos(a), Math.sin(a)] })
  const [w, e, n, s] = [x - hx + r, x + hx - r, z - hz + r, z + hz - r]
  const gate = Math.atan2(GATE.z - s, GATE.x - w)
  const gap = GATE.wide / 2 / r
  const arc = (cx: number, cz: number, from: number, to: number) => {
    const steps = Math.max(2, Math.round((to - from) / 0.13))
    for (let i = 0; i <= steps; i++) put(cx, cz, from + ((to - from) * i) / steps)
  }
  // By the west, the north, the east and the south.
  const Q = Math.PI / 2
  arc(w, s, gate + gap + GATE.more / r, 2 * Q)
  arc(w, n, 2 * Q, 3 * Q)
  arc(e, n, 3 * Q, 4 * Q)
  arc(e, s, 0, Q)
  arc(w, s, Q, gate - gap)
  // Between two corners it is cut into pieces of six metres.
  return out.flatMap((p, i) => {
    const q = out[i + 1]
    const far = q ? Math.hypot(q.x - p.x, q.z - p.z) : 0
    const parts = Math.max(1, Math.round(far / 6))
    return Array.from({ length: parts }, (_, k) => ({ ...p, x: p.x + ((q?.x ?? p.x) - p.x) * (k / parts), z: p.z + ((q?.z ?? p.z) - p.z) * (k / parts) }))
  })
}

/** Its shape: how far out and how high, and its way out there. The last piece is its lip. */
const bow = ((): { d: number; y: number; n: readonly [number, number] }[] => {
  const top = Math.acos(1 - RIM.high / RIM.r)
  return [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.92, 1].map((u) => ({ d: RIM.r * Math.sin(top * u), y: RIM.r * (1 - Math.cos(top * u)), n: [-Math.sin(top * u), Math.cos(top * u)] }))
})()

export function rim(site: Site): void {
  const line = rimLine()
  const p = (o: (typeof line)[0], d: number, y: number): V3 => [o.x + o.n[0] * d, F + y, o.z + o.n[1] * d]
  const n = (o: (typeof line)[0], [a, b]: readonly [number, number]): V3 => [o.n[0] * a, b, o.n[1] * a]
  const { d: far, y: high } = bow[bow.length - 1]
  const thick = 0.7
  site.draw((s) => {
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = [line[i], line[i + 1]]
      for (let k = 0; k < bow.length - 1; k++) {
        const [u, v] = [bow[k], bow[k + 1]]
        const tint: RGB = k === bow.length - 2 ? C.orange : i % 2 ? C.blue : C.pale
        patch(s, [p(a, u.d, u.y), p(b, u.d, u.y), p(b, v.d, v.y), p(a, v.d, v.y)],
          [n(a, u.n), n(b, u.n), n(b, v.n), n(a, v.n)], tint, STUFF.wood)
      }
      const up: V3 = [0, 1, 0]
      s.quad(p(a, far, high), p(b, far, high), p(b, far + thick, high),
        p(a, far + thick, high), up, C.orange, STUFF.wood)
      const out: V3 = [(a.n[0] + b.n[0]) / 2, 0, (a.n[1] + b.n[1]) / 2]
      s.quad(p(a, far + thick, high), p(b, far + thick, high), p(b, far + thick, -4),
        p(a, far + thick, -4), out, i % 2 ? C.deep : C.dark, STUFF.wood)
    }
    // Its two ends, beside the gate.
    for (const [o, k] of [[line[0], -1], [line[line.length - 1], 1]] as const) {
      const side: V3 = [-o.n[1] * k, 0, o.n[0] * k]
      for (let i = 0; i < bow.length - 1; i++)
        s.quad(p(o, bow[i].d, -0.1), p(o, bow[i + 1].d, -0.1), p(o, bow[i + 1].d, bow[i + 1].y),
          p(o, bow[i].d, bow[i].y), side, C.red, STUFF.wood)
      s.quad(p(o, far, -0.1), p(o, far + thick, -0.1), p(o, far + thick, high),
        p(o, far, high), side, C.red, STUFF.wood)
    }
  }, { solid: true, floor: 'wood', seen: 900 })
}

// ---- the half pipe

/** Its shape across: metres from its middle, how high, and the way out. */
const across = ((): { d: number; y: number; n: readonly [number, number] }[] => {
  const top = (PIPE.steep * Math.PI) / 180
  const side = Array.from({ length: 10 }, (_, i) => {
    const a = (top * i) / 9
    return { d: PIPE.flat + PIPE.r * Math.sin(a), y: PIPE.r * (1 - Math.cos(a)), n: [-Math.sin(a), Math.cos(a)] as const }
  })
  return [...side.map(({ d, y, n }) => ({ d: -d, y, n: [-n[0], n[1]] as const })).reverse(), ...side]
})()

export function pipe(site: Site): void {
  const { x0, x1, z } = PIPE
  const bays = 8
  const wide = PIPE_LIP + PIPE.deck
  site.draw((s) => {
    for (let b = 0; b < bays; b++) {
      const [a, e] = [x0 + ((x1 - x0) * b) / bays, x0 + ((x1 - x0) * (b + 1)) / bays]
      for (let i = 0; i < across.length - 1; i++) {
        const [u, v] = [across[i], across[i + 1]]
        const lip = i === 0 || i === across.length - 2
        const at = (x: number, q: (typeof across)[0]): V3 => [x, F + 0.03 + q.y, z + q.d]
        const n = (q: (typeof across)[0]): V3 => [0, q.n[1], q.n[0]]
        patch(s, [at(a, u), at(e, u), at(e, v), at(a, v)], [n(u), n(u), n(v), n(v)],
          lip ? C.orange : b % 2 ? C.blue : C.pale, STUFF.wood)
      }
    }
    // The deck on each side of it, and its walls.
    for (const k of [-1, 1]) {
      const [a, b] = [z + k * PIPE_LIP, z + k * wide]
      const y = F + PIPE_HIGH + 0.03
      s.quad([x0, y, a], [x1, y, a], [x1, y, b], [x0, y, b], [0, 1, 0], C.white, STUFF.wood)
      s.quad([x0, y, b], [x1, y, b], [x1, F - 0.2, b], [x0, F - 0.2, b], [0, 0, k], C.deep, STUFF.wood)
      for (const [x, out] of [[x0, -1], [x1, 1]] as const) {
        s.quad([x, F - 0.2, a], [x, F - 0.2, b], [x, y, b], [x, y, a], [out, 0, 0], C.deep, STUFF.wood)
        for (let i = 0; i < across.length - 1; i++) {
          const [u, v] = [across[i], across[i + 1]]
          if (u.d * k < 0 || v.d * k < 0) continue
          s.quad([x, F - 0.2, z + u.d], [x, F - 0.2, z + v.d], [x, F + v.y, z + v.d],
            [x, F + u.y, z + u.d], [out, 0, 0], C.deep, STUFF.wood)
        }
      }
    }
  }, { solid: true, floor: 'wood', seen: 500 })
  site.draw((s) => {
    for (const k of [-1, 1]) lattice(s, [x0, z + k * (wide + 0.12)], [x1, z + k * (wide + 0.12)], F, F + PIPE_HIGH, 12, 1)
  })
  // Steel along both lips; what wheels have left on the way from one to the other; and scrapes below the steel, where somebody nearly had it.
  closeBy(site, 'used pipe', [(x0 + x1) / 2, F + 2, z], 38, (s) => {
    for (const k of [-1, 1]) rod(s, [x0, F + PIPE_HIGH + 0.05, z + k * PIPE_LIP], [x1, F + PIPE_HIGH + 0.05, z + k * PIPE_LIP], 0.085, C.steel, STUFF.metal)
    const on = (x: number, u: number): { p: V3; n: V3 } => {
      const i = Math.min(across.length - 2, Math.floor(u)), t = u - i, [a, b] = [across[i], across[i + 1]]
      return { p: [x, F + 0.045 + a.y + (b.y - a.y) * t, z + a.d + (b.d - a.d) * t], n: [0, a.n[1], a.n[0]] }
    }
    const last = across.length - 1
    // Its sheets, two metres wide, and the screws that hold them.
    for (let x = x0 + 2; x < x1; x += 2) for (let i = 0; i < last; i++) {
      const [a, b] = [on(x, i), on(x, i + 0.999)], c = mix3(C.ink, C.blue, 0.42)
      patch(s, [[x - 0.018, a.p[1], a.p[2]], [x + 0.018, a.p[1], a.p[2]], [x + 0.018, b.p[1], b.p[2]], [x - 0.018, b.p[1], b.p[2]]], [a.n, a.n, b.n, b.n], c, STUFF.wood)
      if (i % 3 !== 1) continue
      for (const k of [-0.12, 0.12]) { const q = on(x + k, i + 0.5); patch(s, [-1, 1, 1, -1].map((u, j): V3 => [q.p[0] + u * 0.04, q.p[1] - 0.012 + (j > 1 ? 1 : -1) * 0.04 * q.n[2], q.p[2] + (j > 1 ? 1 : -1) * 0.04 * q.n[1]]) as unknown as [V3, V3, V3, V3], [q.n, q.n, q.n, q.n], C.steel, STUFF.metal) }
    }
    for (const [t, [from, to, x, drift]] of ([[1, 19, 181, 4], [18.4, 3, 189, 3], [2, 18, 196, -5], [0.6, 17, 203, 6], [18.8, 1.2, 214, -4], [3, 18.6, 219, 2.4]] as const).entries()) for (const side of [-0.13, 0.13]) for (let i = 0, n = 26; i < n; i++) {
      if ((i * 7 + t * 3) % 11 === 0) continue
      const at = (q: number) => { const u = q / n; return on(x + drift * u * u + side, Math.min(last - 0.01, from + (to - from) * u)) }
      const [a, b] = [at(i), at(i + 1)], w = 0.045 + 0.04 * Math.sin(i + t)
      patch(s, [[a.p[0] - w, a.p[1], a.p[2]], [a.p[0] + w, a.p[1], a.p[2]], [b.p[0] + w, b.p[1], b.p[2]], [b.p[0] - w, b.p[1], b.p[2]]], [a.n, a.n, b.n, b.n], mix3(C.ink, C.blue, 0.3 + 0.25 * Math.abs(i / n - 0.5)), STUFF.rubber)
    }
    for (let i = 0; i < 46; i++) {
      const top = i % 2 ? last - 0.5 - (i % 5) * 0.22 : 0.4 + (i % 7) * 0.17, x = x0 + 1 + ((i * 17.3) % (x1 - x0 - 2)), a = on(x, top), b = on(x + 0.5 + (i % 4) * 0.4, top + 0.12), h = 0.03 + (i % 3) * 0.02
      patch(s, [a.p, b.p, [b.p[0], b.p[1] + h, b.p[2]], [a.p[0], a.p[1] + h, a.p[2]]], [a.n, b.n, b.n, a.n], C.white, STUFF.wood)
    }
  })
}
