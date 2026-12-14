// What the cartoon face takes: a mood and a pose, both optional. The pose's shape follows the face spike's
// `AvatarPose` (.drafts/streamer/spikes/face/src/api.ts) field for field, so the camera reader's pose can be passed
// straight in. Every value is a plain number in the range written beside it; values outside are clamped.

/** The four moods the camera's classifier or the keys report. A face out of view is `present: false`, not a mood. */
export type FaceMood = 'happy' | 'frustrated' | 'bored' | 'neutral'
export const FACE_MOODS: readonly FaceMood[] = ['happy', 'frustrated', 'bored', 'neutral']

/**
 * One reading of the player's face, already mirrored like a selfie view: what the player does with their left side
 * shows on the screen's left.
 */
export type FacePose = {
  /** A face is in view. False draws the empty gaming chair. */
  present: boolean
  /**
   * Degrees. yaw -45..45 turns the face toward the screen's right when positive; pitch -30..30 nods down when
   * positive; roll -35..35 tilts clockwise on screen when positive.
   */
  head: { yaw: number; pitch: number; roll: number }
  /** openScreenLeft/Right 0..1: 0 shut, 1 open. lookX, lookY -1..1: right and up on screen. */
  eyes: { openScreenLeft: number; openScreenRight: number; lookX: number; lookY: number }
  /** raiseScreenLeft/Right 0..1: 1 is a brow raised as far as a real one goes. furrow 0..1: both brows pulled down and in. */
  brows: { raiseScreenLeft: number; raiseScreenRight: number; furrow: number }
  /** open, smile, frown, pucker 0..1. shiftX -1..1: the mouth pulled toward the screen's left (-) or right (+). */
  mouth: { open: number; smile: number; frown: number; pucker: number; shiftX: number }
}

/**
 * A pose with any field left out. A field that is missing is animated by the mood's idle, so a microphone-only
 * player can pass `{ mouth: { open } }` and a keyboard player can pass nothing at all.
 */
export type PoseInput = {
  present?: boolean
  head?: Partial<FacePose['head']>
  eyes?: Partial<FacePose['eyes']>
  brows?: Partial<FacePose['brows']>
  mouth?: Partial<FacePose['mouth']>
}

/** Where a pose comes from: a value, or a reader the face calls once per drawn frame (a camera at 30 readings/s). */
export type PoseFeed = PoseInput | (() => PoseInput | null | undefined)

type Group = 'head' | 'eyes' | 'brows' | 'mouth'
/** Every numeric pose field as a path, for sliders, URL parameters and clamping. */
export type PoseField = { [G in Group]: `${G}.${keyof FacePose[G] & string}` }[Group]

/** The documented range and resting value of every numeric pose field. */
export const POSE_RANGES: Record<PoseField, { min: number; max: number; rest: number }> = {
  'head.yaw': { min: -45, max: 45, rest: 0 },
  'head.pitch': { min: -30, max: 30, rest: 0 },
  'head.roll': { min: -35, max: 35, rest: 0 },
  'eyes.openScreenLeft': { min: 0, max: 1, rest: 1 },
  'eyes.openScreenRight': { min: 0, max: 1, rest: 1 },
  'eyes.lookX': { min: -1, max: 1, rest: 0 },
  'eyes.lookY': { min: -1, max: 1, rest: 0 },
  'brows.raiseScreenLeft': { min: 0, max: 1, rest: 0 },
  'brows.raiseScreenRight': { min: 0, max: 1, rest: 0 },
  'brows.furrow': { min: 0, max: 1, rest: 0 },
  'mouth.open': { min: 0, max: 1, rest: 0 },
  'mouth.smile': { min: 0, max: 1, rest: 0 },
  'mouth.frown': { min: 0, max: 1, rest: 0 },
  'mouth.pucker': { min: 0, max: 1, rest: 0 },
  'mouth.shiftX': { min: -1, max: 1, rest: 0 },
}
export const POSE_FIELDS = Object.keys(POSE_RANGES) as PoseField[]

/** The pose with nothing moving: eyes open, mouth closed, head straight, in view. */
export const RESTING_POSE: FacePose = {
  present: true,
  head: { yaw: 0, pitch: 0, roll: 0 },
  eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: 0, lookY: 0 },
  brows: { raiseScreenLeft: 0, raiseScreenRight: 0, furrow: 0 },
  mouth: { open: 0, smile: 0, frown: 0, pucker: 0, shiftX: 0 },
}

/** What the voice sense adds, drawn in the UI only (stream.md 9): how loud the player is talking, and a yell. */
export type FaceVoice = {
  /** 0..1 loudness while talking; 0 is silent. Flaps the mouth when the pose does not set `mouth.open`. */
  talk?: number
  /** A yell: the mouth goes wide and the face shakes. */
  yell?: boolean
}
