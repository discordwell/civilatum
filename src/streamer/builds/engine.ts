import { BUG_IDS, BUGS } from './bugs'
import { STOPS, cargoDef } from './content'
import {
  DT,
  GOAL_LINGER,
  GRAVITY,
  HELD_LINGER,
  PAUSE_SLACK,
  configOf,
  driveTime,
  end,
  floorGone,
  glimpse,
  has,
  moment,
  on,
  reachGoal,
  ticksDriven,
  toast,
} from './core'
import { BUILDS } from './ladder'
import {
  add,
  clamp,
  dot,
  len,
  nextRand,
  norm,
  qFromUpForward,
  qIdentity,
  qIntegrate,
  qSlerp,
  qYaw,
  rotate,
  scale,
  sub,
  type Vec3,
} from './math'
import { newPacking, packedSupplies, stepPacking } from './packing'
import { PICTURE, newChaseView, stepView } from './picture'
import { CARD_PATIENCE, addDog, answerCard, nearMiss, passenger, seatTheDog, stepRun, togglePause } from './run'
import { showBugs } from './screen'
import type { BugId, BuildConfig, BuildId, DriveInput, DriveState } from './types'
import {
  LOT_PADS,
  PAD_RADIUS,
  PROP_RADIUS,
  PROP_SPINE,
  VOID,
  WATER_Y,
  groundHeight,
  groundNormal,
  isPaved,
  layout,
  riverDepth,
  terrainHeight,
} from './world'

// The shared driving engine. Pure: no DOM, no clock, no Math.random. One call to step() is one fixed 1/60 s tick, so
// a seed and an input log replay a playtest exactly, in a test or in the browser.

const RIDE = 0.95
const RIDE_SCRAPE = 0.5
/** The car's footprint for hitting things, a circle of this radius round its middle. */
export const CAR_RADIUS = 1.5
const TAU = Math.PI * 2
/**
 * Where the sky ends: a car that floats (gravityQuits) or bounces (bounceDoubles) past it respawns. Low enough that
 * either gag lasts about six seconds, not the twenty it took to rise 260 m: long enough to laugh, short enough to play.
 */
const ATMOSPHERE = 120
/** gravityQuits: the upward pull on a car with no gravity. */
const FLOAT_LIFT = 4
/** gravityQuits: how fast a floating car loses its speed across the ground, per second. */
const FLOAT_DRAG = 1.5
/** The release's title screen starts the game by itself after this long, so a playtest always ends. */
export const TITLE_SECONDS = 6

export function createDrive(build: BuildId, seed: number, bugs: readonly BugId[], known: readonly BugId[] = []): DriveState {
  const cfg: BuildConfig = BUILDS[build]
  const dice = { rng: seed | 0 }
  const world = layout(cfg, dice)
  const features = new Set(cfg.features)
  const stops = STOPS[build] ?? { at: [], cards: [] }
  const s: DriveState = {
    build,
    // In table order, without repeats, and only bugs whose feature this build has: nothing else can show.
    bugs: BUG_IDS.filter((b) => bugs.includes(b) && features.has(BUGS[b].feature)),
    seed,
    rng: dice.rng,
    tick: 0,
    t: 0,
    phase: features.has('menus') ? 'title' : features.has('packing') ? 'pack' : 'drive',
    driveStart: 0,
    driveStartTick: 0,
    paused: false,
    softlocked: false,
    car: {
      pos: [...world.spawn.pos],
      vel: [0, 0, 0],
      rot: qYaw(world.spawn.yaw),
      spin: [0, 0, 0],
      yaw: world.spawn.yaw,
      yawRate: 0,
      against: false,
      grounded: true,
      wrecked: 0,
      air: { pitch: 0, roll: 0, yaw: 0, time: 0 },
      held: { pitch: 0, spin: 0 },
      wheelsOn: true,
      partsLost: 0,
      bounces: 0,
      burst: 0,
      tape: 0,
    },
    view: newChaseView(),
    screen: PICTURE,
    onCar: {},
    loose: [],
    ramps: world.ramps,
    props: world.props,
    gates: world.gates,
    lap: { next: 0, passed: 0, laps: 0, startT: 0, best: null },
    clouds: world.clouds,
    route: world.route,
    packing: features.has('packing') ? newPacking(bugs.includes('familyInTrunk')) : null,
    family: [],
    fuel: features.has('supplies') ? 0.85 : 1,
    snacks: 0.8,
    morale: 0.8,
    storm: { z: world.spawn.pos[2] - 70, dir: 1 },
    idle: 0,
    stops: { at: [...stops.at], cards: [...stops.cards], reached: 0 },
    card: null,
    waitLeft: 0,
    repairs: 0,
    repairAt: null,
    night: 0,
    lights: false,
    rain: 0,
    voice: null,
    nextVoice: 6,
    score: 0,
    combo: 0,
    spawn: { pos: [...world.spawn.pos], yaw: world.spawn.yaw },
    safe: { pos: [...world.spawn.pos], yaw: world.spawn.yaw },
    safeAt: 0,
    startZ: world.spawn.pos[2],
    lastNearMiss: -9,
    hornOn: false,
    hornAt: 0,
    glitch: {
      spin: 0,
      noGravity: false,
      floorGoneAt: 0,
      cargoGone: false,
      held: 0,
      nextCloud: 2,
      cardAgain: null,
      gatesWrong: false,
      launched: false,
      fromSky: false,
    },
    flash: 0,
    wet: false,
    stats: { distance: 0, topSpeed: 0, airtime: 0, tricks: 0, crashes: 0, respawns: 0, falls: 0 },
    seen: {},
    found: [],
    known: [],
    moments: [],
    toasts: [],
    goalReached: false,
    goalAt: null,
    kept: null,
    stampable: [...cfg.features],
    closing: null,
    endReason: null,
  }
  s.known = s.bugs.filter((b) => known.includes(b))
  s.glitch.floorGoneAt = 3 + nextRand(s) * 3
  if (on(s, 'stormAhead')) s.storm = { z: s.startZ + 320, dir: -1 }
  if (features.has('family')) {
    const trunk = on(s, 'familyInTrunk')
    s.family = [passenger('Dad', 0), passenger('Mom', 1, trunk), passenger('Kid', 2, trunk), passenger('Grandma', 3, trunk)]
    // Before packing exists the dog simply comes along; from Last Exit on, it comes if you pack its crate.
    if (!features.has('packing')) addDog(s)
  }
  seatTheDog(s)
  return s
}

