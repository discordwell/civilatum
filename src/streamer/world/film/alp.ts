import { add, mul, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { say } from '../ride/moments'
import { STUFF, type Eye, type Shot, type State, type World } from '../types'
import type { Told } from './memory'

// What the film has of the alp's own: what is great there, and how it ends. On the alp nothing is written, so nobody says what was funny about it either: the last card is the sky over the clouds, the title, and where one can play it.

export const onAlp = (w: World | null | undefined): boolean => w?.map.id === 'alp'

// ---- what was great

/** By the word a place uses for it, or by that and what it was of: how great (from 4 on it is rare, best.ts), and how many ticks before and after it belong to it. Whatever is not here and has a weight is as great as on the island. */
const GREATS: Readonly<Record<string, readonly [worth: number, before: number, after: number]>> = {
  // A bell that rings for the first time is why he has gone up there. The one in the cellar door everybody has, and the others are dearer the higher they hang.
  bell: [4.1, 60, 150], 'bell yard': [2, 30, 90], 'bell hut': [5.7, 120, 200], 'bell greg': [5, 90, 180], 'bell mill': [4.8, 90, 150], 'bell tree': [4.8, 90, 150], 'bell cairn': [4.6, 90, 150], 'bell great': [6, 150, 330],
  // Taken along by a dandelion clock through a storm of them.
  lofted: [5.6, 100, 300], clocks: [3.4, 40, 200],
  // Three hens, and he has grain on his cheese.
  'hen-has-him': [5, 120, 150], 'hen-chases': [4, 30, 240], away: [4.8, 200, 60], jam: [4, 60, 120], eggbreak: [4.2, 60, 120],
  // Over the clouds on a wire.
  'rail rocks.wire': [5, 90, 600],
  // Somebody is at home.
  'lift-home': [5.8, 210, 260],
  'twig-throws': [5, 60, 200], 'swing-off': [4.6, 200, 120], basket: [4.3, 60, 180], web: [4.6, 60, 150], larch: [4.2, 60, 150], tonk: [4.2, 50, 130], won: [6, 200, 300],
}
/** What it is worth here; null: nothing of its own. Of what has rung already a second time is nothing. */
export function greatHere({ kind, what, weight }: Told): { worth: number; before: number; after: number } | null {
  const it = weight >= 3 ? GREATS[`${kind} ${what}`] ?? GREATS[kind] : undefined
  if (!it || (kind === 'bell' && weight < 4)) return null
  const [worth, before, after] = it
  return { worth, before, after }
}

// ---- the end

/** Over the abyss in the south: from there one sees nothing but clouds, peaks and the sky. */
const STANDS: V3 = [34, 62, 252], WIDE = 0.62
/** Right to where the sun rises, and so high that it stands under the letters and not in them: it had been the first letter of the address. On a phone held upright there is more sky. */
const looks = (shape: number): V3 => [0.78, shape < 1 ? 0.22 : 0.1, 0.6]
/** Very slowly it goes on. */
export const alpEye = (n: number, shape: number): Eye => {
  const to = looks(shape), at = add(STANDS, to, n * 0.018)
  return { at, aim: add(at, to, 100), up: [0, 1, 0], wide: shape < 1 ? WIDE * 1.5 : WIDE, on: add(at, to, 400), soft: 0, talk: 0 }
}
/** Between these hours the sky over the clouds is pale. */
const DAWN = 0.05, DUSK = 0.62
/** One bell, far off. */
export function alpState(s: State, n: number): State {
  const on: State = { ...s, tick: s.tick + n + 1, moments: [] }, game = s.game as { hour?: number } | undefined
  // By day the letters stood before a pale haze, and nobody could read where one can play it: then it ends in the light in which he had begun. In the evening it is evening.
  if (game?.hour !== undefined && game.hour > DAWN && game.hour < DUSK) on.game = { ...game, hour: 0 }
  if (n < 400) say(on, 'bell-echo', 1, add(STANDS, looks(2), 60), 4, 'edge')
  on.moments = on.moments.map((m) => ({ ...m, tick: s.tick + 1 }))
  return on
}

/** The letters as they are printed, as strips of a row of their points each: where they begin and end, and how high they lie, in heights of a capital; and how wide all of it is. */
interface Set { strips: Float32Array; wide: number }
const sets = new Map<string, Set>()
/** Rows a capital has: more than it will have in a picture. */
const ROWS = 120
/** The font is there: whoever makes a file waits for it, or the title is in whatever the machine has (2027-01-01: it was in all eight films). */
export const lettersThere = async (): Promise<void> => void (typeof document === 'undefined' || (await document.fonts.load(`680 20px ${FACE}`)))
const FACE = "'Archivo Variable'"
function printed(text: string, weight: number, apart: number): Set | null {
  const key = `${text} ${weight}`, had = sets.get(key)
  if (had) return had
  // In Node, where the checks play, there is nobody who prints.
  const c = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!c) return null
  const size = ROWS / 0.686, font = (): void => { c.font = `${weight} ${size}px ${FACE}, system-ui, sans-serif`; (c as { fontStretch?: string }).fontStretch = 'semi-expanded'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff' }
  font()
  let x = 4
  const at = [...text].map((l) => { const now = x; x += c.measureText(l).width + apart * size; return now }), wide = Math.ceil(x - apart * size) + 4, high = Math.ceil(ROWS * 1.5)
  Object.assign(c.canvas, { width: wide, height: high })
  font()
  ;[...text].forEach((l, i) => c.fillText(l, at[i]!, ROWS * 1.12))
  const { data } = c.getImageData(0, 0, wide, high), out: number[] = [], much = (i: number, j: number): number => data[(j * wide + i) * 4 + 3]! / 255
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    if (much(i, j) < 0.04) continue
    const from = i
    while (i < wide && much(i, j) >= 0.04) i++
    // How much of its first and its last point it covers says where exactly its edge is.
    const a = from + 1 - much(from, j), b = i - 1 + much(i - 1, j)
    if (b > a) out.push(a / ROWS, b / ROWS, (ROWS * 1.12 - j) / ROWS)
  }
  const it = { strips: Float32Array.from(out), wide: wide / ROWS }
  // Whoever looks on sees it in another one until it comes.
  if (document.fonts.check(`680 20px ${FACE}`)) sets.set(key, it)
  else void lettersThere()
  return it
}

