import { describe, expect, it } from 'vitest'
import { BREACH_ENDINGS, BROKE_ENDINGS, FIRED_ENDINGS, WON_ENDINGS } from './endings'

// Regression: 'Quietly Shipped' said 'Released Saturday at 7:42 PM' for a ship at 10:30 AM on a weekday. An
// ending is picked without regard to when the run ended, so none may name a weekday or a clock time.
describe('ending texts', () => {
  it('name no weekday or clock time', () => {
    for (const e of [...WON_ENDINGS, ...FIRED_ENDINGS, ...BREACH_ENDINGS, ...BROKE_ENDINGS]) {
      expect(e.text, e.title).not.toMatch(/\b(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b|\b\d{1,2}:\d{2}\b/)
    }
  })
})
