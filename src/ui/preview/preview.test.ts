import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mix } from './draw'
import { neighborCR } from './hex'
import { paintHud } from './hud'
import { hudBands, minimapRect, overlaps } from './layout'
import { paintLive } from './live'
import { sceneFor } from './scene'
import type { Scene } from './scene'
import { paintMinimap, paintTerrain } from './terrain'
import { aspectOf, buildWorld, isWater } from './world'
import type { World } from './world'

const SIZES: [number, number][] = [[480, 270], [456, 256], [1440, 840], [1440, 900], [800, 500], [300, 600]]

describe('what each tier shows', () => {
  it('tier 0 is a dev-server error over an empty page', () => {
    const s = sceneFor(0, 0.5)
    expect(s.error).toBeGreaterThanOrEqual(0)
    expect(s.terrain || s.grid !== null).toBe(false)
  })
  it('tier 1 is a flat grid in two colours with a debug FPS counter', () => {
    const s = sceneFor(1, 0.5)
    expect(s.grid).not.toBeNull()
    expect(s.terrain).toBe(false)
    expect(s.fps).not.toBeNull()
  })
  it('tier 2 has real terrain, rivers, coasts and a minimap', () => {
    const s = sceneFor(2, 1)
    expect([s.terrain, s.rivers, s.shore, s.minimap]).toEqual([true, true, true, 'real'])
  })
  it('tier 3 has units under fog, and starts with agent-made placeholders', () => {
    expect(sceneFor(3, 0).placeholderUnits).toBe(true)
    expect(sceneFor(3, 0).oceanBug).toBe(true)
    const s = sceneFor(3, 1)
    expect(s.units.warrior && Number.isFinite(s.fog)).toBe(true)
    expect(s.placeholderUnits || s.oceanBug).toBe(false)
  })
  it('tier 4 has named cities, borders, a resource bar and a tech hint', () => {
    expect(sceneFor(4, 0).cityPlaceholder).toBe(true)
    const s = sceneFor(4, 1)
    expect(s.cities).toBeGreaterThan(1)
    expect(s.borders).toBeGreaterThan(0)
    expect([s.hud, s.tech]).toEqual(['bar', true])
  })
  it('tier 5 has rivals, trade routes, diplomacy and battles', () => {
    const s = sceneFor(5, 1)
    expect([s.rivals, s.routes, s.diplomacy, s.battles]).toEqual([2, true, true, true])
  })
  it('tier 6 is polished: no debug counter, no placeholders, no missing texture', () => {
    const s = sceneFor(6, 0)
    expect(s.polish).toBe(true)
    expect([s.fps, s.todo, s.placeholderUnits, s.cityPlaceholder]).toEqual([null, 'none', false, false])
  })
  it('never takes a feature away as the game grows', () => {
    const rank = { none: 0, wip: 1, real: 2 } as const
    const grows = (s: Scene): number[] => [
      +s.terrain, +s.decor, +s.rivers, +s.shore, rank[s.minimap],
      +s.units.warrior, +s.units.scout, +s.units.settler, +s.units.worker, +s.units.rivals,
      s.cities, s.borders, s.rivals, +s.routes, +s.diplomacy, +s.battles, +s.tech, +s.pathPreview,
    ]
    let prev = grows(sceneFor(0, 0))
    for (let tier = 0; tier <= 6; tier++) {
      for (let p = 0; p <= 1; p += 0.05) {
        const now = grows(sceneFor(tier, p))
        now.forEach((v, k) => expect(v, `field ${k} at tier ${tier} progress ${p.toFixed(2)}`).toBeGreaterThanOrEqual(prev[k]!))
        prev = now
      }
    }
  })
  it('clamps props it cannot use', () => {
    expect(sceneFor(Number.NaN, Number.NaN)).toEqual(sceneFor(0, 0))
    expect(sceneFor(9, 4)).toEqual(sceneFor(6, 1))
    expect(sceneFor(2.7, -1)).toEqual(sceneFor(2, 0))
  })
})

