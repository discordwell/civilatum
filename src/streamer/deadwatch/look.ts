// The one interface between a match and its picture. The view steps the engine, works out where the eye is and what the
// HUD says (hud.ts), and hands a look the whole of it once a frame; a look only draws. Two are made from one art brief
// (looks/), chosen by ?look= on any page of the game.
import type { DeadwatchEvent, DeadwatchState } from './engine'
import type { Hud } from './hud'
import type { GroundId } from './map'

export interface Eye {
  x: number
  y: number
  z: number
  /** Radians, as Player.yaw and Player.pitch: exactly where a shot now would go, the middle of the picture. */
  yaw: number
  pitch: number
  /** Roll never moves the middle of the picture, so a look may show a knock with it. */
  roll: number
  /** Radians from the bottom of the picture to its top. */
  fovY: number
}

export interface Waits {
  u: number
  sec: number
}

export interface Frame {
  s: DeadwatchState
  /** What happened in the steps since the last frame drawn, oldest first. */
  events: readonly DeadwatchEvent[]
  /** 0 to 1: how far the clock is from the last step to the next. A ghoul is drawn at poseOf(g, now, alpha). */
  alpha: number
  /** Engine seconds at this picture. */
  now: number
  /** Seconds of the match since the last frame drawn: 0 while it is paused. */
  dt: number
  eye: Eye
  /** He types over his face and the match waits: the dead stand and listen, `u` of the way there, for `sec` on the page's clock. */
  waits: Waits | null
  /** The picture's size in CSS pixels, and device pixels to one of them on the HUD's canvas. */
  w: number
  h: number
  dpr: number
  hud: Hud
}

export interface Look {
  draw(f: Frame): void
  dispose(): void
}

/**
 * Two canvases, one on the other, sized by the view before each frame: `scene` for the place, the dead and the gun,
 * `hud` (transparent) for the crosshair and every word. A look takes whichever contexts it needs. Null when this
 * browser cannot draw it.
 */
export type MakeLook = (canvas: { scene: HTMLCanvasElement; hud: HTMLCanvasElement }) => Look | null

/**
 * The picture's angles for its shape: 58 degrees up and down where that shows 76 across, and as much more as shows 76
 * in a window taller than it is wide, so a narrow window sees as much of the hall as a wide one. In the office everybody
 * worth looking at is in front, and a narrow window comes nearer to them: down to 60 across in a third of the stream.
 */
export function fovFor(w: number, h: number, ground: GroundId = 'depot'): number {
  const least = ground === 'baths' ? 66 : 60
  const wide = ground === 'depot' ? 76 : least + (76 - least) * Math.max(0, Math.min(1, (w / h - 0.6) / 0.4))
  const across = 2 * Math.atan((Math.tan((wide * Math.PI) / 360) * h) / w)
  return Math.max((58 * Math.PI) / 180, across)
}
