// A prompt typed into a busy terminal (play-w3f): a new player typed the next prompt while a job ran, pressed Enter,
// and lost it. The terminal says so over the prompt before Enter, with the figures the sim's slam then bills.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { cursorAt } from '../../../../ui/typing/model'
import { termOf } from '../../../sim/systems/agents'
import { act, goLive, newGame, playUntil } from '../../../sim/testkit'
import { loadState } from '../../store'
import TerminalBody from './body'
import { busyNote, keysToSend, termState } from './view'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('typing into a busy terminal', () => {
  it('says, before Enter, that Enter interrupts: the prompt is spent and the re-read is the slam\'s', () => {
    const s = newGame(6)
    goLive(s)
    const t = termOf(s, 1)!
    act(s, { type: 'agents/mash', term: 1, keys: 40 }, { type: 'agents/send', term: 1 })
    expect(t.job).not.toBeNull()
    expect(busyNote(s, t)).not.toBeNull() // busy, nothing typed: the band waits for the first key
    loadState(s)
    const draw = () => renderToStaticMarkup(<TerminalBody pane="term:1" cells={{ w: 4, h: 4 }} onAir={false} focused />)
    expect(draw()).not.toContain('tm-busy')
    act(s, { type: 'agents/mash', term: 1, keys: 20 })
    const note = busyNote(s, t)!
    expect(note.left).toBeGreaterThan(0)
    const band = text(draw())
    expect(band).toContain('↵ now interrupts it: this prompt is spent')
    expect(band).toContain(`re-reads ${note.reread} s`)
    // Enter now: the sim bills exactly the re-read the band named, and the prompt is gone.
    const before = t.job!.reread
    act(s, { type: 'agents/send', term: 1 })
    expect(t.job!.reread - before).toBeCloseTo(note.reread)
    expect(t.prompt.at).toBe(0)
    // A second interrupt costs more, and the band says so.
    act(s, { type: 'agents/mash', term: 1, keys: 20 })
    expect(busyNote(s, t)!.reread).toBeGreaterThan(note.reread)
  })

  // verify-teach-w3g-r1: from the first key the band said "↵ now interrupts it", but under the shortest prompt Enter is
  // refused ("Type a little more first.") and the job runs on: six letters and Enter interrupted nothing.
  it('says how many keys before Enter interrupts, while Enter would only be refused', () => {
    const s = newGame(6)
    goLive(s)
    const t = termOf(s, 1)!
    act(s, { type: 'agents/mash', term: 1, keys: 40 }, { type: 'agents/send', term: 1 })
    loadState(s)
    const body = <TerminalBody pane="term:1" cells={{ w: 4, h: 4 }} onAir={false} focused />
    const draw = () => text(renderToStaticMarkup(body))
    act(s, { type: 'agents/mash', term: 1, keys: 6 })
    const short = keysToSend(t.prompt)
    expect(short).toBeGreaterThan(0)
    expect(busyNote(s, t)!.short).toBe(short)
    expect(draw()).toContain(`After ${short} more keys, ↵ interrupts it`)
    expect(draw()).not.toContain('↵ now interrupts it')
    expect(draw()).toContain(`${short} more keys, then ↵ interrupts`)
    // The foot leaves the re-read to the band while it is up: in a half-width terminal the whole line was cut mid-word
    // beside Shout and PAUSE IT (verify-teach-w3g-r2).
    expect(draw()).not.toMatch(/↵ interrupts: \d+ s re-read/)
    // Enter now is refused, as the band says: no re-read, and the letters stay.
    const before = t.job!.reread
    act(s, { type: 'agents/send', term: 1 })
    expect(t.job!.reread).toBe(before)
    expect(t.prompt.at).toBe(6)
    act(s, { type: 'agents/mash', term: 1, keys: short })
    expect(busyNote(s, t)!.short).toBe(0)
    expect(draw()).toContain('↵ now interrupts it')
  })

  // verify-teach-w3g-r2: the band lay over the log's foot, on a permission prompt's 1 Yes and 2 No, and said "Still
  // working, 0:25 left ... Wait, then ↵." while the job stood still waiting for that answer. It now has its own row
  // under the log, and while the job waits for the player it says so, and never just "Wait".
  it('while the job waits for an answer or for PAUSE IT, says so and never tells the player only to wait', () => {
    const s = newGame(6)
    goLive(s)
    const t = termOf(s, 1)!
    const feed = (x: typeof s): void => {
      if (!termOf(x, 1)!.job) act(x, { type: 'agents/mash', term: 1, keys: 40 }, { type: 'agents/send', term: 1 })
    }
    playUntil(s, (x) => termOf(x, 1)!.job?.pass?.ask?.state === 'asking', feed, 600)
    expect(termState(s, t)).toBe('ask')
    loadState(s)
    const draw = () => text(renderToStaticMarkup(<TerminalBody pane="term:1" cells={{ w: 4, h: 4 }} onAir={false} focused />))
    act(s, { type: 'agents/mash', term: 1, keys: 2 })
    const band = draw()
    expect(band).toContain('Waiting for your answer (1 or 2)')
    expect(band).toContain('Answer, wait, then ↵.')
    expect(band).not.toContain('Still working')
    expect(band).toContain('Yes') // the ask's answers are drawn beside the band, not under it (Chrome: e4-ask-band)
    act(s, { type: 'agents/answer', term: 1, allow: true }, { type: 'agents/pause', paused: true })
    expect(termState(s, t)).toBe('paused')
    expect(draw()).toContain('Paused,')
    expect(draw()).toContain('Resume, wait, then ↵.')
    act(s, { type: 'agents/pause', paused: false })
    expect(draw()).toContain('Still working')
    expect(draw()).toContain('Wait, then ↵.')
  })

  // A compact terminal (2 rows) has no room for the band's row and the permission card both: there the card says it in
  // short under its answers, and there is no band.
  it('in a compact terminal that asks, says what Enter does inside the permission card', () => {
    const s = newGame(6)
    goLive(s)
    const feed = (x: typeof s): void => {
      if (!termOf(x, 1)!.job) act(x, { type: 'agents/mash', term: 1, keys: 40 }, { type: 'agents/send', term: 1 })
    }
    playUntil(s, (x) => termOf(x, 1)!.job?.pass?.ask?.state === 'asking', feed, 600)
    loadState(s)
    act(s, { type: 'agents/mash', term: 1, keys: 2 })
    const html = renderToStaticMarkup(<TerminalBody pane="term:1" cells={{ w: 3, h: 2 }} onAir={false} focused />)
    expect(html).not.toContain('tm-busy')
    const short = keysToSend(termOf(s, 1)!.prompt)
    expect(text(html)).toContain(`After ${short} more keys, ↵ interrupts it: ${busyNote(s, termOf(s, 1)!)!.reread} s re-read`)
  })

  it('says nothing while idle, nor over a steer, where Enter saves the wrong turn', () => {
    const s = newGame(6)
    goLive(s)
    const t = termOf(s, 1)!
    act(s, { type: 'agents/mash', term: 1, keys: 2 })
    loadState(s)
    const body = <TerminalBody pane="term:1" cells={{ w: 4, h: 4 }} onAir={false} focused />
    expect(text(renderToStaticMarkup(body))).toContain(`${keysToSend(t.prompt)} more keys to send`)
    act(s, { type: 'agents/mash', term: 1, keys: 18 })
    expect(busyNote(s, t)).toBeNull()
    act(s, { type: 'agents/send', term: 1 })
    t.prompt = { ...t.prompt, kind: 'steer' }
    expect(busyNote(s, t)).toBeNull()
  })
})

// verify-screens-w3i-r2: "4 more keys to send" when 3 presses sent the prompt: the comma the cursor fills in by itself
// was counted as a key.
describe('the keys a prompt needs before Enter sends it', () => {
  it('counts the keys that send it, not the punctuation that fills itself in', () => {
    const s = newGame(6)
    goLive(s)
    const t = termOf(s, 1)!
    t.prompt = { ...t.prompt, text: 'ok, make it jump higher, xqc style', at: 0 }
    loadState(s)
    const body = <TerminalBody pane="term:1" cells={{ w: 4, h: 4 }} onAir={false} focused />
    const said = Number(/(\d+) more keys? to send/.exec(text(renderToStaticMarkup(body)))?.[1])
    let pressed = 0
    while (!text(renderToStaticMarkup(body)).includes('↵ sends') && pressed < 40) {
      act(s, { type: 'agents/key', term: 1, key: t.prompt.text[cursorAt(t.prompt.text, t.prompt.at)]! })
      pressed++
    }
    expect(said).toBe(pressed)
    act(s, { type: 'agents/send', term: 1 })
    expect(t.job).not.toBeNull()
  })
})
