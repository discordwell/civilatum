// What a family takes along, by its name: how big and heavy it is, and how it is drawn. The things are places/exit's; the wedding cake
// comes in seven tiers, each a thing of its own.
import { Sink, stamp, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { BACK, FORTH, type Road } from './way'
import { PACKED, thing, THINGS, tier, type ThingId } from '../../places/exit/luggage'

export interface Good { cells: readonly [wide: number, high: number]; size: V3; weight: number }
export const TIERS = 7
const TIER: readonly Good[] = Array.from({ length: TIERS }, (_, i) => ({ cells: [4, 2], size: [3 - i * 0.34, i === TIERS - 1 ? 1.5 : 0.8, 3 - i * 0.34], weight: 1.4 - i * 0.14 }))
const tierOf = (id: string) => (id.startsWith('tier') ? Number(id.slice(4)) : -1)
export const good = (id: string): Good => (tierOf(id) >= 0 ? TIER[tierOf(id)]! : (THINGS[id as ThingId] ?? THINGS.toolbox))

const tiers: Sink[] = []
/** Drawn where it stands, its foot at the frame's origin. The lamp is always on; `on`: the TV. */
export function setDown(s: Sink, id: string, f: Frame, on = 0) {
  const i = tierOf(id)
  if (i < 0) return stamp(s, thing(id as ThingId, id === 'lamp' ? 1 : id === 'tv' && on ? 1 : undefined), f)
  if (!tiers[i]) tier((tiers[i] = new Sink()), undefined, i)
  stamp(s, tiers[i]!, f)
}

/** What is different in each round. Rounds are updates: a board under the title says which. */
export interface Round {
  /** In the order it comes to hand, and what is in the boot and on the roof already. */
  list: readonly string[]
  packed: readonly (readonly [id: string, x: number, y: number, turned: boolean])[]
  up: readonly string[]
  night: boolean
  board: string | null
  /** Who needs to go at the filling station. */
  goes: 'kid' | 'dog' | 'storm'
  /** The storm is nearer by so many metres. */
  nearer: number
  /** They come towards one. */
  against: boolean
  home: boolean
}
const EVENING: Round = { list: PACKED, packed: [], up: [], night: false, board: null, goes: 'kid', nearer: 0, against: false, home: false }
const MOVING: Round = { ...EVENING, list: ['toolbox', 'tape', 'water', 'armchair', 'suitcase', 'dogcrate', 'tv', 'clock', 'piano', 'gascan', 'lamp', 'gascan'], night: true, board: 'with piano', goes: 'dog' }
const WEDDING: Round = {
  ...EVENING, list: [], packed: [['toolbox', 2, 0, false], ['tape', 4, 0, false], ['water', 2, 1, false], ['snacks', 4, 1, false], ['suitcase', 0, 2, false], ['dogcrate', 2, 2, false]],
  up: Array.from({ length: TIERS }, (_, i) => `tier${i}`), board: 'with cake', goes: 'storm',
}
const HOME: Round = { ...EVENING, list: [], packed: WEDDING.packed, up: ['tv', 'mattress', 'suitcase'], board: 'HOME', home: true }
const MORE = ['armchair', 'suitcase', 'water', 'clock']

export const roadOf = (r: { level: number }): Road => (roundOf(r.level).home ? BACK : FORTH)

export function roundOf(level: number): Round {
  if (level < 4) return [EVENING, MOVING, WEDDING, HOME][level]!
  const r = [EVENING, MOVING, WEDDING][level % 3]!
  return { ...r, list: r.list.length ? [...r.list.slice(0, 6), ...MORE.slice(0, 2), ...r.list.slice(6), ...MORE.slice(2)] : [], nearer: 20, against: true, board: [r.board, `with more of it (${level - 3})`].filter(Boolean).join(' ') }
}
