import { hex, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { hash, hills } from '../../land/noise'
import { block, puff, white } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type Site, type State } from '../../types'
import type { Bird } from './flock'

// Three clouds one can roll on, and between them puffs that throw him up. On the last one stands the switch for the sun.

const WHITE = hex(0xffffff), SHADE = hex(0xd6e6fb), LOW = hex(0xb9d2f2)
interface Cloud { x: number; y: number; z: number; rx: number; rz: number; seed: number }
export const CLOUDS: readonly Cloud[] = [
  { x: 104, y: 60, z: -232, rx: 13, rz: 9, seed: 1 },
  { x: 70, y: 68, z: -258, rx: 8, rz: 7, seed: 2 },
  { x: 34, y: 78, z: -286, rx: 11, rz: 9, seed: 3 },
]
/** The puffs from one to the next, each a little higher than the last. */
const PUFFS: readonly V3[] = [[92.5, 62.4, -241], [87, 64.6, -245.5], [80.5, 66.6, -250.5], [59, 71, -265.5], [52, 73.6, -271], [45.5, 76.2, -276.5]]
const PUFF = 2.6

/** The top of a cloud over its own middle. */
const top = (c: Cloud, u: number, v: number): number => {
  const d = Math.hypot(u, v)
  return hills((u * c.rx) / 4.2, (v * c.rz) / 4.2, 60 + c.seed) * 0.42 + 0.3 - Math.max(0, d - 0.72) ** 2 * 16
}
function cloud(s: Sink, c: Cloud, draw: boolean): void {
  const rings = 6, segs = 22
  const p = (r: number, k: number): V3 => {
    const a = (k / segs) * Math.PI * 2, d = r / rings
    const [u, v] = [Math.cos(a) * d, Math.sin(a) * d]
    return [c.x + u * c.rx, c.y + top(c, u, v), c.z + v * c.rz]
  }
  for (let r = 0; r < rings; r++) for (let k = 0; k < segs; k++) {
    const [a, b, d, e] = [p(r, k), p(r, k + 1), p(r + 1, k + 1), p(r + 1, k)]
    s.quad(a, b, d, e, [0, 1, 0], WHITE, STUFF.matt)
  }
  if (!draw) return
  // Round its edge and below it hangs what makes it a cloud.
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * Math.PI * 2 + hash(k, c.seed, 5) * 0.3
    const r = 2.1 + hash(k, c.seed, 6) * 1.5
    puff(s, turned([c.x + Math.cos(a) * (c.rx - r * 0.35), c.y - 1.15 - r * 0.42 + hash(k, c.seed, 7) * 0.5, c.z + Math.sin(a) * (c.rz - r * 0.35)], 0), [r * 1.25, r, r * 1.2], k % 3 ? WHITE : SHADE, 10, 0, 7)
  }
  for (let k = 0; k < 5; k++) {
    const a = k * 2.4
    puff(s, turned([c.x + Math.cos(a) * c.rx * 0.45, c.y - 2.6 - hash(k, c.seed, 8), c.z + Math.sin(a) * c.rz * 0.45], 0), [c.rx * 0.45, 2.4, c.rz * 0.45], LOW, 10, 0, 7)
  }
}

const ID = 'coast.sky'
const SWITCH = { x: 28.5, z: -289.5, yaw: -0.5 }
const DARK = 60
interface Sky { tick: number; /** Ticks since each puff threw him, and how long he has stood on it. */ hit: number[]; stood: number[]; /** Since when it is off, 0 for on. */ off: number; on: number; last: number }

/** The sun comes on again like an old tube: plink, plink-plink, on. */
const tube = (t: number): number => (t < 0.12 ? 1 : t < 0.18 ? 0.35 : t < 0.7 ? 1 : t < 0.76 ? 0.4 : t < 0.86 ? 1 : t < 0.95 ? 0.3 : t < 1.4 ? 0.85 : 0)

