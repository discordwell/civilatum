import { add, atIn, box, clamp, hex, mul, Sink, stamp, turned, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, lathe, puff, sides, white } from '../../../roll/props/kit'
import { driverSeat, stationWagon } from '../../../roll/props/family'
import { carWheels } from '../../../roll/props/road'
import { kid, mom } from '../../cast'
import { bearing, lives } from '../../cast/craft/alive'
import { pup } from '../../cast/figures/pup'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type Shot, type Site, type State, type World } from '../../types'
import { calls, offThem, onLine, triumphs } from './line'
import { hollow } from '../../isle/lines/soft'
import { filmed, films, glories, glory, GLORY, type Film } from './film'
import { onLoop, roomy, trackOf, type Track } from './loop'
import { lasts } from '../../isle/word'
import { says, speech, tell, type Line } from './speak'
import { meets } from '../../isle/lines/hop'
import { frameOf, inCar, leant, load, MATTRESS, onTop, PILES, slidAt, SLIDES_HIGH, tilted, TOP, unpacked, type Pile } from './tower'

// The family is still looking for the exit. Their wagon goes round and round past the filling station, the tower on its roof.
// The dog drives, Mom has the map, the kid waves. Whoever jumps from the canopy lands on the mattress. Whoever stands in their
// way is honked at, talked about, and then the dog backs up and drives round him.

const PACE = { road: 7, bend: 4.4, pump: 3, gains: 2.6, brakes: 6, back: 2.6 }
const DT = 1 / 60

/** Somebody is in its way: its middle stops so far from him; the dog waits so many ticks, backs up until there is so much room, and drives round him with its
 * own middle so far from his. `wide`: this near to its line he is in its way; `sees`: from so far. */
const WAY = { sees: 26, stops: 7.2, waits: 270, room: 11, clears: 3.7, wide: 2.8 }

export interface FamilyMe {
  /** Metres along the loop, and how fast. */
  along: number
  v: number
  /** Where that is; the way it looks; how fast it turns to the left. */
  at: V3
  yaw: number
  pitch: number
  turn: number
  /** The tower's lean to its right, and how fast; the car's own. */
  lean: number
  leanV: number
  roll: number
  /** How the road bends a little further on. */
  ahead: number
  /** Metres to its left of its line, and how fast: because somebody looked away from the road, or drives round him. */
  off: number
  offV: number
  /** For how many ticks he has been in its way; so far to the left of its line it goes past him (0: it waits), and backs up so many metres first. */
  held: number
  round: number
  backs: number
  /** And one looks at the two of them from there: metres ahead of him and to his right, as the road ran; null where something is in the way. */
  film: Film | null
  /** How much higher it is than its line: beside the road there is sand. */
  up: number
  /** Ticks at which somebody squeaked, bumped, landed on it, and took the hat; 0 for never. */
  heard: number
  bumped: number
  landed: number
  /** He is on it: for how many ticks, or for how many he has not been. */
  on: number
  away: number
  /** What Mom and the kid are saying; which of their talks comes next, and the tick at which its second line is due. */
  mom: Line | null
  kid: Line | null
  talk: number
  due: number
  answer: string
  /** The tick at which he found the glasses, and from where one looks at that (film.ts). */
  glad: number
  view: number
  /** For how many ticks they have stood where somebody wants to get off. */
  stood: number
  /** The ticks at which a suitcase came loose (tower.ts). */
  lost: number[]
  /** The tick at which the kid squeaks back; and for how long nobody has been near. */
  echo: number
  alone: number
}

