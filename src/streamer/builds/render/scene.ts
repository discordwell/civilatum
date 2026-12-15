import { chaseAim, underWater, type Camera } from '../camera'
import { RIVER_Z, cargoDef } from '../content'
import { configOf, driveTime, floorGone, has, on } from '../core'
import { add, hash2, len, lerp, lerp3, qAxisAngle, qIdentity, qMul, qYaw, rotate, scale, sub, type Quat, type Vec3 } from '../math'
import { stormNear } from '../run'
import type { Cloud, DriveState, Look, Passenger, Prop, Ramp } from '../types'
import { LOT, PLATE, ROAD_HALF, WATER_Y, riverDepth, roadX, roadY, roadYaw, terrainHeight } from '../world'

// Turns a drive state into coloured boxes and a camera. Everything in every build is a box: that is the blocky look,
// and it means one renderer and one draw call cover all of them. No GL in here, so it runs in tests.

/** Floats per box: centre 3, half size 3, rotation quaternion 4, colour 3, glow 1. */
export const STRIDE = 14

export interface SceneLook {
  skyTop: Vec3
  skyHorizon: Vec3
  fogNear: number
  fogFar: number
  sun: Vec3
  /** Box edge darkness: 1 none, 0.5 strong grid lines. */
  edge: number
  flash: number
  /** 0 day .. 1 night: dims the sun and the ambient light. */
  night: number
  /** The car's headlights as a cone of light, or null when they are off. */
  headlights: { pos: Vec3; dir: Vec3 } | null
}
export interface Scene {
  boxes: Float32Array
  count: number
  camera: Camera
  /** The rear camera's view, drawn small at the top, or null. */
  mirror: Camera | null
  look: SceneLook
}

/** What the page keeps between frames: the smoothed chase camera. Not part of the simulation. */
export interface View {
  eye: Vec3
  target: Vec3
  ready: boolean
  /** How much of its arm the camera has out, 0..1: less while something solid stands between it and the car. */
  reach: number
}
export const newView = (): View => ({ eye: [0, 0, 0], target: [0, 0, 0], ready: false, reach: 1 })

class Out {
  a: Float32Array
  n = 0
  /** Boxes the camera cannot see through, by index. */
  solids: number[] = []
  constructor(cap: number) {
    this.a = new Float32Array(cap * STRIDE)
  }
  box(c: Vec3, h: Vec3, q: Quat, col: Vec3, glow = 0): void {
    if ((this.n + 1) * STRIDE > this.a.length) {
      const b = new Float32Array(this.a.length * 2)
      b.set(this.a)
      this.a = b
    }
    const a = this.a
    let i = this.n * STRIDE
    a[i++] = c[0]
    a[i++] = c[1]
    a[i++] = c[2]
    a[i++] = h[0]
    a[i++] = h[1]
    a[i++] = h[2]
    a[i++] = q[0]
    a[i++] = q[1]
    a[i++] = q[2]
    a[i++] = q[3]
    a[i++] = col[0]
    a[i++] = col[1]
    a[i++] = col[2]
    a[i] = glow
    this.n++
  }
  /** The box just added hides what is behind it, so the camera keeps the car in view past it. */
  solid(): void {
    this.solids.push(this.n - 1)
  }
  /** A box placed in another box's frame (a car part). */
  part(origin: Vec3, rot: Quat, local: Vec3, h: Vec3, col: Vec3, glow = 0, localRot?: Quat): void {
    this.box(add(origin, rotate(rot, local)), h, localRot ? qMul(rot, localRot) : rot, col, glow)
  }
}

const out = new Out(8192)
const ID = qIdentity()
const WHITE: Vec3 = [0.93, 0.93, 0.9]
const DARK: Vec3 = [0.1, 0.1, 0.11]
const SKIN: Vec3 = [0.93, 0.74, 0.58]

/**
 * The frame for this state. `wallTime` (seconds) only moves decoration such as rain and flames; it never feeds back
 * into the state. `tile` is the highway's terrain block size in metres; bigger blocks are fewer boxes.
 */
export function buildScene(s: DriveState, view: View, wallTime: number, opts: { tile?: number } = {}): Scene {
  const cfg = configOf(s)
  const look = cfg.look
  out.n = 0
  out.solids.length = 0
  const aim = mainCamera(s, view, wallTime)
  const hole = fallHole(s)
  switch (cfg.world) {
    case 'baseplate':
      baseplate(hole)
      break
    case 'lot':
      lot(look, hole)
      break
    case 'highway':
      highway(s, aim.eye, wallTime, opts.tile ?? 3, hole)
      break
  }
  for (const r of s.ramps) ramp(r, look)
  for (const p of s.props) if (!p.hit) prop(p, look, wallTime, aim.eye)
  s.gates.forEach((g, i) => gate(s, g, i))
  for (const c of s.clouds) cloud(c.pos, c.size, c.state)
  if (has(s, 'longRoad')) landmarks(s, wallTime)
  if (has(s, 'car')) car(s, look, wallTime)
  for (const l of s.loose) out.box(l.pos, l.size, l.rot, l.color)
  if (look.biome === 'lot' && cfg.look.detail >= 1) dust(s, wallTime)
  if (s.wet) splash(s, wallTime)
  // With cameraStuck the camera is bolted to the spawn, and seeing the car drive off behind things is the joke.
  const camera = has(s, 'car') && !on(s, 'cameraStuck') ? keepCarInView(s, aim, view) : aim
  return { boxes: out.a, count: out.n, camera, mirror: mirrorCamera(s), look: sceneLook(s, camera) }
}

