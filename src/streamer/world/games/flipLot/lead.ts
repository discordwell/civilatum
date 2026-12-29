import { TAU } from '../../../roll/math'
import { cannon } from '../../places/flips/cannon'
import { F, PINS } from '../../places/flips/plan'
import { pinsActor, type PinsState } from '../../places/flips/pins'
import { BIGPIN } from '../../places/flips/toys'
import { frameOf, heart, speedOf } from '../../ride/cars'
import { say } from '../../ride/moments'
import { throwOut } from '../../ride/thrown'
import type { Car, State, V3, World } from '../../types'
import { has } from './bugs'
import { juryOf, type Jury } from './jury'
import { heading } from './out'
import { placed, stand } from './shoulder'
import { longOf, SHOW, targetOf, type Evening } from './state'
import { BACK, HOPS as THROWS } from './sun'
import { setUp } from './toys'

// What the jury does: beside him in the air, before him when he sits, and at the end of the evening the last three marks.

/** Where the three are, what they look at, and what they hold up. */
export function lead(r: Evening, s: State, w: World): void {
  const me = juryOf(s)
  if (!me) return
  const c = s.ride as Car
  me.want = r.wish
  me.brave = r.wish === 'jury'
  const at = s.fall ? s.fall.him.at : heart(c)
  me.face = at
  const { ducks } = me
  const down = () => ducks.forEach((d) => Object.assign(d, { toUp: 0, toTurn: 0, act: 'sit' }))
  if (r.phase !== 'play' && r.phase !== 'title') return
  const v = s.fall ? s.fall.him.v : speedOf(c)
  const fast = Math.hypot(v[0], v[2])
  const show = r.show
  if (show) {
    // They are on their way still: he can wait.
    if (s.fall && s.tick - show.tick < SHOW.first && s.tick - s.fall.still < 100 && comes(me)) show.tick++
    const t = s.tick - show.tick - SHOW.first
    // He sits; they come to him. He drives; they stay where they are.
    if (s.fall) {
      // They make room for the car, and one still sees what they hold up.
      nose(r, s, w, me, at, s.tick >= s.fall.up ? 15 : 0)
    } else apart(me, at)
    ducks.forEach((d, i) => {
      const mine = t - i * SHOW.next
      // Whoever has knocked him over gets it from where he lies.
      const lies = i === 2 && show.got && r.wish === 'jury', writes = i === 2 && show.got && !lies
      // A 0. And then he turns it round: on its back is what he would like to see, as long as he has not seen it.
      const asks = i === 2 && !r.seen, up = mine >= 0 && mine < SHOW.up + Number(asks) * SHOW.asks
      Object.assign(d, { mark: lies ? 10 : show.marks[i] * (i === 1 && has(s, 'scoreNegative') ? -1 : 1), toUp: !writes && up ? 1 : 0, toTurn: Number(asks && up && mine >= SHOW.turns), act: lies ? 'lie' : writes && up ? 'write' : 'sit' })
      if (mine === 0) say(s, 'clack', 2, me.at, writes ? 0 : 1, String(writes ? 3 : i))
      if (i === 2 && mine === SHOW.turns + 14) {
        if (asks) say(s, 'clack', 2, me.at, 1, 'asks')
        r.told ||= s.tick
      }
    })
    if (t > SHOW.up + 3 * SHOW.next + 10 + Number(!r.seen) * SHOW.asks) {
      r.show = null
      down()
    }
    return
  }
  down()
  // He rolls and slides already: they come to where he will sit.
  if (s.fall && at[1] < F + 2.4 && v[1] < 3) return nose(r, s, w, me, at)
  me.inside = false
  // Up to the deck they do not follow him: they watch him go.
  if (r.shot) return void (me.to = [176, Math.min(at[1] - 1, F + 16), -140.4])
  const way = s.fall ? heading(s.fall) : fast > 3 ? ([v[0] / fast, 0, v[2] / fast] as const) : ([Math.cos(c.yaw), 0, -Math.sin(c.yaw)] as const)
  const right: V3 = [-way[2], 0, way[0]]
  const high = at[1] - F
  const up = r.go && (high > 3.5 || s.held)
  if (!up && apart(me, at)) return
  // Beside him in the air, a little ahead; on the ground farther off, low, out of his way.
  // From the third evening on they come to him, if that is what the third wants to see.
  // Behind the cannon, seen from where one looks at it; and not through the picture on their way there.
  const before = (me.at[0] - at[0]) * right[0] + (me.at[2] - at[2]) * right[2] > -4
  const [ahead, aside] = s.held === cannon.id ? (before ? [21, -7] : [7, -9]) : up ? (me.brave && !r.seen && !r.go?.n.jury ? (r.round > 1 ? [1, 0] : [7, 2.6]) : [14, 9.5]) : [20, 13]
  me.to = [at[0] + way[0] * ahead + right[0] * aside, up ? at[1] - 1.2 + Math.max(-3, Math.min(3, v[1] * 0.25)) : F + 3.2, at[2] + way[2] * ahead + right[2] * aside]
}

