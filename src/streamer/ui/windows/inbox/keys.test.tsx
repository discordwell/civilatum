// Mail's two keys (play-w3d: "Enter archives until you type, then sends; one key does two jobs depending on hidden
// state"). Enter took a mail's first choice, which was Archive on most mail and the reply on a sponsor's, so the same
// key archived one mail and sent another by an order nobody could see. Now Enter answers and Backspace archives.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { createGame, dispatch } from '../../../sim/core'
import { deliver, replyOf } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { liveKey } from '../../keys'
import { act as storeAct, loadState } from '../../store'
import InboxBody, { inboxKey } from './body'
import { archiveChoice, enterChoice } from './mailText'

/** A noise mail: Archive first, a reply that does nothing second (content/mail.ts decoy). */
const NOISE = MAILS.find((d) => d.choices[0]!.verb === 'archive' && d.choices[1]?.verb === 'respond')!

function opened(def: string): GameState {
  const s = createGame(2)
  dispatch(s, { type: 'clock/goLive' })
  deliver(s, def, s.clock.sec)
  const m = s.inbox.mail.find((x) => x.def === def)!
  dispatch(s, { type: 'inbox/open', id: m.id })
  return s
}

const mail = (s: GameState, def: string) => s.inbox.mail.find((x) => x.def === def)!
const draw = (w = 8): string => renderToStaticMarkup(<InboxBody pane="inbox" cells={{ w, h: 6 }} onAir={false} focused />)
const enter = (s: GameState, def: string): void => {
  const choice = enterChoice(MAILS.find((d) => d.id === def)!)
  if (choice >= 0) dispatch(s, { type: 'inbox/choose', id: mail(s, def).id, choice })
}

describe('Enter and Backspace in the inbox', () => {
  it('give every mail two jobs on two keys: Enter answers, archives only a mail with no other answer, never a link', () => {
    for (const d of MAILS) {
      const e = enterChoice(d)
      const b = archiveChoice(d)
      if (b >= 0) expect(d.choices[b]!.verb).toBe('archive')
      const answers = d.choices.filter((c) => ['respond', 'accept', 'claim'].includes(c.verb))
      if (answers.length > 0) {
        expect(['respond', 'accept', 'claim'], d.id).toContain(d.choices[e]!.verb)
        if (b >= 0) expect(e).not.toBe(b)
      } else if (d.choices.every((c) => c.verb === 'archive' || c.decoy)) expect(e, d.id).toBe(b)
      else expect(e, d.id).toBe(-1)
      if (e >= 0) expect(d.choices[e]!.verb, d.id).not.toBe('click')
    }
  })

  // verify-teach-w3g-r1: Enter archived the Morse code mail, whose other answer, "Forward to the agents", plays the
  // "How to escape my owner" moment. Enter archives only a mail with nothing else to do but a trap.
  it('leave Enter off a mail whose link is an answer, and show no ↵ on it', () => {
    const morse = MAILS.find((d) => d.id === 'fan-morse')!
    expect(morse.choices.some((c) => c.verb === 'click' && !c.decoy)).toBe(true)
    expect(enterChoice(morse)).toBe(-1)
    const s = opened(morse.id)
    loadState(s)
    expect(draw()).not.toContain('<kbd>↵</kbd>')
    expect(draw()).toMatch(/Archive<kbd>⌫<\/kbd>/)
    const taken: number[] = []
    const m = mail(s, morse.id)
    // verify-teach-w3g-r3b: Enter there did nothing and said nothing. It still takes no answer, and says what does.
    expect(draw()).not.toContain('sm-mail-refused')
    const hands = { openAt: () => {}, take: (c: number) => void taken.push(c) }
    expect(inboxKey({ code: 'Enter', key: 'Enter' }, s, [m], hands)).toBe(true)
    expect(taken).toEqual([])
    expect(mail(s, morse.id).state).not.toBe('done')
    expect(draw()).toContain('Enter takes no answer here: click “Forward to the agents”, or Backspace archives it.')
    const scam = MAILS.find((d) => d.choices.some((c) => c.verb === 'click' && c.decoy))!
    expect(scam.choices[enterChoice(scam)]!.verb).toBe('archive')
  })

  // play-w3f: 'You were silent for 53 seconds' has only Archive, and Enter, the key every other mail answers with,
  // did nothing on it.
  it('archive a mail whose only answer is Archive, and show ↵ on its button', () => {
    const only = MAILS.find((d) => d.choices.length === 1 && d.choices[0]!.verb === 'archive')!
    const s = opened(only.id)
    loadState(s)
    expect(draw()).toMatch(/Archive<kbd>↵<\/kbd>/)
    const taken: number[] = []
    const m = mail(s, only.id)
    expect(inboxKey({ code: 'Enter', key: 'Enter' }, s, [m], { openAt: () => {}, take: (c) => void taken.push(c) })).toBe(true)
    expect(taken).toEqual([archiveChoice(only)])
    enter(s, only.id)
    expect(mail(s, only.id).state).toBe('done')
  })

  // play-w3f: a sponsor's Enter before its reply was typed was turned down with nothing on screen.
  it('say in the mail why Enter did nothing while its reply is not typed', () => {
    const d = MAILS.find((x) => x.kind === 'sponsor')!
    const s = opened(d.id)
    loadState(s)
    expect(draw()).not.toContain('sm-mail-refused')
    storeAct({ type: 'inbox/choose', id: mail(s, d.id).id, choice: enterChoice(d) })
    expect(mail(s, d.id).state).toBe('read')
    const left = replyOf(d)!.length
    expect(draw()).toContain(`Type the reply first: ${left} letters to go. Then Enter sends it.`)
    expect(draw()).toMatch(/class="sm-mail-reply[^"]* refused"/)
  })

  it('leave a noise mail waiting on Enter until its reply is typed, then Enter sends the reply', () => {
    const s = opened(NOISE.id)
    enter(s, NOISE.id)
    expect(mail(s, NOISE.id).state).toBe('read') // was: archived
    dispatch(s, { type: 'inbox/type', keys: replyOf(NOISE)!.length })
    enter(s, NOISE.id)
    expect(mail(s, NOISE.id).state).toBe('done')
    expect(NOISE.choices[mail(s, NOISE.id).chose!]!.verb).toBe('respond')
  })

  it('show each key on its own button, and say what Enter does with the reply before it is pressed', () => {
    const s = opened(NOISE.id)
    loadState(s)
    let html = draw()
    expect(html).toMatch(/Archive<kbd>⌫<\/kbd>/)
    expect(html).toMatch(/Reply<kbd>↵<\/kbd>/)
    expect(html).toContain('data-enter="waits"')
    dispatch(s, { type: 'inbox/type', keys: replyOf(NOISE)!.length })
    html = draw()
    expect(html).toContain('data-enter="sends"')
    expect(html).toContain('Enter sends it')
  })

  it("say nothing of Enter by a reply when Enter takes another choice (Claim), and Enter takes that one", () => {
    const d = MAILS.find((x) => x.choices[0]!.verb === 'claim' && x.choices.some((c) => c.verb === 'respond'))!
    const s = opened(d.id)
    loadState(s)
    const html = draw()
    expect(html).not.toContain('Enter sends it')
    expect(html).toMatch(/Claim<kbd>↵<\/kbd>/)
    enter(s, d.id)
    expect(d.choices[mail(s, d.id).chose!]!.verb).toBe('claim')
  })
})

