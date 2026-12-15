// The meter: 10 ms hops in, talking, loudness, yelling, silence and liveliness out. Pure and deterministic: it has no
// clock of its own (time is hops counted), so a test drives it with synthesized audio and gets the same answer twice.
//
// Talking is a voice, not a sound. A hop counts only when it is over the room, voiced (periodic, pitch 75..500 Hz),
// and its pitch glides the way a voice's intonation does. Keyboard and mouse clicks are not periodic. Game music is
// periodic, but a note holds its pitch (a held note, or a vibrato around a held centre), and the notes of a tune sit
// on a grid of semitones. A voice glides through every pitch in between. Measured in bench/README.md.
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
  voicedClarity: 0.7, // keyboard thocks peak near 0.65; voices sit at 0.8..0.95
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
  // circle (0..4% of clean speech hops). While the last second sounds like music, no hop is voice.
  gridWindowHops: 100,
  gridMinHops: 15,
  gridShare: 0.45,
  // Talk starts when 5 of the last 10 hops are voice and their pitch moved past the held sliver (a tone's first notes
  // do not start talk), and ends 400 ms after the last voice hop.
  onsetWindowHops: 10,
  onsetVoiceHops: 5,
  onsetSpreadSemitones: 0.15,
  hangoverMs: 400,
  envelopeMs: 150, // loudness: power smoothed over about a syllable
  defaultNormalDb: -30, // a normal voice at an ordinary microphone, before any talk is heard
  // Before calibration the normal voice is learned: the median level of the last 3 s of talk at the usual pitch (the
  // statistic calibration takes), so talking louder at the same pitch becomes the new normal within about 1.5 s.
  learnHops: 300,
  learnMinHops: 30,
  learnSamePitchSemitones: 2,
  pitchRefHops: 300, // the usual pitch: the median of the last 300 voice hops heard while talking
  pitchNowMs: 150, // the pitch now: the median of the last 150 ms, short enough to catch a one-word yell while it lasts
  // A yell: 8 dB over the normal voice (9 before calibration), held 150 ms, and pitched up 2 semitones over the usual
  // pitch, as a voice is when it yells; or clipping; or 14 dB over. Leaning into the microphone makes a voice louder
  // at the same pitch, and that is not a yell. Before calibration the margin counts from the louder of the learned
  // normal and an ordinary voice (defaultNormalDb): talk that was quiet and turns normal is not a yell. After it, from
  // the louder of the normal voice now and the calibrated one, for the same reason.
  yellOverDb: 8,
  yellOverUncalibratedDb: 9,
  yellPitchSemitones: 2,
  yellLoudDb: 14,
  yellHoldMs: 150,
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
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const norm = (x: number, lo: number, hi: number) => clamp01((x - lo) / (hi - lo))
const semis = (hz: number) => 12 * Math.log2(hz / 100)
const alpha = (tauMs: number) => 1 - Math.exp(-HOP_MS / tauMs)
const median = (xs: number[]) => {
  const v = [...xs].sort((a, b) => a - b)
  return v.length ? v[Math.floor(v.length / 2)] : NaN
}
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
}

export class VoiceMeter {
  private hops = 0
  private floor: number = T.floorStartDb
  private floorPower = 0
  private readonly floorRing: number[] = [] // the 30 ms level of the last floorWindowHops hops
  private envPower = 0
  private env = -100
  private peakDb = -Infinity // the loudest hop since the last reading
  // The current run of voiced hops, its newest hops last.
  private prevSt = NaN
  private prevRunSt = NaN
  private readonly run: RunHop[] = []
  private runInstrument = false // the run held a centre: an instrument's note, for the rest of the run
  private runVoice = false // the run has glided like a voice, so each further gliding hop is voice
  // Tone test, semitone grid and onset, over short rings of hops.
  private readonly pairs: Pair[] = []
  private pairCount = 0
  private heldCount = 0
  private readonly grid: { x: number; y: number }[] = [] // a voiced hop's phase on the semitone circle; 0,0 unvoiced
  private gridX = 0
  private gridY = 0
  private gridVoiced = 0
  private musicNow = false // either test says music is sounding: held pitches, or pitches on a semitone grid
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
    const settled = this.floorRing.length === T.floorWindowHops
    this.floor = Math.min(T.floorMaxDb, Math.max(T.floorMinDb, settled ? quietest : Math.min(this.floor, quietest)))
    const active = h.db > this.floor + T.activeOverFloorDb && h.db > T.activeMinDb
    this.envPower += (10 ** (h.db / 10) - this.envPower) * alpha(T.envelopeMs)
    this.env = 10 * Math.log10(this.envPower + 1e-12)
    this.peakDb = Math.max(this.peakDb, h.db)

