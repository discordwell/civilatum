// tsx src/streamer/world/alp/places/alp/way.check.ts [way] [seeds]: three people ride the ways of the alp, there and back: how long it takes, whether they get there, how often they fall, where it is slowest, and how often and how long it lets go of them.
import { buildNow } from '../../../land/build'
import { alp } from '../../map'
import { ALL, ride } from './hands'

const [only, seeds = '1'] = process.argv.slice(2), w = buildNow(alp)
/** Whoever goes up the short one is taken by the hut's tray before he has begun (places/hut/hoist.ts): so only down. */
const WAYS: readonly (readonly [id: string, both: boolean])[] = [['round', true], ['short', false], ['alp.wall-top', false], ['alp.bough', false]]
for (const [id, both] of WAYS) {
  if (only && only !== id) continue
  for (const back of both ? [false, true] : [false]) for (const hand of ALL) for (let seed = 1; seed <= Number(seeds); seed++) {
    const r = ride(w, id, hand, back, seed)
    console.log(`${id.padEnd(13)}${back ? 'back ' : 'there'} ${hand.padEnd(9)} ${r.there ? '' : 'DOES NOT GET THERE '}${r.took.toFixed(0).padStart(4)} s, ${r.falls} falls${r.lost ? `, lost ${r.lost} times` : ''}, ${r.off.toFixed(0)} s beside it, slowest ${r.slowest.toFixed(1)} at (${r.at[0].toFixed(0)}, ${r.at[2].toFixed(0)}), `
      + `fastest ${r.fastest.toFixed(1)}, in the air ${r.flights.length} times: ${r.flights.map((f) => f.toFixed(1)).join(' ')}${r.fell.length ? `; fell ${r.fell.slice(0, 9).map((f) => `${f.kind} at ${f.along * 2} m (${f.at[0].toFixed(0)}, ${f.at[2].toFixed(0)})`).join(', ')}` : ''}`)
  }
}
