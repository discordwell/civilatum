import { kraft as card } from '../../things/packing'
import { hex, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { hash, hills } from '../../land/noise'
import { block, puff, white } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { G } from '../../ride/tuning'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type Site, type State } from '../../types'
import type { Bird } from './flock'

// Three clouds one can roll on, and between them puffs that throw him up. On the last one stands the switch for the sun.

const WHITE = hex(0xffffff), SHADE = hex(0xd6e6fb), LOW = hex(0xb9d2f2)
interface Cloud { x: number; y: number; z: number; rx: number; rz: number; seed: number }
export const CLOUDS: readonly Cloud[] = [
  { x: 82, y: 60, z: -234, rx: 13, rz: 9, seed: 1 },
  { x: 48, y: 68, z: -256, rx: 8, rz: 7, seed: 2 },
  { x: 12, y: 78, z: -280, rx: 11, rz: 9, seed: 3 },
]
/** The puffs from one to the next: the first lies level with its cloud, so that one rolls onto it, and each is higher than the last. */
const PUFFS: readonly V3[] = [[70.2, 60.1, -240.6], [64, 62.9, -245.2], [57.6, 65.7, -249.8], [39.9, 67.9, -261.3], [33.4, 71.3, -265.6], [26.8, 74.7, -270.1]]
const PUFF = 2.6
/** Where one is going from each of them, up and down again: the next puff, or well onto the cloud. */
const THIRD: V3 = [15.5, 78.3, -278]
const ON_TO: readonly V3[] = [PUFFS[1]!, PUFFS[2]!, [50, 68.3, -255], PUFFS[4]!, PUFFS[5]!, THIRD]
const BACK_TO: readonly V3[] = [[76, 60.4, -237.5], PUFFS[0]!, PUFFS[1]!, [46, 68.3, -257.5], PUFFS[3]!, PUFFS[4]!]

/** The top of a cloud over its own middle. */
const top = (c: Cloud, u: number, v: number): number => {
  const d = Math.hypot(u, v)
  return hills((u * c.rx) / 4.2, (v * c.rz) / 4.2, 60 + c.seed) * 0.3 + 0.3 - Math.max(0, d - 0.72) ** 2 * 16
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
const SWITCH = { x: 4.9, z: -282, yaw: -0.4 }
const DARK = 60
/** How high a puff throws him. */
const HIGH = 4.8
interface Sky { tick: number; /** Ticks since each puff threw him, and how long he has stood on it. */ hit: number[]; stood: number[]; /** Since when it is off, 0 for on. */ off: number; on: number; /** How dark that has made it, 0 to 1 (isle/story/hour.ts). */ dark?: number; near: boolean }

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
    id: ID, at: [48, 68, -256], wakes: 1200, seen: 900,
    begin: () => ({ tick: 0, hit: PUFFS.map(() => -999), stood: PUFFS.map(() => 0), off: 0, on: 0, near: false }),
    step(me, s) {
      me.tick = s.tick
      const r = s.ride
      if (me.off || me.on) {
        const t = (s.tick - me.off) / 60
        if (me.off) {
          me.dark = Math.min(1, t / 0.08)
          if (t > DARK) turn(me, s)
        } else {
          const u = (s.tick - me.on) / 60
          me.dark = tube(u)
          if (u > 1.5) {
            me.on = 0
            me.dark = 0
          }
        }
      }
      if (r.at[1] < 50) return
      // A cloud is soft: whoever comes flying from the other end of the island stays on it.
      if (r.kind === 'wheel' && r.floor === 'cloud' && !r.air && Math.abs(r.v) > 6) r.v *= 0.88
      const [dx, dz] = [r.at[0] - SWITCH.x, r.at[2] - SWITCH.z]
      // One push is one push: he has to go away from it before the next.
      if (Math.hypot(dx, dz) > 4.5) me.near = false
      else if (!me.near && Math.hypot(dx, dz) < 2.1 && Math.abs(r.at[1] - y) < 2) {
        me.near = true
        turn(me, s)
      }
      PUFFS.forEach(([px, py, pz], i) => {
        const on = Math.hypot(r.at[0] - px, r.at[2] - pz) < PUFF && Math.abs(r.at[1] - py) < 0.7
        me.stood[i] = on ? me.stood[i]! + 1 : Math.max(0, me.stood[i]! - 2)
        if (!on || r.vy > 1 || s.held || s.fall || s.tick - me.hit[i]! < 30 || me.stood[i]! > 90) return
        me.hit[i] = s.tick
        r.vy = Math.sqrt(2 * G * HIGH)
        r.air = 14
        // Up, and on to the next one if that is where he is going: A and D still carry him past it.
        const [ax, , az] = r.at
        const to = [ON_TO[i]!, BACK_TO[i]!].find(([x, , z]) => Math.cos(Math.atan2(az - z, x - ax) - r.yaw) > 0.55)
        if (to && r.v > 0.5) {
          const time = r.vy / G + Math.sqrt((2 * Math.max(0.3, r.at[1] + HIGH - to[1])) / G)
          r.yaw = Math.atan2(az - to[2], to[0] - ax)
          r.v = Math.hypot(to[0] - ax, to[2] - az) / time
          r.side = 0
        }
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
  return (_s, out) => { out.push({ at: [second.x - 2, second.y + top(second, -2 / second.rx, 1 / second.rz), second.z + 1], yaw: 2.2, size: 0.95, id: 'cloud' }) }

  function turn(me: Sky, s: State): void {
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
