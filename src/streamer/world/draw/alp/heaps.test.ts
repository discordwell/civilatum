import { describe, expect, it } from 'vitest'
import { cloudsAt } from '../../alp/clouds'
import { lightAt } from '../../alp/hours'
import type { V3 } from '../../types'
import { tiles } from './heaps'

const EYE: V3 = [0, 30, 100]
/** So many pictures of a day that goes on from one hour to another, a tile finished every `each` pictures: how many clouds there are to be seen and have no tile, at the worst. */
function missing(from: number, to: number, seconds: number, each: number): number {
  const whose = tiles(25), sunOf = (at: number): V3 => { const { sun, disc = sun } = lightAt(at).light as { sun: V3; disc?: V3 }; return disc }
  let worst = 0
  for (let i = -900; i < seconds * 60; i++) {
    const at = from + (to - from) * Math.max(0, i) / (seconds * 60), clouds = cloudsAt(at, 60 + i / 60, EYE)
    if (i % each === 0) { const job = whose.next(clouds, sunOf(at), false); if (job) whose.done(job) }
    if (i > 0) worst = Math.max(worst, clouds.filter((c) => c.much > 0.3 && whose.of(c).every((t) => t === undefined)).length)
  }
  return worst
}

describe('the tiles of the clouds', () => {
  it('no cloud loses the tile it is shown with because the sun goes on: every evening all of them had been gone for a second', () => {
    expect(missing(0.58, 0.72, 24, 20)).toBe(0)
    expect(missing(0.15, 0.35, 34, 20)).toBe(0)
  })
  it('makes all of them anew for whoever wants a picture of another hour, as it has to be', () => {
    const whose = tiles(25), clouds = cloudsAt(0.35, 100, EYE), noon: V3 = [0, 1, 0], west: V3 = [-1, 0, 0], made = (sun: V3): number => { let n = 0; for (let job = whose.next(clouds, sun, true); job && n < 99; job = whose.next(clouds, sun, true)) { whose.done(job); n++ } return n }
    expect(made(noon)).toBe(clouds.length * 2)
    expect(made(noon)).toBe(0)
    expect(made(west)).toBe(clouds.length * 2)
    // Half way from the light of the cellar to that of the day.
    expect(made([0.35, 0.35, 0])).toBe(clouds.length * 2)
  })
})
