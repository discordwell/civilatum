import { clamp, mul, smooth, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { suitcase } from '../../../roll/props/family'
import { cone } from '../../../roll/props/road'
import { door, ladder, surfboard } from '../../../roll/props/tower'
import { ox } from '../../cast'
import { BUILDS, STARE, type Mould } from '../../cast/figures/flamingo'
import type { Actor, Herd, Prop, State, V3, World } from '../../types'
import { say } from '../../ride/moments'
import { BODIES, FACES, NECK, nearby, turnsRound } from './mice'
import { bent, push, type Pushed } from './push'
import { down, MANY, OX, newRow, poseOf, sneeze, stepRow, type Post, type Row, type Twin } from './row'

// All the flamingos of the beach have one head between them: whatever wakes it, they look at him in the same tick, for five
// seconds, and in the same tick they look away again. Until then nothing moves but what he has knocked over, and their eyes: those go after him, painted as they are. One is
// always late. Those asleep on one leg only open an eye.

export const FLOCK = 'coast.flock'
/** Of the beach, where most of them stand. */
const MIDDLE: V3 = [-20, 2, -262]
/** How long they look, and how long a head takes to get there. */
const LOOKS = 300, TURNS = 7
/** So many ticks after all the others the late one notices; and so far ahead of him it stands, that he may see it. */
const LATE = 46, AHEAD = 11
/** Metres from which on their eyes follow him, and over how many that begins. */
const SEES = 34, FROM = 8

/** One that stands somewhere: `tip` radians over to the front, and `tall` how much of its height is there. */
export interface Bird { at: V3; yaw: number; size: number; tip?: number; roll?: number; tall?: number; /** How far its head is back up while it lies. */ nod?: number; /** It never looks anywhere else. */ stiff?: boolean
  /** Out of which mould it is, and which one of many: how old its plastic is. */ mould?: Mould; seed?: number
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
  /** Where the one stands that is always late. */
  late?: V3 | null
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
  f.late = null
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
  const others: Bird[] = []
  const pens = (Object.keys(BUILDS) as Mould[]).map((mould) => ({ mould, build: BUILDS[mould], at: new Float32Array(16 * 36) as Float32Array, own: new Float32Array(16 * 4) as Float32Array, n: 0 }))
  const penOf = Object.fromEntries(pens.map((p) => [p.mould, p])) as Record<Mould, (typeof pens)[number]>
  // The mice that take their places are two things each.
  const bodies = new Float32Array(most * 12), faces = new Float32Array(most * 12)
  let mice = 0

  /** Its body, its neck and its head, as they are now. `g`: how far it has turned to him, `awake`: how far one that sleeps has opened its eyes. */
  function put(me: Flock, b: Bird, seed: number, g: number, awake: number): void {
    const { at: [x, y, z], yaw, size, mould = 'up' } = b, { him } = me, pen = penOf[mould]
    const joint = me.mice ? NECK : pen.build.joint, tip = b.tip ?? 0, roll = b.roll ?? 0, tall = b.tall ?? 1
    const cy = Math.cos(yaw), sy = Math.sin(yaw)
    // Tipped over its toes: its x goes ahead and down, its y ahead and up.
    const ct = Math.cos(tip), st = Math.sin(tip)
    const xx = cy * ct, xy = -st, xz = -sy * ct
    let yx = cy * st, yy = ct, yz = -sy * st, zx = sy, zy = 0, zz = cy
    if (roll) {
      const cr = Math.cos(roll), sr = Math.sin(roll), ax = yx, ay = yy, az = yz
      yx = ax * cr + zx * sr; yy = ay * cr + zy * sr; yz = az * cr + zz * sr
      zx = zx * cr - ax * sr; zy = zy * cr - ay * sr; zz = zz * cr - az * sr
    }
    const k = size, h = size * tall, w = size * (1 + (1 - tall) * 0.3)
    const jx = w * joint[0], jy = h * joint[1], ox = x + xx * jx + yx * jy, oy = y + xy * jx + yy * jy, oz = z + xz * jx + yz * jy
    // The head: ahead, up and to its right, one metre long each.
    let ax: number, ay: number, az: number, ux: number, uy: number, uz: number, rx = zx, ry = zy, rz = zz
    if (g <= 0 || b.stiff || !pen.build.turns) {
      const cb = Math.cos(b.nod ?? 0), sb = Math.sin(b.nod ?? 0)
      ax = xx * cb + yx * sb; ay = xy * cb + yy * sb; az = xz * cb + yz * sb
      ux = yx * cb - xx * sb; uy = yy * cb - xy * sb; uz = yz * cb - xz * sb
    } else {
      // Upright, and towards him, wherever its body lies. Halfway there it is halfway.
      const want = Math.atan2(-(him[2] - oz), him[0] - ox), most_ = pen.build.turns
      const turn = clamp(Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)), -most_, most_) * g
      const lie = (tip - (b.nod ?? 0)) * (1 - Math.min(1, g))
      const cw = Math.cos(yaw + turn), sw = Math.sin(yaw + turn)
      // Those close by look up or down at him too.
      const nod = clamp(Math.atan2(him[1] + EYE_HIGH - oy - 0.5 * k, Math.max(1, Math.hypot(him[0] - ox, him[2] - oz))), -0.7, 0.7) * g - lie
      const cn = Math.cos(nod), sn = Math.sin(nod)
      ax = cw * cn; ay = sn; az = -sw * cn; ux = -cw * sn; uy = cn; uz = sw * sn; rx = sw; ry = 0; rz = cw
    }
    if (me.mice) {
      if (mice >= most) return
      set(bodies, mice * 12, x, y, z, xx * w, xy * w, xz * w, yx * h, yy * h, yz * h, zx * w, zy * w, zz * w)
      set(faces, mice++ * 12, ox, oy, oz, ax * k, ay * k, az * k, ux * h, uy * h, uz * h, rx * k, ry * k, rz * k)
      return
    }
    const n = pen.n++, i = n * 36
    if (pen.at.length < i + 36) [pen.at, pen.own] = [grown(pen.at), grown(pen.own)]
    set(pen.at, i, x, y, z, xx * w, xy * w, xz * w, yx * h, yy * h, yz * h, zx * w, zy * w, zz * w)
    // Its neck shares the bend with its head: it leans half as far.
    let nx = ux + yx, ny = uy + yy, nz = uz + yz, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
    nx /= l; ny /= l; nz /= l
    const along = ax * nx + ay * ny + az * nz
    let fx = ax - nx * along, fy = ay - ny * along, fz = az - nz * along
    l = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1
    fx /= l; fy /= l; fz /= l
    set(pen.at, i + 12, ox, oy, oz, fx * k, fy * k, fz * k, nx * h, ny * h, nz * h, (fy * nz - fz * ny) * k, (fz * nx - fx * nz) * k, (fx * ny - fy * nx) * k)
    const hx = (pen.build.head[0] - joint[0]) * k, hy = (pen.build.head[1] - joint[1]) * h, qx = ox + fx * hx + nx * hy, qy = oy + fy * hx + ny * hy, qz = oz + fz * hx + nz * hy
    set(pen.at, i + 24, qx, qy, qz, ax * k, ay * k, az * k, ux * h, uy * h, uz * h, rx * k, ry * k, rz * k)
    // Where its eyes would have to go to see him: they go there as soon as he is near, and nothing else of it moves.
    const dx = him[0] - qx, dy = him[1] + EYE_HIGH - qy, dz = him[2] - qz, far = Math.sqrt(dx * dx + dy * dy + dz * dz), on = mould === 'sleeps' ? awake : clamp((SEES - far) / FROM), o = n * 4
    const back = mould === 'sleeps' ? -1 : 1, ahead = (dx * ax + dy * ay + dz * az) * back, left = Math.atan2(-(dx * rx + dy * ry + dz * rz) * back, ahead)
    pen.own[o] = seed
    pen.own[o + 1] = on * clamp(left / 0.6, -1, 1) * clamp((2.7 - Math.abs(left)) / 0.4)
    pen.own[o + 2] = on * clamp(Math.atan2(dx * ux + dy * uy + dz * uz, Math.sqrt(ahead * ahead + (dx * rx + dy * ry + dz * rz) ** 2)) / 0.5, -1, 1)
    pen.own[o + 3] = mould === 'sleeps' ? 1 - 0.75 * awake : 0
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

  /** From so many metres away one does not see that they are where they were some ticks ago. */
  const HOLDS = [[240, 6], [120, 3]] as const
  let laid: { by: Flock; tick: number } | null = null
  /** Every one of them, where it is now. */
  function all(me: Flock): void {
    const far = Math.hypot(me.him[0] - MIDDLE[0], me.him[2] - MIDDLE[2]), hold = HOLDS.find(([from]) => far > from)?.[1] ?? 1, since = laid?.by === me ? me.tick - laid.tick : -1
    if (since >= 0 && since < hold) return
    laid = { by: me, tick: me.tick }
    for (const p of pens) p.n = 0
    for (const t of things) t.n = 0
    mice = 0
    // At night they never look away.
    const g = me.night ? 1 : gaze(me), late = me.night ? 1 : gaze(me, me.tick - LATE)
    // One that sleeps opens an eye when all that clacking is over, and shuts it again.
    const awake = me.night || !me.from ? 0 : clamp((me.tick - me.from - 26) / 9) * clamp((me.to - 90 - me.tick) / 14)
    const one = (b: Bird, seed: number, sees = 0): void => put(me, b, b.seed ?? seed, Math.max(sees, me.late && b.at[0] === me.late[0] && b.at[2] === me.late[2] ? late : g), awake)
    for (let i = 0; i < MANY; i++) {
      const p = posts[i]!
      const { tip, tall, nod } = poseOf(me.row, i, p.size, me.tick)
      // No two lie quite alike: some have rolled over to this side, some to that, and look back at him who has done it.
      const own = Math.sin(i * 7.3), k = Math.sign(own) * (0.5 + 0.5 * Math.abs(own)) * smooth((tip - 0.5) / 0.6)
      const sees = k ? smooth((tip - 0.6) / 0.3) * clamp((34 - Math.abs(me.him[0] - p.at[0]) - Math.abs(me.him[2] - p.at[2])) / 8) : 0
      if (me.row.kind === 3 && (i % 8 === 5 || Math.abs(i - OX) < 3)) {
        if (Math.abs(i - OX) >= 3) odd(i, p, tip, tall)
        continue
      }
      one({ at: p.at, yaw: p.yaw + k * 0.16, size: p.size, tip: tip + k * 0.07, tall, nod, roll: k * 0.66 }, i, sees)
    }
    if (me.row.kind === 2) for (const [i, q] of pairs.entries()) one({ at: q.at, yaw: q.yaw, size: q.size, ...poseOf(me.row, q.with, q.size, me.tick) }, 300 + i)
    for (const [i, b] of still.entries()) one(bent(me, b, me.tick), 600 + i)
    for (const [i, b] of others.entries()) one(bent(me, b, me.tick), 700 + i)
  }

  return {
    id: FLOCK, at: MIDDLE, wakes: 1200, seen: 1200, hears: 115,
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
      // Who is late today? Whoever stands before him.
      if (me.from && s.tick === me.from + 1) me.late = lateOne(s, [...posts.filter((_, i) => !down(me.row, i)), ...still, ...others])
      if (me.late && (s.tick === me.from + LATE || s.tick === me.to + LATE)) say(s, 'clack', 1, me.late, 0.45)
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
    draw(me, sink) {
      const { row } = me
      if (row.kind !== 3) return
      const p = posts[OX]!
      const t = row.sneeze ? (me.tick - row.sneeze) / 60 : -1
      // He draws it in, and out it goes.
      const toss = t < 0 ? 0 : t < 0.7 ? t / 0.7 : Math.max(0, 1 - (t - 0.7) * 5) * -0.8
      const f = turned(p.at, p.yaw, 0, t > 0.7 && t < 1 ? 0.12 : 0)
      ox(sink, { ...f, x: mul(f.x, 0.8), y: mul(f.y, 0.8), z: mul(f.z, 0.8) }, { toss, chew: t < 0 ? (me.tick / 60) * 1.3 : 0, look: row.waits && t < 0 ? Math.sin(me.tick / 60) * 0.5 : 0 })
    },
    copies(me) {
      if (!me.mice && me.row.kind !== 3) return []
      all(me)
      // Those next to him are figures (mice.ts).
      if (me.mice) mice = nearby(me, bodies, faces, mice, me.him)
      return [...(me.mice ? [{ prop: BODIES, at: bodies, n: mice }, { prop: FACES, at: faces, n: mice }] : []), ...(me.row.kind === 3 ? THINGS.map((prop, k) => ({ prop, ...things[k]! })) : [])]
    },
    herds(me): Herd[] {
      if (me.mice) return []
      all(me)
      return pens.map(({ build: { it }, at, own, n }) => ({ it, at, own, n, mien: me.night ? LAMPS : STARE }))
    },
  }
}
/** At night their eyes are red lamps. */
const LAMPS = { ...STARE, lamp: 1 }
/** How high over the place he is at his eyes are. */
const EYE_HIGH = 2.4
/** The twelve numbers of a frame. */
function set(d: Float32Array, i: number, ox: number, oy: number, oz: number, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number, zx: number, zy: number, zz: number): void {
  d[i] = ox; d[i + 1] = oy; d[i + 2] = oz; d[i + 3] = xx; d[i + 4] = xy; d[i + 5] = xz
  d[i + 6] = yx; d[i + 7] = yy; d[i + 8] = yz; d[i + 9] = zx; d[i + 10] = zy; d[i + 11] = zz
}
const grown = (a: Float32Array): Float32Array => { const b = new Float32Array(a.length * 2); b.set(a); return b }
/** The one that stands nearest to a point some way ahead of him. */
function lateOne(s: State, birds: readonly Bird[]): V3 | null {
  const { at, yaw } = s.ride, x = at[0] + Math.cos(yaw) * AHEAD, z = at[2] - Math.sin(yaw) * AHEAD
  let [best, d]: [V3 | null, number] = [null, 15]
  for (const b of birds) {
    const far = Math.hypot(b.at[0] - x, b.at[2] - z)
    if (far < d && !b.stiff && b.mould !== 'sleeps' && b.size > 0.4) [best, d] = [b.at, far]
  }
  return best
}
