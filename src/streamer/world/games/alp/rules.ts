import { bellsOf, GREAT, middleOf, strikes, TWELVE } from '../../alp/bells'
import { SEEN } from '../../alp/folk/greg'
import { bringAll, brought, justThere } from '../../isle/lift'
import { haltOf, nextOne } from '../../isle/next'
import { HALT } from '../../isle/halt'
import { facesOn } from '../../ride/pen'
import { standsStill } from '../../ride/lent'
import { newWheel, rounded } from '../../ride/state'
import { say } from '../../ride/moments'
import { wearsLast } from '../../ride/hats'
import type { Input, State, V3, World } from '../../types'
import { alpHats } from '../../alp/hats/index'
import { lightAt } from '../../alp/hours'
import { DAY, filmed, goesTo, hourOf, nights } from './day'
import * as evening from './evening'
import * as guide from './guide'
import * as help from './help'
import type { Kept, Rules } from './state'
import * as shots from './shots'
import * as struck from './struck'
import * as wake from './wake'

// The tick of the game on the alp: what the engine does not know. Each part of it has a file of its own, and here is only who comes after whom.

/** The bells that hang, without the great one: whose place has none yet is not missed. But where the places are still on their way (Place.later) so are theirs: on the page the one in the cellar door had been all there are, and as he came out of it into the morning it was evening (2027-01-01). */
const those = (w: World): number => (w.map.places.some((p) => p.later) ? TWELVE.length : Math.max(1, bellsOf(w).filter((a) => a.bell.id !== GREAT).length))

export function begin(s: State, w: World, kept?: unknown): Rules {
  const was = (kept ?? {}) as Kept, bells = (was.bells ?? []).filter((id) => bellsOf(w).some((a) => a.bell.id === id)), old = bells.length > 0 || !!was.at
  // Whoever comes from the island comes with his helmet only: what he wears here he has found here.
  const hats = (was.hats ?? s.found).filter((id) => alpHats.some((h) => h.id === id))
  Object.assign(s, { hats: [...hats], found: [...hats], sway: hats.map(() => [0, 0]), swayV: hats.map(() => [0, 0]), laid: undefined } satisfies Partial<State>)
  if (w.map.wears) wearsLast(s, w.map.wears)
  bringAll(w, s, was.home ?? [])
  const r: Rules = {
    // Whoever has had the great bell already wakes up in the morning.
    bells, hour: was.eve === 'night' ? DAY.sunrise : was.hour ?? DAY.sunrise, night: 0, dawn: 0, first: null, struck: null, eve: was.eve ? { is: was.eve, tick: 0, shown: 1 } : bells.length >= those(w) ? { is: 'calls', tick: 0, shown: 0 } : null, tries: null, help: null, stood: 0, wind: 0, strap: 0, title: 0, pause: null,
  }
  if (old) {
    if (was.at) {
      const [x, y, z, yaw] = was.at, at: V3 = [x, w.solid.under(x, y + 1.5, z)?.y ?? w.solid.under(x, 1e3, z)?.y ?? y, z]
      s.ride = newWheel({ at, yaw })
      rounded(w, s)
      s.safe = { at, yaw }
    }
  // Only from where the map begins: on the test page one may begin anywhere.
  } else if (Math.hypot(s.ride.at[0] - w.map.start.at[0], s.ride.at[2] - w.map.start.at[2]) < 3) r.first = wake.begins(s, w)
  return r
}

const near = (v: number): number => Math.round(v * 10) / 10
export function keep(r: Rules, s: State): Kept {
  const { at, yaw } = s.safe
  return { bells: r.bells, hats: s.found, home: Object.keys(s.cast).filter((id) => brought(s, id)), hour: Math.round(r.hour * 1000) / 1000, ...(r.eve && r.eve.is !== 'calls' && { eve: r.eve.is === 'night' ? 'night' as const : 'back' as const }), ...(!r.first && { at: [near(at[0]), near(at[1]), near(at[2]), Math.round(yaw * 100) / 100] }) }
}

/** The bus stops: whoever has just been brought where he wanted to be gets off, and one sees it. Then the keys are his again. */
function halts(s: State, w: World): Input | null {
  if (s.fall || s.held || !justThere(w, s, haltOf(s))) return null
  return Math.abs(s.ride.v) > 0.5 ? { drive: -Math.sign(s.ride.v) } : {}
}
export const keys = (r: Rules, s: State, w: World, i: Input): Input => halts(s, w) ?? (r.first ? wake.keys(r.first, s, i) : i)

/** Ticks he has stood until the wind strikes the bell that is next to him, and until it does so again. */
const LISTENS = 60 * 5, AGAIN = 60 * 6.5
/** And until one sees how many of them have rung. */
const COUNTS = 100

