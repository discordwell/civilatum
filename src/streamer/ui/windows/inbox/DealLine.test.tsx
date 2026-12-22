// What a deal's tag on the frame's edge tells the player: whose deal it is, and for a read that must smile, the smile.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAILS, MAIL_BY_ID } from '../../../content/mail'
import { createGame, dispatch, step } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { TICK_SEC } from '../../../sim/types'
import { fmtTimer } from '../../format'
import { shellKey } from '../../keys'
import { sayKey, sayLine } from '../../say'
import { loadState } from '../../store'
import { DealLine, startAdRead } from './DealLine'

/** Live, a sponsor's mail taken: its deal is on. */
function dealOn(def: string): GameState {
  const s = createGame(1)
  dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
  dispatch(s, { type: 'clock/goLive' })
  deliver(s, def, s.clock.sec)
  const m = s.inbox.mail.at(-1)!
  dispatch(s, { type: 'inbox/open', id: m.id })
  dispatch(s, { type: 'inbox/type', keys: 30 })
  const choice = MAIL_BY_ID[def]!.choices.findIndex((c) => c.verb !== 'archive')
  dispatch(s, { type: 'inbox/choose', id: m.id, choice })
  return s
}

const tag = (s: GameState): string =>
  renderToStaticMarkup(<DealLine s={s} deal={s.inbox.deals[0]!} compact />).replace(/<[^>]+>/g, ' ')

describe("a deal's tag", () => {
  // Regression (verify-mail-w2-r1): the overlay deal's tag read "A terminal 100% of 50% · 4/45 s · $6,000".
  it.each(['keykrush', 'throne-seat', 'gridfall-exclusive', 'juicer-energy'])('names its sponsor: %s', (def) => {
    expect(tag(dealOn(def))).toContain(MAIL_BY_ID[def]!.from.name)
  })

  // play-first10: "Talk it on stream" named no key, and a keys player did not know where to talk it.
  it('names the key that talks the read, from where the keys are', () => {
    const s = dealOn('juicer-energy')
    dispatch(s, { type: 'inbox/adRead' })
    step(s, TICK_SEC)
    expect(tag(s)).toMatch(/say it or\s+(?:⌥|Alt )1\s+then type it/)
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(tag(s)).toMatch(/type it, then\s+↵/)
    // verify-desk-w3k-r1: the tag read "JUICER Energy ad or type it, then ↵", an "or" with nothing before it.
    expect(tag(s)).toMatch(/JUICER Energy ad:\s+say it or type it, then\s+↵/)
    dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
    expect(tag(s)).toMatch(/JUICER Energy ad:\s+type it, then\s+↵/)
    dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    expect(tag(s)).toMatch(/T\s+while you play/)
  })

  it('says a read must smile before the click, and while it is read, whether the face smiles now', () => {
    const s = dealOn('flexframe')
    expect(tag(s)).toContain('Read it smiling')
    dispatch(s, { type: 'inbox/adRead' })
    step(s, TICK_SEC)
    expect(tag(s)).toContain('Press = to grin, then talk')
    dispatch(s, { type: 'stream/emote', expr: 'happy' })
    step(s, TICK_SEC)
    expect(tag(s)).toContain('Smiling')
  })
})

// verify-hands-w3h-r2: the slogan went into the Say box once, at the click; after a typed pass that did not finish the
// read, the box offered an ordinary line while the tag still said "type it, then ↵".
describe('the Say box during an ad read', () => {
  it('offers the slogan for as long as the read is talked, a pass after a pass', () => {
    const s = dealOn('juicer-energy')
    const slogan = MAIL_BY_ID['juicer-energy']!.slogan!
    loadState(s)
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(sayLine(s).text).not.toBe(slogan)
    startAdRead()
    expect(sayLine(s).text).toBe(slogan)
    for (const key of ['a', 'a', 'Enter']) for (const a of sayKey(key, s) ?? []) dispatch(s, a)
    step(s, TICK_SEC)
    const read = s.inbox.deals[0]!
    expect(read.kind === 'adRead' && read.reading && read.progress < 1).toBe(true)
    expect(s.senses.say.chars).toBe(0)
    expect(sayLine(s).text).toBe(slogan)
  })

  // Regression (play-first10): a typist typed MealPrompt's line in full and sent it, and the read stopped at 92% and
  // was pulled: the read needed 5 s of talk and a slogan of 32 to 37 letters airs in 4.0 to 4.6 s.
  it.each(MAILS.filter((m) => m.slogan).map((m) => m.id))('%s: its slogan typed once as the box shows it pays', (def) => {
    const s = createGame(1)
    dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
    dispatch(s, { type: 'clock/goLive' })
    deliver(s, def, s.clock.sec)
    const m = s.inbox.mail.at(-1)!
    dispatch(s, { type: 'inbox/open', id: m.id })
    dispatch(s, { type: 'inbox/type', keys: 30 })
    dispatch(s, { type: 'inbox/choose', id: m.id, choice: MAIL_BY_ID[def]!.choices.findIndex((c) => c.verb === 'respond') })
    loadState(s)
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    startAdRead()
    if (MAIL_BY_ID[def]!.choices.some((c) => c.effects.some((e) => e.do === 'adRead' && e.mustLookHappy)))
      dispatch(s, { type: 'stream/emote', expr: 'happy' }) // = : a read that must smile is typed grinning
    const shown = sayLine(s).text
    expect(shown).toBe(MAIL_BY_ID[def]!.slogan)
    for (const key of [...shown, 'Enter']) for (const a of sayKey(key, s) ?? []) dispatch(s, a)
    for (let t = 0; t < 8 / TICK_SEC; t++) step(s, TICK_SEC)
    expect(s.inbox.deals).toEqual([])
    expect(s.money.today.income.sponsors).toBe(m.vars.pay)
  })
})

