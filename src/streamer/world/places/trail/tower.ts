import { hex, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { puff, teal, white } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { bubble } from '../../isle/bubble'
import { hasTheWord } from '../../isle/word'
import { petals, rollsAbout } from '../../isle/feasts'
import { find } from '../../isle/finds'
import { backs, board, lies, loaf } from '../../isle/home/oxen'
import { brought, feastOf, lately, lift, type LiftMe, type LiftPose } from '../../isle/lift'
import { hop } from '../../isle/pocket/hop'
import { say } from '../../ride'
import { dampen, smooth, wrap } from './sums'
import type { Actor, Body, Lens, Site, State } from '../../types'
import { at } from './bake'
import { HILL } from './ground'
import { OX, ox, type OxPose } from './oxen'
import { HATS, peg } from './pegs'
import { roofOf, wagon, WAGON } from './river'
import { STAGE } from './scenery'

// The wagon that stands in the river, with seven oxen on it, one on the other. Greg is the one at the bottom. They look where he
// looks, each a fifth of a second after the one below him. Whoever comes onto the landing stage gets the topmost of them on his
// head, and he wants to the daisies. Whoever goes on standing there gets the next one as well, on top of that, as long as there is room.

const SPOT: V3 = [-210, -2.72, 64], YAW = (158 * Math.PI) / 180
export const HERD = 7
const oxId = (i: number): string => `ox${i}`
/** How each of them sits: turned a little, and one the wrong way round. He was the last who still wanted to see where they came from. */
const SITS = [0, 0.16, -0.2, 0.1, Math.PI + 0.14, -0.13, 0.2]
const LIDS = [0.45, 0.3, 0.5, 0.36, 0.2, 0.42, 0.26]

type Focus = 'river' | 'mouse' | 'hill'
interface TowerMe {
  /** Who sits on the wagon, from the bottom up; and the tick at which each got there. */
  stack: number[]
  came: number[]
  now: Focus
  before: Focus
  since: number
  look: number[]
  nod: number[]
  /** The tower leans to the wagon's right. */
  lean: number
  leanV: number
  moo: number
  alert: number
  sigh: number
  sag: number
  /** All seven are on the hill: since then the wagon drifts out to sea. */
  free: number
  /** Ticks he has stood on the landing stage. */
  stands: number
}
/** What an ox keeps of his own. */
const lifts = (s: State, i: number): LiftMe | undefined => s.cast[oxId(i)] as LiftMe | undefined

const RIVER: readonly V3[] = [[-210, 0, 64], [-236, 0, 54], [-262, 0, 40], [-296, 0, 36], [-318, 0, 47], [-372, 0, 62]]
/** The wagon: where it stands, or how far it has drifted. */
function wagonAt(me: TowerMe, s: State): { f: Frame; low: number } {
  if (!me.free) return { f: turned(SPOT, YAW), low: 0 }
  const t = (s.tick - me.free) / 60
  let left = Math.max(0, t - 1.6) * 2.6
  const up = smooth(t / 2.4) * 1.5 + Math.sin(t * 1.3) * 0.07
  for (let i = 1; i < RIVER.length; i++) {
    const [a, b] = [RIVER[i - 1]!, RIVER[i]!]
    const d = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (left < d || i === RIVER.length - 1) {
      const u = Math.min(1, left / d)
      const [x, z] = [a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u]
      const next = RIVER[Math.min(i + 1, RIVER.length - 1)]!
      const [w1, w2] = [Math.atan2(a[2] - b[2], b[0] - a[0]), Math.atan2(b[2] - next[2], next[0] - b[0] || -1)]
      const yaw = w1 + wrap(w2 - w1) * smooth((left - d + 8) / 16) * 0.5
      // Under the footbridge the canvas ducks.
      return { f: turned([x, SPOT[1] + up, z], YAW + wrap(yaw - YAW) * smooth(t / 5), Math.sin(t * 0.9) * 0.05), low: 1 - smooth((Math.abs(x + 236) - 4) / 5) }
    }
    left -= d
  }
  return { f: turned(SPOT, YAW), low: 0 }
}
const sagOf = (me: TowerMe, low: number): number => Math.max(me.sag, low)

/** Where number `k` of the pile sits: the top of the canvas, and then each on the back of the one below. */
function seats(me: TowerMe, s: State): Frame[] {
  const { f, low } = wagonAt(me, s)
  const n = me.stack.length
  let g = at(f, [-0.25, roofOf(sagOf(me, low)) - 0.12, 0], 0, me.lean * 0.12)
  const out: Frame[] = []
  for (let k = 0; k < n; k++) {
    out.push(at(g, [0, 0, 0], SITS[me.stack[k]!]!))
    g = at(g, [0, OX.on, 0], 0, (me.lean * (0.6 + k * 0.12)) / Math.max(3, n))
  }
  return out
}

/** The way from a frame to a point: to its left, and up, in radians. */
function toward(f: Frame, p: V3, up = 1): [left: number, high: number] {
  const d: V3 = [p[0] - f.o[0], p[1] - f.o[1] - up, p[2] - f.o[2]]
  const [x, z] = [d[0] * f.x[0] + d[2] * f.x[2], d[0] * f.z[0] + d[2] * f.z[2]]
  return [Math.atan2(-z, x), Math.atan2(d[1], Math.hypot(x, z))]
}

const seen = new WeakMap<TowerMe, { tick: number; seats: Frame[] }>()
const seatsNow = (me: TowerMe, s: State): Frame[] => {
  let c = seen.get(me)
  if (!c || c.tick !== s.tick) seen.set(me, c = { tick: s.tick, seats: seats(me, s) })
  return c.seats
}

const over = (top: Frame): V3 => at(top, [1.6, 3.5, 0]).o
const greg: Actor<TowerMe> = {
  id: 'trail.tower', at: [SPOT[0], 0, SPOT[2]], wakes: 400, seen: 640,
  begin: () => ({ stack: Array.from({ length: HERD }, (_, i) => i), came: Array(HERD).fill(-1e6), now: 'river', before: 'river', since: 0, look: Array(HERD).fill(0), nod: Array(HERD).fill(0),
    lean: 0, leanV: 0, moo: -1e6, alert: -1e6, sigh: 600, sag: 0.8, free: 0, stands: 0 }),
  step(me, s) {
    const t = s.tick
    const r = s.ride.at
    const far = Math.hypot(r[0] - SPOT[0], r[2] - SPOT[2])
    pile(me, s)
    // He sighs, and all of it sways.
    if (t - me.sigh > 2400) {
      me.sigh = t
      say(s, 'sigh', 1, [SPOT[0], 3, SPOT[2]])
    }
    const breath = (t - me.sigh) / 60
    if (breath > 1.1 && breath < 1.15) me.leanV += 0.32
    const n = me.stack.length
    me.leanV += (-2.6 * me.lean - 0.55 * me.leanV + Math.sin(t * 0.011) * 0.035) / 60
    me.lean += me.leanV / 60
    me.sag = dampen(me.sag, n ? 0.42 + n * 0.055 : 0.04, 0.12)
    gaze(me, s, far)
    if (t - me.moo < 90 && (t - me.moo) % 9 === 0 && (t - me.moo) / 9 < n) say(s, 'moo', 1, [SPOT[0], 2 + ((t - me.moo) / 9) * OX.on, SPOT[2]], (t - me.moo) / 9 / HERD, 'tower')
  },
  body(me) {
    // Built from what it remembers alone: it stands still while anybody can stand on it.
    if (me.free) return []
    const f = turned(SPOT, YAW)
    const n = me.stack.length
    const out: Body[] = [{ shape: 'box', f: at(f, [0, 2.1, 0]), half: [WAGON.long, 1, 2], floor: 'wood' }, { shape: 'box', f: at(f, [0, 3.7, 0]), half: [WAGON.long, 0.9, 1.5], floor: 'cloth' }]
    if (n) out.push({ shape: 'box', f: at(f, [0.3, 4.1 + (n * OX.on) / 2, 0]), half: [2.3, (n * OX.on) / 2, 1.1], floor: 'cloth' })
    return out
  },
  hit(me, _i, hard, s) {
    if (hard > 1 && s.tick - me.moo > 100) {
      me.moo = s.tick
      me.leanV += 0.25 + Math.min(0.5, hard * 0.05)
    }
  },
  heard(me, s) { me.alert = s.tick },
  // The topmost one says what he wants, and does not say please. (The others only think it.)
  thinks(me, s, shot) {
    const top = seatsNow(me, s).at(-1), { o } = wagonAt(me, s).f, d = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2])
    return top && d < 62 && !me.free ? { who: 'trail.tower', at: over(top), much: Math.min(1, (62 - d) / 8) } : null
  },
  draw(me, sink, s, shot, w) {
    const { f, low } = wagonAt(me, s)
    const eye = shot.at
    const d = Math.hypot(f.o[0] - eye[0], f.o[1] - eye[1], f.o[2] - eye[2])
    if (me.free && s.tick - me.free > 6600) return
    wagon(sink, f, sagOf(me, low), d > 110)
    crew(sink, f, me, s, d, low)
    const now = seatsNow(me, s)
    now.forEach((g, k) => {
      const i = me.stack[k]!
      const p = poseOf(me, s, k, i)
      const u = (s.tick - me.came[i]!) / 60 / 0.9
      if (u < 1) {
        // Back home he jumps up there out of the river.
        const from: V3 = [SPOT[0] - 3, -0.6, SPOT[2] + 6]
        const o = [0, 1, 2].map((j) => from[j]! + (g.o[j]! - from[j]!) * u) as unknown as V3
        return ox(sink, { ...g, o: [o[0], o[1] + 9 * u * (1 - u), o[2]] }, { ...p, sit: 1, flat: 1, lids: 0 })
      }
      ox(sink, g, p)
    })
    const top = now[now.length - 1]
    const word = top ? hasTheWord(w, s, shot, 'trail.tower') : 0
    if (top && word) bubble(sink, over(top), shot, wants, word, s.tick / 60, { him: [s.ride.at[0], s.ride.at[1] + 1.8, s.ride.at[2]], head: at(top, [1.3, 2.6, 0]).o })
  },
}
/** A daisy, flat, 1 m. */
function wants(s: Sink): void {
  for (let i = 0; i < 5; i++) puff(s, at(WORLD, [0, 0.06, 0], 0, 0, (i * Math.PI) / 5), [0.4, 0.13, 0.03], white, 8)
  puff(s, at(WORLD, [0, 0.06, 0.03]), [0.14, 0.14, 0.04], hex(0xffbd17), 8)
  puff(s, at(WORLD, [0.02, -0.38, -0.02]), [0.045, 0.16, 0.02], teal, 5)
}

