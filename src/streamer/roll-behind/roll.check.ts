// How a run goes for the bot, a beginner and an average player, over many seeds. Run by hand:
//   npx tsx src/streamer/roll/roll.check.ts [--seeds 100] [--secs 90] [--who beginner] [--trace 3] [--bugs cube]
// --trace prints one run of that seed as it goes.
import { BOT, createPlayer } from './bot'
import { LEAPS, STRIPS } from './course'
import { GOAL } from './way'
import { create, step } from './engine'
import { PEOPLE } from './people'
import type { Hands } from './bot'
import { BUG_LIST } from './types'
import type { RollState } from './types'

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const seeds = Number(arg('seeds', '100'))
const secs = Number(arg('secs', '90'))
const trace = arg('trace', '')
const who = arg('who', '')
const bugs = BUG_LIST.filter((b) => arg('bugs', '').split(',').includes(b))
const all: Record<string, Hands> = { bot: BOT, ...PEOPLE }

const play = (hands: Hands, seed: number, each?: (s: RollState) => void): RollState => {
  const s = create({ seed, bugs })
  const p = createPlayer(hands, seed)
  while (s.t < secs * 60 && s.goalAt === null) {
    step(s, p.input(s))
    each?.(s)
  }
  return s
}
const mid = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)

const deg = (a: number): string => ((a * 180) / Math.PI).toFixed(0)
if (trace) {
  play(all[who || 'bot']!, Number(trace), (s) => {
    const loud = s.events.filter((x) => x.t === s.t && !(x.kind === 'thunk' && x.k < 0.9)).map((x) => x.kind)
    if (s.t % 30 !== 0 && !loud.length) return
    const n = (x: number): string => x.toFixed(1).padStart(5)
    const at = `s ${n(s.s)} d ${n(s.d)} y ${n(s.y)} v ${n(s.v)} lean ${deg(s.lean).padStart(4)}`
    console.log(`${(s.t / 60).toFixed(1)}  ${s.mode.padEnd(4)} ${at}  ${STRIPS[s.strip]!.name}  ${loud.join(' ')}`)
  })
} else {
  const jumps = LEAPS.map((l) => `${l.name} ${l.s.toFixed(0)}`).join(', ')
  console.log(`the flag is ${GOAL.toFixed(0)} along the way, ${seeds} runs of ${secs} s; jumps at ${jumps}`)
  /** Each column: its name, and what it says of many runs. */
  const columns: [string, (runs: RollState[]) => string][] = [
    ['flag', (r) => `${((100 * r.filter((s) => s.goalAt !== null).length) / r.length).toFixed(0)}%`],
    ['median s', (r) => mid(r.flatMap((s) => (s.goalAt === null ? [] : [s.goalAt / 60]))).toFixed(1)],
    ['fastest', (r) => Math.min(...r.map((s) => (s.goalAt ?? Infinity) / 60)).toFixed(1)],
    ['falls', (r) => mean(r.map((s) => s.falls.length)).toFixed(1)],
    ['runs with a fall', (r) => `${((100 * r.filter((s) => s.falls.length > 0).length) / r.length).toFixed(0)}%`],
    ['fell in all', (r) => mean(r.map((s) => s.falls.reduce((a, f) => a + f.drop, 0))).toFixed(1)],
    ['furthest', (r) => Math.max(0, ...r.flatMap((s) => s.falls.map((f) => f.drop))).toFixed(1)],
    ['saves', (r) => mean(r.map((s) => s.saves)).toFixed(1)],
    ['thunk jumps', (r) => mean(r.map((s) => s.thunkJumps)).toFixed(1)],
  ]
  console.log(['who'.padEnd(9), ...columns.map(([name]) => name)].join('  '))
  for (const [name, hands] of Object.entries(all)) {
    if (who && who !== name) continue
    const runs = Array.from({ length: seeds }, (_, i) => play(hands, i + 1))
    console.log([name.padEnd(9), ...columns.map(([head, say]) => say(runs).padStart(head.length))].join('  '))
    const where = new Map<string, number>()
    for (const f of runs.flatMap((r) => r.falls)) {
      const k = `${f.kind} ${Math.floor(f.s / 10) * 10}`
      where.set(k, (where.get(k) ?? 0) + 1)
    }
    const most = [...where].sort((a, b) => b[1] - a[1]).slice(0, 8)
    console.log(`           where: ${most.map(([k, c]) => `${k}: ${c}`).join('  ')}`)
  }
}