export function clouds(site: Site): (s: State, out: Bird[]) => void {
  for (const c of CLOUDS) {
    site.draw((s) => cloud(s, c, true), { seen: 900 })
    site.draw((s) => cloud(s, c, false), { solid: 'only', floor: 'cloud' })
  }
  const [first, , third] = CLOUDS as readonly [Cloud, Cloud, Cloud]
  // What they came in.
  site.draw((s) => {
    const f = turned([first.x + 7, first.y + 0.9, first.z - 3], 2.5)
    const card = hex(0xd79a5f)
    block(s, f, [1.3, 0.85, 1.05], card, 0.05, STUFF.card)
    const g = { o: [f.o[0] + f.x[0] * 1.32, f.o[1] + 0.1, f.o[2] + f.x[2] * 1.32] as V3, x: [-f.z[0], 0, -f.z[2]] as V3, y: [0, 1, 0] as V3, z: f.x }
    write(s, g, 'CLOUDS x3', { high: 0.34, wide: 1.8, middle: true })
  }, { solid: true, floor: 'card', seen: 260 })
  const y = third.y + top(third, (SWITCH.x - third.x) / third.rx, (SWITCH.z - third.z) / third.rz)
  const plate = turned([SWITCH.x, y, SWITCH.z], SWITCH.yaw)
  site.draw((s) => {
    block(s, { ...plate, o: [SWITCH.x, y + 1.9, SWITCH.z] }, [0.16, 1.7, 1.15], hex(0xfff8e8), 0.08, STUFF.gloss)
    const g = (high: number) => ({ o: [SWITCH.x + plate.x[0] * 0.19, y + high, SWITCH.z + plate.x[2] * 0.19] as V3, x: [-plate.z[0], 0, -plate.z[2]] as V3, y: [0, 1, 0] as V3, z: plate.x })
    write(s, g(3.15), 'SUN', { high: 0.42, middle: true })
    block(s, { ...plate, o: [SWITCH.x + plate.x[0] * 0.17, y + 0.75, SWITCH.z + plate.x[2] * 0.17] }, [0.02, 0.26, 0.95], hex(0xf6e3ab), 0.01, STUFF.paper)
    write(s, g(0.75), 'LEAVE ON', { high: 0.27, middle: true, wide: 1.7 })
  }, { solid: true, floor: 'plate', seen: 400 })

  const actor: Actor<Sky> = {
    id: ID, at: [70, 68, -258], wakes: 1200, seen: 900,
    begin: () => ({ tick: 0, hit: PUFFS.map(() => -999), stood: PUFFS.map(() => 0), off: 0, on: 0, last: -999 }),
    step(me, s) {
      me.tick = s.tick
      const r = s.ride
      if (me.off || me.on) {
        const t = (s.tick - me.off) / 60
        if (me.off) {
          s.night = Math.min(1, t / 0.08)
          if (t > DARK) turn(me, s)
        } else {
          const u = (s.tick - me.on) / 60
          s.night = tube(u)
          if (u > 1.5) {
            me.on = 0
            s.night = 0
          }
        }
      }
      if (r.at[1] < 50) return
      const [dx, dz] = [r.at[0] - SWITCH.x, r.at[2] - SWITCH.z]
      if (Math.hypot(dx, dz) < 1.7 && Math.abs(r.at[1] - y) < 2 && s.tick - me.last > 70) turn(me, s)
      PUFFS.forEach(([px, py, pz], i) => {
        const on = Math.hypot(r.at[0] - px, r.at[2] - pz) < PUFF && Math.abs(r.at[1] - py) < 0.7
        me.stood[i] = on ? me.stood[i]! + 1 : Math.max(0, me.stood[i]! - 2)
        if (!on || r.vy > 1 || s.held || s.fall || s.tick - me.hit[i]! < 30 || me.stood[i]! > 90) return
        me.hit[i] = s.tick
        r.vy = Math.sqrt(2 * 14.5 * 3.6)
        r.air = 14
        if (r.kind === 'wheel') Object.assign(r, { help: 60, soft: true, lean: r.lean * 0.5 })
        say(s, 'puff', 2, r.at, 0.6)
      })
    },
    body: (me): Body[] => PUFFS.map(([x, py, z], i) => ({ shape: 'post', f: turned([x, py - 0.5, z], 0), half: [me.stood[i]! > 90 ? 0.01 : PUFF, 0.5, PUFF], floor: 'cloud' })),
    copies(me) {
      const at = new Float32Array(PUFFS.length * 12)
      PUFFS.forEach(([x, py, z], i) => {
        const t = (me.tick - me.hit[i]!) / 60
        const k = t < 2 ? 1 - Math.cos(t * 16) * 0.4 * Math.exp(-t * 3) : 1
        const bob = Math.sin(me.tick / 60 * 1.1 + i) * 0.08
        at.set([x, py + bob, z, 1 + (1 - k) * 0.5, 0, 0, 0, k, 0, 0, 0, 1 + (1 - k) * 0.5], i * 12)
      })
      const f = plate
      const out = me.off ? 1 : -1
      const tilt = turned([SWITCH.x + f.x[0] * 0.14, y + 1.95, SWITCH.z + f.x[2] * 0.14], SWITCH.yaw, 0, out * 0.28)
      return [{ prop: TUFT, at, n: PUFFS.length }, { prop: ROCKER, at: Float32Array.from([...tilt.o, ...tilt.x, ...tilt.y, ...tilt.z]), n: 1 }]
    },
    draw() {},
  }
  site.actor(actor)
  const second = CLOUDS[1]!
  return (_s, out) => { out.push({ at: [second.x - 2, second.y + top(second, -2 / second.rx, 1 / second.rz), second.z + 1], yaw: 2.2, size: 0.95 }) }

  function turn(me: Sky, s: State): void {
    me.last = s.tick
    say(s, 'switch', 5, [SWITCH.x, y + 2, SWITCH.z], 1, me.off ? 'on' : 'off')
    if (me.off) Object.assign(me, { off: 0, on: s.tick })
    else Object.assign(me, { off: s.tick, on: 0 })
  }
}
const TUFT = { id: 'coast-puff', seen: 900, draw(s: Sink) {
  const f = turned([0, 0, 0], 0)
  puff(s, { ...f, o: [0, -1.05, 0] }, [PUFF, 1.05, PUFF * 0.95], white, 14, 0, 8)
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05
    puff(s, { ...f, o: [Math.cos(a) * 1.7, -1.5, Math.sin(a) * 1.6] }, [1.15, 0.95, 1.1], k % 2 ? WHITE : SHADE, 8, 0, 6)
  }
} }
const ROCKER = { id: 'coast-rocker', seen: 400, draw: (s: Sink) => block(s, turned([0, 0, 0], 0), [0.18, 0.72, 0.5], white, 0.08, STUFF.gloss) }
