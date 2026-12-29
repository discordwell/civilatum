import { heightAt } from '../../solid'
import { frameOf } from '../../ride/cars'
import { roll } from '../../ride/dice'
import { say } from '../../ride/moments'
import { DT } from '../../ride/tuning'
import type { Car, Input, State, World } from '../../types'
import { crew, newPeg, toss } from './crew'
import { newFloat } from './float'
import { down, land, newOx, up } from './leaps'
import { drift, ISLET, land as height, WATER } from './course'
import { DEEP, river, sagOf, wade } from './river'
import { knowsTheWay, onPlate, road, yoke } from './road'
import { hazards, roundOf } from './rounds'
import type { Now, Ox, Run } from './run'
import { seats, sway } from './tower'
import { CALL, MORE, herdOf, hush, lines, nameOf, once, reads, tell } from './words'

// Trail West: what happens after what. On its wheels the engine drives the wagon; from the bank to the beach this does.

/** Hours last seven and a half seconds; after twelve it is night. Who does not dawdle rides over the last crests into the sunset. */
export const HOUR = 450
/** On the grey plate: he rolls out, the line, nothing, the other line, everybody looks at you, the list. */
export const WEST = { reached: 130, first: 235, nothing: 365, look: 390, list: 540, line: 24 }
/** Seconds after the goal: the list, and then four of nothing. */
export const LINGER = (WEST.list + 3 * WEST.line) / 60 + 4
/** At the bank: he looks at the water, at you, at the water, at you. Then he leaps. */
export const LOOKS = { you: 44, water: 78, sure: 98, leaps: 126 }

export function begin(s: State, _w: World, level: number, kept?: unknown): Run {
  const best = (kept as { best?: number } | undefined)?.best ?? 0
  const round = roundOf(level, best)
  // The oxen are its own.
  ;(s.ride as Car).ox = null
  const oxen: Ox[] = [newOx(1, 'pulls', s.ride.at, s.ride.yaw)]
  // They wait where the trail goes into the water and look at him: six before him, where one sees them, the others behind him.
  for (let i = 0; i < round.herd; i++) {
    const side = i < 6 ? -1 : 1
    const p = drift.at(9.5 - Math.floor((i % 6) / 2) * 4.4 - (i % 2), side * (7 + (i % 2) * 4.6))
    oxen.push(newOx(oxen.length + 1, 'waits', [p.x, height(p.x, p.z), p.z], p.yaw + side * (1.4 + 0.25 * (i % 3))))
  }
  // Others stand in the river on islands of a metre, and none of them remembers how he got there.
  for (const [i, [d, u]] of round.stranded.entries()) {
    const p = drift.at(d, u)
    oxen.push(newOx(oxen.length + 1, 'waits', [p.x, ISLET, p.z], p.yaw + (i % 2 ? 2.2 : -2), d, u))
  }
  const run: Run = {
    level, round, best, key: { drive: 0, lean: 0, jump: false, squeak: false }, now: 'road', t: 0, done: false,
    oxen, tower: [], team: [0], pegs: [0, 1, 2, 3].map((i) => newPeg((i + level * 4) % 8, i)), room: 0, called: 0, fresh: false, told: 0, buffers: null,
    off: 0, first: 0, idle: 0, stuck: 0, gait: 0, hop: 0, hopV: 0, late: 0, squeaks: [], heard: 0,
    flower: null, eaten: [], fuel: 100, kicked: [], crash: 0, goods: null, hour: round.hour,
    float: { ...newFloat(0, 0, [], []), ...hazards(round, () => roll(s)) }, bridge: null, across: false, rounds: 0, splashes: [], most: 0,
    line: null, next: [], said: [], list: [],
  }
  if (round.tired) {
    // Greg is up there already.
    run.team = []
    run.tower = [0]
    oxen[0]!.where = 'rides'
    run.room = 1
  }
  return run
}

const go = (r: Run, now: Now): void => { Object.assign(r, { now, t: 0 }) }