/** Who is up there: whoever has left is out, whoever comes home sits down on the top. */
function pile(me: TowerMe, s: State): void {
  for (let i = 0; i < HERD; i++) {
    // Whoever waits by the road is not in it: he had been in both places, and at the road nobody saw him or got him (2026-12-31).
    const does = lifts(s, i)?.stop ? 'walks' : lifts(s, i)?.does
    const on = me.stack.includes(i)
    if (does && does !== 'waits' && on) {
      me.stack.splice(me.stack.indexOf(i), 1)
      me.leanV -= 0.35
    } else if (does === 'waits' && !on) {
      // Whom the autopilot has brought wants to go again: then the wagon stands there again too.
      me.free = 0
      me.stack.push(i)
      me.came[i] = s.tick
      me.leanV += 0.4
    }
  }
  if (!me.stack.length && !me.free && Array.from({ length: HERD }, (_, i) => lifts(s, i)?.does).every((d) => d === 'there')) {
    // Those of an earlier playtest: it went long ago.
    me.free = Array.from({ length: HERD }, (_, i) => lately(s, oxId(i))).some(Boolean) ? s.tick : -1e5
    if (me.free > 0) say(s, 'free', 4, [SPOT[0], 2, SPOT[2]], 1, 'trail.tower')
  }
}
function gaze(me: TowerMe, s: State, far: number): void {
  const t = s.tick
  const turn = (to: Focus): void => {
    if (me.now === to) return
    me.before = me.now
    me.now = to
    me.since = t
  }
  // Greg looks at him, for a while. Then he has seen him.
  const beat = t % 660
  if (s.fall && far < 45) turn('mouse')
  else if (beat === 0) turn(far < 75 ? 'mouse' : t % 1320 ? 'hill' : 'river')
  else if (beat === 380) turn(far < 75 ? (t % 1320 < 660 ? 'river' : 'hill') : 'river')
  const now = seatsNow(me, s)
  const alarm = t - me.alert < 100
  me.stack.forEach((_, k) => {
    const g = now[k]
    if (!g) return
    const what = alarm ? 'mouse' : t >= me.since + k * 12 ? me.now : me.before
    const p: V3 = what === 'mouse' ? [s.ride.at[0], s.ride.at[1] + 2.5, s.ride.at[2]] : what === 'hill' ? [HILL.x, 12, HILL.z] : [-250, 1, 50]
    let [left, high] = toward(g, p)
    // Right behind him he will not look.
    if (Math.abs(left) > 2.3) [left, high] = [0, 0]
    const i = me.stack[k]!
    const quick = alarm ? 0.25 : 0.07
    me.look[i] = dampen(me.look[i]!, Math.max(-1.45, Math.min(1.45, left)), quick)
    me.nod[i] = dampen(me.nod[i]!, Math.max(-0.75, Math.min(0.4, high)), quick)
  })
}