function sceneLook(s: DriveState, camera: Camera): SceneLook {
  const look = configOf(s).look
  const near = stormNear(s)
  let skyTop = lerp3(look.skyTop, [0.05, 0.03, 0.08], near * 0.8)
  let skyHorizon = lerp3(look.skyHorizon, [0.25, 0.15, 0.22], near * 0.7)
  let fogNear = look.fogNear
  let fogFar = look.fogFar
  let sun = look.sun
  if (look.biome === 'prairie') {
    // The sun crosses the sky during the drive, east to west.
    const k = Math.min(1, driveTime(s) / 90)
    const a = lerp(0.35, 2.8, k)
    sun = [Math.cos(a) * 0.7, 0.35 + Math.sin(a) * 0.6, -0.3]
    skyHorizon = lerp3(skyHorizon, [1, 0.72, 0.5], Math.max(0, k - 0.6) * 1.5)
  }
  if (s.night > 0) {
    skyTop = lerp3(skyTop, [0.01, 0.015, 0.04], s.night)
    skyHorizon = lerp3(skyHorizon, [0.05, 0.05, 0.09], s.night)
    fogFar = lerp(fogFar, 140, s.night)
  }
  if (s.rain > 0) skyHorizon = lerp3(skyHorizon, [0.42, 0.42, 0.46], s.rain * 0.35)
  // The storm's fog: it rolls in with the storm, once the drive starts.
  if (on(s, 'fogWall') && (s.phase === 'drive' || s.phase === 'over')) {
    skyHorizon = [0.78, 0.78, 0.8]
    fogNear = 1
    fogFar = 11
  }
  const under = camera.eye[1] < WATER_Y - 0.2 && riverDepth(camera.eye[2]) > 0
  if (under) {
    skyTop = [0.05, 0.25, 0.32]
    skyHorizon = [0.1, 0.38, 0.42]
    fogNear = 2
    fogFar = 45
  }
  const car = s.car
  const fwd = rotate(car.rot, [0, -0.08, 1])
  return {
    skyTop,
    skyHorizon,
    fogNear,
    fogFar,
    sun,
    edge: look.edge,
    flash: s.flash,
    night: s.night,
    headlights: s.lights ? { pos: add(car.pos, rotate(car.rot, [0, 0.2, 2.3])), dir: fwd } : null,
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Cameras

function mainCamera(s: DriveState, view: View, wall: number): Camera {
  const car = s.car
  const cfg = configOf(s)
  if (!has(s, 'car')) {
    // Nothing to follow: drift over the empty plate.
    const a = wall * 0.08
    return { eye: [Math.sin(a) * 30, 14, -20 + Math.cos(a) * 10], target: [0, 0, 30], fov: 60 }
  }
  // hugeCar: the camera stands back far enough to see the whole building-sized car, as the chase camera does.
  const k = on(s, 'hugeCar') ? 3.2 : 1
  if (s.phase === 'title') {
    // The title screen circles the car in the driveway.
    const a = 0.9 + wall * 0.2
    return { eye: add(car.pos, scale([Math.sin(a) * 15, 4.5, Math.cos(a) * 15], k)), target: add(car.pos, [0, 2.4 * k, 0]), fov: 50 }
  }
  if (s.phase === 'pack') {
    // Behind the open boot, from the road side, with the driveway and the house beyond it.
    const back: Vec3 = [-Math.sin(car.yaw), 0, -Math.cos(car.yaw)]
    const left: Vec3 = [Math.cos(car.yaw), 0, -Math.sin(car.yaw)]
    const eye = add(car.pos, scale(add(add(scale(back, 7), scale(left, -3.5)), [0, 3, 0]), k))
    return { eye, target: add(car.pos, scale(add(scale(left, 3.5), [0, 0.8, 0]), k)), fov: 55 }
  }
  const aim = chaseAim(s)
  // With cameraStuck the camera is bolted to the spawn: no easing.
  if (on(s, 'cameraStuck')) return aim
  if (!view.ready) {
    view.eye = aim.eye
    view.target = aim.target
    view.ready = true
  }
  view.eye = lerp3(view.eye, aim.eye, 0.12)
  view.target = lerp3(view.target, aim.target, 0.3)
  // Keep the camera out of the ground, unless the car is under it (then follow it into the void).
  const g = terrainHeight(cfg.world, view.eye[0], view.eye[2], on(s, 'riverFloor'))
  if (car.pos[1] > terrainHeight(cfg.world, car.pos[0], car.pos[2], on(s, 'riverFloor')) && view.eye[1] < g + 1.2) {
    view.eye[1] = g + 1.2
  }
  // Under the river with riverFloor, the camera goes under too, so you see the car on the bottom. Through the floor
  // with fallThrough, it stays below the floor's slab and watches the car drop into the void.
  const eye: Vec3 = [...view.eye]
  if (underWater(s)) {
    eye[1] = Math.min(eye[1], WATER_Y - 0.4)
    const bed = Math.max(terrainHeight(cfg.world, eye[0], eye[2], true), terrainHeight(cfg.world, car.pos[0], car.pos[2], true))
    eye[1] = Math.max(eye[1], bed + 1.4)
  }
  // Through the floor with fallThrough, the camera stays up on the floor and looks down the hole at the car dropping
  // into the void.
  const floor = terrainHeight(cfg.world, car.pos[0], car.pos[2], on(s, 'riverFloor'))
  if (on(s, 'fallThrough') && car.pos[1] < floor - 0.5) {
    return { eye: [eye[0], Math.max(eye[1], floor + 4), eye[2]], target: [...car.pos], fov: aim.fov }
  }
  return { eye, target: view.target, fov: aim.fov }
}

/** A hole in the ground: tiles whose middle is within `r` of (x, z) are not drawn. */
interface Hole {
  x: number
  z: number
  r: number
}
const inHole = (h: Hole | null, x: number, z: number): boolean => h !== null && Math.hypot(x - h.x, z - h.z) < h.r

/**
 * fallThrough: while the floor is gone, and while the car is under it, the ground round the car is not drawn, so you
 * see it drop through. Wide enough that the chase camera, 8.5 m back, looks down through it.
 */
function fallHole(s: DriveState): Hole | null {
  if (!on(s, 'fallThrough') || s.phase !== 'drive') return null
  const c = s.car.pos
  const under = c[1] < terrainHeight(configOf(s).world, c[0], c[2]) - 0.5
  return floorGone(s) || under ? { x: c[0], z: c[2], r: 11 } : null
}

/** How far in front of a solid thing the eye stops, and how near the car it may come, in metres. */
const CLEARANCE = 0.4
const CLOSEST = 2.6

/**
 * Something solid between the camera and the car (a tree, the bus, a ramp's back): the eye moves in front of it, as
 * Roblox's own camera does, and eases back out once the way is clear.
 */
function keepCarInView(s: DriveState, camera: Camera, view: View): Camera {
  const focus = add(s.car.pos, [0, 0.5, 0])
  const arm = sub(camera.eye, focus)
  const length = len(arm)
  if (length < CLOSEST) return camera
  let clear = 1
  for (const i of out.solids) clear = Math.min(clear, entry(out.a, i * STRIDE, focus, arm))
  const want = clear < 1 ? Math.max(CLOSEST / length, clear - CLEARANCE / length) : 1
  view.reach = Math.min(want, view.reach + (1 - view.reach) * 0.08)
  return view.reach < 1 ? { ...camera, eye: add(focus, scale(arm, view.reach)) } : camera
}

/**
 * Where the segment from `p` along `d` (0..1) first enters a drawn box, or 1 if it misses. A segment that starts inside
 * the box also gives 1: there is no getting in front of that one.
 */
function entry(a: Float32Array, o: number, p: Vec3, d: Vec3): number {
  const inv: Quat = [-a[o + 6]!, -a[o + 7]!, -a[o + 8]!, a[o + 9]!]
  const from = rotate(inv, [p[0] - a[o]!, p[1] - a[o + 1]!, p[2] - a[o + 2]!])
  const dir = rotate(inv, d)
  let t0 = -Infinity
  let t1 = Infinity
  for (let k = 0; k < 3; k++) {
    const h = a[o + 3 + k]!
    if (Math.abs(dir[k]) < 1e-9) {
      if (Math.abs(from[k]) > h) return 1
      continue
    }
    const ta = (-h - from[k]) / dir[k]
    const tb = (h - from[k]) / dir[k]
    t0 = Math.max(t0, Math.min(ta, tb))
    t1 = Math.min(t1, Math.max(ta, tb))
    if (t0 > t1) return 1
  }
  return t0 > 0 && t0 < 1 ? t0 : 1
}

function mirrorCamera(s: DriveState): Camera | null {
  if (!has(s, 'storm') || s.phase !== 'drive') return null
  const car = s.car
  const fwd: Vec3 = [Math.sin(car.yaw), 0, Math.cos(car.yaw)]
  return { eye: add(car.pos, add(scale(fwd, -2.8), [0, 1.6, 0])), target: add(car.pos, add(scale(fwd, -40), [0, 2, 0])), fov: 55 }
}

// ---------------------------------------------------------------------------------------------------------------
// Ground

function baseplate(hole: Hole | null): void {
  const t = 4
  for (let x = PLATE.x0; x < PLATE.x1; x += t) {
    for (let z = PLATE.z0; z < PLATE.z1; z += t) {
      if (inHole(hole, x + t / 2, z + t / 2)) continue
      const v = (((x + z) / t) & 1) === 0 ? 0.6 : 0.57
      out.box([x + t / 2, -0.5, z + t / 2], [t / 2, 0.5, t / 2], ID, [v, v, v + 0.01])
    }
  }
  // The spawn pad every empty place starts with.
  out.box([0, 0.03, 0], [3, 0.06, 3], ID, [0.32, 0.33, 0.37])
  out.box([0, 0.07, 0], [1.6, 0.04, 1.6], ID, [0.42, 0.43, 0.47])
}

function lot(look: Look, hole: Hole | null): void {
  const t = 6
  const span = LOT.half + 30
  for (let x = -span; x < span; x += t) {
    for (let z = -span; z < span; z += t) {
      const cx = x + t / 2
      const cz = z + t / 2
      if (inHole(hole, cx, cz)) continue
      const paved = Math.abs(cx) < LOT.paved && Math.abs(cz) < LOT.paved
      const j = hash2(x, z) * 0.04
      const col: Vec3 = paved ? [look.road[0] + j, look.road[1] + j, look.road[2] + j] : [look.grass[0] + j, look.grass[1] + j, look.grass[2] + j * 0.5]
      out.box([cx, -0.5, cz], [t / 2, 0.5, t / 2], ID, col)
    }
  }
  // The kerb round the paved lot.
  for (const side of [-1, 1]) {
    out.box([0, 0.08, side * LOT.paved], [LOT.paved, 0.12, 0.3], ID, [0.75, 0.74, 0.7])
    out.box([side * LOT.paved, 0.08, 0], [0.3, 0.12, LOT.paved], ID, [0.75, 0.74, 0.7])
  }
  // Painted lines: bays along the top and bottom, the loop's centre line.
  for (let i = -60; i <= 60; i += 6) {
    out.box([i, 0.01, 70], [0.08, 0.02, 1.8], ID, WHITE)
    out.box([i, 0.01, -70], [0.08, 0.02, 1.8], ID, WHITE)
  }
  const yellow: Vec3 = [0.95, 0.78, 0.15]
  for (let z = -40; z < 50; z += 8) {
    out.box([-22, 0.01, z], [0.12, 0.02, 2], ID, yellow)
    out.box([30, 0.01, z], [0.12, 0.02, 2], ID, yellow)
  }
}

function highway(s: DriveState, eye: Vec3, wall: number, t: number, hole: Hole | null): void {
  const look = configOf(s).look
  const ash = look.biome === 'ash'
  const x0 = Math.floor((roadX(eye[2] + 60) - 81) / t) * t
  const z0 = Math.floor((eye[2] - 24) / t) * t
  const near = stormNear(s)
  const nx = Math.ceil(162 / t)
  const nz = Math.ceil(222 / t)
  const ashTone: Vec3 = [0.32, 0.3, 0.26]
  for (let i = 0; i < nx; i++) {
    const x = x0 + i * t
    for (let k = 0; k < nz; k++) {
      const z = z0 + k * t
      const cx = x + t / 2
      const cz = z + t / 2
      if (inHole(hole, cx, cz)) continue
      const h = terrainHeight('highway', cx, cz, true)
      const d = Math.abs(cx - roadX(cz))
      const j = hash2(x, z, 3)
      let col: Vec3
      if (riverDepth(cz) > 0.2) col = [0.42 + j * 0.05, 0.38, 0.3]
      else if (d < ROAD_HALF + 2.2) col = ash ? [0.36 + j * 0.05, 0.33 + j * 0.05, 0.3] : [0.7 + j * 0.05, 0.56 + j * 0.04, 0.38]
      else if (ash) {
        const dry = 0.5 + 0.5 * Math.sin(cz / 70 + cx / 40)
        col = lerp3([look.grass[0], look.grass[1] + j * 0.08, look.grass[2]], ashTone, dry * 0.7)
        if (j > 0.93) col = [0.2, 0.18, 0.17]
      } else {
        // Golden prairie with green patches.
        const green = 0.5 + 0.5 * Math.sin(cz / 55 + cx / 33)
        col = lerp3([look.grass[0] + j * 0.06, look.grass[1] + j * 0.05, look.grass[2]], [0.45, 0.62, 0.26], green * 0.45)
      }
      if (near > 0.6) col = lerp3(col, [0.15, 0.13, 0.16], (near - 0.6) * 1.5)
      out.box([cx, h - 2, cz], [t / 2, 2, t / 2], ID, col)
    }
  }
  // The road: tilted slabs that follow its curve and grade over the blocky ground.
  const seg = 4
  const zs = Math.floor((eye[2] - 20) / seg) * seg
  for (let z = zs; z < zs + 220; z += seg) {
    const za = z
    const zb = z + seg
    if (riverDepth(za) > 0 || riverDepth(zb) > 0) continue
    const xa = roadX(za)
    const xb = roadX(zb)
    const ya = roadY(za)
    const yb = roadY(zb)
    const yaw = Math.atan2(xb - xa, zb - za)
    const len = Math.hypot(xb - xa, yb - ya, zb - za)
    const pitch = -Math.atan2(yb - ya, Math.hypot(xb - xa, zb - za))
    const q = qMul(qYaw(yaw), qAxisAngle([1, 0, 0], pitch))
    const mid: Vec3 = [(xa + xb) / 2, (ya + yb) / 2 + 0.06, (za + zb) / 2]
    if (inHole(hole, mid[0], mid[2])) continue
    if (ash) {
      out.box(mid, [ROAD_HALF, 0.06, len / 2 + 0.05], q, look.road)
      if ((z / seg) % 3 === 0) out.box(add(mid, [0, 0.07, 0]), [0.12, 0.02, 1.2], q, [0.9, 0.75, 0.25], 0.15)
      for (const side of [-1, 1]) out.box(add(mid, rotate(q, [side * (ROAD_HALF - 0.3), 0.07, 0])), [0.08, 0.02, len / 2], q, [0.85, 0.85, 0.82])
    } else {
      // A dirt road with two worn wheel ruts.
      out.box(mid, [ROAD_HALF, 0.05, len / 2 + 0.05], q, look.road)
      for (const side of [-1, 1]) out.box(add(mid, rotate(q, [side * 1.1, 0.055, 0])), [0.35, 0.02, len / 2], q, [0.5, 0.36, 0.23])
    }
  }
  // The river: water across the whole map at one level, the channel's floor under it.
  if (Math.abs(eye[2] - RIVER_Z) < 230) {
    for (let i = -6; i <= 6; i++) {
      const x = roadX(RIVER_Z) + i * 14
      const ripple = 0.03 * Math.sin(wall * 2 + i)
      out.box([x, WATER_Y - 0.05 + ripple, RIVER_Z], [7, 0.05, 8.5], ID, [0.22, 0.5, 0.62], 0.08)
    }
  }
  if (has(s, 'packing') && eye[2] - s.startZ < 240) {
    home(s)
    if (s.phase === 'pack' || s.phase === 'title') driveway(s)
  }
  if (has(s, 'storm') && s.phase === 'drive') stormWall(s, wall)
  if (s.rain > 0) rain(s, eye, wall)
}

/** The family's house beside the road at home, where Last Exit starts: you pack in its driveway. */
function home(s: DriveState): void {
  const z = s.startZ - 3
  const x = roadX(z) + ROAD_HALF + 19
  const y = terrainHeight('highway', x, z)
  const wall: Vec3 = [0.86, 0.8, 0.68]
  const roof: Vec3 = [0.42, 0.2, 0.16]
  out.box([x, y + 2.6, z], [5, 2.6, 4.2], ID, wall)
  out.box([x - 2.4, y + 6.1, z], [2.9, 0.25, 4.5], qAxisAngle([0, 0, 1], -0.62), roof)
  out.box([x + 2.4, y + 6.1, z], [2.9, 0.25, 4.5], qAxisAngle([0, 0, 1], 0.62), roof)
  out.box([x - 5.05, y + 1.4, z - 1.5], [0.05, 1.4, 1.6], ID, [0.55, 0.32, 0.2])
  for (const dz of [-2.6, 2.4]) out.box([x - 5.05, y + 3, z + dz], [0.06, 0.6, 0.7], ID, [0.95, 0.85, 0.55], s.night > 0.3 ? 1 : 0.15)
  out.box([x - 8, y + 0.04, z - 1.5], [3, 0.04, 2], ID, [0.45, 0.44, 0.42])
  out.box([x, y + 7.2, z + 2.4], [0.4, 1, 0.4], ID, [0.5, 0.3, 0.25])
}

/** Everything still waiting to be packed, set out on the driveway between the car and the house. */
function driveway(s: DriveState): void {
  const car = s.car
  const left: Vec3 = [Math.cos(car.yaw), 0, -Math.sin(car.yaw)]
  const fwd: Vec3 = [Math.sin(car.yaw), 0, Math.cos(car.yaw)]
  const queue = s.packing?.queue ?? []
  queue.forEach((id, i) => {
    const def = cargoDef(id)
    if (!def) return
    const row = Math.floor(i / 5)
    const at = add(add(car.pos, scale(left, 3.4 + row * 1.6)), scale(fwd, -2.6 + (i % 5) * 1.3))
    const y = terrainHeight('highway', at[0], at[2])
    const h = def.gives === 'junk' ? 0.4 : 0.28
    out.box([at[0], y + h, at[2]], [def.w * 0.22, h, def.h * 0.22], qYaw(car.yaw + hash2(i, 9) * 0.5), def.color)
  })
}

function stormWall(s: DriveState, wall: number): void {
  // A wall of churning cloud, and its ceiling reaching toward the car.
  const sz = s.storm.z
  const dir = s.storm.dir
  for (let i = -16; i <= 16; i++) {
    const x = roadX(sz) + i * 6
    const wob = Math.sin(wall * 1.7 + i * 1.3) * 3
    const hgt = 28 + 14 * hash2(i, 1, 9) + wob
    const glow = s.flash > 0.5 && hash2(i, Math.floor(wall * 8), 2) > 0.7 ? 1.4 : 0
    out.box([x, terrainHeight('highway', x, sz) + hgt / 2, sz - dir * hash2(i, 2) * 6], [3.4, hgt / 2, 3.4], ID, [0.2, 0.14, 0.26], glow)
  }
  for (let k = 0; k < 14; k++) {
    for (let i = -6; i <= 6; i++) {
      const z = sz + dir * k * 9
      out.box([roadX(z) + i * 10 + Math.sin(k + wall) * 2, 34 - k * 0.6, z], [5.5, 2 + hash2(i, k) * 2, 5], ID, [0.16, 0.12, 0.2])
    }
  }
}

function rain(s: DriveState, eye: Vec3, wall: number): void {
  // rainUp: the same drops, played backwards.
  const up = on(s, 'rainUp')
  const n = Math.round(240 * s.rain)
  for (let i = 0; i < n; i++) {
    const rx = eye[0] - 30 + hash2(i, 1, 5) * 60
    const rz = eye[2] - 10 + hash2(i, 2, 5) * 70
    const fall = (hash2(i, 3, 5) * 30 + wall * 26) % 30
    const ry = up ? eye[1] - 10 + fall : eye[1] + 20 - fall
    out.box([rx, ry, rz], [0.015, 0.4, 0.015], ID, [0.6, 0.65, 0.75], 0.3)
  }
}

function ramp(r: Ramp, look: Look): void {
  const th = Math.atan2(r.height, r.length)
  const slope = Math.hypot(r.length, r.height)
  const q = qMul(qYaw(r.yaw), qAxisAngle([1, 0, 0], -th))
  const n = rotate(q, [0, 1, 0])
  const top: Vec3 = [r.x, r.y + r.height / 2, r.z]
  const thick = 0.35
  const qy = qYaw(r.yaw)
  if (look.biome === 'ash') {
    // A slab of road that broke and tilted up.
    out.box(add(top, scale(n, -thick / 2)), [r.width / 2, thick / 2, slope / 2], q, [0.24, 0.24, 0.26])
    out.solid()
    out.box(add(top, rotate(q, [0, 0.01, 0])), [0.12, 0.02, slope / 2 - 0.5], q, [0.9, 0.75, 0.25], 0.15)
    out.box(add([r.x, r.y + r.height / 2, r.z], rotate(qy, [0, 0, r.length / 2 - 0.4])), [r.width / 2, r.height / 2, 0.4], qy, [0.45, 0.42, 0.4])
    out.solid()
    return
  }
  if (look.biome === 'prairie') {
    // Planks laid over a log pile.
    for (let i = -3; i <= 3; i++) {
      out.box(add(top, add(scale(n, -thick / 2), rotate(q, [i * (r.width / 7), 0, 0]))), [r.width / 14 - 0.05, thick / 2, slope / 2], q, [0.62 - (i & 1) * 0.06, 0.44, 0.26])
      out.solid()
    }
    out.box(add([r.x, r.y + r.height / 2, r.z], rotate(qy, [0, 0, r.length / 2 - 0.5])), [r.width / 2, r.height / 2, 0.5], qy, [0.42, 0.28, 0.16])
    out.solid()
    return
  }
  out.box(add(top, scale(n, -thick / 2)), [r.width / 2, thick / 2, slope / 2], q, [0.95, 0.58, 0.18])
  out.solid()
  for (const side of [-1, 1]) {
    out.box(add(top, rotate(q, [side * (r.width / 2 - 0.4), 0.02, 0])), [0.18, 0.02, slope / 2], q, [0.15, 0.15, 0.15])
  }
  out.box(add([r.x, r.height / 2, r.z], rotate(qy, [0, 0, r.length / 2 - 0.4])), [r.width / 2, r.height / 2, 0.4], qy, [0.55, 0.35, 0.15])
  out.solid()
}

function prop(p: Prop, look: Look, wall: number, eye: Vec3): void {
  const [x, y, z] = p.pos
  // The highway has props for 3 km; draw only those near the camera.
  if (Math.abs(z - eye[2]) > 260) return
  const q = qYaw(p.yaw)
  const ash = look.biome === 'ash'
  switch (p.kind) {
    case 'cone':
      out.box([x, y + 0.05, z], [0.4, 0.05, 0.4], q, [0.15, 0.15, 0.15])
      out.box([x, y + 0.45, z], [0.22, 0.4, 0.22], q, [1, 0.45, 0.1])
      out.box([x, y + 0.55, z], [0.23, 0.07, 0.23], q, WHITE)
      break
    case 'flag':
      out.box([x, y + 2, z], [0.08, 2, 0.08], q, [0.9, 0.9, 0.9])
      out.box([x, y + 3.4, z + 0.8], [0.04, 0.5, 0.8], q, [0.2, 0.85, 0.3], 0.4)
      out.box([x, y + 0.03, z], [3, 0.03, 3], q, [0.2, 0.85, 0.3], 0.3)
      break
    case 'tree':
      if (ash) {
        out.box([x, y + 2, z], [0.22, 2, 0.22], q, [0.22, 0.2, 0.19])
        out.part([x, y + 3, z], q, [0.6, 0, 0], [0.6, 0.08, 0.08], [0.22, 0.2, 0.19], 0, qAxisAngle([0, 0, 1], 0.6))
        out.part([x, y + 2.4, z], q, [-0.5, 0, 0], [0.5, 0.07, 0.07], [0.22, 0.2, 0.19], 0, qAxisAngle([0, 0, 1], -0.5))
      } else {
        const j = hash2(Math.round(x), Math.round(z), 4) * 0.08
        out.box([x, y + 1.2, z], [0.28, 1.2, 0.28], q, [0.45, 0.3, 0.18])
        out.box([x, y + 3, z], [1.4, 1.1, 1.4], q, [0.2 + j, 0.55 + j, 0.22])
        out.solid()
        out.box([x, y + 4.3, z], [0.9, 0.6, 0.9], q, [0.25 + j, 0.62 + j, 0.25])
        out.solid()
      }
      break
    case 'rock':
      out.box([x, y + 0.5, z], [1.3, 0.9, 1.1], qMul(q, qAxisAngle([1, 0, 0], 0.2)), ash ? [0.4, 0.38, 0.36] : [0.62, 0.52, 0.42])
      out.solid()
      break
    case 'pole':
      out.box([x, y + 4, z], [0.14, 4, 0.14], q, [0.3, 0.24, 0.18])
      out.box([x, y + 7.4, z], [1.3, 0.08, 0.1], q, [0.3, 0.24, 0.18])
      break
    case 'post':
      out.box([x, y + 0.6, z], [0.09, 0.6, 0.09], q, [0.45, 0.32, 0.2])
      out.box([x, y + 0.9, z - 6], [0.05, 0.05, 6], qYaw(roadYaw(z - 6)), [0.5, 0.36, 0.22])
      break
    case 'mesa': {
      // Layered red rock, wider at the base.
      const h = 14 + hash2(Math.round(x), Math.round(z), 8) * 14
      out.box([x, y + h * 0.3, z], [9, h * 0.3, 8], q, [0.72, 0.36, 0.22])
      out.solid()
      out.box([x, y + h * 0.72, z], [7.2, h * 0.14, 6.5], q, [0.8, 0.45, 0.28])
      out.solid()
      out.box([x, y + h * 0.93, z], [6, h * 0.07, 5.4], q, [0.76, 0.4, 0.25])
      break
    }
    case 'wreck': {
      const onSide = hash2(Math.round(z), 1) > 0.7
      const wq = onSide ? qMul(q, qAxisAngle([0, 0, 1], Math.PI / 2)) : q
      const lift = onSide ? 1 : 0.75
      const rust: Vec3 = hash2(Math.round(z), 4) > 0.5 ? [0.45, 0.22, 0.12] : [0.3, 0.32, 0.35]
      out.part([x, y + lift, z], wq, [0, 0, 0], [1, 0.42, 2.1], rust)
      out.solid()
      out.part([x, y + lift, z], wq, [0, 0.6, -0.3], [0.85, 0.3, 1], [0.12, 0.12, 0.13])
      if (hash2(Math.round(z), 6) > 0.6) {
        for (let f = 0; f < 3; f++) {
          const fl = 0.4 + 0.3 * Math.sin(wall * 9 + f * 2 + z)
          out.part([x, y + lift, z], wq, [0.3 * (f - 1), 1 + fl * 0.6, 0.2], [0.18, fl, 0.18], [1, 0.45, 0.1], 1.2)
        }
      }
      break
    }
    case 'bus':
      out.box([x, y + 1.7, z], [1.3, 1.5, 5.5], q, [0.98, 0.75, 0.12])
      out.solid()
      out.part([x, y + 2.2, z], q, [0, 0, 0], [1.32, 0.35, 5], [0.15, 0.2, 0.28])
      out.part([x, y + 0.2, z], q, [0, 0, 0], [1.33, 0.12, 5.52], DARK)
      break
    case 'sign':
    case 'cloud':
      out.box([x, y + 1.5, z], [0.06, 1.5, 0.06], q, [0.6, 0.6, 0.6])
      break
  }
}

/** A blocky cloud: a slab with puffs on top. One that falls glows, so on the road it still reads as a cloud. */
function cloud(at: Vec3, size: Vec3, state: Cloud['state']): void {
  const glow = state === 'sky' ? 0.25 : 0.75
  out.box(at, size, ID, [0.97, 0.97, 0.99], glow)
  if (state === 'down') out.solid()
  out.box(add(at, [size[0] * 0.3, size[1] * 0.8, 0]), [size[0] * 0.55, size[1] * 0.6, size[2] * 0.7], ID, [1, 1, 1], glow + 0.05)
  out.box(add(at, [-size[0] * 0.45, size[1] * 0.55, size[2] * 0.1]), [size[0] * 0.4, size[1] * 0.5, size[2] * 0.6], ID, [1, 1, 1], glow + 0.05)
}

/** A gate arch on the lot or a checkpoint gantry on the highway. The gate wanted next is lit. */
function gate(s: DriveState, g: DriveState['gates'][number], i: number): void {
  const q = qYaw(g.yaw)
  const next = i === s.lap.next
  const lot = configOf(s).world === 'lot'
  const finish = lot && i === s.gates.length - 1
  const prairie = configOf(s).look.biome === 'prairie'
  const post: Vec3 = lot ? [0.92, 0.2, 0.18] : prairie ? [0.45, 0.32, 0.2] : [0.35, 0.37, 0.4]
  // Tall enough that the chase camera passes under the beam, not through it.
  const h = lot ? 7 : 7.5
  for (const side of [-1, 1]) out.part([g.x, g.y, g.z], q, [side * (g.width / 2), h / 2, 0], [0.3, h / 2, 0.3], post)
  const banner: Vec3 = finish ? [0.95, 0.95, 0.95] : lot ? [0.15, 0.5, 0.95] : prairie ? [0.62, 0.44, 0.26] : [0.1, 0.45, 0.25]
  out.part([g.x, g.y, g.z], q, [0, h, 0], [g.width / 2 + 0.3, 0.6, 0.25], banner, next ? 0.6 : 0)
  if (finish) {
    // The chequered strip on the finish banner.
    for (let k = 0; k < 8; k++) out.part([g.x, g.y, g.z], q, [(k - 3.5) * (g.width / 8), h + 0.3, -0.27], [g.width / 16, 0.3, 0.01], k % 2 ? DARK : WHITE)
  }
}

function landmarks(s: DriveState, wall: number): void {
  const st = s.stops
  st.at.forEach((dist, i) => {
    const z = s.startZ + dist
    const side = i % 2 === 0 ? 1 : -1
    const x = roadX(z) + side * (ROAD_HALF + 6)
    const y = terrainHeight('highway', x, z)
    const card = st.cards[i]
    // A signpost at every stop.
    out.box([roadX(z) + side * (ROAD_HALF + 1.5), y + 1.4, z], [0.1, 1.4, 0.1], ID, [0.45, 0.32, 0.2])
    out.box([roadX(z) + side * (ROAD_HALF + 1.5), y + 2.5, z], [0.08, 0.45, 1.3], ID, [0.95, 0.88, 0.6])
    switch (card) {
      case 'bridge':
        out.box([x + side * 3, y + 2.5, z + 6], [0.6, 2.5, 0.6], ID, [0.55, 0.5, 0.45])
        out.box([x + side * 3, y + 4.6, z + 10], [2.4, 0.3, 4.5], qAxisAngle([1, 0, 0], 0.35), [0.5, 0.36, 0.22])
        break
      case 'yarn':
        out.box([x + side * 4, y + 0.5, z], [2.4, 0.5, 2.4], ID, [0.55, 0.52, 0.5])
        for (let k = 0; k < 5; k++) {
          out.box([x + side * 4, y + 3.2, z], [1.9, 1.9, 1.9], qMul(qYaw(k * 0.6 + wall * 0.05), qAxisAngle([1, 0, 0], k * 0.5)), [0.78 - k * 0.03, 0.6, 0.36])
        }
        break
      case 'gasStation': {
        const gx = x + side * 6
        for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]] as const) out.box([gx + dx, y + 2.4, z + dz], [0.2, 2.4, 0.2], ID, [0.8, 0.8, 0.8])
        out.box([gx, y + 5, z], [5.2, 0.35, 5.2], ID, [0.9, 0.9, 0.88], 0.2)
        out.box([gx, y + 5.42, z], [5.2, 0.12, 5.2], ID, [0.85, 0.15, 0.12], 0.4)
        for (const dz of [-1.5, 1.5]) out.box([gx, y + 0.8, z + dz], [0.4, 0.8, 0.3], ID, [0.85, 0.15, 0.12])
        out.box([gx + side * 9, y + 2, z], [3, 2, 4], ID, [0.7, 0.66, 0.6])
        break
      }
      case 'hitchhiker':
        person([roadX(z) + side * (ROAD_HALF + 2.5), y, z + 4], qYaw(-side * Math.PI / 2), [0.35, 0.5, 0.3], false, wall)
        out.box([roadX(z) + side * (ROAD_HALF + 2.1), y + 0.3, z + 4.4], [0.18, 0.3, 0.12], ID, [0.85, 0.15, 0.12])
        break
      case 'strayDog':
        dog([roadX(z) + side * (ROAD_HALF + 2), y + 0.35, z + 6], qYaw(0), [0.65, 0.45, 0.25])
        break
      default: {
        // The destination: a wooden fort gate.
        for (const dx of [-5, 5]) {
          out.box([x + side * 6 + dx, y + 4, z], [1.4, 4, 1.4], ID, [0.55, 0.38, 0.22])
          out.box([x + side * 6 + dx, y + 8.4, z], [1.7, 0.4, 1.7], ID, [0.45, 0.3, 0.18])
        }
        out.box([x + side * 6, y + 6.5, z], [3.6, 0.6, 0.3], ID, [0.95, 0.85, 0.55], 0.2)
        out.box([x + side * 6, y + 10.5, z], [0.05, 1.5, 0.05], ID, [0.8, 0.8, 0.8])
        out.box([x + side * 6, y + 11.4, z + 0.6], [0.03, 0.45, 0.6], ID, [0.9, 0.2, 0.15], 0.2)
      }
    }
  })
}

