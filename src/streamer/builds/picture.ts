import { chaseAim, hasRearCam, underWater, type Camera } from './camera'
import { configOf, floorGone, has, on } from './core'
import { add, cross, len, lerp, lerp3, norm, rotate, scale, sub, type Quat, type Vec3 } from './math'
import { carShapes, cloudShapes, gateHeight, gatePosts, propShapes, rampShapes, type Emit, type MarkTag } from './shapes'
import type { Cover, DriveState, Screen, WorldKind } from './types'
import { LOT, PLATE, WATER_Y, riverDepth, roadX, terrainHeight } from './world'

// The picture, as the engine owns it: where the camera is, how far the fog lets you see, where the rear-view mirror
// covers the frame, and how much of a thing shows past what the picture draws in front of it. The scene draws exactly
// this camera and this fog, and the engine counts a bug on screen by the same sums, so the two cannot disagree about
// what is in view. They used to work it out apart: the scene eased its camera by wall time while the engine modelled
// the easing, and five defects in three verification rounds were the two drifting apart (agree.ts checks they no
// longer do). A sixth was a cloud counted behind the storm's ceiling, when nothing in front was taken off.

/**
 * The window the engine reckons in when no window says otherwise (a playtest with no screen: the sim's, a test's), in
 * CSS pixels: the 590x400 the verifiers play at, between the 464x304 early pane and the 840x535 late one, with nothing
 * over it. A view passes its own (DriveInput.screen), so a bug counts by the picture that window shows.
 */
export const PICTURE: Screen = { w: 590, h: 400, covers: [] }

/** The cam corner the facecam may cover, top right (look.md); BuildView.css has it as --cam-w and --cam-h. */
export const CAM_CORNER = { w: 228, h: 200 }

/**
 * Where the rear-view mirror sits in a w x h picture, in CSS pixels from the top left: top centre, kept left of the cam
 * corner (228 px wide) that the facecam may cover. On a small window it moves left, but not over the distance readout
 * top left (15u wide, u the HUD's type size, BuildView.css --u), and narrows instead. BuildView.css .bv-rearcam
 * centres its label under it by the same sums.
 */
export function mirrorRect(w: number, h: number): { x: number; y: number; w: number; h: number } {
  const u = Math.min(18, Math.max(10, 0.03 * h))
  const fit = w - CAM_CORNER.w - 8
  const mx = Math.round(Math.max(Math.min((w - w * 0.28) / 2, fit - w * 0.28), w * 0.02 + 15 * u))
  const mw = Math.round(Math.min(w * 0.28, fit - mx))
  return { x: mx, y: Math.round(h * 0.03), w: mw, h: Math.round(h * 0.13) }
}

// ---------------------------------------------------------------------------------------------------------------
// Projection: the renderer's matrices

export type Mat4 = Float32Array

function perspective(fovDeg: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[10] = (far + near) / (near - far)
  m[11] = -1
  m[14] = (2 * far * near) / (near - far)
  return m
}

function lookAt(eye: Vec3, target: Vec3): Mat4 {
  let zx = eye[0] - target[0]
  let zy = eye[1] - target[1]
  let zz = eye[2] - target[2]
  let l = Math.hypot(zx, zy, zz) || 1
  zx /= l
  zy /= l
  zz /= l
  // up (0,1,0) x z
  let xx = zz
  const xy = 0
  let xz = -zx
  l = Math.hypot(xx, xy, xz) || 1
  xx /= l
  xz /= l
  const yx = zy * xz - zz * xy
  const yy = zz * xx - zx * xz
  const yz = zx * xy - zy * xx
  const m = new Float32Array(16)
  m[0] = xx
  m[1] = yx
  m[2] = zx
  m[4] = xy
  m[5] = yy
  m[6] = zy
  m[8] = xz
  m[9] = yz
  m[10] = zz
  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2])
  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2])
  m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2])
  m[15] = 1
  return m
}

function mul(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0
      for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!
      o[c * 4 + r] = s
    }
  return o
}

export function viewProj(cam: Camera, aspect: number): Mat4 {
  return mul(perspective(cam.fov, aspect, 0.1, 700), lookAt(cam.eye, cam.target))
}

/** Project a world point to canvas pixels, or null when it is behind the camera. */
export function project(cam: Camera, w: number, h: number, p: Vec3): [number, number] | null {
  const m = viewProj(cam, w / h)
  const x = m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!
  const y = m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!
  const ww = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!
  if (ww <= 0.1) return null
  return [((x / ww + 1) / 2) * w, ((1 - y / ww) / 2) * h]
}

// ---------------------------------------------------------------------------------------------------------------
// The cameras

/** The chase camera as drawn: eased toward its aim once a tick, and pulled in front of anything solid in the way. */
export interface ChaseView {
  eye: Vec3
  target: Vec3
  /** False until the first tick of the drive, when the camera starts at its aim. */
  ready: boolean
  /** How much of its arm the camera has out, 0..1: less while something solid stands between it and the car. */
  reach: number
}
export const newChaseView = (): ChaseView => ({ eye: [0, 0, 0], target: [0, 0, 0], ready: false, reach: 1 })

/** How far the camera closes on its aim in a tick: the eye slowly, the point it looks at faster. */
export const EASE = { eye: 0.12, target: 0.3 }
/** How far in front of a solid thing the eye stops, and how near the car it may come, in metres. */
const CLEARANCE = 0.4
const CLOSEST = 2.6

/** fallThrough's hole in the ground round the car: tiles whose middle is within `r` of (x, z) are not drawn. */
export interface Hole {
  x: number
  z: number
  r: number
  /** The floor's height there, and whether the car has sunk under it. */
  floor: number
  under: boolean
}

/**
 * fallThrough: while the floor is gone, and while the car is under it, the scene leaves the ground round the car out,
 * so you see it drop through. Wide enough that the chase camera, 8.5 m back, looks down through it.
 */