function poseOf(me: TowerMe, s: State, k: number, i: number): OxPose {
  const t = s.tick / 60
  const alarm = s.tick - me.alert < 100
  const sings = (s.tick - me.moo - k * 9) / 34
  const moo = sings > 0 && sings < 1 ? Math.sin(sings * Math.PI) : 0
  const breath = (s.tick - me.sigh) / 60 - k * 0.12
  const chest = breath > 0 && breath < 2.4 ? Math.sin((breath / 2.4) * Math.PI) : 0
  // They blink, each when he likes.
  const blink = (t + i * 1.7) % (3.1 + i * 0.37) < 0.13 ? 1 : 0
  return {
    coat: i, sit: 1, look: me.look[i], nod: me.nod[i]! + moo * 0.4, chew: moo ? moo * 4.4 : alarm ? 0 : 0.5 - 0.5 * Math.cos(t * (3.6 + (i % 3) * 0.5) + i),
    lids: alarm ? 0 : Math.max(blink, LIDS[i]! + chest * 0.4 - moo * 0.2), ears: alarm || moo ? 1 : Math.max(-0.2, Math.sin(t * 0.7 + i * 2)) * 0.3, fat: 1 + chest * 0.09,
    daisy: i === 0, scarf: i === 0, straw: i % 2 === 1, live: lives(s, me, i),
  }
}