/** One tick: the world moves, the camera follows it, and then what the picture shows is counted. */
export function step(s: DriveState, input: DriveInput): void {
  if (s.phase === 'over') return
  if (input.screen !== undefined) s.screen = input.screen ?? PICTURE
  tick(s, input)
  stepView(s)
  showBugs(s)
  closeWhenDone(s)
}

/**
 * A test does not outstay its point (play3-season: a cleared Flip Lot ran on to its 60 s cap, and Trail West's stop
 * card held the car at Dry Fork until the cap after its bug was filed). Once the goal is reached with nothing left to
 * find (every bug the build carries is filed, before this test or in it, or it carries none), the drive ends itself
 * GOAL_LINGER seconds later; once a filed bug holds the car for good, HELD_LINGER seconds later. Counted in ticks, so a
 * pause does not hold it off.
 */
function closeWhenDone(s: DriveState): void {
  if (s.phase !== 'drive') return
  if (s.closing) {
    if (s.tick >= s.closing.tick) end(s, s.closing.why)
    return
  }
  const filed = (b: BugId) => s.found.includes(b) || s.known.includes(b)
  const bug = holdsTheCar(s)
  if (bug && filed(bug)) s.closing = { tick: s.tick + Math.round(HELD_LINGER / DT), why: 'held', bug }
  else if (s.goalReached && s.bugs.every(filed)) s.closing = { tick: s.tick + Math.round(GOAL_LINGER / DT), why: 'goal', bug: null }
}

/** The bug that holds the car for good, if one does: pauseSoftlock's lock, or stopEverySecond's card come back. */
function holdsTheCar(s: DriveState): BugId | null {
  if (s.softlocked) return 'pauseSoftlock'
  if (s.card && s.card.reopened > 0) return 'stopEverySecond'
  return null
}

/**
 * A bug that is the way the car moves shows in its motion now, and for `hold` seconds more. It is on screen on the
 * ticks the picture has the car (cameraStuck can lose it), which screen.ts works out once the camera has moved.
 */
function onCar(s: DriveState, bug: BugId, hold = 0): void {
  if (!on(s, bug)) return
  const until = s.t + hold
  if ((s.onCar[bug] ?? -1) < until) s.onCar[bug] = until
}

