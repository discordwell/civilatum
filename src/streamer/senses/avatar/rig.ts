// From what the face is given (a pose, a mood, the voice) to the rig: one flat set of numbers that the drawing reads.
// The rig adds the cartoon's exaggerations, which no camera reports: a pose past a real face's range sets them off
// (a mouth opened all the way drops the jaw further than a jaw goes; both brows raised all the way send them off the
// head; a scowl with the mouth open is a full-face rage). Each channel then moves on its own spring, so 30 readings a
// second draw smoothly at 60 frames and the flying brows bounce. Pure: no DOM, no clock.
import { chatter, idleFrame } from './idle'
import { FACE_MOODS, POSE_RANGES, type FaceMood, type FacePose, type FaceVoice, type PoseField, type PoseInput } from './types'

export type Rig = {
  /** 1 sitting in the chair, 0 gone. */
  present: number
  /** Degrees, as FacePose.head. */
  yaw: number
  pitch: number
  roll: number
  /** 0..1 leaning into the camera, 0..1 sunk in the chair. */
  lean: number
  slump: number
  eyeL: number
  eyeR: number
  lookX: number
  lookY: number
  browL: number
  browR: number
  furrow: number
  open: number
  smile: number
  frown: number
  pucker: number
  shiftX: number
  /** The exaggerations, each 0..1: the jaw past a real one, brows off the head, the red face, the big laugh. */
  drop: number
  fly: number
  rage: number
  laugh: number
  /** 0..1: the face rattles (rage, yelling), it shouts, it blushes, it has bags under its eyes. */
  shake: number
  loud: number
  blush: number
  gloom: number
}
export type Channel = keyof Rig

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x)
const step = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

/** A pose field from the input, clamped to its documented range, or the idle's when the input leaves it out. */
function field(v: number | undefined, f: PoseField, idle: number): number {
  if (v === undefined || !Number.isFinite(v)) return idle
  const r = POSE_RANGES[f]
  return clamp(v, r.min, r.max)
}

/** What he does by himself, the other way round: with the stream on his other side a bored head hangs off it all the same. */
const mirrored = ({ head, eyes, brows, mouth, ...p }: FacePose, slump: number): FacePose => ({
  ...p,
  // Sunk in the chair he is drawn leaning four degrees to the right.
  head: { ...head, yaw: -head.yaw, roll: -head.roll - 8 * slump },
  eyes: { ...eyes, openScreenLeft: eyes.openScreenRight, openScreenRight: eyes.openScreenLeft, lookX: -eyes.lookX },
  brows: { ...brows, raiseScreenLeft: brows.raiseScreenRight, raiseScreenRight: brows.raiseScreenLeft },
  mouth: { ...mouth, shiftX: -mouth.shiftX },
})

/**
 * What the face should show at `t` seconds: the input where it says something, the mood's idle elsewhere, `left` as he stands in
 * the stream's left corner.
 */
export function rigTarget(input: PoseInput | null | undefined, asked: FaceMood, voice: FaceVoice, time: number, left = false): Rig {
  // The props are the boundary: a caller in plain JS can pass anything, and the facecam must still draw a face.
  const mood = FACE_MOODS.includes(asked) ? asked : 'neutral'
  const t = Number.isFinite(time) ? time : 0
  const idle = idleFrame(mood, t)
  const p = left ? mirrored(idle.pose, idle.slump) : idle.pose
  const i = input ?? {}
  let open = field(i.mouth?.open, 'mouth.open', p.mouth.open)
  let browL = field(i.brows?.raiseScreenLeft, 'brows.raiseScreenLeft', p.brows.raiseScreenLeft)
  let browR = field(i.brows?.raiseScreenRight, 'brows.raiseScreenRight', p.brows.raiseScreenRight)
  const talk = Number.isFinite(voice.talk) ? clamp(voice.talk ?? 0, 0, 1) : 0
  // The voice moves the mouth only when nothing better (a camera reading the jaw) does.
  if (i.mouth?.open === undefined && talk > 0) open = Math.max(open, talk * (0.2 + 0.65 * chatter(t, 91)))
  const loud = voice.yell ? 1 : 0
  if (loud) {
    open = Math.max(open, 0.88)
    browL = Math.max(browL, 0.45)
    browR = Math.max(browR, 0.45)
  }
  const smile = field(i.mouth?.smile, 'mouth.smile', p.mouth.smile)
  const furrow = field(i.brows?.furrow, 'brows.furrow', p.brows.furrow)
  // A scowl with the mouth open is a rage; frustration alone warms the face a little.
  const rage = Math.max(mood === 'frustrated' ? 0.28 : 0, step(0.5, 0.9, furrow) * step(0.3, 0.75, open))
  const laugh = step(0.45, 0.85, smile) * step(0.4, 0.8, open)
  return {
    present: (i.present ?? true) ? 1 : 0,
    yaw: field(i.head?.yaw, 'head.yaw', p.head.yaw),
    pitch: field(i.head?.pitch, 'head.pitch', p.head.pitch),
    roll: field(i.head?.roll, 'head.roll', p.head.roll),
    lean: Math.max(idle.lean, rage * 0.7),
    slump: idle.slump,
    eyeL: field(i.eyes?.openScreenLeft, 'eyes.openScreenLeft', p.eyes.openScreenLeft),
    eyeR: field(i.eyes?.openScreenRight, 'eyes.openScreenRight', p.eyes.openScreenRight),
    lookX: field(i.eyes?.lookX, 'eyes.lookX', p.eyes.lookX),
    lookY: field(i.eyes?.lookY, 'eyes.lookY', p.eyes.lookY),
    browL,
    browR,
    furrow,
    open,
    smile,
    frown: field(i.mouth?.frown, 'mouth.frown', p.mouth.frown),
    pucker: field(i.mouth?.pucker, 'mouth.pucker', p.mouth.pucker),
    shiftX: field(i.mouth?.shiftX, 'mouth.shiftX', p.mouth.shiftX),
    drop: step(0.62, 1, open),
    fly: step(0.86, 0.97, Math.min(browL, browR)) * (1 - furrow),
    rage,
    laugh,
    shake: Math.max(step(0.6, 1, rage), loud * 0.8),
    loud,
    blush: (mood === 'happy' ? 0.55 : 0) + laugh * 0.45,
    gloom: mood === 'bored' ? 1 : 0,
  }
}

