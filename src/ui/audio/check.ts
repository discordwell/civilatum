// The offline level check. Nobody building this can hear it, so every sound is rendered with an
// OfflineAudioContext and measured: peak, loudness, length, which ear it lands in, and whether anything
// clips when the worst moments of the game all happen at once. The sound bench runs it and shows the results.
import { buildGraph, playOn } from './engine'
import type { Graph } from './engine'
import { mixFor } from './mix'
import type { Listener, Mix } from './mix'
import { musicParams, playNote, stepNotes, stepSec } from './music'
import { SOUND_IDS, SOUNDS } from './sounds'
import type { Side, SoundId, SoundParams } from './sounds'

const RATE = 44100
/** One sound alone, as it reaches the master, stays under the limiter's threshold: the limiter is for stacks. */
export const SOLO_PEAK_MAX = 0.5
/** A sound quieter than this is probably broken. */
export const SOLO_PEAK_MIN = 0.05
/** Music must sit under the effects. */
export const MUSIC_PEAK_MAX = 0.25
export const MUSIC_RMS_MAX_DB = -28
/** Mashing at 12 keys a second must stay soft. */
export const MASH_RMS_MAX_DB = -26

export interface Stats {
  peak: number
  peakDb: number
  rmsDb: number
  /** Seconds until the last sample above -60 dB. */
  length: number
  /** Any sample at or past full scale. */
  clipped: boolean
  /** -1 all left .. 1 all right, by energy. */
  balance: number
  /** 120 points of the peak envelope, for drawing. */
  wave: number[]
}

export interface SoundCheck extends Stats {
  id: SoundId
  side: Side
  /** The length the sound says it has. */
  declared: number
  problems: string[]
}

export interface Check {
  name: string
  /** The one number that matters, for a compact list. */
  short: string
  detail: string
  ok: boolean
  stats: Stats
}

/** The stress tests, in report order. */
export const CHECK_NAMES = ['Key mash', 'Stack, raw', 'Stack, limited', 'Music, calm', 'Music, busy', 'Music, on fire', 'Music, lift', 'Music, evening', 'Other laptop', 'From the hallway'] as const

export interface AudioReport {
  ok: boolean
  sounds: SoundCheck[]
  checks: Check[]
  ms: number
}

const db = (x: number) => (x <= 1e-9 ? -180 : 20 * Math.log10(x))
const signedDb = (d: number) => `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(1)} dB`

export function measure(buf: AudioBuffer): Stats {
  const l = buf.getChannelData(0)
  const r = buf.numberOfChannels > 1 ? buf.getChannelData(1) : l
  let peak = 0
  let el = 0
  let er = 0
  let last = 0
  const W = 120
  const wave = new Array<number>(W).fill(0)
  for (let i = 0; i < l.length; i++) {
    const a = Math.abs(l[i]!)
    const b = Math.abs(r[i]!)
    const m = a > b ? a : b
    if (m > peak) peak = m
    if (m > 0.001) last = i
    el += l[i]! * l[i]!
    er += r[i]! * r[i]!
  }
  const length = (last + 1) / buf.sampleRate
  // The envelope covers the sound's own length, so short clicks draw as well as long fanfares.
  const span = Math.max(1, last + 1)
  for (let i = 0; i < span; i++) {
    const k = Math.min(W - 1, Math.floor((i / span) * W))
    const m = Math.max(Math.abs(l[i]!), Math.abs(r[i]!))
    if (m > wave[k]!) wave[k] = m
  }
  const n = Math.max(1, last + 1)
  const rms = Math.sqrt((el + er) / (2 * n))
  return { peak, peakDb: db(peak), rmsDb: db(rms), length, clipped: peak >= 0.999, balance: el + er > 0 ? (er - el) / (er + el) : 0, wave }
}

function setMix(g: Graph, m: Mix): void {
  for (const k of Object.keys(m) as (keyof Mix)[]) {
    g.filters[k].frequency.value = m[k].cutoff
    g.levels[k].gain.value = m[k].gain
  }
}

const LISTEN: Listener = { view: 'work', hallway: 0, away: false, paused: false, phase: 'day' }

/**
 * Render through the game's own graph and mix. `preLimiter` taps the master before the limiter, so the
 * numbers say how hot the sound really is instead of how well the limiter hid it.
 */