// verify-tidyui-w3f-r1: day 1 seed 61, two letters of the throne-seat mail's reply typed, Backspace archived it and
// opened the next mail.
describe('Backspace with a reply begun', () => {
  it('is the reply\'s edit and never archives; with nothing typed it archives, and only then its button says so', () => {
    const s = opened(NOISE.id)
    loadState(s)
    const taken: number[] = []
    const go = { openAt: (): void => {}, take: (c: number): void => void taken.push(c) }
    const backspace = { code: 'Backspace', key: 'Backspace' }
    dispatch(s, { type: 'inbox/type', keys: 1 })
    expect(inboxKey(backspace, s, [], go)).toBe(false) // left to the key router's take-back
    expect(taken).toEqual([])
    expect(draw()).not.toMatch(/Archive<kbd>/)
    dispatch(s, { type: 'inbox/back', to: 0 })
    expect(inboxKey(backspace, s, [], go)).toBe(true)
    expect(taken).toEqual([archiveChoice(NOISE)])
    expect(draw()).toMatch(/Archive<kbd>⌫<\/kbd>/)
  })
})

// verify-desk-w3e-r2: the inbox needed five columns, so in the Wide layout it opened across the frame's edge.
describe('the inbox at four columns', () => {
  it('shows the open mail alone, with a way back to the list, and the list when no mail is open', () => {
    const s = opened(NOISE.id)
    loadState(s)
    const html = draw(4)
    expect(html).toContain('sm-mail narrow slim tiny reads')
    expect(html).toContain('sm-mail-back')
    expect(html).toContain(`data-open="${NOISE.id}"`)
    s.inbox.open = null
    expect(draw(4)).toContain('sm-mail narrow slim tiny lists')
  })
})

// play-first10: Alt+9 opened the reading pane on day 1's lapsed "Auto-reload is off", which says "This is the setting
// you chose on day 1" to a player who chose nothing, instead of the first mail still waiting.
describe('Alt+9', () => {
  const alt9 = (s: GameState): void => {
    for (const a of liveKey({ code: 'Digit9', key: '9', alt: true }, s) ?? []) dispatch(s, a)
  }

  it('opens the reading pane on the first waiting mail when the open one has lapsed', () => {
    const s = opened('auto-reload-off')
    deliver(s, 'twitch-payout', s.clock.sec)
    deliver(s, 'fan-pizza', s.clock.sec)
    mail(s, 'auto-reload-off').state = 'lapsed'
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    alt9(s)
    expect(s.desk.focus).toBe('inbox')
    const open = s.inbox.mail.find((m) => m.id === s.inbox.open)!
    expect(['unread', 'read']).toContain(open.state)
    const waiting = s.inbox.mail.filter((m) => m.state === 'unread' || m.state === 'read')
    expect(open.id).toBe(Math.max(...waiting.map((m) => m.id)))
  })

  // verify-hands-w3h-r2: an older mail left open while it still waited stayed open on Alt+9, while the new mail's
  // toast said "Alt 9 opens it".
  const newest = (s: GameState) => s.inbox.mail.reduce((a, b) => (b.id > a.id ? b : a))

  it('opens the newest waiting mail, not an older one left open, and keeps what was typed in that one', () => {
    const s = opened('twitch-payout')
    const old = newest(s)
    dispatch(s, { type: 'inbox/open', id: old.id })
    dispatch(s, { type: 'inbox/type', keys: 4 })
    const typed = old.typed
    deliver(s, 'fan-pizza', s.clock.sec)
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    alt9(s)
    expect(s.inbox.open).toBe(newest(s).id)
    expect(newest(s).def).toBe('fan-pizza')
    expect(old.state).toBe('read')
    expect(old.typed).toBe(typed)
  })

  it('keeps the open mail when it is the first still waiting', () => {
    const s = opened('fan-pizza')
    dispatch(s, { type: 'inbox/open', id: newest(s).id })
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    alt9(s)
    expect(s.inbox.open).toBe(newest(s).id)
    expect(s.desk.focus).toBe('inbox')
  })
})
