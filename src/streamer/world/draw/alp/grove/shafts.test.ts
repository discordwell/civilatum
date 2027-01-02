import { expect, it } from 'vitest'
import { shines } from './shafts'

const ONE = 1, ONE_MINUS_SRC_COLOR = 0x0301, SRC_ALPHA = 0x0302, ONE_MINUS_SRC_ALPHA = 0x0303

// Between the trunks of the wood stood dark bars: a beam had been laid over the bright mist behind it, and was less bright than that (2027-01-01).
it('has no beam that is darker than what is behind it', () => {
  let by: readonly number[] = []
  shines({ ONE, ONE_MINUS_SRC_COLOR, blendFunc: (...to) => { by = to } })
  const part = (f: number, c: number, a: number): number => ({ [ONE]: 1, [ONE_MINUS_SRC_COLOR]: 1 - c, [SRC_ALPHA]: a, [ONE_MINUS_SRC_ALPHA]: 1 - a })[f]!
  for (const light of [0, 0.05, 0.3, 0.64, 1]) for (const cover of [0, 0.2, 0.8]) for (const behind of [0, 0.1, 0.5, 0.9, 1]) {
    const c = light * cover, seen = c * part(by[0]!, c, cover) + behind * part(by[1]!, c, cover)
    expect(seen).toBeGreaterThanOrEqual(behind)
    expect(seen).toBeLessThanOrEqual(1)
  }
})
