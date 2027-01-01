// Does everybody get there? Three pairs of hands (a beginner, an average one, a good one) at the old apple tree, from the path:
//   tsx tree.check.ts [tries] [v]
// swing: onto it and off again in flight · bell: up the honeysuckle, out on the limb, `tree` · ride: thrown back by the twig, down round the trunk and out · honey: up the hive, `hives`. How many of the tries, in how many seconds (the middle one), how many falls on the way.
import { create, step } from '../../../ride'
import { buildNow } from '../../../land/build'
import { hand, type Goal, type Hand } from '../../../isle/lines/hands'
import type { Spot, State, World } from '../../../types'
import { alp } from '../../map'
import { BELL, longOf, topAt } from './plan'
import { SWING } from './swing'
import { RIDE, UP } from './way'

const tries = Number(process.argv[2]) || 5, loud = process.argv.includes('v')
const w: World = buildNow(alp), spot = (n: string): Spot => w.spots[`tree.${n}`]!
const said = (s: State, kind: string, what: string): boolean => s.moments.some((m) => m.tick === s.tick && m.kind === kind && m.what === what)
const up = w.rails.find((r) => r.id === UP)!.points, limb = longOf(BELL)

interface Task { id: string; from: string; most: number; goal(s: State): Goal | null; done(s: State): boolean }
/** Whoever has come down goes back to where the way begins. */
const climbs = (s: State): Goal => {
  const { at } = s.ride
  if (at[1] > 64) { let d = 0; for (let k = 0; k < limb; k += 2) if (Math.hypot(at[0] - topAt(BELL, k)[0], at[2] - topAt(BELL, k)[2]) < Math.hypot(at[0] - topAt(BELL, d)[0], at[2] - topAt(BELL, d)[2])) d = k; return { to: topAt(BELL, Math.min(limb, d + 5)), most: 6 } }
  const foot = up[0]!, before = spot('climb').at, near = Math.hypot(at[0] - before[0], at[2] - before[2])
  return near > 5 && Math.hypot(at[0] - foot[0], at[2] - foot[2]) > near ? { to: before, most: 6 } : { to: up[3]!, most: 6 }
}
const at = (n: string): ((s: State) => Goal) => () => ({ to: spot(n).at })
const TASKS: readonly Task[] = [
  { id: 'swing', from: 'view', most: 60, goal: () => ({ to: [-206.4, 44, -19.5] }), done: (s) => said(s, 'swing-off', SWING) },
  { id: 'bell', from: 'view', most: 150, goal: climbs, done: (s) => said(s, 'bell', 'tree') },
  { id: 'ride', from: 'view', most: 170, goal: climbs, done: (s) => said(s, 'off', RIDE) },
  { id: 'honey', from: 'hives', most: 90, goal: at('honey'), done: (s) => said(s, 'bell', 'hives') },
]
let bad = 0
for (const t of TASKS) for (const who of ['beginner', 'average', 'good'] as const satisfies readonly Hand[]) {
  const took: number[] = []
  let falls = 0
  for (let seed = 1; seed <= tries; seed++) {
    const s = create(w, { ride: 'wheel', seed, bugs: [], at: spot(t.from), found: [] }), keys = hand(who, seed, t.goal)
    let done = false
    for (let i = 0; i < t.most * 60 && !done; i++) {
      step(w, s, keys(s))
      if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')) { falls++; if (loud) console.log(`    ${t.id} ${who} ${seed}: falls at ${s.ride.at.map((v) => v.toFixed(0))} after ${(i / 60).toFixed(0)} s`) }
      done = t.done(s)
    }
    if (done) took.push(s.tick / 60)
    else if (loud) console.log(`    ${t.id} ${who} ${seed}: never; ends at ${s.ride.at.map((v) => v.toFixed(0))} ${s.held ?? ''}`)
  }
  took.sort((a, b) => a - b)
  if (took.length < tries) bad++
  console.log(`${t.id.padEnd(6)} ${who.padEnd(9)} ${took.length} of ${tries}   ${took.length ? `${took[took.length >> 1]!.toFixed(0)} s` : ''}   ${(falls / tries).toFixed(1)} falls`)
}
process.exitCode = bad ? 1 : 0
