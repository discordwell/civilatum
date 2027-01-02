import { heightAt } from '../solid'
import type { Eye, Fall, Hang, State, V3, World } from '../types'
import { spills } from './compose'
import { fit, lastSeen } from './lent'
import { covered, past, sightOf } from './sight'
import { DT, clamp, wrap } from './tuning'
import { faceAt, HANG, middleOf } from './hang'
import { FALLS, lastLook, turned } from './level'
import { around, round, type Round } from './round'
import { cheeseOf } from './skid'
import { calm as unseeking, seeks, type Seeking } from './seeks'
import { headway, untilDown } from './splat'
import { along } from './turns'
import { waterAt } from './water'

// The eye when he and his cheese have parted, or are about to. While he hangs by his paws (ride/hang.ts) it is right beside him, a little below, with everything he
// could fall into behind him. When he falls it stays where it was, turns after him and closes on him, and there it stays until he has got up and turned to his wheel: he sits there and looks at whoever
// has seen it. When he falls far it dives after him and looks down past his face at what is coming, and for the last moment it is quite near. It wraps the eye behind him (ride/eye.ts), which goes on by itself all the time, and gives back to it softly.

interface Show {
  tick: number
  eye: Eye
  /** 0 the eye behind him, 1 this one. */
  k: number
  from: Eye
  /** Which fall it looks at, where it was then, and how it now stands to him once it goes after him. */
  fall: number
  held: V3
  off: V3 | null
  /** How much of the way from him to there is free: it comes nearer quickly and goes back at leisure, and jumps neither way. */
  free: number
  /** Ticks for which he has been hidden from there; and whether it has given him back for that. */
  hid: number
  lost?: boolean
  /** Where he was when it last looked. */
  him?: V3
  /** Where it was when it began to give him back; and how far round him his own is, if the straight way there goes through him. */
  gives?: Eye | null
  round?: Round | null
  /** To him it does not go, it is there. */
  cuts?: boolean
  /** While he hangs there: where it is, and the last tick of it. When he is up again it goes from there round him and back behind him, and not through his cheese. */
  hung?: { eye: Eye; tick: number; /** How far it and what it looked at were then from what the eye behind him saw: he rolls on, and it may be towards it. */ off?: { up: number; aim: V3; round: Round } }
  /** Whether one sees him in a fall, and from where else one would. */
  seeks?: Seeking
  /** The tick at which it came out of a dive. */
  dove?: number
  /** It goes to him round him: from the other side of him. */
  goes?: Round
}
const shows = new WeakMap<State, Show>()
/** Metres in the third of a second in which it is beside him who hangs there. */
const RACES = 4.5
/** So many metres between two looks he does not fall. */
const ELSEWHERE = 12, /** And where the lens stands level, if he falls there. */ SET = 4
const T = {
  /** Seconds to him and back. */
  there: 0.3,
  back: 1.1,
  round: 0.8,
  wide: 1.02,
  /** From here on, metres, it goes after him; so many metres behind him and above it is then, and for the last half second. */
  dives: 6,
  after: [2.1, 4.5],
  close: [1.6, 2.9],
  last: 0.5,
  /** Before he falls far it is never nearer to him than this; and it does not let him get farther away than that. */
  room: 4.2,
  leash: 7.5,
  /** His wheel comes down beside him, and must not lie before his face: so far round him from it, in radians, as long as it is so near to him; and so fast it goes there. */
  clear: 0.95,
  beside: 3.4,
  rounds: 1.5,
  /** And where the lens stands level no farther round than that, 81 degrees: when he runs for it and heaves it up, he looks at it, and from beyond there one sees his back (two art directors, 2027-01-02). It has until then for it. */
  cheek: 1.42,
  /** And there no nearer than that, for he heaves it up and it stands before him; from when he is up it goes there as fast as it has to. */
  arms: 1.28,
  /** From his soles to his ears he is so many metres, lying or sitting, and takes so much of the height; but no lens is narrower than this. */
  tall: 1.6,
  fills: 0.45,
  narrow: 0.36,
  /** Ticks until it turns after him as fast as it can: it does not begin with a jerk. */
  turns: 10,
  /** So long he may be behind something, in ticks. */
  waits: 5,
} as const
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const mix3 = (a: V3, b: V3, u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
const smooth = (u: number): number => u * u * (3 - 2 * u)
const between = (a: Eye, b: Eye, u: number): Eye => ({ ...b, at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: mix3(a.up, b.up, u), wide: mix(a.wide, b.wide, u) })
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

/** Beside him, over nothing. He is a little to the wall's side of the middle, and the depth has the rest of the picture. */
function beside(s: State, h: Hang, shape: number): Eye {
  const him = middleOf(h, s.tick)
  const at = h.seen
  // Up again it goes up with him a little.
  const up = h.phase === 'pulls' ? smooth(clamp((s.tick - h.since) / HANG.pulls)) : 0
  const face: V3 = [him[0], him[1] + 0.6, him[2]]
  const l = Math.hypot(face[0] - at[0], face[2] - at[2]) || 1
  const aside = 0.45
  const aim: V3 = [face[0] + h.out[0] * aside, mix(face[1] + 0.1, h.edge[1] + 1.6, up), face[2] + h.out[1] * aside]
  return { at: [at[0], at[1] + 0.9 * up, at[2]], aim, up: [0, 1, 0], wide: fit(T.wide * clamp(3.8 / l, 0.8, 1.12), shape), on: face }
}

const floorOf = (w: World, [x, y, z]: V3): number => Math.max(w.solid.under(x, y + 0.3, z)?.y ?? -1e3, waterAt(w, x, z) ?? -1e3)

/** Where the horizon stays (level.ts) it waits for him over the grass, and not in it: up in no time, and when he lies there down to that again, for his face is best from as low as he sits. */
function overGrass(w: World, f: Fall, s: State, [x, y, z]: V3, dt: number): V3 {
  // Under a house the land has a hole, and its height there is no number: whoever had fallen off the roof lay in a black picture (2027-01-01).
  const land = heightAt(w.land, x, z), floor = Math.max(w.solid.under(x, y + 1, z)?.y ?? -Infinity, land === land ? land : -Infinity)
  if (floor === -Infinity) return [x, y, z]
  // And never under him: he may lie on a stone four metres over that grass, and then one had looked up at the underside of his cheese (the cairn, 2027-01-01).
  const to = Math.max(floor + w.map.level!.grass(w, x, z) + FALLS.over, f.him.at[1] + FALLS.over * 0.8)
  return to > y ? [x, mix(y, to, 1 - Math.exp(-dt * 12)), z] : f.still <= s.tick ? [x, mix(y, to, 1 - Math.exp(-dt * 2.2)), z] : [x, y, z]
}
/** From where it was; or, when it is a long way down, after him. */
function after(c: Show, w: World, s: State, f: Fall, shape: number, own: Eye, dt: number): Eye {
  const him = f.him.at
  const floor = floorOf(w, him)
  const left = f.still <= s.tick ? 0 : untilDown(him, f.him.v, floor)
  const down = c.held[1] - him[1]
  if (!c.off && f.still > s.tick && !f.wet && f.from.at[1] - him[1] > T.dives * 0.5 && down > T.dives && him[1] - floor > 2) c.off = sub(c.eye.at, him)
  // It had gone down after him and was right over him, and there it had stayed: the last picture of every deep fall was a helmet from above, and no face (2027-01-02). As he lies there it goes out beside him and down, as far as it waits for everybody else.
  if (w.map.level && c.off && f.still <= s.tick) Object.assign(c, { held: c.eye.at, off: null, free: 1, dove: s.tick })
  if (w.map.level && !c.off && !f.wet) {
    const to = seeks(w, s, f, (c.seeks ??= unseeking()), c.held, dt / DT)
    // A cut, and from its first picture on all of it is in there.
    if (to) return (c.held = to), { at: to, ...spills(to, s, f, cheeseOf(s, f).at, shape, FALLS.fills, FALLS.eyes, FALLS.wide), up: [0, 1, 0], on: him }
  }
  // He tumbles towards it, and it had come close to see his face: it gives way, or it would have to whirl round after him.
  const level = !!w.map.level, room = level ? FALLS.near : T.room
  const [x, z] = [c.held[0] - him[0], c.held[2] - him[2]], away = Math.hypot(x, z)
  if (!c.off && (away < room || away > T.leash) && away > 0.1) {
    const k = 1 + (clamp(away, room, T.leash) / away - 1) * (1 - Math.exp(-dt * (level ? 14 : 7))), to: V3 = [him[0] + x * k, c.held[1], him[2] + z * k]
    if (sightOf(w, s)(him, to) === 1 && floorOf(w, [to[0], to[1] + 1, to[2]]) < to[1] - 0.5) c.held = to
  }
  // Out from behind his wheel.
  const it = cheeseOf(s, f).at, [hx, hz] = [c.held[0] - him[0], c.held[2] - him[2]], [ix, iz] = [it[0] - him[0], it[2] - him[2]]
  // (As long as he tumbles his face is turned to where it stands: round to his cheek it goes when he has landed.)
  const lies = Math.hypot(ix, iz), lands = level && f.still <= s.tick
  if (!c.off && lies > (level ? 0.5 : 0.2) && (level || lies < T.beside)) {
    const off = wrap(Math.atan2(hz, hx) - Math.atan2(iz, ix)), near = lies < T.beside ? (lands ? T.arms : T.clear) - Math.abs(off) : 0, miss = near > 0 ? near : lands ? Math.min(0, T.cheek - Math.abs(off)) : 0
    if (miss) {
      const by = (Math.sign(off) || 1) * clamp(miss, -FALLS.round * dt, (level && s.tick < f.up ? FALLS.turns * 0.7 : T.rounds) * dt), [n, m] = [Math.sin(by), Math.cos(by)], to: V3 = [him[0] + hx * m - hz * n, c.held[1], him[2] + hx * n + hz * m]
      if (sightOf(w, s)(him, to) === 1 && floorOf(w, [to[0], to[1] + 1, to[2]]) < to[1] - 0.5) c.held = to
    }
  }
  if (level && !c.off) c.held = overGrass(w, f, s, c.held, dt)
  let at = c.held
  let near = 0
  if (c.off) {
    near = clamp(1 - (left - 0.15) / T.last)
    const [a, b] = [along(headway(f)), smooth(near)]
    const [behind, over] = [mix(T.after[0], T.close[0], b), mix(T.after[1], T.close[1], b)]
    // Where his feet are, so that he looks at it: off an edge that is out over it, and not in the wall he falls along.
    const to: V3 = [-a[0] * behind, over, -a[2] * behind]
    c.off = mix3(c.off, to, 1 - Math.exp(-dt * mix(3.2, 8, b)))
    at = add(him, c.off)
    at = [at[0], Math.max(at[1], floorOf(w, [at[0], at[1] + 2, at[2]]) + 1), at[2]]
    // Something solid is there: on this side of it.
    const free = sightOf(w, s)(him, at)
    const room = free < 1 ? Math.max(0.3, free - 0.12) : 1
    c.free = room < c.free ? Math.max(room, c.free - 5 * dt) : Math.min(room, c.free + 1.5 * dt)
    at = mix3(him, at, c.free)
  }
  // It turns after him a little late, and sooner the nearer it is.
  const begins = clamp((s.tick - f.tick) / T.turns)
  // Where the lens stands level his eyes have their place in the picture, and it looks a little to where his cheese has gone; held upright there is no room for that, and he had been cut off at its side.
  const all = level && !c.off ? spills(at, s, f, it, shape, FALLS.fills, FALLS.eyes, FALLS.wide) : null, looks: V3 = all?.aim ?? [him[0], him[1] + (c.off ? 0.1 : 0.2), him[2]]
  const goes = mix3(c.eye.aim, looks, 1 - Math.exp(-dt * (c.off ? 22 : 15) * begins))
  const aim = level && !c.off ? add(at, turned(sub(c.eye.aim, c.eye.at), sub(goes, at), FALLS.turns * (s.tick - (c.dove ?? -1e6) < FALLS.rights ? 2.6 : 1) * dt)) : goes
  const far = Math.hypot(...sub(him, at))
  const wide = all?.wide ?? fit(c.off ? mix(0.95, 0.8, near) : clamp(2 * Math.atan(T.tall / T.fills / 2 / Math.max(far, 1)), T.narrow, own.wide), shape)
  const up: V3 = c.off ? mix3([0, 1, 0], along(headway(f)), clamp((at[1] - him[1]) / far) ** 2 * 0.8) : mix3(c.eye.up, [0, 1, 0], 1 - Math.exp(-dt * 7))
  // However fast he goes, all of him stays in it: it closes no more than it has turned after him.
  // (Where the lens stands level it does not look right at him but at all of it.)
  const [a, h] = [sub(aim, at), sub(all?.aim ?? him, at)], off = Math.acos(clamp((a[0] * h[0] + a[1] * h[1] + a[2] * h[2]) / (Math.hypot(...a) * Math.hypot(...h) || 1), -1, 1))
  return { at, aim, up, wide: Math.max(mix(c.eye.wide, wide, 1 - Math.exp(-dt * (!all ? 5 : wide > c.eye.wide ? FALLS.back[0] : FALLS.back[1]))), all ? Math.min(FALLS.opens, all.wide * 0.8 + 2 * off) : Math.min(own.wide, 2 * (off + (T.tall * 0.6) / Math.max(far, 1)))), on: him }
}

/** It has gone down after him, and is not back yet. */
const dives = (s: State): boolean => !!shows.get(s)?.off && !!falls(s)

/** From where one saw him last. Has somebody set him down somewhere else since then, in the air over there, it is there too, just as it stood to him: it had looked for him for half a second (2027-01-01). */
function stood(w: World, s: State, him: V3): Eye | null {
  const last = lastLook(s)
  if (!last) return null
  const by = sub(him, last.him), { eye } = last
  if (Math.hypot(...by) < SET) return eye
  const at = add(eye.at, by)
  return sightOf(w, s)(him, at) === 1 ? { ...eye, at, aim: add(eye.aim, by) } : null
}

/** Nobody else lends an eye now: there is only one place to look from while he hangs, falls far, or has just pulled himself up. */
export const alone = (s: State): boolean => !!s.hang || dives(s) || !!shows.get(s)?.hung

/** But it is only the dive, and no more than that: a cut that a place has set for just such a fall goes before it. */
export const onlyDives = (s: State): boolean => !s.hang && !shows.get(s)?.hung && dives(s)

/** Whether it is for this eye at all: not when somebody else has him, nor when he is only shot out of a cannon. */
const falls = (s: State): Fall | null => (s.fall && s.ride.kind === 'wheel' && !s.held && !s.fall.shot && !s.fall.caught ? s.fall : null)

export function shown(w: World, s: State, own: Eye, shape: number, calm: boolean): Eye {
  const f = falls(s)
  let c = shows.get(s)
  // Somebody has set him down somewhere else in the middle of his fall, out of the water and up on the road again: it is there at once, and does not fly after him through the hill.
  const now = f?.him.at ?? s.ride.at
  if (c?.him && s.tick - c.tick < 9 && Math.hypot(...sub(now, c.him)) > ELSEWHERE) shows.delete(s), (c = undefined)
  if (c) c.him = now
  const gone = c ? s.tick - c.tick : Infinity
  if (!c || gone < 0 || gone > 90) {
    if (!s.hang && !f) return own
    // Where the lens stands level it stays just where it was when he fell: what `own` is from then on looks at him in another way.
    const from = (w.map.level && stood(w, s, now)) || own
    shows.set(s, { tick: s.tick, eye: from, k: 0, from, fall: -1, held: from.at, off: null, free: 1, hid: 0 })
    // (That too, and not his own: for a third of a second it had cut to that, while he tipped over the edge, and then to his face.)
    if (!f) return from
    c = shows.get(s)!
  }
  if (gone === 0) return c.eye
  // In the first picture of it no time has gone by yet: or all that goes softly would be over in it.
  const ticks = gone < 0 || gone > 90 ? 1 : gone, dt = ticks * DT
  c.tick = s.tick
  if (s.hang) {
    const eye = beside(s, s.hang, shape), him = faceAt(s.hang)
    // He had only just fallen, and hangs there now: it sets out from where it is.
    if (!c.hung) c.k = 0
    if (c.k === 0) {
      // (What was shown, that is, and not what somebody had asked for.)
      c.from = (w.map.level && lastLook(s)?.eye) || lastSeen(s) || c.from
      c.goes = round(w, s, him, c.from.at, eye.at, true)
    }
    // Down later than across: so it goes over the edge and not through it.
    const way = (u: number): V3 => {
      const [x, , z] = around(eye.at, him, 0, c.goes!, 1 - u)
      return [x, mix(c.from.at[1], eye.at[1], u * u), z]
    }
    // With a wall in between it goes through nothing: it waits until he has it, and is there.
    // (Nor does it race there over a long way, where the lens stands level: that was no cut and no move.)
    if (c.k === 0) c.cuts = calm || (!!w.map.level && Math.hypot(...sub(c.from.at, eye.at)) > RACES) || [0.25, 0.5, 0.75, 1].some((u) => past(sightOf(w, s), way(u - 0.25), way(u)) < 1)
    if (c.cuts && s.hang.phase === 'over') return (c.eye = c.from)
    c.k = c.cuts ? 1 : Math.min(1, c.k + dt / (T.there + 0.05 * Math.abs(c.goes!.turn)))
    const u = smooth(c.k)
    c.eye = { ...between(c.from, eye, u), at: way(u) }
    c.hung = { eye: c.eye, tick: s.tick }
    return c.eye
  }
  if (f && c.fall !== f.from.at[0] + f.from.at[2]) Object.assign(c, { fall: f.from.at[0] + f.from.at[2], held: c.eye.at, off: null, free: 1, hid: 0, k: 1, hung: undefined, lost: false, seeks: undefined, dove: undefined })
  // It stays until he is up and runs, for he has something to say about it (hero/fall.ts); with something in between it gives him back at once.
  const stays = f && (s.tick < f.up || (w.map.level && s.tick < f.on - FALLS.hops)) && !c.lost
  if (stays && c.k > 0) {
    c.gives = null
    c.eye = after(c, w, s, f, shape, own, dt)
    c.hid = covered(sightOf(w, s), f.him.at, c.eye.at) ? c.hid + ticks : 0
    if (c.hid <= T.waits) return c.eye
    // And not again in this fall, or it would go to and fro.
    c.lost = true
  }
  if (c.hung) {
    const u = 1 - smooth(clamp((s.tick - c.hung.tick) * DT / T.round))
    if (calm || u <= 0) return void shows.delete(s), own
    // Up before it goes round, or the edge he hung from would come before him.
    const him = s.ride.at, { up, aim, round: r } = (c.hung.off ??= { up: c.hung.eye.at[1] - own.at[1], aim: sub(c.hung.eye.aim, own.aim), round: round(w, s, him, c.hung.eye.at, own.at, true) })
    return (c.eye = { ...between(own, c.hung.eye, u), aim: add(own.aim, [aim[0] * u, aim[1] * u, aim[2] * u]), at: around(own.at, him, up * u * u, r, u) })
  }
  c.k = calm ? 0 : Math.max(0, c.k - dt / (c.hid > T.waits ? T.there : T.back))
  c.from = own
  if (c.k <= 0) return void shows.delete(s), own
  const him = f ? f.him.at : s.ride.at
  if (!c.gives) Object.assign(c, { gives: c.eye, round: round(w, s, him, c.eye.at, own.at) })
  const k = smooth(c.k), eye = between(own, c.gives!, k)
  return (c.eye = c.round ? { ...eye, at: around(own.at, him, c.gives!.at[1] - own.at[1], c.round, k) } : eye)
}
