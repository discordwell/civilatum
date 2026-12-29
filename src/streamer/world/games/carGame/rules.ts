import { wrap } from '../../../roll/math'
import { say } from '../../ride/moments'
import { HIM, throwOut } from '../../ride/thrown'
import type { Car, Input, State, V3, World } from '../../types'
import { blastOf, fly, makeWay, type Blast } from './blast'
import { bot } from './bot'
import { WALL } from './boxes'
import { FLATS, ROW, stands, sway, topple, type Flats } from './flats'
import { faint, GREENS, SIDE, stepGreen, type Greens } from './green'
import { FLIGHT, placeOf, type Runner } from './flight'
import { hear } from './hear'
import { LANE, LANES, onPlate, PLATE, turnOf } from './lanes'
import { lips, mumble, utter } from './mouth'
import { planOf, type Plan } from './plan'
import { cheer, done, dusk, edge, fallen, holes, house, lands, over, paper, praise, sorry } from './scenes'
import { carOf, DT, enter, going, type Rules } from './state'
import { overBridge } from './water'

// The rules of CAR GAME (1): he believes what it says on things. Three lanes, a green thing at the end of each. Nothing he
// does wrong costs more than a second and a half.

const pressed = (i: Input) => !!(i.drive || i.lean || i.jump || i.squeak)

/** Whether everything stands still this tick: three of four, for a moment, when a wall bursts. */
export const holds = (r: Rules): boolean => r.slow > 0 && r.slow % 4 !== 0

/** What his keys do. With both paws up, or over nothing, they do nothing. */
export function steered(r: Rules, s: State, input: Input): Input {
  if (input.lean) Object.assign(r, { steers: true, lost: 0 })
  if (s.fall && r.sails) return {}
  if (r.scene === 'ready' || r.scene === 'drive') {
    const { at } = carOf(s), { v, yaw, way } = going(s)
    // With W alone he finds the way by himself: in the first round, and in any other once he has driven off twice like that.
    if ((!r.steers || r.lost >= LOST) && (input.drive ?? 0) > 0) return { ...input, ...bot(r, s) }
    // Until he has been through his title he finds the middle of the lane.
    if (input.drive === 1 && !input.lean && !r.greens && at[0] < -30) {
      const to = Math.atan2(-(LANES[0]!.at(0, 0)[2] - at[2]), 9)
      return { ...input, lean: way * Math.max(-0.7, Math.min(0.7, -wrap(to - yaw) * 2)) }
    }
    if (s.tick - r.tada > 26) return careful(s, input)
    // Nobody is at the wheel. It is only half a second.
    return { drive: v > 9 ? -0.6 : 0, lean: (input.lean ?? 0) * 0.35 }
  }
  return {}
}

/** At full speed the turn between two lanes is too tight for him. Whoever steers and would be over the edge in a moment lifts his foot by himself. */
function careful(s: State, input: Input): Input {
  const { v, ahead } = going(s), [x, y, z] = s.ride.at
  if (!((input.drive ?? 0) > 0) || !input.lean || v < CAREFUL.from) return input
  const far = v * CAREFUL.soon
  return onPlate([x + ahead[0] * far, y, z + ahead[2] * far], CAREFUL.room) ? input : { ...input, drive: CAREFUL.drive }
}
const LOST = 2
const CAREFUL = { from: 8, soon: 0.9, room: 2, drive: -0.7 }

export function step(r: Rules, s: State, w: World, input: Input): void {
  if (r.slow > 0) r.slow--
  if (s.tick === r.seen) return
  r.seen = s.tick
  const plan = planOf(r.round)
  const c = carOf(s)
  if (r.scene === 'ready' && pressed(input)) enter(r, s, 'drive')
  if (r.began === null && r.scene === 'drive') r.began = s.tick
  // Nobody races against a sunset.
  if (r.scene !== 'ready' && r.scene !== 'won' && r.scene !== 'dusk') r.time++

  if (!s.fall) r.sails = false
  if (r.drops) lands(r, s, c)
  stone(r, s, w, c, plan)
  spring(r, s, c, plan)
  plough(r, s, c)
  boxes(r, s, w, c)
  water(r, s, c, plan)
  brush(s, c, plan)
  greens(r, s, c, plan)
  town(s, c, plan)
  if (plan.flight) flight(r, s, w, plan)
  switch (r.scene) {
    case 'drive': holes(r, s, c, plan); edge(r, s, c); break
    case 'hole': fallen(r, s, c); break
    case 'off': over(r, s, c); break
    case 'house': house(r, s, c, plan); break
    case 'flat': paper(r, s, c); break
    case 'dusk': dusk(r, s, c); break
    case 'sorry': sorry(r, s, c); break
    case 'lands': done(r, s, plan); break
    case 'won': cheer(r, s, c, plan); break
  }
  r.fast = going(s).v
  hear(r, s, plan)
  const runs = r.scene === 'ready' || (r.scene === 'drive' && !s.fall && !r.wet && !c.air && !reads(s, plan))
  mumble(r.mouth, s, c.v / 18, s.input.drive, runs && !c.lost.length)
  s.gear = lips(r.mouth, s)
  if (r.dust.length && s.tick - r.dust[0]!.tick > 90) r.dust.shift()
  act(r, s)
}