export function fallHole(s: DriveState): Hole | null {
  if (!on(s, 'fallThrough') || s.phase !== 'drive') return null
  const c = s.car.pos
  // The floor the car drives on: with riverFloor, the river's bed.
  const floor = terrainHeight(configOf(s).world, c[0], c[2], on(s, 'riverFloor'))
  const under = c[1] < floor - 0.5
  return floorGone(s) || under ? { x: c[0], z: c[2], r: 11, floor, under } : null
}

/**
 * The ground as the scene lays it: a grid of blocks `t` metres square, each with its top where the terrain is and
 * `depth` deep, and none in fallThrough's hole or past the edge. The scene draws a box for each block
 * (render/scene.ts); the engine walks the grid along a line of sight (groundHides), so a hill or the floor hides a
 * thing from both.
 */
export interface GroundGrid {
  world: WorldKind
  x0: number
  z0: number
  t: number
  nx: number
  nz: number
  depth: number
  hole: Hole | null
  /** Each block's top once worked out (blockTop): -Infinity until then, NaN where no block is drawn. */
  tops: Float64Array
}

/** The ground's grid this tick. The highway's follows the camera, in `tile` metre blocks (the view's: 3). */
export function groundGrid(s: DriveState, eye: Vec3, tile = 3): GroundGrid {
  const world = configOf(s).world
  const hole = fallHole(s)
  const grid = (x0: number, z0: number, t: number, nx: number, nz: number, depth: number): GroundGrid => ({
    world, x0, z0, t, nx, nz, depth, hole, tops: new Float64Array(nx * nz).fill(-Infinity),
  })
  switch (world) {
    case 'baseplate':
      return grid(PLATE.x0, PLATE.z0, 4, (PLATE.x1 - PLATE.x0) / 4, (PLATE.z1 - PLATE.z0) / 4, 1)
    case 'lot':
      return grid(-LOT.edge, -LOT.edge, 6, (2 * LOT.edge) / 6, (2 * LOT.edge) / 6, 1)
    case 'highway':
      return grid(Math.floor((roadX(eye[2] + 60) - 81) / tile) * tile, Math.floor((eye[2] - 24) / tile) * tile, tile, Math.ceil(162 / tile), Math.ceil(222 / tile), 4)
  }
}

/** The top of block (i, k), or NaN where no block is drawn: off the grid, or in the hole. */
export function blockTop(g: GroundGrid, i: number, k: number): number {
  if (i < 0 || k < 0 || i >= g.nx || k >= g.nz) return NaN
  const at = k * g.nx + i
  const known = g.tops[at]!
  if (known !== -Infinity) return known
  const cx = g.x0 + (i + 0.5) * g.t
  const cz = g.z0 + (k + 0.5) * g.t
  const h = g.hole
  const top = h && Math.hypot(cx - h.x, cz - h.z) < h.r ? NaN : terrainTop(g, cx, cz)
  g.tops[at] = top
  return top
}

/** Where the top of a block whose middle is (cx, cz) is, or would be. */
const terrainTop = (g: GroundGrid, cx: number, cz: number): number => (g.world === 'highway' ? terrainHeight('highway', cx, cz, true) : 0)

/**
 * The line of sight from `e` to `p` passes through a block of the ground before it gets there. The block the eye is
 * inside does not count: from in there the renderer draws none of it.
 */
export function groundHides(g: GroundGrid, e: Vec3, p: Vec3): boolean {
  const gx = (e[0] - g.x0) / g.t
  const gz = (e[2] - g.z0) / g.t
  const dx = (p[0] - g.x0) / g.t - gx
  const dz = (p[2] - g.z0) / g.t - gz
  const dy = p[1] - e[1]
  // Stop a hair short of the point itself, which may sit on a block's top.
  const end = 1 - 0.02 / Math.max(0.02, Math.hypot(p[0] - e[0], dy, p[2] - e[2]))
  let i = Math.floor(gx)
  let k = Math.floor(gz)
  const si = dx > 0 ? 1 : -1
  const sk = dz > 0 ? 1 : -1
  const di = dx !== 0 ? Math.abs(1 / dx) : Infinity
  const dk = dz !== 0 ? Math.abs(1 / dz) : Infinity
  let ti = dx > 0 ? (i + 1 - gx) / dx : dx < 0 ? (gx - i) / -dx : Infinity
  let tk = dz > 0 ? (k + 1 - gz) / dz : dz < 0 ? (gz - k) / -dz : Infinity
  let t0 = 0
  for (;;) {
    const t1 = Math.min(ti, tk, end)
    const top = blockTop(g, i, k)
    if (!Number.isNaN(top)) {
      const bottom = top - g.depth
      const ya = e[1] + t0 * dy
      const yb = e[1] + t1 * dy
      const inside = t0 === 0 && e[1] > bottom && e[1] < top
      if (!inside && Math.max(ya, yb) > bottom && Math.min(ya, yb) < top) return true
    }
    if (t1 >= end) return false
    if (ti < tk) {
      i += si
      t0 = ti
      ti += di
    } else {
      k += sk
      t0 = tk
      tk += dk
    }
  }
}