/** Four pegs who came along: three behind the oxen, and one ahead, where he is in nobody's way. */
const CREW = [[3.75, 1.02], [-3.7, 0.55], [-3.95, -0.6], [-2.85, 1.0]] as const
function crew(sink: Sink, f: Frame, me: TowerMe, s: State, d: number, low: number): void {
  if (d > 260) return
  const t = s.tick / 60
  const alarm = s.tick - me.alert
  for (let i = 0; i < 4; i++) {
    const [x, z] = CREW[i]!
    const y = roofOf(0) - 0.2 - (z * z) * 0.52
    const jump = alarm > i * 3 && alarm < 24 + i * 3 ? Math.sin(((alarm - i * 3) / 24) * Math.PI) * 0.7 : Math.max(0, Math.sin(t * 7)) * ((t + i * 2.3) % 9 < 0.45 ? 0.35 : 0)
    const o = at(f, [x, y - low * 0.7 + jump, z]).o
    const yaw = Math.atan2(o[2] - s.ride.at[2], s.ride.at[0] - o[0])
    peg(sink, turned(o, yaw + Math.sin(t * 0.4 + i * 2) * 0.5), { colour: i, hat: HATS[(i * 3 + 1) % 8]!, squash: low * 0.55 + (jump ? -0.1 : 0), live: lives(s, CREW, i) })
  }
}

