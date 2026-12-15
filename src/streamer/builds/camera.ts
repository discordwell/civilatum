import { DT, configOf, has, on } from './core'
import { add, cross, dot, len, norm, scale, sub, type Vec3 } from './math'
import type { DriveState } from './types'
import { WATER_Y, riverDepth } from './world'

// The chase camera's aim, as the engine can know it with no screen: where it settles behind the car, and what is in
// its picture. The renderer eases its camera toward this aim each frame; a bug that has to be seen to count asks here.

export interface Camera {
  eye: Vec3
  target: Vec3
  /** Vertical field of view, in degrees. */
  fov: number
}

/** The narrowest Roblox window, a 480x320 pane: a point in this picture is in every window's picture. */
const NARROWEST_ASPECT = 1.5
/**
 * How far out from the centre, as a share of the half frame, a point still counts. The drawn camera eases toward the
 * aim, so in a hard turn it lags by up to a quarter of the frame; a point near the edge of the aim's frame may be just
 * outside the drawn one.
 */
export const INSET = 0.75

/** The rear camera's mirror is drawn along the top of the picture: the builds with the storm, while driving. */
export const hasRearCam = (s: DriveState): boolean => has(s, 'storm') && s.phase === 'drive'

/** The car is under the river's surface (riverFloor). */
export const underWater = (s: DriveState): boolean => s.car.pos[1] < WATER_Y - 0.6 && riverDepth(s.car.pos[2]) > 0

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
  const eye = under ? add(car.pos, add(add(scale(side, 4.6), scale(dir, -1.5)), [0, 0.9, 0])) : add(car.pos, add(scale(dir, -8.5 * huge), [0, 3.4 * huge, 0]))
  const target = under ? add(car.pos, [0, 0.5, 0]) : add(car.pos, add(scale(dir, 3 * huge), [0, 0.9 * huge, 0]))
  const speed = len(car.vel)
  const fov = cfg.look.detail >= 1 ? 58 + Math.min(14, speed * 0.4) : 60
  return { eye, target, fov }
}

/**
 * How far the drawn camera closes on the aim in each 1/60 s: the eye slowly, the point it looks at faster. At a steady
 * speed it never arrives, and trails the aim by (1 - k) / k ticks of travel.
 */
export const EASE = { eye: 0.12, target: 0.3 }

/**
 * Where the drawn camera is while the car moves, as the engine can know it: the aim, trailed by the distance the
 * easing leaves at the speed the aim moves, the car's own and its swing round the car in a turn. At speed the eye hangs
 * back and looks flatter, so the picture reaches up to a tenth of the frame higher than the aim's, where a falling
 * cloud comes in. With cameraStuck nothing eases.
 */
export function drawnAim(s: DriveState): Camera {
  const aim = chaseAim(s)
  if (on(s, 'cameraStuck')) return aim
  const car = s.car
  const trail = (p: Vec3, k: number): Vec3 => {
    const swing: Vec3 = [(p[2] - car.pos[2]) * car.yawRate, 0, -(p[0] - car.pos[0]) * car.yawRate]
    return sub(p, scale(add(car.vel, swing), ((1 - k) / k) * DT))
  }
  return { eye: trail(aim.eye, EASE.eye), target: trail(aim.target, EASE.target), fov: aim.fov }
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