/** The camera before it is pulled in front of something solid. */
function armCamera(s: DriveState): Camera {
  const car = s.car
  const cfg = configOf(s)
  if (!has(s, 'car')) {
    // Nothing to follow: drift over the empty plate.
    const a = s.t * 0.08
    return { eye: [Math.sin(a) * 30, 14, -20 + Math.cos(a) * 10], target: [0, 0, 30], fov: 60 }
  }
  // hugeCar: the camera stands back far enough to see the whole building-sized car, as the chase camera does.
  const k = on(s, 'hugeCar') ? 3.2 : 1
  if (s.phase === 'title') {
    // The title screen circles the car in the driveway.
    const a = 0.9 + s.t * 0.2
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
  if (on(s, 'cameraStuck') || !s.view.ready) return aim
  // Under the river with riverFloor, the camera goes under too, so you see the car on the bottom.
  const eye: Vec3 = [...s.view.eye]
  if (underWater(s)) {
    eye[1] = Math.min(eye[1], WATER_Y - 0.4)
    const bed = Math.max(terrainHeight(cfg.world, eye[0], eye[2], true), terrainHeight(cfg.world, car.pos[0], car.pos[2], true))
    eye[1] = Math.max(eye[1], bed + 1.4)
  }
  // Through the floor with fallThrough, the camera stays up on the floor and looks down the hole at the car dropping
  // into the void.
  const hole = fallHole(s)
  if (hole?.under) return { eye: [eye[0], Math.max(eye[1], hole.floor + 4), eye[2]], target: [...car.pos], fov: aim.fov }
  return { eye, target: [...s.view.target], fov: aim.fov }
}

/** The main picture's camera this tick: what the scene draws and what the engine counts by. */
export function pictureCamera(s: DriveState): Camera {
  const cam = armCamera(s)
  // With cameraStuck the camera is bolted to the spawn, and seeing the car drive off behind things is the joke.
  if (!has(s, 'car') || on(s, 'cameraStuck')) return cam
  const focus = add(s.car.pos, [0, 0.5, 0])
  const arm = sub(cam.eye, focus)
  const eye = s.view.reach >= 1 || len(arm) < CLOSEST ? cam.eye : add(focus, scale(arm, s.view.reach))
  return { ...cam, eye: s.phase === 'drive' ? outOfPosts(s, eye) : eye }
}

/** How near a gate post's middle the eye may come, in plan: its corner, and the clearance. */
const POST_REACH = 0.3 * Math.SQRT2 + CLEARANCE

/**
 * The eye pushed sideways out of any gate post it stands in or against: a car that scrapes a post brings the camera,
 * at its shortest arm, through it (verify-builds2-w3e-r2: on Flip Lot the camera sat behind and in a gate's post).
 */
function outOfPosts(s: DriveState, eye: Vec3): Vec3 {
  const height = gateHeight(configOf(s).world === 'lot')
  const posts: Vec3[] = []
  for (const g of s.gates) if (Math.hypot(g.x - eye[0], g.z - eye[2]) < g.width) gatePosts(g, height, [0, 0, 0], (c) => posts.push(c))
  let out = eye
  for (const p of posts) {
    const dx = out[0] - p[0]
    const dz = out[2] - p[2]
    const d = Math.hypot(dx, dz)
    if (out[1] >= height || d >= POST_REACH) continue
    const k = POST_REACH / Math.max(d, 1e-6)
    out = d > 1e-6 ? [p[0] + dx * k, out[1], p[2] + dz * k] : [p[0] + POST_REACH, out[1], p[2]]
  }
  return out
}

/** The rear camera's view, drawn small at the top: the builds with the storm, while driving. */
export function mirrorCamera(s: DriveState): Camera | null {
  if (!hasRearCam(s)) return null
  const car = s.car
  const fwd: Vec3 = [Math.sin(car.yaw), 0, Math.cos(car.yaw)]
  return { eye: add(car.pos, add(scale(fwd, -2.8), [0, 1.6, 0])), target: add(car.pos, add(scale(fwd, -40), [0, 2, 0])), fov: 55 }
}

/**
 * Once a tick, after everything moved: the chase camera eases toward its aim (at a steady speed it never arrives, and
 * trails it by (1 - k) / k ticks of travel), stays out of the ground, and something solid between it and the car (a
 * tree, the bus, a ramp's back) pulls the eye in front of it, as Roblox's own camera does, easing back out once clear.
 */
export function stepView(s: DriveState): void {
  if (!has(s, 'car') || on(s, 'cameraStuck')) return
  const v = s.view
  const car = s.car
  if (s.phase === 'drive') {
    const cfg = configOf(s)
    const aim = chaseAim(s)
    if (!v.ready) {
      v.eye = [...aim.eye]
      v.target = [...aim.target]
      v.ready = true
    } else {
      v.eye = lerp3(v.eye, aim.eye, EASE.eye)
      v.target = lerp3(v.target, aim.target, EASE.target)
    }
    // Keep the camera out of the ground, unless the car is under it (then follow it into the void).
    const bed = on(s, 'riverFloor')
    const g = terrainHeight(cfg.world, v.eye[0], v.eye[2], bed)
    if (car.pos[1] > terrainHeight(cfg.world, car.pos[0], car.pos[2], bed) && v.eye[1] < g + 1.2) v.eye[1] = g + 1.2
  }
  const focus = add(car.pos, [0, 0.5, 0])
  const arm = sub(armCamera(s).eye, focus)
  const length = len(arm)
  if (length < CLOSEST) return
  let clear = 1
  forSolids(s, focus, length, (c, h, q) => {
    clear = Math.min(clear, entry(c, h, q, focus, arm))
  })
  const want = clear < 1 ? Math.max(CLOSEST / length, clear - CLEARANCE / length) : 1
  v.reach = Math.min(want, v.reach + (1 - v.reach) * 0.08)
}

/** The solid boxes within `r` metres of `p`: ramps, trees, rocks, wrecks, the bus, clouds that came down, gates' posts. */
function forSolids(s: DriveState, p: Vec3, r: number, each: (c: Vec3, h: Vec3, q: Quat) => void): void {
  const look = configOf(s).look
  const emit: Emit = (c, h, q, _col, _glow, solid) => {
    if (solid) each(c, h, q)
  }
  // The biggest thing (a mesa) reaches 12 m from its middle.
  const near = (x: number, z: number) => Math.hypot(x - p[0], z - p[2]) < r + 14
  for (const ramp of s.ramps) if (near(ramp.x, ramp.z)) rampShapes(ramp, look, emit)
  for (const prop of s.props) if (!prop.hit && near(prop.pos[0], prop.pos[2])) propShapes(prop, look, s.t, emit)
  for (const c of s.clouds) if (c.state === 'down' && near(c.pos[0], c.pos[2])) cloudShapes(c, emit)
  const height = gateHeight(configOf(s).world === 'lot')
  for (const g of s.gates) if (near(g.x, g.z)) gatePosts(g, height, [0, 0, 0], emit)
}

/**
 * Where the segment from `p` along `d` (0..1) first enters a box, or 1 if it misses. A segment that starts inside the
 * box also gives 1: there is no getting in front of that one.
 */
function entry(c: Vec3, h: Vec3, q: Quat, p: Vec3, d: Vec3): number {
  const inv: Quat = [-q[0], -q[1], -q[2], q[3]]
  const from = rotate(inv, sub(p, c))
  const dir = rotate(inv, d)
  let t0 = -Infinity
  let t1 = Infinity
  for (let k = 0; k < 3; k++) {
    if (Math.abs(dir[k]!) < 1e-9) {
      if (Math.abs(from[k]!) > h[k]!) return 1
      continue
    }
    const ta = (-h[k]! - from[k]!) / dir[k]!
    const tb = (h[k]! - from[k]!) / dir[k]!
    t0 = Math.max(t0, Math.min(ta, tb))
    t1 = Math.min(t1, Math.max(ta, tb))
    if (t0 > t1) return 1
  }
  return t0 > 0 && t0 < 1 ? t0 : 1
}

// ---------------------------------------------------------------------------------------------------------------
// Fog

export interface PictureFog {
  near: number
  far: number
  /** fogWall's wall of fog fills the picture. */
  wall: boolean
  /** The camera is under the river. */
  under: boolean
}

/** How far the picture sees this tick: the build's fog, closing in at night, fogWall's wall, or under the river. */
export function pictureFog(s: DriveState): PictureFog {
  const look = configOf(s).look
  let near = look.fogNear
  let far = look.fogFar
  let wall = false
  if (s.night > 0) far = lerp(far, 140, s.night)
  // The storm's fog: it rolls in with the storm, once the drive starts.
  if (on(s, 'fogWall') && (s.phase === 'drive' || s.phase === 'over')) {
    near = 1
    far = 11
    wall = true
  }
  const eye = pictureCamera(s).eye
  const under = eye[1] < WATER_Y - 0.2 && riverDepth(eye[2]) > 0
  if (under) return { near: 2, far: 45, wall: false, under }
  return { near, far, wall, under }
}

/** How many raindrops the scene draws round the camera this tick: the storm's, or the weather's showers. */
export const rainDrops = (s: DriveState): number => (configOf(s).world === 'highway' ? Math.round(240 * s.rain) : 0)

// ---------------------------------------------------------------------------------------------------------------
// How much of a thing shows

/** A picture at some size: its cameras and their matrices, its fog, and the mirror's place in it. */
export interface Picture {
  w: number
  h: number
  camera: Camera
  mirror: Camera | null
  fog: { near: number; far: number }
  main: Mat4
  /** The mirror's projection, and where it sits (x0, y0, x1, y1 in CSS pixels, y down). */
  back: Mat4 | null
  mirrorAt: Rect
  /** What lies over the picture besides the mirror (the facecam), x0, y0, x1, y1. */
  covers: Rect[]
}

/** A picture of a w x h window seen through these cameras and this fog, with `covers` (its pixels) over it. */
export function pictureOf(w: number, h: number, camera: Camera, mirror: Camera | null, fog: Picture['fog'], covers: readonly Cover[] = []): Picture {
  const r = mirrorRect(w, h)
  return {
    w,
    h,
    camera,
    mirror,
    fog,
    main: viewProj(camera, w / h),
    back: mirror ? viewProj(mirror, r.w / r.h) : null,
    mirrorAt: [r.x, r.y, r.x + r.w, r.y + r.h],
    covers: covers.map((c) => [c.x, c.y, c.x + c.w, c.y + c.h] as Rect),
  }
}

/** The picture this tick, in the window it is drawn in (DriveInput.screen). */
export function picture(s: DriveState): Picture {
  return pictureOf(s.screen.w, s.screen.h, pictureCamera(s), mirrorCamera(s), pictureFog(s), s.screen.covers)
}

type Rect = [number, number, number, number]

/** Boxes laid out flat, the scene's way: centre 3, half size 3, rotation 4 at the start of every `stride` numbers. */
export interface Boxes {
  a: ArrayLike<number>
  n: number
  stride: number
  /** Each box's outline and nearest depth in a view, worked out once per picture (shownPx). */
  outlines?: WeakMap<Mat4, Float64Array>
}

/** Boxes to look for, each in a slot: the slots are counted apart (the car's plain parts, and each bug's parts). */
export class BoxList implements Boxes {
  a = new Float64Array(10 * 64)
  n = 0
  readonly stride = 10
  slot: number[] = []
  add(c: Vec3, h: Vec3, q: Quat, slot: number): void {
    if ((this.n + 1) * 10 > this.a.length) {
      const b = new Float64Array(this.a.length * 2)
      b.set(this.a)
      this.a = b
    }
    this.a.set(c, this.n * 10)
    this.a.set(h, this.n * 10 + 3)
    this.a.set(q, this.n * 10 + 6)
    this.slot[this.n++] = slot
  }
  /** A way to draw shapes (shapes.ts) into this list, in `slot`. */
  of(slot: number): Emit {
    return (c, h, q) => this.add(c, h, q, slot)
  }
}

/**
 * What a picture draws that may hide a thing: boxes (render/scene.ts's, for the engine all but the ground's), and the
 * ground's blocks, which the engine walks along each line of sight instead of drawing thousands of them.
 */
export interface Blockers {
  boxes: Boxes
  ground?: GroundGrid
}

/** The projection's near plane, in metres: nearer than this nothing is drawn. */
const NEAR = 0.1
/** The dark bezel gl.ts draws round the mirror, in pixels. */
const BEZEL = 4
/** At most this many samples a view; past it the samples spread out, but never wider than 4 px apart. */
const SAMPLES = 1024
const WIDEST = 4
/**
 * A blocker hides a sample of a thing only when nearer by this share of its depth (as a GPU's polygon offset), so the
 * thing's own boxes, which the scene's list holds too, never hide it.
 */
const BIAS = 1e-4

/** A camera's view into part of the window (CSS pixels, y down), and what lies over it there. */
interface View {
  cam: Camera
  eye: Vec3
  m: Mat4
  vp: Rect
  covers: Rect[]
}

/** The views of a picture: the main one, with the mirror and its bezel over it, and the mirror's own. */
function viewsOf(p: Picture): View[] {
  const r = p.mirrorAt
  const main: View = { cam: p.camera, eye: p.camera.eye, m: p.main, vp: [0, 0, p.w, p.h], covers: p.covers }
  if (!p.mirror || !p.back) return [main]
  main.covers = [[r[0] - BEZEL, r[1] - BEZEL, r[2] + BEZEL, r[3] + BEZEL], ...p.covers]
  return [main, { cam: p.mirror, eye: p.mirror.eye, m: p.back, vp: r, covers: p.covers }]
}

/** The sample at (x, y) is drawn in the view: inside it, and under nothing that lies over it. */
function seen(v: View, x: number, y: number): boolean {
  if (x >= v.vp[2] || y >= v.vp[3]) return false
  for (const c of v.covers) if (x >= c[0] && x < c[2] && y >= c[1] && y < c[3]) return false
  return true
}

// One box at a time, in a view: its eight corners in clip space (x, y, and w, the depth along the view; corner k has
// +h on axis a when bit a of k is set), where the eye is in the box's own frame, and its half size.
const CX = new Float64Array(8)
const CY = new Float64Array(8)
const CW = new Float64Array(8)
const EYE = new Float64Array(3)
const HALF = new Float64Array(3)

function load(v: View, a: ArrayLike<number>, o: number): void {
  const m = v.m
  const cx = a[o]!
  const cy = a[o + 1]!
  const cz = a[o + 2]!
  const hx = (HALF[0] = a[o + 3]!)
  const hy = (HALF[1] = a[o + 4]!)
  const hz = (HALF[2] = a[o + 5]!)
  const qx = a[o + 6]!
  const qy = a[o + 7]!
  const qz = a[o + 8]!
  const qw = a[o + 9]!
  // The box's axes, scaled by its half size: its rotation's columns.
  const ux = (1 - 2 * (qy * qy + qz * qz)) * hx
  const uy = 2 * (qx * qy + qz * qw) * hx
  const uz = 2 * (qx * qz - qy * qw) * hx
  const vx = 2 * (qx * qy - qz * qw) * hy
  const vy = (1 - 2 * (qx * qx + qz * qz)) * hy
  const vz = 2 * (qy * qz + qx * qw) * hy
  const wx = 2 * (qx * qz + qy * qw) * hz
  const wy = 2 * (qy * qz - qx * qw) * hz
  const wz = (1 - 2 * (qx * qx + qy * qy)) * hz
  const dx = v.eye[0] - cx
  const dy = v.eye[1] - cy
  const dz = v.eye[2] - cz
  EYE[0] = hx > 0 ? (ux * dx + uy * dy + uz * dz) / hx : 0
  EYE[1] = hy > 0 ? (vx * dx + vy * dy + vz * dz) / hy : 0
  EYE[2] = hz > 0 ? (wx * dx + wy * dy + wz * dz) / hz : 0
  // Clip space is linear: the centre, plus or minus each axis.
  const px = m[0]! * cx + m[4]! * cy + m[8]! * cz + m[12]!
  const py = m[1]! * cx + m[5]! * cy + m[9]! * cz + m[13]!
  const pw = m[3]! * cx + m[7]! * cy + m[11]! * cz + m[15]!
  const ax = m[0]! * ux + m[4]! * uy + m[8]! * uz
  const ay = m[1]! * ux + m[5]! * uy + m[9]! * uz
  const aw = m[3]! * ux + m[7]! * uy + m[11]! * uz
  const bx = m[0]! * vx + m[4]! * vy + m[8]! * vz
  const by = m[1]! * vx + m[5]! * vy + m[9]! * vz
  const bw = m[3]! * vx + m[7]! * vy + m[11]! * vz
  const ex = m[0]! * wx + m[4]! * wy + m[8]! * wz
  const ey = m[1]! * wx + m[5]! * wy + m[9]! * wz
  const ew = m[3]! * wx + m[7]! * wy + m[11]! * wz
  for (let k = 0; k < 8; k++) {
    const sx = k & 1 ? 1 : -1
    const sy = k & 2 ? 1 : -1
    const sz = k & 4 ? 1 : -1
    CX[k] = px + sx * ax + sy * bx + sz * ex
    CY[k] = py + sx * ay + sy * by + sz * ey
    CW[k] = pw + sx * aw + sy * bw + sz * ew
  }
}

const toX = (v: View, x: number, w: number): number => v.vp[0] + ((x / w + 1) / 2) * (v.vp[2] - v.vp[0])
const toY = (v: View, y: number, w: number): number => v.vp[1] + ((1 - y / w) / 2) * (v.vp[3] - v.vp[1])

/** The loaded box's outline in the view: what of it is in front of the near plane, clipped to the view, or null. */
function outline(v: View): Rect | null {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (let k = 0; k < 8; k++) {
    for (let e = 0; e < 4; e++) {
      // The corner itself if it is in front, and where each of its edges crosses the near plane.
      let x: number
      let y: number
      let w: number
      if (e === 0) {
        if (CW[k]! <= NEAR) continue
        x = CX[k]!
        y = CY[k]!
        w = CW[k]!
      } else {
        const j = k ^ (1 << (e - 1))
        if (j < k || CW[k]! > NEAR === CW[j]! > NEAR) continue
        const t = (NEAR - CW[k]!) / (CW[j]! - CW[k]!)
        x = CX[k]! + t * (CX[j]! - CX[k]!)
        y = CY[k]! + t * (CY[j]! - CY[k]!)
        w = NEAR
      }
      const sx = toX(v, x, w)
      const sy = toY(v, y, w)
      if (sx < x0) x0 = sx
      if (sx > x1) x1 = sx
      if (sy < y0) y0 = sy
      if (sy > y1) y1 = sy
    }
  }
  const r: Rect = [Math.max(x0, v.vp[0]), Math.max(y0, v.vp[1]), Math.min(x1, v.vp[2]), Math.min(y1, v.vp[3])]
  return r[0] < r[2] && r[1] < r[3] ? r : null
}

/** How far into the fog the loaded box's nearest point is: 0 none, 1 all fog. */
function fogOf(fog: Picture['fog']): number {
  const ox = Math.max(0, Math.abs(EYE[0]!) - HALF[0]!)
  const oy = Math.max(0, Math.abs(EYE[1]!) - HALF[1]!)
  const oz = Math.max(0, Math.abs(EYE[2]!) - HALF[2]!)
  const k = Math.min(1, Math.max(0, (Math.sqrt(ox * ox + oy * oy + oz * oz) - fog.near) / (fog.far - fog.near)))
  return k * k * (3 - 2 * k)
}

/** A depth buffer over part of a view: samples `st` pixels apart from (x0, y0), nearest first by 1/w. */
interface Shot {
  x0: number
  y0: number
  cols: number
  rows: number
  st: number
}
let DEPTH = new Float64Array(SAMPLES)
let SLOT = new Int16Array(SAMPLES)

/** Each face of a box: its axis, which side, and its corners in order round it. */
const FACES: [number, number, number[]][] = [
  [0, 1, [1, 3, 7, 5]],
  [0, -1, [0, 4, 6, 2]],
  [1, 1, [2, 6, 7, 3]],
  [1, -1, [0, 1, 5, 4]],
  [2, 1, [4, 5, 7, 6]],
  [2, -1, [0, 2, 3, 1]],
]
const PX = new Float64Array(6)
const PY = new Float64Array(6)
const PZ = new Float64Array(6)

/**
 * Draw the loaded box's faces that face the eye (gl.ts culls the rest) into the shot, marking the samples it is
 * nearest at with `slot`. A face is cut at the near plane, and drawn the way the GPU does: a sample belongs to it when
 * its centre lies inside, and its depth is 1/w, which is flat across a face on screen.
 */
function rasterBox(v: View, sh: Shot, slot: number, bias = 1): void {
  for (const [axis, side, ks] of FACES) {
    if (side * EYE[axis]! <= HALF[axis]!) continue
    let n = 0
    for (let i = 0; i < 4; i++) {
      const a = ks[i]!
      const b = ks[(i + 1) & 3]!
      const inA = CW[a]! >= NEAR
      if (inA) {
        PX[n] = toX(v, CX[a]!, CW[a]!)
        PY[n] = toY(v, CY[a]!, CW[a]!)
        PZ[n++] = 1 / CW[a]!
      }
      if (inA !== CW[b]! >= NEAR) {
        const t = (NEAR - CW[a]!) / (CW[b]! - CW[a]!)
        PX[n] = toX(v, CX[a]! + t * (CX[b]! - CX[a]!), NEAR)
        PY[n] = toY(v, CY[a]! + t * (CY[b]! - CY[a]!), NEAR)
        PZ[n++] = 1 / NEAR
      }
    }
    if (n >= 3) fill(sh, n, slot, bias)
  }
}

function fill(sh: Shot, n: number, slot: number, bias: number): void {
  // The face's plane on screen, 1/w = A x + B y + C (Newell's normal); edge on, it covers nothing.
  let nx = 0
  let ny = 0
  let nz = 0
  let mx = 0
  let my = 0
  let mz = 0
  let ymin = Infinity
  let ymax = -Infinity
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    nx += (PY[i]! - PY[j]!) * (PZ[i]! + PZ[j]!)
    ny += (PZ[i]! - PZ[j]!) * (PX[i]! + PX[j]!)
    nz += (PX[i]! - PX[j]!) * (PY[i]! + PY[j]!)
    mx += PX[i]!
    my += PY[i]!
    mz += PZ[i]!
    ymin = Math.min(ymin, PY[i]!)
    ymax = Math.max(ymax, PY[i]!)
  }
  if (Math.abs(nz) < 1e-9) return
  const A = -nx / nz
  const B = -ny / nz
  const C = mz / n - (A * mx) / n - (B * my) / n
  const { x0, y0, cols, rows, st } = sh
  const j0 = Math.max(0, Math.ceil((ymin - y0) / st - 0.5))
  const j1 = Math.min(rows - 1, Math.ceil((ymax - y0) / st - 0.5) - 1)
  for (let j = j0; j <= j1; j++) {
    const Y = y0 + (j + 0.5) * st
    let xl = Infinity
    let xr = -Infinity
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      if (PY[i]! <= Y === PY[k]! <= Y) continue
      const x = PX[i]! + ((Y - PY[i]!) * (PX[k]! - PX[i]!)) / (PY[k]! - PY[i]!)
      xl = Math.min(xl, x)
      xr = Math.max(xr, x)
    }
    const i0 = Math.max(0, Math.ceil((xl - x0) / st - 0.5))
    const i1 = Math.min(cols - 1, Math.ceil((xr - x0) / st - 0.5) - 1)
    const row = j * cols
    for (let i = i0; i <= i1; i++) {
      const z = A * (x0 + (i + 0.5) * st) + B * Y + C
      if (z > DEPTH[row + i]! * bias) {
        DEPTH[row + i] = z
        SLOT[row + i] = slot
      }
    }
  }
}

