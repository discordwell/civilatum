import type { Camera } from '../camera'
import { RIVER_Z, cargoDef } from '../content'
import { configOf, driveTime, has, on } from '../core'
import { add, hash2, lerp, lerp3, qAxisAngle, qMul, qYaw, rotate, scale, type Quat, type Vec3 } from '../math'
import { blockTop, fallHole, groundGrid, mirrorCamera, pictureCamera, pictureFog, rainDrops, type GroundGrid, type Hole } from '../picture'
import { stormNear } from '../run'
import { ID, carShapes, cloudShapes, personShapes, propShapes, rampShapes, type Emit, type MarkTag } from '../shapes'
import type { DriveState, Look } from '../types'
import { LOT, LOT_PADS, PAD_RADIUS, ROAD_HALF, WATER_Y, riverDepth, roadX, roadY, terrainHeight } from '../world'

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
/** The boxes from `from` up to `to` (box indices) show `tag`. */
export interface Mark {
  tag: MarkTag
  from: number
  to: number
}
export interface Scene {
  boxes: Float32Array
  count: number
  camera: Camera
  /** The rear camera's view, drawn small at the top, or null. */
  mirror: Camera | null
  look: SceneLook
  /** Which boxes show which bug: what the picture gives away, for the check that the count agrees (agree.ts). */
  marks: Mark[]
  /** The ground's grid, with fallThrough's hole, which is drawn as blocks left out. */
  ground: GroundGrid
}

/** Where a scene's boxes go: one for the view, and the engine keeps its own (screen.ts). */
export class SceneBuffer {
  a: Float32Array
  n = 0
  marks: Mark[] = []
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
  /** The box just added shows `tag`. */
  tagLast(tag: MarkTag): void {
    const i = this.n - 1
    const last = this.marks[this.marks.length - 1]
    if (last && last.tag === tag && last.to === i) last.to++
    else this.marks.push({ tag, from: i, to: i + 1 })
  }
  /** The boxes `draw` adds show `tag`. */
  mark(tag: MarkTag, draw: () => void): void {
    const from = this.n
    draw()
    if (this.n > from) this.marks.push({ tag, from, to: this.n })
  }
  /** A box placed in another box's frame (a car part). */
  part(origin: Vec3, rot: Quat, local: Vec3, h: Vec3, col: Vec3, glow = 0, localRot?: Quat): void {
    this.box(add(origin, rotate(rot, local)), h, localRot ? qMul(rot, localRot) : rot, col, glow)
  }
}

const VIEW = new SceneBuffer(8192)
let out = VIEW
const WHITE: Vec3 = [0.93, 0.93, 0.9]
const DARK: Vec3 = [0.1, 0.1, 0.11]

export interface SceneOptions {
  /** The highway's terrain block size in metres; bigger blocks are fewer boxes. */
  tile?: number
  /** Leave the ground's blocks out: the engine walks their grid instead (picture.ts groundHides). */
  ground?: boolean
  /** Where the boxes go, if not the view's buffer. */
  into?: SceneBuffer
}

/**
 * The frame for this state, drawn from the camera the engine keeps (picture.ts), so the picture is what the engine
 * counts by. `wallTime` (seconds) only moves decoration such as rain and flames; it never feeds back into the state.
 */
