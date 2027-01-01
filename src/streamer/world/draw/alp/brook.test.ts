import { expect, it } from 'vitest'
import type { GL } from '../gpu'
import { drawn } from './brook'

/** A card that has compiled everything already, as it has for whoever comes a second time. */
const card = (tile: object): GL => new Proxy({ getShaderParameter: () => true, getProgramParameter: () => true, getExtension: () => null, createTexture: () => tile } as Record<string, unknown>,
  { get: (all, name: string) => all[name] ?? (/^[A-Z]/.test(name) ? name : () => ({})) }) as unknown as GL

it('the tile of the brook is there for whoever takes the first step at once and the others later, also where there is nothing to wait for', () => {
  const tile = {}, work = drawn(card(tile))
  work.next()
  let step = work.next()
  while (!step.done) step = work.next()
  expect(step.value).toBe(tile)
})
