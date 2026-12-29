// Who says something when: what stands beside the road, what has just happened, and what one says when nothing does.
import type { Car, State } from '../../types'
import { CHURCH, STOP } from './desert'
import { roundOf } from './goods'
import { SCENES, type Cause } from './lines'
import type { Trip } from './state'
import { CARTONS, GANTRY_AT, HOBBS, HOME } from './street'
import { hush, speak } from './talk'
import { at, beside, FROM } from './way'

/** Said once as the car comes by: so many metres along. `level`: only in that round. */
const PLACES: readonly (readonly [way: number, cause: Cause, level?: number])[] = [
  [34, 'oven'], [62, 'yet'], [HOBBS - 34, 'hobbs'], [GANTRY_AT - 40, 'gantry'], [320, 'cheese'], [372, 'hop'], [CHURCH - 26, 'church'], [560, 'yet'], [STOP - 62, 'need'],
  [FROM.climb + 34, 'cheese'], [FROM.climb + 190, 'scenic'], [FROM.climb + 262, 'wire'], [FROM.nothing + 60, 'yet'], [FROM.nothing + 190, 'cheese'],
]
/** What the storm takes behind them: at this x. */
const GONE: readonly (readonly [x: number, cause: Cause])[] = [[HOME.x + 7, 'oven.off'], [at(HOBBS).x, 'hobbs.gone'], [at(CHURCH).x + 8, 'church.gone']]

export function gossip(r: Trip, s: State) {
  const c = s.ride as Car, { talk } = r, { goes, night, up } = roundOf(r.level)
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick === s.tick; i--) {
    const { kind, what } = s.moments[i]!
    switch (kind) {
      case 'slips': speak(r, s, what === 'right' ? 'tip.right' : 'tip.left'); break
      case 'save': speak(r, s, 'save'); break
      case 'lost': case 'taken': {
        const cause = (what?.startsWith('tier') ? 'lost.cake' : `lost.${what}`) as Cause
        // Four seconds nobody, not even the radio.
        if (what === 'tv') hush(r, s, 0.2)
        if (cause in SCENES) speak(r, s, cause)
        break
      }
      case 'bites': case 'handbag': case 'sneeze': case 'jump': case 'landed': case 'over': case 'heave': case 'hears': case 'bonk': speak(r, s, kind as Cause); break
      case 'nudge': speak(r, s, 'nudge'); break
      case 'quiet': hush(r, s, 99); break
      case 'roar': r.talk.peace = s.tick; speak(r, s, 'leave'); speak(r, s, goes === 'kid' ? 'back' : `back.${goes}`); break
      case 'again': speak(r, s, 'again'); break
      case 'honk': break
      case 'hendersons': case 'hendersons.wave': case 'hendersons.gone': speak(r, s, kind); break
      case 'struck': speak(r, s, 'pole'); break
      case 'knock': if (what === 'card' && Math.abs(r.way - CARTONS) < 25) speak(r, s, 'free', true); break
      case 'phase.out': speak(r, s, 'leave'); break
      case 'phase.end': hush(r, s, 0.6); break
      case 'it': speak(r, s, 'it'); break
    }
  }
  if (r.phase !== 'drive' || r.chase) return
  for (const [way, cause] of PLACES) if (r.told < way && r.way >= way) {
    speak(r, s, cause === 'need' && goes !== 'kid' ? `need.${goes}` : cause)
    if (cause === 'cheese') r.glance = s.tick
  }
  r.told = Math.max(r.told, r.way)
  for (const [x, cause] of GONE) if (r.storm.x > x && r.storm.x < x + 60) speak(r, s, cause, true)
  if (Math.abs(r.off) > 9 && s.tick % 60 === 0) speak(r, s, 'field')
  if (c.at[0] - r.storm.x < 16 && r.storm.mood === 'comes' && s.tick % 90 === 0) speak(r, s, 'near')
  if (r.idle === 70) speak(r, s, 'stands')
  // In the fog Mom reads the road off the map, and is right.
  if (s.bugs.includes('fogWall') && s.tick % 40 === 0) {
    const now = at(r.way + 8).bend, soon = at(r.way + 58).bend
    if (soon && Math.sign(soon) !== Math.sign(now)) speak(r, s, soon > 0 ? 'fog.left' : 'fog.right')
  }
  if (night && r.way > 150 && r.tower.up.at(-1)?.id === 'lamp') speak(r, s, 'night', true)
  if (r.tower.up.some((l) => l.id === 'piano') && Math.abs(r.tower.lean) > 15) speak(r, s, 'piano', true)
  if (up.length && r.way > 130) speak(r, s, 'wedding', true)
  // Quiet for a while: somebody thinks of something. Twice it comes near Dad, and then nobody says anything.
  const { now, next, peace } = talk
  if (now || next.length || s.tick < peace + 100 || r.tower.tip || r.way > FROM.canyon - 90 || Math.abs(r.way - STOP) < 90) return
  const near = r.way > 420 && !talk.told.cat ? 'cat' : r.way > 1150 && !talk.told.ears ? 'ears' : 'quiet'
  if (speak(r, s, near)) {
    if (near === 'cat') r.sad = s.tick
    talk.peace = s.tick
  }
}
/** Where Mr. Hobbs is, and where he mows. */
export const hobbsAt = (tick: number) => {
  const u = ((tick / 60) % 14) / 14, there = u < 0.5 ? u * 2 : 2 - u * 2
  return { at: beside(HOBBS - 7 + there * 14, 9.4), back: u >= 0.5 }
}
