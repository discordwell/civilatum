import { switchSound } from '../../../roll/sound'
import { arriving, nowhere, type Seen } from '../../isle/arrive'
import { fallIn } from '../../isle/sky'
import { setOut, tour, type Tour } from '../../isle/tour'
import { PRESS, type Paused } from '../../isle/trashkeys'
import { heightAt } from '../../solid'
import type { Input, State, World } from '../../types'
import { after, before, odd, type Odd } from './odd'

/** What Big Cheese keeps of its own in State.game: plain JSON. */
export interface Rules {
  level: number
  beta: boolean
  seen: Seen
  /** The window called Trash lies over the picture, and the world stands still. */
  pause: Paused | null
  /** The autopilot's way round, once it has the wheel. */
  tour: Tour | null
  /** What its bugs remember. */
  odd: Odd
}

export const begin = (level: number, beta: boolean): Rules => ({ level, beta, seen: nowhere(), pause: null, tour: null, odd: odd() })

export const input = (r: Rules, s: State, _w: World, i: Input): Input => before(r.odd, s, i)

export function step(r: Rules, s: State, w: World): void {
  // The window opens by itself at the first folder, and Resume opens another one on top. Reported, all of them are gone.
  if (r.odd.stuck) {
    if (!s.bugs.includes('pauseSoftlock')) {
      r.odd.stuck = false
      r.pause = null
    } else if (!r.pause) r.pause = { windows: 1, sure: 0 }
  }
  if (r.pause) {
    // The world stands still, but he behind the window does not.
    if (s.act) s.act.tick--
    return
  }
  arriving(r.seen, s)
  after(r.odd, s, w)
}

export function key(r: Rules, k: string, s: State, w: World): void {
  if (k === 'p' || k === 'P') return r.pause ? resume(r, s) : pause(r)
  if (!r.pause) return
  if (k === 'Enter' || k === PRESS.resume) return resume(r, s)
  if (k === PRESS.sound) return switchSound()
  if (k === PRESS.empty) return empty(r.pause, s)
  if (!k.startsWith(PRESS.go)) return
  // Out of the sky over the folder he has clicked, a little towards the middle of it.
  const place = w.map.places.find((p) => p.id === k.slice(PRESS.go.length))
  if (!place || !r.seen.all.includes(place.id)) return
  resume(r, s)
  const spot = w.spots[`${place.id}.land`]?.at ?? [place.x, heightAt(w.land, place.x, place.z) || 0, place.z]
  fallIn(s, spot[0], spot[2])
}

const pause = (r: Rules): void => void (r.pause = { windows: 1, sure: 0 })
function resume(r: Rules, s: State): void {
  if (r.odd.stuck && r.pause) return void (r.pause.windows = Math.min(12, r.pause.windows + 1))
  r.pause = null
  if (s.act?.kind === 'shrug' || s.act?.kind === 'sign') s.act = null
}
/** Are you sure? He is not; and pressed again he says so. */
function empty(p: Paused, s: State): void {
  p.sure = p.sure === 0 ? 1 : 2
  s.act = p.sure === 1 ? { kind: 'shrug', tick: s.tick } : { kind: 'sign', tick: s.tick, what: 'no' }
}

export const bot = (r: Rules, s: State, w: World): Input => tour((r.tour ??= setOut(s.seed)), s, w)
