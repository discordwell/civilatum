// The written content keeps its promises: each mail's words say what its choices do, the word budgets hold, and the
// guests say only what they really said to him on the call (SPEC sections 2 and 10).
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GUESTS, GUEST_PARTS, INBOX_TEXT, MAILS, MAIL_VARS, ROSTER, VISIT_TEXT } from './mail'
import { TURN_LINES, UPGRADE_TEXT, WON_ENDINGS } from './screens'
import { INBOX, scales } from '../sim/systems/inbox'
import { CHANNEL_TOKENS } from '../identity/tokens'

const words = (t: string): number => t.split(/\s+/).filter(Boolean).length

// (user, 2026-12-19) The owner's sentence, word for word, his spelling of "millenials" included.
const OWNER_PITCH = 'but you still have some name recognition with millenials and we\'d like to do a shoot with you using '
  + 'some of our products like bathtub stability bars and large button phones'
const dollars = (n: number): string => `$${Math.abs(n).toLocaleString('en-US')}`

describe('the mail', () => {
  // The washed streamer's first mail carries the owner's sentence (31 words) and her voice around it.
  it('keeps to its budgets: subject 48 characters, body 40 words (50 with the owner\'s sentence), reply 60', () => {
    for (const m of MAILS) {
      expect(m.subject.length, m.id).toBeLessThanOrEqual(48)
      expect(words(m.body), m.id).toBeLessThanOrEqual(m.body.includes(OWNER_PITCH) ? 50 : 40)
      for (const c of m.choices) expect((c.reply ?? '').length, m.id).toBeLessThanOrEqual(60)
    }
  })

  it('has unique ids, invented addresses and only the placeholders the inbox fills', () => {
    expect(new Set(MAILS.map((m) => m.id)).size).toBe(MAILS.length)
    const fills = [...MAIL_VARS, ...CHANNEL_TOKENS] // the channel's name too, which mailText.fill puts in last
    for (const m of MAILS) {
      expect(m.from.address, m.id).toMatch(/\.example$/)
      for (const [, v] of `${m.subject} ${m.body}`.matchAll(/\{(\w+)\}/g)) expect(fills, m.id).toContain(v)
    }
  })

  // "Reading and choosing is an action with the effect the content describes": the words name every sum the
  // simulation moves, so a player who reads the mail knows what the choice costs or pays. Pay scales with the channel
  // (sim/systems/inbox INBOX.payKinds), so its words name it {pay}, the mail's own amount as the inbox scaled it; a
  // fixed sum is written out.
  it('says in words every sum of money each choice moves', () => {
    for (const m of MAILS)
      for (const c of m.choices)
        for (const e of c.effects) {
          const sum = e.do === 'money' || e.do === 'credit' ? e.amount : 'pays' in e ? e.pays : null
          const scaled = sum !== null && sum > 0 && scales(m)
          if (scaled) expect(sum, `${m.id}: the sum {pay} names`).toBe(m.amount)
          if (sum !== null) expect(c.does, `${m.id}: ${c.label}`).toContain(scaled ? '{pay}' : dollars(sum))
          if (e.do === 'guests') expect(c.does).toContain(dollars(e.credit))
        }
    // and nothing names {pay} that has no pay to name
    for (const m of MAILS) {
      const words = [m.subject, m.body, ...m.choices.map((c) => c.does)].join(' ')
      if (words.includes('{pay}')) expect(INBOX.payKinds, m.id).toContain(m.kind)
      if (scales(m)) expect(words, m.id).not.toContain(dollars(m.amount!))
    }
  })

  // play-w3f and verify-teach-w3g-r2: mail that can come to any player thanked them for fast mode, refunded their
  // swarms, counted their "swarm"s and their SWARM IT casts, and they had used none of it. A mail on swarms or fast
  // mode never says the player did something; one that a player's own act sends (a trigger) may.
  it('never tells a player they swarmed or used fast mode', () => {
    const did = /\byou (said|cast|used|ran|turned|kept|swarmed|zerged)\b/i
    for (const m of MAILS) {
      const text = `${m.subject} ${m.body}`
      if (!m.trigger && /swarm|zerg|fast mode/i.test(text)) expect(text, m.id).not.toMatch(did)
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
    const all = JSON.stringify([MAILS, INBOX_TEXT, VISIT_TEXT, GUEST_PARTS, GUESTS])
    expect(all).not.toMatch(/openai guy/i)
    expect(all).toContain('trq212')
  })

  it('presents no guest\'s post as mail after the visit', () => {
    for (const m of MAILS.filter((x) => x.trigger === 'guestsLeft'))
      expect(Object.keys(GUESTS)).not.toContain(m.from.name)
  })

  // (user, 2026-12-19) "let's not have a time limit or fail state": no mail threatens what no longer exists.
  it('speaks of no season, no last day and no lost run', () => {
    for (const m of MAILS) {
      const text = [m.subject, m.body, ...m.choices.map((c) => `${c.does} ${c.reply ?? ''}`)].join(' ')
      expect(text, m.id).not.toMatch(/season|last day|day 20|lose the run|lost the run|game over|fail/i)
    }
  })
})

// (user, 2026-12-19) "maybe there's even, like, some emails from a clearly gen z marketing chick at  who straight up
// calls you a washed streamer", "this is more of an easter egg for someone who intentionally fucks the game up".
describe("the washed streamer's mail", () => {
  const washed = MAILS.filter((m) => m.trigger === 'washed')

  it('carries the owner\'s sentence word for word, and calls the player a washed streamer outright', () => {
    expect(washed.length).toBeGreaterThanOrEqual(1)
    expect(washed[0]!.body).toContain(OWNER_PITCH)
    expect(`${washed[0]!.subject} ${washed[0]!.body}`).toMatch(/washed streamer/)
  })

  it('comes from one made-up sender at a made-up company, and pays a flat fee off the curve', () => {
    for (const m of washed) {
      expect(m.from, m.id).toEqual(washed[0]!.from)
      expect(m.from.address, m.id).toMatch(/\.example$/)
      expect(scales(m), m.id).toBe(false)
      const paid = m.choices.flatMap((c) => c.effects).filter((e) => e.do === 'money')
      for (const e of paid) expect(e.do === 'money' && e.amount > 0 && e.amount <= 500, m.id).toBe(true)
    }
  })
})

// (user, 2026-12-15) "A guest may say a line the research shows that person said on the call, and otherwise only
// neutral talk about the player's game and prompts." Potoooooooo and trq212 were on the call; roon and bcherny were not.
const ON_THE_CALL: Record<string, { section: string; mark: string }> = {
  Potoooooooo: { section: '## Lauren Tan', mark: 'Lauren:' },
  trq212: { section: '## Thariq Shihipar', mark: 'Thariq:' },
}
const NEUTRAL = ['hi', 'hey', 'bye', 'ok bye chat'] // greetings anyone may say
const TRANSCRIPT = [
  '.drafts/streamer/research/call-transcript.md',
  '../../.drafts/streamer/research/call-transcript.md', // from a worktree under .worktrees/
].find((f) => existsSync(f))

/** Words as said: lower case, fillers and stutters gone ("what what is the uh fun part" is "what is the fun part"). */
const said = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w && w !== 'uh' && w !== 'um')
    .filter((w, i, all) => w !== all[i - 1])

