// What the lever tests share: a lever taken as its button and shop rows take it, and the next bench's forecast after a
// day played from a bench, with the lever or without, by a player who buys nothing else that day.
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { dispatch } from '../../sim/core'
import type { Action, GameState } from '../../sim/types'
import type { Lever } from './levers'
import { forecast } from './pace'

/** What the lever's button and its shop rows do: the button's own actions, and each part bought where it is sold. */
export function take(s: GameState, l: Lever): void {
  const bought: Action[] = l.ids.flatMap((id): Action[] =>
    id === 'swarm'
      ? [{ type: 'agents/buy', id: 'swarm' }, { type: 'agents/spell', harness: 1, spell: 'SWARM IT', preset: true }]
      : id === 'cap'
        ? [{ type: 'mods/buy', id: /data-rung="(\w+)"/.exec(l.shop!)![1] } as Action]
        : [],
  )
  for (const a of [...l.act, ...bought]) dispatch(s, a)
}

/** The careful player on the day the bench advised: it follows the advice and buys nothing else. */
export const FOLLOWS: BotProfile = { ...PROFILES.careful, shop: undefined }

export const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length

/**
 * The next bench's forecast after `s` plays its day as `player` (the careful one who buys nothing), the lever taken or
 * not, and the seconds a job waited for money.
 */
export function nextDay(
  s0: GameState,
  seed: number,
  lever: Lever | null,
  player: BotProfile = FOLLOWS,
): { day: number; held: number } | null {
  const s = structuredClone(s0)
  if (lever) take(s, lever)
  let held = 0
  playDay(s, makeBot(player, seed), (x) => {
    if (x.agents.terminals.some((term) => term.job?.wait === 'money')) held += 0.1
  })
  if (s.clock.phase !== 'summary') return null
  dispatch(s, { type: 'clock/nextDay' })
  const day = forecast(s)?.day
  return day ? { day, held } : null
}
