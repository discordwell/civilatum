// The meter: 10 ms hops in, talking, loudness, yelling, silence and liveliness out. Pure and deterministic: it has no
// clock of its own (time is hops counted), so a test drives it with synthesized audio and gets the same answer twice.
//
// Talking is a voice, not a sound. A hop counts only when it is over the room, voiced (periodic, pitch 75..500 Hz),
// and its pitch glides the way a voice's intonation does. Keyboard and mouse clicks are not periodic. Game music is
// periodic, but it gives itself away over a second or two: notes held or sung round a held centre, pitches on a grid
// of semitones, a drone whose level never moves, the odd-only harmonics of a square wave. Each hop adds its evidence to
// a running sum of music against voice; while the sum says music nothing is voice, and while it says voice every voiced
// hop of the talker is, the flat stretches of a word included. Measured in bench/README.md.
//
// A gliding pitch alone is not a voice: an expressive lead slides and wobbles too, and the hops of one sliding note are
// not independent evidence, so they would put the sum deep into voice within half a second, where voiced hops keep it.
// What a voice has and a lead does not is articulation: speech's level dips 9 dB or more in every half second
// (consonants, the edges of syllables), legato music's often does not. Voice evidence counts only where the sound is
// articulated, and half a second of voicing that never dips is evidence of music.
//
// A key's thock and a voice's creak look alike to one hop: both are periodic at 80..330 Hz with a clarity of 0.6..0.7.
// What differs is shape. A key rings: its periodic part decays from a louder click and lasts 50 ms or less. A vowel is
// the loud part of its syllable and runs on. So a periodic hop far under the sound just before it is not voice, and a
// run starts talk from cold only once it is 60 ms long and clear on average. Once a talker's pitch is known, weaker
// voicing near it (clarity 0.5) carries their phrases: creaky and breathy voices end and restart phrases on it.
//
// A yell is loudness held, not a moment: a stressed word is louder and higher than the median voice for a syllable
// (real talkers reach +10 dB on a 60 ms loudness, with pitch accents of several semitones), a yell stays far over it.
// So a yell is 13 dB over the normal voice held for 80 ms, counted from where the loud sound began, and pitch plays no
// part. A shout is often loudest before talk is recognized in it, so its hold is not counted from talk's start. The
// normal voice is how the player talks now as well as how they talked when calibrating: a player who has been talking
// louder for a few seconds is judged against that talk, so their stressed words are not yells. A shout also rises far
// above the talker's usual pitch, so a loud hop may sit further above it and still be the talker's.
import { HOP_MS, type Hop } from './dsp'
import type { Calibration, VoiceEvent, VoiceReading } from './types'