function tick(s: DriveState, input: DriveInput): void {
  s.tick++
  if (s.card && input.choice !== null) answerCard(s, input.choice)
  else if (s.card && s.tick - s.card.openedTick >= CARD_PATIENCE * 60) answerCard(s, 0)
  else if (input.pause && has(s, 'menus') && s.phase === 'drive' && !s.card) togglePause(s)
  if (s.paused) {
    // The world stands still, but the cap still counts, so pausing cannot make a playtest endless.
    capTime(s)
    return
  }
  s.t += DT
  s.flash = Math.max(0, s.flash - DT * 3)
  if (s.phase === 'title') {
    if (input.start || s.t >= TITLE_SECONDS) s.phase = s.packing ? 'pack' : 'drive'
    if (s.phase === 'drive') startDrive(s)
    return
  }
  if (s.phase === 'pack') {
    if (stepPacking(s, input)) startDrive(s)
    return
  }
  const cfg = configOf(s)
  if (!has(s, 'car')) {
    capTime(s)
    return
  }
  const car = s.car
  const prev: Vec3 = [...car.pos]
  const horn = input.horn || on(s, 'hornStuck')
  if (horn && !s.hornOn) s.hornAt = s.t
  s.hornOn = horn
  // cameraStuck shows once the car is far enough from the spawn to look smaller than the chase camera ever draws it:
  // 8 m out it is 18 m from the stuck eye, against 8.5 m behind it when followed.
  if (on(s, 'cameraStuck') && Math.hypot(car.pos[0] - s.spawn.pos[0], car.pos[2] - s.spawn.pos[2]) > 8) {
    glimpse(s, 'cameraStuck', car.pos)
  }
  const throttle = controlThrottle(s, input)
  const air = airControls(s, input)
  car.yawRate = 0
  if (car.burst > 0) stepBurst(s)
  else if (car.wrecked > 0) stepWreck(s)
  else if (car.grounded) stepGround(s, cfg, input, throttle)
  else stepAir(s, cfg, air)
  stepLoose(s)
  hitProps(s, cfg)
  // Letting go of the throttle while the game holds the car (a stop's card or wait, a wreck) is not stopping.
  const held = s.card !== null || s.waitLeft > 0 || car.wrecked > 0 || car.burst > 0
  s.idle = input.throttle !== 0 || held ? 0 : s.idle + DT
  stepRun(s, prev)
  capTime(s)
}

/** What the throttle does this tick, after the things that override it: a stop, a softlock, an empty tank. */
export function controlThrottle(s: DriveState, input: DriveInput): number {
  let t = input.throttle
  if (on(s, 'reverseOnly') && t > 0) t = -t
  if (has(s, 'supplies') && s.fuel <= 0) t = Math.min(0, t)
  if (s.card !== null || s.waitLeft > 0) t = 0
  if (s.softlocked) t = 0
  return t
}

/**
 * The pitch and spin that turn the car in the air this tick. A key held down since the car was last on its wheels is
 * still driving: verify-builds-w2-r2 found that holding W over a highway ramp flipped the car onto its roof every
 * time. It counts once let go, or pressed the other way.
 */
function airControls(s: DriveState, input: DriveInput): AirControls {
  const car = s.car
  const pitch = Math.sign(input.pitch)
  const spin = Math.sign(input.spin)
  if (car.grounded || car.wrecked > 0 || car.burst > 0) {
    car.held = { pitch, spin }
    return { pitch: 0, spin: 0 }
  }
  if (pitch !== car.held.pitch) car.held.pitch = 0
  if (spin !== car.held.spin) car.held.spin = 0
  return { pitch: car.held.pitch === 0 ? input.pitch : 0, spin: car.held.spin === 0 ? input.spin : 0 }
}

function capTime(s: DriveState): void {
  const cfg = configOf(s)
  if (s.phase !== 'drive') return
  if (driveTime(s) >= cfg.seconds || ticksDriven(s) >= cfg.seconds + PAUSE_SLACK) end(s, 'time')
}

function startDrive(s: DriveState): void {
  s.phase = 'drive'
  s.driveStart = s.t
  s.driveStartTick = s.tick
  s.nextVoice = s.t + 4
  s.glitch.nextCloud = s.t + 2
  if (!s.packing) return
  const got = packedSupplies(s.packing)
  s.fuel = Math.min(1, 0.5 + 0.3 * got.cans)
  s.repairs = got.repairs
  s.snacks = Math.min(1, 0.3 + 0.35 * got.snacks)
  if (got.dog) addDog(s)
  toast(s, got.cans === 0 ? 'No gas cans packed. Bold.' : `Packed ${got.things} things. Go!`)
}

/** The playtest is over before its goal or cap: Esc, or the window closed. */
export function quit(s: DriveState): void {
  end(s, 'quit')
}

// ---------------------------------------------------------------------------------------------------------------
// Driving

function ground(s: DriveState, x: number, z: number): number {
  if (floorGone(s)) return VOID
  return groundHeight(configOf(s).world, s.ramps, x, z, on(s, 'riverFloor'))
}

