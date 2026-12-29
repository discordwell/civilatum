// The storm that eats the world. Its front is a line across the map: behind it there is no colour, then no squares, then only paper.
// It never ends the game. It takes a thing or two, and then it gets a handbag on the nose. Pure.
import { FROM, GAP, at } from './way'

export const STORM = {
  /** Metres a second at least, and how much faster for each metre it is farther behind than it wants to be. */
  speed: 13, hurry: 0.55, most: 34,
  /** How far behind it likes to be: in the street, in the desert, on the plain. */
  behind: [66, 56, 42],
  /** How far it is thrown back by the handbag, and how fast. */
  back: 64, flies: 150,
  /** Seconds between two things it takes, and how many it takes the first time and the second. After that it only sees the handbag.
   * It leaves them so many: whoever has lost much already loses one, no more. */
  takes: 0.8, meals: [3, 2] as readonly number[], leaves: 8,
  /** Whoever has nothing left, or keeps his hands off, it pushes along with its nose, m/s. Whoever drives faster leaves it behind: so far
   * away it lets go. */
  pushes: 8, lets: 9,
  /** So many seconds it pushes; then it shoves them away, so fast, and sits there out of breath for so many. While it pushes one sees the car from the side, and
   * a stranger steered for ten seconds on a road he could not see (2026-12-29). */
  shoves: 2.2, flings: 27, tired: 3,
}
/** Half the length of the car. */
const TAIL = 3.9

export type Mood = 'comes' | 'bites' | 'hit' | 'waits' | 'pushes' | 'sleeps'
export interface Storm {
  /** The front, in metres of the map to the east. */
  x: number
  mood: Mood
  /** The tick the mood began. */
  since: number
  /** How often it has had its nose hit, and what it has taken since it came. */
  hits: number
  took: number
  /** The way of its throat: 0 far behind in the wall, 1 at the tail of the car. */
  reach: number
  /** 1: a long stretch of grey lies behind the front, and the wall stands far off. 0: all of it is close by. */
  deep: number
  /** The tick until which it is out of breath. */
  tired?: number
}
export const newStorm = (x: number): Storm => ({ x, mood: 'comes', since: 0, hits: 0, took: 0, reach: 0, deep: 0 })

/** How many things it takes this time: `left` are still there. */
const meal = (m: Storm, left: number): number => {
  const had = m.took + left
  return Math.min(STORM.meals[m.hits] ?? 0, had, Math.max(1, had - STORM.leaves))
}
/** When in a bite Grandma has had enough, in seconds from its beginning: she climbs up, and swings. */
export const bonkAt = (m: Storm, left: number) => (meal(m, left) + 1) * STORM.takes + 0.35

/** What happened to it in this tick. */
export type Did = 'bites' | 'takes' | 'bonk' | 'pushes' | 'shoves' | null
/** The car as the storm sees it: where it is, how far along, whether there is anything left to take. */
export interface Prey { x: number; way: number; left: number; tick: number; /** Ticks in which nobody has driven it. */ idle: number; /** In the later rounds: so many metres less between them. */ nearer: number }

/** Until he is round the second hairpin it is busy at the filling station: the road comes back towards it there. */
const STATION = at(690).x
export const limit = (way: number): number => (way < FROM.nothing - 24 ? STATION + 8 : at(GAP.from).x - 3)

export function stepStorm(m: Storm, p: Prey): Did {
  const DT = 1 / 60
  const t = (p.tick - m.since) * DT
  const go = (mood: Mood) => {
    m.mood = mood
    m.since = p.tick
  }
  const tail = p.x - TAIL
  // At the canyon it is close, and nothing but a mouth.
  m.deep += ((m.mood === 'waits' || m.mood === 'sleeps' || p.way > GAP.from - 60 ? 0 : p.way > FROM.climb + 60 && p.way < FROM.nothing ? 0.45 : 1) - m.deep) * 0.02
  // Hit, it stays where it is for a moment and cannot believe it.
  m.reach += ((m.mood === 'bites' || m.mood === 'pushes' || (m.mood === 'hit' && t < 0.42) ? 1 : 0) - m.reach) * (m.mood === 'hit' ? 0.24 : 0.09)
  switch (m.mood) {
    case 'comes': {
      if (p.tick < (m.tired ?? 0)) return null
      const act = p.way < FROM.desert ? 0 : p.way < FROM.nothing ? 1 : 2
      const far = p.x - m.x - Math.max(30, STORM.behind[act]! - p.nearer)
      // Whoever stands there and waits is fetched.
      const most = p.idle > 200 ? Infinity : limit(p.way)
      if (m.x < most) m.x = Math.min(most, m.x + Math.min(STORM.most, STORM.speed + Math.max(0, far) * STORM.hurry) * DT)
      // It has pushed somebody farther than it goes by itself: back to the station.
      else if (m.x > most + 1) m.x -= 26 * DT
      if (m.x < tail || m.x > most + 1) return null
      // From the third time on she only has to reach for it; and it needs a while before it dares again.
      const bites = p.left > 0 && (m.hits < 3 || (p.idle < 40 && t > 20))
      go(bites ? 'bites' : 'pushes')
      m.took = 0
      return bites ? 'bites' : 'pushes'
    }
    case 'bites': {
      // The colour goes out of the car from the back.
      m.x = Math.max(m.x, tail) + (tail + 2 + Math.min(4, t * 2.4) - Math.max(m.x, tail)) * 0.12
      const most = meal(m, p.left)
      if (m.took < most && t > (m.took + 1) * STORM.takes) {
        m.took++
        return 'takes'
      }
      if (m.took >= most && t > bonkAt(m, p.left)) {
        m.hits++
        go('hit')
        return 'bonk'
      }
      return null
    }
    case 'hit':
      if (t > 0.42) m.x = Math.max(p.x - STORM.back, m.x - STORM.flies * DT)
      if (t > 1.5) go('comes')
      return null
    case 'pushes':
      m.x += Math.min((tail + 1.5 - m.x) * 0.2, STORM.pushes * 1.25 * DT)
      if (tail - m.x > STORM.lets) go('comes')
      else if (t > STORM.shoves) {
        m.tired = p.tick + STORM.tired * 60
        go('comes')
        return 'shoves'
      }
      return null
    default:
      return null
  }
}