/** Every number the meter decides with. Chosen from the bench clips (bench/clips.mjs); see the notes in the README. */
export const VOICE_TUNING = {
  readEveryHops: 5, // a reading every 50 ms: 20 a second
  // The room's noise floor: the quietest 30 ms of the last 3 s. A room's hum, a fan and the quiet between notes of
  // music playing from speakers all become floor; talk always has gaps between words, so it never does. For the
  // first 3 s the floor can only fall from where it starts.
  floorStartDb: -70,
  floorWindowHops: 300,
  floorSmoothMs: 30,
  floorMinDb: -100,
  floorMaxDb: -30,
  activeOverFloorDb: 9, // stream.md 8: 9 dB over the noise floor
  activeMinDb: -65,
  // Voiced: a pitch with clarity 0.6 or more. Real voices put 12..20% of their speech at 0.5..0.7 (creak, breath, a
  // noisy room), so 0.7 lost them. A key's thock rings at 0.6..0.7 too (verify-voicefix-w3-r1: three fresh keyboards
  // read as talk 11..35% of the time); the ring and the onset run below keep it out.
  voicedClarity: 0.6,
  // A ring: a periodic hop 15 dB or more under the loudest hop of the last 50 ms is the decay of a louder sound (a
  // key's click, a struck note), not a voice. Speech loses 4% of its voiced hops to it, typing 15%.
  ringUnderPeakDb: 15,
  ringHops: 5,
  // A run: voiced hops whose pitch steps under 1.5 semitones a hop, as one voice's or one note's does.
  runSemitones: 1.5,
  // Glide: over its last five hops (40 ms) the run's pitch moved 0.08 semitones a hop or more. Real voices do in 80%
  // of such windows; a held note, even with a pitch tracker's zig-zag on it, in under 10%.
  glideHops: 5,
  glideSemitones: 0.08,
  // Vibrato: a run whose mean pitch over 200 ms stays within 0.2 semitones of the 200 ms before is an instrument
  // holding a note, and none of the rest of that run is voice. Speech never holds a centre that long while voiced.
  centreHops: 20,
  centreSemitones: 0.2,
  // Held pitch: a pair of voiced hops is "held" when the pitch moved under 0.05 semitones between them. Real voices
  // (LibriSpeech, GigaSpeech) hold 6..25% of their pairs; game music holds 74..90%. When held pairs reach 40% of the
  // voiced pairs of the last half second, the sound is a tone (music, a jingle, a hum).
  heldSemitones: 0.05,
  toneWindowHops: 50,
  tonePriorPairs: 3, // a few pairs of evidence before a sound can be called a tone
  toneShare: 0.4,
  // Semitone grid: the voiced pitches of the last second as phases on a one-semitone circle. Notes of a tune sit on
  // the grid, so their phases agree (resultant 0.45 or more in 66..90% of music hops); a voice's spread round the
  // circle (0..4% of clean speech hops). Held pitches and the grid are evidence of music, not a veto on their own: a
  // flat-voiced word holds its pitch too.
  gridWindowHops: 100,
  gridMinHops: 15,
  gridShare: 0.45,
  // Talk starts when 5 of the last 10 hops are voice (4 while the evidence says voice: a one-word yell) and their pitch
  // moved past the held sliver (a tone's first notes do not start talk), and ends 400 ms after the last voice hop.
  // Outside a voice context a run of voiced hops becomes voice once it is 60 ms long, has glided somewhere in it and
  // averages a clarity of 0.7: a key's resonance rings 50 ms at 0.6..0.7, a vowel runs longer and clearer.
  onsetWindowHops: 10,
  onsetVoiceHops: 5,
  onsetVoiceHopsInVoice: 4,
  onsetRunHops: 6,
  onsetRunClarity: 0.7,
  onsetSpreadSemitones: 0.15,
  hangoverMs: 400,
  // Music against voice: a sum of each hop's evidence (log odds, music positive), leaking toward 0 and kept within
  // +-30. Over 10 it is music: no hop is voice. Under -10 it is a voice: any voiced hop near the talker's pitch is, and
  // near their level when it would start new talk. The weights are about the log odds measured on the bench clips
  // (fix-voice-r2 notes), shrunk toward 0. Evidence a hop gives:
  evidenceGlide: -1.5, //       voiced and gliding like a voice (22% of speech hops, 0.2..5% of music's)
  evidenceVoiced: -0.7, //      voiced, not gliding: a vowel's steady part
  evidenceHeld: 0.5, //         ...or in half a second of held pitches (above)
  evidenceGrid: 1, //           ...or on the semitone grid
  evidenceInstrument: 1, //     ...or in a run that held its centre
  evidenceUnderFloor: 0.5, //   periodic but under the room's floor: a quiet music bed
  evidenceNoise: 1.5, //        active and unvoiced for 250 ms and more: drums, a pad; a consonant is shorter
  noiseHops: 25,
  // ...but only noise within 12 dB of the loudest 150 ms of the last 2 s: drums sit near the music's own level (2 dB
  // under it at the median), the room and breath in a talker's pause far under the voice (17 dB).
  noiseUnderPeakDb: 12,
  peakWindowHops: 200,
  // Articulation: the level's range over the last half second (30 ms level). Speech's is 9 dB or more in 95% of its
  // half seconds (real and generated voices alike); game music's median is 7 dB, a soft legato lead's 6. Voice evidence
  // (a glide, a plain voiced hop) counts only where the range reaches articulatedDb; a voiced hop where it stays under
  // legatoDb is evidence of music.
  dipWindowHops: 50,
  articulatedDb: 9,
  legatoDb: 6,
  evidenceLegato: 0.5,
  // A note: periodic hops within 0.8 semitones of a running centre, across gaps of up to 80 ms where the pitch is
  // another instrument's, three at once (a tune over a bass); 30 ms with no pitch at all (a consonant) ends every note.
  // Past 400 ms it is a held note, which speech almost never makes (1..5% of voiced hops; a lead with vibrato
  // 25..31%). Its evidence replaces the hop's own.
  noteBand: 0.8,
  noteGapHops: 8,
  noteBreakHops: 3,
  noteHops: 40,
  evidenceLongNote: 2,
  // A steady tone: 200 ms of unbroken voicing whose level stays within 3 dB. Speech moves 3 dB in 97..99% of such
  // stretches; a sound chip's drone or a held synth note does not.
  steadyHops: 20,
  steadyDb: 3,
  evidenceSteady: 2,
  // Odd harmonics only (Hop.evenOddDb): a square or triangle wave. Speech goes under -25 dB on 2% of voiced hops, under
  // -30 dB on 1%; a chiptune lead on 50..75%.
  oddHarmonics: [
    [-30, 2.5],
    [-25, 1.5],
    [-20, 0.5],
  ] as readonly (readonly [number, number])[],
  contextMax: 30,
  musicContext: 10,
  voiceContext: -10,
  // The sum leaks back to 0 with these time constants: slowly while music sounds (it plays for minutes), faster
  // while a voice does, and over 3 s of quiet, so a voice keeps its context across a pause between lines.
  musicLeakMs: 4000,
  voiceLeakMs: 1500,
  quietLeakMs: 3000,
  // In music, voice evidence counts only from hops 6 dB over the music's own level: a voice over the game's music is
  // louder than the music, a tune's lead is not louder than itself.
  overMusicDb: 6,
  musicLevelMs: 1000,
  // In a voice context: a voiced hop is voice within 8 semitones of the talker's pitch, without odd-only harmonics; to
  // start new talk it must also be within 10 dB of the normal voice (a key's thock after a line is quieter). A hop at a
  // yell's level (yellOverDb over the normal voice) may sit up to 16 semitones above that pitch: real shouts rise 11 to
  // 16 semitones over the talker's lines, and 8 kept a fifth of them from being talk, so from being yells
  // (fix-voicefix-w3-r2: 40 of 48 short real shouts caught on three of four hop grids, 48 of 48 with the reach).
  voiceContextSemitones: 8,
  voiceContextYellSemitones: 16,
  voiceContextOddDb: -25,
  voiceContextUnderNormalDb: 10,
  // Weak voicing: in a voice context, a hop with clarity 0.5..0.6 (the analyser reports no less) that is the talker's
  // by pitch and level counts toward an onset once their pitch is known, and while talking it continues talk, at their
  // 2nd, 3rd or 4th harmonic too (a breathy voice's pitch is often read an octave or two up). Real phrase ends and
  // restarts are often this weak: a creaky talker read 82% talking without it, a breathy one 72% (bench/README.md).
  weakClarity: 0.5,
  harmonicSemitones: 1.5,
  envelopeMs: 150, // loudness: power smoothed over about a syllable
  defaultNormalDb: -30, // a normal voice at an ordinary microphone, before any talk is heard
  // Before calibration the normal voice is learned: the median level of the last 3 s of talk at the usual pitch (the
  // statistic calibration takes), so talking louder at the same pitch becomes the new normal within about 1.5 s.
  learnHops: 300,
  learnMinHops: 30,
  learnSamePitchSemitones: 2,
  pitchRefHops: 300, // the usual pitch: the median of the last 300 voice hops heard while talking
  pitchNowMs: 150, // the pitch now: the median of the last 150 ms, short enough to catch a one-word yell while it lasts
  // A yell: a 60 ms loudness 13 dB over the normal voice, held 80 ms from where the loud sound began, while talking;
  // or 8 dB over while the microphone clips, since a clipping yell cannot show its full margin. Measured (bench/
  // README.md): stressed words and lines spoken 6 dB louder hold at most +10.4 dB for 80 ms, real shouts of 0.3..0.45 s
  // +11.5 and more, longer yells +17 and more. A 150 ms hold missed most real shouts (and verify-voice-r2's one-word
  // yell): their loud part is shorter. Pitch is no help: the loudest syllables of ordinary lines rise as much as a
  // yell's. After calibration the margin counts from the louder of the normal voice now and the calibrated one, so
  // talk that was quiet for a while and turns normal again is not a yell. Before it, from the louder of the learned
  // normal voice and -34 dB: a level meter cannot tell a quiet microphone's yell from a hot one's normal voice after
  // quiet talk, a false yell is the worse mistake, and -34 is the lowest floor at which plain talk that jumps 14 dB to
  // a hot microphone's level (-6 dBFS peaks) is not a yell while an ordinary microphone's yells still are.
  yellOverDb: 13,
  // ...and counts from the talk of the last 8 s too (its 40th percentile, from talk spurts that held no yell; the spurt
  // under way is left out, so a yell that builds up is not its own reference). A player who goes on talking 6 dB louder
  // than they calibrated has stressed words 13 to 17 dB over the calibration (real talkers, verify-voicefix-w3-r2); a
  // few seconds in, the reference is their louder talk. The first stressed words of louder talk still read as yells: a
  // level meter cannot tell them from a short shout after quieter talk (bench/README.md).
  yellContextMs: 8000,
  yellContextQuantile: 0.4,
  yellContextMinHops: 30,
  yellClipOverDb: 8,
  yellFloorUncalibratedDb: -34,
  yellHoldMs: 80,
  yellLevelMs: 60,
  yellReleaseMs: 200,
  yellGapMs: 1000, // at most one yell event a second
  clipPeak: 0.99,
  driftMs: 30000,
  calibrateNeedMs: 1500, // "say hi to chat": 1.5 s of talk within 8 s
  calibrateMaxMs: 8000,
  calibrateProgressMs: 250,
  livelyWindowMs: 6000,
} as const

