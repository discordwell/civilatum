// node node_modules/tsx/dist/cli.mjs src/streamer/world/alp/places/rocks/rocks.check.ts [cairn | sledge | wire | path] [seeds] [first seed]
// Four hands (W alone, a beginner, somebody average, somebody good) among the rocks: does each of them get both bells, how long does it take, how often do they fall; the sledge from its lip to the turf; and the path with nobody steering.
// After you move a stone, the path or the snow: W alone has to get up the cairn and over the wire, and nobody may be stuck.
import '../../../maps'
import { buildNow } from '../../../land/build'
import { create, step } from '../../../ride'
import { person, PEOPLE, type Who } from '../../../ride/people'
import { newWheel } from '../../../ride/state'
import { game } from '../../../games/alp'
import type { Input, State, Wheel } from '../../../types'
import { TWELVE } from '../../bells'
import { alp } from '../../map'
import { WIRE } from './cable'
import { NEEDLE } from './needle'

const [what = 'cairn', seeds = '4', first = '1'] = process.argv.slice(2)
const w = buildNow(alp), W: Input = { drive: 1 }, line = (id: string): (readonly [number, number])[] => w.ways[id]!.points.map((p) => [p[0], p[2]] as const)
type Hand = Who | 'W'
/** Somebody who keeps his balance on a wire: what he sees he answers late, and holds the key a little too long. */
function balances(who: Who, seed: number): (s: State) => Input {
  const p = PEOPLE[who], seen: number[] = []
  let [key, till, n] = [0, 0, seed * 7919]
  return (s) => {
    const r = s.ride as Wheel
    seen.push(r.lean + r.leanV * 0.18)
    const was = seen.length > p.delay * 60 ? seen.shift()! : 0
    n = (Math.imul(n, 1103515245) + 12345) >>> 0
    if (s.tick >= till) { key = Math.abs(was) > 0.1 + p.aim * 0.5 ? -Math.sign(was) : 0; if (key) till = s.tick + (p.keep + (n / 4294967296) * p.keep) * 60 }
    return { drive: s.rail && Math.abs(s.rail.v) > 5.5 && who !== 'beginner' ? 0 : 1, lean: key }
  }
}
interface Task { from: string; route: () => (readonly [number, number])[]; rung: boolean; most: number; done: (s: State) => boolean }
const rang = (id: string) => (s: State): boolean => !!(s.cast['bell.' + id] as { rang?: number } | undefined)?.rang
let slid = false
const TASKS: Record<string, Task> = {
  cairn: { from: 'rocks.cairn', route: () => [...line('rocks.to-cairn').filter(([x]) => x > 123), ...line('rocks.cairn').slice(1)], rung: false, most: 150, done: rang('cairn') },
  wire: { from: 'rocks.deck', route: () => [...line('rocks.station').filter(([, z]) => z > -252), ...line('rocks.deck').slice(1), ...WIRE.points.map((p) => [p[0], p[2]] as const), [NEEDLE.x - 3, NEEDLE.z - 1.5], [NEEDLE.x + 9, NEEDLE.z + 4.5], [NEEDLE.x + 27, NEEDLE.z + 13.5]], rung: true, most: 180, done: rang('great') },
  sledge: { from: 'rocks.up', route: () => { const p = w.rails.find((r) => r.id === 'rocks.sledge')!.points; return [...line('rocks.up').slice(2), ...line('rocks.drift'), ...p.map((q) => [q[0], q[2]] as const)] }, rung: false, most: 120, done: (s) => { slid ||= !!s.rail; return slid && !s.rail && !s.fall } },
  path: { from: 'rocks.gate', route: () => line('to-rocks').filter(([x, z]) => x > 84 || z < -272), rung: false, most: 150, done: (s) => s.ride.at[0] > 252 && s.ride.at[2] > -252 },
}
const task = TASKS[what]
if (!task) throw new Error(`${what} is none of ${Object.keys(TASKS).join(', ')}`)
console.log(`${what}: seconds until it is done (falls on the way), ${seeds} seeds each`)
for (const who of ['W', 'beginner', 'average', 'good'] as readonly Hand[]) {
  const out: string[] = []
  for (let seed = Number(first); seed < Number(first) + Number(seeds); seed++) {
    const s = create(w, { ride: 'wheel', seed, at: w.spots[task.from]! })
    s.game = game.begin(s, w, 0, task.rung ? { bells: TWELVE, home: [], hour: 0.6 } : undefined)
    
    s.saves = who === 'good' ? 99 : 0
    const fresh = (): ((s: State) => Input) => (who === 'W' ? () => W : person(who, seed, { points: task.route(), leaps: [], loop: false }))
    let [hand, tries] = [fresh(), 1]
    const holds = who === 'W' ? () => W : balances(who, seed), falls: string[] = []
    slid = false
    // The crate goes up when the twelfth has rung, and nobody is there yet.
    if (task.rung) for (let k = 0; k < 420; k++) { step(w, s, {}); game.step(s.game as never, s, w, {}) }
    let [i, fell, was, still] = [0, false, '', 0]
    for (; i < task.most * 60 && !task.done(s); i++) {
      // Whoever has fallen off it goes back to where he began, and that takes him ten seconds.
      const { at, yaw } = w.spots[task.from]!, low = what === 'cairn' ? was !== '' && s.ride.at[1] < 101 : s.ride.at[1] < 60
      still = s.fall || Math.abs(s.ride.v) > 0.5 ? 0 : still + 1
      if (what !== 'path' && !s.fall && !s.rail && !s.held && (still > 300 || (falls.length >= tries && (low || what !== 'cairn')))) {
        Object.assign(s, { ride: { ...newWheel({ at, yaw }), radius: 1 }, rail: null })
        hand = fresh()
        tries = falls.length + 1
        i += 600
        was = ''
        continue
      }
      const own = hand(s), input = s.rail ? holds(s) : own
      step(w, s, input)
      game.step(s.game as never, s, w, input)
      if (process.env.TRACE && i % 12 === 0) console.log(i, s.ride.at.map((v) => v.toFixed(1)).join(' '), 'v', s.ride.v.toFixed(1), 'air', s.ride.air, s.rail ? 'rail' : '', s.held ?? '', s.fall ? s.fall.kind : '', JSON.stringify(input))
      if (s.fall && !fell) falls.push(`${s.fall.kind}@${s.ride.at.map((v) => v.toFixed(0)).join('/')}`)
      if (what === 'cairn' && s.ride.at[1] > 101) was = ' '
      fell = !!s.fall
    }
    out.push(`${task.done(s) ? (i / 60).toFixed(0) : 'never'}${falls.length ? ` (${falls.join(' ')})` : ''}`)
  }
  console.log(who.padEnd(9), out.join('  '))
}