/** On the ground they keep out of his way, and out of the way of whoever looks after him. True while they do. */
function apart(me: Jury, at: V3): boolean {
  const [dx, dz] = [me.at[0] - at[0], me.at[2] - at[2]], near = Math.hypot(dx, dz) || 1
  if (near > 15) return false
  me.to = [at[0] + (dx / near) * 22, F + 3.2, at[2] + (dz / near) * 22]
  return true
}

/** They come to within `far` metres of him, low down, or as near as they have chosen, and stay on that side of him as long as he is there. */
function nose(r: Evening, s: State, w: World, me: Jury, at: V3, far = 0): void {
  // Anew each time they come, and once more when he lies where he will sit.
  if (!r.stand || r.stand.tick < s.tick - 1 || s.fall?.still === s.tick) r.stand = stand(w, s, me, at, r.letters.filter((l) => l.mode === 'down').map((l) => l.at))
  r.stand.tick = s.tick
  me.inside = r.stand.inside
  me.to = placed(s, r.stand, at, Math.max(far, r.stand.far))
}
/** They are on their way still. */
const comes = (me: Jury): boolean => !!me.leap || Math.hypot(me.at[0] - me.to[0], me.at[1] - me.to[1], me.at[2] - me.to[2]) > 2.5

/** Ticks: the three marks of the evening, how long nobody says anything, and when he turns his round. After the second evening without what he would like to see
 * the first, who likes everything, gives him a push, and he turns it once more. */
