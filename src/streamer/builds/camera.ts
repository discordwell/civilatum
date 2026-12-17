import { configOf, has, on } from './core'
import { add, cross, dot, len, norm, scale, sub, type Vec3 } from './math'
import type { DriveState } from './types'
import { VOID, WATER_Y, groundHeight, riverDepth } from './world'

// The chase camera's aim: where it settles behind the car. The camera the picture draws eases toward it once a tick
// (picture.ts). frameAt and inPicture place a point in a camera's frame, for choices such as where a cloud drops.

export interface Camera {
  eye: Vec3
  target: Vec3
  /** Vertical field of view, in degrees. */
  fov: number
}

/** The narrowest Roblox window, a 480x320 pane: a point in this picture is in every window's picture. */
const NARROWEST_ASPECT = 1.5
/** How far out from the centre, as a share of the half frame, a point is well inside the picture. */
export const INSET = 0.75

/** The rear camera's mirror is drawn along the top of the picture: the builds with the storm, while driving. */
export const hasRearCam = (s: DriveState): boolean => has(s, 'storm') && s.phase === 'drive'

/** The car is under the river's surface (riverFloor). */
export const underWater = (s: DriveState): boolean => s.car.pos[1] < WATER_Y - 0.6 && riverDepth(s.car.pos[2]) > 0

/** Metres above the ground the camera starts to look down at the car, and how many more until it looks down all the way. */
const HIGH_FROM = 7
const HIGH_SPAN = 30

/** Where the chase camera settles while driving. With cameraStuck it never left the spawn. */
export function chaseAim(s: DriveState): Camera {
  const car = s.car
  const cfg = configOf(s)
  if (on(s, 'cameraStuck')) {
    const sp = s.spawn
    const f: Vec3 = [Math.sin(sp.yaw), 0, Math.cos(sp.yaw)]
    return { eye: add(sp.pos, add(scale(f, -10), [0, 3.2, 0])), target: add(sp.pos, add(scale(f, 24), [0, 0.2, 0])), fov: 60 }
  }
  const huge = on(s, 'hugeCar') ? 3.2 : 1
  // Follow the heading on the ground and the direction of travel in the air, so flips do not swing the camera.
  let dir: Vec3 = [Math.sin(car.yaw), 0, Math.cos(car.yaw)]
  const hv = Math.hypot(car.vel[0], car.vel[2])
  if (!car.grounded && hv > 3) dir = [car.vel[0] / hv, 0, car.vel[2] / hv]
  // Under the river (riverFloor) the camera swings to the car's side, down between the water and the bed, where the
  // channel is as deep as under the car: you see the family through the windows, under water.
  const under = underWater(s)
  const side: Vec3 = [Math.cos(car.yaw), 0, -Math.sin(car.yaw)]
  // A car gravity let go of (gravityQuits) floats up and up: the camera rises and looks down past it at the ground, so
  // the height reads. Followed level, it read as "an almost empty orange screen with a small car" (play-w3d). Only
  // then: a car that falls fast (a doubled bounce) would leave a camera that eases down after it behind.
  const g = groundHeight(cfg.world, s.ramps, car.pos[0], car.pos[2])
  const floating = s.glitch.noGravity && !under && g !== VOID
  const high = floating ? Math.min(1, Math.max(0, (car.pos[1] - g - HIGH_FROM) / HIGH_SPAN)) : 0
  const eye = under
    ? add(car.pos, add(add(scale(side, 4.6), scale(dir, -1.5)), [0, 0.9, 0]))
    : add(car.pos, add(scale(dir, -8.5 * huge), [0, 3.4 * huge + 10 * high, 0]))
  const target = under ? add(car.pos, [0, 0.5, 0]) : add(car.pos, add(scale(dir, 3 * huge), [0, 0.9 * huge - 20 * high, 0]))
  const speed = len(car.vel)
  const fov = cfg.look.detail >= 1 ? 58 + Math.min(14, speed * 0.4) : 60
  return { eye, target, fov }
}

/**
 * Where a point falls in the narrowest window's frame: x from -1 at the left edge to 1 at the right, y from -1 at the
 * bottom to 1 at the top. Null when it is behind the camera, or too far into the fog to show; a small thing reads only
 * from nearer, `within` metres at most.
 */
export function frameAt(s: DriveState, cam: Camera, p: Vec3, within = Infinity): [number, number] | null {
  const look = configOf(s).look
  const d = sub(p, cam.eye)
  // Past halfway through the fog a thing is more fog than thing.
  if (len(d) > Math.min(within, (look.fogNear + look.fogFar) / 2)) return null
  const fwd = norm(sub(cam.target, cam.eye))
  const depth = dot(d, fwd)
  if (depth <= 0.1) return null
  const right = norm(cross(fwd, [0, 1, 0]))
  const up = cross(right, fwd)
  const tan = Math.tan((cam.fov * Math.PI) / 360)
  return [dot(d, right) / (depth * tan * NARROWEST_ASPECT), dot(d, up) / (depth * tan)]
}

/** A point is in the picture: well inside the narrowest window's frame, and near enough to show through the fog. */
export function inPicture(s: DriveState, cam: Camera, p: Vec3, within = Infinity): boolean {
  const f = frameAt(s, cam, p, within)
  return f !== null && Math.abs(f[0]) <= INSET && Math.abs(f[1]) <= INSET
}