    // Periodic: a pitch, whatever the floor. The run, tone and grid tests listen to everything periodic, so music they
    // must recognize is heard even where it has become the floor; only a hop over the floor can be voice.
    const periodic = h.db > T.activeMinDb && h.f0 > 0 && h.clarity >= T.voicedClarity
    const voiced = periodic && active
    const st = periodic ? semis(h.f0) : NaN
    const voice = this.voiceHops(now, periodic, voiced, st)

    // Once talk is under way any voiced hop tells the voice's pitch, the short runs of a strained yell included.
    if (!voice.length && voiced && this.talking && !this.musicNow) this.recentPitch.push({ ms: now, st })
    for (const v of voice) {
      this.voiceAt.push(v.ms)
      this.recentPitch.push(v)
    }
    if (voice.length) this.lastVoiceMs = now
    while (this.voiceAt.length && this.voiceAt[0] <= now - T.onsetWindowHops * HOP_MS) this.voiceAt.shift()
    while (this.recentPitch.length && this.recentPitch[0].ms <= now - T.pitchNowMs) this.recentPitch.shift()
    this.onsetPitch.push(st)
    if (this.onsetPitch.length > T.onsetWindowHops) this.onsetPitch.shift()

    // Talk spurts.
    if (!this.talking && this.voiceAt.length >= T.onsetVoiceHops && !this.heldOnset()) {
      this.talking = true
      this.talkFrom = this.voiceAt[0] - HOP_MS
      this.spurtYelled = false
      this.out.push({ type: 'talk-start', atMs: now, fromMs: this.talkFrom })
    } else if (this.talking && now - this.lastVoiceMs >= T.hangoverMs) {
      this.talking = false
      this.talkEndMs = this.lastVoiceMs
      this.endYell()
      this.out.push({ type: 'talk-end', atMs: now, talkMs: this.talkEndMs - this.talkFrom, yelled: this.spurtYelled })
    }

    // The usual pitch: the median of recent voice hops heard while talking (a beep or a ding before any talk is not it).
    if (voice.length && this.talking) {
      this.talkPitches.push(st)
      if (this.talkPitches.length > T.pitchRefHops) this.talkPitches.shift()
      if (this.hops % T.readEveryHops === 0 && this.talkPitches.length >= 20) this.pitchRef = median(this.talkPitches)
    }

    // Yelling.
    const over = this.env - this.normalDb
    const overYell = this.env - Math.max(this.normalDb, this.calibrated ? this.calibratedDb : T.defaultNormalDb)
    this.recentClip.push(h.peak >= T.clipPeak ? 1 : 0)
    if (this.recentClip.length > 20) this.recentClip.shift()
    const pitchNow = this.recentPitch.length >= 3 ? median(this.recentPitch.map((p) => p.st)) : NaN
    const pitchUp = pitchNow - this.pitchRef
    const clipping = this.recentClip.reduce((a, b) => a + b, 0) >= 2
    const candidate =
      this.talking &&
      active &&
      overYell >= (this.calibrated ? T.yellOverDb : T.yellOverUncalibratedDb) &&
      (pitchUp >= T.yellPitchSemitones || clipping || overYell >= T.yellLoudDb)
    if (candidate) {
      this.yellRun++
      this.yellQuiet = 0
      if (!this.yelling && this.yellRun * HOP_MS >= T.yellHoldMs) {
        this.yelling = true
        this.spurtYelled = true
        if (now - this.lastYellMs >= T.yellGapMs) {
          this.lastYellMs = now
          this.out.push({ type: 'yell', atMs: now, overNormalDb: round1(overYell) })
        }
      }
    } else if (++this.yellQuiet * HOP_MS >= T.yellReleaseMs) this.endYell()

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
  private voiceHops(now: number, periodic: boolean, voiced: boolean, st: number): RunHop[] {
    // The run is the sound in front: voiced hops over the floor, so a hum under the floor does not join a key's thock.
    const runStep = Math.abs((voiced ? st : NaN) - this.prevRunSt)
    this.prevRunSt = voiced ? st : NaN
    if (!(runStep < T.runSemitones)) {
      this.run.length = 0
      this.runInstrument = false
      this.runVoice = false
    }
    if (voiced) {
      this.run.push({ ms: now, st })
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
    if (!voiced || this.musicNow || this.runInstrument || !(glide >= T.glideSemitones)) return []
    const firstGlide = !this.runVoice
    this.runVoice = true
    return firstGlide ? r.slice(-T.glideHops) : [r[n - 1]]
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
