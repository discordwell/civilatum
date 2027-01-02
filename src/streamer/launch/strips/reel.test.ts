import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { game } from '../../world/games/alp'
import { create } from '../../world/ride'
import { buildNow } from '../../world/land/build'
import type { Wheel } from '../../world/types'
import { FRAMES, pictureOf, type Feed } from './reel'
import { stands } from './scene'

const FEEDS = Object.keys(FRAMES) as Feed[]
/** How many points a webp file is across, by its head. */
function wide(file: string): { points: number; bytes: number } {
  const d = readFileSync(new URL(file, import.meta.url)), kind = d.toString('latin1', 12, 16)
  return { points: kind === 'VP8X' ? d.readUIntLE(24, 3) + 1 : d.readUInt16LE(26) & 0x3fff, bytes: d.length }
}

// The files come from shoot.mjs and the table from hand: with one picture more or less in a file the page showed each channel two halves of a picture.
test.each(FEEDS)('the file of %s has as many pictures as the page counts', (feed) => {
  const { points, bytes } = wide(`./${feed}.webp`)
  expect(points).toBe(FRAMES[feed] * 400)
  expect(bytes).toBeLessThan(150_000)
})

test.each(FEEDS)('%s never asks for a picture that is not there', (feed) => {
  for (let at = 0; at < 30; at += 1 / 24) for (const turn of [-1, at % 2.75]) {
    const i = pictureOf(feed, at, turn)
    expect(i >= 0 && i < FRAMES[feed], `${feed} at ${at.toFixed(2)}, turn ${turn.toFixed(2)}: ${i}`).toBe(true)
  }
})

// He is put onto a new wheel for each picture, and in five of the six clips that had a piece missing (an agent, 2027-01-02).
test('whoever is put somewhere for a clip on the alp has a whole cheese under him', () => {
  const s = create(buildNow(game.map), { seed: 3, ride: 'wheel' })
  stands(s, [0, 30, 0], 0, { v: 2 })
  const { whole, tab, v } = s.ride as Wheel
  expect({ whole, tab, v }).toEqual({ whole: true, tab: true, v: 2 })
})
