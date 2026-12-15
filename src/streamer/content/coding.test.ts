import { describe, expect, it } from 'vitest'
import { BUG_IDS, FEATURE_IDS } from '../builds'
import * as C from './coding'

/** Every string anywhere in the content. */
function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v]
  if (Array.isArray(v)) return v.flatMap(strings)
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings)
  return []
}

describe('the coding content', () => {
  it('uses only the placeholders the agents fill', () => {
    const known = new Set<string>(C.PLACEHOLDERS)
    const used = strings(Object.values(C)).flatMap((s) => s.match(/\{\w+\}/g) ?? [])
    expect(used.filter((p) => !known.has(p))).toEqual([])
  })

  it('has a first, a more and a finish shout for every feature, and a fix line for every named bug', () => {
    const shouts = C.FEATURE_PROMPTS.filter((p) => p.form === 'short')
    const shout = (f: string, stage: string) => shouts.some((p) => p.feature === f && p.stage === stage)
    for (const f of FEATURE_IDS)
      for (const stage of ['first', 'more', 'finish']) expect(shout(f, stage), `${f} ${stage}`).toBe(true)
    for (const b of BUG_IDS) expect(C.FIX_PROMPTS.some((p) => p.bug === b), b).toBe(true)
  })

  it('gives every feature wrong turns with short steers, and every spell a cast', () => {
    for (const f of FEATURE_IDS) {
      expect(C.WRONG_TURNS.filter((w) => w.feature === f).length, f).toBeGreaterThanOrEqual(2)
    }
    for (const w of C.WRONG_TURNS) expect(w.steer.length, w.id).toBeLessThanOrEqual(24)
    const spells: C.SpellWord[] = ['COOK IT', 'LET HIM COOK', 'SWARM IT', 'CRANK IT', 'LOCK IN', 'FIX IT']
    spells.push('DO THE THING', 'GO GO GO')
    for (const sp of spells) expect(C.SPELL_PROMPTS.some((p) => p.spell === sp), sp).toBe(true)
  })

  it('shouts are typed lengths and rambles are long (harness.md 4)', () => {
    const shouts = C.FEATURE_PROMPTS.filter((x) => x.form === 'short')
    const rambles = C.FEATURE_PROMPTS.filter((x) => x.form === 'long' && !x.real)
    for (const p of shouts) expect(p.text.length, p.text).toBeLessThanOrEqual(64)
    for (const p of rambles) expect(p.text.length, p.text).toBeGreaterThan(150)
  })

  it('never names the OpenAI guest by description, as SPEC 2 asks', () => {
    expect(strings(Object.values(C)).filter((s) => /OpenAI guy/i.test(s))).toEqual([])
  })
})
