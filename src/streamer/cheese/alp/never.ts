import { Sink } from '../../deadwatch/ending/mesh'
import type * as Glitches from '../../roll/glitches'
import type * as Figures from '../../world/cast/figures/float'
import type { bays as Bays } from '../../world/draw/bay'
import type { clouds as Clouds } from '../../world/draw/clouds'
import type { hem as Hem } from '../../world/draw/hem'
import type { tufts as Tufts } from '../../world/draw/tufts'
import type { wire as Wire } from '../../world/draw/wire'
import type { bird as Bird } from '../../world/hero/bird'
import type * as Cars from '../../world/hero/car'
import type { hands as Hands } from '../../world/games/alp/hands'
import type * as Shots from '../../world/games/alp/shots'
import type { bib as Bib } from '../../world/isle/home/bib'
import type * as Drives from '../../world/ride/car'
import type { carEye as CarEye } from '../../world/ride/careye'
import type { cry as Cry } from '../../world/signs/cry'
import type { INK as Ink, measure as Measure, write as Write } from '../../world/signs/hand'
import type { saysAt as SaysAt } from '../../world/signs/names'
import type { Hat } from '../../world/types'

// What only the island has, on a page on which there is none (vite.config.ts `ALP`): for the painter the bay with the waves, clouds of cotton wool, the black room under the plate, its lawn and the edges of its roads; of him what is written on him, over
// him and before him, his hats and bugs of the old games, his cars and the ring he swims with. Nothing of it can come about on the alp; whoever asks for it all the same gets nothing.

export const bays: typeof Bays = () => ({ *load() {}, draw() {}, wear() {}, tries() {}, dispose() {} }) as unknown as ReturnType<typeof Bays>
export const clouds: typeof Clouds = function* () { return null as unknown as WebGLTexture }
export const wire: typeof Wire = () => ({ ready() {}, draw() {}, dispose() {} }) as unknown as ReturnType<typeof Wire>
/** Its lawn, and what hangs over the edges of its roads: the alp has a meadow of its own, and lays nothing along them. */
export const tufts: typeof Tufts = () => ({ draw() {}, flowers() {}, dispose() {} }) as unknown as ReturnType<typeof Tufts>, TUFT_VERTEX = '', TUFT_FRAGMENT = ''
export const hem: typeof Hem = () => ({ *lay() {}, draw() {}, dispose() {} }) as unknown as ReturnType<typeof Hem>

export const cry: typeof Cry = () => {}
export const write = (() => {}) as unknown as typeof Write, measure = (() => ({ w: 0, h: 0 })) as unknown as typeof Measure, INK = 0 as unknown as typeof Ink, saysAt = (() => null) as unknown as typeof SaysAt
export const bib: typeof Bib = () => {}
const bare: Hat = { id: '', tall: 0, weight: 0, draw() {} }, nothing = new Sink()
export const hats: readonly Hat[] = [bare], top = bare, golden = bare
export const cube: typeof Glitches.cube = nothing, missing: typeof Glitches.missing = nothing, still: typeof Glitches.still = nothing
export const bird: typeof Bird = (_m, foot) => foot
export const floatOf: typeof Figures.floatOf = () => {}
const none = (): never => { throw new Error('There are no cars on the alp.') }
export const car: typeof Cars.car = none, newCar: typeof Drives.newCar = none, stepCar: typeof Drives.stepCar = none, stepThrown: typeof Drives.stepThrown = none, carEye: typeof CarEye = none

/** And nobody plays for him here: the one who can knows every way up to every bell, and brought half the garden along. */
export const hands: typeof Hands = () => Object.assign(() => ({}), { aim: null, gave: [], goes: { narrow: 0, arrives: 0 }, way: () => [] })

/** Nor does anybody film him while he rides by himself: he does not. */
export const pilots: typeof Shots.pilots = new WeakMap(), watched: typeof Shots.watched = () => false, step: typeof Shots.step = () => {}, eye: typeof Shots.eye = () => null

/** Of cotton wool, glazed clay, jelly, tinplate, plywood and crumpled paper nobody is made here; but what reads their skins reads fur and horn too. */
export const ODD_STUFFS = ''
export { ODD_WAYS } from '../../world/draw/oddstuff'
