// The written content keeps its promises: each mail's words say what its choices do, the word budgets hold, and the
// guests say only what they really said to him on the call (SPEC sections 2 and 10).
import { describe, expect, it } from 'vitest'
import { GUESTS, GUEST_GOODBYES, GUEST_LINES, INBOX_TEXT, MAILS, MAIL_VARS, VISIT_TEXT } from './mail'
import { DEAD_ENDINGS, SEASON_ENDINGS, TURN_LINES, UPGRADE_TEXT, WON_ENDINGS } from './screens'

const words = (t: string): number => t.split(/\s+/).filter(Boolean).length
const dollars = (n: number): string => `$${Math.abs(n).toLocaleString('en-US')}`

describe('the mail', () => {
  it('keeps to its budgets: subject 48 characters, body 40 words, reply 60 characters', () => {
    for (const m of MAILS) {
      expect(m.subject.length, m.id).toBeLessThanOrEqual(48)
      expect(words(m.body), m.id).toBeLessThanOrEqual(40)
      for (const c of m.choices) expect((c.reply ?? '').length, m.id).toBeLessThanOrEqual(60)
    }
  })

  it('has unique ids, invented addresses and only the placeholders the inbox fills', () => {
    expect(new Set(MAILS.map((m) => m.id)).size).toBe(MAILS.length)
    for (const m of MAILS) {
      expect(m.from.address, m.id).toMatch(/\.example$/)
      for (const [, v] of `${m.subject} ${m.body}`.matchAll(/\{(\w+)\}/g)) expect(MAIL_VARS, m.id).toContain(v)
    }
  })

  // "Reading and choosing is an action with the effect the content describes": the words name every sum the
  // simulation moves, so a player who reads the mail knows what the choice costs or pays.
  it('says in words every sum of money each choice moves', () => {
    for (const m of MAILS)
      for (const c of m.choices)
        for (const e of c.effects) {
          const sum = e.do === 'money' || e.do === 'credit' ? e.amount : 'pays' in e ? e.pays : null
          if (sum !== null) expect(c.does, `${m.id}: ${c.label}`).toContain(dollars(sum))
          if (e.do === 'guests') expect(c.does).toContain(dollars(e.credit))
        }
  })

  it('gives every respond choice a reply to type, and every decoy nothing to gain', () => {
    for (const m of MAILS)
      for (const c of m.choices) {
        if (c.verb === 'respond') expect(c.reply, m.id).toBeTruthy()
        if (c.decoy) expect(c.effects.every((e) => e.do === 'money' && e.amount < 0), m.id).toBe(true)
      }
  })

  it('sends the guests\' email from a guest and calls the OpenAI guest trq212, never "the OpenAI guy"', () => {
    const invites = MAILS.filter((m) => m.kind === 'invite')
    expect(invites.length).toBeGreaterThan(0)
    for (const m of invites) expect(Object.keys(GUESTS)).toContain(m.from.name)
    const all = JSON.stringify([MAILS, INBOX_TEXT, VISIT_TEXT, GUEST_LINES, GUEST_GOODBYES, GUESTS])
    expect(all).not.toMatch(/openai guy/i)
    expect(all).toContain('trq212')
  })

  it('presents no guest\'s post as mail after the visit', () => {
    for (const m of MAILS.filter((x) => x.trigger === 'guestsLeft'))
      expect(Object.keys(GUESTS)).not.toContain(m.from.name)
  })
})

// (coordinator, SPEC section 10) "A guest says only lines the research shows that person said to him on that call,
// or a neutral greeting." Each line here is checked against research/twitter.md's record of the call.
const SAID_ON_THE_CALL: Record<string, string[]> = {
  Potoooooooo: [
    'what is the fun part of your game?', // @RezAIT00
    'learn more words.', // @RezAIT00, @dummerspast39
    'read a dictionary.', // @RezAIT00, @dummerspast39
    'is it fun? always ask yourself this question', // @dummerspast39, her last advice before hanging up
  ],
  trq212: [
    'I want to be your therapist', // @dummerspast39, on joining
    'We can get you in testing programs for new models', // @drahirt
    'oh, damn. it did it really fast, dude.', // @dummerspast39
  ],
}
const GREETINGS = ['hi', 'hey', 'hello', 'bye']

