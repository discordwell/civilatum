// The face with no camera: each mood's own idle, a pure function of time so a screenshot at t is always the same.
// Keyboard players see this (brief: "Are you bored? Are you happy? Are you frustrated?"), and it fills any pose field
// a camera or microphone leaves out. The big reactions are scripted here as poses (a laugh is a wide open smile with
// shut eyes); rig.ts turns poses past a real face's range into the cartoon's exaggerations.
import type { FaceMood, FacePose } from './types'

/** A mood's idle at one moment: the pose, and how the body sits (both 0..1: leaning into the camera, sunk in the chair). */
export type IdleFrame = { pose: FacePose; lean: number; slump: number }

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x)
const smooth = (x: number) => x * x * (3 - 2 * x)
const mix = (a: number, b: number, u: number) => a + (b - a) * u

/** 0..1, the same for the same n. */
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** Smooth value noise in -1..1, one new value per unit of t. */
export function noise(t: number, seed: number): number {
  const i = Math.floor(t)
  const u = smooth(t - i)
  return mix(hash(i + seed * 1013), hash(i + 1 + seed * 1013), u) * 2 - 1
}

/**
 * Episodes that come about once per `period` seconds at a jittered moment, each `len` seconds long: 0 outside one,
 * rising to 1 over `attack` seconds and falling over `release`. Blinks, laughs, outbursts and yawns are episodes.
 */
export function episode(t: number, period: number, len: number, seed: number, attack: number, release: number): number {
  const k = Math.floor(t / period)
  let best = 0
  for (const j of [k - 1, k]) {
    if (j < 0) continue
    const start = j * period + period * (0.15 + 0.5 * hash(j * 7.13 + seed))
    const u = t - start
    if (u < 0 || u > len) continue
    best = Math.max(best, smooth(clamp(Math.min(u / attack, (len - u) / release), 0, 1)))
  }
  return best
}

/** 0..1 how shut the eyes are for a blink; now and then a second blink follows the first. */
function blink(t: number, seed: number, period: number, len = 0.17): number {
  const one = episode(t, period, len, seed, len * 0.4, len * 0.6)
  const two = hash(Math.floor((t - 0.26) / period) * 3.1 + seed) > 0.7 ? episode(t - 0.26, period, len, seed, len * 0.4, len * 0.6) : 0
  return Math.max(one, two)
}

/** The mouth of someone talking to chat: open and shut at about the rate of syllables. */
export function chatter(t: number, seed: number): number {
  return Math.max(0, noise(t * 7, seed)) * (0.6 + 0.4 * Math.max(0, noise(t * 0.8, seed + 1)))
}

function pose(p: {
  yaw: number
  pitch: number
  roll: number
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
  pucker?: number
  shiftX?: number
}): FacePose {
  return {
    present: true,
    head: { yaw: p.yaw, pitch: p.pitch, roll: p.roll },
    eyes: { openScreenLeft: clamp(p.eyeL, 0, 1), openScreenRight: clamp(p.eyeR, 0, 1), lookX: clamp(p.lookX, -1, 1), lookY: clamp(p.lookY, -1, 1) },
    brows: { raiseScreenLeft: clamp(p.browL, 0, 1), raiseScreenRight: clamp(p.browR, 0, 1), furrow: clamp(p.furrow, 0, 1) },
    mouth: {
      open: clamp(p.open, 0, 1),
      smile: clamp(p.smile, 0, 1),
      frown: clamp(p.frown, 0, 1),
      pucker: clamp(p.pucker ?? 0, 0, 1),
      shiftX: clamp(p.shiftX ?? 0, -1, 1),
    },
  }
}

/** Having fun with chat: chatting, looking over at chat, and a big laugh every seven seconds or so. */
function happy(t: number): IdleFrame {
  const laugh = episode(t, 7.5, 2.4, 11, 0.22, 0.55)
  const shut = blink(t, 2, 3.6)
  const eye = mix(0.7 - shut * 0.7, 0, laugh)
  return {
    pose: pose({
      yaw: 9 * noise(t * 0.4, 1) + 6,
      pitch: 3 * noise(t * 0.5, 2) - laugh * 13,
      roll: 5 * noise(t * 0.3, 4) + laugh * 7 * Math.sin(t * 5.5),
      eyeL: eye,
      eyeR: eye,
      lookX: clamp(noise(t * 0.35, 3) * 1.3 + 0.3, -1, 1),
      lookY: 0.15 * noise(t * 0.6, 5),
      browL: 0.25 + 0.25 * Math.max(0, noise(t * 0.8, 6)) + laugh * 0.4,
      browR: 0.25 + 0.25 * Math.max(0, noise(t * 0.8, 6)) + laugh * 0.4,
      furrow: 0,
      open: mix(0.2 + 0.3 * chatter(t, 7), 1, laugh),
      smile: 0.86 + 0.08 * noise(t * 0.5, 8) + laugh * 0.2,
      frown: 0,
    }),
    lean: 0.1 + laugh * 0.1,
    slump: 0,
  }
}