/** So far before the eye it hangs. */
const NEAR = 5, IVORY: V3 = [1, 0.975, 0.93]
/** Where a line stands: its middle and its foot, and how high a capital is, in parts of the picture's height, from its middle. */
interface Line { text: string; weight: number; apart: number; high: number; y: number }
const lines = (shape: number, where: string): readonly Line[] => (shape < 1
  ? [{ text: 'BIG', weight: 680, apart: 0.16, high: 0.098 * shape * 1.7, y: 0.25 }, { text: 'CHEESE', weight: 680, apart: 0.16, high: 0.098 * shape * 1.7, y: 0.25 - 0.15 * shape * 1.7 }, { text: where, weight: 560, apart: 0.02, high: 0.0235 * shape * 1.7, y: -0.035 }]
  : [{ text: 'BIG CHEESE', weight: 680, apart: 0.16, high: 0.105, y: 0.19 }, { text: where, weight: 560, apart: 0.03, high: 0.027, y: 0.085 }])
/** The title and the address, over the picture (Look.over). */
export function alpTitle(sink: Sink, shot: Shot, n: number, where: string): void {
  const shape = shot.w / shot.h, tall = 2 * NEAR * Math.tan(shot.wide / 2), z = looks(shape), l = Math.hypot(z[0], z[2]), x: V3 = [-z[2] / l, 0, z[0] / l], k = Math.hypot(...z), y: V3 = [-(z[0] * z[1]) / l / k, l / k, -(z[2] * z[1]) / l / k]
  const mid = add(shot.at, z, NEAR / k), out: V3 = mul(z, -1 / k)
  for (const [i, { text, weight, apart, high, y: foot }] of lines(shape, where).entries()) {
    const it = printed(text, weight, apart)
    // The address comes when one has read the title.
    if (!it || (i && text === where && n < 24)) continue
    const h = Math.min(high, (0.86 * shape) / it.wide) * tall, left = (-it.wide * h) / 2, o = add(mid, y, foot * tall), row = h / ROWS
    sink.room((it.strips.length / 3) * 6)
    for (let q = 0; q < it.strips.length; q += 3) {
      const [a, b, up] = [left + it.strips[q]! * h, left + it.strips[q + 1]! * h, it.strips[q + 2]! * h], p = (u: number, v: number): V3 => [o[0] + x[0] * u + y[0] * v, o[1] + y[1] * v, o[2] + x[2] * u + y[2] * v]
      sink.quad(p(a, up - row), p(b, up - row), p(b, up), p(a, up), out, IVORY, STUFF.flat)
    }
  }
}
