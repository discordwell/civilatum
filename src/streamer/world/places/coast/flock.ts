import type { Actor, Prop, State, V3, World } from '../../types'
import { say } from '../../ride/moments'
import { HEADS, JOINT, REDS, TALL, TRUNKS } from './bird'
import { MANY, newRow, poseOf, stepRow, type Post, type Row } from './row'

// All the flamingos of the beach have one head between them: whatever wakes it, they look at him in the same tick, for five
// seconds, and in the same tick they look away again. Until then nothing moves but what he has knocked over.

export const FLOCK = 'coast.flock'
/** How long they look, and how long a head takes to get there. */
const LOOKS = 300, TURNS = 7

/** One that stands somewhere: `tip` radians over to the front, and `tall` how much of its height is there. */
export interface Bird { at: V3; yaw: number; size: number; tip?: number; roll?: number; tall?: number; /** How far its head is back up while it lies. */ nod?: number; /** It never looks anywhere else. */ stiff?: boolean }

export interface Flock {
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
export const flockOf = (s: State): Flock | undefined => s.cast[FLOCK] as Flock | undefined

/** `still` are those that stand where the AI put them; `more` are those somebody else moves about. */
export function flock(posts: readonly Post[], still: readonly Bird[], more: readonly ((s: State, out: Bird[]) => void)[]): Actor<Flock> {
  const most = MANY + still.length + 220
  const trunks = new Float32Array(most * 12), heads = new Float32Array(most * 12)
  const others: Bird[] = []
  let n = 0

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
    const [ox, oy, oz] = [x + xx * w * JOINT[0] + yx * h * JOINT[1], y + xy * w * JOINT[0] + yy * h * JOINT[1], z + xz * w * JOINT[0] + yz * h * JOINT[1]]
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

  return {
    id: FLOCK, at: [-20, 2, -262], wakes: 1200, seen: 1200,
    begin: () => ({ row: newRow(), from: 0, to: 0, him: [0, 0, 0], tick: 0, night: false, still: 0, calls: [], back: 0 }),
    step(me, s, w: World) {
      const at = s.fall ? s.fall.him.at : s.ride.at
      me.him = [at[0], at[1], at[2]]
      me.tick = s.tick
      me.night = (s.night ?? 0) > 0.5
      stepRow(me.row, posts, s)
      others.length = 0
      for (const m of more) m(s, others)
      const near = Math.abs(at[0]) < 115 && at[2] < -185
      if (!near) return
      me.still = Math.abs(s.ride.v) < 0.2 && !s.fall && !s.rail ? me.still + 1 : 0
      const fell = s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')
      if (fell || me.still === 120) clack(s, me)
      if (s.tick === me.to) say(s, 'clack', 1, s.ride.at)
      void w
    },
    heard(me, s) {
      me.calls = [...me.calls.filter((t) => s.tick - t < 120), s.tick]
      clack(s, me)
      if (me.calls.length < 3) return
      // Three squeaks, and all of them squeak back, once.
      me.calls = []
      say(s, 'squeakback', 4, s.ride.at)
    },
    draw() {},
    copies(me): { prop: Prop; at: Float32Array; n: number }[] {
      n = 0
      // At night they never look away.
      const g = me.night ? 1 : gaze(me)
      for (let i = 0; i < MANY; i++) {
        const p = posts[i]!
        const { tip, tall, nod } = poseOf(me.row, i, p.size, me.tick)
        // No two lie quite alike.
        const k = tip > 0.9 ? Math.sin(i * 7.3) : 0
        put({ at: p.at, yaw: p.yaw + k * 0.12, size: p.size, tip: tip + k * 0.07, tall, nod, roll: k * 0.1 }, me.him, g)
      }
      for (const b of still) put(b, me.him, g)
      for (const b of others) put(b, me.him, g)
      return [{ prop: TRUNKS, at: trunks, n }, { prop: me.night ? REDS : HEADS, at: heads, n }]
    },
  }
}
export { TALL }