/**
 * Square pixels of a picture that show each slot of `things` (BoxList slots, 0 up to `slots`), over everything in front
 * of them: their own boxes and the blockers. Boxes through `fogLimit` or more fog do not count, though they still hide
 * what is behind them. Each view is drawn over the outline of what is looked for only, at most 4 px a sample, so a
 * thing in front of nothing costs its own few boxes. With `need`, a slot shown that much is not looked at further:
 * its count is then at least `need`, not all of it. More `samples` look closer (Infinity: every pixel).
 */
export function shownPx(p: Picture, things: BoxList, slots: number, blockers: (() => Blockers) | null, fogLimit = FOG_LIMIT, need = Infinity, samples = SAMPLES): number[] {
  const px = new Array<number>(slots).fill(0)
  for (const v of viewsOf(p)) {
    let crop: Rect | null = null
    let far = -Infinity
    for (let i = 0; i < things.n; i++) {
      load(v, things.a, i * things.stride)
      const r = outline(v)
      if (!r || fogOf(p.fog) >= fogLimit) continue
      crop = crop ? [Math.min(crop[0], r[0]), Math.min(crop[1], r[1]), Math.max(crop[2], r[2]), Math.max(crop[3], r[3])] : r
      for (let k = 0; k < 8; k++) far = Math.max(far, CW[k]!)
    }
    if (!crop) continue
    const x0 = Math.floor(crop[0])
    const y0 = Math.floor(crop[1])
    const area = (Math.ceil(crop[2]) - x0) * (Math.ceil(crop[3]) - y0)
    const st = Math.min(WIDEST, Math.max(1, Math.ceil(Math.sqrt(area / samples))))
    const sh: Shot = { x0, y0, cols: Math.ceil((Math.ceil(crop[2]) - x0) / st), rows: Math.ceil((Math.ceil(crop[3]) - y0) / st), st }
    const size = sh.cols * sh.rows
    if (size > DEPTH.length) {
      DEPTH = new Float64Array(size)
      SLOT = new Int16Array(size)
    }
    DEPTH.fill(0, 0, size)
    SLOT.fill(-1, 0, size)
    for (let i = 0; i < things.n; i++) {
      load(v, things.a, i * things.stride)
      if (outline(v)) rasterBox(v, sh, fogOf(p.fog) < fogLimit ? things.slot[i]! : -1)
    }
    const b = blockers?.()
    if (b) {
      const box: Rect = [x0, y0, x0 + sh.cols * st, y0 + sh.rows * st]
      const list = b.boxes
      const at = outlinesOf(list, v)
      for (let i = 0; i < list.n; i++) {
        const o = i * 5
        // Out of the shot, or behind everything looked for: it hides none of it.
        if (!(at[o]! < box[2] && box[0] < at[o + 2]! && at[o + 1]! < box[3] && box[1] < at[o + 3]!) || at[o + 4]! > far) continue
        load(v, list.a, i * list.stride)
        rasterBox(v, sh, -1, 1 + BIAS)
      }
      if (b.ground) underGround(v, sh, b.ground, slots, need)
    }
    for (let j = 0; j < sh.rows; j++) {
      const Y = y0 + (j + 0.5) * st
      for (let i = 0; i < sh.cols; i++) {
        const slot = SLOT[j * sh.cols + i]!
        if (slot >= 0 && seen(v, x0 + (i + 0.5) * st, Y)) px[slot]! += st * st
      }
    }
  }
  return px
}

