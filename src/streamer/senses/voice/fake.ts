// The voice meter with no microphone: it plays a script of what the player does (talk, yell, go quiet, make a noise
// that is not talk) as the same events the real meter sends, 20 readings a second. Tests step it by hand; a headless
// browser or a bot lets it run on a timer. `?voice=fake&script=talk:2000,quiet:1500,yell:800` on the part page.
import { createEmitter, unavailable } from './events'
import type {
  Calibration,
  UnavailableReason,
  VoiceEvent,
  VoiceReading,
  VoiceSense,
  VoiceStatus,
} from './types'

/** One stretch of the script. `level` is the reading's level (0..1, 0.5 is the normal voice). */
export type FakeStep =
  | { readonly do: 'talk'; readonly ms: number; readonly level?: number; readonly lively?: number }
  | { readonly do: 'yell'; readonly ms: number }
  | { readonly do: 'quiet'; readonly ms: number }
  | { readonly do: 'noise'; readonly ms: number; readonly level?: number } // typing, music: heard, not talk

export interface FakeOptions {
  readonly script: readonly FakeStep[]
  /** Start the script over when it ends (default), or stay quiet after it. */
  readonly loop?: boolean
  /** What `start()` reaches: running, or one of the refusals a real microphone can give. */
  readonly outcome?: 'running' | UnavailableReason
  /** `timer` plays in real time once started; `manual` waits for `advance()` (tests). */
  readonly clock?: 'timer' | 'manual'
}

export interface FakeVoice extends VoiceSense {
  /** Plays the next `ms` of the script (whole 50 ms readings). */
  advance(ms: number): void
}

const READ_MS = 50
const NORMAL_DB = -30
const FLOOR_DB = -70
const CAL_NEED_MS = 1500
const CAL_MAX_MS = 8000
const LIVELY_MS = 6000

/** `talk:2000,quiet:1500,yell:800,noise:1000` (also `talk:2000:0.7` for a level). Unknown steps are skipped. */
export function parseScript(text: string): FakeStep[] {
  const steps: FakeStep[] = []
  for (const part of text.split(',')) {
    const [what, msText, levelText] = part.trim().split(':')
    const ms = Number(msText)
    const level = levelText === undefined ? undefined : Number(levelText)
    if (!(ms > 0)) continue
    if (what === 'talk' || what === 'noise') steps.push({ do: what, ms, level })
    else if (what === 'yell' || what === 'quiet') steps.push({ do: what, ms })
  }
  return steps
}

/** A short day of a player: hello, talk, a pause, a yell, typing, silence long enough to count. */
export const DEMO_SCRIPT: readonly FakeStep[] = parseScript(
  'quiet:1000,talk:2400,quiet:900,talk:1800:0.6,yell:700,talk:900,quiet:1200,noise:2000:0.35,quiet:6000,talk:1500:0.4',
)