/** What one hears of them as one rolls beside: one of these a while, in turn. */
const TALKS: readonly (readonly [who: 'kid' | 'mom', text: string, answer: string])[] = [
  ['kid', 'Are we there yet?', 'Left in three. Two.'], ['kid', "Where's Grandma?", 'On the roof, dear.'], ['kid', 'Is this it?', "It's the scenic route."],
  ['mom', "There's a church on the left.", 'There was a church on the left.'], ['kid', 'I need to go.', 'You went.'],
]
/** With the glasses on he is who he is. Nobody has ever been surprised at that. */
const DAD: (typeof TALKS)[number] = ['kid', 'Are we there yet?', 'Ask your father.']
/** And in the middle of the road he is too. */
const LOOK: (typeof TALKS)[number] = ['kid', "Look, it's Dad.", "He'll catch up, dear."]
const FOUND: (typeof TALKS)[number] = ['kid', 'Hi, Dad.', 'Eyes on the road, dear.']
/** Something has come off the roof. */
const LOST: (typeof TALKS)[number] = ['kid', 'Was that Dad?', 'Dad has glasses, dear.']
/** They are right before it, and do not know it either. */
const TREE_HOUSE: (typeof TALKS)[number] = ['kid', "That's my tree house!", 'They all look like that, dear.']

