// Measures what a playtest of a game on the open world's engine is likely to be, for the bots that play whole seasons
// (likely.ts): the autopilot plays the real game, once a seed with nothing broken and once a seed with each bug alone, and
// reports a bug a second after it shows. On the island it only shows the place and reaches no goal (isle/tour.ts): there
// somebody plays who wants to get up the mountain, by the way that everybody can roll. Prints the row for LIKELY, and what is drawn from the row that is there now beside
// what was played, so that one sees whether it still holds.
//
//   npx tsx src/streamer/builds/likely.check.ts coneRally [seeds=40] [seeds a bug=12] [level=0]
import { registerHooks } from 'node:module'
import { BUGS, PLAYABLE_BUGS } from './bugs'
import { BUILDS, ENGINE } from './ladder'
import type { Likely, Three } from './likely'
import type { Input, V3 } from '../world/types'
import type { BugId, BuildId, PlaytestInput, PlaytestReport, WorldTest } from './types'

// A game brings its styles along, and Node knows nothing of those.
registerHooks({
  load: (url, context, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context)),
})
const { botPlaytest, botWantsReport, playtestReport, reportBug } = await import('./playtest')
const { botWorld, createWorldTest, stepWorldTest } = await import('./worldGame')
const { load } = await import('./worldLoad')
const { steer } = await import('../world/isle/steer')
const { climbKeys, climbOf } = await import('../world/places/heap/gate')
const { sees } = await import('../world/places/heap/way/hands')
const { person } = await import('../world/ride/people')
const { FLAG } = await import('../world/games/bigCheese/rules')

const build = (process.argv[2] ?? 'coneRally') as BuildId
const [seeds = 40, perBug = 12, level = 0] = process.argv.slice(3).map(Number)
const cfg = BUILDS[build]
const began = performance.now()
const g = await load(build, level)
const builtIn = performance.now() - began

type Hands = (s: WorldTest) => Input
/**
 * From the title to the flag of the beta, or into the climb and to the button on top of it. He looks at the title for three
 * seconds first, and hops three times on the way, as everybody does who has found the key.
 */
function climber(seed: number): Hands {
  const way = (id: string): readonly V3[] => g.w.ways[id]!.points
  const flag: V3 = FLAG
  const points = [...[...way('to-plate')].reverse(), ...way('heap.wide').slice(2), ...(build === 'bigCheeseBeta' ? [flag] : way('heap.gate'))]
  let k = 0
  const hands = person('average', seed, { points: [[0, 0]], leaps: [], loop: true }, false, sees)
  return ({ world: s }) => {
    if (climbOf(s)) return climbKeys(s)
    if (s.tick < 180) return {}
    // Up the mountain it takes hands that lean against what comes.
    if (s.ride.at[1] > 7.5 && sees(s) !== null) return hands(s)
    const [x, y, z] = s.ride.at
    const far = (p: V3): number => Math.hypot(p[0] - x, (p[1] - y) * 2, p[2] - z)
    // Down over an edge: on from the nearest point.
    if (points[k]![1] - y > 6) k = points.reduce((best, p, i) => (far(p) < far(points[best]!) ? i : best), 0)
    while (k < points.length - 1 && far(points[k]!) < 5) k++
    return { ...steer(s, points[k]!), jump: s.tick < 1200 && s.tick % 360 < 8 }
  }
}
function played(input: PlaytestInput): PlaytestReport {
  const s = createWorldTest(cfg, input, g)
  const hands: Hands = build.startsWith('bigCheese') ? climber(input.seed) : (x) => botWorld(x, g)
  while (s.phase !== 'over') {
    if (botWantsReport(s)) reportBug(s)
    stepWorldTest(s, g, hands(s), true)
  }
  return playtestReport(s)
}
const many = (n: number, bugs: BugId[], play = played): PlaytestReport[] =>
  Array.from({ length: n }, (_, i) => play({ tier: cfg.tier, seed: 1000 + i * 7919, bugs, level }))

