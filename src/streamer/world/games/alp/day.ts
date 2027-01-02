import type { State } from '../../types'
import type { Rules } from './state'

// The day on the alp goes with what he has done and with no clock: it is sunrise when he comes out of the cellar, blue morning a minute and a half later, and then a little later with each bell; when all of them have rung the sun goes down. Nobody is ever late. How each hour looks is in alp/hours.ts; here is only which one it is.

/** Where it rests, as numbers of alp/hours.ts. */
export const DAY = { sunrise: 0, day: 0.3, late: 0.58, glow: 0.7, dusk: 0.76, night: 1 } as const

/** The hour after so many of the bells, 0 to 1. Until the first of them it is morning already, as soon as the title is over: the red of the sunrise is for the moment in which he comes out, and for the evening. Waiting for
 * three bells all of the first ten minutes had been of one violet grey, and the blue day behind it nobody got to see (an art director, 2027-01-01). */
export const hourOf = (part: number): number => (part >= 1 ? DAY.glow : DAY.day + (DAY.late - DAY.day) * part)
/** Of the day in a second: half a minute to a minute from one hour to the next. Where the sun goes over the south (alp/hours.ts) it does so in a tenth of the day, and there half as fast, or the shadows run. */
const RUNS = 0.006, OVER = [0.35, 0.45] as const
/** On to that hour, never back. Whoever has set `hour` himself (`world.state().game.hour = 0.7`, to look at a place) has it as long as no bell rings. */
export function goesTo(r: Rules, hour: number, quick = 1): void {
  if (r.told !== undefined && r.told !== r.hour) return
  const by = hour - r.hour
  const slow = r.hour >= OVER[0] && r.hour < OVER[1] ? 0.5 : 1
  if (by > 1e-6) r.hour += Math.min(by, (Math.max(RUNS * slow, by * 0.05) * quick) / 60)
  r.told = r.hour
}

/**
 * While nobody plays the day goes by itself, and a little faster: whoever looks on for some minutes sees the peaks glow, and then the night. So much of the day in a second up to each hour: he comes to the snow in the last high sun, and the peaks glow for a minute and a half, from the ox on. (They had glowed from the snow on, and the darkest places came at the darkest hour: two art directors, 2027-01-01.) At night he sleeps after a minute and a quarter, as soon as he sees the hut from where he is (hands.ts), and it is morning.
 * Whoever takes the keys in the middle of that has the hour there is, and from then on the day of his bells; but in the evening, with bells still to ring, it gets dark and then light again first. */
const GOES: readonly (readonly [till: number, runs: number])[] = [[0.35, 0.003], [0.45, 0.0026], [0.62, 0.0018], [0.72, 0.00095], [DAY.night, 0.0042]]
const LOOKS = { least: 60 * 66, most: 60 * 120 } as const, SOON = { least: 60 * 6, most: 60 * 14 } as const
export function filmed(r: Rules, s: State, on: boolean): boolean {
  if (r.told !== undefined && r.told !== r.hour) return true
  if (r.night || r.dawn) return nights(r, s, on ? LOOKS : SOON), true
  if (!on && r.hour <= DAY.late + 0.02) return false
  r.hour = r.told = Math.min(DAY.night, r.hour + ((GOES.find(([till]) => r.hour < till)?.[1] ?? 1) * (on ? 1 : 3)) / 60)
  if (r.hour >= DAY.night) r.night = s.tick
  return true
}
/** He has seen enough of the night. */
export const tired = (r: Rules, s: State): boolean => !!r.night && !r.eve && !r.dawn && s.tick - r.night > LOOKS.least

/** A night is over when he has rested: he stands still for a moment, his eyes fall shut, and it is morning. Ticks: how long the night is at least, how long he stands, how long it stays dark, and how long somebody who never stands has to wait. */
const NIGHT = { least: 60 * 150, stands: 150, shut: 100, most: 60 * 420 } as const
export function nights(r: Rules, s: State, { least, most }: { least: number; most: number } = NIGHT): void {
  if (r.dawn) {
    if (s.tick - r.dawn === NIGHT.shut / 2) Object.assign(r, { hour: DAY.sunrise, told: DAY.sunrise, night: 0 } satisfies Partial<Rules>)
    if (s.tick - r.dawn >= NIGHT.shut) r.dawn = 0
    return
  }
  // From the morning on the days go by by themselves, one in some twenty minutes.
  if (!r.night) {
    r.hour = Math.min(DAY.night, r.hour + DAY.night / (60 * 60 * 18))
    r.told = r.hour
    if (r.hour >= DAY.night) r.night = s.tick
    return
  }
  goesTo(r, DAY.night, 2)
  const age = s.tick - r.night
  if ((age > least && r.stood > NIGHT.stands) || age > most) r.dawn = s.tick
}
/** How far his eyes are shut, 0 to 1. */
export const shut = (r: Rules, s: State): number => { const u = r.dawn ? (s.tick - r.dawn) / NIGHT.shut : 1; return u >= 1 ? 0 : Math.min(1, u * 2.6, (1 - u) * 2.6) }
