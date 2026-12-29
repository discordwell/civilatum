// tsx src/streamer/world/games/lastExit/lastExit.check.ts [level]: drives Last Exit without a picture, as different people would, and says
// what they lose. The three numbers of the plan: Space and W alone lose 3 of the 6 on the roof; who slows down for the hairpins 1 or 2;
// well packed and 17 m/s in the hairpins none or 1.
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Car, Input, State, World } from '../../types'
import { follow, lastExit as game } from '.'
import { falls, fits, newBoot, type Boot } from './boot'
import { good, roundOf } from './goods'
import type { Trip } from './state'
import { at } from './way'

const level = Number(process.argv[2] ?? 0)
const built = new Map<string, World>()
const worldOf = (lv: number): World => {
  const map = game.maps?.(lv) ?? game.map
  if (!built.has(map.id)) built.set(map.id, buildNow(map))
  return built.get(map.id)!
}
const w = worldOf(level)

type Person = { name: string; speed(r: Trip): number; packs: 'space' | 'well'; idle?: boolean; late?: number }
const tight = (r: Trip, see = 26) => Math.max(...[0, see / 3, (see * 2) / 3, see].map((d) => Math.abs(at(r.way + d).bend)))
const PEOPLE: readonly Person[] = [
  { name: 'Space and W alone', packs: 'space', speed: () => 30 },
  { name: 'slows for the hairpins', packs: 'space', speed: (r) => (tight(r) > 0.02 ? 15 : 30) },
  { name: 'packs well, 17 in hairpins', packs: 'well', speed: (r) => (tight(r) > 0.02 ? 17 : 30) },
  { name: 'careful everywhere', packs: 'well', speed: (r) => (tight(r) > 0.02 ? 14 : tight(r) > 0.009 ? 18 : 24) },
  { name: 'reacts 0.3 s late', packs: 'space', speed: (r) => (tight(r) > 0.02 ? 17 : 30), late: 18 },
  { name: 'does nothing at all', packs: 'space', speed: () => 0, idle: true },
]
/** The best one can do: as few on the roof as there is room for, and of those the lowest tower. `null` is the roof. */
type Spot = { x: number; y: number; turned: boolean } | null
function best(list: readonly string[]): Spot[] {
  let [least, plan] = [Infinity, [] as Spot[]]
  const began = Date.now()
  const go = (b: Boot, i: number, so: Spot[], cost: number) => {
    if (cost >= least || Date.now() - began > 8000) return
    if (i === list.length) return void ([least, plan] = [cost, [...so]])
    const id = list[i]!
    const seen = new Set<string>()
    for (const turned of [false, true]) for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) {
      if (!fits(b, id, x, y, turned) || falls(b, id, x, y, turned) !== y || seen.has(`${x},${y},${turned}`)) continue
      seen.add(`${x},${y},${turned}`)
      b.packed.push({ id, x, y, turned, tick: 0 })
      go(b, i + 1, [...so, { x, y, turned }], cost)
      b.packed.pop()
    }
    go(b, i + 1, [...so, null], cost + 10 + good(id).size[1])
  }
  go({ ...newBoot(0, []), packed: [...roundOf(level).packed.map(([id, x, y, turned]) => ({ id, x, y, turned, tick: 0 }))] }, 0, [], 0)
  return plan
}
const plan = best(roundOf(level).list)
function wellPacked(r: Trip): void {
  const h = r.boot.hand
  if (!h) return
  const spot = plan[plan.length - r.boot.left.length - 1]!
  if (spot) Object.assign(h, spot, { roof: false })
  else h.roof = true
}
for (const p of PEOPLE) for (const seed of [1, 2]) {
  const s: State = create(w, { seed, ride: game.ride })
  const r = game.begin(s, w, level) as Trip
  s.game = r
  const late: Input[] = []
  let [t, drove, saves, bites, low, roof, most] = [0, 0, 0, 0, 99, 0, 0]
  const lost: string[] = []
  while (!game.goal(r, s).done && t < 60 * 320) {
    if (r.phase === 'pack' && p.packs === 'well') wellPacked(r)
    let input: Input = p.idle ? {} : r.phase === 'pack' ? { jump: t % 30 === 10 } : follow(r, s, p.speed(r))
    if (p.late && r.phase === 'drive') {
      late.push(input)
      input = late.length > p.late ? late.shift()! : {}
      // Nobody turns a wheel harder than he can see.
      if (input.lean) input = { ...input, lean: input.lean * 0.45 }
    }
    const before = r.phase
    step(w, s, game.input?.(r, s, w, input) ?? input)
    game.step(r, s, w, input)
    if (before === 'out' && r.phase === 'drive') roof = r.tower.up.length
    t++
    if (r.phase !== 'drive' && r.phase !== 'wait') continue
    drove++
    low = Math.min(low, (s.ride as Car).at[0] - r.storm.x)
    most = Math.max(most, Math.abs(r.off))
    for (const m of s.moments) if (m.tick === s.tick) {
      if (m.kind === 'save') saves++
      if (m.kind === 'handbag') bites++
      if (m.kind === 'lost' || m.kind === 'taken') lost.push(`${m.kind === 'taken' ? 'x' : ''}${m.what}@${Math.round(r.way)}`)
    }
  }
  console.log(`${p.name.padEnd(28)} ${roof} up, arrives ${game.goal(r, s).done ? 'yes' : `NO at ${r.way.toFixed(0)}`} after ${(drove / 60).toFixed(0)} s, ${r.tower.up.length + r.boot.packed.length} of ${r.all.length}; saves ${saves}, handbag ${bites}, the storm as near as ${low.toFixed(0)}, off the road ${most.toFixed(0)}; ${lost.join(' ')}`)
}

// ---- every round, and every bug alone, with the bot: does one get there?
import { CARS_OWN, OWN } from './odd'
if (process.argv.includes('all')) for (const [lv, bug] of [...[1, 2, 3, 4, 5].map((l) => [l, ''] as const), ...[...OWN, ...CARS_OWN].map((b) => [0, b] as const)]) {
  const w = worldOf(lv), s = create(w, { seed: 3, ride: game.ride, bugs: bug ? [bug] : [] }), r = game.begin(s, w, lv) as Trip
  s.game = r
  let [t, shown, worst] = [0, 0, 0]
  while (!game.goal(r, s).done && t < 60 * 260) {
    const input = game.bot(r, s, w)
    step(w, s, game.input?.(r, s, w, input) ?? input)
    game.step(r, s, w, input)
    if (bug && game.showing(r, s, w).includes(bug)) shown++
    worst = Math.max(worst, Math.abs(r.off))
    t++
  }
  console.log(`${(bug || `round ${lv}`).padEnd(18)} ${game.goal(r, s).done ? 'arrives' : `NOT, at ${r.way.toFixed(0)}`} after ${(t / 60).toFixed(0)} s with ${r.tower.up.length + r.boot.packed.length} of ${r.all.length}, seen for ${(shown / 60).toFixed(0)} s, ${worst.toFixed(0)} m off the road, handbag ${r.storm.hits}, said ${r.talk.count}, state ${JSON.stringify(s).length} bytes`)
}
