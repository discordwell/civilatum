import type { Out } from '../../../../ui/audio/synth'
import { game } from '../../games/alp'
import { buildNow } from '../../land/build'
import { follow, nearestOn, pilot } from '../../land/pilot'
import { MAPS } from '../../maps'
import { bellsOf, GREAT, middleOf, TWELVE } from '../../alp/bells'
import { create, eyeOf, step } from '../../ride'
import { say } from '../../ride/moments'
import type { Input, Spot, State, World } from '../../types'
import { bufferOf } from '../mixer'
import { note, type PlayerId } from '../players'
import { run, scene, type Told } from '../scenes'
import { VOICE_IDS, voice } from './cast'
import { ALP_FLOOR_IDS } from '.'

// Whole stretches of the alp for take.check.ts, which renders them into files (../takes.ts): what a place sounds like, the bells, the tune with so many of them.

let made: World | null = null
const alp = (): World => (made ??= buildNow(MAPS.alp!))
type Keys = (w: World, s: State) => Input
interface Trip { sec: number; /** Where he is at first; left out, where the game begins. */ at?: string | readonly [x: number, z: number, yaw: number]; hour?: number; /** So many have rung, the first ones first. */ bells?: number; keys?: Keys | 'bot'; each?: (s: State, w: World, sec: number) => void; seed?: number }
const stands: Keys = () => ({})
/** He rolls, and stands, and rolls: up to these seconds, alternately. */
const stops = (...at: number[]): Keys => { const auto = pilot(); return (w, s) => (at.filter((x) => s.tick / 60 >= x).length % 2 ? {} : auto(w, s)) }
/** Round the other way: the autopilot knows only one. */
const back = (): Keys => { let k = -1; return (w, s) => { const way = { ...w.ways.round!, points: [...w.ways.round!.points].reverse() }; if (k < 0) k = nearestOn(s, way); const r = follow(s, way, k); k = r.k; return r.input } }
/** Where one stands when one rings the great bell. */
function beside(w: World): Spot {
  const [x, y, z] = bellsOf(w).find((a) => a.bell.id === GREAT)!.at, side = x - 4
  return { at: [side, w.solid.under(side, y, z)!.y, z], yaw: 0 }
}
/** The game as it is played, tick for tick (../takes.ts, `played`), from anywhere. */
function trip(o: Out, { sec, at, hour = 0, bells = 0, keys = pilot(), each, seed = 5 }: Trip): Told {
  const w = alp(), from: Spot | undefined = at === 'great' ? beside(w) : typeof at === 'string' ? w.spots[at]! : at && { at: [at[0], w.solid.under(at[0], 400, at[1])!.y, at[1]], yaw: at[2] }, s = create(w, { ride: 'wheel', seed, ...(from && { at: from }) })
  const r = game.begin(s, w, 0, at && { bells: TWELVE.slice(0, bells), hour })
  s.game = r
  return run(o, w, s, 0.05, (i) => {
    if (i / 60 > sec) return null
    const wants = keys === 'bot' ? game.bot(r, s, w) : keys(w, s), input = game.input?.(r, s, w, wants) ?? wants
    if (!game.holds?.(r, s)) step(w, s, input)
    // As somebody of the place would say it, before the game looks at it.
    each?.(s, w, i / 60)
    game.step(r, s, w, input)
    return { eye: eyeOf(w, s, 1.78), ...game.look?.(r, s, w), ...game.hear?.(r, s, w), ...w.map.places.find((p) => p.id === s.place)?.hear?.(s) }
  })
}
const once = (sec: number, when: number): boolean => sec >= when - 1e-6 && sec < when + 1 / 60 - 1e-6
/** Somebody rings one, wherever he is. */
const ring = (s: State, w: World, note: number, kind = 'bell'): void => { const b = bellsOf(w).filter((a) => a.bell.id !== GREAT).sort((a, c) => a.bell.note - c.bell.note)[note]; if (b) say(s, kind, 3, middleOf(s, b.bell), b.bell.note, b.bell.id) }
/** Nobody stands so long that the wind strikes the next one for him. */
const calm = (s: State): void => void ((s.game as { stood: number }).stood = 0)
const quiet = { band: 'none' as const }