const short = (n: number): number => Math.round(n * 10) / 10
const three = (all: number[]): Three => {
  const sorted = [...all].sort((a, b) => a - b)
  const at = (q: number): number => short(sorted[Math.round(q * (sorted.length - 1))] ?? 0)
  return [at(0.1), at(0.5), at(0.9)]
}
const mean = (all: number[]): number => all.reduce((a, b) => a + b, 0) / Math.max(1, all.length)
const share = (all: PlaytestReport[], holds: (r: PlaytestReport) => boolean): number => Math.round(100 * mean(all.map((r) => Number(holds(r))))) / 100

function rowOf(clean: PlaytestReport[]): Likely {
  const made = clean.filter((r) => r.goalReached)
  const upToGoal = clean.map((r) => r.goalSec ?? r.seconds)
  const told: Likely['told'] = {}
  const metres: number[] = []
  for (const kind of ['fall', 'save', 'thunk', 'crash', 'trick', 'nearMiss', 'wow'] as const) {
    const all = clean.flatMap((r) => r.moments.filter((m) => m.kind === kind))
    if (all.length > 0) told[kind] = [short((60 * all.length) / upToGoal.reduce((a, b) => a + b, 0)), Math.round(mean(all.map((m) => m.weight)))]
    for (const m of all) if (m.kind === 'fall') metres.push(m.metres)
  }
  const { need, unit } = clean[0]!.progress
  return {
    made: share(clean, (r) => r.goalReached), goal: three(made.map((r) => r.goalSec!)), linger: short(mean(made.map((r) => r.seconds - r.goalSec!))),
    need, ...(unit && { unit }), told, metres: three(metres), bugs: {},
  }
}

const clean = many(seeds, [])
const row = rowOf(clean)
for (const bug of PLAYABLE_BUGS.filter((b) => cfg.features.includes(BUGS[b].feature))) {
  const all = many(perBug, [bug])
  const first = all.flatMap((r) => r.moments.filter((m) => m.kind === 'gag' && m.bug === bug).slice(0, 1).map((m) => m.t))
  const late = mean(all.filter((r) => r.goalReached).map((r) => r.goalSec!)) - mean(clean.filter((r) => r.goalReached).map((r) => r.goalSec!))
  row.bugs[bug] = {
    shows: Math.round((100 * first.length) / all.length) / 100, first: three(first),
    times: Math.max(1, Math.round(mean(all.map((r) => r.bugs[0]!.sightings).filter(Boolean)))), made: share(all, (r) => r.goalReached),
    late: Number.isFinite(late) ? Math.max(0, Math.round(late)) : 0,
  }
}

console.log(`${cfg.title}, level ${level}: map built in ${Math.round(builtIn)} ms; ${seeds} seeds clean, ${perBug} with each bug`)
console.log(`  ${build}: {\n    made: ${row.made}, goal: [${row.goal.join(', ')}], linger: ${row.linger}, need: ${row.need},${row.unit ? ` unit: '${row.unit}',` : ''} metres: [${row.metres.join(', ')}],`)
console.log(`    told: { ${Object.entries(row.told).map(([k, v]) => `${k}: [${v!.join(', ')}]`).join(', ')} },\n    bugs: {`)
for (const [bug, b] of Object.entries(row.bugs))
  console.log(b!.shows === 0 ? `      ${bug}: NEVER,` : `      ${bug}: { shows: ${b!.shows}, first: [${b!.first.join(', ')}], times: ${b!.times}, made: ${b!.made}, late: ${b!.late} },`)
console.log('    },\n  },')

ENGINE[build] = 'world' // so that botPlaytest draws it
const say = (name: string, all: PlaytestReport[]): void =>
  console.log(`${name.padEnd(8)} goal ${share(all, (r) => r.goalReached)}  seconds ${three(all.map((r) => r.seconds)).join(' ')}  moments ${short(mean(all.map((r) => r.moments.length)))}`)
say('played', clean)
say('drawn', many(400, [], botPlaytest))