export const VERDICT = { first: 62, second: 88, third: 118, turns: 196, push: 250, again: 292, ends: 262, long: 300, late: 356 }
export function verdict(r: Evening, s: State, w: World): void {
  const me = juryOf(s)
  if (!me) return
  const { ducks } = me, at = s.fall?.him.at ?? heart(s.ride as Car)
  const enough = r.total >= r.target
  if (r.phase === 'verdict') {
    nose(r, s, w, me, at)
    // They may have a long way to come.
    if (r.t === VERDICT.first - 1 && r.waits < 150 && comes(me)) return void (r.t--, r.waits++)
    const marks = [10, Math.min(10, Math.floor((10 * r.total) / r.target)), 0]
    ;[VERDICT.first, VERDICT.second, VERDICT.third].forEach((t, i) => {
      if (r.t < t) return
      Object.assign(ducks[i]!, { mark: marks[i], toUp: 1, act: 'sit' })
      if (r.t === t) say(s, 'clack', 3, me.at, 1, String(i))
    })
    if (r.t === VERDICT.second + 6) say(s, 'hush', 1, me.at)
    if (r.t === 1) clearPins(r, s, w, at)
    // He looks at his 0. He turns it round: what he would like to see. Or a 10.
    if (r.t >= VERDICT.turns) {
      if (r.seen) me.back = 10
      ducks[2].toTurn = 1
      if (r.t === VERDICT.turns + 14) say(s, 'clack', r.seen ? 4 : 2, me.at, 1, r.seen ? 'ten' : 'asks')
    }
    const pushed = !r.seen && r.round > 0
    if (pushed && r.t >= VERDICT.push) {
      if (r.t === VERDICT.push) {
        Object.assign(ducks[0], { hopV: 4.4 })
        Object.assign(ducks[2], { hopV: 2.6 })
        me.swayV += 0.02
        say(s, 'whack', 3, me.at, 0.6)
      }
      ducks[2].toTurn = Number(r.t >= VERDICT.again)
      if (r.t >= VERDICT.again) me.back = 10
      if (r.t === VERDICT.again + 14) say(s, 'clack', 4, me.at, 1, 'ten')
    }
    if (r.t < (pushed ? VERDICT.late : VERDICT.ends)) return
    if (pushed) r.seen = true
    if (enough && r.seen) return void won(r, s)
    if (r.t < VERDICT.long) return
    Object.assign(r, { phase: 'back', t: 0 })
    say(s, 'sun', 3, me.at)
  } else if (r.phase === 'back') {
    // Down on the sea, and everything in the lot hops with it.
    const threw = THROWS.find((h) => h.from === r.t)
    if (threw) {
      say(s, 'boing', 3, me.at, 0.9 * threw.flat, 'sun')
      for (const l of r.letters) if (l.mode === 'down') l.v = [l.v[0], 11 * threw.flat, l.v[2]]
      for (const d of ducks) d.hopV = 5 * threw.flat
    }
    if (r.t === 50) for (const d of ducks) Object.assign(d, { toUp: 0, toTurn: 0 })
    if (r.t < BACK) return
    r.round++
    Object.assign(r, { phase: 'play', t: 0, left: longOf(r.round), over: 0, total: 0, target: targetOf(r.level, r.round), last: null })
    comeUp(r, s)
    setUp(r, s)
    me.back = null
  } else if (r.phase === 'won') bounce(r, s, me)
}

/** The beat, in ticks, and how high the car goes on each: the last time it does not come down. */
const BEAT = 27, HOPS = [5, 6.4, 7.6, 9.5, 11.5, 15, 60]
function won(r: Evening, s: State): void {
  Object.assign(r, { phase: 'won', t: 0, floor: s.ride.at[1] })
  say(s, 'won', 5, s.ride.at)
  if (s.fall) return
  // He gets out for this one.
  const c = s.ride as Car, f = frameOf(c)
  throwOut(s, c, [0, 0, 0], { at: c.at, n: [0, 1, 0], hard: 0, floor: c.floor })
  s.moments.pop()
  s.fall!.him.v = [f.z[0] * -4.5, 6.5, f.z[2] * -4.5]
}