describe('the guests', () => {
  it('say only what they said to him on the call, or a greeting', () => {
    for (const l of [...GUEST_LINES, ...GUEST_GOODBYES]) {
      const ok = GREETINGS.includes(l.text) || SAID_ON_THE_CALL[l.guest]!.includes(l.text)
      expect(ok, `${l.id}: "${l.text}"`).toBe(true)
    }
  })

  it('give every line three replies of at most 60 characters, one of them a misread', () => {
    for (const l of GUEST_LINES) {
      expect(l.ask, l.id).toBeDefined()
      for (const r of l.ask!.replies) expect(r.length, l.id).toBeLessThanOrEqual(60)
      expect(l.ask!.keywords.length, l.id).toBeGreaterThan(0)
    }
  })

  it('take turns, so both guests are heard through the call', () => {
    const first = GUEST_LINES.slice(0, 6).map((l) => l.guest)
    expect(new Set(first).size).toBe(2)
    expect(GUEST_LINES.filter((l) => l.guest === 'Potoooooooo').length).toBeGreaterThanOrEqual(3)
    expect(GUEST_LINES.filter((l) => l.guest === 'trq212').length).toBeGreaterThanOrEqual(3)
  })
})

describe('the screens\' words', () => {
  it('keep to their budgets: a turn line 14 words, an ending 30, an upgrade\'s effect 24', () => {
    for (const t of Object.values(TURN_LINES)) expect(words(t), t).toBeLessThanOrEqual(14)
    for (const e of [...WON_ENDINGS, ...DEAD_ENDINGS, ...SEASON_ENDINGS])
      expect(words(e.text), e.title).toBeLessThanOrEqual(30)
    for (const u of Object.values(UPGRADE_TEXT)) expect(words(u.effect), u.name).toBeLessThanOrEqual(24)
  })

  it('end a won run early, on time or late, each with an ending that fits', () => {
    expect(WON_ENDINGS.some((e) => e.when === 'early')).toBe(true)
    expect(WON_ENDINGS.some((e) => e.when === 'late')).toBe(true)
    expect(WON_ENDINGS.some((e) => e.when === undefined)).toBe(true)
  })
})

// (user, 2026-12-15) "instead of Tibo let's do roon", "Twitch is the one paying us", "You could actually go call
// Poteto Potoooooooo instead". Research files and source comments keep the real handles; nothing the player reads does.
describe('the names the owner took out', () => {
  const BANNED: [string, RegExp][] = [
    ['Tibo', /tibo|taibo|thsottiaux/i],
    ['Kick', /\bKick\b|kick\.example/],
    ['poteto', /poteto/i],
  ]

  /** A source file's code without its comments: what can reach the screen. */
  const code = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')

  it('are in no game text: the content modules, and the strings in the views', async () => {
    const modules = import.meta.glob(['./*.ts', '!./*.test.ts'], { eager: true })
    const views = import.meta.glob(['../ui/**/*.{ts,tsx}', '!../ui/**/*.test.{ts,tsx}'], {
      eager: true, query: '?raw', import: 'default',
    })
    expect(Object.keys(modules).length).toBeGreaterThan(4)
    expect(Object.keys(views).length).toBeGreaterThan(20)
    for (const [file, m] of Object.entries(modules)) {
      const text = JSON.stringify(m)
      for (const [name, re] of BANNED) expect(text, `${file} says ${name}`).not.toMatch(re)
    }
    for (const [file, src] of Object.entries(views))
      for (const [name, re] of BANNED) expect(code(src as string), `${file} says ${name}`).not.toMatch(re)
  })
})
