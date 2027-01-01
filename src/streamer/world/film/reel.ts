import { mix3, Sink } from '../../deadwatch/ending/mesh'
import { weather } from '../draw/light'
import { lens } from '../land/lens'
import { live } from '../land/stage'
import type { Eye, Look, Painter, Shot, State, Take } from '../types'
import { alpTitle } from './alp'
import { between } from './between'
import { cardLamp, cardState, drawCard, whereOf } from './card'
import type { Film } from './cut'
import { replay, type Replay } from './replay'
import { litAt } from './track'

// The film, picture by picture: the run as it stands in it, and the painter with another eye.

/** So many pictures further it is still the same shot: a phone takes every second one, and a slow machine leaves some out. */
const STEP = 4

export interface DrawHow {
  /** In place of the film's own. */
  eye?: Eye
  look?: Look
  /** Drawn into it: the letters of the card. */
  more?: (sink: Sink, s: State, shot: Shot) => void
}
export interface Reel {
  /** Goes to picture `n`, and gives the run as it was in the last whole tick it has had to go to: that is what one hears. */
  to(n: number): State
  /** The same, and on the card what is to be heard there. */
  heard(n: number): State
  /** One picture of w by h. */
  draw(painter: Painter, n: number, w: number, h: number, how?: DrawHow): Shot | null
}

/** One state wears another: it stays the same object, for some of the cast know their world by it (places/heap). */
function wears(s: State, other: State): void {
  for (const k of Object.keys(s)) if (!(k in other)) delete (s as unknown as Record<string, unknown>)[k]
  Object.assign(s, other)
}

export function reel(film: Film): Reel {
  if (film.tell) return film.tell()
  const { tape: { w, game }, ticks, track } = film
  const sink = new Sink()
  /** The island for the card: without whoever would be behind the letters. */
  const bare = { ...w, actors: w.actors.filter((a) => !film.card.without.includes(a.id)) }
  let r: Replay | null = null
  /** A copy of the state one tick before the replay's, while it is slow. */
  let before: State | null = null
  let part = 0, last = -9

  const to = (n: number): State => {
    const t = ticks[Math.max(0, Math.min(ticks.length - 1, n))]!, base = Math.floor(t)
    part = t - base
    if (before?.tick !== base) {
      before = null
      // Back to its beginning, or over what it leaves out.
      if (!r || r.s.tick > base) r = replay(film.tape, track.from)
      if (base - r.s.tick > 60) r = replay(film.tape, base)
      while (r.s.tick < base && r.next());
      if (part) {
        before = structuredClone(r.s)
        if (!r.next()) before = null
      }
    }
    return r!.s
  }
  return {
    to,
    heard(n) {
      const s = to(n)
      return n < ticks.length ? s : cardState(film.card, s, n - ticks.length)
    },
    draw(painter, n, width, height, { eye = film.eye(n, width / height), look, more } = {}) {
      const s = to(n)
      const end = n - ticks.length
      const own = (before || end >= 0) && { ...s }
      if (own) wears(s, end >= 0 ? cardState(film.card, own, end, width / height) : part ? { ...between(before!, own, part), tick: before!.tick + part } : before!)
      try {
        const shown: Look = { style: s.style ?? game?.style ?? 'trash', finish: s.finish, ...game?.look?.(s.game, s, w, width), ...look, face: null, inset: null, lit: end < 0 ? litAt(track, ticks[n]! - track.from) : film.card.lit }
        // The letters are pale and stand far off: no haze before them, and more of the sky's own colour behind them.
        if (end >= 0 && film.card.alp) shown.over = (sink, shot) => alpTitle(sink, shot, end, whereOf(game))
        else if (end >= 0) {
          const air = weather(w, eye.at, shown, s.night, s)
          shown.weather = { ...shown.weather, haze: [air.haze[0] + 90, air.haze[1] + 300], low: mix3(air.low, air.top, 0.42) }
          // At night the letters were as grey as the clouds behind them: somebody has put a lamp before them.
          if (air.night > 0.05) shown.lamp = cardLamp(film.card, width / height, air.night)
        }
        // Whoever was out of the last picture and is in this one (land/stage.ts looks for those only now and then): at a cut everybody is drawn.
        const cut = n <= last || n > last + STEP || film.cuts.some((c) => c > last && c <= n) || (end >= 0 && last < film.ticks.length)
        last = n
        // In the climb he, whoever is about there, and the light are what the climb says (places/heap/inside.ts); only the eye is ours.
        let take: Take | null = null
        if (end < 0) for (const p of w.map.places) take ??= p.takes?.(w, s, () => eye, shown, width, height) ?? null
        Object.assign(shown, take?.look)
        const hero = live(sink, end >= 0 ? bare : w, s, lens(eye, width, height), (sk, st, shot) => {
          game?.draw?.(st.game, sk, st, w, shot)
          take?.others?.(sk)
          if (end >= 0 && !film.card.alp) drawCard(film.card, sk, st, end, width / height)
          more?.(sk, st, shot)
        }, take ? (sk, _, shot) => take.him(sk, shot) : game?.hero && ((sk, st, shot) => game.hero!(st.game, sk, st, w, shot)), shown.style, cut)
        return painter.draw(w, take?.s ?? s, eye, sink, hero, shown)
      } finally {
        if (own) wears(s, own)
      }
    },
  }
}
