import type { CarModel } from '../types'
import { ALWAYS } from './always'
import { CREATURES, creature } from './cast'
import { loopOf, skid } from './engines'
import { FLOOR_IDS, stripOf, THUNKS, thunkOn } from './floors'
import { honk } from './horn'
import { knock, THING_IDS } from './knocks'
import { bob, brr, doo } from './lips'
import { chord, note, skin, SKIN_IDS, type PlayerId } from './players'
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

function* jobs(): Generator<() => void> {
  // The cheese, and the ground he begins on.
  for (const f of ['plate', 'road', 'grass'] as const) yield () => void stripOf(f)
  for (const f of FLOOR_IDS) yield () => { for (let n = 0; n < THUNKS; n++) thunkOn(f, n) }
  yield scale('pipe', 0)
  yield scale('drone', 0, ROOTS)
  for (const b of BARS) yield () => void chord('pipe', b.chord, 0.5)
  for (const f of ALWAYS) yield f
  for (const id of MOOD_IDS) yield () => void squeak(id)
  for (const id of ['save', 'leap', 'hop', 'plop', 'whoosh'] as const) yield () => void sound(id)
  // His mouth, and the motors.
  yield brr
  for (const i of [0, 1, 2]) yield () => (doo(i), bob(i))
  for (const id of WORD_IDS) yield () => void word(id)
  for (const m of ['racer', 'stunt', 'family'] satisfies CarModel[]) yield () => void loopOf(m)
  yield skid
  for (const h of [[77, 81], [60, 64, 67], [65, 68]]) yield () => void honk(h)
  for (const f of FLOOR_IDS) yield () => void stripOf(f)
  // The bands, and whoever plays with the organ.
  for (const id of SKIN_IDS) yield () => { for (let n = 0; n < 4; n++) skin(id, n) }
  yield scale('kazoo', 12)
  yield scale('harmonica', 12)
  yield scale('trumpet', 12)
  yield scale('tuba', 12, ROOTS)
  yield scale('pan', 0)
  yield () => { for (const m of KEYS) for (let k = 0; k < 3; k++) (note('surf', m - 24, k), note('surf', minor(m) - 24, k)) }
  yield scale('vibes', 0)
  yield scale('bell', -12)
  yield scale('box', 0)
  yield () => { for (const b of BARS) for (const m of b.chord) (note('strings', m), note('banjo', m), note('harmonica', m), note('pan', m)) }
  yield () => { for (const r of ROOTS) (note('bass', r), note('low', minor(r) - 12)) }
  yield () => void otherStation()
  yield scale('tired', 12)
  yield scale('cracked', 12)
  // Everybody and everything else.
  for (const id of THING_IDS) for (const h of [0.1, 0.5, 1]) yield () => (knock(id, h, 0), knock(id, h, 1), knock(id, h, 2))
  for (const id of CREATURES) yield () => void creature(id)
  for (const id of SPECIAL_IDS) yield () => void sound(id)
}
for (const job of jobs()) {
  job()
  const made = taken().map(({ name, w }) => ({ name, w: w.slice() }))
  if (made.length) postMessage(made, { transfer: made.map(({ w }) => w.buffer) })
}
postMessage('done')
