import type { alpine as Alpine } from '../world/draw/alp'
import type { brooks as Brooks } from '../world/draw/alp/brook'
import type { crowns as Crowns } from '../world/draw/alp/crown'
import type { groves as Groves } from '../world/draw/alp/grove'
import type { COAT_FRAGMENT as CoatF, COAT_VERTEX as CoatV } from '../world/draw/alp/he'
import type { meadow as Meadow } from '../world/draw/alp/meadow'
import type { ALP_HEAVEN as Heaven } from '../world/draw/alp/sky'
import type { spray as Spray } from '../world/draw/alp/spray'
import type { stuck as Stuck, STUCK_FRAGMENT as StuckF, STUCK_VERTEX as StuckV } from '../world/draw/alp/stuck'
import type { tiles as Tiles } from '../world/draw/alp/tiles'
import type { shaking as Shaking, throwsOn as Throws, warmOf as Warm } from '../world/fx/alp'

// What the painter has for the alp alone, on the island's page, which never sees one (vite.config.ts `oneStyle`): a hundred kilobytes for which whoever opens the version before had waited (2027-01-01).

const never = (): never => { throw new Error('There is no alp on the island.') }
export const alpine: typeof Alpine = never, tiles: typeof Tiles = never, spray: typeof Spray = never
export const ALP_HEAVEN: typeof Heaven = '', COAT_VERTEX: typeof CoatV = '', COAT_FRAGMENT: typeof CoatF = '', STUCK_VERTEX: typeof StuckV = '', STUCK_FRAGMENT: typeof StuckF = ''
export const stuck: typeof Stuck = () => ({ follow() {}, draw() {}, dispose() {} }) as unknown as ReturnType<typeof Stuck>
export const meadow: typeof Meadow = () => ({ *load() {}, has: () => false, follow() {}, shade() {}, bind() {}, draw() {}, lies() {}, tries() {}, dispose() {} })
export const crowns: typeof Crowns = () => ({ *load() {}, *leaner() {}, follow() {}, grown: () => null, draw() {}, tries() {}, dispose() {} })
export const brooks: typeof Brooks = () => null
export const groves: typeof Groves = () => null
export const throwsOn: typeof Throws = () => {}, shaking: typeof Shaking = () => null, warmOf: typeof Warm = () => 0