// ---------------------------------------------------------------------------------------------------------------
// The car, its family and its cargo

/** Draws car parts in the car's frame, scaled (hugeCar) and blown apart (landingExplodes) as the bugs say. */
function carPainter(s: DriveState): (local: Vec3, h: Vec3, col: Vec3, glow?: number, localRot?: Quat) => void {
  const c = s.car
  const k = on(s, 'hugeCar') ? 8 : 1
  const burst = c.burst
  // Out and back: the parts fly apart for half the burst and come back together for the other half. They tumble a
  // little, not a lot: a body panel spun end on fills the chase camera's picture and reads as nothing.
  const spread = burst > 0 ? Math.sin(Math.PI * burst) * 2.6 : 0
  let n = 0
  return (local, h, col, glow = 0, localRot) => {
    n++
    let l = scale(local, k)
    let r = localRot
    if (spread > 0) {
      const j = hash2(n, 3, 17)
      l = add(scale(l, 1 + spread), [0, spread * (0.6 + j), 0])
      r = qMul(localRot ?? ID, qAxisAngle([j, 1 - j, 0.5], spread * 0.9 * (j - 0.5)))
    }
    out.part(c.pos, c.rot, l, scale(h, k), col, glow, r)
  }
}

function car(s: DriveState, look: Look, wall: number): void {
  const c = s.car
  const o = c.pos
  const body = look.carColor
  const g = terrainHeight(configOf(s).world, o[0], o[2], on(s, 'riverFloor'))
  const above = o[1] - g
  if (above < 30 && above > -1 && c.burst === 0) {
    const k = Math.max(0.3, 1 - above / 25) * (on(s, 'hugeCar') ? 8 : 1)
    out.box([o[0], g + 0.02, o[2]], [1.1 * k, 0.01, 2.2 * k], qYaw(c.yaw), [0.13, 0.13, 0.15])
  }
  const p = carPainter(s)
  const wheel = (x: number, z: number): void => {
    if (!c.wheelsOn) return
    p([x, -0.5, z], [0.22, 0.42, 0.42], DARK)
    if (look.detail >= 1) p([x * 1.02, -0.5, z], [0.23, 0.18, 0.18], [0.6, 0.6, 0.62])
  }
  const tail = (x: number, z: number, glow: number) => p([x, 0.05, z], [0.2, 0.07, 0.03], [1, 0.1, 0.1], glow)
  const head = (x: number, z: number) => p([x, 0.05, z], [0.22, 0.08, 0.03], [1, 0.95, 0.7], s.lights ? 2.5 : 1)
  switch (look.car) {
    case 'none':
      return
    case 'box':
      p([0, 0, 0], [1, 0.45, 2], body)
      for (const [x, z] of [[1.05, 1.35], [-1.05, 1.35], [1.05, -1.35], [-1.05, -1.35]] as const) wheel(x, z)
      break
    case 'coupe':
    case 'stunt': {
      p([0, -0.05, 0], [1, 0.33, 2.15], body)
      p([0, 0.5, -0.25], [0.82, 0.25, 1], [0.12, 0.18, 0.3])
      p([0, 0.72, -0.25], [0.84, 0.04, 0.95], body)
      head(0.62, 2.14)
      head(-0.62, 2.14)
      tail(0.65, -2.15, 0.8)
      tail(-0.65, -2.15, 0.8)
      if (look.car === 'coupe') {
        // A racing number on the doors.
        for (const side of [-1, 1]) p([side * 1.01, 0.02, 0.2], [0.01, 0.22, 0.32], WHITE)
        p([0, 0.29, 1.4], [0.5, 0.04, 0.7], [0.95, 0.95, 0.95])
      } else {
        // The stunt car: twin stripes, a wing and a roll bar.
        for (const side of [-1, 1]) p([side * 0.28, 0.29, 0.2], [0.14, 0.04, 2.1], WHITE)
        p([0, 0.62, -2.05], [0.95, 0.05, 0.25], DARK)
        p([0.6, 0.45, -2], [0.05, 0.15, 0.05], DARK)
        p([-0.6, 0.45, -2], [0.05, 0.15, 0.05], DARK)
        p([0, 0.83, -0.55], [0.86, 0.05, 0.05], [0.85, 0.85, 0.88])
      }
      for (const [x, z] of [[1.05, 1.4], [-1.05, 1.4], [1.05, -1.35], [-1.05, -1.35]] as const) wheel(x, z)
      break
    }
    case 'wagon': {
      p([0, -0.05, 0], [1.05, 0.38, 2.45], body)
      // Wood panels along the sides on the prairie, doors that damage knocks off.
      const panel: Vec3 = look.biome === 'prairie' ? [0.86, 0.74, 0.52] : [body[0] * 0.85, body[1] * 0.85, body[2] * 0.85]
      const doors: Vec3[] = [[1.08, 0.05, 0.55], [-1.08, 0.05, 0.55], [1.08, 0.05, -0.75], [-1.08, 0.05, -0.75]]
      doors.forEach((d, i) => {
        if (i >= c.partsLost) p(d, [0.04, 0.3, 0.62], panel)
      })
      p([0, 1.02, -0.4], [0.98, 0.05, 1.55], body)
      for (const [x, z] of [[0.92, 1.05], [-0.92, 1.05], [0.92, -1.9], [-0.92, -1.9], [0.92, -0.4], [-0.92, -0.4]] as const) {
        p([x, 0.66, z], [0.06, 0.34, 0.06], body)
      }
      p([0, 0.62, 1.12], [0.9, 0.3, 0.03], [0.4, 0.55, 0.6], 0.1)
      p([0.85, 1.12, -0.4], [0.04, 0.05, 1.5], DARK)
      p([-0.85, 1.12, -0.4], [0.04, 0.05, 1.5], DARK)
      head(0.65, 2.44)
      head(-0.65, 2.44)
      tail(0.7, -2.46, 1)
      tail(-0.7, -2.46, 1)
      for (const [x, z] of [[1.07, 1.55], [-1.07, 1.55], [1.07, -1.55], [-1.07, -1.55]] as const) wheel(x, z)
      family(s, p, wall)
      roofCargo(s, p)
      if (s.phase === 'pack' || s.phase === 'title') p([0, 1.1, -2.7], [0.95, 0.6, 0.04], body)
      break
    }
  }
  if (c.tape > 0) tapeBall(s, p)
  if (c.burst > 0) fireball(s)
  if (s.hornOn && look.detail >= 1 && Math.floor(wall * 6) % 2 === 0) p([0, 1.6, 2.2], [0.18, 0.18, 0.18], [1, 0.95, 0.3], 1.4)
}