const T = VOICE_TUNING
const HARMONICS = [12, 12 * Math.log2(3), 24] // the 2nd, 3rd and 4th harmonics, in semitones over the fundamental
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const norm = (x: number, lo: number, hi: number) => clamp01((x - lo) / (hi - lo))
const semis = (hz: number) => 12 * Math.log2(hz / 100)
const alpha = (tauMs: number) => 1 - Math.exp(-HOP_MS / tauMs)
const median = (xs: number[]) => {
  const v = [...xs].sort((a, b) => a - b)
  return v.length ? v[Math.floor(v.length / 2)] : NaN
}
const quantile = (xs: number[], q: number) => [...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))]
const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs)
const mean = (xs: { st: number }[], from: number, to: number) => {
  let s = 0
  for (let i = from; i < to; i++) s += xs[i].st
  return s / (to - from)
}
const iqr = (xs: number[]) => {
  if (xs.length < 8) return 0
  const v = [...xs].sort((a, b) => a - b)
  return v[Math.floor(v.length * 0.75)] - v[Math.floor(v.length * 0.25)]
}

/** A hop pair's evidence for the tone test: not both voiced, a pitch that moved, a pitch held. */
type Pair = 'none' | 'moving' | 'held'
/** One voiced hop of the current run. */
interface RunHop {
  readonly ms: number
  readonly st: number // semitones over 100 Hz
  readonly clarity: number
}