function stepGround(s: DriveState, cfg: BuildConfig, input: DriveInput, throttle: number): void {
  const car = s.car
  const bed = on(s, 'riverFloor')
  const n = groundNormal(cfg.world, s.ramps, car.pos[0], car.pos[2], bed)
  const heading: Vec3 = [Math.sin(car.yaw), 0, Math.cos(car.yaw)]
  const fwd = norm(sub(heading, scale(n, dot(heading, n))))
  let speed = dot(car.vel, fwd)
  const side = sub(sub(car.vel, scale(fwd, speed)), scale(n, dot(car.vel, n)))
  const top = car.wheelsOn ? cfg.car.topSpeed * (1 - 0.12 * car.partsLost) : 4
  const backTop = on(s, 'reverseOnly') ? 12 : 8
  if (throttle > 0) {
    if (speed < top) speed = Math.min(top, speed + cfg.car.accel * throttle * DT)
  } else if (throttle < 0) {
    if (speed > 0.5) speed -= cfg.car.brake * -throttle * DT
    else speed = Math.max(-backTop, speed - cfg.car.accel * 0.6 * -throttle * DT)
  }
  const pullingOver = s.card !== null || s.waitLeft > 0
  speed -= speed * (pullingOver ? 4 : throttle === 0 ? 0.9 : 0.15) * DT
  if (speed > top) speed -= (speed - top) * 2 * DT
  if (s.softlocked) speed = 0
  if (on(s, 'reverseOnly') && input.throttle > 0 && speed < -3) onCar(s, 'reverseOnly', 0.5)

  // The river drags at the car, at the surface or, with riverFloor, along the bottom.
  const inRiver = riverDepth(car.pos[2]) > 0.05
  s.wet = inRiver && !bed
  if (inRiver) speed -= speed * (bed ? 2.2 : 1.4) * DT

  const steer = on(s, 'steerInverted') ? -input.steer : input.steer
  // The tyres grip by how fast the car rolls, or, pressed against something with the throttle down, by how fast its
  // wheels spin there: a car nose first against a wreck can still turn its nose off it.
  const spinning = car.against ? SCRUB * Math.abs(throttle) : 0
  const grip = Math.min(1, Math.max(Math.abs(speed), spinning) / 5)
  let yawRate = -cfg.car.turnRate * steer * grip * Math.sign(speed || 1)
  if (s.glitch.spin !== 0) {
    yawRate += s.glitch.spin
    onCar(s, 'spinForever')
  }
  car.yaw += yawRate * DT
  car.yawRate = yawRate
  if (on(s, 'steerInverted') && Math.abs(input.steer) > 0.4 && Math.abs(speed) > 3) {
    s.glitch.held += DT
    if (s.glitch.held > 0.4) onCar(s, 'steerInverted', 0.5)
  } else s.glitch.held = 0

  // iceRoad: paved ground keeps all the sideways speed, so the car slides like a puck.
  const icy = on(s, 'iceRoad') && isPaved(cfg.world, car.pos[0], car.pos[2])
  const kept = icy ? 1 : Math.pow(1 - cfg.car.grip, DT)
  if (icy && len(side) > 3) onCar(s, 'iceRoad', 0.5)
  car.vel = add(scale(fwd, speed), scale(side, kept))
  car.pos = add(car.pos, scale(car.vel, DT))

  const ride = car.wheelsOn ? RIDE : RIDE_SCRAPE
  const g = ground(s, car.pos[0], car.pos[2])
  if (car.pos[1] - ride > g + 0.35) {
    takeOff(s)
    return
  }
  car.pos[1] = g + ride
  const n2 = groundNormal(cfg.world, s.ramps, car.pos[0], car.pos[2], bed)
  car.rot = qSlerp(car.rot, qFromUpForward(n2, [Math.sin(car.yaw), 0, Math.cos(car.yaw)]), 0.35)
  car.spin = [0, 0, 0]
  s.stats.distance += Math.abs(speed) * DT
  s.stats.topSpeed = Math.max(s.stats.topSpeed, Math.abs(speed))
  if (bed && car.pos[1] < WATER_Y - 0.6) onCar(s, 'riverFloor', 0.5)

  if (on(s, 'wheelsOff') && car.wheelsOn && Math.abs(speed) > 9) dropWheels(s)
  if (on(s, 'cargoYeet') && !s.glitch.cargoGone && driveTime(s) > 2.5 && Math.abs(speed) > 8) yeetCargo(s)

  if (s.t - s.safeAt > 1 && n2[1] > 0.95 && riverDepth(car.pos[2]) === 0 && s.ramps.every((r) => Math.hypot(r.x - car.pos[0], r.z - car.pos[2]) > r.length)) {
    s.safe = { pos: [...car.pos], yaw: car.yaw }
    s.safeAt = s.t
  }
}

/** How fast the wheels of a car pushing against something spin, m/s, for the grip they give the steering. */
const SCRUB = 2.5

function takeOff(s: DriveState): void {
  const car = s.car
  car.grounded = false
  car.air = { pitch: 0, roll: 0, yaw: 0, time: 0 }
}

type AirControls = Pick<DriveInput, 'pitch' | 'spin'>

/**
 * How hard the steering keys spin the car in the air, against the flip keys' airTurn. A and D also steer, and a player
 * still steers at the road in the air: a tap turns the car about 30 degrees on a highway hop, so it lands on its wheels
 * and skids on; held through a long jump it spins round. When they barrel-rolled it, a tap landed it on its side.
 */
const AIR_SPIN = 0.25
/** How fast a flip or a spin stops once its key is let go, per second. */
const AIR_STOP = 6

