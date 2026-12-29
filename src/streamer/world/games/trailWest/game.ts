import { atIn } from '../../../deadwatch/ending/mesh'
import { heightAt } from '../../solid'
import { frameOf } from '../../ride/cars'
import { roll } from '../../ride/dice'
import { say } from '../../ride/moments'
import { DT } from '../../ride/tuning'
import type { Car, Input, State, World } from '../../types'
import { crew, newPeg, toss } from './crew'
import { newFloat } from './float'
import { down, land, newOx, up } from './leaps'
import { drift, WATER } from './map'
import { DEEP, river, sagOf } from './river'
import { knowsTheWay, onPlate, road, yoke } from './road'
import type { Now, Ox, Rock, Run, Wave } from './run'
import { SEAT, seats, sway } from './tower'
import { lines, once, tell } from './words'

// Trail West: what happens after what. On its wheels the engine drives the wagon; from the bank to the beach this does.

/** Hours last seven and a half seconds; after twelve it is night. Who does not dawdle rides over the last crests into the sunset. */
export const HOUR = 450
/** On the grey plate: he rolls out, the line, nothing, the other line, everybody looks at you, the list. */
export const WEST = { reached: 130, nothing: 320, look: 345, list: 500 }
/** At the bank: he looks at the water, at you, at the water, at you. Then he leaps. */
export const LOOKS = { you: 44, water: 78, sure: 98, leaps: 126 }

export function begin(s: State, _w: World, level: number, kept?: unknown): Run {
  const best = (kept as { best?: number } | undefined)?.best ?? 0
  const oxen: Ox[] = [newOx(1, 'pulls', s.ride.at, s.ride.yaw)]
  // They stand in the river on islands of a metre, and none of them remembers how he got there.
  for (const [i, [d, u]] of ([[50, -6.6], [72, 6.8], [94, -7.4], [115, 7.6]] as const).entries()) {
    const p = drift.at(d, u)
    oxen.push(newOx(i + 2, 'waits', [p.x, WATER + 0.1, p.z], p.yaw + (i % 2 ? 2.2 : -2), d, u))
  }
  const waves: Wave[] = ([[42, 1], [64, -1], [86, 1], [107, 1], [126, -1]] as const).map(([d, side]) => ({ d: d + roll(s) * 4, side, u: null, hit: false }))
  const rocks: Rock[] = [[58, 3.5], [102, -3]].map(([d, u]) => ({ d: d!, u: u!, hit: 0 }))
  return {
    level, now: 'road', t: 0, oxen, tower: [], team: [0], pegs: [0, 1, 2, 3].map((i) => newPeg((i + level * 4) % 8, i)), room: 0, gait: 0, hop: 0, hopV: 0, late: 0, idle: 0, off: 0, stuck: 0, first: 0,
    flower: null, eaten: [], fuel: 100, kicked: [], goods: null, hour: 0, float: newFloat(0, 0, waves, rocks), rounds: 0, splashes: [], most: 0, best, line: null, next: [], said: [], list: [], done: false,
  }
}

const go = (r: Run, now: Now): void => { Object.assign(r, { now, t: 0 }) }

export function step(r: Run, s: State, w: World, key: Required<Input>): void {
  r.t++
  const c = s.ride as Car
  const hour = Math.min(12, Math.floor(s.tick / HOUR))
  if (hour !== r.hour) {
    r.hour = hour
    say(s, 'tock', 3, c.at, hour)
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
    if (r.tower.length && (key.drive > 0 || r.t > 240)) {
      go(r, 'floats')
      r.float.d = drift.near(c.at[0], c.at[2]).d
      r.float.v = 1
    }
  } else if (r.now === 'floats') {
    if (river(r, s, key)) {
      go(r, 'beach')
      s.held = null
    }
  } else if (r.now === 'beach') beach(r, s, w, c, key)
  else west(r, s, w, c, key)
}

