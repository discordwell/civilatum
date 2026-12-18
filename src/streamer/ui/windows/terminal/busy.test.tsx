// A prompt typed into a busy terminal (play-w3f): a new player typed the next prompt while a job ran, pressed Enter,
// and lost it. The terminal says so over the prompt before Enter, with the figures the sim's slam then bills.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { termOf } from '../../../sim/systems/agents'
import { act, goLive, newGame } from '../../../sim/testkit'
import { loadState } from '../../store'
import TerminalBody from './body'
import { busyNote } from './view'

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

  it('says nothing while idle, nor over a steer, where Enter saves the wrong turn', () => {
    const s = newGame(6)
    goLive(s)
    const t = termOf(s, 1)!
    act(s, { type: 'agents/mash', term: 1, keys: 20 })
    expect(busyNote(s, t)).toBeNull()
    act(s, { type: 'agents/send', term: 1 })
    t.prompt = { ...t.prompt, kind: 'steer' }
    expect(busyNote(s, t)).toBeNull()
  })
})
