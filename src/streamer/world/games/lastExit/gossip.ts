// Who says something when: what stands beside the road, what has just happened, and what one says when nothing does.
import type { Car, State } from '../../types'
import { CHURCH, STOP } from './desert'
import { goOf } from './drive'
import { roundOf } from './goods'
import { FAST, SCENES, type Cause } from './lines'
import { fogNow } from './odd'
import type { Trip } from './state'
import { CARTONS, GANTRY_AT, HOBBS, HOME } from './street'
import { heard, hush, speak } from './talk'
import { at, beside, FROM } from './way'

/** Said once as the car comes by: from so many metres along, and until when it makes sense. */
const PLACES: readonly (readonly [way: number, cause: Cause, upTo: number])[] = [
  [5, 'oven', 150], [HOBBS - 52, 'hobbs', HOBBS - 4], [HOBBS + 16, 'yet', 196], [GANTRY_AT - 46, 'gantry', GANTRY_AT], [318, 'cheese', 350], [368, 'hop', 400], [CHURCH - 42, 'church', CHURCH + 4],
  [FROM.climb + 100, 'cat', FROM.climb + 130], [FROM.climb + 172, 'wire', FROM.climb + 236], [FROM.climb + 262, 'scenic', FROM.nothing - 6], [FROM.nothing + 14, 'yet', FROM.nothing + 90], [FROM.nothing + 176, 'cheese', FROM.canyon - 60],
]
/** Seconds before the handbrake at which the kid begins, so that it is pulled on his last word. */
const NEEDS = 3.7
/** What the storm takes behind them, at this x: they say so if they have said something about it before. */
const GONE: readonly (readonly [x: number, cause: Cause, before: Cause])[] = [[HOME.x + 7, 'oven.off', 'oven'], [at(HOBBS).x, 'hobbs.gone', 'hobbs'], [at(CHURCH).x + 8, 'church.gone', 'church']]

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
      case 'nudge': case 'shoved': speak(r, s, kind); break
      case 'quiet': {
        // The last word may be finished.
        const { now } = talk
        hush(r, s, 99)
        talk.now = now
        break
      }
      case 'roar': talk.still = s.tick; speak(r, s, 'leave'); speak(r, s, goes === 'kid' ? 'back' : `back.${goes}`); break
      case 'again': speak(r, s, 'again'); break
      case 'phase.wait':
        // Mom has pulled the handbrake: nobody has anything else to say.
        talk.next = []
        if (talk.on && !FAST.has(talk.on.cause)) talk.on.lines = []
        if (goes === 'kid' && !r.stopped && !heard(r, 'need')) speak(r, s, 'need.late', true)
        break
      case 'hendersons': case 'hendersons.wave': case 'hendersons.gone': speak(r, s, kind); break
      case 'struck': speak(r, s, 'pole'); break
      case 'knock': if (what === 'card' && Math.abs(r.way - CARTONS) < 25) speak(r, s, 'free', true); break
      case 'phase.out': speak(r, s, 'leave'); break
      case 'phase.end': hush(r, s, 0.6); break
      case 'it': speak(r, s, 'it'); break
    }
  }
  // Dad looks at the cheese, and Mom, who has not looked up, says it. The cat: his ears go down.
  if (talk.on?.cause === 'cheese' && !talk.now) r.glance = s.tick
  if (talk.now?.cause === 'cat' && talk.now.from === s.tick - 1 && talk.on?.lines.length) r.sad = s.tick
  if (r.phase !== 'drive' || r.chase) return
  const v = Math.max(8, goOf(s)), needs = !r.stopped && r.way > STOP - v * NEEDS - 6
  if (needs) speak(r, s, goes === 'kid' ? 'need' : `need.${goes}`, true, STOP)
  for (const [way, cause, upTo] of PLACES) if (r.told < way && r.way >= way) speak(r, s, cause, false, upTo)
  r.told = Math.max(r.told, r.way)
  for (const [x, cause, before] of GONE) if (r.storm.x > x && r.storm.x < x + 60 && heard(r, before)) speak(r, s, cause, true)
  if (Math.abs(r.off) > 9 && s.tick % 60 === 0) speak(r, s, 'field')
  if (c.at[0] - r.storm.x < 16 && r.storm.mood === 'comes' && s.tick % 90 === 0) speak(r, s, 'near')
  if (r.idle === 70) speak(r, s, 'stands')
  // In the fog Mom reads the road off the map, and is right.
  const fog = fogNow(r, s) > 0.5, was = fogNow(r, s, s.tick - 1) > 0.5
  if (fog !== was && r.way > 60) speak(r, s, fog ? 'fog.back' : 'fog.gone')
  if (fog && s.tick % 40 === 0) {
    const now = at(r.way + 8).bend, soon = at(r.way + 58).bend
    if (soon && Math.sign(soon) !== Math.sign(now)) speak(r, s, soon > 0 ? 'fog.left' : 'fog.right')
  }
  if (night && r.way > 150 && r.tower.up.at(-1)?.id === 'lamp') speak(r, s, 'night', true)
  if (r.tower.up.some((l) => l.id === 'piano') && Math.abs(r.tower.lean) > 15) speak(r, s, 'piano', true)
  if (up.length && r.way > 130) speak(r, s, 'wedding', true)
  // Quiet for a while: somebody thinks of something, unless something is about to come by.
  const { now, on, next, still } = talk, soon = r.way + v * 5
  if (now || on || next.length || s.tick < still + 100 || r.tower.tip || r.way > FROM.canyon - 90 || needs || (!r.stopped && soon > STOP - v * NEEDS)) return
  if (PLACES.some(([way]) => way > r.way && way < soon)) return
  // Two of them come near Dad, and then nobody says anything.
  speak(r, s, r.way > 420 && !talk.told.cat ? 'cat' : r.way > 1150 && !talk.told.ears ? 'ears' : 'quiet')
}
/** Where Mr. Hobbs is, and where he mows. */
export const hobbsAt = (tick: number) => {
  const u = ((tick / 60) % 14) / 14, there = u < 0.5 ? u * 2 : 2 - u * 2
  return { at: beside(HOBBS - 7 + there * 14, 9.4), back: u >= 0.5 }
}
