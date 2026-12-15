// What the camera sense reports. Types only, so the simulation and the cartoon face can import them without pulling in
// the tracker. The simulation never touches the camera: the game turns these events into its own actions.

/** The four moods the game scores (stream.md section 4). */
export type Mood = 'neutral' | 'happy' | 'frustrated' | 'bored'

/**
 * What the camera reads: a mood, or 'away' once no face has been in view for 0.6 s. Named as the face's `expr` is in
 * stream.md section 18, so the game passes it on as it is.
 */
export type FaceMood = Mood | 'away'

/**
 * The player's face for the cartoon, already mirrored like a selfie view: what the player does with their left side
 * shows on the screen's left. Every number is plain and clamped to its range. Everything is measured from the player's
 * own resting face, so a camera mounted high or to one side still draws a straight cartoon at rest, and brows that rest
 * low do not draw a scowl. While that face is being read ('calibrating'), it is measured from the frames read so far.
 */
export type FacePose = {
  /** A face is in view. While it is false the other fields hold a resting pose. */
  present: boolean
  /** Head turn, -1..1: + turns toward the screen's right. 1 is 40 degrees. */
  turn: number
  /** Head tilt, -1..1: + leans clockwise on screen (the top of the head toward the screen's right). 1 is 30 degrees. */
  tilt: number
  /** Head nod, -1..1: + tips the chin down. 1 is 25 degrees. */
  nod: number
  /** 0 closed .. 1 wide open. */
  mouthOpen: number
  /** 0 none .. 1 a full grin. */
  smile: number
  /** The brow on the screen's left, -1..1: -1 pulled down hard (a scowl), 0 at rest, 1 raised high. */
  browLeft: number
  /** The brow on the screen's right, -1..1, as browLeft. */
  browRight: number
  /** The eye on the screen's left, 0 closed .. 1 open as at rest. */
  eyeLeft: number
  /** The eye on the screen's right, 0 closed .. 1 open as at rest. */
  eyeRight: number
}

/**
 * Where the camera sense is:
 * - off: never started, or stopped.
 * - asking: waiting for the browser's permission prompt. It can stay here for ever if the player ignores the prompt.
 * - loading: the camera is open and the face tracker is downloading or starting.
 * - calibrating: reading the player's resting face (2.5 s of face in view). The mood is neutral meanwhile (away
 *   when no face is in view), since no expression can be measured before the face it is measured from.
 * - tracking: reading moods and poses.
 * - refused: the player or the browser said no, there is no camera, or another app holds it.
 * - unsupported: this browser or page cannot do it at all.
 * - failed: the tracker could not start, or the camera stopped.
 */
export type CameraStatus =
  | 'off' | 'asking' | 'loading' | 'calibrating' | 'tracking' | 'refused' | 'unsupported' | 'failed'

/** Why the camera is refused, unsupported or failed. */
export type CameraProblem =
  | 'denied' // the player or the browser refused permission
  | 'no-camera' // no camera device
  | 'busy' // another app holds the camera
  | 'insecure' // the page is not https, and browsers give cameras to secure pages only
  | 'no-support' // no camera API, workers or offscreen canvas in this browser
  | 'tracker' // the tracker failed to download or start
  | 'ended' // the camera stopped while in use (unplugged, or taken by the system)

export type CameraEvent =
  /** The status changed. `message` is one plain sentence for the player. */
  | { type: 'status'; status: CameraStatus; problem: CameraProblem | null; message: string; at: number }
  /**
   * The settled mood changed, or its strength moved by a tenth (then at most four times a second, and `previous`
   * equals `mood`). `confidence` is the evidence for the mood, 0..1 (1 for 'away'). `strength` is how big the
   * expression is, 0..1: the grin, the scowl, or how bored; 0 for neutral and away. With the camera on only a big
   * expression reads as happy or frustrated at all (SPEC section 6), so happy and frustrated start at 0.5.
   */
  | { type: 'mood'; mood: FaceMood; previous: FaceMood | null; confidence: number; strength: number; at: number }
  /** A new pose, with every reading: about 30 a second, 15 when the machine runs late. */
  | { type: 'pose'; pose: FacePose; at: number }

/** How the player's resting face was found. */
export type Calibration =
  | 'none' // not started yet
  | 'measuring' // reading it now
  | 'measured' // read in this session
  | 'stored' // read in an earlier session and kept as numbers in this browser
  | 'population' // the player never held still and facing the camera: a typical resting face stands in

/** Everything at once, for a view that redraws every frame. */
export type CameraSnapshot = {
  status: CameraStatus
  problem: CameraProblem | null
  message: string
  /** The settled mood, or null before the first reading. */
  mood: FaceMood | null
  confidence: number
  /** How big the mood's expression is, 0..1, as in the mood event. */
  strength: number
  pose: FacePose
  /** The smoothed evidence for each mood, 0..1. */
  scores: Record<Mood, number>
  /** The smoothed size of the two expressions that must be mugged, 0..1; each must reach 0.5 to count. */
  strengths: { happy: number; frustrated: number }
  /** 0..1, how much the face has moved over the last few seconds. A still face is the main sign of boredom. */
  energy: number
  calibration: Calibration
  /** 0..1 of the resting-face reading done, while calibration is 'measuring'. */
  calibrationProgress: number
  /** Readings in the last second. */
  readingsPerSecond: number
  /** The cap on readings a second: 30, or 15 while frames run late. */
  cap: 30 | 15
  /** The open camera, for a local preview. It never leaves the page. */
  preview: MediaStream | null
  /** Requests off our own site that the tracker tried and was refused (MediaPipe's usage metrics; see offline.ts). */
  refusedRequests: number
  /** Where the tracker runs once loaded: the GPU through WebGL, or the CPU where a worker has no WebGL. */
  delegate: 'GPU' | 'CPU' | null
}

export interface CameraSense {
  /**
   * Turns the camera on. Fire-and-forget: it returns at once, never throws, and reports progress as status events.
   * Call it from a click, since some browsers open a camera only for one. A prompt the player ignores leaves the
   * status at 'asking' and everything else working. Calling it while the camera is on does nothing.
   */
  start(): void
  /** Turns the camera off and stops the tracker. Safe at any time, also while the permission prompt is open. */
  stop(): void
  /** Reads the resting face again, over the next 2.5 s of face in view. */
  recalibrate(): void
  /** Listens for events until the returned function is called. */
  subscribe(listener: (e: CameraEvent) => void): () => void
  snapshot(): CameraSnapshot
}