function stepAir(s: DriveState, cfg: BuildConfig, input: AirControls): void {
  const car = s.car
  const g = s.glitch.noGravity ? -FLOAT_LIFT : GRAVITY
  car.vel[1] -= g * DT
  if (s.glitch.noGravity) {
    // A car with no gravity drifts to a stop as it rises, so it floats up over the place it left, which the camera
    // looks down at (camera.ts): carried on at full speed it floated off the map into an empty sky.
    car.vel[0] -= car.vel[0] * FLOAT_DRAG * DT
    car.vel[2] -= car.vel[2] * FLOAT_DRAG * DT
  }
  car.pos = add(car.pos, scale(car.vel, DT))
  const right = rotate(car.rot, [1, 0, 0])
  const fwd = rotate(car.rot, [0, 0, 1])
  const up = rotate(car.rot, [0, 1, 0])
  if (has(s, 'tricks')) {
    // Up flips forward, down flips back, left and right spin the car round.
    const torque = add(scale(right, input.pitch * cfg.car.airTurn), scale(up, -input.spin * cfg.car.airTurn * AIR_SPIN))
    car.spin = add(car.spin, scale(torque, DT))
    // A key let go stops the turn it was making, so a flip ends where the key comes up. A key cannot hold half a
    // push, and when a released flip kept nearly all its speed, landing one on the keyboard took a press the other way
    // timed to a tenth of a second: the keyboard driver wrecked 6 to 9 times a run on Flip Lot (keyboard.check.ts).
    const free = AIR_STOP * DT
    const flip = dot(car.spin, right) * free * (1 - Math.abs(input.pitch))
    const turn = dot(car.spin, up) * free * (1 - Math.abs(input.spin))
    car.spin = sub(car.spin, add(scale(right, flip), scale(up, turn)))
    car.spin = scale(car.spin, 1 - 0.6 * DT)
  } else car.spin = scale(car.spin, 1 - 2 * DT)
  car.rot = qIntegrate(car.rot, car.spin, DT)
  car.air.pitch += dot(car.spin, right) * DT
  car.air.roll += dot(car.spin, fwd) * DT
  car.air.yaw += dot(car.spin, up) * DT
  car.air.time += DT
  s.stats.airtime += DT
  if (s.glitch.noGravity && car.vel[1] > 0) onCar(s, 'gravityQuits', 1)
  // A doubled bounce is on screen for its whole flight, and each flight is longer than the last.
  if (car.bounces > 0) onCar(s, 'bounceDoubles')

  if (s.glitch.launched) onCar(s, 'treeTrampoline')
  if (car.pos[1] < -60 || car.pos[1] > ATMOSPHERE) {
    // Off the edge of the map is the place's own fall, so it says so; a fall through the floor is the bug's joke.
    const offMap = terrainHeight(cfg.world, car.pos[0], car.pos[2]) === VOID
    if (car.pos[1] < 0 && offMap) s.stats.falls++
    respawn(s, car.pos[1] > 0 ? 'The car left the atmosphere' : offMap ? 'You fell off the map' : null)
    return
  }

  const ride = car.wheelsOn ? RIDE : RIDE_SCRAPE
  const gh = ground(s, car.pos[0], car.pos[2])
  if (car.pos[1] - ride > gh || car.vel[1] > 0) return
  // Fell below a floor that came back: only catch the car near the surface, or it would pop up through it.
  if (car.pos[1] - ride < gh - 1.5) return
  land(s, cfg, gh)
}

function land(s: DriveState, cfg: BuildConfig, gh: number): void {
  const car = s.car
  s.glitch.launched = false
  s.glitch.fromSky = false
  const bed = on(s, 'riverFloor')
  const n = groundNormal(cfg.world, s.ramps, car.pos[0], car.pos[2], bed)
  const up = rotate(car.rot, [0, 1, 0])
  const ride = car.wheelsOn ? RIDE : RIDE_SCRAPE
  car.pos[1] = gh + ride
  if (dot(up, n) < 0.55) {
    crash(s)
    return
  }
  const impact = -dot(car.vel, n)
  const jumped = car.air.time > 0.35
  if (has(s, 'tricks') && jumped) scoreTrick(s)
  const fwd = rotate(car.rot, [0, 0, 1])
  car.yaw = Math.atan2(fwd[0], fwd[2])
  const kept = on(s, 'bounceDoubles') ? 2 : cfg.car.bounce
  const out = impact * kept
  if (on(s, 'wheelsOff') && car.wheelsOn && impact > 4) dropWheels(s)
  if (on(s, 'cargoYeet') && !s.glitch.cargoGone && impact > 3) yeetCargo(s)
  if (on(s, 'landingExplodes') && jumped) {
    // The car bursts into its parts, which fly back together a second later.
    car.burst = 1
    car.vel = [0, 0, 0]
    car.spin = [0, 0, 0]
    car.grounded = true
    car.bounces = 0
    s.flash = Math.max(s.flash, 0.6)
    toast(s, 'BOOM')
    return
  }
  if (out > 2.5) {
    // Bounce: keep the sideways speed, send the vertical back up. The wheels hit the ground, so the car comes up level
    // and no longer turning: a flip landed a little past upright used to bounce on, still flipping, onto its roof.
    car.vel = add(car.vel, scale(n, impact + out))
    car.rot = qFromUpForward(n, fwd)
    car.spin = [0, 0, 0]
    car.bounces++
    car.air = { pitch: 0, roll: 0, yaw: 0, time: 0 }
    // With bounceDoubles on, every bounce is a doubled one, and the toast says how high this one will go.
    onCar(s, 'bounceDoubles')
    if (on(s, 'bounceDoubles')) toast(s, `BOING  ${Math.round((out * out) / (2 * GRAVITY))} m`, { bugs: ['bounceDoubles'] })
    return
  }
  car.grounded = true
  car.vel = sub(car.vel, scale(n, dot(car.vel, n)))
  car.spin = [0, 0, 0]
  car.bounces = 0
}