function onRoad(r: Run, s: State, w: World, c: Car, key: Required<Input>): void {
  road(r, s, w, key)
  knowsTheWay(r, s, key)
  if (r.off > 1) r.first++
  if (s.tick > 60 && !r.off) once(r, s, 'PRESS W FOR WEST.')
  r.fuel = Math.max(0, r.fuel - (Math.abs(c.v) * DT) / 5)
  const greg = r.oxen[0]!
  if (r.most === 0) {
    if (c.at[0] < 108) once(r, s, 'THERE IS NO BRIDGE.')
    // His feet are wet.
    if (greg.at[0] < 80 && heightAt(w.land, greg.at[0], greg.at[2]) < WATER - 0.1) {
      go(r, 'looks')
      s.held = 'trailWest'
      c.v = 0
      say(s, 'halt', 2, greg.at)
    }
  } else if (onPlate(c)) {
    go(r, 'west')
    r.done = true
    say(s, 'west', 5, c.at)
  }
}

function atBank(r: Run, s: State): void {
  const c = s.ride as Car
  c.v *= 0.8
  c.steer *= 0.9
  if (r.t === LOOKS.sure - 6) tell(r, s, 'GREG DOES NOT SWIM.')
  if (r.t < LOOKS.leaps) return
  r.team = []
  up(r, s, 0, 52)
  // They duck.
  go(r, 'sits')
  tell(r, s, 'GREG WILL RIDE.')
}

/** One after the other they get down, and all of them pull. */
function beach(r: Run, s: State, w: World, c: Car, key: Required<Input>): void {
  if (r.tower.length && r.t % 16 === 4) {
    const all = seats(r, frameOf(c), sagOf(r))
    const i = r.tower.pop()!
    down(r, s, i, all[r.tower.length]!.o, 'yoke', c.at)
    if (i === 0) tell(r, s, r.most > 1 ? 'EVERYBODY WILL WALK NOW.' : 'GREG WILL WALK NOW.')
  }
  sway(r, c.roll, 0)
  road(r, s, w, key)
  heads(r, w, c)
  if (!r.tower.length && r.oxen.every((o) => o.where !== 'leaps')) {
    // Greg goes in front.
    r.team.sort((a, b) => a - b)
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

function west(r: Run, s: State, w: World, c: Car, key: Required<Input>): void {
  road(r, s, w, key)
  if (r.t === WEST.reached) tell(r, s, 'YOU HAVE REACHED THE WEST.')
  if (r.t === WEST.nothing) tell(r, s, 'THERE IS NOTHING HERE YET.')
  if (r.t !== WEST.list) return
  const ashore = r.pegs.filter((p) => p.where === 'roof').length
  const fish = r.pegs.reduce((n, p) => n + p.fish, 0)
  r.list = [
    `OXEN ..... ${r.team.length}${r.best > r.team.length ? `  BEST ${r.best}` : ''}`,
    `VIEWERS .. ${ashore} OF 4`,
    ...(r.goods ? [r.goods.what === 'piano' ? `PIANO .... ${r.rounds ? 'WET' : 'DRY'}` : `BARRELS .. ${r.rounds ? '3' : '4'}`] : []),
    `FISH ..... ${fish}`,
  ].map((text, i) => ({ text, tick: s.tick + i * 24 }))
}

/** Where the next ox will sit. */
export const top = (r: Run, c: Car) => seats(r, frameOf(c), sagOf(r)).at(-1)!
export const roofOf = (c: Car) => atIn(frameOf(c), SEAT)

/** For the page and the checks: Greg sits, and they float. */
export function afloat(r: Run, s: State): void {
  const c = s.ride as Car
  const p = drift.at(22, 0)
  c.at = [p.x, WATER - DEEP, p.z]
  c.yaw = p.yaw
  Object.assign(r.oxen[0]!, { where: 'rides', at: c.at })
  Object.assign(r, { tower: [0], team: [], most: 1, off: 99, room: 1 })
  r.float.d = 22
  s.held = 'trailWest'
  toss(r.pegs, 0.8)
  go(r, 'floats')
}