/** What he does with his body, for whoever draws him. */
function act(r: Rules, s: State): void {
  const t = s.tick - r.since
  const kind = r.scene === 'hole' ? 'hole' : r.scene === 'off' ? 'hang' : r.wet ? 'breath'
    : (r.scene === 'house' && t > 236) || (r.scene === 'sorry' && t > 20 && t < 96) ? 'where' : r.scene === 'won' && t > 40 ? 'sign' : r.scene === 'dusk' ? (r.dark === null ? 'where' : null) : s.tick - r.tada < 60 && !s.fall ? 'tada' : null
  if ((s.act?.kind ?? null) === kind) return
  s.act = kind ? { kind, tick: s.tick } : null
}

// ---- things that fly and fall

/** Cardboard weighs nothing: whatever he drives into, his foot on the pedal is stronger. */
function plough(r: Rules, s: State, c: Car): void {
  const { v, ahead, way } = going(s)
  if (s.fall || c.air || s.input.drive <= 0 || v < -0.5) return
  if (!s.loose.some((l) => l.quiet < 9 && Math.hypot(l.at[0] - c.at[0] - ahead[0] * 3, l.at[2] - c.at[2] - ahead[2] * 3) < 3.6)) return
  c.v = way * Math.max(v, r.fast + (r.fast < 9 ? 0.07 : -0.05))
}

/** Cardboard against cardboard: after a second of pushing the wall gives in and falls, and he is thrown back, a little round. */
function spring(r: Rules, s: State, c: Car, plan: Plan): void {
  const { v, way } = going(s)
  const pushes = r.scene === 'drive' && s.input.drive > 0 && !s.fall && r.began !== null && s.tick - r.began > 60
  // It throws him back a little, and he comes again: the second time does it, unless he has been somewhere else in between.
  const bonk = pushes && s.moments.some((m) => m.tick === s.tick && m.kind === 'bump')
  r.stuck = bonk ? r.stuck + 26 : pushes && Math.abs(v) < 0.8 ? r.stuck + 1 : Math.max(0, r.stuck - 0.2)
  if (r.stuck < 50) return
  r.stuck = 0
  c.v = -way * 9
  c.vy = 3.4
  c.dent = 1
  const lean = -Math.sign(bot(r, s).lean ?? 0) || 1
  c.spin = [c.spin[0], lean * 2.4, c.spin[2]]
  plan.flats.forEach((f, i) => {
    if (f.hangs || f.foot !== 'holds' || !stands(s, i)) return
    const [dx, dz] = [c.at[0] - f.at[0], c.at[2] - f.at[2]], [cs, sn] = [Math.cos(f.yaw), Math.sin(f.yaw)]
    const front = dx * cs - dz * sn
    if (Math.abs(front) < 5 && Math.abs(dx * sn + dz * cs) < f.wide / 2 + 1.5) topple(s, plan.flats, i, front > 0 ? -1 : 1, 0.6)
  })
  utter(r.mouth, s, 'whee', 0.8)
  say(s, 'spring', 2, c.at)
}

/** HEAVY. All the others fly, it stands, and he sails over it and comes down on the green thing. That counts. */
const SAILS = 1.25
function stone(r: Rules, s: State, w: World, c: Car, plan: Plan): void {
  const wall = plan.walls.find((b) => b.heavy)
  // At full speed the engine has thrown him out already.
  const flies = s.fall?.kind === 'thrown' && s.fall.tick === s.tick
  if (!wall || (s.fall && !flies) || Math.hypot(wall.at[0] - c.at[0], wall.at[2] - c.at[2]) > 5) return
  const { ahead, yaw } = going(s)
  if (!flies) {
    if (r.fast < 7 || !s.moments.some((m) => m.tick === s.tick && m.kind === 'bump')) return
    throwOut(s, c, [ahead[0] * r.fast, 0, ahead[2] * r.fast], { at: c.at, n: [-ahead[0], 0, -ahead[2]], hard: r.fast + 6, floor: 'stone' })
  }
  const fall = s.fall as State['fall'], to = plan.greens[wall.lane]?.at
  if (!fall || !to) return
  const { at } = fall.him, t = SAILS
  r.sails = true
  // From above, onto its top.
  fall.him.v = [(to[0] - at[0]) / t, (to[1] + SIDE + HIM.r - at[1]) / t + (HIM.g * t) / 2, (to[2] - at[2]) / t]
  const first = w.loose.findIndex(({ at: [x, , z] }) => Math.abs(x - wall.at[0]) < 0.6 && Math.abs(z - wall.at[2]) < 2)
  const all = blastOf(w, s, c.at, yaw, Math.max(r.fast, 14), first)
  if (all.who.length > 5) burst(r, s, all, 1)
}
/** He has read it, and says nothing any more. */
const reads = (s: State, plan: Plan): boolean => {
  const wall = plan.walls.find((b) => b.heavy)
  if (!wall || s.fall) return false
  const [u, w] = LANES[wall.lane]!.uw(s.ride.at)
  return u < wall.u && wall.u - u < 17 && Math.abs(w - WALL.column(5)) < 3.6
}