export interface AlpTake { name: string; sec: number; draw(o: Out): Told | void }
export const ALP_TAKES: readonly AlpTake[] = [
  // ---- the eight one hears first
  { name: 'alp.first', sec: 42, draw: (o) => trip(o, { sec: 41, keys: 'bot' }) },
  { name: 'alp.yard', sec: 40, draw: (o) => trip(o, { sec: 39, at: 'yard.gate', bells: 1, each: calm, keys: (_w, s) => ({ drive: s.tick > 560 && s.tick < 800 ? 1 : s.tick < 900 && s.tick > 800 ? -0.4 : 0, squeak: s.tick > 1500 && s.tick < 1507 }) }) },
  // Three minutes as the autopilot rides them, from the cellar on: whoever changes what his cheese sounds like hears all of its grounds in it.
  { name: 'alp.long', sec: 180, draw: (o) => trip(o, { sec: 179, keys: 'bot' }) },
  { name: 'alp.ride', sec: 60, draw: (o) => trip(o, { sec: 59, at: [66, -190, 0], bells: 5, hour: 0.3, keys: back() }) },
  { name: 'alp.wood', sec: 45, draw: (o) => trip(o, { sec: 44, at: [-120, -177, Math.PI], bells: 4, hour: 0.35, keys: stops(12, 34) }) },
  { name: 'alp.three', sec: 26, draw: (o) => trip(o, { sec: 25, at: 'edge.view', bells: 3, hour: 0.1, keys: stands, each: (s, w, t) => { calm(s); for (const [n, when] of [[0, 2], [3, 9], [5, 16]] as const) if (once(t, when)) ring(s, w, n) } }) },
  { name: 'alp.twelve', sec: 28, draw: (o) => trip(o, { sec: 27, at: 'edge.view', bells: 3, hour: 0.66, keys: stands, each: (s, w, t) => { calm(s); for (let n = 0; n < 12; n++) if (once(t, 1.5 + n * 1.15)) ring(s, w, [0, 2, 3, 1, 5, 6, 4, 9, 7, 8, 10, 11][n]!) } }) },
  { name: 'alp.great', sec: 104, draw: (o) => trip(o, { sec: 103, at: 'great', hour: 0.7, bells: 12, keys: stands, each: (s, w, t) => { const g = bellsOf(w).find((a) => a.bell.id === GREAT); if (g && once(t, 3)) say(s, 'bell', 4, middleOf(s, g.bell), g.bell.note, GREAT) } }) },
  { name: 'alp.evening', sec: 60, draw: (o) => trip(o, { sec: 59, at: [-104, 156, 0.2], hour: 0.62, bells: 10, keys: stops(15, 47) }) },
  // ---- and for whoever listens closely: each place, standing; each hour; the tune with so many; each floor; each voice
  ...([['edge', 0, 214], ['garden', 158, 100], ['hens', -152, 116], ['fall', 184, -214], ['brook', 176, -168], ['mill', 196, -30], ['tree', -160, -10], ['meadow', -20, -180], ['rocks', 120, -296], ['trunks', -190, -190], ['shade', -70, -30], ['greg', -40, -206], ['cat', 6, 58]] as const).map(([id, x, z]): AlpTake => ({ name: `alp.at.${id}`, sec: 31, draw: (o) => trip(o, { sec: 30, at: [x, z, Math.PI / 2], hour: 0.35, keys: stands }) })),
  { name: 'alp.night', sec: 31, draw: (o) => trip(o, { sec: 30, at: [-170, 20, Math.PI / 2], hour: 1, keys: stands }) },
  { name: 'alp.squeak', sec: 12, draw: (o) => trip(o, { sec: 11, at: [0, 218, -Math.PI / 2], hour: 0.35, keys: (_w, s) => ({ squeak: [60, 330].some((k) => s.tick >= k && s.tick < k + 6) }) }) },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n): AlpTake => ({ name: `alp.tune.${n}`, sec: 41, draw: (o) => scene(o, 'wheel', (t) => (t < 39 ? { v: 7, lean: 0, floor: 'cloud' } : null), { style: 'alp', band: 'alp', bells: n }) })),
  ...ALP_FLOOR_IDS.map((f): AlpTake => ({ name: `alp.floor.${f}`, sec: 7, draw: (o) => scene(o, 'wheel', (t, s) => (Object.assign(s.ride, { whole: true, tab: true }), t < 6.6 ? { v: 2.5 + 1.4 * t, lean: 0, floor: f as 'dirt' } : null), quiet) })),
  ...VOICE_IDS.map((id): AlpTake => ({ name: `alp.one.${id}`, sec: 8, draw: ({ ctx, dest }) => { let at = 0.1; for (let n = 0; at < 6; n++) { const w = voice(id, n), src = ctx.createBufferSource(); src.buffer = bufferOf(w); src.connect(dest); src.start(at); at += w.length / 44100 + 0.35 } } })),
  ...(['zither', 'squeeze', 'fiddle', 'yodel', 'yodeler', 'alphorn'] as PlayerId[]).map((who): AlpTake => ({ name: `alp.plays.${who}`, sec: 8, draw: ({ ctx, dest }) => { [60, 64, 67, 72, 76, 79].forEach((m, i) => { const { w, rate } = note(who, who === 'alphorn' ? m - 12 : m), src = ctx.createBufferSource(); src.buffer = bufferOf(w); src.playbackRate.value = rate; src.connect(dest); src.start(0.1 + i * 1.2) }) } })),
]
