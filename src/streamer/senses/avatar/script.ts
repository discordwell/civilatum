// The face's fake: scripted sequences of what the face would be given (a mood, a pose, the voice), for tests, the
// part page and a headless browser. A camera reader and this script feed the face the same way: the face asks for the
// pose once per frame.
import type { FaceMood, FaceVoice, PoseInput } from './types'

/** From `at` seconds into the script until the next cue, the face is given this. */
export type FaceCue = { at: number; mood: FaceMood; pose?: PoseInput; voice?: FaceVoice; note: string }
/** Cues in order of `at`, the first at 0, and the length after which the script starts over. */
export type FaceScript = { cues: readonly [FaceCue, ...FaceCue[]]; length: number }

/** The cue in force `t` seconds after the script started. */
export function cueAt(script: FaceScript, t: number): FaceCue {
  const u = ((t % script.length) + script.length) % script.length
  let cue = script.cues[0]
  for (const c of script.cues) if (c.at <= u) cue = c
  return cue
}

// (user, 2026-12-14) "the most entertaining is if you cycle between happy and frustrated a lot"
/** A keyboard player swinging between happy and frustrated: moods only, the idles do the rest. */
export const MOOD_SWINGS: FaceScript = {
  cues: [
    { at: 0, mood: 'happy', note: 'happy' },
    { at: 6, mood: 'frustrated', note: 'frustrated' },
    { at: 12, mood: 'happy', note: 'happy again' },
  ],
  length: 18,
}

const face = (p: PoseInput): PoseInput => ({ present: true, ...p })

/**
 * The big reactions as partial poses. A key press can pass one for the few seconds an emote lasts, so a keyboard
 * player gets the faces a camera gives; the fields left out keep the mood's idle moving.
 */
export const REACTIONS = {
  laugh: {
    head: { pitch: -14 },
    eyes: { openScreenLeft: 0, openScreenRight: 0 },
    brows: { raiseScreenLeft: 0.5, raiseScreenRight: 0.5 },
    mouth: { smile: 1, open: 1 },
  },
  rage: { brows: { furrow: 1 }, mouth: { open: 0.9, smile: 0 } },
  shock: {
    eyes: { openScreenLeft: 1, openScreenRight: 1 },
    brows: { raiseScreenLeft: 1, raiseScreenRight: 1 },
    mouth: { open: 0.7, pucker: 0.75, smile: 0 },
  },
  jawDrop: { brows: { raiseScreenLeft: 0.85, raiseScreenRight: 0.85 }, mouth: { open: 1, smile: 0 } },
} satisfies Record<string, PoseInput>

/** What a camera might report over half a minute: every reaction, the player leaving the chair and coming back. */
export const CAMERA_REEL: FaceScript = {
  cues: [
    { at: 0, mood: 'neutral', note: 'watching', pose: face({ eyes: { lookX: 0.6 }, mouth: { smile: 0.15 } }) },
    {
      at: 2.5,
      mood: 'happy',
      note: 'grin',
      pose: face({ head: { roll: -6 }, mouth: { smile: 0.85, open: 0.2 }, brows: { raiseScreenLeft: 0.3, raiseScreenRight: 0.3 } }),
    },
    {
      at: 5,
      mood: 'happy',
      note: 'big laugh',
      pose: face({ ...REACTIONS.laugh, head: { pitch: -14, roll: 6 } }),
    },
    {
      at: 8,
      mood: 'neutral',
      note: 'surprise: the brows leave the head',
      pose: face(REACTIONS.shock),
    },
    {
      at: 11,
      mood: 'neutral',
      note: 'jaw drop',
      pose: face({ ...REACTIONS.jawDrop, head: { pitch: 4 } }),
    },
    {
      at: 14,
      mood: 'frustrated',
      note: 'scowl',
      pose: face({ head: { pitch: 8 }, eyes: { openScreenLeft: 0.6, openScreenRight: 0.6 }, brows: { furrow: 0.8 }, mouth: { frown: 0.7 } }),
    },
    {
      at: 16.5,
      mood: 'frustrated',
      note: 'full rage',
      pose: face({ ...REACTIONS.rage, head: { pitch: 2 } }),
      voice: { talk: 1, yell: true },
    },
    { at: 19.5, mood: 'bored', note: 'bored', pose: face({ head: { roll: 14, pitch: 10, yaw: -14 }, eyes: { openScreenLeft: 0.4, openScreenRight: 0.4, lookX: -0.5 } }) },
    { at: 23, mood: 'neutral', note: 'left the chair', pose: { present: false } },
    { at: 27, mood: 'happy', note: 'back', pose: face({ mouth: { smile: 0.7 } }) },
  ],
  length: 30,
}