/**
 * Take off the samples of a thing that the ground hides: from the eye to the point of the thing a sample shows, the
 * line of sight passes through a block. Samples are looked at spread over the shot, and a slot shown `need` square
 * pixels is not looked at further.
 */
function underGround(v: View, sh: Shot, g: GroundGrid, slots: number, need: number): void {
  const { eye, target, fov } = v.cam
  const fwd = norm(sub(target, eye))
  const right = norm(cross(fwd, [0, 1, 0]))
  const up = cross(right, fwd)
  const tan = Math.tan((fov * Math.PI) / 360)
  const [vx0, vy0, vx1, vy1] = v.vp
  const aspect = (vx1 - vx0) / (vy1 - vy0)
  const shown = new Array<number>(slots).fill(0)
  const size = sh.cols * sh.rows
  const stride = size % 7919 === 0 ? 1 : 7919
  const at: Vec3 = [0, 0, 0]
  for (let n = 0, idx = 0; n < size; n++, idx = (idx + stride) % size) {
    const slot = SLOT[idx]!
    if (slot < 0 || shown[slot]! >= need) continue
    const X = sh.x0 + ((idx % sh.cols) + 0.5) * sh.st
    const Y = sh.y0 + (Math.floor(idx / sh.cols) + 0.5) * sh.st
    // What the view does not show (past its edge, under the mirror or the facecam) neither counts nor needs looking at.
    if (!seen(v, X, Y)) continue
    // The point drawn there: w along the view, and the ray through the sample.
    const w = 1 / DEPTH[idx]!
    const nx = ((X - vx0) / (vx1 - vx0)) * 2 - 1
    const ny = 1 - ((Y - vy0) / (vy1 - vy0)) * 2
    for (let k = 0; k < 3; k++) at[k] = eye[k]! + w * (fwd[k]! + nx * tan * aspect * right[k]! + ny * tan * up[k]!)
    if (groundHides(g, eye, at)) SLOT[idx] = -1
    else shown[slot]! += sh.st * sh.st
  }
}

