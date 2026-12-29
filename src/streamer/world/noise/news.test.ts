import { describe, expect, it } from 'vitest'
import { news } from './news'
import { happens, newStage, tick } from './stage'

// Keys and clicks say their moments between two ticks (Game.key, the board's buttons), and rely on being heard.
describe('what the ear has not heard yet', () => {
  it('is everything once, also what is said after a tick has been heard', () => {
    const s = newStage('wheel')
    const ear = news()
    const what = () => ear.take(s).map((m) => m.kind)
    const roll = () => tick(s, { v: 1, lean: 0, floor: 'plate' })
    roll()
    ear.from(s.tick)
    happens(s, 'first')
    expect(what()).toEqual(['first'])
    happens(s, 'key')
    roll()
    happens(s, 'rules')
    expect(what()).toEqual(['key', 'rules'])
    roll()
    expect(what()).toEqual([])
  })
})
