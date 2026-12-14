import { describe, expect, it } from 'vitest'
import { RateGovernor } from './rate'

/** Feeds `ms` of animation frames `frameMs` apart and readings that take `tripMs`, and returns the cap at the end. */
function run(g: RateGovernor, from: number, ms: number, frameMs: number, tripMs = 15) {
  let cap = g.cap
  for (let t = from + frameMs; t <= from + ms; t += frameMs) {
    g.frame(t, frameMs)
    g.trip(t, tripMs)
    cap = g.update(t)
  }
  return cap
}

describe('RateGovernor', () => {
  it('takes 30 readings a second while the game keeps its frame rate', () => {
    expect(run(new RateGovernor(), 0, 10_000, 16.7)).toBe(30)
  })

  it('falls to 15 when the game frames run late, and comes back after 5 s on time', () => {
    const g = new RateGovernor()
    run(g, 0, 3000, 16.7)
    expect(run(g, 3000, 2000, 33.4)).toBe(15)
    expect(run(g, 5000, 4000, 16.7)).toBe(15)
    expect(run(g, 9000, 4000, 16.7)).toBe(30)
  })

  it('falls to 15 when the tracker itself takes longer than a 30-a-second reading allows', () => {
    expect(run(new RateGovernor(), 0, 3000, 16.7, 45)).toBe(15)
  })

  it('does not count a hidden tab as a slow machine', () => {
    const g = new RateGovernor()
    run(g, 0, 3000, 16.7)
    g.frame(4000, 1000)
    expect(run(g, 4000, 1000, 16.7)).toBe(30)
  })
})