export class VoiceMeter {
  private hops = 0
  private floor: number = T.floorStartDb
  private floorPower = 0
  private readonly floorRing: number[] = [] // the 30 ms level of the last floorWindowHops hops
  private dipDb = 0 // the 30 ms level's range over the last dipWindowHops hops
  private readonly envRing: number[] = [] // the 150 ms level of the last peakWindowHops hops
  private envPower = 0
  private env = -100
  private yellPower = 0 // the 60 ms loudness a yell is judged by
  private peakDb = -Infinity // the loudest hop since the last reading
  private readonly lastDb: number[] = [] // the level of the last ringHops hops and this one
  // The current run of voiced hops, its newest hops last.
  private prevSt = NaN
  private prevRunSt = NaN
  private readonly run: RunHop[] = []
  private runInstrument = false // the run held a centre: an instrument's note, for the rest of the run
  private runVoice = false // the run has glided like a voice, so each further gliding hop is voice
  private runGlided = false // the run has glided somewhere, so it may start talk once long and clear enough
  // Tone test, semitone grid and onset, over short rings of hops.
  private readonly pairs: Pair[] = []
  private pairCount = 0
  private heldCount = 0
  private readonly grid: { x: number; y: number }[] = [] // a voiced hop's phase on the semitone circle; 0,0 unvoiced
  private gridX = 0
  private gridY = 0
  private gridVoiced = 0
  private musicNow = false // either test says music is sounding: held pitches, or pitches on a semitone grid
  // Music against voice (see VOICE_TUNING): the evidence sum, and what feeds it.
  private music = 0
  private musicDb = -100 // the music's own level while the sum says music
  private noiseRun = 0 // active unvoiced hops in a row
  private aperiodicRun = 0 // hops in a row with no pitch at all
  private readonly steadyLevels: number[] = [] // levels of the last hops of unbroken voicing
  private notes: { centre: number; hops: number; start: number; last: number }[] = []
  private readonly onsetPitch: number[] = [] // voiced pitch of the hops in the onset window, NaN when unvoiced
  private lastVoiceMs = -Infinity
  private readonly voiceAt: number[] = [] // times of the voice hops in the onset window
  // Talk spurts.
  private talking = false
  private talkFrom = 0
  private talkEndMs = 0
  private spurtYelled = false
  // Normal voice and pitch.
  private normalDb: number = T.defaultNormalDb
  private calibrated = false
  private calibratedDb = -Infinity // the normal voice the calibration heard; the normal voice drifts from it
  private pitchRef = NaN // semitones over 100 Hz
  private readonly talkPitches: number[] = []
  private readonly talkLevels: number[] = []
  private readonly recentPitch: RunHop[] = []
  // Yelling.
  private yellRun = 0
  private yellQuiet = 0
  private yelling = false
  private lastYellMs = -Infinity
  private readonly recentClip: number[] = []
  private recentTalk: { ms: number; db: number }[] = [] // the level of finished talk spurts that held no yell
  private spurtTalk: { ms: number; db: number }[] = [] // ...and of the spurt under way, joined to them when it ends
  private talkDb = -Infinity // recentTalk's yellContextQuantile, the reference talk sets for a yell
  // Liveliness: talking hops over the last 6 s.
  private readonly talkWin: { ms: number; db: number; st: number }[] = []
  private lively = 0
  // Calibration.
  private cal: Calibration = { phase: 'default' }
  private calStart = 0
  private calLevels: number[] = []
  private calPitches: number[] = []
  private calLastProgress = 0

  private out: VoiceEvent[] = []
  private last: VoiceReading | null = null

  /** Starts the "say hi to chat" window. Calling it again restarts it. */
  calibrate(): void {
    const now = this.hops * HOP_MS
    this.calStart = now
    this.calLevels = []
    this.calPitches = []
    this.calLastProgress = now
    this.setCal({ phase: 'listening', heardMs: 0, needMs: T.calibrateNeedMs, leftMs: T.calibrateMaxMs })
  }

  /** Carries a finished calibration into a fresh meter (the sense makes one per start). */
  restore(c: Calibration): void {
    if (c.phase !== 'done') return
    this.normalDb = c.normalDb
    this.calibratedDb = c.normalDb
    if (c.pitchHz) this.pitchRef = semis(c.pitchHz)
    if (c.pitchHz) this.talkPitches.push(this.pitchRef)
    this.calibrated = true
    this.cal = c
  }

  get calibration(): Calibration {
    return this.cal
  }

  /** Milliseconds of audio heard so far. */
  get nowMs(): number {
    return this.hops * HOP_MS
  }

  get reading(): VoiceReading | null {
    return this.last
  }

  /** Everything since the last call, oldest first. */
  drain(): VoiceEvent[] {
    const o = this.out
    this.out = []
    return o
  }