/** landingExplodes: a ball of fire where the car was, while its parts are apart. */
function fireball(s: DriveState): void {
  const c = s.car
  const k = Math.sin(Math.PI * c.burst)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    const r = (0.6 + hash2(i, 5) * 1.8) * k
    const at = add(c.pos, [Math.cos(a) * r, 0.4 + hash2(i, 6) * 1.6 * k, Math.sin(a) * r])
    const size = (0.35 + hash2(i, 7) * 0.5) * k
    out.box(at, [size, size, size], qYaw(a), i % 3 === 0 ? [1, 0.85, 0.3] : [1, 0.42, 0.1], 1.6)
  }
}

/** tapeBall: each repair wraps one more band of grey tape round the car; past five it is a ball. */
function tapeBall(s: DriveState, p: ReturnType<typeof carPainter>): void {
  const tape = s.car.tape
  const grey: Vec3 = [0.66, 0.67, 0.7]
  for (let i = 0; i < Math.min(tape, 12); i++) {
    const grow = 1 + i * 0.07
    p([0, 0.1, -1.6 + (i % 5) * 0.8], [1.12 * grow, 0.55 * grow, 0.16], grey, 0, qAxisAngle([0, 0, 1], i * 0.45))
    p([0, 0.1, 0], [0.16, 0.6 * grow, 2.5 * grow], grey, 0, qAxisAngle([0, 0, 1], 0.3 + i * 0.6))
  }
  if (tape > 5) {
    const r = 1.2 + (tape - 5) * 0.15
    p([0, 0.3, 0], [r * 1.1, r, r * 1.6], [0.62, 0.63, 0.66], 0, qAxisAngle([0, 1, 0], tape * 0.3))
  }
}

