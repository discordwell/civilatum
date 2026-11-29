import { describe, expect, it } from 'vitest'
import { HEADLINES } from './feed'
import { TIERS } from './tiers'

// Regression: the night newspaper named the era before the one you reached. The era headlines were tagged one
// tier too high, so reaching the Medieval Era printed 'Civilatum Enters the Classical Era'.
describe('era headlines', () => {
  const eraWord = (era: string) => era.replace(/ Era$/, '')

  it('name the era of the tier they are tagged with, and no other', () => {
    const tagged = HEADLINES.filter((h) => h.tier !== undefined)
    expect(tagged.length).toBeGreaterThan(0)
    for (const h of tagged) {
      const named = TIERS.filter((t) => new RegExp(`\\b${eraWord(t.era)}\\b`).test(h.text)).map((t) => t.tier)
      expect({ id: h.id, named }).toEqual({ id: h.id, named: [h.tier] })
    }
  })

  it('leave untagged headlines free of era names, since they print on any tier', () => {
    for (const h of HEADLINES.filter((x) => x.tier === undefined)) {
      for (const t of TIERS) expect(h.text, h.id).not.toMatch(new RegExp(`\\b${eraWord(t.era)}\\b`))
    }
  })
})
