// A stranger who was playing read "nobody is playing it" on the page, and at the slot machine "he is yelling at it. it is a MOUSE" (2026-12-31). People write what
// they see, and by the time somebody has written it he is often at something else.
import { expect, it } from 'vitest'
import type { ReviewCue } from '../../../content/reviews'
import { PROFILES, makeBot, playDay } from '../../bot'
import { dispatch } from '../../core'
import { fixtureState } from '../../fixtures'
import type { Leisure } from '../../leisure'
import type { GameState } from '../../types'

const shown = (s: GameState, src: 'roblox' | 'gacha' | 'deadwatch' | 'shop'): boolean => s.audience.share[src] > 0
const SO: Partial<Record<ReviewCue, (s: GameState) => boolean>> = {
  begins: (s) => s.build.playtest !== null,
  leaves: (s) => s.build.playtest === null,
  auto: (s) => shown(s, 'roblox') && (s.build.playtest === null || s.clock.sec - s.senses.playedAt > 1),
  gacha: (s) => shown(s, 'gacha'),
  deadwatch: (s) => shown(s, 'deadwatch'),
  page: (s) => shown(s, 'shop'),
  grin: (s) => shown(s, 'roblox'),
  rage: (s) => shown(s, 'roblox'),
}

it('nobody writes that he is at something he has left', () => {
  const s = fixtureState('won')
  dispatch(s, { type: 'clock/goOn' })
  const wrong: string[] = []
  const about = new Set<ReviewCue>()
  let last = 0
  const restless: Leisure = Array.from({ length: 12 }, () => [['roblox', 7], ['shop', 5], ['gacha', 9], ['deadwatch', 9]] as const).flat()
  for (let day = 0; day < 2; day++)
    playDay(s, makeBot({ ...PROFILES.average, leisure: restless }, 3 + day), () => {
      const r = s.shop.page.at(-1)
      if (!r || r.id === last) return
      last = r.id
      if (!r.about || !(r.about in SO)) return
      about.add(r.about)
      if (!SO[r.about]!(s)) wrong.push(`${r.about}: ${r.text}`)
    })
  expect(wrong).toEqual([])
  expect(about.size).toBeGreaterThan(3)
}, 60_000)
