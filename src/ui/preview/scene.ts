// What the preview shows at a given tier and progress. Pure: the painter only reads this.
// Tiers add whole systems; progress (0..1 toward the next tier) adds detail inside a tier, so the picture never
// stands still while the player grinds.

export type TodoTile = 'none' | 'magenta' | 'missing'

export interface Scene {
  tier: number // 0..6
  p: number // 0..1
  /** Tier 0: which dev-server error is on screen (0..2); -1 above tier 0. */
  error: number
  /** Tier 1's programmer-art grid in two colours. */
  grid: { spacingBug: boolean; reveal: number; coords: boolean; cursor: boolean } | null
  terrain: boolean
  decor: boolean // trees, peaks, hill ridges, wave marks
  rivers: boolean
  shore: boolean // beaches and shallows
  polish: boolean // tier 6: lit hexes, day and night, particles, clouds, a racing turn counter
  minimap: 'none' | 'wip' | 'real'
  /** Debug FPS counter range, or null when the agents finally remove it. */
  fps: [number, number] | null
  /** Explored radius in hexes around the capital; Infinity is no fog. Continuous, so fog lifts smoothly. */
  fog: number
  fogDim: boolean // explored hexes no unit can see right now are dimmed
  units: { warrior: boolean; scout: boolean; settler: boolean; worker: boolean; rivals: boolean }
  placeholderUnits: boolean // "Warrior (1)" in a white circle
  oceanBug: boolean // the warrior walks into the sea (a real bug report, see the feed's issues)
  pathPreview: boolean
  cities: number // player cities founded, capital included
  cityPlaceholder: boolean // the newest city is still called "New City (2)"
  borders: number // the capital's territory radius; 0 draws no borders
  hud: 'none' | 'debug' | 'bar'
  endTurn: 'none' | 'default' | 'gold' | 'party'
  tech: boolean
  rivals: number // 0..2 rival empires on the map
  routes: boolean
  diplomacy: boolean
  battles: boolean
  todo: TodoTile
  tag: string
  turn: number // tier 6 races upward from here
}

export const PLAYER_CITY_MAX = 5

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)

export function sceneFor(tier: number, progress: number): Scene {
  const t = clamp(Math.floor(Number.isFinite(tier) ? tier : 0), 0, 6)
  const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 1)
  /** On from tier `tt` at progress `pp` onward. */
  const at = (tt: number, pp = 0): boolean => t > tt || (t === tt && p >= pp)

  return {
    tier: t,
    p,
    error: t === 0 ? (p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2) : -1,
    grid: t === 1 ? { spacingBug: p < 0.35, reveal: p < 0.35 ? 0.62 : 1, coords: p >= 0.2, cursor: p >= 0.7 } : null,
    terrain: at(2),
    decor: at(2, 0.2),
    rivers: at(2, 0.4),
    shore: at(2, 0.6),
    polish: t === 6,
    minimap: !at(2) ? 'none' : t === 2 && p < 0.5 ? 'wip' : 'real',
    fps: t === 1 ? [58, 61] : t === 2 ? [44, 53] : t === 3 ? [23, 34] : null,
    fog: t < 3 ? Infinity : t === 3 ? 4.2 + p * 2.6 : t === 4 ? 6.2 + p * 5 : t === 5 ? 11.5 + p * 8 : Infinity,
    fogDim: t === 3 || t === 4,
    units: { warrior: at(3), scout: at(3, 0.3), settler: at(3, 0.6), worker: at(4, 0.5), rivals: at(5, 0.15) },
    placeholderUnits: t === 3 && p < 0.5,
    oceanBug: t === 3 && p < 0.5,
    pathPreview: at(3, 0.7),
    cities: t < 4 ? 0 : t === 4 ? 1 + Math.min(PLAYER_CITY_MAX - 1, Math.floor(p * PLAYER_CITY_MAX)) : PLAYER_CITY_MAX,
    cityPlaceholder: t === 4 && p < 0.25,
    borders: t < 4 ? 0 : t === 4 ? (p < 0.15 ? 0 : p < 0.6 ? 1 : 2) : t === 5 ? 2 : 3,
    hud: t === 3 ? 'debug' : at(4) ? 'bar' : 'none',
    endTurn: t === 3 ? 'default' : t === 4 || t === 5 ? 'gold' : t === 6 ? 'party' : 'none',
    tech: at(4, 0.4),
    rivals: t < 5 ? 0 : t === 5 && p < 0.3 ? 1 : 2,
    routes: at(5, 0.2),
    diplomacy: at(5, 0.4),
    battles: at(5, 0.6),
    todo: t === 1 ? (p >= 0.5 ? 'magenta' : 'none') : t >= 2 && t <= 5 ? 'missing' : 'none',
    tag: t === 1 ? '// TODO: art' : t >= 2 && t <= 5 ? 'AI art, unreviewed' : t === 6 ? 'AI art, reviewed by AI' : '',
    turn: t === 3 ? 1 : t === 4 ? 12 + Math.floor(p * 40) : t === 5 ? 64 + Math.floor(p * 80) : t === 6 ? 150 : 0,
  }
}

/**
 * The fields the cached terrain layer depends on. When this string changes the layer is repainted (and
 * cross-faded); everything else is drawn fresh each frame.
 */
export function staticKey(s: Scene): string {
  const g = s.grid
  return [
    s.tier,
    s.error,
    g ? `${+g.spacingBug}${g.reveal}${+g.coords}` : '-',
    +s.terrain, +s.decor, +s.rivers, +s.shore, +s.polish,
    s.minimap,
    s.cities, s.borders, s.rivals, s.todo,
    Number.isFinite(s.fog) ? Math.floor(s.fog) : 'x',
  ].join('|')
}