// ---- the lift

const HERD_ = {}
function rider(sink: Sink, p: LiftPose, i: number): void {
  if (p.does === 'waits' && !(p.me as LiftMe | undefined)?.stop) return
  const f = WORLD
  const chew = 0.5 - 0.5 * Math.cos(p.now * 4 + i)
  const more = { coat: i, daisy: i === 0, scarf: i === 0, straw: i % 2 === 1, live: { now: p.now, seed: i, him: p.him ?? null, me: p.me ?? HERD_ } }
  switch (p.does) {
    case 'hops': case 'flies': return ox(sink, f, { ...more, sit: 1, flat: 1, lids: 0, ears: 1, nod: 0.2, tail: Math.sin(p.now * 20) })
    case 'rides': {
      // A loaf with an opinion. He looks at where he wants to go, and in a wobble all four legs come out.
      const fear = Math.max(p.danger > 0.15 ? 1 : 0, p.high)
      const back = p.wrong > 0.5 ? 0.5 : 0
      return ox(sink, f, { ...more, sit: 1, flat: fear > 0.6 ? 1 : 0, lids: fear ? 0.05 : 0.42, ears: fear ? 1 : 0, chew: fear ? 0 : chew, nod: 0.12 - back * 0.4 + p.point! * 0, look: Math.sin(p.now * 0.8) * 0.18, tilt: p.lean * -0.5 })
    }
    case 'sits': return ox(sink, f, { ...more, sit: 1, lids: 0.7, nod: -0.15, chew })
    case 'cross': return ox(sink, f, { ...more, lids: 0.75, nod: 0.25, look: Math.sin(p.t * 9) * 0.35, ears: -1 })
    case 'there': {
      const t = p.feast ?? null
      if (t === null) return loaf(sink, f, p, i)
      // On his back, all four legs in the air.
      const { flat, roll, kicks } = rollsAbout(t), legs = kicks > 0.35, high = (legs ? OX.back : OX.loaf) * (1 - Math.cos(roll)) / 2 + (t < 0.35 ? 0.5 * Math.sin((t / 0.35) * Math.PI) : 0)
      petals(sink, f.o, t, i)
      return ox(sink, at(f, [0, high, 0], 0, roll), { ...more, daisy: t > 3, sit: legs ? 0 : 1, flat: legs ? 0 : flat, step: p.now * 15, stride: legs ? 1 : 0, lids: kicks > 0.5 ? 0.95 : 0, ears: 1, nod: 0.1 + kicks * 0.3 * Math.sin(p.now * 9), look: kicks * 0.4 * Math.sin(p.now * 7), tilt: kicks * 0.25 * Math.sin(p.now * 17), tail: Math.sin(p.now * 24), chew: t > 3 ? chew : 0 })
    }
    default: return ox(sink, f, { ...more, step: p.now * (p.does === 'runs' ? 13 : 8), stride: p.does === 'waits' ? 0 : 1, lids: 0.3, nod: -0.05, chew: 0 })
  }
}