// (play-w3f) The tracker read "Deadwatch at 45% (needs 50%)" with Deadwatch in the frame's top half under the facecam,
// and said nothing of how to close the gap.
describe("an on-air deal's tag", () => {
  it('counts half the frame as half, the facecam over it, and says how to meet it while it is short', () => {
    const s = dealOn('hypergrip')
    dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'bottom' })
    dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
    step(s, TICK_SEC)
    expect(tag(s)).toContain('Deadwatch at 50% (needs 50%)')
    expect(tag(s)).not.toContain('takes half')
    step(s, 1)
    expect(s.inbox.deals[0]!.kind === 'onAir' && s.inbox.deals[0]!.run).toBeGreaterThan(0.9)
    dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
    step(s, TICK_SEC)
    expect(tag(s)).toContain('Deadwatch at 0% (needs 50%)')
    expect(tag(s)).toMatch(/(⌥|Alt )3 then (⌥|Alt )↑ takes half/)
  })

  // Regression (verify-playfix-w3g-r1): the tag always said "then Alt+Left", and the 6-column frame's left half is too
  // narrow for Deadwatch: the game refused the key the tag named. The keys named now are the frame hint's, and they work.
  it.each([
    ['hypergrip', 'Deadwatch', 'fill'],
    ['hypergrip', 'Deadwatch', 'left'],
    ['throne-seat', 'Gacha Gamblor', 'fill'],
    ['throne-seat', 'Gacha Gamblor', 'right'],
    ['keykrush', 'A terminal', 'off'],
  ] as const)('%s (%s): the keys the short tag names meet the deal, code at %s', (def, name, code) => {
    const s = dealOn(def)
    if (code !== 'off') dispatch(s, { type: 'desk/air', pane: 'term:1', zone: code })
    else dispatch(s, { type: 'desk/show', pane: 'gacha' })
    step(s, TICK_SEC)
    const said = tag(s)
    expect(said).toContain(`${name} at`)
    const keys = /(?:⌥|Alt )(\d) then (?:⌥|Alt )(←|↑|↵)/.exec(said)
    expect(keys, said).not.toBeNull()
    s.outbox = []
    const codes = [`Digit${keys![1]}`, { '←': 'ArrowLeft', '↑': 'ArrowUp', '↵': 'Enter' }[keys![2] as '←' | '↑' | '↵']]
    for (const c of codes) for (const a of shellKey({ code: c, key: c, alt: true }, s) ?? []) dispatch(s, a)
    expect(s.outbox.filter((e) => e.type === 'desk/refused')).toEqual([])
    step(s, TICK_SEC)
    const deal = s.inbox.deals[0]!
    expect(deal.kind === 'onAir' && s.audience.share[deal.source] >= deal.share, `${said} -> ${tag(s)}`).toBe(true)
  })
})

// Regression (play3): "Read the ad" loaded the slogan into a Say box under the open inbox, and nothing visible changed.
describe('Read the ad', () => {
  it('brings chat to the front with the keys, over the inbox, the slogan in its Say box', () => {
    const s = dealOn('juicer-energy')
    loadState(s)
    dispatch(s, { type: 'desk/focus', pane: 'inbox' })
    const z = (pane: string): number => s.desk.windows.find((w) => w.tabs.includes(pane as never))!.z
    expect(z('inbox')).toBeGreaterThan(z('chat'))
    startAdRead()
    expect(s.desk.focus).toBe('chat')
    expect(z('chat')).toBeGreaterThan(z('inbox'))
    expect(sayLine(s).text).toBe(MAIL_BY_ID['juicer-energy']!.slogan)
  })

  it('leaves the keys with a game the hands play, where T talks the read', () => {
    const s = dealOn('juicer-energy')
    loadState(s)
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    expect(s.desk.focus).toBe('gacha')
    startAdRead()
    expect(s.desk.focus).toBe('gacha')
    expect(tag(s)).toMatch(/T\s+while you play/)
  })

  it("keeps the read's clock on its tag while it is talked", () => {
    const s = dealOn('juicer-energy')
    loadState(s)
    startAdRead()
    step(s, TICK_SEC)
    const d = s.inbox.deals[0]!
    expect(d.kind === 'adRead' && d.reading).toBe(true)
    expect(tag(s)).toContain(fmtTimer((d as { due: number }).due - s.clock.sec))
  })
})
