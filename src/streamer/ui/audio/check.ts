// The offline level check. Nobody building this can hear it, so every cue, a sample of Gacha Gamblor's sounds, all of Big
// Cheese's and a whole climb of it, the bed and the warning are rendered with an OfflineAudioContext through the engine's
// own graph and measured: peak, loudness, length, and whether anything clips when the loudest moments land at once. The
// sound bench (?game=streamer&only=ui-audio) runs it, and scripts call window.streamerAudioCheck().
import { musicParams, playNote, stepNotes, stepSec } from '../../../ui/audio/music'
import { leveled } from '../../../ui/audio/synth'
import type { Out } from '../../../ui/audio/synth'
import { TIERS } from '../../builds'
import { BIG_WIN_SEC } from '../../gacha/bigwin'
import { bigWinScore } from '../../gacha/bigwinSound'
import { launchScore } from '../../launch/sound'
import { launch } from '../../launch/timing'
import { win as winScore } from '../../deadwatch/ending/score'
import { OFFICE_DAY, opensOn } from '../../deadwatch/days'
import { createDeadwatch } from '../../deadwatch/engine'
import type { DeadwatchEvent } from '../../deadwatch/engine'
import { DEADWATCH_LEVEL, createSound } from '../../deadwatch/sound'
import * as gacha from '../../gacha/sound'
import * as cheese from '../../roll/listen'
import { fixtureState } from '../../sim/fixtures'
import { bedOf } from './cues'
import type { Cue } from './cues'
import { buildGraph, playOn, ROOM_LEVEL, startRoom } from './engine'
import type { Graph } from './engine'
import { HAPPENING_SOUNDS } from './happenings'
import { CUE_IDS, CUES } from './sounds'
import { weighed } from './weighed'

const RATE = 44100
/** One sound alone stays under the limiter's threshold (-6 dB): the limiter is for stacks. */
export const SOLO_PEAK_MAX = 0.52
/** A climb of the bot with a slip, a drop and the well in it. */
const CLIMB = 9
/** A sound quieter than this is probably broken. */
export const SOLO_PEAK_MIN = 0.04
/** The bed sits under the cues. */
export const MUSIC_PEAK_MAX = 0.22
/** The studio's air is felt, not heard. */
export const ROOM_RMS_MAX_DB = -42

export interface Stats {
  peak: number
  peakDb: number
  rmsDb: number
  /** How loud it is to an ear, all of it and its loudest third of a second (`weighed`). */
  heardDb: number
  loudDb: number
  /** Seconds until the last sample above -60 dB. */
  length: number
  clipped: boolean
}

export interface Row extends Stats {
  name: string
  group: 'cue' | 'game' | 'bed' | 'stack'
  problems: string[]
}

const db = (x: number): number => (x <= 1e-9 ? -180 : 20 * Math.log10(x))

export function measure(buf: AudioBuffer): Stats {
  const l = buf.getChannelData(0)
  const r = buf.numberOfChannels > 1 ? buf.getChannelData(1) : l
  const [wl, wr] = [weighed(l, buf.sampleRate), weighed(r, buf.sampleRate)]
  let peak = 0
  let sum = 0
  let heard = 0
  let last = 0
  const third = Math.round(buf.sampleRate / 3)
  let part = 0
  let loud = 0
  for (let i = 0; i < l.length; i++) {
    const m = Math.max(Math.abs(l[i]!), Math.abs(r[i]!))
    if (m > peak) peak = m
    if (m > 0.001) last = i
    sum += (l[i]! * l[i]! + r[i]! * r[i]!) / 2
    const here = (wl[i]! * wl[i]! + wr[i]! * wr[i]!) / 2
    heard += here
    part += here
    if (i % third === third - 1) {
      loud = Math.max(loud, part / third)
      part = 0
    }
  }
  const span = Math.max(1, last)
  const rms = (of: number): number => db(Math.sqrt(of / span))
  return { peak, peakDb: db(peak), rmsDb: rms(sum), heardDb: rms(heard), loudDb: db(Math.sqrt(loud)), length: last / buf.sampleRate, clipped: peak >= 0.999 }
}

async function render(sec: number, draw: (g: Graph) => void): Promise<Stats> {
  const ctx = new OfflineAudioContext(2, Math.ceil(sec * RATE), RATE)
  const g = buildGraph(ctx)
  draw(g)
  return measure(await ctx.startRendering())
}

function soloProblems(s: Stats): string[] {
  const out: string[] = []
  if (s.peak > SOLO_PEAK_MAX) out.push(`peak ${s.peak.toFixed(2)} is over ${SOLO_PEAK_MAX}: the limiter squashes it`)
  if (s.peak < SOLO_PEAK_MIN) out.push(`peak ${s.peak.toFixed(3)} is under ${SOLO_PEAK_MIN}: too quiet to hear`)
  if (s.clipped) out.push('clips')
  return out
}

const gameOut = (g: Graph): Out => ({ ctx: g.ctx, dest: g.games })

