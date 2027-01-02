import type * as Fields from '../../world/alp/flora/fields'
import type * as Hats from '../../world/alp/hats/index'
import type * as Brook from '../../world/draw/alp/brook'
import type * as Crown from '../../world/draw/alp/crown'
import type * as Grove from '../../world/draw/alp/grove'
import type * as Meadows from '../../world/draw/alp/meadow'
import type * as Peaks from '../../world/draw/alp/peaks'
import type * as Sea from '../../world/draw/alp/sea'
import type * as Heaps from '../../world/draw/alp/heaps'
import type * as Spray from '../../world/draw/alp/spray'
import type * as Relief from '../../world/draw/relief'
import type * as Veil from '../../world/draw/alp/veil'
import type * as Pools from '../../world/draw/pools'
import type * as Thrown from '../../world/fx/alp'
import type * as Evening from '../../world/games/alp/evening'
import type * as Ups from '../../world/games/alp/ups'
import type * as Bored from '../../world/hero/bored'
import type * as Pair from '../../world/isle/pair'
import type * as Carried from '../../world/isle/pocket'
import { LATER } from '../../world/draw/gpu'
import { axle, bottom } from '../../world/isle/pocket/kind'

// What comes with the places besides them, because nobody needs it in the cellar: how peaks, clouds, meadow, brook, puddles, tree and wood are painted, and what he throws up; of him what he carries, and what he does when nobody does anything for a
// minute; of the game the hats, the evening, and the eye that looks at two. vite.config.ts (`ALP`) puts this in its place where it is asked for. Until it is there nothing of it is, and nobody can tell.

type Painted = typeof Fields & typeof Brook & typeof Crown & typeof Grove & typeof Meadows & typeof Peaks & typeof Pools & typeof Sea & typeof Spray & typeof Veil & typeof Heaps & typeof Relief
let painted: Painted | null = null
let evening: typeof Evening | null = null, idle: typeof Bored | null = null, pair: typeof Pair | null = null, carried: typeof Carried | null = null, thrown: typeof Thrown | null = null, ups: typeof Ups | null = null
export let alpHats: typeof Hats.alpHats = []
export async function fetchRest(): Promise<void> {
  const draw = Promise.all([import('../../world/draw/alp/spray'), import('../../world/alp/flora/fields'), import('../../world/draw/alp/brook'), import('../../world/draw/alp/crown'), import('../../world/draw/alp/grove'), import('../../world/draw/alp/meadow'), import('../../world/draw/alp/peaks'), import('../../world/draw/pools'), import('../../world/draw/alp/sea'), import('../../world/draw/alp/veil'), import('../../world/draw/alp/heaps'), import('../../world/draw/relief')])
  const [all, hats, ...rest] = await Promise.all([draw, import('../../world/alp/hats/index'), import('../../world/games/alp/evening'), import('../../world/hero/bored'), import('../../world/isle/pair'), import('../../world/isle/pocket'), import('../../world/fx/alp'), import('../../world/games/alp/ups')])
  alpHats = hats.alpHats
  ;[evening, idle, pair, carried, thrown, ups] = rest
  painted = Object.assign({}, ...all) as Painted
}

// ---- the painter: whoever asks before it is there waits for it (draw/paint.ts `opens`)

