// What the rest of the day counts on: it comes once, never beside a guest, holds chat for less than a minute and lets go of it, whatever
// he answers and whatever is written for it next; and that he is heard from the first second on.
import { expect, it } from 'vitest'
import { HAPPENINGS, RAIDS, isRaider, showOf } from '../../../content/happenings'
import type { HappeningId, Item } from '../../../content/happenings/script'
import { hasChannel } from '../../../identity/channel'
import { PROFILES, makeBot, playDay } from '../../bot'
import { createGame, dispatch, step } from '../../core'
import type { GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { goesRound } from '../chat'
import { isSentence } from '../chat/words'
import { askedNow, begin, isAside } from './index'

// `keys` leaves every letter alone: until 2026-12-29 a guest's lay there till the evening, and the day had neither him nor anything of its own.
it.each(['beginner', 'keys'] as const)('from day 3 on an ordinary day has one, a day with a guest none, and none comes twice (%s)', (who) => {
  for (const seed of [1, 2, 3]) {
    const s = createGame(seed)
    const bot = makeBot(PROFILES[who], seed)
    for (let day = 1; day <= 9; day++) {
      const ids = new Set<number>()
      playDay(s, bot, ({ happening }) => void (happening.on && ids.add(happening.on.id)))
      const guest = s.guests.today.guests.length > 0
      expect([seed, day, ids.size]).toEqual([seed, day, day < 3 || guest ? 0 : 1])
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
const asks = (items: readonly Item[]): string[] => items.flatMap((x) => ('ask' in x && x.ask === 'opens' && x.asked ? x.asked.choices.map((c) => c.id) : []))
const answersOf = (kind: HappeningId): (string | null)[] => {
  const show = showOf(kind)
  return [null, ...new Set([...show.asked.choices.map((c) => c.id), ...Object.values(show.answers).flatMap(asks)])]
}

it('each is over within a minute whatever he says to it, and leaves no blank in a line', () => {
  for (const kind of HAPPENINGS)
    for (const say of answersOf(kind)) {
      const greets = asks(showOf(kind).script) // and whoever answers the question has said hello too
      const s = morning()
      begin(s, kind)
      let sec = 0
      const lines: string[] = []
      for (let last = 0; s.happening.on && sec < 100; sec += TICK_SEC) {
        const { ask, says } = s.happening.on
        const option = ask ? ask.choices.findIndex((c) => c.id === say || (say?.startsWith('later') && c.id.startsWith('later') && c.id <= say) || (say !== null && greets.includes(c.id))) : -1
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

// An office meeting went on through his run of nine, and chat spoke of Martin and of nothing else (2026-12-29).
it('from three in a row against Gamblor on it waits, chat is with him, and it goes on once the run is over', () => {
  const s = morning()
  dispatch(s, { type: 'desk/show', pane: 'gacha' })
  begin(s, 'meeting')
  const call = (right: boolean): number => {
    for (let t = 0; t < 1.2; t += TICK_SEC) step(s, TICK_SEC)
    const { side } = s.gacha.machine.tell
    const [at, line] = [s.happening.on!.t, s.chat.log.at(-1)?.id ?? 0]
    dispatch(s, { type: 'gacha/call', side: right ? side : side > 0 ? -1 : 1 })
    while (s.gacha.machine.balls.length > 0) step(s, TICK_SEC)
    if (s.gacha.duel.run > 3) expect(s.chat.log.some((l) => l.id > line)).toBe(true)
    return s.happening.on!.t - at
  }
  expect([call(true), call(true)].every((t) => t > 1)).toBe(true)
  call(true)
  expect([call(true), call(true), call(false)]).toEqual([0, 0, 0])
  for (let t = 0; t < 4; t += TICK_SEC) step(s, TICK_SEC)
  expect(call(true)).toBeGreaterThan(1)
})

// The window stood over Gamblor's eyes for the whole of a run, its seconds stopped at 0:08, and T took only its buttons away (2026-12-29).
it('his computer asks nothing in the middle of a run, and has as many seconds left after it', () => {
  const s = morning()
  dispatch(s, { type: 'desk/show', pane: 'gacha' })
  begin(s, 'restart')
  const call = (right: boolean): void => {
    const { side } = s.gacha.machine.tell
    dispatch(s, { type: 'gacha/call', side: right ? side : side > 0 ? -1 : 1 })
    while (s.gacha.machine.balls.length > 0) step(s, TICK_SEC)
  }
  for (let i = 0; i < 2; i++) call(true)
  expect([isAside(s), askedNow(s)?.id]).toEqual([false, s.happening.on!.ask!.id])
  call(true)
  const left = (): number => s.happening.on!.ask!.until! - s.happening.on!.t
  const had = left()
  for (const right of [true, true, false]) {
    expect([isAside(s), askedNow(s)]).toEqual([true, null])
    call(right)
  }
  while (isAside(s)) step(s, TICK_SEC)
  expect(askedNow(s)).not.toBeNull()
  expect(had - left()).toBeLessThan(0.5)
})

// He typed "welcome everybody" as the alert came, and read "HE DOES NOT SPEAK" (2026-12-29).
it('whoever speaks as it comes is answered at once, and nothing of their coming is left out', () => {
  for (const kind of HAPPENINGS) {
    if (kind === 'restart' || kind === 'meeting') continue // a computer hears only what it asks for, and in a meeting he is on mute
    const s = morning()
    begin(s, kind)
    while (!s.happening.on!.ask) step(s, TICK_SEC)
    dispatch(s, { type: 'stream/heard', words: ['welcome', 'everybody'], final: true })
    const from = s.clock.sec
    expect([kind, s.happening.on!.spoke]).toEqual([kind, true])
    const texts: string[] = []
    let heard = Infinity
    for (let id = 0; s.happening.on; ) {
      s.audience.interest = 60
      step(s, TICK_SEC)
      const now = s.chat.log.filter((l) => l.id > id).map((l) => l.text)
      id = s.chat.log.at(-1)?.id ?? id
      texts.push(...now)
      if ([...now, s.happening.on?.says?.text ?? ''].some((x) => /\{(said|SAID)\d+\}/.test(x))) heard = Math.min(heard, s.clock.sec - from)
    }
    expect([kind, heard < 6]).toEqual([kind, true])
    if (!isRaider(kind)) continue
    const { script } = RAIDS[kind]
    for (const x of script.slice(0, script.findIndex((y) => 'beat' in y || ('ask' in y && y.ask === 'closes'))))
      if (Array.isArray(x)) expect(texts).toContain(x[1])
  }
})

// Each waited for the other to be over, and nobody typed a word for the rest of the day (2026-12-29).
it('a scene Claude has in chat waits until it is over, and it goes on', () => {
  const s = morning()
  begin(s, 'gary')
  const who = { a: 'a', b: 'b' }
  s.agents.acting.push({ at: s.clock.sec + 1, beat: { at: 1, who: 'claude', text: 'Hello.' }, who })
  for (let sec = 0; s.happening.on && sec < 62; sec += TICK_SEC) step(s, TICK_SEC)
  expect(s.happening.on).toBeNull()
  for (let sec = 0; sec < 3; sec += TICK_SEC) step(s, TICK_SEC)
  expect(s.agents.acting).toEqual([])
})

it('an hour later nobody else has a sentence to say between their four', () => {
  const s = morning()
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  begin(s, 'restart')
  const lines = (showOf('restart').later as readonly (readonly [string, string])[]).map((l) => l[1]).filter(isSentence)
  let said: string[] = []
  while (s.clock.phase === 'live' && !said.includes(lines.at(-1)!)) {
    s.audience.interest = 60
    step(s, TICK_SEC)
    if (s.happening.after?.alone || !s.happening.after) said = s.chat.log.flatMap((l) => (l.kind === 'msg' && isSentence(l.text) ? [l.text] : []))
  }
  expect(said.slice(-lines.length)).toEqual(lines)
})

it.each([
  ['I need a new car', 'wish', 'a new car'],
  ['can you get me a pizza please', 'wish', 'a pizza'],
  ['i want my dad back', 'wish', 'his dad back'],
  ['bread', 'wish', 'bread'],
  ['a boat that can fly over the sea', 'wish', 'a boat'],
  ['hi', 'word', 'hi'],
  ['NO', 'word', 'no'],
  ['cereal is a soup', 'word', 'cereal'],
  ['my cat is a lawyer', 'line', 'my cat is a lawyer'],
  ['go away', undefined, 'go away'],
  ['???', undefined, null],
] as const)('of "%s" they repeat (%s) %s', (line, repeats, what) => {
  expect(goesRound(line.split(' '), repeats)).toBe(what)
})