async function render(sec: number, draw: (g: Graph, ctx: OfflineAudioContext) => void, opts: { preLimiter?: boolean; listener?: Partial<Listener> } = {}): Promise<Stats> {
  const ctx = new OfflineAudioContext(2, Math.ceil(sec * RATE), RATE)
  const g = buildGraph(ctx)
  setMix(g, mixFor({ ...LISTEN, ...opts.listener }))
  if (opts.preLimiter) {
    g.master.disconnect()
    g.master.connect(ctx.destination)
  }
  draw(g, ctx)
  return measure(await ctx.startRendering())
}

/** Where to look so a sound on `side` is heard at its clearest. */
const facing = (side: Side): Partial<Listener> => (side === 'home' ? { view: 'home' } : side === 'hallway' ? { view: 'hallway', hallway: 1 } : { view: 'work' })

/** Render one sound alone, heard from where it is clearest, and say what is wrong with it. */
export async function checkSound(id: SoundId, p?: SoundParams): Promise<SoundCheck> {
  const def = SOUNDS[id]
  let declared = 0
  const st = await render(6, (g) => (declared = playOn(g, id, def.side, 0.05, p)), { preLimiter: true, listener: facing(def.side) })
  const problems: string[] = []
  if (st.peak > SOLO_PEAK_MAX) problems.push(`too hot alone: peak ${st.peakDb.toFixed(1)} dB`)
  if (st.peak < SOLO_PEAK_MIN) problems.push(`nearly silent: peak ${st.peakDb.toFixed(1)} dB`)
  if (st.clipped) problems.push('clips')
  if (st.length - 0.05 > declared + 1.8) problems.push(`rings ${(st.length - 0.05 - declared).toFixed(2)} s past its declared length`)
  if (def.side === 'work' && st.balance > -0.5) problems.push('not on the left')
  if (def.side === 'home' && st.balance < 0.5) problems.push('not on the right')
  return { ...st, length: Math.max(0, st.length - 0.05), id, side: def.side, declared, problems }
}

/** Typical arguments for the sounds that take them, so the check hears the loudest version. */
const LOUDEST: Partial<Record<SoundId, SoundParams>> = { mail: { n: 3 }, breachStage: { n: 4 }, offRails: { n: 3 }, heatStage: { n: 4 }, moneyIn: { v: 1 }, ring: { v: 1 }, tierUp: { n: 5 }, promptSpin: { v: 1 } }

async function checkMash(): Promise<Check> {
  // 12 keys a second for 4 seconds, on the home laptop you are looking at.
  const stats = await render(4.5, (g) => {
    for (let i = 0; i < 48; i++) playOn(g, 'key', 'home', 0.05 + i / 12, { n: i })
  }, { listener: { view: 'home' } })
  const each = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map((n) => render(0.2, (g) => playOn(g, 'key', 'home', 0.01, { n }), { listener: { view: 'home' } })))
  const peaks = each.map((s) => s.peak)
  const spread = (Math.max(...peaks) - Math.min(...peaks)) / Math.max(...peaks)
  const ok = stats.rmsDb <= MASH_RMS_MAX_DB && stats.peak <= 0.3 && spread >= 0.1 && !stats.clipped
  return { name: 'Key mash', short: `${stats.rmsDb.toFixed(1)} dB RMS`, detail: `12 keys/s for 4 s: RMS ${stats.rmsDb.toFixed(1)} dB (max ${MASH_RMS_MAX_DB}), peak ${stats.peakDb.toFixed(1)} dB, key-to-key spread ${(spread * 100).toFixed(0)}%`, ok, stats }
}

async function checkStack(): Promise<Check[]> {
  // The worst second of the game: everything at once, on top of the loudest music, with the ring going.
  const worst = (g: Graph, ctx: OfflineAudioContext) => {
    const t = 0.1
    const all: [SoundId, Side, SoundParams?][] = [
      ['tierUp', 'center', { n: 5 }], ['breachStage', 'work', { n: 4 }], ['offRails', 'home', { n: 3 }], ['calledOn', 'work'], ['compromise', 'work'],
      ['usageLimit', 'home'], ['decisionWrong', 'home'], ['heatStage', 'home', { n: 4 }], ['fired', 'center'], ['knock', 'center'], ['moneyIn', 'center', { v: 1 }],
      ['mail', 'work', { n: 3 }], ['ring', 'work', { v: 1 }], ['permission', 'home'], ['agentStop', 'home', { n: 0 }], ['agentStop', 'home', { n: 1 }], ['agentStop', 'home', { n: 2 }], ['agentStop', 'home', { n: 3 }],
    ]
    for (const [id, side, p] of all) playOn(g, id, side, t, p)
    renderMusic(g, ctx, 1, 0.1, 2)
  }
  const pre = await render(3.5, worst, { preLimiter: true })
  const post = await render(3.5, worst)
  return [
    { name: 'Stack, raw', short: `peak ${signedDb(pre.peakDb)}`, detail: `18 stings at once over the loudest music: peak ${pre.peakDb.toFixed(1)} dB (the limiter's job)`, ok: true, stats: pre },
    { name: 'Stack, limited', short: post.clipped ? 'CLIPS' : `peak ${signedDb(post.peakDb)}`, detail: `peak ${post.peakDb.toFixed(1)} dB, ${post.clipped ? 'CLIPS' : 'never reaches full scale'}`, ok: !post.clipped && post.peak < 0.995, stats: post },
  ]
}

