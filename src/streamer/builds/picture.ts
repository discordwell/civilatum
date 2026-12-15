import { chaseAim, hasRearCam, underWater, type Camera } from './camera'
import { configOf, floorGone, has, on } from './core'
import { add, len, lerp, lerp3, rotate, scale, sub, type Quat, type Vec3 } from './math'
import { carShapes, cloudShapes, propShapes, rampShapes, type Emit, type MarkTag } from './shapes'
import type { DriveState } from './types'
import { WATER_Y, riverDepth, terrainHeight } from './world'

// The picture, as the engine owns it: where the camera is, how far the fog lets you see, where the rear-view mirror
// covers the frame, and how much of a box shows. The scene draws exactly this camera and this fog, and the engine
// counts a bug on screen by the same sums, so the two cannot disagree about what is in view. They used to work it out
// apart: the scene eased its camera by wall time while the engine modelled the easing, and five defects in three
// verification rounds were the two drifting apart (agree.ts checks they no longer do).

/**
 * The Roblox window the engine reckons in, in CSS pixels: the 590x400 the verifiers play at, between the 464x304 early
 * pane and the 840x535 late one. The picture's width only widens or narrows its sides.
 */
export const PICTURE = { w: 590, h: 400 }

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
  if (!has(s, 'car') || on(s, 'cameraStuck') || s.view.reach >= 1) return cam
  const focus = add(s.car.pos, [0, 0.5, 0])
  const arm = sub(cam.eye, focus)
  return len(arm) < CLOSEST ? cam : { ...cam, eye: add(focus, scale(arm, s.view.reach)) }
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

/** The solid boxes within `r` metres of `p`: ramps, trees, rocks, wrecks, the bus, clouds that came down. */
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
// How much of a box shows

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
}

/** A picture of a w x h window seen through these cameras and this fog. */
export function pictureOf(w: number, h: number, camera: Camera, mirror: Camera | null, fog: Picture['fog']): Picture {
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
  }
}

/** The picture this tick, at the size the engine reckons in. */
export function picture(s: DriveState): Picture {
  return pictureOf(PICTURE.w, PICTURE.h, pictureCamera(s), mirrorCamera(s), pictureFog(s))
}

/**
 * How much of a box a picture shows: `px` square pixels of its outline clear of the mirror (in the main view or in the
 * mirror's own view, whichever shows more), the smaller side of its outline, how far into the fog its nearest point
 * is (0 none, 1 all fog), and how many of its pixels the mirror covers. The outline is the box's bounding rectangle on
 * screen; what stands in front of it is not taken off.
 */
export interface Footprint {
  px: number
  side: number
  fog: number
  covered: number
}