function stepBurst(s: DriveState): void {
  const car = s.car
  car.burst = Math.max(0, car.burst - DT)
  car.vel = [0, 0, 0]
  if (car.burst === 0) car.rot = qYaw(car.yaw)
}

function scoreTrick(s: DriveState): void {
  const a = s.car.air
  const flips = Math.round(Math.abs(a.pitch) / TAU)
  const rolls = Math.round(Math.abs(a.roll) / TAU)
  const spins = Math.round(Math.abs(a.yaw) / Math.PI)
  const parts: string[] = []
  if (flips > 0) parts.push(`${flips > 1 ? `${flips}x ` : ''}${a.pitch > 0 ? 'Frontflip' : 'Backflip'}`)
  if (rolls > 0) parts.push(`${rolls > 1 ? `${rolls}x ` : ''}Barrel Roll`)
  if (spins > 0) parts.push(`${spins * 180}`)
  let points = flips * 500 + rolls * 400 + spins * 150 + Math.round(a.time * 60)
  if (parts.length === 0) {
    if (a.time < 0.8) return
    parts.push(`Big Air ${Math.round(a.time * 10) / 10}s`)
  }
  // Flip Lot is scored on flips: a player who held W over the first jump long enough to flip is told how.
  const firstJump = flips + rolls === 0 && s.stats.tricks === 0
  const hint = firstJump && configOf(s).goal.kind === 'score' && s.car.held.pitch !== 0
  s.combo = flips + rolls > 0 ? s.combo + 1 : s.combo
  points *= Math.max(1, s.combo)
  // A trick's line gives these bugs away for as long as it shows: as a toast, or as Flip Lot's popup.
  const bugs: BugId[] = []
  if (on(s, 'scoreNegative')) {
    points = -points
    bugs.push('scoreNegative')
  }
  let name = parts.join(' + ')
  if (on(s, 'everythingKickflip')) {
    name = 'Kickflip'
    bugs.push('everythingKickflip')
  }
  s.score += points
  s.stats.tricks++
  toast(s, `${name}  ${points > 0 ? '+' : ''}${points}${s.combo > 1 ? `  x${s.combo}` : ''}`, { bugs, trick: { name, points } })
  if (hint) toast(s, 'Tap W in the air to flip')
  moment(s, { kind: 'trick', t: s.t, name, points, weight: clamp(Math.round(Math.abs(points) / 600), 1, 4) })
  // A flip or a roll landed on one of Flip Lot's targets pays on top, a toast of its own.
  if (flips + rolls > 0 && onPad(s)) {
    const bonus = on(s, 'scoreNegative') ? -BULLSEYE : BULLSEYE
    s.score += bonus
    toast(s, `BULLSEYE  ${bonus > 0 ? '+' : ''}${bonus}`, { bugs: on(s, 'scoreNegative') ? ['scoreNegative'] : [] })
  }
  if (on(s, 'gravityQuits') && flips + rolls > 0) s.glitch.noGravity = true
  if (on(s, 'spinForever') && (spins > 0 || flips + rolls > 0)) s.glitch.spin = 5 * (a.yaw >= 0 ? 1 : -1)
}

/** What a trick landed on a target pays. */
const BULLSEYE = 300

/** The car's middle is on one of the lot's landing targets. */
function onPad(s: DriveState): boolean {
  if (configOf(s).world !== 'lot' || !has(s, 'ramps')) return false
  return LOT_PADS.some((p) => Math.hypot(s.car.pos[0] - p.x, s.car.pos[2] - p.z) < PAD_RADIUS)
}

function crash(s: DriveState): void {
  const car = s.car
  car.wrecked = 1.6
  car.spin = add(car.spin, [nextRand(s) * 4 - 2, nextRand(s) * 4 - 2, nextRand(s) * 4 - 2])
  car.vel = scale(car.vel, 0.4)
  car.vel[1] = Math.abs(car.vel[1]) * 0.3 + 4
  s.combo = 0
  s.stats.crashes++
  toast(s, 'WRECKED')
  moment(s, { kind: 'crash', t: s.t, weight: 2 })
  if (has(s, 'damage')) loseParts(s, 1)
}