const SEATS: Vec3[] = [
  [0.45, 0.4, 0.35],
  [-0.45, 0.4, 0.35],
  [0.45, 0.4, -0.95],
  [-0.45, 0.4, -0.95],
  [0, 0.3, -1.9],
]

function family(s: DriveState, p: ReturnType<typeof carPainter>, wall: number): void {
  const cubes = on(s, 'familyCubes')
  for (const m of s.family) {
    if (m.out) {
      if (m.name === 'Dog') dog(m.pos, ID, m.color)
      else person(m.pos, ID, m.color, m.name === 'Grandma', wall)
      continue
    }
    if (m.inTrunk) continue
    const seat = SEATS[m.seat]!
    if (m.name === 'Grandma' && on(s, 'grandmaRoof')) {
      tpose(p)
      continue
    }
    if (cubes) {
      // Placeholder cubes, big enough to stick out through the roof.
      p(add(seat, [0, 0.72, 0]), [0.6, 0.6, 0.6], [0.78, 0.78, 0.8])
      continue
    }
    if (m.name === 'Dog' && m.seat === 0) {
      dogAtTheWheel(p, m.color, wall)
      continue
    }
    if (m.name === 'Dog') {
      p(seat, [0.16, 0.16, 0.28], m.color)
      p(add(seat, [0, 0.26, 0.3]), [0.13, 0.13, 0.14], m.color)
      p(add(seat, [0.1, 0.42, 0.28]), [0.04, 0.08, 0.04], [0.35, 0.24, 0.12])
      p(add(seat, [-0.1, 0.42, 0.28]), [0.04, 0.08, 0.04], [0.35, 0.24, 0.12])
      continue
    }
    passengerBox(p, m, seat, wall)
  }
}

