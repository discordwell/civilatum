import { expect, test } from 'vitest'
import { CORNER, PART, Plant } from './leafage'
import { EARED } from './plants'

// A stalk is bent on the card, each of its corners by how far up it is: whatever sits on it is where the stalk really goes, and a stalk of one piece is the straight line from its root to its tip.

test('from afar an ear sits on its stalk: no piece of that is so long that it runs past what hangs on it', () => {
  const loose: string[] = []
  for (const { id, draw } of EARED) for (const soon of [false, true]) {
    const p = new Plant(), stalk = new Set<number>([0]), heads = new Set<number>()
    draw(p, 2, soon)
    for (let i = 0; i < p.data.length; i += CORNER) {
      const up = p.data[i + 3]!, band = Math.hypot(p.data[i + 4]!, p.data[i + 5]!, p.data[i + 6]!) < 0.1
      if (band && Math.floor(p.data[i + 7]!) === PART.stalk) stalk.add(up)
      else if (up > 0.3 && up < 1) heads.add(up)
    }
    const rows = [...stalk].sort((a, b) => a - b)
    for (const at of heads) {
      const over = rows.find((r) => r >= at - 1e-6), under = rows.filter((r) => r <= at + 1e-6).at(-1)!
      if (over !== undefined && over - under > 0.5) loose.push(`${id}${soon ? ', on a weaker machine' : ''}: at ${at.toFixed(2)} its stalk is one piece from ${under} to ${over}`)
    }
  }
  expect([...new Set(loose)]).toEqual([])
})