/**
 * Where each box may fall in the view (x0, y0, x1, y1, from its bounding sphere: never less than it covers) and how
 * near it comes, once per list and view. A sphere is a few sums where the box's eight corners are many, and the scene
 * has thousands of boxes; only those it puts over the shot are drawn.
 */
function outlinesOf(list: Boxes, v: View): Float64Array {
  list.outlines ??= new WeakMap()
  let at = list.outlines.get(v.m)
  if (at && at.length >= list.n * 5) return at
  at = new Float64Array(list.n * 5)
  const m = v.m
  const kx = Math.hypot(m[0]!, m[4]!, m[8]!)
  const ky = Math.hypot(m[1]!, m[5]!, m[9]!)
  const kw = Math.hypot(m[3]!, m[7]!, m[11]!)
  const [vx0, vy0, vx1, vy1] = v.vp
  const a = list.a
  for (let i = 0; i < list.n; i++) {
    const o = i * list.stride
    const x = a[o]!
    const y = a[o + 1]!
    const z = a[o + 2]!
    const r = Math.hypot(a[o + 3]!, a[o + 4]!, a[o + 5]!)
    const px = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!
    const py = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!
    const pw = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!
    const w0 = pw - kw * r
    const w1 = pw + kw * r
    const e = i * 5
    at[e + 4] = w0
    if (w1 <= NEAR) {
      at.set([NaN, NaN, NaN, NaN], e)
      continue
    }
    if (w0 <= NEAR) {
      // It reaches the near plane: it may be anywhere.
      at.set([vx0, vy0, vx1, vy1], e)
      continue
    }
    // x / w over the sphere: the largest x over the smallest w when x is positive, and so on.
    const xHi = px + kx * r
    const xLo = px - kx * r
    const yHi = py + ky * r
    const yLo = py - ky * r
    const nx1 = xHi / (xHi > 0 ? w0 : w1)
    const nx0 = xLo / (xLo < 0 ? w0 : w1)
    const ny1 = yHi / (yHi > 0 ? w0 : w1)
    const ny0 = yLo / (yLo < 0 ? w0 : w1)
    at[e] = vx0 + ((nx0 + 1) / 2) * (vx1 - vx0)
    at[e + 2] = vx0 + ((nx1 + 1) / 2) * (vx1 - vx0)
    at[e + 1] = vy0 + ((1 - ny1) / 2) * (vy1 - vy0)
    at[e + 3] = vy0 + ((1 - ny0) / 2) * (vy1 - vy0)
  }
  list.outlines.set(v.m, at)
  return at
}