/** Leaning into the camera with a glare, muttering, a "no no no" head shake, and a full rage every six seconds. */
function frustrated(t: number): IdleFrame {
  const rage = episode(t, 6.5, 2, 21, 0.14, 0.55)
  const no = episode(t, 11, 1.1, 23, 0.12, 0.25) * (1 - rage)
  const shut = blink(t, 22, 4.2)
  const eye = clamp(0.62 - shut * 0.62 + rage * 0.4, 0, 1)
  return {
    pose: pose({
      yaw: 4 * noise(t * 0.5, 24) + no * 16 * Math.sin(t * Math.PI * 2 * 3.2),
      pitch: 8 - rage * 6 + 2 * noise(t * 0.7, 25),
      roll: 3 * noise(t * 0.4, 26),
      eyeL: eye,
      eyeR: eye,
      lookX: 0.12 * noise(t * 0.9, 27),
      lookY: 0.25,
      browL: rage * 0.15,
      browR: rage * 0.15,
      furrow: 0.72 + 0.28 * rage,
      open: mix(0.04 + 0.22 * chatter(t, 29), 0.95, rage),
      smile: 0,
      frown: 0.6 * (1 - rage),
      shiftX: 0.25 * noise(t * 0.3, 28) * (1 - rage),
    }),
    lean: 0.85,
    slump: 0,
  }
}

/** Sunk in the chair, lids heavy, eyes drifting off screen, nodding off and jerking awake, and a jaw-cracking yawn. */
function bored(t: number): IdleFrame {
  const yawn = episode(t, 9.5, 2.9, 31, 0.7, 0.9)
  // Nodding off: the head sinks slowly, then snaps back up.
  const nod = episode(t, 7, 1.5, 37, 1.3, 0.15) * (1 - yawn)
  const shut = blink(t, 32, 5, 0.42)
  const eye = clamp(0.4 + 0.05 * noise(t * 0.4, 33) - shut * 0.4 - nod * 0.4, 0, 1) * (1 - yawn)
  return {
    pose: pose({
      yaw: -10 + 6 * noise(t * 0.15, 34) + 4 * noise(t * 0.45, 38),
      pitch: 9 - yawn * 22 + nod * 12 + 2 * noise(t * 0.6, 39),
      roll: 12 + 3 * noise(t * 0.2, 35) + 3 * noise(t * 0.5, 40) - yawn * 10,
      eyeL: eye,
      eyeR: eye,
      lookX: -0.4 + 0.35 * noise(t * 0.2, 36),
      lookY: -0.35,
      browL: 0.05 + yawn * 0.45,
      browR: 0.05 + yawn * 0.45,
      furrow: 0,
      open: 0.05 + yawn + nod * 0.12,
      smile: 0,
      frown: 0.3 * (1 - yawn),
      pucker: yawn * 0.6,
      shiftX: 0.35 * (1 - yawn),
    }),
    lean: 0,
    slump: 1 - yawn * 0.2,
  }
}

/** Watching the screen and reading chat: glances, a word now and then, and one raised brow ("huh?"). */
function neutral(t: number): IdleFrame {
  const huh = episode(t, 8.5, 1.5, 41, 0.15, 0.35)
  const shut = blink(t, 42, 3.4)
  const eye = 0.92 - shut * 0.92
  return {
    pose: pose({
      yaw: 7 * noise(t * 0.35, 43),
      pitch: 2 * noise(t * 0.5, 44),
      roll: 3 * noise(t * 0.3, 45) + huh * 7,
      eyeL: eye,
      eyeR: eye - huh * 0.25,
      lookX: clamp(noise(t * 0.5, 46) * 1.4, -1, 1),
      lookY: 0.1 * noise(t * 0.7, 47),
      browL: 0.08 + huh * 0.9,
      browR: 0.08,
      furrow: huh * 0.2,
      open: 0.03 + 0.14 * chatter(t, 48) * (1 - huh),
      smile: 0.16 + huh * 0.15,
      frown: 0,
      shiftX: huh * 0.6,
    }),
    lean: 0.05,
    slump: 0,
  }
}

const IDLES: Record<FaceMood, (t: number) => IdleFrame> = { happy, frustrated, bored, neutral }

/** The mood's idle at `t` seconds. */
export function idleFrame(mood: FaceMood, t: number): IdleFrame {
  return IDLES[mood](t)
}
