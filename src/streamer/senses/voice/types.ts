// What the voice meter tells the game: the microphone as a meter, with no speech model (SPEC section 6, sense 2).
// The simulation never touches a device. A builder outside this folder turns these events into the sim's
// `stream/voice` action; this folder exports only what it hears.

/** One report of the voice, about 20 times a second. Times are milliseconds of audio heard since the meter started. */
export interface VoiceReading {
  readonly atMs: number
  /** A voice: over the room by 9 dB, voiced, and moving in pitch the way speech does. Keys, clicks and music are not. */
  readonly talking: boolean
  /** Loudness against this player's own normal voice: 0 silent or 12 dB under it, 0.5 normal, 1 a yell (12 dB over). */
  readonly level: number
  /** dB over the player's normal voice; negative when quieter. */
  readonly overNormalDb: number
  /** Talking, and louder than the normal voice by the yell margin (13 dB) for at least 80 ms, whatever the pitch. The
   *  margin counts from the loudest of the normal voice now, the player's talk of the last few seconds, and a floor: the
   *  calibrated normal voice, or before calibration -34 dBFS. So talk that was quiet for a while and turns normal again
   *  is not a yell, and neither are the stressed words of a player who has been talking louder for a while. */
  readonly yelling: boolean
  /** Milliseconds since talk last ended (since start before any talk); 0 while talking. */
  readonly silentMs: number
  /** Milliseconds the current talk spurt has run; 0 while silent. */
  readonly talkMs: number
  /** 0 flat .. 1 animated: pitch movement, loudness movement and syllable pace over the last 6 s of talk. */
  readonly liveliness: number
  /** The voice's pitch over the last 150 ms, in Hz; null when no voice was heard in that time. */
  readonly pitchHz: number | null
  /** The current level, the room's noise floor and the normal voice, in dB below full scale, for meters and tuning.
   *  `db` is smoothed over about a syllable, so it takes a second to fall after a line ends; `peakDb` is the loudest
   *  10 ms since the last reading, so it says whether anything is sounding now. */
  readonly db: number
  readonly peakDb: number
  readonly floorDb: number
  readonly normalDb: number
  /** Whether `normalDb` came from a "say hi to chat" calibration, or is the default the meter learns as you talk. */
  readonly calibrated: boolean
}

/** The "say hi to chat" calibration: a few seconds of the player's normal voice set what normal and yelling mean. */
export type Calibration =
  | { readonly phase: 'default' } //    none yet: a default normal voice, nudged by what the meter hears
  | { readonly phase: 'listening'; readonly heardMs: number; readonly needMs: number; readonly leftMs: number }
  | { readonly phase: 'done'; readonly normalDb: number; readonly pitchHz: number | null }
  | { readonly phase: 'failed'; readonly heardMs: number; readonly needMs: number } // heard too little; nothing changed

/** The browser's own processing of the microphone, as asked for and as the track reports it applied. */
export interface Processing {
  readonly echoCancellation: boolean
  readonly noiseSuppression: boolean
  readonly autoGainControl: boolean
}

/** Why there is no voice. Each carries a sentence the page can show as it is. */
export type UnavailableReason =
  | 'unsupported' // no microphone API, no audio worklet, or not a secure page
  | 'denied' //      the player or the browser refused the microphone
  | 'no-device' //   no microphone, or the stream handed in has no audio track
  | 'busy' //        another app holds the microphone, or it would not start
  | 'ended' //       the microphone went away while listening (unplugged, permission revoked)
  | 'failed' //      anything else, our own bugs included

export type VoiceStatus =
  | { readonly kind: 'off' } //    not started, or stopped
  | { readonly kind: 'asking' } // waiting on the browser's microphone prompt
  | { readonly kind: 'running'; readonly source: VoiceSource; readonly processing: Processing | null }
  | { readonly kind: 'unavailable'; readonly reason: UnavailableReason; readonly message: string }

/** Where the audio comes from: a microphone this sense opened, one someone else opened, or a scripted fake. */
export type VoiceSource = 'microphone' | 'shared' | 'fake'

export type VoiceEvent =
  | { readonly type: 'reading'; readonly reading: VoiceReading }
  /** Talk began. `atMs` is when the meter decided; `fromMs` is where the voice it heard began. */
  | { readonly type: 'talk-start'; readonly atMs: number; readonly fromMs: number }
  | { readonly type: 'talk-end'; readonly atMs: number; readonly talkMs: number; readonly yelled: boolean }
  /** A yell began: at most one a second. `overNormalDb` is the margin it was judged by (see `yelling`). */
  | { readonly type: 'yell'; readonly atMs: number; readonly overNormalDb: number }
  | { readonly type: 'calibration'; readonly calibration: Calibration }
  | { readonly type: 'status'; readonly status: VoiceStatus }

export type VoiceListener = (event: VoiceEvent) => void

export interface StartOptions {
  /** A microphone stream someone else opened (speech recognition, say). The meter listens to a clone of its audio
   *  track and stops only the clone, so the owner's stream keeps running after `stop()`. */
  readonly stream?: MediaStream
  /** The browser's processing to ask for. Defaults: DEFAULT_PROCESSING in mic.ts (all off). A stream handed in keeps
   *  whatever processing its owner asked for. */
  readonly processing?: Partial<Processing>
}

/**
 * One sense, shaped like the others: it opens the device only when asked, emits typed events through `subscribe`,
 * stops and starts again, and never throws into the game (a failure is a status).
 */
export interface VoiceSense {
  /** Call from a click: browsers start audio only after one. Resolves to the status it reached; never rejects. */
  start(options?: StartOptions): Promise<VoiceStatus>
  /** Closes the microphone it opened (or its clone of one handed in). Safe to call at any time, and again. */
  stop(): void
  /** Every event from now on, oldest first; returns the unsubscribe. A listener that throws is logged and skipped. */
  subscribe(listener: VoiceListener): () => void
  status(): VoiceStatus
  /** The latest reading; null before the first. */
  reading(): VoiceReading | null
  /** Starts the "say hi to chat" window: the next few seconds of talk set this player's normal voice. */
  calibrate(): void
  calibration(): Calibration
  /** For speech recognition: a new stream on clones of the microphone's audio track, which the caller owns and must
   *  stop. Null unless running on a real microphone. */
  shareStream(): MediaStream | null
}