/** Where he is drawn: in a corner of the stream, cut out, or in a room of his own; and whether he wears anything. */
export interface Stand {
  cut: boolean
  left: boolean
  laden: boolean
}

/**
 * How far a body slides against a tilt of `degrees`, so that a head `tall` over its pivot stays inside the cut-out, or a room as
 * narrow as half the stream: a bored one leaned an ear out of the stream's edge. What stands on him slides along and what stands
 * before him does not, and neither may be cut: so with anything on he slides no further than a bird has air. In a corner that
 * is as far as he slides toward the stream in any case, off what stands beside him there.
 */
export function slide(degrees: number, tall: number, { cut, left, laden }: Stand): number {
  const x = -0.6 * tall * Math.sin((degrees * Math.PI) / 180)
  const air = 0.05 * tall
  const [toLeft, toRight] = [laden || (cut && !left) ? air : Infinity, laden || (cut && left) ? air : Infinity]
  return clamp(x, -toLeft, toRight)
}

/** How far out of his place he is: with nobody in the chair `wide` units off, over the edge of the stream that he stands at. */
export const goneAside = (r: Rig, wide: number, left = false): number => (left ? -wide : wide) * (1 - Math.min(1.2, Math.max(-0.2, r.present)))

/** How each channel moves: its spring's frequency (Hz) and damping ratio (1 settles without overshoot). */
const SPRINGS: Record<Channel, { hz: number; damp: number }> = {
  present: { hz: 1.4, damp: 0.75 },
  yaw: { hz: 4, damp: 0.8 },
  pitch: { hz: 4, damp: 0.8 },
  roll: { hz: 4, damp: 0.8 },
  lean: { hz: 1.6, damp: 0.85 },
  slump: { hz: 1.2, damp: 0.9 },
  // Fast enough that a 150 ms blink still shuts the eye.
  eyeL: { hz: 10, damp: 1 },
  eyeR: { hz: 10, damp: 1 },
  lookX: { hz: 6, damp: 1 },
  lookY: { hz: 6, damp: 1 },
  browL: { hz: 6, damp: 0.9 },
  browR: { hz: 6, damp: 0.9 },
  furrow: { hz: 5, damp: 1 },
  open: { hz: 8, damp: 0.85 },
  smile: { hz: 5, damp: 1 },
  frown: { hz: 5, damp: 1 },
  pucker: { hz: 5, damp: 1 },
  shiftX: { hz: 5, damp: 1 },
  // The exaggerations overshoot on purpose: the jaw wobbles when it lands and the brows bounce off the head.
  drop: { hz: 4, damp: 0.4 },
  fly: { hz: 2.6, damp: 0.32 },
  rage: { hz: 2, damp: 1 },
  laugh: { hz: 3, damp: 1 },
  shake: { hz: 4, damp: 1 },
  loud: { hz: 5, damp: 1 },
  blush: { hz: 1, damp: 1 },
  gloom: { hz: 0.8, damp: 1 },
}
const CHANNELS = Object.keys(SPRINGS) as Channel[]

/** The drawn rig and how fast each channel is moving. */
export type RigMotion = { at: Rig; vel: Rig }

export function restingMotion(target: Rig): RigMotion {
  const vel = { ...target }
  for (const c of CHANNELS) vel[c] = 0
  return { at: { ...target }, vel }
}

/** Moves the drawn rig `dt` seconds toward the target, in place. A long frame (a hidden tab) jumps there. */
export function stepRig(m: RigMotion, target: Rig, dt: number): RigMotion {
  if (!(dt > 0)) return m
  if (dt > 0.25) {
    for (const c of CHANNELS) {
      m.at[c] = target[c]
      m.vel[c] = 0
    }
    return m
  }
  // Semi-implicit Euler in steps of at most 1/240 s stays stable for the stiffest spring here.
  const n = Math.ceil(dt * 240)
  const h = dt / n
  for (const c of CHANNELS) {
    const w = 2 * Math.PI * SPRINGS[c].hz
    const k = w * w
    const d = 2 * SPRINGS[c].damp * w
    let x = m.at[c]
    let v = m.vel[c]
    for (let s = 0; s < n; s++) {
      v += (k * (target[c] - x) - d * v) * h
      x += v * h
    }
    m.at[c] = x
    m.vel[c] = v
  }
  return m
}
