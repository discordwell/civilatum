// tsx src/streamer/world/isle/lines/lines.check.ts [exit|trail] [seeds] [hand] : people ride a line until the last chord. How many tries, how long, where they come off it.
// LOUD=1 says what happens in each run, LAST=1 also the last seconds before each fall and before he hangs somewhere; COST=1 what a tick of it costs; MAX= seconds they have; FIRST= the first seed; TAPE=file the last run, for the page: its state at the beginning and the keys.
import { writeFileSync } from 'node:fs'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { GOALS } from './goals'
import { hand, HANDS, type Hand } from './hands'
import { lineOf, linesOf } from './index'
import { stepLine } from './rules'

const w = buildNow(MAPS.island!)
const only = process.argv[2] ?? 'exit', seeds = Number(process.argv[3] ?? 20)
const most = Number(process.env.MAX ?? 600), first = Number(process.env.FIRST ?? 1)
/** Ticks after a fall in which he finds the way back up; then he stands before it. */
const FINDS = 15 * 60
const def = linesOf(w).find((l) => l.id === only)!
const plan = GOALS[only]!
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / (a.length || 1)
const names = plan.names
const whos = (process.argv[4]?.split(',') ?? Object.keys(HANDS)) as Hand[]
console.log(`${def.id}: ${def.pieces.length} pieces`)
/** Where he is, in the map and in what carries him or drives beside him; and what he does. */
function row(s: State, text: string): string {
  const r = s.ride, cart = s.cast['trail.train'] as { v: number; f: { o: readonly number[]; x: readonly number[] }[] } | undefined, wagon = cart?.f[3]
  const m = only === 'trail' ? (wagon ? { at: wagon.o, yaw: Math.atan2(-wagon.x[2]!, wagon.x[0]!), v: cart!.v } : null) : (s.cast.family ?? null) as { at: readonly number[]; yaw: number; v: number } | null, [c, n] = m ? [Math.cos(m.yaw), Math.sin(m.yaw)] : [1, 0]
  const [x, z] = m ? [r.at[0] - m.at[0]!, r.at[2] - m.at[2]!] : [0, 0], side = r.kind === 'wheel' ? r.side : 0
  return `  ${r.at.map((v) => v.toFixed(1)).join(' ')} yaw ${r.yaw.toFixed(1)} v ${r.v.toFixed(1)} side ${side.toFixed(1)} ${r.air ? 'air' : '   '} ${s.fall?.kind ?? ''} ${text} ${s.rail?.id ?? ''} | on wheels ${m ? `${(x * c - z * n).toFixed(1)} ${(x * n + z * c).toFixed(1)} v ${m.v.toFixed(1)}` : ''}`
}
/** On a tape he runs beside himself as he was in the run before. */
let kept: { best: string; took: number } | null = null
for (const who of whos) {
  const falls = def.pieces.map(() => 0)
  const [times, clean, downs, whole, sizes]: number[][] = [[], [], [], [], []]
  let there = 0
  for (let seed = first; seed < first + seeds; seed++) {
    let s: State = create(w, { seed, ride: 'wheel', at: plan.start })
    s.ride.v = 3
    // The clock of the place is not the same for everybody.
    for (let i = 0; i < (seed * 977) % 2400; i++) step(w, s)
    Object.assign(s.ride, { at: plan.start.at, yaw: plan.start.yaw, v: 3 })
    // As the page gets it: what a number loses on the way is lost here too.
    if (process.env.TAPE) s = JSON.parse(JSON.stringify(s))
    const me = hand(who, seed, (st) => plan.goal(st, w))
    const from = s.tick
    let [was, down, tick, put] = [0, 0, 0, 0]
    const log: string[] = [], rows: string[] = []
    const tape: { state: string; keys: [number, string][]; snaps: string[] } = { state: JSON.stringify(s), keys: [], snaps: [] }
    for (; s.tick < from + most * 60;) {
      const key = me(s)
      const text = `${key.drive === 1 ? 'w' : key.drive === -1 ? 's' : ''}${key.lean === -1 ? 'a' : key.lean === 1 ? 'd' : ''}${key.jump ? ' ' : ''}`
      if (tape.keys.at(-1)?.[1] === text) tape.keys.at(-1)![0]++
      else tape.keys.push([1, text])
      step(w, s, key)
      if (process.env.TAPE && (s.tick - from) % 30 === 0) tape.snaps.push(JSON.stringify(s))
      const l = lineOf(s, def.id)
      if (!l) continue
      if (process.env.TAPE && kept && !l.best) Object.assign(l, kept)
      if (process.env.LAST && s.tick % 5 === 0) rows.push(row(s, text)), rows.length > 150 && rows.shift()
      if (l.got !== was && process.env.LOUD) log.push(`${((s.tick - from) / 60).toFixed(1)} ${l.got ? `+${names[l.got - 1]}` : 'sleeps'}`)
      if (l.off && l.off !== tick) {
        tick = l.off
        falls[l.got - 1]!++
        down++
        if (process.env.LAST) console.log(`${who} ${seed} after ${names[l.got - 1]}\n${rows.slice(-48).join('\n')}`)
        if (process.env.LOUD) log.push(`${((s.tick - from) / 60).toFixed(1)} DEAD after ${names[l.got - 1]} at ${s.ride.at.map((v) => v.toFixed(1)).join(',')}`)
      }
      // On nothing of it for ten seconds, and not on the ground either: where does he hang?
      if (!l.off && l.got && !l.won && l.away === 600 && process.env.LOUD) log.push(`${((s.tick - from) / 60).toFixed(1)} HANGS at ${s.ride.at.map((v) => v.toFixed(1)).join(',')} ${s.ride.kind} ${s.fall?.kind ?? ''} ${s.rail?.id ?? ''}`)
      if (process.env.LAST && l.got && !l.off && !l.won && (l.away === 600 || s.tick - l.came === 3600)) console.log(`${who} ${seed} hangs\n${rows.join('\n')}`)
      // And a minute without a bar more or an end to it: who does not do what?
      if (l.got && !l.off && !l.won && s.tick - l.came === 3600 && process.env.LOUD) log.push(`${((s.tick - from) / 60).toFixed(1)} WAITS on ${l.on} at ${s.ride.at.map((v) => v.toFixed(1)).join(',')} ${JSON.stringify(s.cast.family ?? null)}`)
      was = l.got
      // How somebody finds the way back up is not what is counted here: after so long he has.
      // Not while somebody else has him: whoever comes down from the sky comes down first.
      put = l.off ? Math.max(put, l.off) : 0
      if (l.off && s.tick >= put + FINDS && !s.held && s.fall?.kind !== 'drop') Object.assign(s.ride, { ...plan.back(l.got), v: 0, side: 0, air: 0 }), (s.fall = s.rail = null), (put = s.tick)
      if (l.won) {
        there++
        times.push((l.won - from) / 60)
        clean.push((l.won - l.since) / 60)
        whole.push(l.tries)
        sizes.push(l.best.length)
        kept = { best: l.best, took: l.took }
        if (process.env.TAPE) for (let i = 0; i < 480; i++) step(w, s), (s.tick - from) % 30 || tape.snaps.push(JSON.stringify(s)), (tape.keys.at(-1)![1] === '' ? tape.keys.at(-1)![0]++ : tape.keys.push([1, '']))
        break
      }
    }
    downs.push(down)
    if (process.env.TAPE) writeFileSync(process.env.TAPE, JSON.stringify(tape))
    if (process.env.LOUD) console.log(`  ${who} ${seed}: ${log.join(' | ')}`)
  }
  const all = falls.reduce((a, b) => a + b, 0)
  console.log(`${who.padEnd(9)} there ${there}/${seeds}, in ${mean(times).toFixed(0)} s (${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)}), the run that did it ${mean(clean).toFixed(0)} s (best ${Math.min(...clean).toFixed(0)}), from the first piece ${mean(whole).toFixed(1)} times, on the ground ${mean(downs).toFixed(1)} times, kept in ${mean(sizes).toFixed(0)} letters; comes off: ${falls.map((n, i) => `${names[i]} ${all ? Math.round((n / all) * 100) : 0}%`).join(', ')}`)
}
if (process.env.COST) {
  const s = create(w, { seed: 1, ride: 'wheel', at: plan.start })
  const me = hand('good', 1, (st) => plan.goal(st, w))
  let [ms, n] = [0, 0]
  for (let i = 0; i < 3000; i++) {
    step(w, s, me(s))
    const l = lineOf(s, def.id)
    if (!l?.got) continue
    const copy = structuredClone(l), real = s.moments.length, t = performance.now()
    stepLine(def, copy, s, w)
    ms += performance.now() - t
    n++
    s.moments.length = Math.min(s.moments.length, real)
  }
  console.log(`a tick of it: ${(ms / n).toFixed(4)} ms, over ${n} ticks`)
}
