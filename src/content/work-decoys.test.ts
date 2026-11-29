// Every email has a reply of its own, so mashing never tells you what kind of email it is: reply emails carry
// replyText (work.ts), every other email a decoy (work-decoys.ts), and the two read about the same length.
import { describe, expect, it } from 'vitest'
import { EMAILS } from './work'
import { DECOY_REPLIES } from './work-decoys'

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2
}
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length

describe('every email has exactly one reply text', () => {
  it.each(EMAILS.map((e) => [e.id, e] as const))('%s', (_id, e) => {
    const own = e.replyText !== undefined && e.replyText.length > 0
    const decoy = Object.hasOwn(DECOY_REPLIES, e.id)
    expect(own !== decoy, own ? 'a reply email with a decoy too' : 'no reply text from either source').toBe(true)
    expect(own).toBe(e.kind === 'reply')
  })

  it('has no decoy for an email that does not exist', () => {
    const ids = new Set(EMAILS.map((e) => e.id))
    expect(Object.keys(DECOY_REPLIES).filter((id) => !ids.has(id))).toEqual([])
  })
})

describe('decoys pass for real replies', () => {
  const real = EMAILS.flatMap((e) => (e.replyText ? [e.replyText.length] : []))
  const fake = Object.values(DECOY_REPLIES).map((t) => t.length)

  it('run 40 to 110 characters', () => {
    for (const [id, text] of Object.entries(DECOY_REPLIES)) expect(text.length, id).toBeGreaterThanOrEqual(40)
    for (const [id, text] of Object.entries(DECOY_REPLIES)) expect(text.length, id).toBeLessThanOrEqual(110)
  })

  it('have about the same length as the real ones', () => {
    expect(Math.abs(median(fake) - median(real))).toBeLessThanOrEqual(5)
    expect(Math.abs(mean(fake) - mean(real))).toBeLessThanOrEqual(5)
    expect(Math.max(...fake)).toBeLessThanOrEqual(Math.max(...real) + 5)
  })

  it('end the way real replies end: no decoy asks a question that no real reply would', () => {
    const ends = new Set(EMAILS.flatMap((e) => (e.replyText ? [e.replyText.at(-1)] : [])))
    for (const [id, text] of Object.entries(DECOY_REPLIES)) expect(ends.has(text.at(-1)), id).toBe(true)
  })

  it('never hand over a secret, which would say "phish" once typed out', () => {
    const secret = /password|\bPIN\b|\bkeys?\b|routing number|bank details|antivirus is off/i
    for (const e of EMAILS) if (e.replyText) expect(e.replyText, e.id).not.toMatch(secret)
    for (const [id, text] of Object.entries(DECOY_REPLIES)) expect(text, id).not.toMatch(secret)
  })

  it('never name what kind of email they answer', () => {
    for (const [id, text] of Object.entries(DECOY_REPLIES)) expect(text, id).not.toMatch(/\b(phish\w*|approved?|denied|deny|archived?|fyi|spam|scam)\b/i)
  })
})
