import type { Sounds } from '../types'
import { ALWAYS } from './always'
import { CREATURES, creature } from './cast'
import { loopOf, skid } from './engines'
import { FLOOR_IDS, stripOf, THUNKS, thunkOn } from './floors'
import { honk } from './horn'
import { knock, THING_IDS } from './knocks'
import { pantry } from './line'
import { bob, brr, doo } from './lips'
import { chord, note, skin, type PlayerId, type Skin } from './players'
import { otherStation } from './radio'
import { taken } from './shelf'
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
  organ: [
    scale('pipe', 0), scale('drone', 0, ROOTS), () => { for (const b of BARS) chord('pipe', b.chord, 0.5) }, scale('kazoo', 12), scale('harmonica', 12), scale('trumpet', 12), scale('tuba', 12, ROOTS), scale('pan', 0), scale('surf', 24, KEYS, 3), scale('vibes', 0), scale('box', 0), scale('bell', -12),
    () => { for (const b of BARS) for (const m of b.chord) (note('banjo', m), note('harmonica', m), note('pan', m)) }, drums('clap', 'snare', 'roll', 'drum', 'boom', 'tss', 'tock'),
  ],
  march: [scale('trumpet', 12), scale('tuba', 12, ROOTS), drums('snare', 'roll', 'drum', 'cymbal', 'gasp', 'pant'), scale('tired', 12), scale('cracked', 12)],
  surf: [() => { for (const m of KEYS) for (let k = 0; k < 3; k++) note('surf', minor(m) - 24, k) }, () => { for (const r of ROOTS) note('low', minor(r) - 12) }, drums('kick', 'snare', 'hat', 'cymbal')],
  radio: [scale('vibes', 0), () => { for (const b of BARS) (note('strings', b.chord[0]), note('strings', b.chord[2])) }, scale('bass', 0, ROOTS), drums('brush'), () => void otherStation()],
  thunk: [scale('pipe', 12)],
}
function drums(...ids: readonly Skin[]) {
  return () => { for (const id of ids) for (let n = 0; n < 4; n++) skin(id, n) }
}

function* jobs(band: BandId): Generator<() => void> {
  if (band === 'line') return yield* pantry()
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
  if (band === 'organ' || band === 'thunk') for (const f of FLOOR_IDS) yield () => { for (let n = 0; n < THUNKS; n++) thunkOn(f, n) }
  yield* BANDS[band] ?? []
  for (const f of ALWAYS) yield f
  for (const id of MOOD_IDS) yield () => void squeak(id)
  for (const f of FLOOR_IDS) yield () => void stripOf(f)
  for (const h of [[77, 81], [60, 64, 67], [65, 68]]) yield () => void honk(h)
  for (const id of SPECIAL_IDS) yield () => void sound(id)
  for (const id of ['oof', 'aaah', 'hup', 'whee', 'uhoh', 'tadaa'] as const) yield () => void word(id)
  for (const id of CREATURES) yield () => void creature(id)
  for (const id of THING_IDS) for (const h of [0.1, 0.5, 1]) yield () => (knock(id, h, 0), knock(id, h, 1))
}
onmessage = ({ data }: MessageEvent<BandId>) => {
  for (const job of jobs(data)) {
    job()
    const made = taken().map(({ name, w }) => ({ name, w: w.slice() }))
    if (made.length) postMessage(made, { transfer: made.map(({ w }) => w.buffer) })
  }
  postMessage('done')
}