const MIDDLE = { x: 11.5, y: 1.2, z: 6 }

/** Gacha Gamblor's sounds and Deadwatch's as their windows play them, through the games bus. */
export const GAME_SAMPLES: { name: string; sec: number; play: (o: Out, t: number) => void }[] = [
  { name: 'Gacha: coin and lever', sec: 0.6, play: (o, t) => gacha.coin(o, t, false) },
  { name: 'Gacha: a handful (x10)', sec: 0.8, play: (o, t) => gacha.coin(o, t, true) },
  {
    name: 'Gacha: a ball down the pegs',
    sec: 1.4,
    play: (o, t) => {
      for (let row = 0; row < 8; row++) gacha.peg(o, t + row * 0.11, row, (row % 3) * 0.3 - 0.3)
      gacha.landing(o, t + 0.95, 'common', 0)
    },
  },
  { name: 'Gacha: epic', sec: 1.2, play: (o, t) => gacha.landing(o, t, 'epic', 0) },
  { name: 'Gacha: legendary', sec: 1.8, play: (o, t) => gacha.landing(o, t, 'legendary', 0) },
  { name: 'Gacha: jackpot', sec: 3.6, play: (o, t) => gacha.landing(o, t, 'jackpot', 0) },
  { name: 'Gacha: near miss', sec: 1.4, play: (o, t) => gacha.nearMiss(o, t, 0) },
  { name: 'Gacha: he says a side', sec: 0.5, play: (o, t) => gacha.called(o, t, -1) },
  { name: 'Gacha: called right, the first', sec: 1.2, play: (o, t) => gacha.right(o, t, 1) },
  { name: 'Gacha: called right, nine in a row', sec: 1.4, play: (o, t) => gacha.right(o, t, 9) },
  { name: 'Gacha: called wrong, and nine are gone', sec: 1.8, play: (o, t) => gacha.wrong(o, t, 9) },
  { name: 'Gacha: he puts sunglasses on', sec: 1.1, play: gacha.shades },
  { name: 'Gacha: he turns round', sec: 0.5, play: gacha.turns },
  { name: 'Gacha: his heart', sec: 0.6, play: gacha.heart },
  { name: 'Gacha: the shutter', sec: 1.6, play: (o, t) => gacha.shutter(o, t, 0.35) },
  { name: 'Gacha: he walks into it', sec: 0.6, play: gacha.thud },
  { name: 'Gacha: it goes up again', sec: 1.6, play: (o, t) => gacha.reopens(o, t, 0.5) },
  ...(
    [
      ['a pistol shot', 1, [{ type: 'shot', gun: 'pistol', from: MIDDLE, hits: [] }]],
      ["the office's flaps, the bell and the sigh", 3.4, [{ type: 'board', text: 'C47', ding: true }]],
      ['one is hit before his turn', 1, [{ type: 'filed', id: 0, done: false, at: MIDDLE }]],
      ['somebody jumps the queue', 1.8, [{ type: 'sly', what: 'seen' }]],
      ['they clap', 2.4, [{ type: 'sly', what: 'caught' }]],
      ['lunch is over', 2.6, [{ type: 'lunch' }]],
      ['the next ones come in', 3.4, [{ type: 'cleared', round: 1 }]],
    ] as [name: string, sec: number, events: DeadwatchEvent[]][]
  ).map(([name, sec, events]) => ({
    ...{ name: `Deadwatch: ${name}`, sec },
    play: (o: Out) => createSound(() => o).play(events, createDeadwatch({ seed: 1, opens: opensOn(OFFICE_DAY) })),
  })),
]

/** The bed's score for `bars` bars, as live: calm off stream, or a stream at an interest and a time of day. */
function drawMusic(g: Graph, interest: number, sec: number, phase: 'offline' | 'live', bars: number): number {
  const s = fixtureState('midRun')
  s.clock.phase = phase
  s.clock.sec = sec
  s.audience.interest = interest
  const bed = bedOf(s)
  const p = musicParams(bed.music, bed.energy, 0, null)
  const sd = stepSec(p)
  const out: Out = { ctx: g.ctx, dest: g.music }
  for (let bar = 0; bar < bars; bar++)
    for (let step = 0; step < 16; step++) {
      const t = 0.05 + (bar * 16 + step) * sd + (step % 2 ? p.swing * sd : 0)
      for (const n of stepNotes(step, bar, p)) playNote(out, n, t, sd, p)
    }
  return bars * 16 * sd + 1
}

export interface AudioReport {
  ok: boolean
  rows: Row[]
  ms: number
}