type GL = WebGL2RenderingContext
/** One that is made as soon as it can be, and until then only says that it is not ready. */
function soon<T extends { load(...of: never[]): Generator<unknown, void, void>; dispose(): void }>(make: () => T | undefined): { now(): T | null; /** The same, made now if it can be: for whoever comes back, and has all of it from the beginning. */ made(): T | null; load(...of: Parameters<T['load']>): Generator<unknown, void, void>; dispose(): void } {
  let it: T | null = null
  const now = (): T | null => (it ??= make() ?? null)
  return {
    now: () => it,
    made: now,
    *load(...of) {
      while (!now()) yield LATER
      yield* it!.load(...of)
    },
    dispose: () => it?.dispose(),
  }
}
export function peaks(gl: GL, small?: boolean): Peaks.Peaks {
  const it = soon(() => painted?.peaks(gl, small))
  return { load: it.load, dispose: it.dispose, get around() { return it.now()?.around ?? null }, get sunlit() { return it.now()?.sunlit ?? null }, get grown() { return it.now()?.grown ?? null }, get crowns() { return it.now()?.crowns ?? null } }
}
export function sea(gl: GL): ReturnType<typeof Sea.sea> {
  const it = soon(() => painted?.sea(gl))
  return { ...it, picture: () => it.now()?.picture() ?? null, fleece: () => it.now()?.fleece() ?? null, look: (...at) => it.now()?.look(...at) ?? false }
}
export function veil(gl: GL): ReturnType<typeof Veil.veil> {
  const it = soon(() => painted?.veil(gl))
  return { ...it, picture: () => it.now()?.picture() ?? null }
}
export function heaps(gl: GL): ReturnType<typeof Heaps.heaps> {
  const it = soon(() => painted?.heaps(gl)), now = it.now
  return { ...it, look: (...at) => now()?.look(...at), show: (...at) => now()?.show(...at), dress: (...at) => now()?.dress(...at), sheet: () => now()?.sheet() ?? null }
}
export function meadow(gl: GL): Meadows.Meadow {
  const it = soon(() => painted?.meadow(gl)), now = it.now
  return { ...it, has: (w) => !!now()?.has(w), follow: (...all) => now()?.follow(...all), shade: (...all) => now()?.shade(...all), bind: (p) => now()?.bind(p), draw: (...all) => now()?.draw(...all), lies: (...all) => now()?.lies(...all), tries: () => now()?.tries() }
}
/** The puddles on the way: nobody looks for them before all of it is there (draw/paint.ts). */
export function pools(...of: Parameters<typeof Pools.pools>): ReturnType<typeof Pools.pools> {
  const it = soon(() => painted?.pools(...of)), now = (): ReturnType<typeof Pools.pools> => it.now()!
  return { load: it.load, dispose: it.dispose, get picture() { return now().picture }, get part() { return now().part }, set part(to) { now().part = to }, get on() { return it.now()?.on ?? null }, set on(to) { if (it.now()) now().on = to },
    look: (...how) => it.now()?.look(...how) ?? null, more: (...how) => it.now()?.more(...how), draw: (...how) => it.now()?.draw(...how), program: (...how) => it.made()!.program(...how) }
}
/** What he throws up: in the cellar that is next to nothing, and it joins with the dust (draw/paint.ts). */
export function spray(gl: GL): ReturnType<typeof Spray.spray> {
  let it: ReturnType<typeof Spray.spray> | null = null
  const now = (): typeof it => (it ??= painted?.spray(gl) ?? null)
  return { tries: () => now()?.tries(), draw: (...how) => now()?.draw(...how), dispose: () => it?.dispose() }
}
export const throwsOn: typeof Thrown.throwsOn = (...how) => thrown?.throwsOn(...how)
export const shaking: typeof Thrown.shaking = (s) => thrown?.shaking(s) ?? null
export const thrownOf: typeof Thrown.thrownOf = (s) => thrown?.thrownOf(s)
/** The relief of stuffs that nobody in the cellar is made of. */
export const reliefs: typeof Relief.reliefs = function* (...of) {
  while (!painted) yield LATER
  return yield* painted.reliefs(...of)
}
/** Where the flowers stand: worked out as the meadow is laid, and that is one of those who wait. */
export const fields: typeof Fields.fields = function* (...of) {
  while (!painted) yield
  return yield* painted.fields(...of)
}
// These belong to a map, and the cellar's has none of them.
export const brooks: typeof Brook.brooks = (gl, w) => painted?.brooks(gl, w) ?? null
export const groves: typeof Grove.groves = (gl, w) => painted?.groves(gl, w) ?? null
const bare: ReturnType<typeof Crown.crowns> = { *load() {}, *leaner() {}, follow() {}, grown: () => null, draw() {}, tries() {}, dispose() {} }
export const crowns: typeof Crown.crowns = (gl, w) => painted?.crowns(gl, w) ?? bare

// ---- he

export const stepCarried: typeof Carried.stepCarried = (...how) => carried?.stepCarried(...how)
export const drawCarried: typeof Carried.drawCarried = (...how) => carried?.drawCarried(...how)
export const drawStuck: typeof Carried.drawStuck = (...how) => carried?.drawStuck(...how)
/** The gap alone, which he feels from the first turn on. */
export const roundAt: typeof Carried.roundAt = (s, r) => carried?.roundAt(s, r) ?? (r.air || r.whole ? 1 : axle(null, bottom(r)))
export const hums: typeof Bored.hums = (...how) => idle?.hums(...how)
export const recovers: typeof Bored.recovers = (...how) => idle?.recovers(...how)
export const shakesEars: typeof Bored.shakesEars = (...how) => idle?.shakesEars(...how)
export const bored: typeof Bored.bored = (...how) => idle?.bored(...how) ?? {}

// ---- the game: the ways up to the bells, for whoever shows him one; it is evening when all the bells have rung, and two are looked at when somebody has been brought home

export const upTo: typeof Ups.upTo = (...of) => ups?.upTo(...of) ?? null
export const onUp: typeof Ups.onUp = (...of) => ups?.onUp(...of) ?? -1
export const onwardEye: typeof Pair.onwardEye = (...of) => pair?.onwardEye(...of) ?? null
export const thereEye: typeof Pair.thereEye = (...of) => pair?.thereEye(...of) ?? null
export const step: typeof Evening.step = (...of) => evening?.step(...of)
export const rung: typeof Evening.rung = (...of) => evening?.rung(...of)
export const eye: typeof Evening.eye = (...of) => evening?.eye(...of) ?? null
/** Whoever comes back in the evening waits for all of it. */
export const hour: typeof Evening.hour = (...of) => evening!.hour(...of)
