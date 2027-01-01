import { expect, it } from 'vitest'
import type { Mood } from '../band'
import type { How, Mixer } from '../mixer'
import { memory } from '../moments'
import type { Moment } from '../../types'
import { alpBand, alpEar, alpHeard } from '.'
import { voice } from './cast'

/** A desk that only writes down who plays what, and when. */
function desk(): { mx: Mixer; played: { t: number; how: How }[] } {
  const played: { t: number; how: How }[] = [], gain = { value: 1, setTargetAtTime() {} }
  return { played, mx: { buses: { air: { gain } }, play: (_w: unknown, t: number, how: How) => void played.push({ t, how }), quiet() {}, wind() {} } as unknown as Mixer }
}
const said = (kind: string, tick: number, what?: string): Moment => ({ kind, tick, what, weight: 4, power: 0, at: [0, 0, 0] })
const HERE = { far: 0, gain: 1, pan: 0, low: undefined, late: 0 }

// It rings for twenty seconds, and whoever pressed P in the middle of it came back to silence: every voice had been ended (a stranger found it, 2027-01-01).
it('after a pause the great bell goes on where it was', () => {
  const { mx, played } = desk(), ear = alpEar(mx)
  ear.ring(said('bell', 600, 'great'), HERE, 10)
  ear.again(780, 13)
  expect(played).toHaveLength(1)
  ear.hush(13)
  ear.again(780, 40)
  expect(played).toHaveLength(2)
  expect(played[1]!.how.from).toBeCloseTo(3)
})

// The slow tune had counted on the audio clock, which goes on in a pause: it began under the twelve that answer. And rung again it had fallen silent and begun anew.
it('the slow tune waits by the game\'s own time, and goes on when the great bell is rung again', () => {
  const { mx, played } = desk(), band = alpBand(mx), mood = { speed: 0, danger: 0, lean: 0, air: 0, high: 0, near: {}, rush: 0, lost: 0, night: 0.1, bells: 12 } satisfies Mood
  const plays = (from: number, to: number, late: number): number => { const n = played.length; for (let tick = from; tick < to; tick += 12) band.step({ k: tick / 12, t: tick / 60 + late, sec: 0.2 }, { ...mood, tick }); return played.length - n }
  band.great!(0)
  expect(plays(0, 900, 30)).toBe(0)
  expect(plays(900, 1800, 30)).toBeGreaterThan(10)
  band.great!(1800)
  expect(plays(1800, 2400, 30)).toBeGreaterThan(10)
})

// The cock on the hen house says "crow", and the ear gave him the voice of the bird.
it('a cock that crows is no crow', () => {
  expect([0, 1].map((n) => voice('cock', n))).toContain(alpHeard(said('crow', 1), memory())![0]!.w)
})
