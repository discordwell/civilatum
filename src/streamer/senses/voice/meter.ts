// The meter: 10 ms hops in, talking, loudness, yelling, silence and liveliness out. Pure and deterministic: it has no
// clock of its own (time is hops counted), so a test drives it with synthesized audio and gets the same answer twice.
//
// Talking is a voice, not a sound: a hop counts only when it is over the room, voiced (periodic, pitch 75..500 Hz) and
// not part of a tone. Keyboard and mouse clicks are not periodic. Game music is periodic but holds each note's pitch
// still, while a voice's pitch never stops moving, so a stretch where most voiced hops hold their pitch is a tone.
import { HOP_MS, type Hop } from './dsp'
import type { Calibration, VoiceEvent, VoiceReading } from './types'

/** Every number the meter decides with. Chosen from the bench clips (bench/clips.mjs); see the notes in the README. */
export const VOICE_TUNING = {
  readEveryHops: 5, // a reading every 50 ms: 20 a second
  // The room's noise floor follows a drop at once and creeps up 1 dB a second (a tenth of that while talking).
  floorStartDb: -70,
  floorRisePerHopDb: 0.01,
  floorRiseTalkingPerHopDb: 0.001,
  floorMinDb: -100,
  floorMaxDb: -30,
  activeOverFloorDb: 9, // stream.md 8: 9 dB over the noise floor
  activeMinDb: -65,
  voicedClarity: 0.7, // keyboard thocks peak near 0.65; voices sit at 0.8..0.95
  // Tone test: a pair of voiced hops is "held" when the pitch moved under 0.05 semitones between them. Real voices
  // (LibriSpeech, GigaSpeech) hold 6..25% of their pairs and synthesized ones 4..26%; game music holds 74..90%. When
  // held pairs reach 40% of the voiced pairs of the last half second, the sound is a tone (music, a jingle, a hum).
  // At 40% rather than 50% a real voice loses 0..5% of its voiced hops, and music played through a room (reverb
  // blurs its held notes) reads as talk half as often.
  heldSemitones: 0.05,
  toneWindowHops: 50,
  tonePriorPairs: 3, // a few pairs of evidence before a sound can be called a tone
  toneShare: 0.4,
  // A voice hop is voiced, not a tone, and inside a run of 5 voiced hops whose pitch glides (under 1.5 semitones a
  // hop) and whose level holds (its 5th hop within 12 dB of its loudest): a vowel is sustained for 50 ms and more,
  // while a keyboard's thock rings from a click and dies away 20..35 dB in that time.
  voiceRunHops: 5,
  runSemitones: 1.5,
  runDecayDb: 12,
  onsetWindowHops: 10, // talk starts when 5 of the last 10 hops are voice
  onsetVoiceHops: 5,
  onsetSpreadSemitones: 0.15, // ...and their pitch spread past this (a voice's does; a note's does not)
  hangoverMs: 400, // and ends 400 ms after the last voice hop
  envelopeMs: 150, // loudness: power smoothed over about a syllable
  defaultNormalDb: -30, // a normal voice at an ordinary microphone, before any talk is heard
  // Before calibration the normal voice is learned: the median level of the last 3 s of talk at the usual pitch (the
  // statistic calibration takes), so talking louder at the same pitch becomes the new normal within about 1.5 s.
  learnHops: 300,
  learnMinHops: 30,
  learnSamePitchSemitones: 2,
  // A jump: talk 12 dB over normal at the usual pitch for 300 ms is the new normal at once (quiet talk, then normal).
  learnJumpDb: 12,
  learnJumpMs: 300,
  pitchRefHops: 300, // the usual pitch: the median of the last 300 voice hops heard while talking
  // A yell: 8 dB over the normal voice (9 before calibration), held 150 ms, and pitched up 2 semitones over the usual
  // pitch, as a voice is when it yells; or clipping; or, once calibrated, 14 dB over. Leaning into the microphone
  // makes a voice louder at the same pitch, and that is not a yell.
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
const iqr = (xs: number[]) => {
  if (xs.length < 8) return 0
  const v = [...xs].sort((a, b) => a - b)
  return v[Math.floor(v.length * 0.75)] - v[Math.floor(v.length * 0.25)]
}

/** A hop pair's evidence for the tone test: not both voiced, a pitch that moved, a pitch held. */
type Pair = 'none' | 'moving' | 'held'

export class VoiceMeter {
  private hops = 0
  private floor: number = T.floorStartDb
  private envPower = 0
  private env = -100
  // Tone test and onset, over short rings of hops.
  private prevSt = NaN
  private readonly pairs: Pair[] = []
  private pairCount = 0
  private heldCount = 0
  private readonly onsetPitch: number[] = [] // voiced pitch of the hops in the onset window, NaN when unvoiced
  private runLen = 0 // the current run of voiced hops with a gliding pitch
  private readonly runHops: { ms: number; st: number; db: number }[] = [] // its first voiceRunHops hops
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
  private pitchRef = NaN // semitones over 100 Hz
  private readonly talkPitches: number[] = []
  private readonly talkLevels: number[] = []
  private jumpHops = 0
  private readonly recentPitch: { ms: number; st: number }[] = []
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

    // Room noise floor.
    if (h.db < this.floor) this.floor += (h.db - this.floor) * 0.3
    else this.floor += this.talking ? T.floorRiseTalkingPerHopDb : T.floorRisePerHopDb
    this.floor = Math.min(T.floorMaxDb, Math.max(T.floorMinDb, this.floor))
    const active = h.db > this.floor + T.activeOverFloorDb && h.db > T.activeMinDb

    // Loudness envelope, in the power domain so a syllable's peak counts as much as it sounds.
    this.envPower += (10 ** (h.db / 10) - this.envPower) * alpha(T.envelopeMs)
    this.env = 10 * Math.log10(this.envPower + 1e-12)

    // Voiced, and the tone test.
    const voiced = active && h.f0 > 0 && h.clarity >= T.voicedClarity
    const st = voiced ? semis(h.f0) : NaN
    const step = Math.abs(st - this.prevSt) // NaN unless both hops are voiced
    this.prevSt = st
    this.runLen = step < T.runSemitones ? this.runLen + 1 : voiced ? 1 : 0
    if (this.runLen === 1) this.runHops.length = 0
    if (this.runLen >= 1 && this.runLen <= T.voiceRunHops) this.runHops.push({ ms: now, st, db: h.db })
    const pair: Pair = Number.isNaN(step) ? 'none' : step < T.heldSemitones ? 'held' : 'moving'
    this.pairs.push(pair)
    if (pair !== 'none') this.pairCount++
    if (pair === 'held') this.heldCount++
    if (this.pairs.length > T.toneWindowHops) {
      const gone = this.pairs.shift()
      if (gone !== 'none') this.pairCount--
      if (gone === 'held') this.heldCount--
    }
    const tone = this.heldCount / (this.pairCount + T.tonePriorPairs) >= T.toneShare
    // When a run reaches five hops and its level held, all five become voice at once; after that, each hop as it comes.
    if (this.runLen === T.voiceRunHops && h.db < Math.max(...this.runHops.map((x) => x.db)) - T.runDecayDb) this.runLen = 0
    const newVoice = !voiced || tone ? [] : this.runLen === T.voiceRunHops ? this.runHops : this.runLen > T.voiceRunHops ? [{ ms: now, st }] : []
    const voice = newVoice.length > 0
    for (const v of newVoice) {
      this.voiceAt.push(v.ms)
      this.recentPitch.push(v)
    }
    // Once talk is under way any voiced hop tells the voice's pitch, the short runs of a strained yell included.
    if (!voice && voiced && !tone && this.talking) this.recentPitch.push({ ms: now, st })
    if (voice) this.lastVoiceMs = now
    while (this.voiceAt.length && this.voiceAt[0] <= now - T.onsetWindowHops * HOP_MS) this.voiceAt.shift()
    while (this.recentPitch.length && this.recentPitch[0].ms <= now - 300) this.recentPitch.shift()
    this.onsetPitch.push(st)
    if (this.onsetPitch.length > T.onsetWindowHops) this.onsetPitch.shift()

    // Talk spurts: start on 5 voice hops in 100 ms whose pitch moved past the held sliver (a tone's first notes do not
    // start talk before the half-second test has seen enough of it), end 400 ms after the last voice hop.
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
    if (voice && this.talking) {
      this.talkPitches.push(st)
      if (this.talkPitches.length > T.pitchRefHops) this.talkPitches.shift()
      if (this.hops % T.readEveryHops === 0 && this.talkPitches.length >= 20) this.pitchRef = median(this.talkPitches)
    }

    // Yelling.
    const over = this.env - this.normalDb
    this.recentClip.push(h.peak >= T.clipPeak ? 1 : 0)
    if (this.recentClip.length > 20) this.recentClip.shift()
    const pitchNow = this.recentPitch.length >= 3 ? median(this.recentPitch.map((p) => p.st)) : NaN
    const pitchUp = pitchNow - this.pitchRef
    const clipping = this.recentClip.reduce((a, b) => a + b, 0) >= 2
    const candidate =
      this.talking &&
      active &&
      over >= (this.calibrated ? T.yellOverDb : T.yellOverUncalibratedDb) &&
      (pitchUp >= T.yellPitchSemitones || clipping || (this.calibrated && over >= T.yellLoudDb))
    if (candidate) {
      this.yellRun++
      this.yellQuiet = 0
      if (!this.yelling && this.yellRun * HOP_MS >= T.yellHoldMs) {
        this.yelling = true
        this.spurtYelled = true
        if (now - this.lastYellMs >= T.yellGapMs) {
          this.lastYellMs = now
          this.out.push({ type: 'yell', atMs: now, overNormalDb: round1(over) })
        }
      }
    } else if (++this.yellQuiet * HOP_MS >= T.yellReleaseMs) this.endYell()

    // The normal voice: learned before calibration (never from a yell); after it, drifting with all talk over about
    // half a minute, so a player who stays louder for good becomes the new normal instead of one long yell.
    if (this.talking && active) {
      if (this.calibrated) this.normalDb += over * alpha(T.driftMs)
      else if (!this.yelling && !candidate && !(Math.abs(pitchUp) >= T.learnSamePitchSemitones)) {
        this.jumpHops = over >= T.learnJumpDb && !Number.isNaN(pitchUp) ? this.jumpHops + 1 : 0
        if (this.jumpHops * HOP_MS >= T.learnJumpMs) {
          this.talkLevels.length = 0
          this.normalDb = this.env
          this.jumpHops = 0
        }
        this.talkLevels.push(this.env)
        if (this.talkLevels.length > T.learnHops) this.talkLevels.shift()
        if (this.hops % T.readEveryHops === 0 && this.talkLevels.length >= T.learnMinHops) this.normalDb = median(this.talkLevels)
      }
    }

    // Liveliness window.
    if (this.talking && active) this.talkWin.push({ ms: now, db: h.db, st })
    while (this.talkWin.length && this.talkWin[0].ms < now - T.livelyWindowMs) this.talkWin.shift()

    this.stepCalibration(now, voice, st)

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
        floorDb: round1(this.floor),
        normalDb: round1(this.normalDb),
        calibrated: this.calibrated,
      }
      this.out.push({ type: 'reading', reading: this.last })
    }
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