  push(h: Hop): void {
    const now = ++this.hops * HOP_MS

    // Room noise floor and loudness envelope (power-domain, so a syllable's peak counts as much as it sounds).
    this.floorPower += (10 ** (h.db / 10) - this.floorPower) * alpha(T.floorSmoothMs)
    this.floorRing.push(10 * Math.log10(this.floorPower + 1e-12))
    if (this.floorRing.length > T.floorWindowHops) this.floorRing.shift()
    const quietest = Math.min(...this.floorRing)
    const recent = this.floorRing.slice(-T.dipWindowHops)
    this.dipDb = recent.length < T.dipWindowHops ? Infinity : Math.max(...recent) - Math.min(...recent)
    const settled = this.floorRing.length === T.floorWindowHops
    this.floor = Math.min(T.floorMaxDb, Math.max(T.floorMinDb, settled ? quietest : Math.min(this.floor, quietest)))
    const active = h.db > this.floor + T.activeOverFloorDb && h.db > T.activeMinDb
    this.envPower += (10 ** (h.db / 10) - this.envPower) * alpha(T.envelopeMs)
    this.env = 10 * Math.log10(this.envPower + 1e-12)
    this.envRing.push(this.env)
    if (this.envRing.length > T.peakWindowHops) this.envRing.shift()
    this.yellPower += (10 ** (h.db / 10) - this.yellPower) * alpha(T.yellLevelMs)
    this.peakDb = Math.max(this.peakDb, h.db)

    // Periodic: a pitch, whatever the floor. The run, tone and grid tests listen to everything periodic, so music they
    // must recognize is heard even where it has become the floor; only a hop over the floor can be voice.
    const periodic = h.db > T.activeMinDb && h.f0 > 0 && h.clarity >= T.voicedClarity
    const st = periodic ? semis(h.f0) : NaN
    this.lastDb.push(h.db)
    if (this.lastDb.length > T.ringHops + 1) this.lastDb.shift()
    const ring = h.db <= Math.max(...this.lastDb) - T.ringUnderPeakDb
    const voiced = periodic && active && !ring
    const voice = this.voiceHops(now, h, active, periodic, voiced, st)

    // Once talk is under way any voiced hop tells the voice's pitch, the short runs of a strained yell included.
    if (!voice.length && voiced && this.talking && !this.musicNow) {
      this.recentPitch.push({ ms: now, st, clarity: h.clarity })
    }
    for (const v of voice) {
      this.voiceAt.push(v.ms)
      this.recentPitch.push(v)
    }
    const weak = !voiced && active && !ring && h.f0 > 0 && h.clarity >= T.weakClarity && this.weakVoice(h, semis(h.f0))
    if (weak && !this.talking) this.voiceAt.push(now)
    if (voice.length || weak) this.lastVoiceMs = now
    while (this.voiceAt.length && this.voiceAt[0] <= now - T.onsetWindowHops * HOP_MS) this.voiceAt.shift()
    while (this.recentPitch.length && this.recentPitch[0].ms <= now - T.pitchNowMs) this.recentPitch.shift()
    this.onsetPitch.push(st)
    if (this.onsetPitch.length > T.onsetWindowHops) this.onsetPitch.shift()

    // Talk spurts.
    const onsetHops = this.music < T.voiceContext ? T.onsetVoiceHopsInVoice : T.onsetVoiceHops
    if (!this.talking && this.voiceAt.length >= onsetHops && !this.heldOnset()) {
      this.talking = true
      this.talkFrom = this.voiceAt[0] - HOP_MS
      this.spurtYelled = false
      this.out.push({ type: 'talk-start', atMs: now, fromMs: this.talkFrom })
    } else if (this.talking && now - this.lastVoiceMs >= T.hangoverMs) {
      this.talking = false
      this.talkEndMs = this.lastVoiceMs
      this.endYell()
      this.out.push({ type: 'talk-end', atMs: now, talkMs: this.talkEndMs - this.talkFrom, yelled: this.spurtYelled })
      if (!this.spurtYelled) this.recentTalk.push(...this.spurtTalk)
      this.spurtTalk = []
    }

    // The usual pitch: the median of recent voice hops heard while talking (a beep or a ding before any talk is not it).
    if (voice.length && this.talking) {
      this.talkPitches.push(st)
      if (this.talkPitches.length > T.pitchRefHops) this.talkPitches.shift()
      if (this.hops % T.readEveryHops === 0 && this.talkPitches.length >= 20) this.pitchRef = median(this.talkPitches)
    }

    // Yelling: the loud run counts from where the loud sound began; it becomes a yell once it is talk.
    const over = this.env - this.normalDb
    const yellDb = 10 * Math.log10(this.yellPower + 1e-12)
    while (this.recentTalk.length && this.recentTalk[0].ms <= now - T.yellContextMs) this.recentTalk.shift()
    while (this.spurtTalk.length && this.spurtTalk[0].ms <= now - T.yellContextMs) this.spurtTalk.shift()
    if (this.hops % T.readEveryHops === 0) {
      const levels = this.recentTalk.map((x) => x.db)
      this.talkDb = levels.length >= T.yellContextMinHops ? quantile(levels, T.yellContextQuantile) : -Infinity
    }
    const floor = this.calibrated ? this.calibratedDb : T.yellFloorUncalibratedDb
    const overYell = yellDb - Math.max(this.normalDb, floor, this.talkDb)
    this.recentClip.push(h.peak >= T.clipPeak ? 1 : 0)
    if (this.recentClip.length > 20) this.recentClip.shift()
    const pitchNow = this.recentPitch.length >= 3 ? median(this.recentPitch.map((p) => p.st)) : NaN
    const pitchUp = pitchNow - this.pitchRef
    const clipping = this.recentClip.reduce((a, b) => a + b, 0) >= 2
    const candidate = active && (overYell >= T.yellOverDb || (clipping && overYell >= T.yellClipOverDb))
    if (candidate) {
      this.yellRun++
      this.yellQuiet = 0
      if (this.talking && !this.yelling && this.yellRun * HOP_MS >= T.yellHoldMs) {
        this.yelling = true
        this.spurtYelled = true
        if (now - this.lastYellMs >= T.yellGapMs) {
          this.lastYellMs = now
          this.out.push({ type: 'yell', atMs: now, overNormalDb: round1(overYell) })
        }
      }
    } else if (++this.yellQuiet * HOP_MS >= T.yellReleaseMs) this.endYell()
    if (this.talking && active && !candidate) this.spurtTalk.push({ ms: now, db: this.env })

    // The normal voice: learned before calibration (never from a yell); after it, drifting with all talk over about
    // half a minute, so a player who stays louder for good becomes the new normal instead of one long yell.
    if (this.talking && active) {
      if (this.calibrated) this.normalDb += over * alpha(T.driftMs)
      else if (!this.yelling && !candidate && !(Math.abs(pitchUp) >= T.learnSamePitchSemitones)) {
        this.talkLevels.push(this.env)
        if (this.talkLevels.length > T.learnHops) this.talkLevels.shift()
        if (this.hops % T.readEveryHops === 0 && this.talkLevels.length >= T.learnMinHops) this.normalDb = median(this.talkLevels)
      }
    }

    // Liveliness window.
    if (this.talking && active) this.talkWin.push({ ms: now, db: h.db, st })
    while (this.talkWin.length && this.talkWin[0].ms < now - T.livelyWindowMs) this.talkWin.shift()

    this.stepCalibration(now, voice.length > 0, st)

    if (this.hops % T.readEveryHops === 0) {
      this.lively = this.liveliness()
      this.last = {
        atMs: now,
        talking: this.talking,
        level: round2(clamp01(0.5 + over / 24)),
        overNormalDb: round1(over),
        yelling: this.yelling,
        silentMs: this.talking ? 0 : now - this.talkEndMs,
        talkMs: this.talking ? now - this.talkFrom : 0,
        liveliness: this.lively,
        pitchHz: Number.isNaN(pitchNow) ? null : Math.round(100 * 2 ** (pitchNow / 12)),
        db: round1(this.env),
        peakDb: round1(this.peakDb),
        floorDb: round1(this.floor),
        normalDb: round1(this.normalDb),
        calibrated: this.calibrated,
      }
      this.out.push({ type: 'reading', reading: this.last })
      this.peakDb = -Infinity
    }
  }

