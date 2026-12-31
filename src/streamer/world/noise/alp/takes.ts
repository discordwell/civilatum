import type { Out } from '../../../../ui/audio/synth'
import { lightAt } from '../../alp/hours'
import { game } from '../../games/alp'
import { buildNow } from '../../land/build'
import { pilot } from '../../land/pilot'
import { MAPS } from '../../maps'
import { create, eyeOf, step } from '../../ride'
import { say } from '../../ride/moments'
import type { Input, State, V3, World } from '../../types'
import { bufferOf } from '../mixer'
import { note, type PlayerId } from '../players'
import { run, scene, type Told } from '../scenes'
import { VOICE_IDS, voice } from './cast'
import { ALP_FLOOR_IDS } from '.'

// Whole stretches of the alp for take.check.ts, which renders them into files (../takes.ts): what a place sounds like, the bells, the tune with so many of them.

let made: World | null = null
const alp = (): World => (made ??= buildNow(MAPS.alp!))
interface Trip { sec: number; at: readonly [x: number, z: number, yaw: number]; hour?: number; bells?: number; keys?: (w: World, s: State) => Input; each?: (s: State, w: World, sec: number) => void; seed?: number }
const drives: () => (w: World, s: State) => Input = pilot
const stands = (): Input => ({})
/** He rolls, and stands, and rolls: up to these seconds, alternately. */
const stops = (...at: number[]) => { const auto = pilot(); return (w: World, s: State): Input => (at.filter((x) => s.tick / 60 >= x).length % 2 ? {} : auto(w, s)) }
function trip(o: Out, { sec, at: [x, z, yaw], hour = 0, bells = 0, keys = drives(), each, seed = 5 }: Trip): Told {
  const w = alp(), s = create(w, { ride: 'wheel', seed, at: { at: [x, w.solid.under(x, 400, z)!.y, z], yaw } })
  const r = game.begin(s, w, 0, { bells: Array.from({ length: bells }, (_, i) => `b${i}`), hour })
  s.game = r
  return run(o, w, s, 0.05, (i) => {
    if (i / 60 > sec) return null
    each?.(s, w, i / 60)
    step(w, s, keys(w, s))
    game.step(r, s, w, {})
    return { style: 'alp', eye: eyeOf(w, s, 1.78), hour: lightAt(r.hour), ...game.hear?.(r, s, w) }
  })
}
const once = (sec: number, when: number): boolean => sec >= when - 1e-6 && sec < when + 1 / 60 - 1e-6
/** Where the twelve hang, about, by their notes: yard, wood, garden, hens, edge, hives, fall, tree, mill, greg, cairn, hut (alp/bells.ts). */
const HANG: readonly V3[] = [[-34, 30, 78], [-170, 96, -196], [158, 50, 100], [-150, 52, 92], [30, 34, 214], [-150, 58, 4], [183, 84, -250], [-150, 66, -20], [226, 80, -56], [4, 88, -208], [150, 118, -310], [0, 88, 58]]
const ring = (s: State, n: number, weight = 3, at: V3 = HANG[n]!): void => say(s, 'bell', weight, at, n, `b${n}`)
const GREAT_AT: V3 = [352, 66, -196]
const quiet = { band: 'none' as const }