/**
 * dogDriving, drawn so the chase camera can read it from behind: paws on the wheel, and the head out of the driver's
 * window with its ears and tongue flapping in the wind.
 */
function dogAtTheWheel(p: ReturnType<typeof carPainter>, color: Vec3, wall: number): void {
  const seat = SEATS[0]!
  const ear: Vec3 = [0.35, 0.24, 0.12]
  const flap = Math.sin(wall * 14) * 0.35
  p(add(seat, [0, 0.25, 0]), [0.2, 0.22, 0.3], color)
  p([0.45, 0.62, 0.85], [0.2, 0.2, 0.03], DARK, 0, qAxisAngle([1, 0, 0], -0.5))
  for (const dx of [-0.1, 0.1]) p([0.45 + dx, 0.66, 0.72], [0.05, 0.05, 0.14], color)
  const head: Vec3 = [1.4, 1.02, 0.5]
  p(head, [0.32, 0.29, 0.34], color)
  p(add(head, [0.02, -0.08, 0.4]), [0.19, 0.15, 0.16], color)
  p(add(head, [0.02, 0.0, 0.57]), [0.08, 0.07, 0.03], DARK)
  for (const dz of [-0.1, 0.1]) p(add(head, [0.33, 0.1, dz + 0.15]), [0.02, 0.05, 0.05], DARK)
  p(add(head, [0.08, -0.27, 0.36]), [0.08, 0.16, 0.04], [0.95, 0.45, 0.55], 0, qAxisAngle([1, 0, 0], flap))
  for (const dz of [-0.16, 0.16]) p(add(head, [0.14, 0.32, dz - 0.12]), [0.07, 0.22, 0.13], ear, 0, qAxisAngle([0, 0, 1], -0.9 + flap))
}

