// The work laptop as markup: what the screen says, rendered from a real game the way the shell renders it.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { TICK_SEC } from '../../sim/types'
import type { GameState } from '../../sim/types'
import { loadState } from '../store'
import { MAIL_TIP, NOTICES } from './copy'
import { memoryOf } from './memory'
import { SHOWN_ARM_MS, SLACKER_DIGITS, chatQueue, frontPing } from './model'
import { Slacker } from './Slacker'
import { WorkScreen } from './WorkScreen'

function atWork(seed = 4): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  s.mods.workLoad = 20
  const ready = () => (['ask', 'fyi'] as const).every((k) => s.work.emails.some((e) => e.state === 'open' && e.kind === k))
  for (let i = 0; i < 400 && !ready(); i++) step(s, TICK_SEC)
  s.work.deputyLeft = 0
  loadState(s)
  return s
}
const html = (): string => renderToStaticMarkup(<WorkScreen />)
const count = (text: string, part: string): number => text.split(part).length - 1
/** The text of every button on the screen, tags stripped. */
const buttons = (markup: string): string[] => [...markup.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '').trim())

describe('the inbox teaches the rule', () => {
  it('says once, over the list, in a few words, that not every email wants a reply', () => {
    atWork()
    expect(count(html(), MAIL_TIP)).toBe(1)
    expect(MAIL_TIP.split(' ').length).toBeLessThanOrEqual(6) // (user, 2026-11-28) "Too many words."
  })

  it('(user, 2026-11-30) offers two actions on the open email, Respond and Archive, and nothing else', () => {
    atWork()
    const markup = html()
    const open = markup.slice(markup.indexOf('class="wi-acts"'))
    const acts = buttons(open.slice(0, open.indexOf('</div>') + 6))
    expect(acts).toEqual(['Respond↵', 'Archive⌫'])
    for (const gone of ['Approve', 'Deny', 'Delegate', 'Report phish']) expect(buttons(markup)).not.toContain(gone)
  })

  it('drops the Backspace cap from Archive once you start a reply: Backspace there keeps the reply', () => {
    const s = atWork()
    const acts = (markup: string) => {
      const open = markup.slice(markup.indexOf('class="wi-acts"'))
      return buttons(open.slice(0, open.indexOf('</div>') + 6))
    }
    expect(acts(html())).toEqual(['Respond↵', 'Archive⌫'])
    dispatch(s, { type: 'work/typeReply', emailId: memoryOf(s).picked.id!, keys: 1 })
    expect(acts(html())).toEqual(['Respond↵', 'Archive'])
  })

  it('shows when each email is due, on its row', () => {
    const s = atWork()
    const markup = html()
    const open = s.work.emails.filter((e) => e.state === 'open')
    expect(count(markup, 'class="wi-when">Due ')).toBe(open.length)
  })

  it('stamps a wrong call with what the email wanted', () => {
    const s = atWork()
    const e = s.work.emails.find((x) => x.state === 'open' && x.kind === 'ask')!
    dispatch(s, { type: 'work/archive', emailIds: [e.id] })
    expect(e.state).toBe('wrong')
    expect(html()).toContain('It wanted a response.')
  })

  it('(user, 2026-11-30) stamps a response nobody needed as sent, in grey, not as a wrong call', () => {
    const s = atWork()
    const e = s.work.emails.find((x) => x.state === 'open' && x.kind === 'fyi')!
    dispatch(s, { type: 'work/typeReply', emailId: e.id, keys: 500 })
    dispatch(s, { type: 'work/respond', emailId: e.id })
    expect(html()).toMatch(/class="wi-stamp wi-stamp-info" role="status"><b>Sent<\/b>/)
  })

  it('(user, 2026-11-30) checks several emails and offers one Archive for all of them', () => {
    const s = atWork()
    const [a, b] = s.work.emails.filter((e) => e.state === 'open')
    memoryOf(s).checked = new Set([a!.id, b!.id])
    const markup = html()
    expect(count(markup, 'aria-checked="true"')).toBe(2)
    expect(markup).toContain('<b>2 checked</b>')
    expect(buttons(markup)).toContain('Archive 2⌫')
  })

  it('keeps the ⌫ on Archive N while you write another reply, and drops it when the reply is among the checked', () => {
    const s = atWork()
    for (let i = 0; i < 400 && s.work.emails.filter((e) => e.state === 'open').length < 3; i++) step(s, TICK_SEC)
    const m = memoryOf(s)
    html() // picks the selection
    const sel = m.picked.id!
    dispatch(s, { type: 'work/typeReply', emailId: sel, keys: 1 })
    const others = s.work.emails.filter((e) => e.state === 'open' && e.id !== sel).map((e) => e.id)
    m.checked = new Set(others.slice(0, 2))
    expect(buttons(html())).toContain('Archive 2⌫')
    m.checked = new Set([sel, others[0]!])
    expect(buttons(html())).toContain('Archive 2')
    expect(buttons(html())).not.toContain('Archive 2⌫')
  })
})

