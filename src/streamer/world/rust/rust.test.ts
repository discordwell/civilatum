import { expect, it } from 'vitest'
import { lent, machine, plans } from './index'

it('lends an array to the Rust and has its room back afterwards', async () => {
  const m = await machine(await plans()), a = Float32Array.from({ length: 300_000 }, (_, i) => i / 3)
  const first = lent(m, a, (at) => {
    expect(at % 16).toBe(0)
    expect(new Float32Array(m.memory.buffer, at, a.length)).toEqual(a)
    return at
  })
  const holds = m.memory.buffer.byteLength
  for (let i = 0; i < 40; i++) expect(lent(m, a, (at) => at)).toBe(first)
  expect(m.memory.buffer.byteLength).toBe(holds)
})
