// Every system puts lines, cards and waves of emotes into the one column chat has. On a check of 2026-12-28 each of them
// was fine alone, and together they carried the best lines off in a second and answered cards that said nothing.
import { expect, it } from 'vitest'
import { QUESTIONS } from '../../../content/asks'
import { BUG_CHAT, DONATIONS, MONEY_CHAT } from '../../../content/chat'
import { dispatch, step } from '../../core'
import { fixtureState } from '../../fixtures'
import { TICK_SEC } from '../../types'
import { earn } from '../money'
import { CHAT, chatBurst, chatEcho, openAsk } from '.'
import { stageOf } from './stage'
import { isSentence, noteSaid } from './words'

it('what somebody writes stays until it can be read, however loud the moment', () => {
  const s = fixtureState('playtest')
  s.chat.log = []
  openAsk(s, QUESTIONS.game[0]!)
  for (let t = 0; t < CHAT.askSec - 1; t += TICK_SEC) {
    if (Math.round(t / TICK_SEC) % 10 === 0) {
      chatBurst(s, 'gag', 4)
      chatEcho(s, BUG_CHAT.mouseWalks, 5)
    }
    step(s, TICK_SEC)
  }
  const { log } = s.chat
  const under = log
    .filter((l) => l.kind === 'msg' && isSentence(l.text) && l.at < s.clock.sec - CHAT.readSec)
    .map((l) => log.filter((x) => x.id > l.id && x.at - l.at < CHAT.readSec).length)
  expect(under.length).toBeGreaterThan(10)
  expect(Math.max(...under)).toBeLessThanOrEqual(CHAT.rows - CHAT.askRows)
})

it('a donation that says nothing is not answered as if it did', () => {
  const s = fixtureState('lateRun')
  for (const d of DONATIONS) noteSaid(s, d.tts)
  s.chat.log = []
  s.chat.echoes = []
  s.chat.donos = []
  s.chat.nextDono = 0
  for (let i = 0; i < 40; i++) {
    earn(s, 100, 'donations')
    s.chat.nextDono = 0
    for (let t = 0; t < 3; t += TICK_SEC) step(s, TICK_SEC)
  }
  const cards = s.chat.log.filter((l) => l.kind === 'alert' && l.alert === 'donation')
  expect(cards.length).toBeGreaterThan(5)
  const words = MONEY_CHAT.tts.filter((x) => isSentence(x))
  expect(s.chat.log.filter((l) => l.kind === 'msg' && words.includes(l.text))).toEqual([])
})

// Regression (2026-12-28): 'PIGEON??' is one word, so it was taken for noise, and a wave of FASTER left no room for it.
it('a word of his is thrown back at him, however loud chat is', () => {
  const s = fixtureState('midRun')
  for (let rounds = 0; rounds < 8; ) {
    while (stageOf(s)) step(s, TICK_SEC) // a crash or a big win would have chat to itself
    s.chat.log = []
    const from = s.nextId
    dispatch(s, { type: 'stream/heard', words: ['my', 'pigeon', 'is', 'a', 'genius'], final: true })
    const to = s.nextId
    let busy = false
    for (let t = 0; t < 6; t += TICK_SEC) {
      if (Math.round(t / TICK_SEC) % 10 === 0) {
        chatBurst(s, 'bored', 4)
        chatEcho(s, BUG_CHAT.mouseWalks, 3)
      }
      step(s, TICK_SEC)
      busy ||= stageOf(s) !== null
    }
    if (busy) continue // one began in the middle of it
    rounds++
    // What they make of a round one of those had to itself may come as late as this one.
    const of = (text: string): number => Number(/^\{SAID(\d+)\}\?\?$/.exec(text)?.[1])
    expect(s.chat.log.filter((l) => l.kind === 'msg' && l.paint === 'mention' && of(l.text) >= from && of(l.text) < to)).toHaveLength(1)
  }
})