describe('the world', () => {
  it('is the same every time for the same size', () => {
    const a = buildWorld(480, 270)
    const b = buildWorld(480, 270)
    expect(Array.from(a.terrain)).toEqual(Array.from(b.terrain))
    expect(a.cities).toEqual(b.cities)
    expect(a.rivers).toEqual(b.rivers)
  })

  it.each(SIZES)('at %ix%i has a western sea, rivers, the player and two rivals', (w, h) => {
    const world = buildWorld(w, h)
    expect(world.cities[0]!.length).toBeGreaterThanOrEqual(4)
    expect(world.cities[1]!.length).toBeGreaterThanOrEqual(1)
    expect(world.cities[2]!.length).toBeGreaterThanOrEqual(1)
    expect(world.rivers.length).toBeGreaterThanOrEqual(1)
    expect(isWater(world.terrain[world.capital]!)).toBe(false)
    const westSea = Array.from(world.terrain).some((t, i) => world.inView[i] && isWater(t) && world.cx[i]! < w * 0.25)
    expect(westSea).toBe(true)
    expect(world.battle).not.toBeNull()
  })

  it.each(SIZES)('at %ix%i keeps cities apart and clear of the HUD', (w, h) => {
    const world = buildWorld(w, h)
    const all = world.cities.flat()
    const mini = minimapRect(w, h, aspectOf(world.cols, world.rows))
    const bands = hudBands(w, h)
    for (const c of all) {
      const x = world.cx[c.hex]!
      const y = world.cy[c.hex]!
      expect(y).toBeGreaterThan(bands.top)
      expect(y).toBeLessThan(h - bands.bottom)
      expect(overlaps({ x: x - 2, y: y - 2, w: 4, h: 4 }, mini)).toBe(false)
      for (const d of all) if (d !== c) expect(hexSteps(world, c.hex, d.hex)).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(SIZES)('at %ix%i walks units hex by hex over land, except the warrior who walks into the sea', (w, h) => {
    const world = buildWorld(w, h)
    const { patrol, scout, settlers, worker, rival, wet } = world.paths
    for (const path of [patrol, scout, worker, ...settlers.filter((p) => p.length > 0), ...rival.filter((p) => p.length > 0)]) {
      expect(path.length).toBeGreaterThan(0)
      path.forEach((j, k) => {
        expect(isWater(world.terrain[j]!)).toBe(false)
        if (k > 0) expect(adjacent(world, path[k - 1]!, j)).toBe(true)
      })
    }
    expect(isWater(world.terrain[wet[wet.length - 1]!]!)).toBe(true)
    wet.forEach((j, k) => k > 0 && expect(adjacent(world, wet[k - 1]!, j)).toBe(true))
  })
})

function adjacent(world: World, a: number, b: number): boolean {
  const c = a % world.cols
  const r = Math.floor(a / world.cols)
  return [0, 1, 2, 3, 4, 5].some((k) => {
    const [nc, nr] = neighborCR(c, r, k)
    return nr * world.cols + nc === b
  })
}

function hexSteps(world: World, a: number, b: number): number {
  // breadth-first over the grid, ignoring terrain
  const seen = new Set([a])
  let frontier = [a]
  for (let d = 0; frontier.length > 0; d++) {
    if (frontier.includes(b)) return d
    const next: number[] = []
    for (const i of frontier) for (let k = 0; k < 6; k++) {
      const j = world.nb[i * 6 + k]!
      if (j >= 0 && !seen.has(j)) {
        seen.add(j)
        next.push(j)
      }
    }
    frontier = next
  }
  return Infinity
}

describe('colours', () => {
  it('can mix a mix (the night tint is a mix of mixes)', () => {
    const dusk = mix('#ffffff', '#ffb37a', 0.5)
    expect(dusk).toMatch(/^#[0-9a-f]{6}$/)
    expect(mix(dusk, '#5d62b4', 0)).toBe(dusk)
  })
})

// ---------- painting every tier through a context that records nothing but must not throw ----------
function fakeContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => {} }
  const target: Record<string, unknown> = {
    measureText: (text: string) => ({ width: String(text).length * 6 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => ({}),
    getLineDash: () => [],
  }
  return new Proxy(target, {
    get: (t, key) => (key in t ? t[key as string] : () => {}),
    set: (t, key, value) => {
      t[key as string] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D
}

describe('painting', () => {
  const realDocument = (globalThis as { document?: unknown }).document
  beforeAll(() => {
    ;(globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeContext() }) }
  })
  afterAll(() => {
    ;(globalThis as { document?: unknown }).document = realDocument
  })

  it.each([[480, 270], [1440, 900], [160, 90]])('draws every tier at %ix%i without throwing', (w, h) => {
    const world = buildWorld(w, h)
    for (let tier = 0; tier <= 6; tier++) {
      for (const p of [0, 0.3, 0.5, 0.7, 1]) {
        const s = sceneFor(tier, p)
        const ctx = fakeContext()
        paintTerrain(ctx, world, s)
        paintMinimap(ctx, world, s, 80, 50)
        for (const t of [0, 1.7, 9.3, 21, 400]) {
          paintLive(ctx, world, s, t)
          paintHud(ctx, world, s, t, null)
        }
      }
    }
  })
})