describe('Slacker (user, 2026-11-30)', () => {
  /** At the work laptop in the mail app, with chat waiting. */
  function chatWaiting(): GameState {
    const s = atWork()
    for (let i = 0; i < 400 && !s.work.pings.some((p) => p.state === 'open'); i++) step(s, TICK_SEC)
    return s
  }

  it('keeps chat out of the mail app: a badge on its taskbar button and a preview in the corner, no replies', () => {
    const s = chatWaiting()
    const p = s.work.pings.find((x) => x.state === 'open')!
    memoryOf(s).preview = { pingId: p.id, at: s.clock.elapsedSec }
    const markup = html()
    expect(markup).toContain('data-app="mail"')
    expect(markup).toMatch(/data-task="chat"[^>]*>[\s\S]*?Slacker[\s\S]*?k-badge[^>]*>1</)
    expect(markup).toContain('wt-flash')
    expect(markup).toContain(`<span class="sk-toast-text">${escapeHtml(p.text)}</span>`)
    expect(markup).not.toContain('class="sk-reply"') // you cannot answer from here
    // The preview is brief: a while later only the name and the clock remain.
    memoryOf(s).preview = { pingId: p.id, at: s.clock.elapsedSec - 60 }
    expect(html()).not.toContain('sk-toast-text')
    expect(html()).toContain(`<span class="sk-dm-name">${escapeHtml(p.fromName)}</span>`)
  })

  it('answers chat in its own app, with an unread badge on each waiting conversation', () => {
    const s = chatWaiting()
    dispatch(s, { type: 'work/app', app: 'chat' })
    const markup = html()
    expect(markup).toContain('data-app="chat"')
    expect(markup).toContain('class="sk-badge">1<')
    expect(count(markup, 'class="sk-reply"')).toBe(3)
    expect(markup).not.toContain('class="wi-acts"') // no mail here
    expect(markup).toContain('Correspondence') // the mail app's corner
  })

  // Slacker drew none of the work laptop's one-line replies, so a refused key there only buzzed (checker, 2026-12-01).
  it("says the work laptop's one-line replies too, as Slackerbot", () => {
    const s = chatWaiting()
    dispatch(s, { type: 'work/app', app: 'chat' })
    const slacker = (note: string | null) =>
      renderToStaticMarkup(<Slacker s={s} front={frontPing(s.work.pings, null)} queue={chatQueue(s.work.pings)} memory={memoryOf(s)} next={null} onAnswer={() => {}} onFocus={() => {}} arming={false} away={false} raised={false} note={note} />)
    expect(slacker(SLACKER_DIGITS)).toMatch(/class="sk-note" role="status">[\s\S]*Slackerbot[\s\S]*Slacker replies are on 1, 2 and 3\./)
    expect(slacker(null)).not.toContain('sk-note')
  })
})