export const family: Actor<FamilyMe> = {
  id: 'family', at: [-196, 12, -140], wakes: 170, seen: 330, traffic: true,
  begin: () => ({ along: 150, v: PACE.road, at: [-196, 12, -114], yaw: 0, pitch: 0, turn: 0, lean: 0, leanV: 0, roll: 0, ahead: 0, off: 0, offV: 0, held: 0, round: 0, backs: 0, film: null, up: 0,
    heard: 0, bumped: 0, landed: 0, on: 0, away: 1e6, mom: null, kid: null, talk: 0, due: 0, answer: '', glad: 0, view: -1, stood: 0, lost: [], echo: 0, alone: 0 }),
  step(me, s, w) {
    const t = trackOf(w)
    const i = Math.floor(me.along / t.step) % t.n
    const ahead = (m: number): number => t.bend[(Math.floor((me.along + m) / t.step) + t.n) % t.n]!
    // How fast: slow in bends, slower at the pump, which the dog has to look at.
    let want = PACE.road
    for (const m of [0, 3, 6, 9]) want = Math.min(want, Math.max(PACE.bend, Math.sqrt(3.2 / Math.max(0.01, Math.abs(ahead(m))))))
    me.ahead = ahead(9)
    const atPump = me.along > 3 && me.along < 24
    if (atPump) want = Math.min(want, PACE.pump)
    // Whoever does not touch the ground needs them somewhere (line.ts).
    const call = calls(me, s, t)
    if (call) {
      const most = Math.max(PACE.bend, Math.sqrt((me.on ? 5.2 : 12) / Math.max(0.01, Math.abs(call.want < 0 ? ahead(-6) : me.ahead))))
      want = clamp(call.want, -most, most)
    }
    if (call && call.want < 0 && s.tick % 34 === 0) say(s, 'backs', 1, me.at)
    me.stood = call?.there && me.on ? me.stood + 1 : call?.what === 'tree' && me.stood > 720 && me.stood < 1000 ? me.stood + 1 : 0
    if (call?.there && call.what === 'tree' && me.stood === 1) begins(me, s, TREE_HOUSE)
    want = passes(me, s, w, t, want)
    if (s.tick - me.bumped < 50 && me.bumped) want = Math.min(want, 1.2)
    const more = clamp((want - me.v) * 2.4, -PACE.brakes, PACE.gains * (call ? 1.5 : 1))
    const was = me.v
    me.v = want < 0 || me.v < 0 ? me.v + more * DT : Math.max(0, me.v + more * DT)
    me.along = (me.along + me.v * DT + t.long) % t.long
    const u = me.along / t.step
    const [j, k] = [Math.floor(u) % t.n, (Math.floor(u) + 1) % t.n]
    const q = u - Math.floor(u)
    const mix = (arr: Float32Array): number => arr[j]! + (arr[k]! - arr[j]!) * q
    const line = t.yaw[j]! + Math.atan2(Math.sin(t.yaw[k]! - t.yaw[j]!), Math.cos(t.yaw[k]! - t.yaw[j]!)) * q
    // Somebody squeaks, the dog looks, and the car goes where the dog looks.
    const looks = me.heard && s.tick - me.heard < 80 ? sideOf(me, s) * 1.5 : 0
    const most = Math.max(call ? 1.6 : 0, me.v) * 0.72
    const offWas = me.offV
    me.offV += (clamp(((me.backs > 0 ? me.off : me.round || (call?.off ?? 0)) + looks - me.off) * (call && me.on ? 0.9 : 1.9), -most, most) - me.offV) * 0.13
    me.off += me.offV * DT
    const yaw = line + Math.atan2(me.offV, Math.max(1.6, Math.abs(me.v)))
    me.turn = clamp(Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw)) / DT, -2, 2)
    me.yaw = yaw
    me.pitch = mix(t.pitch) + (was - me.v) * -0.35
    const [x, y, z] = [mix(t.x) - Math.sin(line) * me.off, mix(t.y), mix(t.z) - Math.cos(line) * me.off]
    me.up += ((Math.abs(me.off) > 1.6 ? (w.solid.under(x, y + 1.2, z)?.y ?? y) - y : 0) - me.up) * 0.1
    me.at = [x, y + me.up, z]
    // The tower: it leans out of the bend, swings, and leans to whoever sits on its edge.
    const pull = me.v * t.bend[i]! * me.v + ((me.offV - offWas) / DT) * 0.4
    const side = me.on ? inCar(me, s.ride.at)[2] : 0
    const to = clamp(pull * 0.05 + side * 0.035, -0.3, 0.3) * (me.glad && s.tick - me.glad < GLORY ? 0.15 : 1)
    const stiff = (2 * Math.PI) / 1.4
    me.leanV += ((to - me.lean) * stiff * stiff - 2 * 0.35 * stiff * me.leanV) * DT
    me.lean += me.leanV * DT
    me.roll += (pull * 0.018 + me.lean * 0.12 - me.roll) * 0.12
    rider(me, s)
    if (call?.what === 'tree' && me.on && me.v > 3) loses(me, s)
    else if (me.away > 900 && me.lost?.length) me.lost = []
    chatter(me, s, w)
  },
  // On top of it he sees out over it, but not through what is piled up there; and that goes along with him.
  hides: (me) => (me.on ? [bodies(me)[0]!, ...bodies(me).slice(2, 4)].map((b) => ({ ...b, v: undefined }))
    : [{ shape: 'box', f: at(frameOf(me), [0, 5.2, 0]), half: [4.1, 5.2, 2], floor: 'metal', v: speedOf(me) }]),
  draw(me, s, st, shot, w) { drawFamily(s, me, st, shot, w) },
  body: (me) => bodies(me),
  hit(me, i, hard, s) {
    const r = s.ride
    // All that is soft takes the run out of whoever lands on it, and the mattress most of all.
    const [x, y, z] = inCar(me, r.at)
    const top = i === 1 ? MATTRESS.top : i === 0 ? TOP.top : (PILES[i - 2]?.top ?? 0)
    if (i < 4 && hard > 1.5 && y > top - 0.4) {
      me.leanV += Math.sign(z || 1) * (i === 1 ? 0.25 : 0.4)
      r.v *= i === 1 ? 0.3 : 0.25
      if (r.kind === 'wheel') {
        r.side *= 0.3
        r.help = 40
        r.lean *= 0.4
      }
      if (i === 1) me.landed = s.tick
      return say(s, 'flump', i === 1 ? 3 : 1, r.at, Math.min(1, hard / 9))
    }
    if (i < 4 || hard < 1.2 || s.tick - me.bumped < 90) return
    me.bumped = s.tick
    if (x < 0) me.kid = tell('kid', me.kid, s, me.at, 'AGAIN.')
    else me.mom = tell('mom', me.mom, s, me.at, 'Left, dear.')
  },
  heard(me, s) {
    me.heard = s.tick
    me.echo = s.tick + 26
    me.mom = tell('mom', me.mom, s, me.at, 'Mhm.')
  },
}