type Rect = [number, number, number, number]
const area = (r: Rect): number => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1])
const clip = (r: Rect, b: Rect): Rect => [Math.max(r[0], b[0]), Math.max(r[1], b[1]), Math.min(r[2], b[2]), Math.min(r[3], b[3])]
const smooth = (a: number, b: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
const NOTHING: Footprint = { px: 0, side: 0, fog: 1, covered: 0 }
/** The projection's near plane, in metres: nearer than this nothing is drawn. */
const NEAR = 0.1

/** One box through one camera into one viewport (CSS pixels, y down), with an opaque rectangle over part of it. */
function through(cam: Camera, m: Mat4, vp: Rect, fog: Picture['fog'], cover: Rect | null, c: Vec3, h: Vec3, q: Quat): Footprint {
  // From inside a box the eye sees only its back faces, which the renderer culls.
  const e = rotate([-q[0], -q[1], -q[2], q[3]], sub(cam.eye, c))
  if (Math.abs(e[0]) < h[0] && Math.abs(e[1]) < h[1] && Math.abs(e[2]) < h[2]) return NOTHING
  // The fog thickens with the distance to the box's nearest point.
  const near = Math.hypot(Math.max(0, Math.abs(e[0]) - h[0]), Math.max(0, Math.abs(e[1]) - h[1]), Math.max(0, Math.abs(e[2]) - h[2]))
  const fogged = smooth(fog.near, fog.far, near)
  const cx: number[] = []
  const cy: number[] = []
  const cw: number[] = []
  for (let k = 0; k < 8; k++) {
    const l = rotate(q, [k & 1 ? h[0] : -h[0], k & 2 ? h[1] : -h[1], k & 4 ? h[2] : -h[2]])
    const p: Vec3 = [c[0] + l[0], c[1] + l[1], c[2] + l[2]]
    cx.push(m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!)
    cy.push(m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!)
    cw.push(m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!)
  }
  // The outline of what is in front of the near plane: the corners there, and where the edges cross it.
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const extend = (x: number, y: number, w: number) => {
    const sx = vp[0] + ((x / w + 1) / 2) * (vp[2] - vp[0])
    const sy = vp[1] + ((1 - y / w) / 2) * (vp[3] - vp[1])
    x0 = Math.min(x0, sx)
    x1 = Math.max(x1, sx)
    y0 = Math.min(y0, sy)
    y1 = Math.max(y1, sy)
  }
  for (let k = 0; k < 8; k++) {
    if (cw[k]! > NEAR) extend(cx[k]!, cy[k]!, cw[k]!)
    for (const bit of [1, 2, 4]) {
      const j = k ^ bit
      if (j < k || cw[k]! > NEAR === cw[j]! > NEAR) continue
      const t = (NEAR - cw[k]!) / (cw[j]! - cw[k]!)
      extend(cx[k]! + t * (cx[j]! - cx[k]!), cy[k]! + t * (cy[j]! - cy[k]!), NEAR)
    }
  }
  if (x0 > x1) return NOTHING
  const r = clip([x0, y0, x1, y1], vp)
  const covered = cover ? area(clip(r, cover)) : 0
  return { px: area(r) - covered, side: Math.max(0, Math.min(r[2] - r[0], r[3] - r[1])), fog: fogged, covered }
}

export function footprint(p: Picture, c: Vec3, h: Vec3, q: Quat): Footprint {
  const main = through(p.camera, p.main, [0, 0, p.w, p.h], p.fog, p.mirror ? p.mirrorAt : null, c, h, q)
  if (!p.mirror || !p.back) return main
  const back = through(p.mirror, p.back, p.mirrorAt, p.fog, null, c, h, q)
  return back.px > main.px ? back : main
}

/**
 * The engine counts a box as on screen once 24 square pixels of it show (a 6x4 patch at 590x400) through less than 90%
 * fog. A player reports what they can make out; agree.ts holds that every box shown plainly counts, and none that is
 * not drawn at all does.
 */
export const counts = (f: Footprint): boolean => f.px >= 24 && f.fog < 0.9

/** Some box that `draw` emits counts as on screen in this picture. */
export function anyShows(p: Picture, draw: (emit: Emit) => void): boolean {
  let seen = false
  draw((c, h, q) => {
    if (!seen && counts(footprint(p, c, h, q))) seen = true
  })
  return seen
}

/** fallThrough's hole as a box: the void where the floor should be, for the picture to show. */
export function holeShapes(hole: Hole, emit: Emit): void {
  const k = hole.r * 0.7
  emit([hole.x, hole.floor, hole.z], [k, 0.01, k], [0, 0, 0, 1], [0, 0, 0], 0, false)
}

/**
 * What of the car the picture shows: whether any of it does, and the tags of the parts that do (familyCubes for the
 * cubes, tapeBall for the tape, ...). The same boxes the scene draws (shapes.ts carShapes).
 */
export function carSight(s: DriveState, p: Picture): { any: boolean; parts: Set<MarkTag> } {
  const parts = new Set<MarkTag>()
  let any = false
  if (!has(s, 'car')) return { any, parts }
  carShapes(s, configOf(s).look, s.t, (c, h, q, _col, _glow, _solid, tag) => {
    // Once some of the car shows, only the parts that give a bug away are left to look at.
    if ((any && !tag) || (tag && parts.has(tag)) || !counts(footprint(p, c, h, q))) return
    any = true
    if (tag) parts.add(tag)
  })
  return { any, parts }
}