describe('what comes up by itself waits a moment for the keys that act on it unread', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })
  /** Whether the mail app's Enter and Backspace caps, or Slacker's digit caps, are unlit (model settled). */
  const mailArming = (markup: string): boolean => /class="k-govwin k-gov wi[^"]*\bis-arming\b/.test(markup)
  const slackerArming = (markup: string): boolean => markup.includes('class="sk-replies is-arming"')

  // (Rules re-check, round 3) The email you had ran out while Slacker was in front, and the one after it came up
  // unseen: a Backspace 200 ms after Tab back archived it, an ask, as a wrong call.
  it('counts an email that replaced yours while Slacker was in front from when you Tab back to it', () => {
    const s = atWork()
    for (let i = 0; i < 400 && !s.work.pings.some((p) => p.state === 'open'); i++) step(s, TICK_SEC)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    html()
    const left = memoryOf(s).picked.id!
    now = 5000
    expect(mailArming(html())).toBe(false) // on screen for a while: its keys are lit
    dispatch(s, { type: 'work/app', app: 'chat' })
    now = 6000
    expect(slackerArming(html())).toBe(true) // Slacker's front conversation came up just now
    now = 6000 + SHOWN_ARM_MS
    expect(slackerArming(html())).toBe(false)
    const e = s.work.emails.find((x) => x.id === left)!
    e.timeLeft = TICK_SEC / 2
    step(s, TICK_SEC)
    expect(e.state).toBe('missed')
    now = 6800
    html() // Slacker is still in front: the next email has not come up yet
    dispatch(s, { type: 'work/app', app: 'mail' })
    now = 7700
    expect(mailArming(html())).toBe(true) // and Enter and Backspace wait with them (model settled)
    now = 7700 + SHOWN_ARM_MS
    expect(mailArming(html())).toBe(false)
  })
})

const escapeHtml = (t: string): string => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;')

describe('the desktop around the windows', () => {
  it('counts the mailbox in whole items, however fractional the grade tally is', () => {
    const s = atWork()
    s.job.today.handled = 1.829
    s.job.today.fumbled = 1
    expect(html()).toContain('Items: 1,907<')
  })

  it('keeps the Agency Notice where you left it across a glance away, and threatens nothing it will not do', () => {
    const s = atWork()
    memoryOf(s).notice.index = 2
    expect(html()).toContain(NOTICES[2]!.text)
    // The screen unmounts while you look away; the notice is still on the same page when you come back.
    expect(html()).toContain(NOTICES[2]!.text)
    for (const n of NOTICES) expect(`${n.text} ${n.small}`).not.toMatch(/\block/i)
  })
})

describe('the SOC says what an offline system costs', () => {
  it('on the isolated tile, on the restore button and in the status bar, in work hours only', () => {
    const s = atWork()
    s.incident.active = true
    const [imaging, ready] = s.incident.nodes
    imaging!.state = 'isolated'
    imaging!.timer = 20
    ready!.state = 'isolated'
    ready!.timer = 0
    const work = html()
    expect(work).toContain(`title="${imaging!.name}: Offline: costs job security. Restore in 0:20"`)
    expect(work).toMatch(/<span class="wsoc-st">Offline: costs job security<\/span>/)
    expect(work).toMatch(/title="Back online\. Offline, it costs job security in work hours\."/)
    expect(work).toContain('2 offline: costing job security')
    s.clock.minute = 18 * 60
    const evening = html()
    expect(evening).not.toContain('costs job security<')
    expect(evening).not.toContain('costing job security')
  })
})

// (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing."
describe('typing the words', () => {
  it('shows the whole reply to type, its next letter boxed, and no hold-to-type button', () => {
    const s = atWork()
    loadState(s, 'type')
    let markup = html()
    const e = s.work.emails.find((x) => x.id === memoryOf(s).picked.id)!
    expect(markup).toContain('class="tt wi-ahead"')
    expect(markup).not.toContain('Mash any keys')
    expect(markup).not.toContain('Hold to type')
    const text = markup.slice(markup.indexOf('class="tt wi-ahead">') + 'class="tt wi-ahead">'.length).replace(/<[^>]+>/g, '')
    expect(text.slice(0, 20), e.replyText).toBe(e.replyText.slice(0, 20))
    expect(markup).toMatch(new RegExp(`class="tt-next[^"]*">${e.replyText[0]}<`))

    dispatch(s, { type: 'work/typeReplyText', emailId: e.id, chars: 3 })
    markup = html()
    expect(markup).toContain(`class="wi-text">${e.replyText.slice(0, 3)}`)
    loadState(s, 'mash')
    expect(html()).toContain('Hold to type')
  })
})