/** While they drive with him one suitcase after the other slides over the mattress: he hops, or it trips him up. */
const LOOSE = [120, 330]
function loses(me: FamilyMe, s: State): void {
  const lost = me.lost ??= []
  if (lost.length < LOOSE.length && me.on >= LOOSE[lost.length]!) {
    lost.push(s.tick)
    say(s, 'clunk', 1, me.at)
    if (lost.length === 1 && !s.found.includes('dad')) begins(me, s, LOST)
  }
  const k = lost.length - 1, t = s.tick - (lost[k] ?? -1e6), now = slidAt(k, t), was = slidAt(k, t - 1), [x, y, z] = onTop(frameOf(me), s.ride.at)
  if (now && was && was.at[0] > x + 0.6 && now.at[0] <= x + 0.6 && Math.abs(z - now.at[2]) < 1.2 && y > MATTRESS.top - 0.6) meets(s, me.at[1] + MATTRESS.top + SLIDES_HIGH, goesAt(me, s.ride.at))
}

function chatter(me: FamilyMe, s: State, w: World) {
  if (me.echo && s.tick >= me.echo) {
    me.echo = 0
    me.kid = tell('kid', null, s, me.at, 'Eek!', true)
  }
  if (me.on) {
    // It leans: they hang out on the other side and say where to.
    if (Math.abs(me.lean) > 0.13 && me.on % 50 === 0) {
      const second = says(me.kid, s)
      if (second) me.mom = tell('mom', me.mom, s, me.at, me.lean > 0 ? 'OTHER LEFT!' : 'LEFT! LEFT!')
      else me.kid = tell('kid', me.kid, s, me.at, 'LEFT! LEFT!')
    }
    if (!me.glad && s.found.includes('dad')) {
      me.glad = s.tick
      me.view = glories(me, trackOf(w), w)
      say(s, 'toots', 3, me.at)
      begins(me, s, FOUND)
    }
    if (me.due) answers(me, s)
    return
  }
  const [x, , z] = inCar(me, s.ride.at)
  const near = Math.hypot(x, z)
  // Whoever comes back is honked at.
  if (near > 60) me.alone++
  else if (near < 30) {
    if (me.alone > 1200) say(s, 'toots', 2, me.at)
    me.alone = 0
  }
  if (me.held === 24) return begins(me, s, LOOK)
  if (me.due) return answers(me, s)
  if (near >= 24 || me.held || me.film || onLine(s) || s.tick % 30 || says(me.mom, s) || says(me.kid, s) || s.tick - Math.max(me.mom?.tick ?? -1e6, me.kid?.tick ?? -1e6) < 540) return
  begins(me, s, s.hats.includes('dad') && me.talk % 2 === 0 ? DAD : TALKS[me.talk % TALKS.length]!)
  me.talk++
}
function begins(me: FamilyMe, s: State, [who, text, answer]: (typeof TALKS)[number]): void {
  if (who === 'kid') me.mom = null
  me[who] = tell(who, null, s, me.at, text, true)
  me.due = s.tick + lasts(text) + 24
  me.answer = answer
}
function answers(me: FamilyMe, s: State): void {
  if (s.tick < me.due) return
  me.due = 0
  me.mom = tell('mom', null, s, me.at, me.answer, true)
}

/** Its left is 1, its right -1: on which side of the car he is. */
const sideOf = (me: FamilyMe, s: State): number => {
  const [, , z] = inCar(me, s.ride.at)
  return z > 0.5 ? -1 : z < -0.5 ? 1 : 0
}
const speedOf = (me: FamilyMe): V3 => {
  const [c, n] = [Math.cos(me.yaw), Math.sin(me.yaw)]
  return [c * me.v, 0, -n * me.v]
}