/** Everything bounces to the beat, the car highest, and out of the picture. They all look up. It does not come down. */
function bounce(r: Evening, s: State, me: Jury): void {
  const c = s.ride as Car, k = Math.floor(r.t / BEAT), first = r.t % BEAT === 0
  if (s.fall && s.fall.still <= s.tick) s.fall.up = Math.max(s.fall.up, s.tick + 60)
  if (first && k < HOPS.length + 1) {
    me.ducks.forEach((d, i) => Object.assign(d, { hopV: 3.6 + 0.5 * ((k + i) % 3) }))
    for (const l of r.letters) if (l.mode === 'down') l.v = [0, 6 + ((k * 7) % 5), 0]
    say(s, 'beat', 2, c.at, Math.min(1, k / 6))
  }
  // It is on the beat, whatever it weighs: up and down in one, two, then three of them.
  if (r.t === 0) return
  const at = HOPS_AT.findIndex((t) => r.t < t)
  const i = at < 0 ? HOPS.length - 1 : at - 1
  if (i < 0) return
  const t = r.t - HOPS_AT[i]!
  if (t === 0) say(s, 'trampoline', 3, c.at, Math.min(1, (i + 2) / 7), 'flips.floor')
  const last = i === HOPS.length - 1
  const long = last ? Infinity : HOPS_AT[i + 1]! - HOPS_AT[i]!
  const y = last ? t * 0.85 + t * t * 0.004 : 4 * HOPS[i]! * (t / long) * (1 - t / long)
  const floor = r.floor
  Object.assign(c, { at: [c.at[0], floor + y, c.at[2]], v: 0, side: 0, vy: 0, air: 20, spin: [0, 0, 0], roll: 0, pitch: last || i % 2 ? (t / (last ? 40 : long)) * TAU : 0 })
  const up = r.t - GONE
  if (up === 0) {
    say(s, 'lookUp', 2, me.at)
    s.act = { kind: 'lookUp', tick: s.tick }
  }
  if (up > 0) me.gaze = Math.min(1, me.gaze + 0.05) * (up > YANK + 50 ? 0.9 : 1)
  // It does not come down. But he still has his belt on.
  if (up === YANK) r.seat = s.fall?.him.at[1] ?? null
  if (up === YANK) say(s, 'yank', 5, s.fall?.him.at ?? me.at)
  if (up >= YANK && s.fall) {
    const { him } = s.fall
    him.v = [0, him.v[1] + 1.6, 0]
    him.at = [him.at[0], him.at[1] + him.v[1] / 60, him.at[2]]
    if (up === YANK) s.act = null
  }
  if (up === YANK + 66) Object.assign(me.ducks[0], { mark: 10, toUp: 0 })
  if (up === YANK + 84) {
    Object.assign(me.ducks[0], { up: 0, toUp: 1 })
    say(s, 'clack', 3, me.at, 1, '0')
  }
}
const HOPS_AT = [0, 1, 2, 4, 6, 9, 12].map((b) => b * BEAT + BEAT)
/** The car is out of the picture; and so many ticks later his belt is at its end. */
export const GONE = HOPS_AT[HOPS_AT.length - 1]! + 74
export const YANK = 150
/** Seconds from the third ten until the picture is over. */
export const LINGER = (GONE + YANK + 150) / 60

/** When nobody plays: he sits in the cannon, the third looks at his 0, and the car does not come down. */
export const hushed = (r: Evening, s: State): boolean => s.held === 'flips.cannon'
  || (r.phase === 'verdict' && r.t > VERDICT.second + 6 && r.t < (r.seen ? VERDICT.turns + 14 : VERDICT.ends))
  || (r.phase === 'won' && r.t > GONE - 20 && r.t < GONE + YANK)

/** As in an alley: the pins round him sink into the floor, so that there is room for this. They stand again when he is off, or next evening. */
export function clearPins(r: Evening, s: State, w: World, at: V3): void {
  w.loose.forEach(({ kind, at: home, q }, i) => {
    if (kind !== BIGPIN) return
    let l = s.loose.find((o) => o.i === i)
    const p = l?.at ?? home
    if (Math.hypot(p[0] - at[0], p[2] - at[2]) > 26) return
    if (!l) s.loose.push(l = { i, at: home, q, v: [0, 0, 0], w: [0, 0, 0], quiet: 99 })
    if (!r.pins.includes(i)) r.pins.push(i)
    r.sinks.push(i)
  })
}
/** Up through the floor again, each in its place, as soon as he is not in the way. */
function comeUp(r: Evening, s: State): void {
  const me = s.cast[pinsActor.id] as PinsState
  for (const i of r.sinks) me.hit[i] = s.tick
  me.last = s.tick - 380
  r.sinks = []
}
/** They go down, and as soon as he drives off they come up again. */
export function sink(r: Evening, s: State): void {
  const [x, , z] = s.ride.at
  if (r.phase === 'play' && !s.fall && !r.show && Math.hypot(x - PINS.x - 6, z - PINS.z) > 17) return comeUp(r, s)
  // Nobody hops home meanwhile.
  ;(s.cast[pinsActor.id] as PinsState).last = s.tick
  for (const l of s.loose) if (r.sinks.includes(l.i) && l.at[1] > F - 12) Object.assign(l, { at: [l.at[0], l.at[1] - 0.16, l.at[2]], v: [0, 0, 0], w: [0, 0, 0], quiet: 99 })
}