export function createFakeVoice({ script, loop = true, outcome = 'running', clock = 'timer' }: FakeOptions): FakeVoice {
  const { subscribe, emit } = createEmitter()
  const total = script.reduce((a, s) => a + s.ms, 0)
  let status: VoiceStatus = { kind: 'off' }
  let last: VoiceReading | null = null
  let cal: Calibration = { phase: 'default' }
  let t = 0
  let talking = false
  let talkFrom = 0
  let talkEnd = 0
  let yelledThisSpurt = false
  let lastStep: FakeStep | null = null
  let lively = 0
  let livelyAt = -Infinity
  let calFrom = 0
  let calHeard = 0
  let timer: ReturnType<typeof setInterval> | null = null

  const setStatus = (next: VoiceStatus) => {
    status = next
    emit({ type: 'status', status: next })
    return next
  }
  const setCal = (next: Calibration) => {
    cal = next
    emit({ type: 'calibration', calibration: next })
  }

  const stepAt = (ms: number): FakeStep | null => {
    if (total <= 0 || (!loop && ms >= total)) return null
    let x = ms % total
    for (const s of script) {
      if (x < s.ms) return s
      x -= s.ms
    }
    return null
  }

  function tick() {
    t += READ_MS
    const step = stepAt(t - READ_MS)
    const out: VoiceEvent[] = []
    const nowTalking = step?.do === 'talk' || step?.do === 'yell'
    if (nowTalking && !talking) {
      talking = true
      talkFrom = t - READ_MS
      yelledThisSpurt = false
      out.push({ type: 'talk-start', atMs: t, fromMs: talkFrom })
    } else if (!nowTalking && talking) {
      talking = false
      talkEnd = t - READ_MS
      out.push({ type: 'talk-end', atMs: t, talkMs: talkEnd - talkFrom, yelled: yelledThisSpurt })
    }
    const yelling = step?.do === 'yell'
    if (yelling && lastStep !== step) {
      yelledThisSpurt = true
      out.push({ type: 'yell', atMs: t, overNormalDb: 11 })
    }
    lastStep = step
    // A little movement, so a meter drawn from the fake does not sit still.
    const wobble = 0.06 * Math.sin(t / 90) + 0.03 * Math.sin(t / 37)
    const level =
      step?.do === 'talk' ? (step.level ?? 0.5) + wobble : step?.do === 'yell' ? 0.95 : step?.do === 'noise' ? (step.level ?? 0.3) + wobble / 2 : 0
    if (nowTalking) {
      lively = step.do === 'yell' ? 0.85 : (step.lively ?? 0.5)
      livelyAt = t
    }
    if (cal.phase === 'listening') {
      if (nowTalking) calHeard += READ_MS
      if (calHeard >= CAL_NEED_MS) setCal({ phase: 'done', normalDb: NORMAL_DB, pitchHz: 140 })
      else if (t - calFrom >= CAL_MAX_MS) setCal({ phase: 'failed', heardMs: calHeard, needMs: CAL_NEED_MS })
      else if ((t - calFrom) % 250 === 0) setCal({ phase: 'listening', heardMs: calHeard, needMs: CAL_NEED_MS, leftMs: CAL_MAX_MS - (t - calFrom) })
    }
    const over = level > 0 ? (Math.min(1, Math.max(0, level)) - 0.5) * 24 : -60
    last = {
      atMs: t,
      talking,
      level: Math.round(Math.min(1, Math.max(0, level)) * 100) / 100,
      overNormalDb: Math.round(over * 10) / 10,
      yelling,
      silentMs: talking ? 0 : t - talkEnd,
      talkMs: talking ? t - talkFrom : 0,
      liveliness: t - livelyAt <= LIVELY_MS ? lively : 0,
      pitchHz: nowTalking ? (yelling ? 190 : 140) : null,
      db: level > 0 ? Math.round((NORMAL_DB + over) * 10) / 10 : FLOOR_DB,
      peakDb: level > 0 ? Math.round((NORMAL_DB + over + 3) * 10) / 10 : FLOOR_DB,
      floorDb: FLOOR_DB,
      normalDb: NORMAL_DB,
      calibrated: cal.phase === 'done',
    }
    for (const e of out) emit(e)
    emit({ type: 'reading', reading: last })
  }

  const halt = () => {
    if (timer !== null) clearInterval(timer)
    timer = null
  }

  return {
    async start() {
      if (status.kind === 'running') return status
      if (outcome !== 'running') return setStatus(unavailable(outcome))
      t = 0
      talking = false
      talkEnd = 0
      lastStep = null
      const next = setStatus({ kind: 'running', source: 'fake', processing: null })
      if (clock === 'timer') timer = setInterval(() => (status.kind === 'running' ? tick() : halt()), READ_MS)
      return next
    },
    stop() {
      halt()
      if (status.kind !== 'off') setStatus({ kind: 'off' })
    },
    subscribe,
    status: () => status,
    reading: () => last,
    calibrate() {
      calFrom = t
      calHeard = 0
      setCal({ phase: 'listening', heardMs: 0, needMs: CAL_NEED_MS, leftMs: CAL_MAX_MS })
    },
    calibration: () => cal,
    shareStream: () => null,
    advance(ms: number) {
      if (status.kind !== 'running') return
      for (let i = 0; i < Math.floor(ms / READ_MS); i++) tick()
    },
  }
}