function passengerBox(p: ReturnType<typeof carPainter>, m: Passenger, seat: Vec3, wall: number): void {
  const bob = Math.sin(wall * 6 + m.seat) * 0.02
  const small = m.name === 'Kid' ? 0.8 : 1
  p(add(seat, [0, bob, 0]), [0.22 * small, 0.22 * small, 0.14], m.color)
  p(add(seat, [0, 0.36 * small + bob, 0.02]), [0.15 * small, 0.15 * small, 0.15 * small], SKIN)
  p(add(seat, [0, 0.5 * small + bob, 0]), [0.16 * small, 0.05, 0.16 * small], m.name === 'Grandma' ? [0.85, 0.85, 0.85] : [0.2, 0.13, 0.08])
}

function person(at: Vec3, q: Quat, color: Vec3, grey: boolean, wall: number): void {
  out.part(at, q, [0.1, 0.3, 0], [0.08, 0.3, 0.08], [0.2, 0.2, 0.3])
  out.part(at, q, [-0.1, 0.3, 0], [0.08, 0.3, 0.08], [0.2, 0.2, 0.3])
  out.part(at, q, [0, 0.85, 0], [0.22, 0.25, 0.13], color)
  out.part(at, q, [0, 1.25, 0], [0.15, 0.15, 0.15], SKIN)
  out.part(at, q, [0, 1.41, 0], [0.16, 0.04, 0.16], grey ? [0.85, 0.85, 0.85] : [0.2, 0.13, 0.08])
  const wave = Math.sin(wall * 8) * 0.5
  out.part(at, q, [0.3, 1.1, 0], [0.06, 0.25, 0.06], color, 0, qAxisAngle([0, 0, 1], 2.4 + wave))
}