/** How fast it wants to go with him about, and how it gets past him. */
function passes(me: FamilyMe, s: State, w: World, t: Track, want: number): number {
  const [x, y, z] = inCar(me, s.ride.at)
  const { ahead, left } = onLoop(t, me.along, s.ride.at[0], s.ride.at[2])
  if (me.on || Math.hypot(x, z) > WAY.sees + 2 || ahead < -6.5) {
    Object.assign(me, { held: 0, round: 0, backs: 0, film: null })
    return want
  }
  if (me.backs > 0) {
    // Beep, beep, beep.
    if (s.tick % 34 === 0) say(s, 'backs', 1, me.at)
    me.backs = Math.max(0, me.backs + me.v * DT)
    return -PACE.back
  }
  // In its way: where it is now, or where it is going to be when it gets there. One sees them come.
  const near = x > 3 && x < 5.4 && Math.abs(z) < 2.2
  const before = ahead > 4 && Math.abs(y) < 3 && Math.abs(left - me.round) < WAY.wide
  if (!me.round && !before) me.film = null
  // Not before he stands: the eye goes along with him, and had rolled right behind a leg of the filling station's roof.
  else if (!me.round && !me.film && Math.abs(s.ride.v) < 0.25 && s.tick % 12 === 0) me.film = filmed(t.yaw[Math.floor((me.along + ahead) / t.step) % t.n]!, s, w)
  if (!near && (!before || ahead > WAY.stops + 1.5 + Math.max(0, me.v) * 1.3)) {
    if (me.held && !me.round) me.held--
    return me.round ? Math.min(want, 4.6) : want
  }
  if (++me.held === 1 || me.held % 170 === 0) say(s, 'toots', 2, me.at)
  if (me.held > WAY.waits) {
    // The eye is behind him to his right: past him on the other side of him it is not in the way, and one sees all of them.
    const first = Math.sin(s.ride.yaw - me.yaw + 0.5) > 0 ? WAY.clears : -WAY.clears
    const off = [left + first, left - first].find((o) => Math.abs(o) < 7 && roomy(w, t, me.along, o))
    me.held = off === undefined ? WAY.waits - 120 : 25
    me.round = off ?? 0
    me.backs = off === undefined ? 0 : clamp(WAY.room - ahead, 0, 5)
  }
  // As fast as he goes, if he goes.
  const his = s.fall ? 0 : s.ride.v * Math.cos(s.ride.yaw - me.yaw)
  return clamp(his + (Math.min(x, ahead) - WAY.stops) * 1.1, 0, want)
}
function rider(me: FamilyMe, s: State): void {
  unpacked(me, s)
  const [x, y, z] = inCar(me, s.ride.at)
  const on = !s.fall && y > 5.5 && y < 14 && Math.abs(x) < 5 && Math.abs(z) < 3.4 && s.ride.air < 60 && !offThem(s)
  if (on) {
    if (!me.on) {
      if (me.away < 7200) me.mom = tell('mom', me.mom, s, me.at, 'There you are. Left.', true)
      else me.kid = tell('kid', me.kid, s, me.at, 'AGAIN.', true)
    }
    me.on++
    me.away = 0
    // When he hops it stays under him, round a bend too.
    if (s.ride.air && s.ride.kind === 'wheel' && onLine(s)) s.ride.carried = goesAt(me, s.ride.at)
    // It takes the run out of whoever comes onto it, and he lies in it as in a boat; the deeper while they drive.
    const drives = me.v > 0.8 && onLine(s), f = frameOf(me), [bx, by, bz] = onTop(f, s.ride.at)
    if ((s.ride.air === 0 ? Math.abs(by - MATTRESS.top) < 0.6 : drives) && Math.abs(bx - MATTRESS.x) < 3.1 && Math.abs(bz - MATTRESS.z) < 2.3) {
      if (me.on < 30 && Math.abs(s.ride.v) > 1.2) s.ride.v *= 0.86
      hollow(s, f, atIn(f, [MATTRESS.x, MATTRESS.top, MATTRESS.z]), me.v > 0.8 && !s.input.jump ? 2.2 : 0.9, drives)
    }
    // Up here one falls off an edge, not over on the spot: that it sways is enough.
    if (s.ride.kind === 'wheel' && s.ride.air === 0) s.ride.help = Math.max(s.ride.help, 4)
  } else {
    me.on = s.ride.air && me.on ? me.on : 0
    me.away++
  }
  // Whoever comes flying over to them on the line comes down on it, and not beside it.
  if (!on && !s.fall && s.ride.air && onLine(s) && me.v < 0.5 && y > MATTRESS.top - 0.5 && Math.abs(x - MATTRESS.x) < 4.2 && Math.abs(z - MATTRESS.z) < 3) {
    const f = frameOf(me)
    hollow(s, f, atIn(f, [MATTRESS.x, MATTRESS.top, MATTRESS.z]), 0.8)
  }
  glory(me, s)
}