/** Schedule `bars` bars of music at a fixed intensity. */
function renderMusic(g: Graph, ctx: BaseAudioContext, intensity: number, t0: number, bars: number, lift = 0, evening = false): void {
  const p = musicParams({ phase: 'day', urgency: intensity, dayFrac: 0.5, evening, bedtimeIn: 300, tier: 2 }, intensity, lift, null)
  const sd = stepSec(p)
  const out = { ctx, dest: g.music }
  for (let bar = 0; bar < bars; bar++)
    for (let step = 0; step < 16; step++) {
      const t = t0 + (bar * 16 + step) * sd + (step % 2 ? p.swing * sd : 0)
      for (const n of stepNotes(step, bar, p)) playNote(out, n, t, sd, p)
    }
}

async function checkMusic(): Promise<Check[]> {
  const cases: [string, number, number, boolean][] = [['calm', 0, 0, false], ['busy', 0.5, 0, false], ['on fire', 1, 0, false], ['lift', 0.3, 1, false], ['evening', 0.2, 0, true]]
  return Promise.all(
    cases.map(async ([name, x, lift, evening]) => {
      const stats = await render(8, (g, ctx) => renderMusic(g, ctx, x, 0.05, 4, lift, evening), { preLimiter: true })
      return {
        name: `Music, ${name}`,
        short: `${stats.rmsDb.toFixed(1)} dB RMS`,
        detail: `4 bars: peak ${stats.peakDb.toFixed(1)} dB (max ${db(MUSIC_PEAK_MAX).toFixed(1)}), RMS ${stats.rmsDb.toFixed(1)} dB (max ${MUSIC_RMS_MAX_DB})`,
        ok: stats.peak <= MUSIC_PEAK_MAX && stats.rmsDb <= MUSIC_RMS_MAX_DB,
        stats,
      }
    }),
  )
}

async function checkMuffle(): Promise<Check[]> {
  // A new email on the work laptop, heard while looking at it, at the other laptop, and from the hallway.
  const hear = (l: Partial<Listener>) => render(1.2, (g) => playOn(g, 'mail', 'work', 0.05, { n: 2 }), { listener: l, preLimiter: true })
  const [open, other, hall] = await Promise.all([hear({ view: 'work' }), hear({ view: 'home' }), hear({ view: 'hallway', hallway: 1 })])
  const o = other.rmsDb - open.rmsDb
  const h = hall.rmsDb - open.rmsDb
  return [
    { name: 'Other laptop', short: `${signedDb(o)}`, detail: `work mail while looking at home: ${o.toFixed(1)} dB (a little muffled, still clear: -9..-1)`, ok: o >= -9 && o <= -1, stats: other },
    { name: 'From the hallway', short: `${signedDb(h)}`, detail: `work mail from the hallway: ${h.toFixed(1)} dB (heavily muffled: below -12)`, ok: h < -12, stats: hall },
  ]
}

/** Render and measure every sound and the stress cases. Takes a second or two. */
export async function runAudioChecks(): Promise<AudioReport> {
  const t0 = performance.now()
  const sounds: SoundCheck[] = []
  for (const id of SOUND_IDS) sounds.push(await checkSound(id, LOUDEST[id]))
  const checks = [await checkMash(), ...(await checkStack()), ...(await checkMusic()), ...(await checkMuffle())]
  return { ok: sounds.every((s) => s.problems.length === 0) && checks.every((c) => c.ok), sounds, checks, ms: Math.round(performance.now() - t0) }
}