function stepWreck(s: DriveState): void {
  const car = s.car
  car.wrecked -= DT
  car.vel[1] -= GRAVITY * DT
  car.pos = add(car.pos, scale(car.vel, DT))
  car.rot = qIntegrate(car.rot, car.spin, DT)
  const gh = ground(s, car.pos[0], car.pos[2])
  if (car.pos[1] < gh + 0.7 && car.pos[1] > gh - 2) {
    car.pos[1] = gh + 0.7
    car.vel = [car.vel[0] * 0.7, Math.abs(car.vel[1]) * 0.3, car.vel[2] * 0.7]
    car.spin = scale(car.spin, 0.8)
  }
  if (car.wrecked <= 0) respawn(s, null)
}

function respawn(s: DriveState, why: string | null): void {
  const car = s.car
  // Falling through the floor respawns you in the sky above the last safe spot, which is its own joke.
  const drop = on(s, 'fallThrough') ? 18 : 0.3
  car.pos = [s.safe.pos[0], s.safe.pos[1] + drop, s.safe.pos[2]]
  car.yaw = s.safe.yaw
  car.rot = qYaw(car.yaw)
  car.vel = [0, 0, 0]
  car.spin = [0, 0, 0]
  car.wrecked = 0
  car.burst = 0
  car.grounded = drop < 1
  car.air = { pitch: 0, roll: 0, yaw: 0, time: 0 }
  car.bounces = 0
  s.glitch.noGravity = false
  s.glitch.spin = 0
  s.glitch.launched = false
  s.glitch.fromSky = !car.grounded
  s.stats.respawns++
  if (why) toast(s, why)
}

function dropWheels(s: DriveState): void {
  const car = s.car
  car.wheelsOn = false
  const right = rotate(car.rot, [1, 0, 0])
  const fwd = rotate(car.rot, [0, 0, 1])
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const off = add(scale(right, sx * 1.1), scale(fwd, sz * 1.35))
    s.loose.push({
      kind: 'wheel',
      pos: add(car.pos, add(off, [0, -0.45, 0])),
      vel: add(scale(car.vel, 1.1), add(scale(right, sx * (3 + nextRand(s) * 3)), [0, 4 + nextRand(s) * 3, 0])),
      rot: car.rot,
      spin: [nextRand(s) * 8 - 4, nextRand(s) * 8 - 4, nextRand(s) * 8 - 4],
      size: [0.22, 0.45, 0.45],
      color: [0.12, 0.12, 0.13],
    })
  }
  car.pos[1] -= RIDE - RIDE_SCRAPE
  toast(s, 'clunk')
}

function yeetCargo(s: DriveState): void {
  const car = s.car
  s.glitch.cargoGone = true
  const back = rotate(car.rot, [0, 0, -1])
  for (const p of s.packing?.placed ?? []) {
    const def = cargoDef(p.id)
    if (!def || def.gives === 'person') continue
    s.loose.push({
      kind: 'cargo',
      pos: add(car.pos, [nextRand(s) - 0.5, 1.4, nextRand(s) - 0.5]),
      vel: add(scale(car.vel, 0.3), add(scale(back, 4 + nextRand(s) * 6), [nextRand(s) * 6 - 3, 7 + nextRand(s) * 6, 0])),
      rot: qIdentity(),
      spin: [nextRand(s) * 6 - 3, nextRand(s) * 6 - 3, nextRand(s) * 6 - 3],
      size: [p.w * 0.22, 0.2 + p.h * 0.08, p.h * 0.22],
      color: def.color,
    })
  }
  // Packing gives nothing once it is on the road behind you. It is on screen while the toast is, and while a box of
  // it is in the picture (screen.ts).
  s.repairs = 0
  toast(s, 'Something fell out', { bugs: ['cargoYeet'] })
}