  /**
   * The hops that become voice with this one: none; this hop; or, when its run first glides like a voice, the run's
   * last five hops at once (the glide was measured across them), so talk can start on the first syllable.
   */
  private voiceHops(now: number, h: Hop, active: boolean, periodic: boolean, voiced: boolean, st: number): RunHop[] {
    // The run is the sound in front: voiced hops over the floor, so a hum under the floor does not join a key's thock.
    const runStep = Math.abs((voiced ? st : NaN) - this.prevRunSt)
    this.prevRunSt = voiced ? st : NaN
    if (!(runStep < T.runSemitones)) {
      this.run.length = 0
      this.runInstrument = false
      this.runVoice = false
      this.runGlided = false
    }
    if (voiced) {
      this.run.push({ ms: now, st, clarity: h.clarity })
      if (this.run.length > 2 * T.centreHops) this.run.shift()
    }
    const step = Math.abs(st - this.prevSt) // NaN unless both hops are periodic
    this.prevSt = st

    // Tone test: held pairs over the last half second.
    const pair: Pair = Number.isNaN(step) ? 'none' : step < T.heldSemitones ? 'held' : 'moving'
    this.pairs.push(pair)
    if (pair !== 'none') this.pairCount++
    if (pair === 'held') this.heldCount++
    if (this.pairs.length > T.toneWindowHops) {
      const gone = this.pairs.shift()
      if (gone !== 'none') this.pairCount--
      if (gone === 'held') this.heldCount--
    }
    const held = this.heldCount / (this.pairCount + T.tonePriorPairs) >= T.toneShare

    // Semitone grid over the last second.
    const g = periodic ? { x: Math.cos(2 * Math.PI * st), y: Math.sin(2 * Math.PI * st) } : { x: 0, y: 0 }
    this.grid.push(g)
    this.gridX += g.x
    this.gridY += g.y
    if (periodic) this.gridVoiced++
    if (this.grid.length > T.gridWindowHops) {
      const gone = this.grid.shift()!
      this.gridX -= gone.x
      this.gridY -= gone.y
      if (gone.x !== 0 || gone.y !== 0) this.gridVoiced--
    }
    const onGrid = this.gridVoiced >= T.gridMinHops && Math.hypot(this.gridX, this.gridY) / this.gridVoiced >= T.gridShare
    this.musicNow = held || onGrid

    const r = this.run
    const n = r.length
    if (n === 2 * T.centreHops && Math.abs(mean(r, n - T.centreHops, n) - mean(r, 0, T.centreHops)) < T.centreSemitones) {
      this.runInstrument = true
    }
    const glide = n >= T.glideHops ? Math.abs(r[n - 1].st - r[n - T.glideHops].st) / (T.glideHops - 1) : NaN
    const gliding = voiced && !this.runInstrument && glide >= T.glideSemitones

    const evidence = this.musicEvidence(h, active, periodic, voiced, st, gliding, held, onGrid)
    const leakMs = !active ? T.quietLeakMs : this.music > 0 ? T.musicLeakMs : T.voiceLeakMs
    this.music = Math.max(-T.contextMax, Math.min(T.contextMax, this.music * Math.exp(-HOP_MS / leakMs) + evidence))
    if (this.music > T.musicContext) return []
    if (this.music < T.voiceContext && voiced && this.talkerLike(h, st)) {
      this.runVoice = true
      return [r[n - 1]]
    }
    // From cold, the run becomes voice all at once (so talk can start on the first syllable) when it is long and clear
    // enough and has glided; after that each gliding hop of it is voice.
    if (gliding) this.runGlided = true
    if (this.runVoice) return gliding ? [r[n - 1]] : []
    if (!this.runGlided || n < T.onsetRunHops) return []
    const first = r.slice(-T.onsetRunHops)
    if (first.reduce((a, x) => a + x.clarity, 0) / first.length < T.onsetRunClarity) return []
    this.runVoice = true
    return first
  }