function dog(at: Vec3, q: Quat, color: Vec3): void {
  out.part(at, q, [0, 0, 0], [0.16, 0.14, 0.32], color)
  out.part(at, q, [0, 0.2, 0.34], [0.13, 0.13, 0.14], color)
  for (const [x, z] of [[0.1, 0.2], [-0.1, 0.2], [0.1, -0.2], [-0.1, -0.2]] as const) out.part(at, q, [x, -0.22, z], [0.04, 0.12, 0.04], color)
}

function tpose(p: ReturnType<typeof carPainter>): void {
  const purple: Vec3 = [0.6, 0.45, 0.75]
  const at: Vec3 = [0, 1.07, -0.6]
  p(add(at, [0.1, 0.3, 0]), [0.08, 0.3, 0.08], [0.3, 0.3, 0.4])
  p(add(at, [-0.1, 0.3, 0]), [0.08, 0.3, 0.08], [0.3, 0.3, 0.4])
  p(add(at, [0, 0.85, 0]), [0.22, 0.25, 0.13], purple)
  p(add(at, [0, 1.02, 0]), [0.8, 0.06, 0.06], purple)
  p(add(at, [0, 1.25, 0]), [0.15, 0.15, 0.15], SKIN)
  p(add(at, [0, 1.41, 0]), [0.16, 0.05, 0.16], [0.88, 0.88, 0.88])
}

function roofCargo(s: DriveState, p: ReturnType<typeof carPainter>): void {
  if (!s.packing) return
  // The trunk grid, shown on the roof rack so packing pays off on screen: one cell is 0.3 m.
  const cell = 0.3
  const pk = s.packing
  for (const it of pk.placed) {
    const def = cargoDef(it.id)
    if (!def) continue
    // familyInTrunk packs people too; they ride up there with the tent.
    if (s.glitch.cargoGone && def.gives !== 'person') continue
    const x = (it.x + it.w / 2 - pk.cols / 2) * cell
    const z = -0.4 + (it.y + it.h / 2 - pk.rows / 2) * cell * 1.6
    const tall = def.gives === 'person' ? 0.3 : def.gives === 'junk' ? 0.22 : 0.16
    p([x, 1.07 + tall, z], [(it.w * cell) / 2 - 0.02, tall, (it.h * cell * 1.6) / 2 - 0.02], def.color)
    if (def.gives === 'person') p([x, 1.07 + tall * 2 + 0.1, z + 0.12], [0.12, 0.12, 0.12], SKIN)
  }
}

function dust(s: DriveState, wall: number): void {
  const c = s.car
  const speed = Math.hypot(c.vel[0], c.vel[2])
  if (!c.grounded || speed < 8 || c.wrecked > 0) return
  const back: Vec3 = [-Math.sin(c.yaw), 0, -Math.cos(c.yaw)]
  const n = 6
  for (let i = 0; i < n; i++) {
    const age = (wall * 9 + i / n) % 1
    const j = hash2(i, Math.floor(wall * 9 + i / n), 11)
    const side = (i % 2 === 0 ? 1 : -1) * 0.9
    const at = add(add(c.pos, rotate(qYaw(c.yaw), [side, 0, 0])), add(scale(back, 2.3 + age * 3), [(j - 0.5) * 0.4, -0.75 + age * 0.5, 0]))
    const r = 0.04 + age * 0.1
    out.box(at, [r, r, r], qYaw(j * 6), [0.95, 0.93, 0.88], 0.3)
  }
}

function splash(s: DriveState, wall: number): void {
  const c = s.car
  for (let i = 0; i < 10; i++) {
    const age = (wall * 5 + i / 10) % 1
    const side = i % 2 === 0 ? 1.3 : -1.3
    out.box(add(c.pos, [side + Math.sin(i) * 0.3, -0.4 + age * 1.4 - age * age * 1.2, Math.cos(i * 2) * 1.5]), [0.12, 0.12, 0.12], ID, [0.75, 0.88, 0.95], 0.4)
  }
}
