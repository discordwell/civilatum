// Publish stands on the stream for as long as he looks at it. Interest, the fans who leave a silence and every pool of
// chat's lines go on by rules of their own meanwhile: on 2026-12-28 a third of his viewers left while he looked, and
// somebody in chat typed "type 1 if ur bored".
import { expect, it } from 'vitest'
import { DEMANDS, QUESTIONS } from '../content/asks'
import { ANYTIME_CHAT, DONATIONS, EXCHANGES, RESUB_MESSAGES, SHIP_IT_CHAT } from '../content/chat'
import { step } from './core'
import { fixtureState } from './fixtures'
import { readyShown } from './systems/build'
import { fits } from './systems/chat/asks'
import { canSay } from './systems/chat/needs'
import { TICK_SEC } from './types'

it('while Publish stands nobody leaves, though he looks at it in silence till midnight', () => {
  const s = fixtureState('ready')
  const { interest, fans } = s.audience
  let least = { interest, fans }
  while (readyShown(s) && s.clock.phase === 'live') {
    step(s, TICK_SEC)
    least = { interest: Math.min(least.interest, s.audience.interest), fans: Math.min(least.fans, s.audience.fans) }
  }
  expect(s.senses.silentSec).toBeGreaterThan(120)
  expect(least).toEqual({ interest, fans })
})

it('with every feature tested nobody tells him to play it, calls it boring or wants it closed', () => {
  const s = fixtureState('ready')
  const said = [
    ...[ANYTIME_CHAT, SHIP_IT_CHAT, RESUB_MESSAGES, EXCHANGES.map((e) => e[0]!)].flat(),
    ...DONATIONS.map((d) => d.tts),
  ].filter((text) => canSay(s, text))
  const asked = [QUESTIONS, DEMANDS].flatMap((x) => Object.values(x).flat()).filter((d) => fits(s, d))
  const all = [...said, ...asked.map((d) => d.text)]
  expect(all.length).toBeGreaterThan(400)
  // Whoever says that he plays it himself tells him nothing.
  const tells = /\b(bored|boring|(?<!\b(we|i) )play (it|ur game|the game)|press play|close it)\b/i
  expect(all.filter((text) => tells.test(text))).toEqual([])
})
