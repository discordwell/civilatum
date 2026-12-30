import { plain, reader, small, whole, writer, type Bits, type Small } from './bits'
import { LONG } from '../line'
import { EVERY, LEAST, MOST, WIDE, type Here, type Way } from './way'

// A ride as the end of an address, and back. Each number is guessed from the ones before it, and only by how much the guess was wrong is written down: mostly nought.
// An address is for ever: somebody will open one a year from now. So nothing in here changes for the FIRST way of writing; another way gets another letter, and this one goes on being read.

const FIRST = '1'
/** His hats by their number, as they are in the addresses: new ones at the end, and none is ever taken out. */
export const NUMBERED: readonly string[] = ['storm', 'cowboy', 'fish', 'crown', 'pancakes', 'duck', 'wedge', 'propeller', 'teapot', 'viking', 'lamp', 'party', 'wagon', 'box', 'cone', 'goggles', 'dad', 'ten', 'light',
  'bowler', 'brush', 'anvil', 'disco', 'cuckoo', 'sombrero', 'cube', 'windsock', 'jack', 'tiny', 'tinier', 'glove', 'top']
/** So many letters an address may have after its `#`: with the page before it that is well under 700. */
export const ROOM = 620

type Track = 's' | 'u' | 'h' | 'lean'
const TRACKS: readonly Track[] = ['s', 'u', 'h', 'lean']
/** For each: how fine it is, how far off a guess may be and still pass, how much of a correction goes on into the next guess, and how much of its pace it keeps. */
const FINE: Readonly<Record<Track, readonly [step: number, lets: number, learns: number, keeps: number]>> = { s: [0.2, 0.12, 0.5, 1], u: [0.2, 0.16, 0.5, 0.85], h: [0.2, 0.12, 0.7, 0.8], lean: [0.2, 0.18, 0.5, 0.7] }
/** Whoever takes his time is written down more coarsely, until he fits: so many times. */
const COARSE = [1, 1.8, 3, 5] as const

const between = (x: number, [low, high]: readonly [number, number]): number => Math.max(low, Math.min(high, x))

/** Writes `way`, or reads one: the same words in the same order. */
function told(b: Bits, way?: Way, coarse = 0): Way {
  const by = COARSE[plain(b, 2, coarse)]!, ticks = plain(b, 14, way?.ticks), hats: string[] = []
  for (let i = plain(b, 6, way?.hats.length); i > 0; i--) hats.push(NUMBERED[plain(b, 6, way && NUMBERED.indexOf(way.hats[hats.length]!))] ?? '')
  const known = Object.fromEntries(TRACKS.map((k) => [k, small()])) as Record<Track, Small>
  const now = { s: 0, u: 0, h: 0, lean: 0 }, pace = { s: 1, u: 0, h: 0, lean: 0 }, lies: [number, number][] = [[20, 1], [1, 20]], rows: Here[] = []
  let down = false
  for (let i = 0; i <= Math.ceil(Math.min(ticks, MOST) / EVERY); i++) {
    const row = way?.rows[i]
    down = b.bit(lies[down ? 1 : 0]!, row?.down)
    for (const k of TRACKS) {
      const [fine, lets, learns, keeps] = FINE[k], guess = now[k] + pace[k], off = row ? row[k] - guess : 0
      const more = whole(b, known[k], Math.abs(off) <= lets * by ? 0 : Math.round(off / (fine * by))) * fine * by
      now[k] = between(guess + more, WIDE[k])
      pace[k] = pace[k] * keeps + more * learns
    }
    rows.push({ ...now, down })
  }
  return { ticks, hats: hats.filter((h, i) => h && hats.indexOf(h) === i), rows }
}

/** Three letters more, by which one sees that nobody has cut anything off it; letters, because a chat leaves off a stroke at the end. */
function seal(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  return [0, 1, 2].map((k) => abc[Math.floor(h / 52 ** k) % 52]).join('')
}

/** What stands behind the `#`; null for a ride that does not go into it. */
export function encode(ride: Way): string | null {
  const way = { ...ride, hats: ride.hats.filter((h) => NUMBERED.includes(h)) }
  for (const [i] of COARSE.entries()) {
    const w = writer()
    told(w, way, i)
    const text = FIRST + w.done()
    if (text.length + 3 <= ROOM) return text + seal(text)
  }
  return null
}

const LOOKS = new RegExp(`^${FIRST}[\\w-]{3,${ROOM - 1}}`)
/** Somebody's ride out of an address; null for whatever else stands there, be it cut, turned round or made up. All that comes out of it is numbers between two others. */
export function decode(hash: string): Way | null {
  const text = LOOKS.exec(hash.replace(/^#/, ''))?.[0]
  if (!text || seal(text.slice(0, -3)) !== text.slice(-3)) return null
  const way = told(reader(text.slice(1, -3)))
  return way.ticks >= LEAST && way.ticks <= MOST && Math.abs(way.rows.at(-1)!.s - LONG) < 5 && way.rows.every((r, i) => !i || Math.abs(r.s - way.rows[i - 1]!.s) < 5) ? way : null
}
