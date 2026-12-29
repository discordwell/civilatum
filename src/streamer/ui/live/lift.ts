// What lifts interest, in a word or two beside it: what he did just now, with the points it gave, or, while it climbs, what has changed. The line in the bar's
// middle says why it falls, and nothing said the other half: three strangers did every chore on the desk, and none of them found out what moves the number
// (2026-12-29).
import { useRef } from 'react'
import { LIFT_TEXT } from '../../content/screens'
import { chatFactor, faceFactor, interestRate, talkFactor, twoTrackFactor } from '../../sim/systems/audience'
import { titleUp } from '../../sim/systems/build'
import { handsOnGame, handsPlaying } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'

/** Seconds the points for a deed stand there, and a climb's reason. */
const DEED_SEC = 2.4
const CLIMB_SEC = 5
/** Points a second from which on it climbs, and under which it no longer does. */
const CLIMBS = 0.45
const STANDS = 0.15
/** So far back the change is looked for, and so many times more it has to be. */
const BACK_SEC = 9
const MORE = 1.12

export type Climb = 'plays' | 'newGame' | 'guest' | 'code' | 'machine' | 'talks' | 'face'
interface Seen { sec: number; shown: number; talk: number; face: number }
export interface LiftHeld { seen: Seen[]; climb: Climb | null; since: number }

/** What is on the stream, by what it has become. */
function shownNow(s: GameState): Climb | null {
  if (titleUp(s)) return 'newGame'
  if (s.audience.inputs.guests) return 'guest'
  const game = handsOnGame(s)
  if ((game === 'roblox' || game === 'deadwatch') && handsPlaying(s)) return 'plays'
  const { gacha, terminal } = s.audience.share
  return gacha > 0 && gacha >= terminal ? 'machine' : terminal > 0 ? 'code' : null
}

/** One step: the reason of a climb is what has grown most since a few seconds ago. Pure, but for `held`, which it goes on with. */
export function stepLift(held: LiftHeld, s: GameState): LiftHeld {
  const { sec } = s.clock
  const last = held.seen.at(-1)
  if (last && sec < last.sec) return { seen: [], climb: null, since: 0 }
  const [talk, face] = [talkFactor(s), faceFactor(s)]
  const now: Seen = { sec, shown: s.audience.ent / (talk * face * chatFactor(s) * twoTrackFactor(s)), talk, face }
  const seen = !last || sec - last.sec >= 0.5 ? [...held.seen.filter((x) => sec - x.sec <= BACK_SEC), now] : held.seen
  const rate = interestRate(s)
  if (rate < STANDS) return { seen, climb: null, since: 0 }
  if (rate < CLIMBS) return { ...held, seen }
  const grown = (k: 'shown' | 'talk' | 'face'): number => now[k] / Math.max(0.05, Math.min(...seen.map((x) => x[k])))
  const [by, most] = (['shown', 'talk', 'face'] as const).map((k) => [k, grown(k)] as const).reduce((a, b) => (b[1] > a[1] ? b : a))
  const climb = most < MORE ? null : by === 'shown' ? shownNow(s) : by === 'talk' ? 'talks' : 'face'
  if (!climb || climb === held.climb) return { ...held, seen }
  return { seen, climb, since: sec }
}

/** What stands beside the number now. */
export function useLift(s: GameState): { key: string; text: string } | null {
  const held = useRef<LiftHeld>({ seen: [], climb: null, since: 0 })
  if (s.clock.phase !== 'live') return null
  held.current = stepLift(held.current, s)
  const { gain } = s.audience, { sec } = s.clock
  if (gain && gain.points >= 1 && sec >= gain.at && sec - gain.at < DEED_SEC)
    return { key: `${gain.what} ${gain.at}`, text: LIFT_TEXT.deed.replace('{points}', String(Math.round(gain.points))).replace('{what}', LIFT_TEXT.did[gain.what]) }
  const { climb, since } = held.current
  return climb && sec - since < CLIMB_SEC ? { key: `${climb} ${since}`, text: `▲ ${LIFT_TEXT.climbs[climb]}` } : null
}
