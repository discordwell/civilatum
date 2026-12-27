import { inPicture, type Camera } from './camera'
import { CARDS, STOPS } from './content'
import { DT, GRAVITY, configOf, end, glimpse, has, moment, on, reachGoal, toast } from './core'
import { fuelPercent, shows } from './hudText'
import { hash2, len, nextRand, scale, type Vec3 } from './math'
import { pictureCamera } from './picture'
import type { BugId, BuildConfig, CarBuild, Cloud, DriveState, Passenger, PassengerName } from './types'
import { ROAD_HALF, groundHeight, roadX } from './world'

// The systems around the car: gates, supplies, the storm, stops and their cards, the family, clouds and repairs. Each runs only in builds that have its feature. Bug switches sit where they break things.

/** One tick of everything that is not the car's own motion. `prev` is where the car was a tick ago. */
export function stepRun(s: DriveState, prev: Vec3): void {
  const cfg = configOf(s)
  const car = s.car
  const goal = cfg.goal
  if (goal.kind === 'score' && s.score >= goal.target) reachGoal(s)
  if (goal.kind === 'distance' && car.pos[2] - s.startZ >= goal.target) reachGoal(s)
  if (has(s, 'track')) gates(s, prev)
  if (has(s, 'wagon')) supplies(s)
  if (has(s, 'storm')) storm(s)
  if (has(s, 'wagon')) stops(s)
  if (has(s, 'family')) family(s)
  if (has(s, 'track')) clouds(s)
  if (has(s, 'packing')) repairs(s)
  // The roadside is soft: leaving the highway costs speed, so the road is the fast way.
  if (cfg.world === 'highway' && car.grounded && Math.abs(car.pos[0] - roadX(car.pos[2])) > ROAD_HALF + 2) {
    car.vel = scale(car.vel, 1 - 1.2 * DT)
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Gates: arches round the lot, checkpoint banners on the highway

function gates(s: DriveState, prev: Vec3): void {
  const car = s.car
  const lot = configOf(s).world === 'lot'
  s.gates.forEach((g, i) => {
    const fx = Math.sin(g.yaw)
    const fz = Math.cos(g.yaw)
    const before = (prev[0] - g.x) * fx + (prev[2] - g.z) * fz
    const after = (car.pos[0] - g.x) * fx + (car.pos[2] - g.z) * fz
    if (!(before < 0 && after >= 0)) return
    const side = (car.pos[0] - g.x) * fz - (car.pos[2] - g.z) * fx
    if (Math.abs(side) > g.width / 2) return
    if (i !== s.lap.next) return
    const finish = lot && i === s.gates.length - 1
    if (on(s, 'gatesShuffled')) {
      // The counter jumps to full and the next gate wanted is any gate but the finish, so the lap never ends. The
      // pick hashes the tick instead of rolling the run's dice, so the bug changes nothing else. From here on the
      // counter is wrong wherever the HUD shows it, and the gate's toast says so while it is up (screen.ts).
      s.lap.passed = lot ? s.gates.length - 1 : s.gates.length
      s.lap.next = Math.floor(hash2(s.tick, i, 5) * (lot ? s.gates.length - 1 : s.gates.length))
      s.glitch.gatesWrong = true
      const counter = lot ? `GATE ${s.lap.passed}/${s.gates.length - 1}` : `CHECKPOINT ${s.lap.passed}/${s.gates.length}`
      toast(s, counter, { bugs: ['gatesShuffled'] })
      return
    }
    if (finish) {
      const time = s.t - s.lap.startT
      s.lap.laps++
      s.lap.best = s.lap.best === null ? time : Math.min(s.lap.best, time)
      s.lap.next = 0
      s.lap.passed = 0
      s.lap.startT = s.t
      if (configOf(s).goal.kind === 'lap') reachGoal(s)
      else {
        s.score += 500
        toast(s, 'LAP +500')
      }
      return
    }
    s.lap.next = (s.lap.next + 1) % s.gates.length
    s.lap.passed++
    if (lot) {
      if (configOf(s).goal.kind === 'score') {
        s.score += 150
        toast(s, `GATE ${s.lap.passed}/${s.gates.length - 1}  +150`)
      } else toast(s, `GATE ${s.lap.passed}/${s.gates.length - 1}`)
    } else toast(s, `CHECKPOINT ${s.lap.passed}/${s.gates.length}`)
  })
}

// ---------------------------------------------------------------------------------------------------------------
// Fuel and snacks

function supplies(s: DriveState): void {
  const car = s.car
  const speed = Math.hypot(car.vel[0], car.vel[2])
  const burn = (speed * DT) / 2000
  if (on(s, 'fuelBackwards')) {
    // The tank fills as you drive, past full: the gauge reads 112%. It is on screen for a second each time the gauge's
    // number steps up, and whenever it reads over 100% (screen.ts). A fuller tank the gauge still rounds to the same
    // number looks exactly like a clean one.
    const before = fuelPercent(s.fuel)
    s.fuel += burn
    if (shows(s, 'fuel') && fuelPercent(s.fuel) > before) glimpse(s, 'fuelBackwards', 1)
  } else s.fuel = Math.max(0, s.fuel - burn)
  if (s.fuel <= 0 && speed < 0.5 && s.card === null) end(s, 'fuel')
  s.snacks = Math.max(0, s.snacks - DT / 150)
}

// ---------------------------------------------------------------------------------------------------------------
// The storm

/** The storm's own speed, m/s. A car that averages less is caught: the driver who lets go of W one second in two. */
const STORM_SPEED = 13
/**
 * How far behind a car that keeps ahead of it the storm lets itself fall, in metres, and how fast it closes what is
 * past that, per second: a car on the gas keeps it about 100 m back. When it only crept along at its own speed, a car
 * that drove well was 250 to 550 m ahead by the middle of the drive, and stops of 5 to 10 s cost nothing
 * (verify-builds2-w3e-r1). Held 45 m back instead, 4 s pinned on a wreck or a slow stretch in Chrome's input lag was the
 * end: the leash leaves room for a mistake, and the surge below catches the stop.
 */
const STORM_LEASH = 90
const STORM_PULL = 1
/**
 * A driver who lets go of the throttle draws the storm on: after STORM_GRACE s with no throttle key down it comes on
 * STORM_SURGE m/s faster every second, to STORM_SURGE_MAX more. A 5 s stop anywhere in the drive is caught, a pause of
 * 3 s is not, and 5 s pinned on a wreck with W held is not (measured with keyboard.check.ts, 2026-12-17).
 */
const STORM_GRACE = 1.5
const STORM_SURGE = 10
const STORM_SURGE_MAX = 30

function storm(s: DriveState): void {
  const car = s.car
  if (nextRand(s) < DT * 0.5) s.flash = 1
  // The car pulls over to read a stop's card, and the storm waits. What a choice costs, it says (CardChoice.storm).
  if (s.card) return
  const gap = (car.pos[2] - s.storm.z) * s.storm.dir
  const surge = Math.min(STORM_SURGE_MAX, STORM_SURGE * Math.max(0, s.idle - STORM_GRACE))
  const pull = s.storm.dir > 0 ? STORM_PULL * Math.max(0, gap - STORM_LEASH) + surge : 0
  s.storm.z += s.storm.dir * (STORM_SPEED + pull) * DT
  if (s.storm.dir > 0 && s.storm.z > car.pos[2] - 2) end(s, 'storm')
  // stormAhead: it comes down the road at you.
  if (s.storm.dir < 0 && s.storm.z < car.pos[2] + 2) end(s, 'storm')
}

/** 0 when the storm is far, 1 when it is on the bumper. */
export function stormNear(s: DriveState): number {
  if (!has(s, 'storm') || s.phase === 'pack') return 0
  const gap = Math.abs(s.car.pos[2] - s.storm.z)
  return Math.max(0, Math.min(1, 1 - (gap - 10) / 140))
}

// ---------------------------------------------------------------------------------------------------------------
// Stops along the long road, each with a card

/**
 * The bug that, once on, holds the car for good before this build's goal: stopEverySecond brings the first stop's card
 * back every second. Filed, it ends the drive 2 s after it takes hold (engine closeWhenDone), and no goal is in reach
 * until it is fixed: the Roblox window says so before Play (verify-playtest-w3k-r1: Trail West promised its three stops
 * over a filed stop card).
 */
export function carHolders(cfg: BuildConfig): BugId[] {
  const st = STOPS[cfg.id as CarBuild]
  if (!cfg.features.includes('wagon') || !st || st.cards.length === 0) return []
  const g = cfg.goal
  const cardFirst = g.kind === 'stops' ? g.count > 1 : g.kind === 'distance' && st.at[0]! < g.target
  return cardFirst ? ['stopEverySecond'] : []
}

function stops(s: DriveState): void {
  const car = s.car
  const st = s.stops
  s.waitLeft = Math.max(0, s.waitLeft - DT)
  const again = s.glitch.cardAgain
  if (again !== null && s.t >= again.at && s.card === null) {
    // stopEverySecond: the card you just answered is back.
    const last = st.cards[st.reached - 1]
    s.glitch.cardAgain = null
    if (last) openCard(s, last, st.reached - 1, again.n)
  }
  if (st.reached >= st.at.length) return
  if (car.pos[2] - s.startZ < st.at[st.reached]!) return
  const i = st.reached
  st.reached++
  const goal = configOf(s).goal
  if (goal.kind === 'stops' && st.reached >= goal.count) {
    toast(s, 'You made it')
    reachGoal(s)
    return
  }
  const card = st.cards[i]
  if (card) openCard(s, card, i)
}

function openCard(s: DriveState, card: string, stop: number, reopened = 0): void {
  s.card = { card, openedAt: s.t, stop, reopened }
}

/** A card waits this long for an answer, then the first choice is taken, so no playtest stalls on one. */
export const CARD_PATIENCE = 8

export function answerCard(s: DriveState, choice: 0 | 1): void {
  const open = s.card
  if (!open) return
  const def = CARDS[open.card]
  s.card = null
  if (def) {
    const c = def.choices[choice]
    // A card never fills the tank past full; a tank fuelBackwards overfilled stays overfull.
    s.fuel = Math.min(Math.max(1, s.fuel), Math.max(0, s.fuel + (c.fuel ?? 0)))
    s.snacks = clamp01(s.snacks + (c.snacks ?? 0))
    s.waitLeft = c.wait ?? 0
    if (c.storm && has(s, 'storm')) s.storm.z += s.storm.dir * c.storm
    if (c.dog) addDog(s)
    toast(s, c.result)
  }
  if (on(s, 'stopEverySecond')) s.glitch.cardAgain = { at: s.t + 1, n: open.reopened + 1 }
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

// ---------------------------------------------------------------------------------------------------------------
// The family

export const FAMILY_COLORS: Record<PassengerName, Vec3> = {
  Dad: [0.2, 0.4, 0.8],
  Mom: [0.8, 0.25, 0.4],
  Kid: [0.95, 0.75, 0.2],
  Grandma: [0.6, 0.45, 0.75],
  Dog: [0.55, 0.38, 0.2],
}

export function passenger(name: PassengerName, seat: number, inTrunk = false): Passenger {
  return { name, color: FAMILY_COLORS[name], seat, out: false, inTrunk, pos: [0, 0, 0] }
}

export function addDog(s: DriveState): void {
  if (s.family.some((p) => p.name === 'Dog')) return
  s.family.push(passenger('Dog', 4))
  seatTheDog(s)
}

/** dogDriving: the dog takes the wheel and Dad goes in the back. */
export function seatTheDog(s: DriveState): void {
  if (!on(s, 'dogDriving')) return
  const dog = s.family.find((p) => p.name === 'Dog')
  const dad = s.family.find((p) => p.name === 'Dad')
  if (!dog || !dad) return
  dog.seat = 0
  dad.seat = 4
}

function family(s: DriveState): void {
  const car = s.car
  if (!on(s, 'grandmaRoof')) return
  const gran = s.family.find((p) => p.name === 'Grandma')
  if (gran && !gran.out && !gran.inTrunk && car.bounces > 0) {
    // The first bounce throws her off; she stands on the road behind, waving (screen.ts keeps her on screen while a
    // camera sees her).
    gran.out = true
    gran.pos = [car.pos[0], groundHeight(configOf(s).world, s.ramps, car.pos[0], car.pos[2]), car.pos[2]]
    toast(s, 'Grandma fell off the roof', { bugs: ['grandmaRoof'] })
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Clouds, and cloudsFall

function clouds(s: DriveState): void {
  const cfg = configOf(s)
  for (const c of s.clouds) {
    if (c.state !== 'falling') continue
    c.vy -= GRAVITY * DT
    c.pos[1] += c.vy * DT
    const g = groundHeight(cfg.world, s.ramps, c.pos[0], c.pos[2])
    if (c.pos[1] - c.size[1] <= g) {
      c.pos[1] = g + c.size[1]
      c.vy = 0
      c.state = 'down'
      s.flash = Math.max(s.flash, 0.25)
    }
  }
  // The bug is on screen while the picture shows a cloud that fell or is falling (screen.ts).
  if (on(s, 'cloudsFall')) dropCloud(s, pictureCamera(s))
}

function dropCloud(s: DriveState, cam: Camera): void {
  if (s.t < s.glitch.nextCloud) return
  const cfg = configOf(s)
  const car = s.car
  s.glitch.nextCloud = s.t + 3
  // A sky cloud drops straight down onto the course, one that lands in the picture: of those, the one nearest a point
  // 90 m ahead of the car, far enough that the car has not passed it by the time it lands.
  const ahead: Vec3 = [car.pos[0] + Math.sin(car.yaw) * 90, 0, car.pos[2] + Math.cos(car.yaw) * 90]
  let drop: Cloud | null = null
  let nearest = Infinity
  for (const c of s.clouds) {
    if (c.state !== 'sky') continue
    const d = Math.hypot(c.pos[0] - ahead[0], c.pos[2] - ahead[2])
    if (d >= nearest) continue
    const landed: Vec3 = [c.pos[0], groundHeight(cfg.world, s.ramps, c.pos[0], c.pos[2]) + c.size[1], c.pos[2]]
    if (!inPicture(s, cam, landed)) continue
    nearest = d
    drop = c
  }
  if (drop) drop.state = 'falling'
}

// ---------------------------------------------------------------------------------------------------------------
// Repairs, and tapeBall

function repairs(s: DriveState): void {
  const car = s.car
  if (car.partsLost > 0 && s.repairs > 0 && s.repairAt === null) s.repairAt = s.t + 1.5
  if (s.repairAt !== null && s.t >= s.repairAt) {
    s.repairAt = null
    if (car.partsLost > 0 && s.repairs > 0) {
      car.partsLost--
      s.repairs--
      // tapeBall: every repair wraps three more bands round the whole car, so two repairs make a ball of it.
      if (on(s, 'tapeBall')) car.tape += 3
      toast(s, on(s, 'tapeBall') ? `Taped it back on (${car.tape} rolls so far)` : 'Taped the door back on')
    }
  }
}

/** The near-miss check, for moments: passing a wreck fast and close. */
export function nearMiss(s: DriveState, d: number, r: number): void {
  if (d < r + 1.5 && len(s.car.vel) > 15 && s.t - s.lastNearMiss > 2) {
    s.lastNearMiss = s.t
    moment(s, { kind: 'nearMiss', t: s.t, weight: 1 })
  }
}