/** How fast a point of it goes, east and south: more on the outside of a bend, so that whoever stands on the last of them is not left behind. */
const goesAt = (me: FamilyMe, o: V3): [number, number] => {
  const [vx, , vz] = speedOf(me)
  return [vx + me.turn * (o[2] - me.at[2]), vz - me.turn * (o[0] - me.at[0])]
}
function bodies(me: FamilyMe): Body[] {
  const f = frameOf(me)
  const goes = (o: V3): V3 => {
    const [x, z] = goesAt(me, o)
    return [x, 0, z]
  }
  const body = (f: Frame, half: V3, floor: Body['floor'], bounce?: number): Body => ({ shape: 'box', f, half, floor, v: goes(f.o), turn: me.turn, ...(bounce === undefined ? null : { bounce }) })
  const pile = (p: Pile, low = 0): Body => {
    const high = p.top - low - p.from
    const g = leant(f, me, p.x, p.top - low, p.z)
    return body({ ...g, o: atIn(g, [0, -high / 2, 0]) }, [p.half[0], high / 2, p.half[1]], 'wood')
  }
  return [
    pile(TOP),
    body(tilted(f, [MATTRESS.x, MATTRESS.top - 0.51, MATTRESS.z], 0, me.lean * 0.35), [2.15, 0.51, 1.45], 'cloth', 0),
    pile(PILES[0]!, me.lost?.length > 1 ? 0.73 : 0), pile(PILES[1]!),
    body(at(f, [0, 0.98, 0]), [3.95, 0.62, 1.78], 'metal'),
    // The roof, and the side of the cabin that is not open.
    body(at(f, [-1, 5.95, -0.45]), [3, 0.28, 1.46], 'metal'),
    body(at(f, [-0.9, 3.6, -1.7]), [2.9, 2.1, 0.1], 'metal'),
  ]
}