  /** What this hop says about music against voice (positive: music). Keeps the notes, noise run, steady levels and
   *  the music's level up to date. */
  private musicEvidence(
    h: Hop,
    active: boolean,
    periodic: boolean,
    voiced: boolean,
    st: number,
    gliding: boolean,
    held: boolean,
    onGrid: boolean,
  ): number {
    const i = this.hops
    this.aperiodicRun = periodic ? 0 : this.aperiodicRun + 1
    if (this.aperiodicRun >= T.noteBreakHops) this.notes.length = 0
    this.notes = this.notes.filter((x) => i - x.last <= T.noteGapHops)
    let note: (typeof this.notes)[number] | undefined
    if (periodic) {
      note = this.notes.find((x) => Math.abs(st - x.centre) <= T.noteBand)
      if (!note) {
        note = { centre: st, hops: 0, start: i, last: i }
        this.notes.push(note)
        if (this.notes.length > 3) this.notes.shift()
      }
      note.hops++
      note.centre += (st - note.centre) / Math.min(note.hops, 20)
      note.last = i
    }
    this.noiseRun = active && !periodic ? this.noiseRun + 1 : 0
    if (periodic) {
      this.steadyLevels.push(h.db)
      if (this.steadyLevels.length > T.steadyHops) this.steadyLevels.shift()
    } else this.steadyLevels.length = 0
    const steady =
      voiced &&
      this.steadyLevels.length === T.steadyHops &&
      Math.max(...this.steadyLevels) - Math.min(...this.steadyLevels) < T.steadyDb

    // The music's own level, so a voice over it can be told by being louder: learned from the hops that are not much
    // louder than it while the sum says music, and sinking to the room's floor while it does not, faster in quiet.
    const bed = this.floor + T.activeOverFloorDb
    if (this.music > 0) {
      this.musicDb = Math.max(this.musicDb, bed)
      if (active && h.db < this.musicDb + T.overMusicDb) this.musicDb += (h.db - this.musicDb) * alpha(T.musicLevelMs)
    } else this.musicDb += (bed - this.musicDb) * alpha(T.quietLeakMs)
    if (!active) this.musicDb += (bed - this.musicDb) * alpha(T.musicLevelMs)
    const overMusic = this.music <= 0 || h.db >= this.musicDb + T.overMusicDb

    const odd = voiced ? T.oddHarmonics.find(([db]) => h.evenOddDb < db) : undefined
    const evidence = (odd ? odd[1] : 0) + (steady ? T.evidenceSteady : 0)
    if (note && i - note.start >= T.noteHops) return evidence + T.evidenceLongNote
    if (!voiced) {
      if (periodic) return evidence + T.evidenceUnderFloor
      const loud = h.db >= Math.max(...this.envRing) - T.noiseUnderPeakDb
      return evidence + (this.noiseRun >= T.noiseHops && loud ? T.evidenceNoise : 0)
    }
    if (this.dipDb < T.legatoDb) return evidence + T.evidenceLegato
    const voiceLike = overMusic && this.dipDb >= T.articulatedDb
    if (gliding) return evidence + (voiceLike ? T.evidenceGlide : 0)
    if (held) return evidence + T.evidenceHeld
    if (onGrid) return evidence + T.evidenceGrid
    if (this.runInstrument) return evidence + T.evidenceInstrument
    return evidence + (voiceLike ? T.evidenceVoiced : 0)
  }