export function buildScene(s: DriveState, wallTime: number, opts: SceneOptions = {}): Scene {
  const cfg = configOf(s)
  const look = cfg.look
  out = opts.into ?? VIEW
  out.n = 0
  out.marks = []
  const camera = pictureCamera(s)
  const hole = fallHole(s)
  const grid = groundGrid(s, camera.eye, opts.tile)
  if (opts.ground !== false) ground(s, grid)
  switch (cfg.world) {
    case 'baseplate':
      // The spawn pad every empty place starts with.
      out.box([0, 0.03, 0], [3, 0.06, 3], ID, [0.32, 0.33, 0.37])
      out.box([0, 0.07, 0], [1.6, 0.04, 1.6], ID, [0.42, 0.43, 0.47])
      break
    case 'lot':
      lotMarkings()
      if (s.ramps.length > 0) stuntPark(s)
      break
    case 'highway':
      highway(s, camera.eye, wallTime, hole)
      break
  }
  for (const r of s.ramps) rampShapes(r, look, draw)
  // The highway has props for 3 km; draw only those near the camera.
  for (const p of s.props) if (!p.hit && Math.abs(p.pos[2] - camera.eye[2]) <= 260) propShapes(p, look, wallTime, draw)
  s.gates.forEach((g, i) => gate(s, g, i))
  for (const c of s.clouds) {
    if (c.state === 'sky') cloudShapes(c, draw)
    else out.mark('cloudsFall', () => cloudShapes(c, draw))
  }
  if (has(s, 'longRoad')) landmarks(s, wallTime)
  if (has(s, 'car')) {
    car(s, look, wallTime)
    leftBehind(s, wallTime)
  }
  for (const l of s.loose) {
    const tag = l.kind === 'cargo' ? 'cargoYeet' : l.kind === 'wheel' ? 'wheelsOff' : null
    if (tag) out.mark(tag, () => out.box(l.pos, l.size, l.rot, l.color))
    else out.box(l.pos, l.size, l.rot, l.color)
  }
  if (look.biome === 'lot' && cfg.look.detail >= 1) dust(s, wallTime)
  if (s.wet) splash(s, wallTime)
  return { boxes: out.a, count: out.n, camera, mirror: mirrorCamera(s), look: sceneLook(s), marks: out.marks, ground: grid }
}

