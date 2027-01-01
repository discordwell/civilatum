import { expect, it } from 'vitest'
import { bellsOf, TWELVE } from '../../alp/bells'
import { alpHats } from '../../alp/hats/index'
import { brought } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State, V3, World } from '../../types'
import { game, type Rules } from '.'
import { hands, stand } from './hands'

const w: World = buildNow(game.map)
function begins(kept?: unknown): { s: State; r: Rules; goes(keys: Input | 'hands', until: () => boolean, most: number): number } {
  const s = create(w, { seed: 3, ride: 'wheel' }), r = (s.game = game.begin(s, w, 0, kept)) as Rules, me = hands('good', 3)
  return { s, r, goes(keys, until, most) {
    const from = s.tick
    while (!until() && s.tick - from < most) { const k = game.input!(r, s, w, keys === 'hands' ? me(r, s, w) : keys); step(w, s, k); game.step(r, s, w, k) }
    return s.tick - from
  } }
}

// No key had ended the film: the engine's keys are taken from him while he sleeps, and the rules had looked at those (2026-12-31).
it('the first key wakes him at once, and W alone takes him out of the cellar and to the first bell in half a minute', () => {
  const { r, goes } = begins()
  expect(goes({}, () => false, 60)).toBe(60)
  expect(r.first?.is).toBe('sleeps')
  goes({ drive: 1 }, () => false, 2)
  expect(r.first?.is).not.toBe('sleeps')
  expect(goes({ drive: 1 }, () => r.bells.length > 0, 60 * 30)).toBeLessThan(60 * 30)
})

// He had stood under one, it rang again and again, and nobody gave him the keys back (2026-12-31).
it('a bell rings once for whoever stays under it, and lets him go again', () => {
  const { s, r, goes } = begins()
  // One that hangs so low that he reaches it standing on the ground, and not the one in the door, which he has rung on his way out.
  const b = bellsOf(w).map((a) => a.bell).filter((o) => o.id !== 'yard').find(({ at: [x, y, z] }) => { const g = w.solid.under(x, y - 3, z); return g && y - g.y < 6 })!
  goes({ drive: 1 }, () => r.first?.is === 'out', 60 * 30)
  Object.assign(s.ride, { at: [b.at[0], w.solid.under(b.at[0], b.at[1] - 3, b.at[2])!.y, b.at[2]], v: 0 })
  goes({}, () => false, 60 * 6)
  expect(s.moments.filter((m) => m.kind === 'bell' && m.what === b.id)).toHaveLength(1)
  expect(s.held ?? null).toBeNull()
})

// Each place hangs its own, and one had hung just out of his reach (2026-12-31).
it('every bell rings for whoever stands right under it', () => {
  // (One that hangs on what moves, an ox or a twig that gives, or over it, as over the stones of the cairn, has a check where it hangs.)
  for (const { bell: b } of bellsOf(w).filter((a) => !a.bell.on && a.bell.id !== 'cairn')) {
    const { s, r, goes } = begins({ bells: ['yard'], at: [0, 23, 90, 0] })
    goes({}, () => false, 2)
    r.bells = []
    Object.assign(s.ride, { at: stand(w, s, b), v: 0 })
    goes({}, () => s.moments.some((m) => m.kind === 'bell' && m.what === b.id), 30)
    expect(s.moments.some((m) => m.kind === 'bell' && m.what === b.id), b.id).toBe(true)
  }
})

it('whoever comes back has his bells, his hats, whoever he has brought home, his hour and his place', () => {
  const kept = { bells: ['yard', 'mill'], hats: ['cork', 'duck'], home: ['snail'], hour: 0.2, at: [120, 20, 120, 1] }, { s, r } = begins(kept)
  // A rubber duck is of the island, and stays there.
  expect(s.hats).toEqual(['cork'])
  expect(r.bells).toEqual(kept.bells)
  expect(brought(s, 'snail')).toBe(true)
  expect(game.keep!(r, s)).toMatchObject({ bells: kept.bells, home: ['snail'], hour: 0.2 })
  expect(Math.hypot(s.ride.at[0] - 120, s.ride.at[2] - 120)).toBeLessThan(0.1)
})

it('when all have rung the way to the great one is open, and after it they are all together, and it is night', () => {
  const p = w.spots['alp.wire'] ?? w.spots['rocks.wire']!, { r, goes } = begins({ bells: [...TWELVE], home: ['snail'], hour: 0.7, at: [...p.at, p.yaw] }), seen: string[] = []
  goes('hands', () => { if (r.eve && seen.at(-1) !== r.eve.is) seen.push(r.eve.is); return r.eve?.is === 'night' }, 60 * 60 * 6)
  expect(seen).toEqual(['calls', 'rings', 'back', 'feast', 'night'])
})

// The stones of the cairn give, so they are somebody's and no part of the map: as its bell rang he was held, and sank ten metres through them (2027-01-01).
it('whoever is held while a bell rings stays on what he stands on', () => {
  const b = bellsOf(w).find((a) => a.bell.id === 'cairn')!.bell, { s, goes } = begins({ bells: ['yard'], at: [b.at[0], b.at[1] - 4, b.at[2] + 1, 0] }), me = (): { near: boolean } => s.cast['bell.cairn'] as { near: boolean }
  goes({}, () => false, 3)
  Object.assign(s.ride, { at: [b.at[0], b.at[1] - 4, b.at[2] + 1], v: 0, air: 0 })
  goes({}, () => { me().near = true; return false }, 90)
  const [, stands] = s.ride.at
  me().near = false
  goes({}, () => false, 60)
  expect([s.held, Math.round(s.ride.at[1] - stands)]).toEqual(['bell', 0])
})

// The toadstool smokes and the flowers lose petals as he falls, and ask where they sit: for any but the lowest hat there was no answer, and the game stopped (2027-01-01).
it('he may fall with any hat of the alp over another one', () => {
  for (const { id } of alpHats) {
    const { s, goes } = begins({ bells: ['yard'], hats: ['acorn', id], at: [13, 22, 100, 0] })
    goes({}, () => false, 20)
    // He is pushed over, however well he balances.
    Object.assign(s.ride, { lean: 1.3, leanV: 4 })
    goes({}, () => !!s.fall, 120)
    expect(s.fall, id).not.toBeNull()
    goes({}, () => !s.fall, 400)
  }
})
