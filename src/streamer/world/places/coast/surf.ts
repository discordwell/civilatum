import { hex, type Sink } from '../../../deadwatch/ending/mesh'
import { hills } from '../../land/noise'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Site } from '../../types'
import { DOCK, shoreZ } from './plan'

// One wave every eight seconds. It runs nine metres up the sand, stops, thinks about it, and runs back; and whoever rolls there
// is shoved inland first and pulled out after.

export const WAVE = { every: 8, up: 2, back: 2.4, far: 8.6 } as const
const [FROM, TO, STEP] = [-60, 98, 2]

/** How far up the sand it stands at this x, in metres from the shoreline; below 0 there is none. It comes a little later in the east. */
export function runs(t: number, x: number): number {
  const u = (((t - (x - FROM) * 0.006) % WAVE.every) + WAVE.every) % WAVE.every
  const far = WAVE.far * (0.86 + 0.14 * Math.sin(x * 0.09 + Math.floor((t - (x - FROM) * 0.006) / WAVE.every) * 1.7))
  if (u < WAVE.up) return far * (1 - (1 - u / WAVE.up) ** 2)
  if (u < WAVE.up + WAVE.back) return far * (1 - ((u - WAVE.up) / WAVE.back) ** 1.7)
  return -1
}
/** Up or back: what it does to whoever is in it, in metres a second inland. */
const pushes = (t: number, x: number): number => {
  const u = (((t - (x - FROM) * 0.006) % WAVE.every) + WAVE.every) % WAVE.every
  return u < WAVE.up ? 1.6 * (1 - 0.6 * (u / WAVE.up)) : u < WAVE.up + WAVE.back ? -1.2 : 0
}

/** The one that is three metres high, and then two that are not. */
const large = (me: { tick: number; big: number }): number => {
  const t = (me.tick - me.big) / 60
  return t > 24 || t < 0 ? 1 : 1 + 1.35 * Math.exp(-t / 9)
}

const FILM = hex(0x8fe6dd), DEEP = hex(0x5fd3cf), FOAM = hex(0xffffff)

interface Surf { tick: number; near: boolean; /** When the large one came: something fell into the sea. */ big: number }
export function surf(site: Site): Actor<Surf> {
  // The sand under it, once: for every column a few heights from the water inland.
  const columns = Array.from({ length: Math.round((TO - FROM) / STEP) + 1 }, (_, i) => {
    const x = FROM + i * STEP, z = shoreZ(x)
    return { x, z, y: Array.from({ length: 29 }, (_, k) => Math.max(0, site.land(x, z - 1.5 + k * 0.8))) }
  })
  const high = (c: (typeof columns)[number], d: number): number => {
    const f = Math.max(0, Math.min(27.999, (d + 1.5) / 0.8)), k = Math.floor(f)
    return c.y[k]! + (c.y[k + 1]! - c.y[k]!) * (f - k)
  }
  return {
    id: 'coast.surf', at: [18, 0, -266], wakes: 130, seen: 210,
    begin: () => ({ tick: 0, near: false, big: -9999 }),
    step(me, s) {
      me.tick = s.tick
      if (s.moments.some((m) => m.tick === s.tick && m.kind === 'flop')) me.big = s.tick
      const t = s.tick / 60
      const r = s.ride
      const [x, y, z] = r.at
      if (s.tick % (WAVE.every * 60) === Math.round(((((x - FROM) * 0.006) % 8) + 8) % 8 * 60)) say(s, 'wave', 1, [x, 0, shoreZ(x)], 1, 'in')
      if (s.tick % (WAVE.every * 60) === Math.round(((((x - FROM) * 0.006 + WAVE.up) % 8) + 8) % 8 * 60)) say(s, 'wave', 1, [x, 0, shoreZ(x)], 1, 'out')
      if (x < FROM || x > TO || s.fall || s.rail || s.held || r.air) return
      // Under the platform it runs out to both sides: whoever pushed against the rock there was shot up against the planks, again and again.
      if (z < DOCK.deck && z > DOCK.end - 1.5 && y < 1 && Math.abs(x - DOCK.x) < DOCK.wide + 1.2) r.at = [x + (Math.sign(x - DOCK.x || 1) * 2.2) / 60, y, z]
      const up = z - shoreZ(x), far = runs(t, x) * large(me)
      me.near = up > -2 && up < far && y < 1.2
      if (!me.near) return
      const v = pushes(t, x) * large(me)
      r.at = [x, y, z + v / 60]
      // It leans away from what shoves it.
      if (r.kind === 'wheel') {
        r.leanV += v * Math.cos(r.yaw) * 0.55 / 60
        r.v *= 1 - 0.12 / 60
      }
    },
    draw(me, sink: Sink) {
      const t = me.tick / 60
      let last: { c: (typeof columns)[number]; r: number } | null = null
      for (const c of columns) {
        const r = runs(t, c.x) * large(me)
        const wander = r + hills(c.x / 5, t * 0.4, 51) * 0.7
        const now = { c, r: wander }
        if (last && (last.r > 0.2 || now.r > 0.2) && r > -0.5) strip(sink, last, now, t)
        last = r > -0.5 ? now : null
      }
    },
  }
  function strip(s: Sink, a: { c: (typeof columns)[number]; r: number }, b: { c: (typeof columns)[number]; r: number }, t: number): void {
    const line = (p: typeof a, d: number, lift: number): [number, number, number] => [p.c.x, high(p.c, d) + lift, p.c.z + d]
    const wide = 0.42 + 0.14 * Math.sin(a.c.x * 0.9 + t)
    // The sand is as good as flat, but for where the sea has washed it out, under the pier: there the film goes down into it.
    const parts = Math.abs(a.c.x - DOCK.x) < 10 ? 5 : 1
    const band = (d0: (p: typeof a) => number, d1: (p: typeof a) => number, lift: number, c: typeof FILM): void => {
      const at = (p: typeof a, k: number): [number, number, number] => line(p, d0(p) + ((d1(p) - d0(p)) * k) / parts, lift)
      for (let k = 0; k < parts; k++) s.quad(at(a, k + 1), at(b, k + 1), at(b, k), at(a, k), [0, 1, 0], c, c === FOAM ? STUFF.matt : STUFF.water)
    }
    band(() => -1.4, (p) => p.r * 0.45, 0.05, DEEP)
    band((p) => p.r * 0.45, (p) => p.r, 0.05, FILM)
    band((p) => p.r - wide, (p) => p.r, 0.07, FOAM)
    // A second line, thinner, where it stood a moment ago.
    if (Math.sin(a.c.x * 0.35 + Math.floor(t / 8)) > -0.2) band((p) => p.r * 0.62 - 0.12, (p) => p.r * 0.62 + 0.1, 0.07, FOAM)
  }
}
