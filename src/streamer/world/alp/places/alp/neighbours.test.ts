import { expect, it } from 'vitest'
import type { Actor, Site, State, V3, World } from '../../../types'
import { finches, type Charm } from './finches'
import { weasel, type Den } from './weasel'

// Those who live beside the path have each a mind of a few ticks and numbers, and nothing stands still in it for good: whoever has flown up comes back, whoever is asked answers once.

const world = { land: { half: 512, cell: 512, side: 3, y: new Float32Array(9) } } as unknown as World
/** One of them on level ground, and he before it. `him` says at each tick where he is and how fast. */
function lives<S>(put: (site: Site) => void) {
  let a!: Actor<S>
  put({ land: () => 0, actor: (one: Actor<S>) => { a = one } } as unknown as Site)
  let seed = 7
  const s = { tick: 0, dice: 11, moments: [], cast: {}, hats: [], sway: [], fall: null, rail: null, game: null, night: 0, ride: { kind: 'wheel', at: [0, 0, 60], v: 0, yaw: 0, radius: 1.3, crouch: 0, lean: 0, pitch: 0, roll: 0 } } as unknown as State
  const me = a.begin(() => (seed = (seed * 16807) % 2147483647) / 2147483647)
  const said: string[] = []
  const go = (ticks: number, at: V3, v: number): void => {
    Object.assign(s.ride, { at, v })
    for (let i = 0; i < ticks; i++) { s.tick++; const n = s.moments.length; a.step(me, s, world); said.push(...s.moments.slice(n).map((m) => m.kind)) }
  }
  return { me, s, go, said, squeak: () => a.heard!(me, s, world) }
}
const SEATS: readonly V3[] = [[0, 7, 0], [2, 6, 1], [4, 8, 0], [6, 5, 1], [8, 7, 0], [10, 6, 1], [12, 8, 0]]
const HOLES = [[0, 4], [7, 8], [-8, 6], [15, 5]].map(([x, y]) => ({ at: [x, y, 0] as unknown as V3, yaw: -Math.PI / 2 }))

it('lets the goldfinches come back, each to a thistle of its own, once he has gone', () => {
  const { me, go } = lives<Charm>((site) => finches(site, 'f', SEATS))
  go(60, [0, 0, 60], 0)
  go(12, [5, 0, 12], 8)
  expect(me.birds.every((b) => b.does === 'away')).toBe(true)
  go(1500, [200, 0, 200], 8)
  expect(me.birds.filter((b) => b.does !== 'sits' && b.does !== 'hops')).toEqual([])
  expect(new Set(me.birds.map((b) => b.seat)).size).toBe(me.birds.length)
})
it('sends the boldest first to whoever stands still, and leaves nobody on his helmet', () => {
  const { me, go, said } = lives<Charm>((site) => finches(site, 'f', SEATS))
  go(12, [5, 0, 12], 8)
  let first = -1
  for (let i = 0; i < 1500 && first < 0; i++) { go(1, [5, 0, 9], 0); first = me.birds.findIndex((b) => b.does === 'sits') }
  expect(first).toBe(0)
  go(1500, [5, 0, 9], 0)
  expect(said).toContain('finch-lands')
  expect(me.birds.every((b) => b.seat >= 0)).toBe(true)
})
it('answers a squeak once, from a hole where the weasel is not', () => {
  const { me, go, said, squeak } = lives<Den>((site) => weasel(site, 'w', HOLES))
  go(20, [0, 0, 20], 0)
  squeak()
  squeak()
  go(300, [0, 0, 20], 0)
  expect(said.filter((k) => k === 'weasel-squeaks')).toHaveLength(1)
  expect(me.told).toBe(0)
})
it.each([['goldfinches', (site: Site) => finches(site, 'x', SEATS)], ['the weasel', (site: Site) => weasel(site, 'x', HOLES)]] as const)('runs again tick for tick: %s', (_, put) => {
  const run = (): string => { const { me, go, squeak } = lives(put); go(300, [4, 0, 20], 0); squeak(); go(400, [4, 0, 14], 6); go(900, [4, 0, 14], 0); return JSON.stringify(me) }
  expect(run()).toBe(run())
})
