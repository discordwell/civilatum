import { expect, it } from 'vitest'
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import { fetchRivals } from '../places/runner/rival'
import { meOf } from '../places/runner/rival/state'
import { create, step } from '../ride'
import type { State, World } from '../types'
import type { Beat } from './beat'
import { RIDES } from './ends.list'

const w = buildNow(MAPS.island!)
/** The same island, and no ride of it has a last beat. */
const bare: World = { ...w, actors: w.actors.filter((a) => !a.id.endsWith('.last')) }
const rideOf = (id: string) => RIDES.find((r) => r.id === id)!

function begins(world: World, id: string): State {
  const ride = rideOf(id), s = create(world, { seed: 1, ride: 'wheel', at: ride.at(world) })
  s.ride.v = ride.v ?? 6
  return s
}
/** To its end and so many ticks more: where he is in each, how fast, and how he leans. */
function goes(world: World, s: State, id: string, more: number): string[] {
  const ride = rideOf(id), hand = ride.hand?.(world, 1), out: string[] = []
  let end = 0
  for (let i = 0; i < 60 * 60 && (!end || s.tick < end + more); i++) {
    step(world, s, hand?.(s) ?? { drive: 1 })
    if (!end && ride.over(s, world)) end = s.tick
    out.push([...s.ride.at, s.ride.v, s.ride.yaw, s.ride.kind === 'wheel' ? s.ride.lean : 0, Number(!!s.fall)].map((v) => v.toFixed(6)).join())
  }
  expect(end, id).toBeGreaterThan(0)
  return out
}

it('a last beat is seen and does nothing to him: he goes where he would have gone without it', () => {
  for (const id of ['rainbow', 'wash', 'loop', 'half pipe', 'tow', 'pit', 'chute', 'dive']) {
    const s = begins(w, id), beaten = goes(w, s, id, 150)
    expect(Object.entries(s.cast).filter(([k, m]) => k.endsWith('.last') && (m as Beat).n === 1).length, id).toBeGreaterThan(0)
    expect(beaten, id).toEqual(goes(bare, begins(bare, id), id, 150))
  }
}, 60_000)

// "The carpet runs out in a fringe in the meadow, a line of socks hangs across, and that was it: no board, no cheer." It was his time that hung there, nine metres up (a stranger, 2026-12-31).
it('whoever comes down the rag road goes through the washing, and has some of it on him: a sock with a figure of his time, and the next time all of the line', async () => {
  await fetchRivals()
  for (const [n, what] of [[0, 'sock'], [1, 'line']] as const) {
    const s = begins(w, 'carpet')
    goes(w, s, 'carpet', 1)
    if (n) meOf(s)!.beat = { tick: s.tick - 600, n }
    for (let i = 0; i < 200 && !meOf(s)!.took; i++) step(w, s, { drive: 1 })
    const { took, last } = meOf(s)!
    expect([took?.what, (last!.ticks / 60).toFixed(1).includes(took?.figure ?? '-')]).toEqual([what, true])
  }
}, 60_000)