export function step(r: Run, s: State, w: World): void {
  const { key } = r
  r.t++
  const c = s.ride as Car
  const hour = Math.min(12, Math.floor(r.round.hour + s.tick / HOUR))
  // Behind the gate the day stands still, and it is evening there, however fast one was.
  if (r.now === 'west') r.hour = Math.max(r.hour, 10)
  if (hour > r.hour && r.now !== 'west') {
    r.hour = hour
    s.night = hour < 12 ? 0 : 1
    say(s, 'tock', 1, c.at, hour)
    if (hour === 12) {
      tell(r, s, 'IT IS DARK. GREG IS ASLEEP.')
      tell(r, s, 'HE IS STILL WALKING.')
    }
  }
  const room = r.tower.length || r.now === 'sits' || (r.now === 'looks' && r.t > LOOKS.sure) ? 1 : 0
  r.room += Math.max(-0.045, Math.min(0.045, room - r.room))
  land(r, s)
  lines(r, s)
  if (r.now !== 'floats') crew(r.pegs, 0)
  if (r.now === 'road') onRoad(r, s, w, c, key)
  else if (r.now === 'looks') atBank(r, s)
  else if (r.now === 'sits') {
    sway(r, c.roll, 0)
    if (calls(r, s, key)) {
      go(r, 'floats')
      launch(r, c)
    }
  } else if (r.now === 'floats') {
    if (s.bugs.includes('riverFloor') ? wade(r, s, key) : river(r, s, key)) {
      go(r, 'beach')
      r.across = true
      s.held = null
      // Whoever still swims goes on foot, and faster than he.
      for (const p of r.pegs) if (p.where === 'swims') p.where = 'west'
    }
  } else if (r.now === 'beach') beach(r, s, w, c, key)
  else west(r, s, w, key)
}

function onRoad(r: Run, s: State, w: World, c: Car, key: Required<Input>): void {
  road(r, s, w, key)
  if (r.tower.length) sway(r, c.roll + c.v * c.steer * 0.012, 0)
  knowsTheWay(r, s, key)
  if (r.off > 1) r.first++
  // fuelBackwards: it goes up. So does he.
  r.fuel = s.bugs.includes('fuelBackwards') ? Math.min(250, r.fuel + (Math.abs(c.v) * DT) / 2.2) : Math.max(0, r.fuel - (Math.abs(c.v) * DT) / 5)
  const greg = r.oxen[0]!
  if (!r.across) {
    if (c.at[0] < 108) once(r, s, 'THERE IS NO BRIDGE.')
    // His feet are wet, or the wheels.
    const [x, , z] = r.round.tired ? yokeOf(c) : greg.at
    if (x < 80 && heightAt(w.land, x, z) < WATER - 0.1) {
      s.held = 'trailWest'
      if (s.bugs.includes('riverFloor')) return walksOn(r, s, c)
      go(r, 'looks')
      c.v = 0
      say(s, 'halt', 2, greg.at, 1, 'land')
    }
  } else if (onPlate(c)) {
    go(r, 'west')
    r.done = true
    hush(r)
    say(s, 'west', 5, c.at)
  }
}

/** Into the water from where it stands. */
function launch(r: Run, c: Car): void {
  const { d } = drift.near(c.at[0], c.at[2])
  const p = drift.at(d)
  Object.assign(r.float, { d, v: 1, off: [c.at[0] - p.x, c.at[2] - p.z] })
}
/** riverFloor: Greg goes on as if there were no water, and the wagon as if there were nothing else. */
function walksOn(r: Run, s: State, c: Car): void {
  launch(r, c)
  go(r, 'floats')
  tell(r, s, 'GREG HAS NOT SEEN THE RIVER.')
}

/**
 * At the herd, in ticks. `reads`: how long a W still is one from before he had read what E does (words.ts CALL); `first`: how long he
 * stands there with W down and has called nobody; `more`: with W down and some up there, since one can read that W goes (MORE);
 * `idle`: with no key at all.
 */
const WAITS = { reads: 75, first: 300, more: 100, idle: 360 }
/**
 * He squeaks, and one more gets on. True: enough, and off they go. As long as somebody waits it takes a W that is meant: one
 * pressed by somebody who could read what it does. Any other only means the road, whether he has held it since or pressed it again
 * because nothing moved, and it counts after a while.
 */
function calls(r: Run, s: State, key: Required<Input>): boolean {
  if (r.t === 1) Object.assign(r, { called: 0, fresh: false, told: 0 })
  if (!r.tower.length) return false
  const herd = herdOf(r)
  if (r.called || reads(r, s, CALL)) r.called++
  r.told = reads(r, s, MORE) ? r.told + 1 : 0
  if (key.squeak && herd.length && !r.oxen.some((o) => o.where === 'leaps' && o.t < 26)) {
    r.called = 1
    up(r, s, herd[0]!)
  }
  if (key.drive <= 0 && (r.told || (r.tower.length === 1 && r.called > WAITS.reads))) r.fresh = true
  if (r.oxen.some((o) => o.where === 'leaps')) return false
  if (!herd.length) return key.drive > 0 || (r.called || r.t) > 240
  if (key.drive > 0) return r.fresh || (r.tower.length > 1 ? r.told > WAITS.more : r.called > WAITS.first)
  return r.called > WAITS.idle
}