/** Past this much fog a thing is more fog than thing. */
const FOG_LIMIT = 0.9
/**
 * The engine counts a thing as on screen once 24 square pixels of it show (a 6x4 patch at 590x400) through less than
 * 90% fog, over whatever the picture draws in front of it. A player reports what they can make out; agree.ts holds
 * that every thing shown plainly counts, and none that does not show at all does.
 */
export const SHOWS_PX = 24

const THING = new BoxList()

/** What `draw` emits shows in this picture, over `blockers`. */
export function anyShows(p: Picture, draw: (emit: Emit) => void, blockers: (() => Blockers) | null): boolean {
  THING.n = 0
  draw(THING.of(0))
  return shownPx(p, THING, 1, blockers, FOG_LIMIT, SHOWS_PX)[0]! >= SHOWS_PX
}

/**
 * fallThrough's hole as the picture shows it: the void where each block the grid leaves out would have its top. A
 * player sees the hole wherever one of those shows.
 */
export function holeShapes(g: GroundGrid, emit: Emit): void {
  const h = g.hole
  if (!h) return
  const i0 = Math.max(0, Math.floor((h.x - h.r - g.x0) / g.t))
  const i1 = Math.min(g.nx - 1, Math.floor((h.x + h.r - g.x0) / g.t))
  const k0 = Math.max(0, Math.floor((h.z - h.r - g.z0) / g.t))
  const k1 = Math.min(g.nz - 1, Math.floor((h.z + h.r - g.z0) / g.t))
  for (let i = i0; i <= i1; i++) {
    for (let k = k0; k <= k1; k++) {
      const cx = g.x0 + (i + 0.5) * g.t
      const cz = g.z0 + (k + 0.5) * g.t
      if (!Number.isNaN(blockTop(g, i, k))) continue
      emit([cx, terrainTop(g, cx, cz), cz], [g.t / 2, 0.01, g.t / 2], [0, 0, 0, 1], [0, 0, 0], 0, false)
    }
  }
}

/**
 * What of the car the picture shows: whether any of it does, and the tags of the parts that do (familyCubes for the
 * cubes, tapeBall for the tape, ...). The same boxes the scene draws (shapes.ts carShapes), over what stands in front.
 */
export function carSight(s: DriveState, p: Picture, blockers: (() => Blockers) | null): { any: boolean; parts: Set<MarkTag> } {
  const parts = new Set<MarkTag>()
  if (!has(s, 'car')) return { any: false, parts }
  // Slot 0 is the car's plain parts; each tag gets its own.
  const tags: (MarkTag | null)[] = [null]
  THING.n = 0
  carShapes(s, configOf(s).look, s.t, (c, h, q, _col, _glow, _solid, tag) => {
    let k = tags.indexOf(tag ?? null)
    if (k < 0) k = tags.push(tag!) - 1
    THING.add(c, h, q, k)
  })
  const px = shownPx(p, THING, tags.length, blockers, FOG_LIMIT, SHOWS_PX)
  tags.forEach((tag, k) => {
    if (tag && px[k]! >= SHOWS_PX) parts.add(tag)
  })
  return { any: px.reduce((a, b) => a + b, 0) >= SHOWS_PX, parts }
}