/** `line` is `quote` with words left out, never reordered or added. */
function within(line: string[], quote: string[]): boolean {
  let i = 0
  for (const w of quote) if (w === line[i]) i++
  return i === line.length
}

/** Each entry of one speaker's section of the transcript: the words in its quotes and its quoted exchange. */
function quotes(transcript: string, section: string, mark: string): string[][] {
  const start = transcript.indexOf(section)
  const body = transcript.slice(start, transcript.indexOf('\n## ', start + 1))
  return body.split(/\n- \*\*/).map((entry) => {
    const quoted = [...entry.matchAll(/"([^"]+)"/g)].map((m) => m[1]!)
    const spoken = entry.split('\n').filter((l) => l.trim().startsWith(mark)).map((l) => l.trim().slice(mark.length))
    return said([...quoted, ...spoken].join(' . '))
  })
}

describe('the guests', () => {
  const all = ROSTER.flatMap((g) => [...GUEST_PARTS[g.id].hello, ...GUEST_PARTS[g.id].lines, ...GUEST_PARTS[g.id].bye])

  it.skipIf(!TRANSCRIPT)('on the call say only what the transcript shows them saying there, or a greeting', () => {
    const transcript = readFileSync(TRANSCRIPT!, 'utf8').replace('**L34** The dictionary exchange.', '')
    for (const l of all.filter((x) => ON_THE_CALL[x.guest])) {
      if (NEUTRAL.includes(l.text)) continue
      const { section, mark } = ON_THE_CALL[l.guest]!
      const found = quotes(transcript, section, mark).some((q) => within(said(l.text), q))
      expect(found, `${l.id}: "${l.text}"`).toBe(true)
    }
  })

  it('off the call talk only about the game and the prompts: no real person, company or product named', () => {
    const names = /openai|claude|anthropic|gpt|codex|astra|grok|gemini|google|lauren|thariq|tibo|potoooooooo|trq212/i
    for (const l of all.filter((x) => !ON_THE_CALL[x.guest])) expect(l.text, l.id).not.toMatch(names)
  })

  it('give every line three replies of at most 60 characters, one of them a misread, and words to answer by', () => {
    for (const g of ROSTER)
      for (const l of [...GUEST_PARTS[g.id].hello, ...GUEST_PARTS[g.id].lines]) {
        expect(l.ask.replies, l.id).toHaveLength(3)
        for (const r of l.ask.replies) expect(r.length, l.id).toBeLessThanOrEqual(60)
        expect(l.ask.replies[l.ask.wrong], l.id).toBeDefined()
        expect(l.ask.keywords.length, l.id).toBeGreaterThan(0)
      }
  })

  it('have unique line ids, and each says only their own lines', () => {
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length)
    for (const g of ROSTER) {
      const p = GUEST_PARTS[g.id]
      for (const l of [...p.hello, ...p.lines, ...p.bye]) expect(l.guest, l.id).toBe(g.id)
    }
  })
})

describe('the screens\' words', () => {
  it('keep to their budgets: a turn line 14 words, an ending 30, an upgrade\'s effect 24', () => {
    for (const t of Object.values(TURN_LINES)) expect(words(t), t).toBeLessThanOrEqual(14)
    for (const e of WON_ENDINGS)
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