export interface AlpTake { name: string; sec: number; draw(o: Out): Told | void }
export const ALP_TAKES: readonly AlpTake[] = [
  // ---- the eight one hears first
  { name: 'alp.yard', sec: 40, draw: (o) => trip(o, { sec: 39, at: [14, 72, -Math.PI / 2], keys: stops(3, 14) , each: (s, _w, t) => { if (once(t, 0)) s.input.drive = 0 } }) },
  { name: 'alp.ride', sec: 60, draw: (o) => trip(o, { sec: 59, at: [28, -193, 0], bells: 4, hour: 0.3 }) },
  { name: 'alp.wood', sec: 45, draw: (o) => trip(o, { sec: 44, at: [-120, -177, Math.PI], bells: 3, hour: 0.35, keys: stops(16, 34) }) },
  { name: 'alp.three', sec: 24, draw: (o) => trip(o, { sec: 23, at: [14, 90, -Math.PI / 2], hour: 0.1, keys: stands, each: (s, _w, t) => { for (const [n, when] of [[0, 2], [4, 8.5], [7, 15]] as const) if (once(t, when)) ring(s, n) } }) },
  { name: 'alp.twelve', sec: 26, draw: (o) => trip(o, { sec: 25, at: [0, 110, Math.PI / 2], hour: 0.66, keys: stands, each: (s, _w, t) => { for (let n = 0; n < 12; n++) if (once(t, 1.5 + n * 1.1)) ring(s, [0, 3, 4, 2, 5, 7, 1, 9, 6, 8, 10, 11][n]!, 3) } }) },
  { name: 'alp.great', sec: 100, draw: (o) => trip(o, { sec: 99, at: [250, -244, -0.4], hour: 0.7, bells: 12, keys: stands, each: (s, _w, t) => { if (once(t, 3)) say(s, 'bell', 5, GREAT_AT, 0, 'great'); for (let n = 0; n < 12; n++) if (once(t, 7 + n * 0.55)) ring(s, n, 2) } }) },
  { name: 'alp.evening', sec: 60, draw: (o) => trip(o, { sec: 59, at: [-104, 156, 0.2], hour: 0.62, bells: 10, keys: stops(17, 48) }) },
  { name: 'alp.first', sec: 41, draw: (o) => trip(o, { sec: 40, at: [14, 66, -Math.PI / 2], keys: (() => { const auto = pilot(); return (w: World, s: State): Input => (s.tick < 240 ? {} : auto(w, s)) })(), each: (s, _w, t) => { if (once(t, 1.2)) say(s, 'hinge', 2, [14, 32, 50]); if (once(t, 20)) ring(s, 0) } }) },
  // ---- and for whoever listens closely: each place, standing; each hour; the tune with so many; each floor; each voice
  ...([['edge', 0, 214], ['garden', 158, 100], ['hens', -152, 116], ['fall', 184, -214], ['brook', 176, -168], ['mill', 196, -30], ['tree', -160, -10], ['meadow', -20, -180], ['rocks', 120, -296], ['trunks', -204, -210], ['shade', -70, -30]] as const).map(([id, x, z]): AlpTake => ({ name: `alp.at.${id}`, sec: 31, draw: (o) => trip(o, { sec: 30, at: [x, z, Math.PI / 2], hour: 0.35, keys: stands }) })),
  { name: 'alp.night', sec: 31, draw: (o) => trip(o, { sec: 30, at: [-170, 20, Math.PI / 2], hour: 1, keys: stands }) },
  { name: 'alp.squeak', sec: 12, draw: (o) => trip(o, { sec: 11, at: [0, 218, -Math.PI / 2], hour: 0.35, keys: (_w, s) => ({ squeak: [60, 330].some((k) => s.tick >= k && s.tick < k + 6) }) }) },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n): AlpTake => ({ name: `alp.tune.${n}`, sec: 41, draw: (o) => scene(o, 'wheel', (t) => (t < 39 ? { v: 7, lean: 0, floor: 'cloud' } : null), { style: 'alp', band: 'alp', bells: n }) })),
  ...ALP_FLOOR_IDS.map((f): AlpTake => ({ name: `alp.floor.${f}`, sec: 7, draw: (o) => scene(o, 'wheel', (t) => (t < 6.6 ? { v: 2.5 + 1.4 * t, lean: 0, floor: f as 'dirt' } : null), quiet) })),
  ...VOICE_IDS.map((id): AlpTake => ({ name: `alp.one.${id}`, sec: 8, draw: ({ ctx, dest }) => { let at = 0.1; for (let n = 0; at < 6; n++) { const w = voice(id, n), src = ctx.createBufferSource(); src.buffer = bufferOf(w); src.connect(dest); src.start(at); at += w.length / 44100 + 0.35 } } })),
  ...(['zither', 'squeeze', 'fiddle', 'yodel', 'yodeler', 'alphorn'] as PlayerId[]).map((who): AlpTake => ({ name: `alp.plays.${who}`, sec: 8, draw: ({ ctx, dest }) => { [60, 64, 67, 72, 76, 79].forEach((m, i) => { const { w, rate } = note(who, who === 'alphorn' ? m - 12 : m), src = ctx.createBufferSource(); src.buffer = bufferOf(w); src.playbackRate.value = rate; src.connect(dest); src.start(0.1 + i * 1.2) }) } })),
]