  /** In a voice context, whether a voiced hop is the talker's: near their pitch (further above it at a yell's level),
   *  not a square wave, and to start new talk near their level. */
  private talkerLike(h: Hop, st: number): boolean {
    if (h.evenOddDb < T.voiceContextOddDb) return false
    const over = st - this.pitchRef
    const reach = h.db >= this.normalDb + T.yellOverDb ? T.voiceContextYellSemitones : T.voiceContextSemitones
    if (!Number.isNaN(this.pitchRef) && (over > reach || -over > T.voiceContextSemitones)) return false
    return this.talking || h.db >= this.normalDb - T.voiceContextUnderNormalDb
  }

  /** Whether a weakly voiced hop is the talker's (VOICE_TUNING.weakClarity): only in a voice context and once their
   *  pitch is known; near their pitch and level, or while talking at their 2nd, 3rd or 4th harmonic. */
  private weakVoice(h: Hop, st: number): boolean {
    if (this.music >= T.voiceContext || Number.isNaN(this.pitchRef)) return false
    if (this.talkerLike(h, st)) return true
    return this.talking && HARMONICS.some((k) => Math.abs(st - this.pitchRef - k) <= T.harmonicSemitones)
  }

  /** Whether the voiced hops in the onset window, past the first, sit within a sliver of one pitch: a tone starting. */
  private heldOnset(): boolean {
    const voiced = this.onsetPitch.filter((st) => !Number.isNaN(st)).slice(1) // the first one's window was half silence
    return voiced.length >= T.onsetVoiceHops - 1 && spread(voiced) < T.onsetSpreadSemitones
  }

  private endYell(): void {
    this.yelling = false
    this.yellRun = 0
    this.yellQuiet = 0
  }

  private stepCalibration(now: number, voice: boolean, st: number): void {
    if (this.cal.phase !== 'listening') return
    if (this.talking && !Number.isNaN(this.env)) this.calLevels.push(this.env)
    if (voice) this.calPitches.push(st)
    const heardMs = this.calLevels.length * HOP_MS
    const leftMs = Math.max(0, this.calStart + T.calibrateMaxMs - now)
    if (heardMs >= T.calibrateNeedMs) {
      this.normalDb = median(this.calLevels)
      this.calibratedDb = this.normalDb
      const pitch = this.calPitches.length ? median(this.calPitches) : NaN
      if (!Number.isNaN(pitch)) {
        this.pitchRef = pitch
        this.talkPitches.splice(0, this.talkPitches.length, ...this.calPitches.slice(-T.pitchRefHops))
      }
      this.calibrated = true
      this.setCal({ phase: 'done', normalDb: round1(this.normalDb), pitchHz: Number.isNaN(pitch) ? null : Math.round(100 * 2 ** (pitch / 12)) })
    } else if (leftMs === 0) {
      this.setCal({ phase: 'failed', heardMs, needMs: T.calibrateNeedMs })
    } else if (now - this.calLastProgress >= T.calibrateProgressMs) {
      this.calLastProgress = now
      this.setCal({ phase: 'listening', heardMs, needMs: T.calibrateNeedMs, leftMs })
    }
  }

  private setCal(c: Calibration): void {
    this.cal = c
    this.out.push({ type: 'calibration', calibration: c })
  }

  /** Pitch movement, loudness movement and syllable pace over the last 6 s of talk, as in the spike (IQR spreads, so
   *  a pitch tracker's octave slip or one shout does not dominate). */
  private liveliness(): number {
    const w = this.talkWin
    if (w.length < 50) return 0
    const pitchSt = iqr(w.filter((x) => !Number.isNaN(x.st)).map((x) => x.st))
    const levelDb = iqr(w.map((x) => x.db))
    // Pace: rises of 4 dB or more in the 30 ms-smoothed level, per second of talk (a rough syllable count).
    let peaks = 0
    let s = w[0].db
    let up = false
    let valley = s
    let peak = s
    for (const x of w) {
      s += (x.db - s) * 0.3
      if (!up) {
        valley = Math.min(valley, s)
        if (s > valley + 4) {
          peaks++
          up = true
          peak = s
        }
      } else {
        peak = Math.max(peak, s)
        if (s < peak - 4) {
          up = false
          valley = s
        }
      }
    }
    const pace = peaks / ((w.length * HOP_MS) / 1000)
    return round2(0.45 * norm(pitchSt, 1.5, 6) + 0.35 * norm(levelDb, 4, 12) + 0.2 * norm(pace, 2, 6))
  }
}

const round1 = (x: number) => Math.round(x * 10) / 10
const round2 = (x: number) => Math.round(x * 100) / 100
