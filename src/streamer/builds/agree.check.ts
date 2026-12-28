// The check that the picture and the count agree, at a size for a verifier: every bug on every car prototype it can
// occur in, over many seeds, every tick. Prints every tick where they disagree, then a summary. The test suite runs a small
// slice of it (builds.test.ts).
//
//   npx tsx src/streamer/builds/agree.check.ts [--tiers 1-5] [--seeds 1-8] [--secs 40] [--sets single,all,half,wild]
//                                              [--bugs cloudsFall,...] [--size 590x400] [--cover x,y,w,h] [--quiet]
//
// --size is the window the playtests are drawn in, which the engine reckons in too. --cover puts the facecam over the
// picture, in that window's pixels (the desk's cam corner at 590x400 is 362,0,228,200).
// Sets: each bug alone, every bug of the build at once, two halves, and every bug under a wild driver. --bugs keeps the
// playtests with one of those bugs and reports only those. --quiet prints the summary only. Exit code 1 when any tick
// disagrees, but for the one-tick rule (agree.ts): a disagreement on one tick alone, on which B gives the answer the
// picture supports, is listed and passes.
import { BUGS } from './bugs'
import { casesFor, checkCase, type CaseSet, type Disagreement, type Excused } from './agree'
import { buildOfTier } from './ladder'
import type { BugId, Tier } from './types'

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const range = (spec: string): number[] =>
  spec.split(',').flatMap((part) => {
    const [a, b] = part.split('-').map(Number)
    return b === undefined ? [a!] : Array.from({ length: b - a! + 1 }, (_, i) => a! + i)
  })

const tiers = range(arg('tiers', '1-5')) as Tier[]
const seeds = range(arg('seeds', '1-8'))
const secs = Number(arg('secs', '40'))
const only = arg('bugs', '')
const quiet = process.argv.includes('--quiet')
const [w, h] = arg('size', '590x400').split('x').map(Number)
const wanted = only ? new Set(only.split(',') as BugId[]) : null

const sets = arg('sets', 'single,all,half,wild').split(',') as CaseSet[]
const [cx, cy, cw, ch] = arg('cover', '').split(',').map(Number)
const cover = cw! > 0 && ch! > 0 ? { x: cx!, y: cy!, w: cw!, h: ch! } : undefined
const cases = casesFor(tiers, seeds, sets)
  .filter((c) => !wanted || c.bugs.some((b) => wanted.has(b)))
  .map((c) => ({ ...c, cover }))
const rows: Disagreement[] = []
const excused: Excused[] = []
let ticks = 0
const started = Date.now()
for (const [i, c] of cases.entries()) {
  ticks += checkCase(c, secs, (d) => {
    if (wanted && !wanted.has(d.bug)) return
    rows.push(d)
    if (!quiet) {
      const what = d.kind === 'drawn' ? 'drawn, not counted' : 'counted, not drawn'
      const set = (d.bugs.length === 1 ? d.bugs[0] : `${d.bugs.length} bugs`) + (d.driver === 'wild' ? ', wild driver' : '')
      console.log(`${buildOfTier(d.tier).title} seed ${d.seed} [${set}] tick ${d.tick} t ${d.t} drive ${d.drive}: ${d.bug} ${what} (${d.why})`)
    }
  }, {
    size: { w: w!, h: h! },
    excused: (d) => {
      if (wanted && !wanted.has(d.bug)) return
      excused.push(d)
      if (!quiet) {
        const what = d.kind === 'drawn' ? 'drawn, not counted' : 'counted, not drawn'
        console.log(`  one tick, B right: ${buildOfTier(d.tier).title} seed ${d.seed} tick ${d.tick} t ${d.t}: ${d.bug} ${what} (${d.why}); ${d.b}`)
      }
    },
  })
  if (quiet && (i + 1) % 20 === 0) console.error(`${i + 1}/${cases.length} playtests, ${ticks} ticks, ${rows.length} disagreeing`)
}

// The summary: per build, bug and direction, the ticks and how many separate stretches they make.
const groups = new Map<string, { n: number; spans: number; last: string; longest: number; start: number; at: string }>()
for (const d of rows) {
  const key = `${buildOfTier(d.tier).title} | ${d.bug} | ${d.kind}`
  const run = `${d.tier}/${d.seed}/${d.bugs.join(',')}/${d.driver ?? 'bot'}`
  const g = groups.get(key) ?? { n: 0, spans: 0, last: '', longest: 0, start: 0, at: '' }
  const cont = g.last === `${run}@${d.tick - 1}`
  if (!cont) {
    g.spans++
    g.start = d.t
  }
  const len = d.t - g.start + 1 / 60
  if (len > g.longest) {
    g.longest = len
    g.at = `seed ${d.seed} t ${g.start}`
  }
  g.n++
  g.last = `${run}@${d.tick}`
  groups.set(key, g)
}
console.log(`\n${cases.length} playtests, ${ticks} ticks in ${Math.round((Date.now() - started) / 1000)} s: ${rows.length} disagreeing ticks`)
console.log(`  ${excused.length} one-tick disagreements where B's answer is the one the picture supports (agree.ts, the one-tick rule)`)
for (const [key, g] of [...groups].sort()) {
  console.log(`  ${key}: ${g.n} ticks in ${g.spans} stretches, longest ${g.longest.toFixed(2)} s (${g.at})`)
}
const untouched = (Object.keys(BUGS) as BugId[]).filter((b) => !rows.some((d) => d.bug === b))
console.log(`  agree on every tick: ${untouched.join(', ')}`)
process.exitCode = rows.length > 0 ? 1 : 0
