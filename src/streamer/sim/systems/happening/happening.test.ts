// What the rest of the day counts on: it comes once, never beside a guest, holds chat for less than a minute and lets go of it, whatever
// he answers and whatever is written for it next.
import { expect, it } from 'vitest'
import { HAPPENINGS, showOf } from '../../../content/happenings'
import type { HappeningId, Item } from '../../../content/happenings/script'
import { hasChannel } from '../../../identity/channel'
import { PROFILES, makeBot, playDay } from '../../bot'
import { createGame, dispatch, step } from '../../core'
import type { GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { begin } from './index'

it('from day 3 on an ordinary day has one, a day with a guest one before them or none, and none comes twice', () => {
  for (const seed of [1, 2, 3]) {
    const s = createGame(seed)
    const bot = makeBot(PROFILES.beginner, seed)
    for (let day = 1; day <= 9; day++) {
      const ids = new Set<number>()
      playDay(s, bot, ({ happening }) => void (happening.on && ids.add(happening.on.id)))
      const guest = s.guests.today.guests.length > 0
      // A guest may still write in the afternoon, when the day has had its own already: until 7 PM since 2026-12-29.
      if (guest) expect(ids.size, `seed ${seed}, day ${day}`).toBeLessThan(2)
      else expect([seed, day, ids.size]).toEqual([seed, day, day < 3 ? 0 : 1])
    }
    const kinds = s.happening.been.map((b) => b.kind)
    expect(new Set(kinds).size).toBe(kinds.length)
  }
})

/** Day 5, live, the machine on the stream and nothing else going on. */
function morning(): GameState {
  const s = createGame(7)
  s.clock.day = 5
  dispatch(s, { type: 'clock/goLive' })
  s.happening.due = null
  s.happening.quote = { day: 4, text: 'jack owes him money' }
  return s
}

/** All it can be answered with, its later questions' too. */
const answersOf = (kind: HappeningId): (string | null)[] => {
  const asks = (items: readonly Item[]): string[] => items.flatMap((x) => ('ask' in x && x.ask === 'opens' && x.asked ? x.asked.choices.map((c) => c.id) : []))
  const show = showOf(kind)
  return [null, ...new Set([...show.asked.choices.map((c) => c.id), ...Object.values(show.answers).flatMap(asks)])]
}

it('each is over within a minute whatever he says to it, and leaves no blank in a line', () => {
  for (const kind of HAPPENINGS)
    for (const say of answersOf(kind)) {
      const s = morning()
      begin(s, kind)
      let sec = 0
      const lines: string[] = []
      for (let last = 0; s.happening.on && sec < 100; sec += TICK_SEC) {
        const { ask, says } = s.happening.on
        const option = ask ? ask.choices.findIndex((c) => c.id === say || (say?.startsWith('later') && c.id.startsWith('later') && c.id <= say)) : -1
        if (ask && option >= 0 && s.clock.sec - ask.at > 2) dispatch(s, { type: 'happening/answer', id: ask.id, option })
        s.audience.interest = 60
        step(s, TICK_SEC)
        for (const l of s.chat.log) if (l.id > last) {
          last = l.id
          lines.push(l.text)
        }
        if (says) lines.push(says.text)
      }
      expect([kind, say, sec < 62]).toEqual([kind, say, true])
      const blanks = lines.flatMap((t) => t.match(/\{\w+\}/g) ?? []).filter((b) => !hasChannel(b) && !/^\{(clip|CLIP)\}$/.test(b))
      expect([kind, say, blanks]).toEqual([kind, say, []])
    }
})
