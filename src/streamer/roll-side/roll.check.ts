// By hand: `tsx src/streamer/roll/roll.check.ts [seeds] [trace who seed]`. A hundred runs each of the bot, a beginner and
// an average player: do they reach the flag in 90 seconds, how often do they fall, and how far.
import { botInput } from './bot'
import { placeAt } from './course'
import { create, step } from './engine'
import { PEOPLE, person } from './people'
import type { RollInput, RollState } from './types'

const LIMIT = 90
type Who = 'bot' | keyof typeof PEOPLE
const hands = (who: Who, seed: number): ((s: RollState) => RollInput) =>
  who === 'bot' ? botInput : person(PEOPLE[who], seed)

function run(
  who: Who,
  seed: number,
  each?: (s: RollState, i: RollInput) => void,
  fell?: (s: RollState) => void,
): RollState {
  const s = create({ seed })
  const play = hands(who, seed)
  while (s.t < LIMIT && s.goalAt === null) {
    const i = play(s)
    each?.(s, i)
    const up = s.phase === 'ride'
    for (const m of step(s, i))
      if (each && m.kind !== 'gap')
        console.log(`      ${m.t.toFixed(2)} ${m.kind} ${m.size.toFixed(2)} weight ${m.weight}`)
    if (up && s.phase === 'fall') fell?.(s)
  }
  return s
}

const [, , a, who, seed] = process.argv
if (a === 'trace') {
  let n = 0
  const s = run(who as Who, Number(seed), (q, i) => {
    if (n++ % 12) return
    const p = placeAt(q.s)
    const at = `shelf ${p.shelf}${p.bend ? '~' : ''} at ${(q.s % 30.03).toFixed(1)} y ${q.y.toFixed(1)}`
    const how = `u ${q.u.toFixed(1)} lean ${q.lean.toFixed(2)} ${q.ground ? '' : 'air'}`
    console.log(`${q.t.toFixed(2)} ${q.phase} ${at} ${how} key ${i.move}${i.jump ? ' space' : ''}`)
  })
  console.log(s.goalAt, s.falls, s.saves)
} else {
  const seeds = Number(a ?? 100)
  const mid = (x: number[]): number => [...x].sort((p, q) => p - q)[Math.floor(x.length / 2)] ?? NaN
  console.log(
    'who       flag in 90 s  median   fastest  falls a run  fell once  lost a fall  furthest  saves  thunk jumps',
  )
  const where = new Map<string, number>()
  for (const w of ['beginner', 'average', 'bot'] as const) {
    const all = Array.from({ length: seeds }, (_, i) =>
      run(w, i + 1, undefined, (s) => {
        const k = `${placeAt(s.s).shelf}:${3 * Math.round((s.s % 30.03) / 3)}`
        where.set(k, (where.get(k) ?? 0) + 1)
      }),
    )
    const won = all.filter((s) => s.goalAt !== null)
    const sum = (f: (s: RollState) => number): number => all.reduce((n, s) => n + f(s), 0)
    const falls = sum((s) => s.falls)
    console.log(
      [
        w.padEnd(9),
        `${Math.round((100 * won.length) / seeds)}%`.padStart(8),
        `${mid(won.map((s) => s.goalAt!)).toFixed(0)} s`.padStart(11),
        `${Math.min(...won.map((s) => s.goalAt!)).toFixed(0)} s`.padStart(9),
        (falls / seeds).toFixed(1).padStart(10),
        `${Math.round((100 * all.filter((s) => s.falls > 0).length) / seeds)}%`.padStart(11),
        (sum((s) => s.fell) / Math.max(1, falls)).toFixed(1).padStart(11),
        Math.max(...all.map((s) => s.furthest))
          .toFixed(1)
          .padStart(10),
        (sum((s) => s.saves) / seeds).toFixed(1).padStart(7),
        (sum((s) => s.thunkJumps) / seeds).toFixed(1).padStart(9),
      ].join('  '),
    )
    if (process.argv[3] === 'where')
      console.log(
        '          falls at shelf:metre',
        JSON.stringify(Object.fromEntries([...where].sort((p, q) => q[1] - p[1]).slice(0, 14))),
      )
    where.clear()
    const stuck = all
      .filter((s) => s.goalAt === null)
      .map((s) => {
        const p = placeAt(s.s)
        return `${p.shelf}:${Math.round(s.s % 30.03)}`
      })
    if (stuck.length) console.log('          not there, at shelf:metre', stuck.slice(0, 20).join(' '))
  }
}
