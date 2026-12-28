// What the simulation and the views count on from the written content, whoever writes the next line.
import { expect, it } from 'vitest'
import { fillChannel, hasChannel, localChannel } from '../identity/channel'
import { createGame, dispatch } from '../sim/core'
import { fill as fillChat } from '../sim/systems/chat/feed'
import { needsOf } from '../sim/systems/chat/needs'
import { fill as fillMail } from '../ui/windows/inbox/mailText'
import * as asks from './asks'
import * as chat from './chat'
import * as coding from './coding'
import * as mail from './mail'

/** Every string anywhere in a piece of content. */
function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v]
  return v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []
}
const blanks = (v: unknown): string[] => [...new Set(strings(v).flatMap((t) => t.match(/\{\w+\}/g) ?? []))]

it('every blank a chat line, a mail or an agent line carries is one the code that shows it fills', () => {
  const s = createGame(1)
  dispatch(s, { type: 'clock/skipTutorial' }) // day 2, the first with mail
  // Chat: a blank nobody fills loses its braces and reads as a bare word. The guests' lines take the guest's handle.
  const filled = (b: string): boolean => {
    const t = fillChat(s, b)
    return t !== b.slice(1, -1) && (t !== b || hasChannel(b))
  }
  const { GUEST_EVENT_CHAT: guests, ...rest } = { ...chat, ...asks }
  expect(blanks(rest).filter((b) => !filled(b))).toEqual([])
  expect(blanks(guests).filter((b) => !/^\{guest\}$/i.test(b) && !filled(b))).toEqual([])
  // Said as written, with only the channel's name put in: a burst's tokens and what chat asks in a silence.
  expect(blanks([chat.BURSTS, chat.SILENCE_CHAT.steps]).filter((b) => !hasChannel(b))).toEqual([])

  const m = s.inbox.mail[0]!
  const letters = mail.MAILS.map((d) => [d.subject, d.body, d.choices.map((c) => [c.label, c.does, c.reply])])
  expect(strings(letters).map((t) => fillMail(t, m)).filter((t) => /[{}]/.test(t))).toEqual([])

  const known: readonly string[] = coding.PLACEHOLDERS
  expect(blanks({ ...coding, PLACEHOLDERS: [] }).filter((b) => !known.includes(b))).toEqual([])
  expect(fillChannel('{ch}{Ch}{CH}{chtag}{chemote}', localChannel('!'))).not.toMatch(/[{}]/)
})

// A condition finds its line by the exact text: a line reworded in its pool would be said whether it holds or not.
it('every condition on a chat line names a line chat still has, and no pool is all conditions', () => {
  const { LINE_NEEDS, FOLLOWS, ONCE_A_RUN, ...rest } = chat
  const said = new Set(strings(rest))
  const named = [...Object.keys(LINE_NEEDS), ...Object.entries(FOLLOWS).flat(), ...ONCE_A_RUN]
  expect(named.filter((t) => !said.has(t))).toEqual([])
  const dry: string[][] = []
  const walk = (v: unknown): void => {
    if (!v || typeof v !== 'object') return
    const all = Object.values(v)
    if (Array.isArray(v) && all.length > 0 && all.every((x) => typeof x === 'string')) {
      if (all.every((x: string) => needsOf(x).length > 0)) dry.push(all)
    } else all.forEach(walk)
  }
  walk({ ...rest, BURSTS: [] }) // a burst with nothing to say sits out
  expect(dry).toEqual([])
})