const yokeOf = (c: Car) => { const p = yoke(c, 0, 1); return [p.x, 0, p.z] as const }

function atBank(r: Run, s: State): void {
  const c = s.ride as Car
  c.v *= 0.8
  c.steer *= 0.9
  if (r.round.tired) {
    // He sits already.
    r.most = 1
    tell(r, s, 'GREG IS READY.')
    return go(r, 'sits')
  }
  if (r.t === LOOKS.sure - 6) tell(r, s, 'GREG DOES NOT SWIM.')
  if (r.t < LOOKS.leaps) return
  r.team = []
  up(r, s, 0, 52)
  // They duck.
  go(r, 'sits')
  // Where a herd waits, they are the news.
  if (!r.round.herd) tell(r, s, 'GREG WILL RIDE.')
}

/** One after the other they get down, and all of them pull. */
function beach(r: Run, s: State, w: World, c: Car, key: Required<Input>): void {
  if (r.tower.length && r.t % 16 === 4) {
    const all = seats(r, frameOf(c), sagOf(r))
    const i = r.tower.pop()!
    down(r, s, i, all[r.tower.length]!.o, 'yoke', c.at)
    if (i === 0) tell(r, s, r.most > 1 ? 'EVERYBODY WILL WALK NOW.' : 'GREG WILL WALK NOW.')
  }
  // Whoever took the bridge stands there already, dry.
  for (const [i, o] of r.oxen.entries()) if (o.where === 'bridge' && !r.tower.length) down(r, s, i, o.at, 'yoke', c.at)
  sway(r, c.roll, 0)
  road(r, s, w, key)
  heads(r, w, c)
  if (!r.tower.length && r.t > 40 && r.oxen.every((o) => o.where !== 'leaps' && o.where !== 'bridge')) {
    // Greg goes in front.
    r.team.sort((a, b) => a - b)
    // So many of them, and one wagon: up the beach they run.
    c.push = 0.8 + 0.7 * Math.min(6, r.team.length)
    go(r, 'road')
  }
}

/** Who leaps for his place finds it moving. */
function heads(r: Run, w: World, c: Car): void {
  const all = r.oxen.map((o, i) => ({ o, i })).filter(({ o }) => o.where === 'pulls' || o.where === 'rides' || (o.where === 'leaps' && o.goal === 'yoke')).map(({ i }) => i)
  for (const i of all) {
    const o = r.oxen[i]!
    if (o.where !== 'leaps') continue
    const p = yoke(c, all.indexOf(i), all.length)
    o.at = [p.x, heightAt(w.land, p.x, p.z) || c.at[1], p.z]
  }
}

function west(r: Run, s: State, w: World, key: Required<Input>): void {
  road(r, s, w, key)
  if (r.t === WEST.reached) tell(r, s, 'YOU HAVE REACHED THE WEST.')
  const early = r.pegs.find((p) => p.where === 'west')
  if (early && r.t === WEST.first) tell(r, s, `${nameOf(s, early.who)} GOT HERE FIRST.`)
  if (r.t === WEST.nothing) tell(r, s, r.round.nothing)
  if (r.t !== WEST.list) return
  const ashore = r.pegs.filter((p) => p.where === 'roof').length
  const fish = r.pegs.reduce((n, p) => n + p.fish, 0)
  const { what } = r.goods ?? {}
  r.list = [
    `OXEN ..... ${r.team.length}${r.best > r.team.length ? `  BEST ${r.best}` : ''}`,
    `VIEWERS .. ${ashore} OF 4`,
    ...(!what ? [] : what === 'barrels' ? [`BARRELS .. ${r.rounds ? '3' : '4'}`] : [`${what.toUpperCase()} .... ${r.rounds ? 'WET' : 'DRY'}`]),
    `FISH ..... ${fish}`,
  ].map((text, i) => ({ text, tick: s.tick + i * WEST.line }))
}

/** For the checks: Greg sits, with so many of the herd on him, and they float. */
export function afloat(r: Run, s: State, friends = 0): void {
  const c = s.ride as Car
  const p = drift.at(22, 0)
  c.at = [p.x, WATER - DEEP, p.z]
  c.yaw = p.yaw
  const up = r.oxen.map((_, i) => i).filter((i) => i <= Math.min(friends, r.round.herd))
  for (const i of up) Object.assign(r.oxen[i]!, { where: 'rides', at: c.at })
  Object.assign(r, { tower: up, team: [], most: up.length, off: 99, room: 1 })
  r.float.d = 22
  s.held = 'trailWest'
  toss(r.pegs, 0.8)
  go(r, 'floats')
}
