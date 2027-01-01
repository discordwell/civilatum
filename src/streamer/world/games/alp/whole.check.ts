// tsx src/streamer/world/games/alp/whole.check.ts [good|average|beginner|all] [seed] [v]
// The whole of the game, from the dark in the cellar to the night after the great bell, played by three pairs of hands: when they are out in the sun, when each bell rings, who is brought home, when the great one rings, and when they are all together in the yard. `v` says what happens as it happens.
// It fails when somebody cannot get through. Whatever hangs higher than these hands can climb has a check of its own in its place; here they are set down beside it after a minute, and it says so.
import { bellsOf, GREAT } from '../../alp/bells'
import { liftsOf } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { game, type Rules } from '.'
import { hands, SKILLS, stand, type Skill } from './hands'

const [who = 'all', seed = '1', v] = process.argv.slice(2), w = buildNow(game.map), clock = (t: number): string => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`
const MOST = 60 * 60 * 60
let failed = false
function play(skill: Skill): void {
  const s: State = create(w, { seed: Number(seed), ride: 'wheel' }), r = (s.game = game.begin(s, w, 0)) as Rules, me = hands(skill, Number(seed)), says: string[] = [], began = performance.now()
  let [falls, was, end, lost] = [0, '', 0, 0]
  const helped = new Set<string>()
  let was3 = s.ride.at
  const tells = (what: string): void => { says.push(`${clock(s.tick)} ${what}`); if (v) console.log(`${skill} ${clock(s.tick)} ${what} at ${s.ride.at.map(Math.round)}`) }
  for (; s.tick < MOST && !end; ) {
    const gave = me.gave.length, keys = game.input!(r, s, w, me(r, s, w))
    step(w, s, keys)
    game.step(r, s, w, keys)
    // He has given up: somebody lifts him up beside it.
    const id = me.gave.length > gave ? me.gave.at(-1)! : null, b = id && bellsOf(w).find((a) => a.bell.id === id)?.bell
    if (b) { helped.add(id); s.fall = null; s.rail = null; Object.assign(s.ride, { at: stand(w, s, b), v: 0, vy: 0, air: 0, lean: 0, leanV: 0 }) }
    if (s.fall?.tick === s.tick) falls++
    if (s.lost === s.tick) { lost++; if (v) console.log(`${skill} ${clock(s.tick)} set back, from ${was3.map(Math.round)}`) }
    was3 = s.ride.at
    for (const m of s.moments) if (m.tick === s.tick) {
      if (m.kind === 'out') tells('is out in the sun')
      if (m.kind === 'bell' && r.struck?.tick === s.tick && r.struck.first) tells(`bell ${m.what} (${r.bells.length})`)
      if (m.kind === 'lift-home') tells(`${m.what} is home`)
      if (m.kind === 'rail' || m.kind === 'off') tells(`${m.kind} ${m.what}`)
    }
    const now = `${r.eve?.is ?? ''}`
    if (now !== was) tells((was = now) === 'calls' ? 'it is evening, and the lamp calls' : now === 'rings' ? 'the great bell' : now === 'back' ? 'goes home' : now === 'feast' ? 'they are all there' : 'night')
    if (now === 'night' && s.night! > 0.97) end = s.tick
  }
  const home = liftsOf(w).filter((a) => (s.cast[a.id] as { does?: string })?.does === 'there').length, all = bellsOf(w).filter((a) => a.bell.id !== GREAT).length
  if (!end) console.log('   held', s.held, 'struck', JSON.stringify(r.struck), 'at', s.ride.at.map(Math.round).join(), 'v', s.ride.v.toFixed(1), 'fall', s.fall?.kind, 'rail', s.rail?.id, 'hang', !!s.hang, 'aim', JSON.stringify(me.aim))
  console.log(`${skill}: ${end ? `night at ${clock(end)}` : `NOT THROUGH after ${clock(s.tick)}, about ${me.aim?.what} ${me.aim?.id}`}; ${r.bells.length} of ${all} bells, ${home} brought home, fell ${falls} times, set back ${lost}; lifted up to ${helped.size ? [...helped].join(', ') : 'none'}; ${((performance.now() - began) / s.tick).toFixed(3)} ms a tick`)
  if (!v) console.log('   ' + says.join(' · '))
  if (!end) failed = true
}
for (const k of Object.keys(SKILLS) as Skill[]) if (who === 'all' || who === k) play(k)
process.exitCode = failed ? 1 : 0
