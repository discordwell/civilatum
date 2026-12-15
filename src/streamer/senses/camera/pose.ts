// Head angles from the tracker's output, and the cartoon's pose from one frame. Pure.
import { B, type Baseline, type Blendshape, type Head } from './expression'
import type { FacePose } from './types'

const DEG = 180 / Math.PI

/**
 * Yaw and pitch from MediaPipe's facial transformation matrix (4x4, column-major), roll from the line through the
 * outer eye corners (landmarks 33 and 263), in degrees in the unmirrored camera image. Roll is positive when the head
 * leans clockwise as the camera sees it, pitch when the head tips down, yaw when the face turns toward the image's
 * right. The spike checked the signs on its test reel: yaw against the nose tip's offset from the cheeks (correlation
 * 0.95), pitch against stills of bowed heads, roll against a clip rotated by 20 and 35 degrees (read 20.1 and 35.3).
 */
export function headOf(m: ArrayLike<number>, eyeRight: { x: number; y: number }, eyeLeft: { x: number; y: number },
  aspect: number): Head {
  // Rows of the rotation part: r[row][col] = m[col * 4 + row].
  const r02 = m[8], r12 = m[9], r22 = m[10]
  const yaw = Math.atan2(r02, r22) * DEG
  const pitch = -Math.asin(Math.max(-1, Math.min(1, r12))) * DEG
  const roll = Math.atan2(eyeLeft.y - eyeRight.y, (eyeLeft.x - eyeRight.x) * aspect) * DEG
  return { yaw, pitch, roll }
}

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x)
const clamp01 = (x: number) => clamp(x, 0, 1)
const unit = (x: number) => clamp(x, -1, 1)

/** The pose while no face is in view: head straight, eyes open, mouth closed. */
export const RESTING_POSE: FacePose = {
  present: false, turn: 0, tilt: 0, nod: 0, mouthOpen: 0, smile: 0, browLeft: 0, browRight: 0, eyeLeft: 1, eyeRight: 1,
}

/**
 * The cartoon's pose from one frame, mirrored the way a selfie view is, measured from the player's resting face.
 * MediaPipe's Left blendshapes are the player's left side, which a mirror shows on the screen's left.
 */
export function poseOf(b: ArrayLike<number>, head: Head, rest: Baseline): FacePose {
  const v = (n: Blendshape) => b[B[n]]
  // A blink closes the eye; a squint narrows it a little. Measured from the resting lids, so squinty eyes at rest
  // still draw open. MediaPipe reads a shut eye at about 0.7 to 0.75, so that draws closed.
  const over = (n: Blendshape, from: number) => Math.max(0, v(n) - from)
  const eye = (side: 'Left' | 'Right') =>
    clamp01(1 - 1.5 * over(`eyeBlink${side}`, rest.blink) - 0.3 * over(`eyeSquint${side}`, rest.squint))
  const brow = (side: 'Left' | 'Right') =>
    unit((v(`browOuterUp${side}`) - rest.browOuterUp) / 2 + (v('browInnerUp') - rest.browInnerUp) / 2 -
      1.2 * (v(`browDown${side}`) - rest.browDown))
  return {
    present: true,
    turn: unit(-(head.yaw - rest.yaw) / 40),
    tilt: unit(-(head.roll - rest.roll) / 30),
    nod: unit((head.pitch - rest.pitch) / 25),
    mouthOpen: clamp01((v('jawOpen') - rest.jawOpen) * 1.4),
    smile: clamp01(((v('mouthSmileLeft') + v('mouthSmileRight')) / 2 - rest.smile) * 1.3),
    browLeft: brow('Left'),
    browRight: brow('Right'),
    eyeLeft: eye('Left'),
    eyeRight: eye('Right'),
  }
}