/** First of all he rolls in them; then he lies where the others lie. */
function rolls(id: string): ReturnType<typeof lies> {
  const goes = lies(id)
  return (me, s, w) => {
    const t = feastOf(me, s)
    if (t === null) return goes(me, s, w)
    if (t < 1.5 / 60) (say(s, 'land', 3, me.at, 1, 'ox'), hop(w, s, me.at, 11, 4.5))
    if (Math.abs(t - 1.2) < 1 / 120 || Math.abs(t - 2.5) < 1 / 120) say(s, 'moo', 2, me.at, 0.9, 'ox')
    me.v = [0, 0, 0]
    return true
  }
}
/** Where his hat is, first; and himself, when he lies there. */
function bodies(me: LiftMe, i: number): readonly Body[] {
  const there = me.does === 'there'
  if (!there && i !== HERD - 1) return []
  const f = turned(me.at, me.yaw)
  const hat: Body = { shape: 'ball', f: at(f, there ? [1.2, 0.35, 2.3] : [2.05, 2.15, 0]), half: [0.01, 0.01, 0.01], floor: 'cloth' }
  return there ? [hat, ...backs(me)] : [hat]
}

/** On the plank and on the stage one looks at him from down the river: so one sees the tower, and who gets on, and it does not matter which way
 * he goes. He stands left of the middle, the ox on his head clear of the streamer's face. */
const beside: Lens = {
  id: 'trail.stage', at: [-212, 3, 71], half: [6.5, 4.5, 8.5], blend: 1.1,
  eye(s) {
    const o = s.fall ? s.fall.him.at : s.ride.at
    const high = Math.min(4, s.load?.tall ?? 0)
    return { at: [o[0] - 13.3, Math.max(o[1], 1) + 4.8 + high, o[2] + 7], aim: [o[0] + 3.4, Math.max(o[1], 1) + 3 + high, o[2] + 0.9], up: [0, 1, 0], wide: 0.92 }
  },
}

export function tower(site: Site): void {
  site.lens(beside)
  site.spot('daisies', HILL.x, HILL.z - 1, Math.PI / 2)
  site.actor(greg)
  board(site)
  for (let i = 0; i < HERD; i++) site.actor({ ...lift({
    id: oxId(i), at: [STAGE.at[0] - 3, STAGE.at[2] + 3, YAW], to: 'trail.daisies', near: 13, rooted: true, tall: OX.on, reach: 1.8, room: 2.4, wide: 1.75, lies: true, want: wants, thinks: 0, weight: 6, lives: rolls(oxId(i)),
    draw: (sink, p) => rider(sink, p, i),
    boards(_me, s) {
      const t = s.cast['trail.tower'] as TowerMe | undefined
      const r = s.ride
      if (!t || t.free || r.kind !== 'wheel' || t.stack[t.stack.length - 1] !== i) return false
      const far = Math.hypot(r.at[0] - STAGE.at[0], r.at[2] - STAGE.at[2]), first = t.stack.length + Array.from({ length: HERD }, (_, k) => brought(s, oxId(k))).filter(Boolean).length === HERD
      t.stands = far < 3.6 && Math.abs(r.at[1] - STAGE.at[1]) < 0.9 && Math.abs(r.v) < 1.4 ? t.stands + 1 : 0
      if (first ? far > 5 || Math.abs(r.v) > 13 || Math.abs(r.at[1] - STAGE.at[1]) > 3 : t.stands < 75) return false
      t.stands = 0
      return true
    },
    step(me, s) {
      if (me.does !== 'waits') return
      const t = s.cast['trail.tower'] as TowerMe | undefined
      const k = t?.stack.indexOf(i) ?? -1
      const g = t && k >= 0 ? seatsNow(t, s)[k] : undefined
      if (!g) return
      me.at = g.o
      me.yaw = Math.atan2(-g.x[2], g.x[0])
    },
  }), body: (me: LiftMe) => bodies(me, i) })
  // The topmost one wears it, and gives it up on the hill.
  find(site, 'bowler', 0, 0, { on: oxId(HERD - 1), at: [0, 0, 0] })
}
