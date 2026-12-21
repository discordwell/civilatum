// What the speech sense reports. The simulation imports these types and maps the events to its own actions
// (stream.md section 18: `stream/heard`, shout-outs, topic); this folder never touches the simulation.
//
// Recognition is the browser's own, on the device only (SPEC section 6): audio and transcripts never leave the page.

/** A viewer the player can shout out: the name on screen and how a person reads it aloud. */
export interface SpokenName {
  /** The game's id for this viewer. Shout-out events carry it back. */
  readonly id: string
  /** The name as chat shows it: 'Gl1tchW1zard', 'xX_Shadow_Xx'. */
  readonly display: string
  /** How the name is read aloud, as plain words: 'glitch wizard', 'zix quinn'. Every made-up name has one. */
  readonly say: string
  /** Other ways a recognizer may hear the name: 'bartholomew' for 'Brrrtholomew'. */
  readonly aliases?: readonly string[]
  /**
   * The name is an everyday word ('Shadow'). It is matched but not passed to the recognizer as a phrase: boosting an
   * everyday word makes the recognizer hear it in ordinary talk ("shout out to" became "shadow to" in the spike).
   */
  readonly ordinaryWord?: boolean
  /**
   * A rainbow name, matched generously: no cue word is needed, either word of its spoken form alone will do, and so
   * will a near miss. A wrong shout-out costs the player nothing, so a false hit is better than a miss (SPEC 6).
   */
  readonly rainbow?: boolean
}

/** Words that point at one topic. A strong word names the topic alone; weak words need company. */
export interface TopicEntry {
  readonly strong: readonly string[]
  readonly weak: readonly string[]
}

/** The topic vocabulary, keyed by the game's topic id (a source on stream: 'gacha', 'deadwatch', ...). */
export type TopicWords = Readonly<Record<string, TopicEntry>>

/** Why the browser cannot listen on the device. */
export type Unsupported =
  /** No speech recognition at all. */
  | 'no-api'
  /** Recognition exists but cannot keep English on this device (Safari, Chrome on Android). */
  | 'no-on-device'

/** What this browser can do for on-device speech recognition. Checking it opens no device. */
export type SpeechSupport =
  | { readonly kind: 'checking' }
  | { readonly kind: 'ready' }
  /**
   * This site has not been given the model yet: Chrome keeps on-device availability per site. install(), from a click,
   * asks for it; the browser downloads up to `bytes` once, or nothing if it has the model already (16 ms, measured).
   * `failed` says why the last try did not work.
   */
  | { readonly kind: 'downloadable'; readonly bytes: number; readonly failed?: 'refused' | 'failed' }
  /** The browser is downloading the model. It reports no progress, only that it is still at it. */
  | { readonly kind: 'downloading'; readonly bytes: number; readonly since: number }
  | { readonly kind: 'unsupported'; readonly why: Unsupported }

/** Why listening stopped or never began. */
export type ListenStop =
  /** The game or the player stopped it. */
  | 'stopped'
  /** The microphone, or speech recognition, was refused. */
  | 'not-allowed'
  /** No microphone, or the microphone track ended. */
  | 'no-microphone'
  /** On-device recognition is not installed or not supported. Nothing is ever sent to a cloud engine instead. */
  | 'not-ready'
  /** The recognizer kept ending at once, even after waiting. */
  | 'failed'

/** Everything the speech sense reports. `at` is performance.now() in ms; the UI converts it to simulation time. */
export type SpeechEvent =
  | { readonly type: 'support'; readonly support: SpeechSupport }
  | { readonly type: 'listening'; readonly on: true; readonly at: number }
  | { readonly type: 'listening'; readonly on: false; readonly why: ListenStop; readonly at: number }
  /**
   * Live caption text. An interim caption is the whole unsettled line and replaces the one before it (it can be
   * empty); a final caption is settled text.
   */
  | { readonly type: 'caption'; readonly text: string; readonly final: boolean; readonly at: number }
  /**
   * A shout-out heard: a cue word ("shout out", "thanks", "welcome", "what's up") within five words of an on-screen
   * name, or for a rainbow name any fair try at it. `sure` is the matcher's score, 0.6..1. Fired at most once per name
   * per four seconds, usually from an interim result, a fraction of a second after the name is said (median 0.3 s in
   * Chrome 158). A cue word said after the name ("Glitch Wizard, appreciate you") is waited for, about 1.2 s. An odd
   * name the engine gets right only in its final result comes about 2 s after it is said.
   */
  | {
      readonly type: 'shoutout'
      readonly id: string
      readonly heard: string
      readonly sure: number
      readonly final: boolean
      readonly at: number
    }
  /**
   * What the last 15 s of talk is about, sent when it changes; null when nothing is clear. A mild signal: keyword
   * spotting over a small vocabulary, which named the right topic (or none) for 82 to 89% of the spike's talk lines.
   */
  | { readonly type: 'topic'; readonly topic: string | null; readonly at: number }
  /** How much the player talks, once a second while listening: words in the last 15 s, and time since a word. */
  | { readonly type: 'talk'; readonly wordsPerMinute: number; readonly quietMs: number; readonly at: number }

/**
 * The speech sense. One instance for the whole game; it outlives a stream day. No method throws, and no device opens
 * until start().
 */
export interface SpeechSense {
  /** The latest support state (also sent as 'support' events). */
  support(): SpeechSupport
  /** Look again at what the browser offers. Opens no device. */
  check(): Promise<SpeechSupport>
  /** Downloads the on-device model. Call it from a click: Chrome refuses it otherwise. */
  install(): Promise<SpeechSupport>
  /**
   * Starts listening on a microphone track (the voice meter's), or opens the microphone when given none. Refuses,
   * with a 'listening' off event that says why, when on-device recognition is not ready. Restarts recognition
   * whenever the browser ends it. Resolves true once recognition has begun.
   */
  start(track?: MediaStreamTrack): Promise<boolean>
  /** Stops listening. A microphone this sense opened is closed; a track it was given is left running. */
  stop(): void
  /** The names now on screen. Matching uses them at once; the recognizer's phrase list follows at a quiet moment. */
  setNames(names: readonly SpokenName[]): void
  /** The topic vocabulary, which the game changes during the day. */
  setTopics(words: TopicWords): void
  subscribe(listener: (e: SpeechEvent) => void): () => void
}
