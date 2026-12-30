import { leveled } from '../../../ui/audio/synth'
import { DEADWATCH_LEVEL } from '../../deadwatch/sound'
import { win } from '../../deadwatch/ending/score'
import * as gacha from '../../gacha/sound'
import { climb } from '../../roll/listen'
import { measure, SOLO_PEAK_MAX, type Stats } from '../../ui/audio/check'
import { buildGraph, type Graph } from '../../ui/audio/engine'
import { GAMES } from '../games'
import { FLOOR_IDS, thunkOn } from './floors'
import { mixer, VOICES } from './mixer'
import { scene } from './scenes'
import { weight } from './shelf'
import { SOUND_IDS, sound } from './sounds'
import { TOUR } from './tour'

// How loud everything is, beside the loudest of the desk's other games: rendered through the desk's own graph and measured as an
// ear would weigh it. The board shows it, and noise.check.mjs prints it and writes the files.

const RATE = 44100
export type Group = 'desk' | 'tour' | 'real' | 'thunk' | (typeof SOUND_IDS)[number]['group']
export interface Row extends Stats {
  name: string
  group: Group
  /** The most voices at once, where more than one plays. */
  voices?: number
  problems: string[]
}
/** One sound alone lies between these, and a whole chapter never comes as near as this to a jackpot (dB, its loudest third of a second). */
export const QUIET = -46
export const LOUD = -17
/** Seconds after its end in which a chapter has to have fallen silent. */
const REST = 1.6

export interface Job { name: string; group: Group; sec: number; draw(g: Graph): number | void | Promise<number> }
const games = (g: Graph) => ({ ctx: g.ctx, dest: g.games })

export const JOBS: readonly Job[] = [
  ...TOUR.map((c): Job => ({ name: c.title, group: 'tour', sec: c.sec + REST, draw: (g) => scene(games(g), c.ride, (t, s) => (t < c.sec ? c.script(t, s) : null), c.look).voices })),
  { name: 'A minute on the island', group: 'real', sec: 62, draw: async (g) => (await import('./real')).island(games(g), 60).voices },
  { name: 'The island, all keys at once', group: 'real', sec: 92, draw: async (g) => (await import('./real')).island(games(g), 90, 8, true).voices },
  { name: 'Out of the sky', group: 'real', sec: 11, draw: async (g) => (await import('./real')).drop(games(g), 10).voices },
  ...Object.keys(GAMES).map((id): Job => ({ name: id, group: 'real', sec: 47, draw: async (g) => (await (await import('./real')).game(games(g), id, 45)).voices })),
  ...FLOOR_IDS.map((f): Job => ({ name: f, group: 'thunk', sec: 1, draw: (g) => void mixer(games(g)).play(thunkOn(f, 0), 0.05, { kind: 'ground' }) })),
  ...SOUND_IDS.map(({ id, group }): Job => ({ name: id, group, get sec() { return sound(`${group}.${id}`)!.length / RATE + 0.5 }, draw: (g) => void mixer(games(g)).play(sound(`${group}.${id}`)!, 0.05) })),
  { name: "Gacha's jackpot", group: 'desk', sec: 3.6, draw: (g) => gacha.landing(games(g), 0.05, 'jackpot', 0) },
  { name: 'The climb of Big Cheese', group: 'desk', sec: 72, draw: (g) => void climb(games(g), 0.05, { seed: 9 }) },
  { name: 'A match of Deadwatch won', group: 'desk', sec: 17, draw: (g) => { for (const n of win()) n.play(leveled(games(g), DEADWATCH_LEVEL), 0.05 + n.at) } },
]

export async function render(job: Job): Promise<{ buf: AudioBuffer; row: Row }> {
  const ctx = new OfflineAudioContext(2, Math.ceil(job.sec * RATE), RATE)
  const voices = (await job.draw(buildGraph(ctx))) || undefined
  const buf = await ctx.startRendering()
  const m = measure(buf)
  const problems: string[] = []
  if (m.clipped) problems.push('clips')
  const [l, r] = [buf.getChannelData(0), buf.getChannelData(1)]
  let [bad, tail] = [0, 0]
  for (let i = 0; i < l.length; i++) {
    if (!Number.isFinite(l[i] + r[i])) bad++
    if (i > l.length - RATE * 0.05) tail = Math.max(tail, Math.abs(l[i]), Math.abs(r[i]))
  }
  if (bad) problems.push(`${bad} samples are no numbers`)
  const whole = job.group === 'tour' || job.group === 'real'
  if (job.group !== 'desk') {
    if (tail > 0.002) problems.push('rings on')
    if (Math.abs(l[Math.floor(0.05 * RATE)] ?? 0) > 0.02) problems.push('begins with a click')
    if (whole ? m.loudDb > LOUD : m.peak > SOLO_PEAK_MAX) problems.push('too loud')
    if (!whole && m.loudDb < QUIET) problems.push('hardly heard')
    if ((voices ?? 0) > VOICES) problems.push(`${voices} voices`)
  }
  return { buf, row: { ...m, name: job.name, group: job.group, voices, problems } }
}
/** All of it, one after the other; `each` is told every one as it is done. */
export async function noiseCheck(each?: (row: Row, done: number, buf: AudioBuffer) => void, only?: (j: Job) => boolean): Promise<Row[]> {
  const rows: Row[] = []
  const jobs = only ? JOBS.filter(only) : JOBS
  for (const job of jobs) {
    const { row, buf } = await render(job)
    rows.push(row)
    each?.(row, rows.length / jobs.length, buf)
  }
  return rows
}
/** How much of it is there already, and what it weighs. */
export { weight }