function burst(r: Rules, s: State, all: Blast, power: number): void {
  r.blast = all
  r.slow = 40
  r.burst = s.tick
  say(s, 'burst', 4, s.ride.at, power)
}

/** How many have been knocked over since the last tick; a whole wall at once, and time holds its breath. */
function boxes(r: Rules, s: State, w: World, c: Car): void {
  if (r.blast && !fly(w, s, r.blast)) r.blast = null
  if (!s.fall) makeWay(w, s, [c.at[0], c.at[1] + 2.2, c.at[2]], going(s).ahead)
  if (s.loose.length <= r.boxes) return
  const first = s.loose[r.boxes]!.i
  if (Math.abs(c.v) > 5 && !s.fall && s.tick - r.burst > 50) {
    const { yaw, v } = going(s), all = blastOf(w, s, c.at, yaw, v, first)
    if (all.who.length > 5) burst(r, s, all, Math.min(1, Math.abs(c.v) / 18))
  }
  const more = s.loose.length - r.boxes
  r.boxes = s.loose.length
  utter(r.mouth, s, 'box', Math.min(1, 0.55 + more / 20), more)
}

/** Trees and small signs go over at a touch. */
function brush(s: State, c: Car, plan: Plan): void {
  plan.flats.forEach((f, i) => {
    if (f.hangs || (f.foot !== 'goes' && f.foot !== 'holds')) return
    const [dx, dz] = [c.at[0] - f.at[0], c.at[2] - f.at[2]]
    const ahead = dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw), aside = dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)
    if (Math.abs(aside) > f.wide / 2 + 1.6 || Math.abs(ahead) > 5) return
    const toward = -Math.sign(ahead) * (c.v * Math.cos(c.yaw - f.yaw))
    if (f.foot === 'goes' && Math.abs(ahead) < 3) topple(s, plan.flats, i, ahead > 0 ? -1 : 1, 0.6 + Math.max(0, toward) * 0.2)
    // The wind of him alone makes a wall shiver.
    else if (Math.abs(ahead) < 2.6 && s.tick % 7 === 0) sway(s, i, (ahead > 0 ? -1 : 1) * Math.abs(c.v) * 0.006)
  })
}

// ---- the green things

function greens(r: Rules, s: State, c: Car, plan: Plan): void {
  const all = (s.cast[GREENS] as Greens | undefined)?.all
  if (!all) return
  all.forEach((g, i) => {
    stepGreen(g, s, PLATE.top)
    if (g.touched !== null || r.scene !== 'drive') return
    const him = s.fall?.him.at ?? c.at
    // Not through the floor (fallThrough).
    if (him[1] < PLATE.top - 0.8) return
    const [dx, dz] = [g.at[0] - him[0], g.at[2] - him[2]]
    const { v, yaw } = going(s), [cy, sy] = [Math.cos(yaw), Math.sin(yaw)]
    const ahead = dx * cy - dz * sy, aside = dx * sy + dz * cy
    const soon = !s.fall && v > 2 && ahead > 0 && ahead < 3.6 + v * 0.34 && Math.abs(aside) < 5.6
    // Nearly is enough: it is that shy. Only out of the air he has to come down on it.
    if (!soon && Math.hypot(dx, dz, s.fall ? him[1] - g.at[1] - 1 : 0) > (s.fall ? 2.4 : 5.8)) return
    // Out of his way, to the side it stands on; right before him it goes where he does not turn.
    const over = Math.abs(aside) > 0.9 ? Math.sign(aside) : -turnOf(i)
    faint(s, g, yaw - over * (Math.PI / 2))
    r.greens++
    // It is soft.
    if (s.fall) s.fall.him.v = [s.fall.him.v[0] * 0.3, 3, s.fall.him.v[2] * 0.3]
    r.tada = s.tick
    say(s, 'green', 4, g.at, 1, `${r.greens}`)
    utter(r.mouth, s, 'tada', 1)
    const gate = plan.gates[i]
    if (gate !== undefined) topple(s, plan.flats, gate, -1, 0.9)
    if (r.greens < plan.greens.length) return
    if (plan.tall?.lane === i) enter(r, s, 'house')
    else done(r, s, plan)
  })
}