/** Render and measure everything. Takes a few seconds. */
export async function runAudioCheck(): Promise<AudioReport> {
  const t0 = performance.now()
  const rows: Row[] = []
  const cues = CUE_IDS.flatMap((id): Cue[] =>
    id === 'title' ? TIERS.slice(1).map((t) => ({ id, n: t.tier })) : id === 'happening' ? HAPPENING_SOUNDS.map((_, n) => ({ id, n })) : [{ id, n: id === 'countdown' ? 14 : 3, v: 1 }],
  )
  for (const c of cues) {
    const st = await render(4.5, (g) => playOn(g, c, 0.05))
    // ONESHOT is a show of its own, as loud as the others.
    const show = c.id === 'oneshot'
    const problems = !show ? soloProblems(st) : st.clipped ? ['clips'] : []
    const name = c.id === 'title' ? `Title: ${TIERS[c.n!]!.title}` : c.id === 'happening' ? `Today: ${HAPPENING_SOUNDS[c.n!]}` : CUES[c.id].label
    rows.push({ name, group: show ? 'stack' : 'cue', ...st, problems })
  }
  for (const smp of GAME_SAMPLES) {
    const st = await render(smp.sec + 0.6, (g) => smp.play(gameOut(g), 0.05))
    rows.push({ name: smp.name, group: 'game', ...st, problems: soloProblems(st) })
  }
  for (const one of cheese.singles()) {
    const st = await render(4, (g) => one.play(gameOut(g), 0.05))
    rows.push({ name: `Cheese: ${one.name}`, group: 'game', ...st, problems: soloProblems(st) })
  }
  for (const [name, interest, sec, phase] of [
    ['Bed: off stream, calm', 50, 0, 'offline'],
    ['Bed: a slow stream, noon', 30, 20, 'live'],
    ['Bed: a hyped stream, 9 PM', 92, 270, 'live'],
  ] as const) {
    let len = 0
    const st = await render(12, (g) => (len = drawMusic(g, interest, sec, phase, 3)))
    const loud = st.peak > MUSIC_PEAK_MAX
    const problems = loud ? [`peak ${st.peak.toFixed(2)} is over ${MUSIC_PEAK_MAX}: it fights the cues`] : []
    rows.push({ name, group: 'bed', ...st, length: Math.min(st.length, len), problems })
  }
  {
    const st = await render(3, (g) => {
      startRoom(g)
      g.room.gain.value = ROOM_LEVEL
    })
    const loud = st.rmsDb > ROOM_RMS_MAX_DB
    const problems = loud ? [`air at ${st.rmsDb.toFixed(1)} dB RMS is over ${ROOM_RMS_MAX_DB}`] : []
    rows.push({ name: "Bed: the studio's air", group: 'bed', ...st, problems })
  }
  {
    // The loudest moment the game can make: a jackpot lands as a donation, a sub and a new build's title arrive, over the bed.
    const st = await render(5, (g) => {
      gacha.landing(gameOut(g), 0.05, 'jackpot', 0)
      for (const id of ['donation', 'sub', 'title', 'toast'] as const) playOn(g, { id, n: 3 }, 0.05)
      drawMusic(g, 95, 300, 'live', 2)
    })
    const problems = st.clipped ? ['clips'] : []
    rows.push({ name: 'Stack: jackpot, donation, sub, title, toast, bed', group: 'stack', ...st, problems })
  }
  const tune = await render(75, (g) => cheese.tune(gameOut(g), 0.05))
  rows.push({ name: "Cheese: the climb's tune", group: 'bed', ...tune, problems: [] })
  const climb = await render(110, (g) => cheese.climb(gameOut(g), 0.05, { seed: CLIMB }))
  rows.push({ name: 'Stack: a climb of Big Cheese', group: 'stack', ...climb, problems: climb.clipped ? ['clips'] : [] })
  // A whole band. Publishing is the loudest of them, all through and at its loudest.
  const match = await render(17, (g) => {
    for (const n of winScore()) n.play(leveled(gameOut(g), DEADWATCH_LEVEL), 0.05 + n.at)
  })
  rows.push({ name: 'Stack: a match of Deadwatch won', group: 'stack', ...match, problems: match.clipped ? ['clips'] : [] })
  for (const slot of ['legendary', 'jackpot'] as const) {
    const st = await render(BIG_WIN_SEC + 1, (g) => {
      for (const b of bigWinScore({ slot, id: 1 })) b.play(gameOut(g), 0.05 + b.t)
    })
    rows.push({ name: `Stack: Gacha's big win, ${slot}`, group: 'stack', ...st, problems: st.clipped ? ['clips'] : [] })
  }
  // Of the show only its end, from where it comes down: that is the loudest of it, and all 52 seconds in one took minutes.
  const show = await render(launch.end - launch.slam + 1, (g) => {
    for (const b of launchScore()) if (b.t >= launch.slam) b.play(gameOut(g), 0.05 + b.t - launch.slam)
  })
  const others = rows.filter((r) => r.group === 'stack')
  const problems = [
    show.clipped && 'clips',
    ...others.map((r) => (show.loudDb <= r.loudDb || show.heardDb <= r.heardDb) && `is no louder than ${r.name}`),
  ].filter((x): x is string => !!x)
  rows.push({ name: 'Stack: he publishes', group: 'stack', ...show, problems })
  return { ok: rows.every((r) => r.problems.length === 0), rows, ms: Math.round(performance.now() - t0) }
}
