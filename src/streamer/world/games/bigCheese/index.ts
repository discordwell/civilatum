import { gazeEye } from '../../isle/antics'
import { chaseHears, cursorEye, cursorOf } from '../../isle/cursor'
import { islandEye, pauseEye } from '../../isle/eyes'
import { finaleEye, finaleHears, finaleLook } from '../../isle/finale'
import { scruffEye } from '../../isle/first'
import { drawStory, hungOf, storyEye, storyOf } from '../../isle/story'
import { hourOf, lightAt } from '../../isle/story/hour'
import { postcard } from '../../isle/tour'
import { island } from '../../land/island'
import { underLook } from '../../places/under'
import { pennant } from '../../../roll/toys'
import { add, mul, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { kept } from '../../draw/kept'
import { sunk, sunkLook } from '../../hats/works'
import { cheer } from '../../isle/finds'
import type { Eye, Game, Shot, State, V3 } from '../../types'
import * as last from './endview'
import { inShaft } from './end'
import * as oddly from './oddview'
import { Over } from './Over'
import * as opening from '../../places/plate/opening'
import * as painting from './paint'
import * as rounds from './rounds'
import { mountain } from '../../places/plate/green'
import { bubble, toEye } from '../../isle/bubble'
import { fit } from '../../ride/lent'
import { clamp } from '../../ride/tuning'
import { onTrack } from '../../places/heap/ball'
import { ROUTE } from '../../places/heap/way/route'
import { begin, BLOWS, bot, esc, FLAG, FLAG_AT, input, keep, key, marks, showing, step, type Rules } from './rules'

// Big Cheese: the whole island at once. Nobody has to do anything; the button is on top of the mountain in the middle.

/** How far the little flag goes up: so far that it flies over him and is still in the picture with him. */
const RISES = 0.55
/** At the goal of the beta he, the flag over him and what stands on the paper behind him are in one picture: from behind him one saw only its pole. */
function flagEye(s: State, shape: number): Eye {
  const { go } = onTrack(ROUTE, FLAG_AT), l = Math.hypot(go[0], go[2])
  const at = (ahead: number, right: number, up: number): V3 => add(s.ride.at, [(go[0] * ahead - go[2] * right) / l, up, (go[2] * ahead + go[0] * right) / l])
  return { at: at(-12.5, 4.6, 4.4), aim: at(0, 2.6 * clamp((shape - 0.8) / 0.7), 4.3), up: [0, 1, 0], wide: fit(0.86, shape) }
}
const lit = (r: Rules, s: State): ReturnType<NonNullable<Game['look']>> => {
  if (r.day) return { hour: lightAt(hourOf(s, r.day.now)) }
  const weather = rounds.lightOf(r.level)
  return weather && { weather }
}
const game = (beta: boolean): Omit<Game<Rules>, 'id' | 'title' | 'goal'> => ({
  map: island, maps: (level) => (beta ? island : rounds.mapOf(level)), ride: 'wheel', style: 'trash',
  begin: (s, w, level, kept) => begin(s, w, level, beta, kept),
  input, keep, marks, step, key, esc,
  // Under water everything is far away.
  hear: (_r, s) => finaleHears(s) ?? (sunk(s) > 2 ? { ...chaseHears(cursorOf(s), s), dull: 0.7 } : chaseHears(cursorOf(s), s)),
  holds: (r) => r.pause !== null,
  eye(r, s, w, own, shape = 16 / 9) {
    const now = finaleEye(s, w, own, shape) ?? scruffEye(s, own) ?? cursorEye(s, own, shape) ?? painting.eye(r.paint, s, w, own) ?? oddly.eye(r.odd, s, own) ?? gazeEye(r.tour?.play, s, own) ?? islandEye(w, s, own, postcard(r.tour, s, w)) ?? storyEye(s, w, own, shape)
    // In the pause he looks at whoever has stopped him, before the title too. Else the title first, and from there over to whatever eye it is then.
    return (r.end ? last.eye(r.end, s) : null) ?? (r.flag && !s.fall ? flagEye(s, shape) : null) ?? (r.pause ? pauseEye(w, s, own, shape, r.pause.room) : null) ?? (r.open ? opening.eye(r.open, s, now ?? own, shape) : null) ?? now
  },
  look(r, s) {
    const light = (r.end && inShaft(r.end) ? { weather: last.DUSK } : null) ?? underLook(s) ?? sunkLook(s) ?? oddly.look(r.odd, s) ?? finaleLook(s, lit(r, s))
    const over = storyOf(s)?.show ? { over: (eye: Eye, shape: number) => hungOf(s, eye, shape) } : null
    return r.paint.shown || over ? { ...light, ...over, ...(r.paint.shown && { finish: { ...r.paint.shown } }) } : light
  },
  draw(r, sink, s, w, shot) {
    oddly.draw(r.odd, sink, s, shot)
    drawStory(sink, s, shot)
    if (r.open) opening.draw(r.open, sink)
    if (r.end) last.draw(r.end, sink, s, w, shot)
    painting.draw(r.paint, sink, s, w, shot)
    rounds.draw(sink, s, w, shot, r.level)
    if (r.up && !s.fall && !s.held) thinks(sink, s, shot, s.tick - r.up)
    if (!beta || Math.hypot(FLAG[0] - shot.at[0], FLAG[2] - shot.at[2]) > 330) return
    const t = r.flag ? (s.tick - r.flag) / 60 : 0
    // Large and in colour, whatever the mountain still is.
    const f = turned(FLAG, BLOWS), k = 2.3
    kept(sink, () => {
      pennant(sink, { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) }, true, s.tick / 20, Math.min(RISES, t * 2.4))
      if (r.flag) cheer(sink, s, shot, t / 2.6, r.flag, 6, 60)
    })
  },
  hero: (r, sink, s, w, shot) => oddly.him(r.odd, sink, s, w, shot),
  bot,
  showing,
  Over,
})
/** Whoever has come out of the sky has not been past the one at the title that wants up the mountain ("Goal? Nobody says", two newcomers, 2026-12-29). */
function thinks(sink: Sink, s: State, shot: Shot, t: number): void {
  const show = Math.min(1, (t - 50) / 14, (320 - t) / 10)
  const [x, y, z] = s.ride.at
  // Beside his head: over it are his hats.
  if (show > 0) kept(sink, () => bubble(sink, add([x, y + 2, z], toEye([x, y, z], shot).x, 1.5), shot, mountain, show, s.tick / 60, 0.8))
}
const one = (done: boolean): ReturnType<Game['goal']> => ({ have: Number(done), need: 1, done })
export const bigCheese: Game<Rules> = { ...game(false), id: 'bigCheese', title: 'Big Cheese 1.0', ends: (r) => r.end !== null, goal: (r) => one(r.won || r.end !== null) }
export const bigCheeseBeta: Game<Rules> = { ...game(true), id: 'bigCheeseBeta', title: 'Big Cheese (beta)', goal: (r) => one(r.flag > 0) }