const AGAIN_LOST = 900
/** Whoever is set back a second time within a quarter of a minute comes down on the path next to where he was. The engine knows no better place then than where everything begins (ride/safe.ts), and that is the cellar, in the dark, at the other end (whole.check, 2027-01-01). */
function besideTheRound(w: World, s: State): State['safe'] {
  const way = w.ways.round?.points, { at } = s.safe
  if (!way) return s.safe
  const far = (p: V3): number => Math.hypot(p[0] - at[0], p[2] - at[2]), k = way.reduce((b, p, i) => (far(p) < far(way[b]!) ? i : b), 0), a = way[k]!, b = way[(k + 2) % way.length]!
  return { at: a, yaw: Math.atan2(a[2] - b[2], b[0] - a[0]), sure: true }
}

export function step(r: Rules, s: State, w: World, i: Input): void {
  if (s.lost !== undefined && s.tick - s.lost < AGAIN_LOST && !s.safe.sure) s.safe = besideTheRound(w, s)
  if (r.pause) {
    r.pause.n++
    // He behind it does not stand still.
    if (s.act) s.act.tick--
    return standsStill(s)
  }
  if (r.first) wake.step(r, s, w, i)
  struck.comes(r, s)
  for (const m of [...s.moments]) {
    if (m.kind !== 'bell' || !m.what) continue
    if (m.tick === s.tick) rung(r, s, w, m.what)
  }
  struck.step(r, s, w, i)
  evening.step(r, s, w)
  help.step(r, s, w)
  guide.step(r, s, w)
  shots.step(r, s, w)
  if (s.tick - (justThere(w, s, HALT)?.since ?? s.tick) > 70) facesOn(w, s, nextOne(s))
  // The hour.
  stands(r, s, w)
  if (r.eve?.is === 'night') nights(r, s)
  else if (r.eve) goesTo(r, ...evening.hour(r.eve, s))
  // While the title stands so does the sun, and then it rises more slowly than it goes on afterwards.
  else if (!r.first && !r.title && !filmed(r, s, shots.watched(s))) goesTo(r, hourOf(r.bells.length / those(w)), r.hour < DAY.day ? 0.62 : 1)
  s.night = lightAt(r.hour).night
  if (r.title && s.tick - r.title > wake.TITLE) r.title = 0
}

/** P stops everything, and P, Enter or any key with which one plays goes on. */
export function key(r: Rules, k: string, s: State): void {
  if (r.pause && /^(p|enter|escape|w|a|s|d|e| |arrow.*)$/i.test(k)) {
    r.pause = null
    if (s.act?.kind === 'look') s.act = null
  } else if (!r.pause && /^p$/i.test(k) && r.first?.is !== 'sleeps') {
    r.pause = { n: 0 }
    if (!s.fall && !s.act) s.act = { kind: 'look', tick: s.tick }
  }
}

function rung(r: Rules, s: State, w: World, id: string): void {
  if (id === GREAT) return evening.rung(r, s, w)
  const first = !r.bells.includes(id)
  if (first) r.bells.push(id)
  r.told = undefined
  // Not over the title, and not over him while he looks up and laughs, nor over the ox who looks at him. And while nobody plays nobody counts: in the film it had lain across the ox as a thing of the world, and slid away with the next picture (two art directors, 2027-01-02).
  r.strap = shots.watched(s) ? 0 : Math.max(s.tick + (first ? struck.LETS : 0), id === 'greg' ? s.tick + SEEN : 0, r.title ? r.title + wake.TITLE - 20 : 0)
  struck.strikes(r, s, w, id, first)
  if (first && r.bells.length >= those(w) && !r.eve) r.eve = { is: 'calls', tick: s.tick, shown: 0 }
}

/** Whoever stands still for a while hears where the next one is. */
function stands(r: Rules, s: State, w: World): void {
  // Nobody listens while somebody gets off.
  const still = !justThere(w, s, HALT + 60) && s.ride.kind === 'wheel' && Math.abs(s.ride.v) < 0.5 && !s.fall && !s.held && !s.hang && !s.ride.air && !r.first?.is.startsWith('s')
  r.stood = still ? r.stood + 1 : 0
  if (r.stood === COUNTS && !r.first && r.strap <= s.tick && !shots.watched(s)) r.strap = s.tick
  if (r.strap && s.tick - r.strap > STRAP) r.strap = 0
  if (r.stood < LISTENS || s.tick - r.wind < AGAIN) return
  // In the evening it is the one over there; and when that has rung, the one at home.
  const { at } = s.ride, wants = r.eve?.is === 'calls' ? bellsOf(w).filter((a) => a.bell.id === GREAT) : r.eve?.is === 'back' ? bellsOf(w).filter((a) => a.bell.id === 'yard') : r.eve ? [] : bellsOf(w).filter((a) => a.bell.id !== GREAT && !r.bells.includes(a.bell.id))
  const next = wants.map(({ bell: b }) => { const o = middleOf(s, b); return { b, far: Math.hypot(o[0] - at[0], (o[1] - at[1]) * 1.5, o[2] - at[2]) } }).sort((a, b) => a.far - b.far)[0]
  if (!next) return
  r.wind = s.tick
  strikes(s, next.b, 0.5, 'bell-wind')
}
/** Ticks the strap is to be seen: up, two seconds, and away again. */
export const STRAP = 150
