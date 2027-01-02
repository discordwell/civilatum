import type { Sounds } from '../types'
import { AIRS } from './air'
import { ALP_FLOOR_IDS, alpPantry } from './alp'
import { pantry as alpTune } from './alp/band'
import { ALWAYS } from './always'
import { pantry } from './combo'
import { CREATURES, creature } from './cast'
import { loopOf, skid } from './engines'
import { FLOOR_IDS, stripOf, THUNKS, thunkOn } from './floors'
import { slapOn } from './slap'
import { honk } from './horn'
import { knock, THING_IDS } from './knocks'
import { pantry as linePantry } from './line'
import { bob, brr, doo } from './lips'
import { chord, note, skin, type PlayerId, type Skin } from './players'
import { otherStation } from './radio'
import { taken } from './shelf'
import { treads } from './treads'
import { sound, SPECIAL_IDS } from './sounds'
import { minor, PARTS } from './tune'
import { MOOD_IDS, squeak, word, WORD_IDS } from './words'

// Works out everything the island may want to say, what is wanted first first, and hands it over piece by piece.

const BARS = [...PARTS.A, ...PARTS.B]
const KEYS = [...new Set(BARS.flatMap((b) => b.line).filter((m): m is number => m !== null))]
const ROOTS = [...new Set(BARS.flatMap((b) => [b.root, b.root === 43 ? 38 : b.root - 5]))]
const scale = (who: PlayerId, down: number, keys: readonly number[] = KEYS, takes = 1) => () => { for (const m of keys) for (let k = 0; k < takes; k++) note(who, m - down, k) }

type BandId = NonNullable<Sounds['band']>
/** Who plays what in each game. */
const BANDS: Partial<Record<BandId, readonly (() => void)[]>> = {
  march: [scale('trumpet', 12), scale('tuba', 12, ROOTS), drums('snare', 'roll', 'drum', 'cymbal', 'gasp', 'pant'), scale('tired', 12), scale('cracked', 12)],
  surf: [() => { for (const m of KEYS) for (let k = 0; k < 3; k++) note('surf', minor(m) - 24, k) }, () => { for (const r of ROOTS) note('low', minor(r) - 12) }, drums('kick', 'stick', 'hat', 'zing')],
  radio: [scale('vibes', 0), () => { for (const b of BARS) (note('strings', b.chord[0]), note('strings', b.chord[2])) }, scale('bass', 0, ROOTS), drums('brush'), () => void otherStation()],
  thunk: [scale('pipes', 12)],
}
function drums(...ids: readonly Skin[]) {
  return () => { for (const id of ids) for (let n = 0; n < 4; n++) skin(id, n) }
}

function* jobs(band: BandId): Generator<() => void> {
  if (band === 'line') return yield* linePantry()
  if (band === 'alp') return yield* alp()
  // What is under him, and what he says.
  for (const f of ['plate', 'road', 'grass'] as const) yield () => void stripOf(f)
  if (band === 'mouth') {
    yield brr
    for (const i of [0, 1, 2]) yield () => (doo(i), bob(i))
    for (const id of WORD_IDS) yield () => void word(id)
    return
  }
  for (const m of { march: ['racer'], surf: ['stunt'], radio: ['family'] }[band as string] ?? []) {
    yield () => void loopOf(m as 'racer')
    yield skid
  }
  // What he rolls on first, then the band, then every other floor.
  const under = (f: (typeof FLOOR_IDS)[number]) => () => { treads(f); for (let n = 0; n < THUNKS; n++) thunkOn(f, n) }
  if (band === 'organ' || band === 'thunk') for (const f of ['plate', 'road'] as const) yield under(f)
  yield* band === 'organ' ? pantry() : BANDS[band] ?? []
  for (const f of ALWAYS) yield f
  if (band === 'organ' || band === 'thunk') for (const f of FLOOR_IDS) yield under(f)
  if (band === 'organ') yield* AIRS
  for (const id of MOOD_IDS) yield () => void squeak(id)
  for (const f of FLOOR_IDS) yield () => void stripOf(f)
  for (const h of [[77, 81], [60, 64, 67], [65, 68]]) yield () => void honk(h)
  for (const id of SPECIAL_IDS) yield () => void sound(id)
  for (const id of ['oof', 'aaah', 'hup', 'whee', 'uhoh', 'tadaa'] as const) yield () => void word(id)
  for (const id of CREATURES) yield () => void creature(id)
  for (const id of THING_IDS) for (const h of [0.1, 0.5, 1]) yield () => (knock(id, h, 0), knock(id, h, 1))
}
/** The first minute of the finished game first: he comes out over flagstones and grass and rolls on earth. */
function* alp(): Generator<() => void> {
  const under = (f: (typeof ALP_FLOOR_IDS)[number]) => () => { stripOf(f); treads(f); for (let n = 0; n < THUNKS; n++) { slapOn(f, n); thunkOn(f, n) } }
  for (const f of ['turf', 'flag', 'earth'] as const) yield under(f)
  const [tune, place] = [alpTune(), alpPantry()]
  for (let n = 0; n < 7; n++) { const job = place.next().value; if (job) yield job }
  yield* tune
  for (const f of ALP_FLOOR_IDS) yield under(f)
  yield* place
  for (const f of ALWAYS) yield f
  for (const id of MOOD_IDS) yield () => void squeak(id)
  for (const id of SPECIAL_IDS) yield () => void sound(id)
  for (const id of ['oof', 'aaah', 'hup', 'whee', 'uhoh', 'tadaa', 'gasp'] as const) yield () => void word(id)
  for (const id of THING_IDS) for (const h of [0.1, 0.5, 1]) yield () => (knock(id, h, 0), knock(id, h, 1))
}
onmessage = ({ data }: MessageEvent<BandId>) => {
  for (const job of jobs(data)) {
    job()
    const made = taken().map(({ name, small: { small, most } }) => ({ name, small: { small: small.slice(), most } }))
    if (made.length) postMessage(made, { transfer: made.map(({ small }) => small.small.buffer) })
  }
  postMessage('done')
}
