import { liftsOf, type LiftMe } from '../lift'
import type { State, V3, World } from '../../types'
import type { Guest, HomeMe } from './out'
import { SEATS } from './seats'

// Who is home, and who of them is together at the long table now. Whoever is brought home stays: at night, and for a while after somebody new has come, they sit at the table; the rest of the
// time each is where he lives. Nobody is ever seen to go from one to the other: he is there when one comes.

/** The middle of the table, and its length and width, each from there. */
export const TABLE = { x: 32, z: -179.5, long: 5.4, wide: 1.1, high: 1.1 } as const

const ALONE: readonly string[] = ['grandma', 'cake', 'dummy', 'green', 'pigeon'] satisfies Guest[]
export const guestOf = (id: string): Guest | null =>
  ALONE.includes(id) ? (id as Guest) : /^ox\d/.test(id) ? 'ox' : id.startsWith('duckling-') ? 'ducks' : id === 'duck-one' ? 'one' : id.startsWith('stowaway-') ? 'flamingo' : null
/** Which of the oxen has the chair: whoever was the first. */
export const headOx = (me: HomeMe): number => Number(me.who.find((id) => /^ox\d/.test(id))?.slice(2) ?? 0)
export const ducklings = (me: HomeMe): string[] => me.who.filter((id) => id.startsWith('duckling-'))

/** Five minutes they stay together for somebody new. */
const GLAD = 5 * 3600
/** Metres from him within which nobody leaves his place or takes one. */
const HERE = 58
/** From nearer than this one sees somebody come to the table: he hops into his chair, and they do it one after the other. */
const COMES = 80, NEXT = 26

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const table: V3 = [TABLE.x, 0, TABLE.z]
/** Where he lives: whom one would see vanish there. */
function livesAt(g: Guest, me: HomeMe, s: State, w: World): V3 {
  if (g === 'green') return w.spots['heap.top']?.at ?? table
  if (g === 'ducks') return w.spots['rally.mother']?.at ?? table
  const id = g === 'ox' ? `ox${headOx(me)}` : me.who.find((i) => guestOf(i) === g)
  return (s.cast[id ?? ''] as LiftMe | undefined)?.at ?? table
}
const him = (s: State): V3 => s.fall?.him.at ?? s.ride.at
/** He stands where somebody else sits, or will stand there when he gets up: nobody sits down on him. (The ox lies along x.) */
function inTheWay(g: Guest, me: HomeMe, s: State): boolean {
  const seat = SEATS[g], long = g === 'ox' ? 2.2 : 0
  return [him(s), ...(me.sits ? [me.sits.from.at] : [])].some(([x, , z]) => Math.hypot(Math.max(0, Math.abs(x - TABLE.x - seat.x) - long), z - TABLE.z - seat.z) < 2.9)
}

/** Every quarter of a second is often enough. */
export function gather(me: HomeMe, s: State, w: World): void {
  const now = liftsOf(w).filter(({ id }) => guestOf(id) && (s.cast[id] as LiftMe | undefined)?.does === 'there').map(({ id }) => id)
  const fresh = now.filter((id) => !me.who.includes(id))
  me.who = [...me.who.filter((id) => now.includes(id)), ...fresh]
  // Those of an earlier playtest are there from the beginning, and nobody makes a feast of it.
  if (fresh.length && s.tick > 60) me.until = s.tick + GLAD
  const all = me.home = [...new Set(me.who.map(guestOf))].filter((g) => g !== null), on = (s.night ?? 0) > 0.5 || s.tick < me.until, far = flat(him(s), table)
  me.there = me.there.filter((g) => all.includes(g))
  let late = 0
  for (const g of all) {
    const is = me.there.includes(g)
    // The cake lives on the table.
    if (g === 'cake') {
      if (!is) me.there.push(g)
      continue
    }
    if (is === on || flat(him(s), livesAt(g, me, s, w)) < HERE || (!is && inTheWay(g, me, s)) || (is && (far < COMES || me.sits))) continue
    if (is) me.there = me.there.filter((o) => o !== g)
    else {
      me.there.push(g)
      me.came[g] = far < COMES ? s.tick + late++ * NEXT : -1e6
    }
  }
  const [ox, sits] = [`ox${headOx(me)}`, (g: Guest): boolean => me.there.includes(g)]
  me.out = me.who.filter((id) => id !== 'cake' && sits(guestOf(id)!) && (guestOf(id) !== 'ox' || id === ox))
}
