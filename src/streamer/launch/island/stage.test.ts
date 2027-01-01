import { expect, test } from 'vitest'
import { hats } from '../../world/hats'
import { lens } from '../../world/land/lens'
import { towerHigh } from '../../world/ride/hats'
import type { State } from '../../world/types'
import { launch } from '../timing'
import { TOP } from './beats'
import { eyeAt, him } from './stage'

// A hat that becomes higher, or one more of them, moves the top of the tower out of the picture and nobody sees it in the code.
test.each([[1054, 593], [527, 593], [346, 221]])('all of his hats are in the picture of the show, in %i by %i', (w, h) => {
  for (const n of [0, 9, hats.length]) {
    const tower = towerHigh({ hats: hats.slice(0, n).map((x) => x.id) } as State)
    for (let t = 0; t < launch.upload; t += 0.05) {
      const { high, tall } = him(t)
      const top = lens(eyeAt(t, w / h, tower), w, h).see([TOP[0], TOP[1] + high + (3.5 + tower) * tall, TOP[2]])!
      expect(top.y, `${n} hats at ${t.toFixed(2)} s`).toBeGreaterThan(0)
    }
  }
})