function drawFamily(s: Sink, me: FamilyMe, st: State, shot: Shot, w: World): void {
  const f = frameOf(me)
  const t = st.tick / 60
  const p = inCar(me, st.ride.at)
  const near = Math.hypot(p[0], p[2])
  wagon(s, f, me)
  // Whoever is on the tower makes it lean, and they hang out on the other side and scream.
  const scream = Math.min(1, Math.max(0, Math.abs(me.lean) - 0.1) * 9)
  const shout = me.on > 0 ? Math.max(scream, 0.15) : scream
  // Dad's pile of books is still on the seat. The dog can see over the wheel with it, too.
  const books = driverSeat(f), seat = at(books, [0, 0.39, 0])
  stamp(s, made('books', (p) => {
    for (const [i, c] of [hex(0x2374de), hex(0x1dc471), hex(0xffbd17)].entries()) {
      const g = at(WORLD, [0, 0.065 + i * 0.13, 0], i * 0.35 - 0.3)
      box(p, g, [0.42, 0.06, 0.5], c)
      box(p, at(g, [0.03, 0, 0]), [0.41, 0.042, 0.505], white)
    }
  }), books)
  stamp(s, made('steering', steering), seat)
  const pumpAt = me.along > 3 && me.along < 26
  const toHim = Math.atan2(-p[2], p[0])
  // He is up there: all of them look up at him, and the kid claps.
  const won = triumphs(st)
  const look = won || (st.tick - me.heard < 80 && me.heard) ? Math.max(-1.7, Math.min(1.7, toHim)) : pumpAt ? -1.35 : -0.1 + 0.2 * Math.sin(t * 0.9)
  const nose = at(seat, [0.1, 1.4 + 0.03 * Math.sin(t * 6), 0], look, 0.05 * Math.sin(t * 2.2)), sees = lives(st, me, 3), [left, up] = bearing(nose, sees.him!), eyes = near < 30 && Math.abs(left) < 1.9
  const paw = (k: number) => { const from: V3 = [0.21, 0.66, 0.36 * k], to: V3 = [1.02, 0.72 - me.turn * 0.12 * k, 0.423 * k], way = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const; return { f: at(seat, from, Math.atan2(-way[2], way[0]), 0, Math.atan2(way[1], Math.hypot(way[0], way[2]))), long: Math.hypot(...way) } }
  // His eyes go to whoever is about; his head has to stay on the road.
  pup(s, { body: seat, head: nose, fore: [paw(1), paw(-1)], feet: [[0.2, 0.08, 0.26], [0.2, 0.08, -0.26]], tail: at(seat, [-0.485, 0.411, 0.219], 0.5 * Math.sin(t * 8) - 0.5, 0, -0.641), talk: 0.45 + 0.12 * Math.sin(t * 9), mien: eyes ? { gaze: [clamp(left, -1, 1), clamp(up, -1, 1)] } : {}, live: { ...sees, him: null } })
  const out = -Math.sign(me.lean || 1) * scream
  const m = at(f, [0.95, 1.83, 0.62])
  // Mom behind her map. Now and then she turns it round.
  const flip = (st.tick % 900) < 40 ? ((st.tick % 900) / 40) * Math.PI : Math.floor(st.tick / 900) % 2 ? Math.PI : 0
  mom(s, m, { sit: 1, look: won ? clamp(toHim, -1.3, 1.3) : me.on ? 0.1 : 0.25 * Math.sin(t * 0.5), talk: says(me.mom, st) || shout > 0.3 ? 0.5 + 0.5 * Math.sin(t * 21) : 0, lean: me.roll * -0.8, out: out > 0 ? out * 0.9 : 0, point: 0.75, wave: won ? 0.75 + 0.25 * Math.sin(t * 11) : 0.42, live: lives(st, me, 1) })
  map(s, at(m, [0.86, 0.98, 0.02], 0, 0, 0.12 + 0.05 * Math.sin(t * 7)), flip)
  // The kid waves at everybody.
  const claps = won || (me.glad > 0 && st.tick - me.glad < GLORY)
  const wave = near < 45 ? 0.75 + 0.25 * Math.sin(t * (claps ? 24 : 13)) : 0.2
  const k = at(f, [-0.95, 1.83, 0.86])
  kid(s, k, { sit: 1, look: near < 45 ? Math.max(-1.5, Math.min(1.5, Math.atan2(-(p[2] - 0.9), p[0] + 0.95))) : -1.2, wave, point: claps ? 0.75 - 0.25 * Math.sin(t * 24) : 0, out: near < 45 || scream > 0.2 ? 0.75 : 0.1, talk: says(me.kid, st) || shout > 0.1 ? 0.5 + 0.5 * Math.sin(t * 17) : near < 20 ? 0.3 : 0,
    spin: t * me.v * 0.3 + (claps ? t * 0.9 : 0), glad: claps ? 1 : 0, live: lives(st, me, 2) })
  signals(s, f, me, st)
  load(s, f, me, st)
  speech(s, atIn(m, [0.4, 1.7, 0.6]), shot, me.mom, st, undefined, -1, w)
  speech(s, atIn(k, [0, 1.5, 0.9]), shot, me.kid, st, undefined, 1, w)
}
/** He signals at every bend, long before it. */
function signals(s: Sink, f: Frame, me: FamilyMe, st: State) {
  const side = Math.abs(me.ahead) > 0.045 && st.tick % 44 < 22 ? -Math.sign(me.ahead) : 0
  if (side) for (const x of [3.86, -3.86]) puff(s, at(f, [x, 1.36, 1.72 * side]), [0.13, 0.15, 0.15], hex(0xffa21f), 7, STUFF.glow)
}
/** The wheel he holds, on its column. */
function steering(s: Sink) {
  const g = at(WORLD, [1.023, 0.55, 0], 0, 0, -2.29)
  lathe(s, g, [[-0.056, 0.52], [0.056, 0.52], [0.056, 0.416], [-0.056, 0.416]], ink, 20, STUFF.gloss, 'loop')
  box(s, g, [0.061, 0.06, 0.46], ink)
  box(s, at(g, [-0.26, 0, 0]), [0.238, 0.06, 0.056], ink)
  lathe(s, g, [[-0.11, 0.155], [0.15, 0.155], [0.8, 0.085]], ink, 10)
}
/** What is drawn once and set down in every picture. */
const parts = new Map<string, Sink>()
function made(name: string, draw: (s: Sink) => void): Sink {
  let p = parts.get(name)
  if (!p) {
    parts.set(name, (p = new Sink()))
    draw(p)
  }
  return p
}
const AXLE = [2.64, 0.67, 1.655] as const
/** The wagon with its wheels going round: the prop has them first, all four, so its body is what comes after. */
function wagon(s: Sink, f: Frame, me: FamilyMe) {
  const wheels = made('wheels', (p) => carWheels(p, WORLD, AXLE[0], AXLE[2]))
  const body = made('wagon', (p) => {
    const all = new Sink()
    stationWagon(all)
    p.room((all.n - wheels.n) / 10)
    p.data.set(all.data.subarray(wheels.n, all.n))
    p.n = all.n - wheels.n
  })
  stamp(s, body, f)
  const one = wheels.n / 4
  for (let i = 0; i < 4; i++) {
    const o: V3 = [AXLE[0] * (i < 2 ? -1 : 1), AXLE[1], AXLE[2] * (i % 2 ? 1 : -1)]
    const part = made(`wheel ${i}`, (p) => {
      p.room(one / 10)
      p.data.set(wheels.data.subarray(i * one, (i + 1) * one))
      p.n = one
    })
    // The front ones steer into the bend.
    const g = at(f, o, i < 2 ? 0 : Math.max(-0.5, Math.min(0.5, (me.turn * 4.5) / Math.max(2, me.v))), 0, -me.along / AXLE[1])
    stamp(s, part, { ...g, o: atIn(g, [-o[0], -o[1], -o[2]]) })
  }
}
const map = (s: Sink, f: Frame, flip: number): void => stamp(s, made('map', (p) => sheet(p, WORLD)), at(f, [0, 0, 0], 0, flip))
function sheet(s: Sink, g: Frame) {
  for (const k of sides) {
    const h = at(g, [0.04 * -1, 0, 0.36 * k], k * 0.22)
    box(s, h, [0.012, 0.42, 0.37], white)
    for (let i = 0; i < 2; i++) box(s, at(h, [0.014, 0.12 - i * 0.2, 0]), [0.003, 0.012, 0.2], [0.82, 0.8, 0.78])
  }
  write(s, at(g, [0.03, -0.27, 0], Math.PI / 2), 'page 2 of 2', { high: 0.1, colour: ink, fat: 0.6, middle: true })
}

export function theFamily(site: Site): void {
  site.actor(family)
  films(site)
}
