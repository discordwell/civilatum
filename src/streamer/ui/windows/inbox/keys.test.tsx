// Mail's two keys (play-w3d: "Enter archives until you type, then sends; one key does two jobs depending on hidden
// state"). Enter took a mail's first choice, which was Archive on most mail and the reply on a sponsor's, so the same
// key archived one mail and sent another by an order nobody could see. Now Enter answers and Backspace archives.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { createGame, dispatch } from '../../../sim/core'
import { deliver, replyOf } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { loadState } from '../../store'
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
  it('give every mail two jobs on two keys: Enter never archives and never follows a link', () => {
    for (const d of MAILS) {
      const e = enterChoice(d)
      if (e >= 0) expect(['respond', 'accept', 'claim'], d.id).toContain(d.choices[e]!.verb)
      const b = archiveChoice(d)
      if (b >= 0) expect(d.choices[b]!.verb).toBe('archive')
      if (e >= 0 && b >= 0) expect(e).not.toBe(b)
    }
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