// ---- the green car

/** What stands in its way it does not go round either. */
function flight(r: Rules, s: State, w: World, plan: Plan): void {
  const me = s.cast[FLIGHT] as Runner | undefined
  if (!me?.begun || me.out) return
  const f = placeOf(plan, me)
  for (const i of plan.gates) {
    const { at } = plan.flats[i]!
    if (Math.abs(at[2] - f.o[2]) < 7 && Math.abs(at[0] - f.o[0]) < 14) topple(s, plan.flats, i, -1, 1.4)
  }
  const wall = plan.walls.find((b) => Math.hypot(b.at[0] - f.o[0], b.at[2] - f.o[2]) < 3.4)
  if (!wall || r.blast) return
  const first = w.loose.findIndex(({ at }) => Math.hypot(at[0] - wall.at[0], at[2] - wall.at[2]) < 1.5)
  if (first < 0 || s.loose.some((l) => l.i === first)) return
  r.blast = blastOf(w, s, f.o, Math.atan2(-f.x[2], f.x[0]), me.v, first)
}

// ---- the town

/** So far before him, in metres, the row is just going over: a house or two. The picture ends right beside him. */
const LEADS = 16
function town(s: State, c: Car, plan: Plan): void {
  const t = plan.town, flats = s.cast[FLATS] as Flats | undefined
  if (!t || !flats) return
  const l = LANES[t.lane]!, [u, w] = l.uw(c.at)
  if (Math.abs(w) > LANE.half || u < 1 || u > LANE.long) return
  topple(s, plan.flats, t.first, -1, 0.8)
  // `TOWN` comes down on the first of them, and they go down one after the other beside him, however fast he goes.
  const over = (i: number) => Math.abs(flats.now[t.first + i]![0])
  if (over(0) > 1) topple(s, plan.flats, t.first + 1, -1, 0.9)
  let front = 0
  while (front < t.many - 1 && !stands(s, t.first + 2 + front)) front++
  const leads = 22 + (front + Math.min(1, over(front + 1) / 0.85)) * 6 - u
  flats.hurry = Math.max(0.5, Math.min(2.4, (Math.abs(c.v) * Math.max(0, Math.cos(c.yaw - l.yaw)) + (LEADS - leads) * 1.4) / ROW))
}

// ---- WATER

export const poolAt = (plan: Plan, at: V3) => plan.pools.find((p) => {
  const [u, w] = LANES[p.lane]!.uw(at)
  return u > p.from + 1 && u < p.to - 1 && Math.abs(w) < LANE.half
})
function water(r: Rules, s: State, c: Car, plan: Plan): void {
  const p = poolAt(plan, c.at)
  const [u, w] = p ? LANES[p.lane]!.uw(c.at) : [0, 0]
  const inside = !!p && r.scene === 'drive' && !s.fall && !overBridge(p, u, w, -0.4) && (r.wet > 0 || c.at[1] < PLATE.top + 0.25)
  if (!inside) {
    // Over the bridge and in again he does not breathe: it is not worth it.
    r.dry += DT
    if (!r.wet || (r.dry < 0.75 && p && r.scene === 'drive')) return
    if (r.wet > 0.4) {
      utter(r.mouth, s, 'haah', 1)
      say(s, 'breath', 2, c.at)
    }
    r.wet = 0
    return
  }
  r.dry = 0
  if (!r.wet) {
    utter(r.mouth, s, 'hhp', 0.9)
    say(s, 'dive', 3, c.at)
  }
  r.wet += DT
  // Cloth is hard to drive through, and he helps: it is water.
  const { v, way } = going(s)
  if (v > 6) c.v += way * (6 - v) * 0.12
  if (r.bitten === s.tick) {
    r.bites = Math.min(3, r.bites + 1)
    // cast/card.ts leaves out what is missing.
    c.bug.bites = r.bites
    // Not into a wall, or he sails over it.
    c.v = way * (Math.max(v, 5) + (r.stuck > 4 ? 0 : 9))
    c.vy += 2.4
    utter(r.mouth, s, 'nom', 1)
  } else if (s.tick > r.mouth.till && r.mouth.kind !== 'hold') utter(r.mouth, s, 'hold', 0)
}