function sceneLook(s: DriveState): SceneLook {
  const look = configOf(s).look
  const near = stormNear(s)
  let skyTop = lerp3(look.skyTop, [0.05, 0.03, 0.08], near * 0.8)
  let skyHorizon = lerp3(look.skyHorizon, [0.25, 0.15, 0.22], near * 0.7)
  // How far the picture sees is the engine's, which counts what shows through it.
  const fog = pictureFog(s)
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
  }
  if (s.rain > 0) skyHorizon = lerp3(skyHorizon, [0.42, 0.42, 0.46], s.rain * 0.35)
  if (fog.wall) skyHorizon = [0.78, 0.78, 0.8]
  if (fog.under) {
    skyTop = [0.05, 0.25, 0.32]
    skyHorizon = [0.1, 0.38, 0.42]
  }
  const car = s.car
  const fwd = rotate(car.rot, [0, -0.08, 1])
  return {
    skyTop,
    skyHorizon,
    fogNear: fog.near,
    fogFar: fog.far,
    sun,
    edge: look.edge,
    flash: s.flash,
    night: s.night,
    headlights: s.lights ? { pos: add(car.pos, rotate(car.rot, [0, 0.2, 2.3])), dir: fwd } : null,
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Ground

const inHole = (h: Hole | null, x: number, z: number): boolean => h !== null && Math.hypot(x - h.x, z - h.z) < h.r

/** The ground's blocks, on the grid the engine looks past (picture.ts groundGrid), coloured for the build. */
function ground(s: DriveState, g: GroundGrid): void {
  const look = configOf(s).look
  const ash = look.biome === 'ash'
  const near = stormNear(s)
  const ashTone: Vec3 = [0.32, 0.3, 0.26]
  const t = g.t
  for (let i = 0; i < g.nx; i++) {
    const x = g.x0 + i * t
    for (let k = 0; k < g.nz; k++) {
      const top = blockTop(g, i, k)
      if (Number.isNaN(top)) continue
      const z = g.z0 + k * t
      const cx = x + t / 2
      const cz = z + t / 2
      let col: Vec3
      if (g.world === 'baseplate') {
        const v = (((x + z) / t) & 1) === 0 ? 0.6 : 0.57
        col = [v, v, v + 0.01]
      } else if (g.world === 'lot') {
        const paved = Math.abs(cx) < LOT.paved && Math.abs(cz) < LOT.paved
        const j = hash2(x, z) * 0.04
        col = paved ? [look.road[0] + j, look.road[1] + j, look.road[2] + j] : [look.grass[0] + j, look.grass[1] + j, look.grass[2] + j * 0.5]
      } else {
        const d = Math.abs(cx - roadX(cz))
        const j = hash2(x, z, 3)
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
      }
      out.box([cx, top - g.depth / 2, cz], [t / 2, g.depth / 2, t / 2], ID, col)
    }
  }
}

function lotMarkings(): void {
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

const RED: Vec3 = [0.88, 0.16, 0.14]
const YELLOW: Vec3 = [1, 0.8, 0.12]

/**
 * Flip Lot dressed as a stunt park, in its own blocks: a painted target where each side's jump comes down, chevrons
 * on the run-up to every ramp, grandstands and floodlights round the edge. play-w3d found it read as "an almost empty
 * orange screen with a small car"; it should read at a glance as a place to do tricks.
 */
function stuntPark(s: DriveState): void {
  // The targets: a blocky bullseye, white, red, white, on the asphalt.
  for (const p of LOT_PADS) {
    const ring = (r: number, w: number, y: number, col: Vec3) => {
      for (const [dx, dz, hx, hz] of [[0, r, r, w], [0, -r, r, w], [r, 0, w, r - w], [-r, 0, w, r - w]] as const) {
        out.box([p.x + dx, y, p.z + dz], [hx, 0.02, hz], ID, col)
      }
    }
    ring(PAD_RADIUS, 0.45, 0.012, WHITE)
    ring(PAD_RADIUS - 1.1, 0.45, 0.012, RED)
    ring(PAD_RADIUS - 2.2, 0.45, 0.012, WHITE)
    out.box([p.x, 0.012, p.z], [0.8, 0.02, 0.8], ID, RED)
  }
  // Chevrons on the run-up to each ramp, pointing up it.
  for (const r of s.ramps) {
    const q = qYaw(r.yaw)
    for (let k = 1; k <= 3; k++) {
      const back = r.length / 2 + 2 + k * 3.2
      for (const side of [-1, 1]) {
        const at = add([r.x, 0.012, r.z], rotate(q, [side * 1.1, 0, -back]))
        out.box(at, [1.3, 0.02, 0.28], qYaw(r.yaw + side * 0.6), YELLOW)
      }
    }
  }
  // Grandstands beyond the edge of the map, rising out of the void on their own walls, a banner on each, and a
  // floodlight at each corner. Out past where the chase camera can go (the edge and its arm), so never between it and
  // the car: on the lot's edge, they hid a bouncing car.
  const team: Vec3[] = [[0.13, 0.45, 0.92], [0.92, 0.28, 0.18], [0.95, 0.95, 0.95]]
  const out0 = LOT.edge + 14
  for (let side = 0; side < 4; side++) {
    const q = qYaw((side * Math.PI) / 2)
    for (const [i, along] of [-60, 0, 60].entries()) {
      const col = team[(side + i) % 3]!
      const base = rotate(q, [along, 0, out0])
      out.box(add(base, [0, -9, 0]), [14, 10, 3], q, [0.3, 0.3, 0.33])
      out.box(add(base, rotate(q, [0, 2.6, 1.5])), [14, 1.6, 1.6], q, col)
      out.box(add(base, rotate(q, [0, 5.4, 3.2])), [14, 1.6, 1.6], q, lerp3(col, [0, 0, 0], 0.2))
      out.box(add(base, rotate(q, [0, 8.6, 3.8])), [12, 1.6, 0.2], q, YELLOW)
    }
    const corner = rotate(q, [out0 - 6, 0, out0 - 6])
    out.box(add(corner, [0, 4, 0]), [0.45, 22, 0.45], ID, [0.5, 0.52, 0.55])
    out.box(add(corner, [0, 26.6, 0]), [2.2, 0.8, 0.6], q, [1, 0.97, 0.8], 0.8)
  }
}

function highway(s: DriveState, eye: Vec3, wall: number, hole: Hole | null): void {
  const look = configOf(s).look
  const ash = look.biome === 'ash'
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
  if (has(s, 'storm') && s.phase === 'drive') stormWall(s)
  if (s.rain > 0 && on(s, 'rainUp')) out.mark('rainUp', () => rain(s, eye, wall))
  else if (s.rain > 0) rain(s, eye, wall)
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

/**
 * A wall of churning cloud, and its ceiling reaching 126 m toward the car. It churns by the game's clock, not the
 * wall's: it hides the first clouds that fall on the storm builds, and the engine counts what shows past it.
 */
function stormWall(s: DriveState): void {
  const sz = s.storm.z
  const dir = s.storm.dir
  const t = s.t
  for (let i = -16; i <= 16; i++) {
    const x = roadX(sz) + i * 6
    const wob = Math.sin(t * 1.7 + i * 1.3) * 3
    const hgt = 28 + 14 * hash2(i, 1, 9) + wob
    const glow = s.flash > 0.5 && hash2(i, Math.floor(t * 8), 2) > 0.7 ? 1.4 : 0
    out.box([x, terrainHeight('highway', x, sz) + hgt / 2, sz - dir * hash2(i, 2) * 6], [3.4, hgt / 2, 3.4], ID, [0.2, 0.14, 0.26], glow)
  }
  for (let k = 0; k < 14; k++) {
    for (let i = -6; i <= 6; i++) {
      const z = sz + dir * k * 9
      out.box([roadX(z) + i * 10 + Math.sin(k + t) * 2, 34 - k * 0.6, z], [5.5, 2 + hash2(i, k) * 2, 5], ID, [0.16, 0.12, 0.2])
    }
  }
}

function rain(s: DriveState, eye: Vec3, wall: number): void {
  // rainUp: the same drops, played backwards.
  const up = on(s, 'rainUp')
  const n = rainDrops(s)
  for (let i = 0; i < n; i++) {
    const rx = eye[0] - 30 + hash2(i, 1, 5) * 60
    const rz = eye[2] - 10 + hash2(i, 2, 5) * 70
    const fall = (hash2(i, 3, 5) * 30 + wall * 26) % 30
    const ry = up ? eye[1] - 10 + fall : eye[1] + 20 - fall
    out.box([rx, ry, rz], [0.015, 0.4, 0.015], ID, [0.6, 0.65, 0.75], 0.3)
  }
}

/**
 * The scene's way of drawing a shape: solid or not, a box is a box here (the engine keeps the camera clear of them), and
 * a box that gives a bug away is marked with it.
 */
const draw: Emit = (c, h, q, col, glow, _solid, tag) => {
  out.box(c, h, q, col, glow)
  if (tag) out.tagLast(tag)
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
        personShapes([roadX(z) + side * (ROAD_HALF + 2.5), y, z + 4], qYaw(-side * Math.PI / 2), [0.35, 0.5, 0.3], false, wall, draw)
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

function car(s: DriveState, look: Look, wall: number): void {
  const c = s.car
  const o = c.pos
  const g = terrainHeight(configOf(s).world, o[0], o[2], on(s, 'riverFloor'))
  const above = o[1] - g
  // No shadow over fallThrough's hole: there is no floor to fall on.
  if (above < 30 && above > -1 && c.burst === 0 && !fallHole(s)) {
    const k = Math.max(0.3, 1 - above / 25) * (on(s, 'hugeCar') ? 8 : 1)
    out.box([o[0], g + 0.02, o[2]], [1.1 * k, 0.01, 2.2 * k], qYaw(c.yaw), [0.13, 0.13, 0.15])
  }
  const from = out.n
  carShapes(s, look, wall, draw)
  // The car shows the bugs that change how it looks, and every bug that is the way it moves.
  const tags: MarkTag[] = ['car']
  if (on(s, 'hugeCar')) tags.push('hugeCar')
  if (!c.wheelsOn) tags.push('wheelsOff')
  if (c.burst > 0) tags.push('landingExplodes')
  for (const tag of tags) out.marks.push({ tag, from, to: out.n })
}

/** Whoever fell off, standing on the road where they landed. */
function leftBehind(s: DriveState, wall: number): void {
  for (const m of s.family) {
    if (!m.out) continue
    if (m.name === 'Dog') dog(m.pos, ID, m.color)
    else if (m.name === 'Grandma') out.mark('grandmaRoof', () => personShapes(m.pos, ID, m.color, true, wall, draw))
    else personShapes(m.pos, ID, m.color, false, wall, draw)
  }
}

function dog(at: Vec3, q: Quat, color: Vec3): void {
  out.part(at, q, [0, 0, 0], [0.16, 0.14, 0.32], color)
  out.part(at, q, [0, 0.2, 0.34], [0.13, 0.13, 0.14], color)
  for (const [x, z] of [[0.1, 0.2], [-0.1, 0.2], [0.1, -0.2], [-0.1, -0.2]] as const) out.part(at, q, [x, -0.22, z], [0.04, 0.12, 0.04], color)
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