function loseParts(s: DriveState, n: number): void {
  const car = s.car
  for (let i = 0; i < n && car.partsLost < 4; i++) {
    car.partsLost++
    const side = rotate(car.rot, [nextRand(s) < 0.5 ? 1 : -1, 0, 0])
    s.loose.push({
      kind: 'part',
      pos: add(car.pos, scale(side, 1)),
      vel: add(scale(car.vel, 0.5), add(scale(side, 5), [0, 5, 0])),
      rot: car.rot,
      spin: [3, nextRand(s) * 6, 2],
      size: [0.08, 0.4, 0.7],
      color: configOf(s).look.carColor,
    })
    toast(s, ['There goes the door', 'Lost the other door', 'Back door gone', 'No doors left'][car.partsLost - 1] ?? 'Part lost')
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Loose things and props

function stepLoose(s: DriveState): void {
  const world = configOf(s).world
  for (const l of s.loose) {
    l.vel[1] -= GRAVITY * DT
    l.pos = add(l.pos, scale(l.vel, DT))
    l.rot = qIntegrate(l.rot, l.spin, DT)
    const g = groundHeight(world, s.ramps, l.pos[0], l.pos[2])
    const bottom = l.pos[1] - l.size[1]
    if (bottom < g && bottom > g - 2) {
      l.pos[1] = g + l.size[1]
      l.vel = [l.vel[0] * 0.8, Math.abs(l.vel[1]) * 0.35, l.vel[2] * 0.8]
      l.spin = scale(l.spin, 0.7)
      if (len(l.vel) < 0.6) {
        l.vel = [0, 0, 0]
        l.spin = [0, 0, 0]
      }
    }
  }
  s.loose = s.loose.filter((l) => l.pos[1] > -80)
  if (s.loose.length > 60) s.loose.splice(0, s.loose.length - 60)
}

function hitProps(s: DriveState, cfg: BuildConfig): void {
  const car = s.car
  car.against = false
  if (car.burst > 0) return
  const floor = terrainHeight(cfg.world, car.pos[0], car.pos[2])
  if (car.pos[1] < floor - 2) return
  for (const p of s.props) {
    if (p.hit) continue
    let dz = car.pos[2] - p.pos[2]
    const r = CAR_RADIUS + PROP_RADIUS[p.kind]
    const spine = PROP_SPINE[p.kind] ?? 0
    if (dz > r + spine || dz < -r - spine) continue
    let dx = car.pos[0] - p.pos[0]
    if (spine > 0) {
      // Measure from the nearest point of the spine, so the bus is solid from end to end.
      const along = clamp(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw), -spine, spine)
      dx -= along * Math.sin(p.yaw)
      dz -= along * Math.cos(p.yaw)
    }
    const d = Math.hypot(dx, dz)
    if (car.pos[1] - p.pos[1] > (p.kind === 'mesa' ? 30 : 4)) continue
    if (d >= r) {
      if (p.kind === 'wreck') nearMiss(s, d, r)
      continue
    }
    if (p.kind === 'flag') {
      if (configOf(s).goal.kind === 'reach') reachGoal(s)
      continue
    }
    if (!p.solid) {
      p.hit = true
      s.loose.push({
        kind: 'debris',
        pos: [...p.pos],
        vel: add(scale(car.vel, 0.8), [0, 5, 0]),
        rot: qYaw(p.yaw),
        spin: [6, 2, 4],
        size: p.kind === 'post' ? [0.08, 0.6, 0.08] : [0.3, 0.45, 0.3],
        color: p.kind === 'post' ? [0.45, 0.32, 0.2] : [1, 0.45, 0.1],
      })
      continue
    }
    const nrm: Vec3 = norm([dx, 0, dz])
    car.pos = add(car.pos, scale(nrm, r - d))
    if (p.kind === 'tree' && on(s, 'treeTrampoline')) {
      // Trees are trampolines: straight up, 30 m.
      car.vel = [nrm[0] * 6, Math.sqrt(2 * GRAVITY * 30), nrm[2] * 6]
      if (car.grounded) takeOff(s)
      // On screen for the whole flight it starts (stepAir).
      s.glitch.launched = true
      toast(s, 'BOING')
      onCar(s, 'treeTrampoline')
      continue
    }
    bump(s, nrm)
  }
  // Clouds that came down are solid blocks on the course.
  for (const c of s.clouds) {
    if (c.state !== 'down') continue
    const half = Math.max(c.size[0], c.size[2])
    const dx = car.pos[0] - c.pos[0]
    const dz = car.pos[2] - c.pos[2]
    const d = Math.hypot(dx, dz)
    if (d >= half + CAR_RADIUS || car.pos[1] > c.pos[1] + c.size[1] + 0.5) continue
    const nrm: Vec3 = norm([dx, 0, dz])
    car.pos = add(car.pos, scale(nrm, half + CAR_RADIUS - d))
    bump(s, nrm)
  }
}

/** How fast a car may push into something solid, m/s, and only be pressed against it, not hit it. */
const PRESS = 1

/** Push the car off something solid and take most of its speed. */
function bump(s: DriveState, nrm: Vec3): void {
  const car = s.car
  const into = dot(car.vel, nrm)
  car.against = true
  if (into >= 0) return
  car.vel = sub(car.vel, scale(nrm, into * 1.4))
  // A hit takes speed by how hard it was. A car only pressed against the thing keeps what it has along it, so it
  // scrapes off a wreck instead of sticking to it: when every touch took half its speed, a car that met a wreck nose
  // first stood there pinned, too slow to steer, until the storm came (keyboard.check.ts, 2026-12-16).
  car.vel = scale(car.vel, 1 - 0.55 * clamp((-into - PRESS) / 4, 0, 1))
  if (-into > 8) {
    s.flash = Math.max(s.flash, 0.4)
    toast(s, 'CRUNCH')
    moment(s, { kind: 'crash', t: s.t, weight: 2 })
    s.stats.crashes++
    if (has(s, 'damage')) loseParts(s, 1)
  }
}
