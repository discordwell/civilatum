import { mul, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { suitcase } from '../../../roll/props/family'
import { cone } from '../../../roll/props/road'
import { door, ladder, surfboard } from '../../../roll/props/tower'
import { ox } from '../../cast'
import type { Actor, Prop, State, V3, World } from '../../types'
import { say } from '../../ride/moments'
import { HEADS, JOINT, REDS, TALL, TRUNKS } from './bird'
import { BODIES, FACES, NECK, nearby, turnsRound, twins } from './mice'
import { bent, push, type Pushed } from './push'
import { MANY, OX, newRow, poseOf, sneeze, stepRow, type Post, type Row, type Twin } from './row'

// All the flamingos of the beach have one head between them: whatever wakes it, they look at him in the same tick, for five
// seconds, and in the same tick they look away again. Until then nothing moves but what he has knocked over.

export const FLOCK = 'coast.flock'
/** How long they look, and how long a head takes to get there. */
const LOOKS = 300, TURNS = 7

/** One that stands somewhere: `tip` radians over to the front, and `tall` how much of its height is there. */
export interface Bird { at: V3; yaw: number; size: number; tip?: number; roll?: number; tall?: number; /** How far its head is back up while it lies. */ nod?: number; /** It never looks anywhere else. */ stiff?: boolean
  /** Its name, if one can bend it down (push.ts), and what one hears then; which of those round the brush it is; and `light`: it does not shake him. */
  id?: string; cry?: string; ring?: number; light?: boolean }

export interface Flock extends Pushed {
  row: Row
  /** They look at him from this tick to that. */
  from: number
  to: number
  /** Where he is, and when that was. */
  him: V3
  tick: number
  night: boolean
  /** Ticks he has stood still. */
  still: number
  /** The ticks of his last squeaks. */
  calls: number[]
  back: number
  /** They are mice, and he is the flamingo. */
  mice?: boolean
}

/** 0 as they were set down, 1 all of them look at him. */
export const gaze = (f: Flock, tick = f.tick): number => {
  if (!f.from || tick < f.from) return 0
  const ease = (t: number): number => {
    const u = Math.max(0, Math.min(1, t / TURNS))
    // It goes a little too far and comes back: clack.
    return u < 1 ? u * u * (3 - 2 * u) * 1.12 : 1 + 0.12 * Math.exp(-(t - TURNS) * 0.55) * Math.cos((t - TURNS) * 0.9)
  }
  return tick < f.to ? ease(tick - f.from) : 1 - Math.min(1, ease(tick - f.to))
}

/** Whatever it is, all heads turn. */
export function clack(s: State, f: Flock): void {
  if (s.tick < f.to) {
    f.to = Math.max(f.to, s.tick + LOOKS)
    return
  }
  f.from = s.tick
  f.to = s.tick + LOOKS
  say(s, 'clack', 3, s.ride.at)
}
/** One of these stands on its end. */
const onEnd = (id: string, draw: (s: Sink, f: Frame) => void, long: number, k: number): Prop => ({ id: `coast-${id}`, seen: 420,
  draw: (s) => draw(s, { o: [0, long * k, 0], x: [0, k, 0], y: [k, 0, 0], z: [0, 0, -k] }) })
const THINGS: readonly Prop[] = [onEnd('door', door, 2.7, 0.44), onEnd('board', surfboard, 2.7, 0.46), { id: 'coast-case', seen: 300, draw: (s) => suitcase(s) }, onEnd('ladder', ladder, 2.7, 0.44),
  { id: 'coast-cone', seen: 300, draw: (s) => cone(s) }]
export const flockOf = (s: State): Flock | undefined => s.cast[FLOCK] as Flock | undefined

/** `still` are those that stand where the AI put them; `more` are those somebody else moves about. */
export function flock(posts: readonly Post[], pairs: readonly Twin[], still: readonly Bird[], more: readonly ((s: State, out: Bird[]) => void)[]): Actor<Flock> {
  const most = MANY + pairs.length + still.length + 270
  const trunks = new Float32Array(most * 12), heads = new Float32Array(most * 12)
  const others: Bird[] = []
  let n = 0
  let joint = JOINT

  function put(b: Bird, him: V3, g: number): void {
    if (n >= most) return
    const { at: [x, y, z], yaw, size } = b
    const tip = b.tip ?? 0, roll = b.roll ?? 0, tall = b.tall ?? 1
    const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)]
    // Tipped over its toes: its x goes ahead and down, its y ahead and up.
    const [ct, st] = [Math.cos(tip), Math.sin(tip)]
    const [cr, sr] = [Math.cos(roll), Math.sin(roll)]
    const xx = cy * ct, xy = -st, xz = -sy * ct
    let yx = cy * st, yy = ct, yz = -sy * st
    let zx = sy, zy = 0, zz = cy
    if (roll) {
      const [ax, ay, az] = [yx, yy, yz]
      ;[yx, yy, yz] = [ax * cr + zx * sr, ay * cr + zy * sr, az * cr + zz * sr]
      ;[zx, zy, zz] = [zx * cr - ax * sr, zy * cr - ay * sr, zz * cr - az * sr]
    }
    const k = size, h = size * tall, w = size * (1 + (1 - tall) * 0.3)
    const i = n * 12
    n++
    trunks.set([x, y, z, xx * w, xy * w, xz * w, yx * h, yy * h, yz * h, zx * w, zy * w, zz * w], i)
    const [ox, oy, oz] = [x + xx * w * joint[0] + yx * h * joint[1], y + xy * w * joint[0] + yy * h * joint[1], z + xz * w * joint[0] + yz * h * joint[1]]
    if (g <= 0 || b.stiff) {
      const [cb, sb] = [Math.cos(b.nod ?? 0), Math.sin(b.nod ?? 0)]
      heads.set([ox, oy, oz, (xx * cb + yx * sb) * k, (xy * cb + yy * sb) * k, (xz * cb + yz * sb) * k,
        (yx * cb - xx * sb) * h, (yy * cb - xy * sb) * h, (yz * cb - xz * sb) * h, zx * k, zy * k, zz * k], i)
      return
    }
    // Upright, and towards him, wherever its body lies. Halfway there it is halfway.
    const want = Math.atan2(-(him[2] - oz), him[0] - ox)
    const turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * g
    const lie = (tip - (b.nod ?? 0)) * (1 - Math.min(1, g))
    const [cw, sw] = [Math.cos(yaw + turn), Math.sin(yaw + turn)]
    const far = Math.hypot(him[0] - ox, him[2] - oz)
    // Those close by look up or down at him too.
    const nod = Math.max(-0.7, Math.min(0.7, Math.atan2(him[1] + 2.4 - oy - 0.5 * k, Math.max(1, far)))) * g - lie
    const [cn, sn] = [Math.cos(nod), Math.sin(nod)]
    heads.set([ox, oy, oz, cw * cn * k, sn * k, -sw * cn * k, -cw * sn * k, cn * k, sw * sn * k, sw * k, 0, cw * k], i)
  }

  // They ran out of flamingos.
  const things = THINGS.map(() => ({ at: new Float32Array(12 * 12), n: 0 }))
  function odd(i: number, p: Post, tip: number, tall: number): void {
    const k = (i >> 3) % THINGS.length
    const to = things[k]!
    if (to.n >= 12) return
    const f = turned(p.at, p.yaw, 0, -tip * 1.29)
    to.at.set([...f.o, ...f.x, ...mul(f.y, tall), ...f.z], to.n++ * 12)
  }

  return {
    id: FLOCK, at: [-20, 2, -262], wakes: 1200, seen: 1200,
    begin: () => ({ row: newRow(), from: 0, to: 0, him: [0, 0, 0], tick: 0, night: false, still: 0, calls: [], back: 0, pushes: [], bow: null }),
    step(me, s, w: World) {
      const at = s.fall ? s.fall.him.at : s.ride.at
      me.him = [at[0], at[1], at[2]]
      me.tick = s.tick
      me.night = (s.night ?? 0) > 0.5
      me.mice = turnsRound(s)
      stepRow(me.row, posts, pairs, s)
      others.length = 0
      for (const m of more) m(s, others)
      const near = Math.abs(at[0]) < 115 && at[2] < -185
      if (!near) return
      push(me, [...still, ...others], s)
      me.still = Math.abs(s.ride.v) < 0.2 && !s.fall && !s.rail ? me.still + 1 : 0
      const fell = s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')
      if (fell || me.still === 120) clack(s, me)
      if (s.tick === me.to) say(s, 'clack', 1, s.ride.at)
      void w
    },
    heard(me, s) {
      sneeze(me.row, s, posts)
      me.calls = [...me.calls.filter((t) => s.tick - t < 120), s.tick]
      clack(s, me)
      if (me.calls.length < 3) return
      // Three squeaks, and all of them squeak back, once.
      me.calls = []
      say(s, 'squeakback', 4, s.ride.at)
    },
    body: (me) => (me.row.kind === 3 ? [{ shape: 'box', f: turned([posts[OX]!.at[0], posts[OX]!.at[1] + 1.1, posts[OX]!.at[2]], posts[OX]!.yaw), half: [1.6, 1.1, 0.8], floor: 'cloth' }] : []),
    draw(me, sink, s) {
      const { row } = me
      if (me.mice) twins(sink, me, s)
      if (row.kind !== 3) return
      const p = posts[OX]!
      const t = row.sneeze ? (me.tick - row.sneeze) / 60 : -1
      // He draws it in, and out it goes.
      const toss = t < 0 ? 0 : t < 0.7 ? t / 0.7 : Math.max(0, 1 - (t - 0.7) * 5) * -0.8
      const f = turned(p.at, p.yaw, 0, t > 0.7 && t < 1 ? 0.12 : 0)
      ox(sink, { ...f, x: mul(f.x, 0.8), y: mul(f.y, 0.8), z: mul(f.z, 0.8) }, { toss, chew: t < 0 ? (me.tick / 60) * 1.3 : 0, look: row.waits && t < 0 ? Math.sin(me.tick / 60) * 0.5 : 0 })
    },
    copies(me): { prop: Prop; at: Float32Array; n: number }[] {
      n = 0
      for (const t of things) t.n = 0
      joint = me.mice ? NECK : JOINT
      // At night they never look away.
      const g = me.night ? 1 : gaze(me)
      for (let i = 0; i < MANY; i++) {
        const p = posts[i]!
        const { tip, tall, nod } = poseOf(me.row, i, p.size, me.tick)
        // No two lie quite alike.
        const k = tip > 0.9 ? Math.sin(i * 7.3) : 0
        if (me.row.kind === 3 && (i % 8 === 5 || Math.abs(i - OX) < 3)) {
          if (Math.abs(i - OX) >= 3) odd(i, p, tip, tall)
          continue
        }
        put({ at: p.at, yaw: p.yaw + k * 0.12, size: p.size, tip: tip + k * 0.07, tall, nod, roll: k * 0.1 }, me.him, g)
      }
      if (me.row.kind === 2) for (const q of pairs) put({ at: q.at, yaw: q.yaw, size: q.size, ...poseOf(me.row, q.with, q.size, me.tick) }, me.him, g)
      for (const b of still) put(bent(me, b, me.tick), me.him, g)
      for (const b of others) put(bent(me, b, me.tick), me.him, g)
      if (me.mice) n = nearby(me, trunks, heads, n, me.him)
      return [{ prop: me.mice ? BODIES : TRUNKS, at: trunks, n }, { prop: me.mice ? FACES : me.night ? REDS : HEADS, at: heads, n }, ...(me.row.kind === 3 ? THINGS.map((prop, k) => ({ prop, ...things[k]! })) : [])]
    },
  }
}
export { TALL }
