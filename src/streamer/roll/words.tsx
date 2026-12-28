// What just happened, in the letters of the logo, where it happened: THUNK, BOING. And how deep he falls, beside him
// while he does; or AGAIN, when it was a whole game. One word at a time, gone in half a second, and never over him, over
// your face, or over the way ahead.
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { onPicture } from './camera'
import { courseOf, floor } from './course'
import { along } from './fall'
import { spread, TALL, Word } from './letters'
import { clamp, ease, mix } from './math'
import { point, spotAt } from './model'
import { always, best, everywhere, seat, type Box, type Room, type Seen } from './places'
import type { Moment, Shot, State } from './types'
import type { V3 } from '../deadwatch/ending/mesh'

/** What lies over the picture and goes with it, drawn anew after each frame. */
export interface Overlay {
  draw(s: State, shot: Shot, room: Room): void
}

/** A box smaller than this is a tile: no words there. */
export const TILE = 300

/** Something that stands where it happened. */
interface Stands {
  /** Where in the world, and how much it goes by with it. */
  at: V3
  drift: number
  /** Where it was put, and where in the picture it had happened then. */
  off: { x: number; y: number } | null
  from: { x: number; y: number }
}
interface Said extends Stands {
  text: string
  /** How high its letters are, as a share of the picture. */
  size: number
  tick: number
  lasts: number
  turn: number
}

/** Seconds. A big one stays a little longer. */
const LASTS = 0.5
const BIG = 0.15
/** Between two of the words for the best jumps, and how long such a jump is in the air. */
const RARE = { between: 40, air: 0.95 }
const PRAISE = ['GRATE', 'SHARP']
/**
 * Metres of the way that make a fall more than a stumble, however low it was: he sits where he has been before. Down a
 * turn of the ramps he only loses 4 m of height, and 80 of the way.
 */
const AGAIN = { from: 40, size: 0.16, lasts: 1.1 }

/** Where he is, or where a fall has just taken him. */
const heIs = (s: State): V3 => {
  if (!s.fall) return point(courseOf(s), s.x, s.height, s.z)
  const m = along(s.fall.mouse, s.fall.time)
  return spotAt([m.turn, m.out, m.up])
}

/** The word for it, and how big: or none, for most of what happens. */
function wordFor(s: State, m: Moment): [text: string, size: number] | null {
  switch (m.kind) {
    case 'thunk':
      return m.weight > 1 ? ['THUNK', 0.115] : null
    case 'boing':
      return ['BOING', s.fall ? 0.17 : 0.125]
    case 'up':
      return ['BOING', 0.19]
    case 'honk':
      return ['HONK', s.fall ? 0.17 : 0.115]
    case 'bonk':
      return m.power > 0.4 ? ['BONK', 0.08 + 0.05 * m.power] : null
    case 'case':
      return ['BONK', 0.115]
    case 'splash':
      return ['SPLASH', 0.15]
    default:
      return null
  }
}

/** Over a gap off the thunk, high, and down again in one piece. */
function praise(s: State, m: Moment, last: number): string | null {
  if (m.kind !== 'land' || s.fall || (m.tick - s.launch) / 60 < RARE.air || m.tick - last < RARE.between * 60)
    return null
  const off = s.moments.find((k) => k.kind === 'thunk' && k.weight > 1 && k.tick === s.launch)
  if (!off || Math.abs(s.lean) > 0.35 || !courseOf(s).gaps.some((g) => off.x <= g.from && m.x >= g.to)) return null
  return PRAISE[s.thunkJumps % PRAISE.length]
}

/**
 * The world goes by under a word at this share of its pace: long enough to be read, and it still belongs to the place. In
 * a fall the eye goes back with him a long way, and quickly.
 */
const DRIFT = { rides: 0.4, falls: 0.12 }

/** In at once and too big, then as it is, then gone; and all of it can be read meanwhile. */
function pose(
  el: HTMLElement,
  at: { x: number; y: number },
  [w, h]: [number, number],
  room: Room,
  { turn, lasts }: Said,
  age: number,
  calm: boolean,
) {
  const grow = calm ? 1 : age < 0.06 ? mix(0.35, 1.22, age / 0.06) : 1 + 0.22 * (1 - ease((age - 0.06) / 0.09))
  const out = clamp((age - (lasts - 0.13)) / 0.13)
  const jolt = calm ? 0 : 5 * Math.sin(age * 90) * clamp(1 - age / 0.16)
  const a = Math.abs(((turn + jolt) * Math.PI) / 180)
  const [wide, high] = [w * Math.cos(a) + h * Math.sin(a), h * Math.cos(a) + w * Math.sin(a)]
  // Beside your face it grows away from that too, and no further than there is room.
  const { face } = room
  const level = face && at.y + h * 0.4 > face.y
  const from = level && at.x - w * 0.45 > face.x + face.w ? face.x + face.w : 0
  const to = level && at.x + w * 0.45 < face.x ? face.x : room.w
  const size = Math.min(grow * (1 - 0.25 * out), (to - from) / wide)
  const x = clamp(at.x, from + (size * wide) / 2, to - (size * wide) / 2)
  const y = clamp(at.y + out * 10, (size * high) / 2, room.h - (size * high) / 2)
  el.style.opacity = String(1 - out)
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${(turn + jolt).toFixed(1)}deg) scale(${size.toFixed(3)})`
}

export const Words = forwardRef<Overlay>(function Words(_, ref) {
  const [word, setWord] = useState<{ text: string; px: number; ink?: 'milk' } | null>(null)
  const [deep, setDeep] = useState<{ text: string; px: number } | null>(null)
  const [wordAt, deepAt] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const mem = useRef({
    told: -1,
    said: null as Said | null,
    /** Where the word is now. */
    word: null as Box | null,
    praised: -1e9,
    /** The number: where it is, of which fall, what it says, how high its letters are, since when it stands. */
    number: null as Box | null,
    fell: -1,
    count: 0,
    px: 0,
    hit: 0,
    /** On which side of him it goes down with him, and where it stands once something has him. */
    side: -1,
    stands: null as Stands | null,
    /** The fall after which it said AGAIN. */
    again: -1,
  })
  useImperativeHandle(
    ref,
    () => ({
      draw(s, shot, room) {
        const m = mem.current
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
        const spot = (at: V3) => {
          const p = onPicture(shot, at)
          return { x: p.left * room.w, y: p.top * room.h }
        }
        /** Where that has got to which was put there. */
        const now = ({ at, off, from, drift }: Stands) => {
          const p = spot(at)
          return { x: off!.x + (p.x - from.x) * drift, y: off!.y + (p.y - from.y) * drift }
        }
        const c = courseOf(s)
        const metre = room.h / shot.size
        const feet = spot(heIs(s))
        // Upside down (controlsFlip) he hangs from his feet, and the way ahead goes to the left.
        const over = Math.cos(shot.roll) < 0
        const [tall, high] = s.fall ? [2.9, 2.4] : [3.6, 3.5]
        const him: Box = {
          x: feet.x - 1.2 * metre,
          y: feet.y - (over ? tall - high : high) * metre,
          w: 2.4 * metre,
          h: tall * metre,
        }
        const middle = { x: him.x + him.w / 2, y: him.y + him.h / 2 }
        const seen: Seen[] = [...always(room), [him, 12]]
        // In a fall his cheese goes its own way.
        if (s.fall?.wheel.length) {
          const w = along(s.fall.wheel, s.fall.time)
          const at = spot(spotAt([w.turn, w.out, w.up]))
          seen.push([{ x: at.x - 1.2 * metre, y: at.y - (over ? 0.2 : 2.3) * metre, w: 2.4 * metre, h: 2.5 * metre }, 6])
        }
        // Once something has him he goes his own way: a word stays behind, and is not in it, nor where he sits down.
        const drift = s.fall ? DRIFT.falls : DRIFT.rides
        let goes = { x: -0.06 * room.h, y: 0.08 * room.h }
        if (s.fall && s.fall.time > s.fall.hit - 0.25 && !over) {
          const { mouse, time, to, seat: sat } = s.fall
          for (const t of [0.1, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8]) {
            const p = along(mouse, time + t)
            const at = spot(spotAt([p.turn, p.out, p.up]))
            seen.push([{ ...him, x: at.x - him.w / 2, y: at.y + him.y - feet.y }, 3])
          }
          const { x, y, size } = seat(room)
          const near = room.h / size
          // From the canvas he is up there for longer than any word.
          const soon = clamp(0.9 / Math.max(0.1, sat - time))
          if (soon === 1) seen.push([{ x: x - 1.3 * near, y: y - 3 * near, w: 2.6 * near, h: 3.2 * near }, 4])
          const sits = spot(point(c, to, floor(c, to)))
          goes = { x: drift * soon * (x - sits.x), y: drift * soon * (y - sits.y) }
        }
        // Letters as high as the picture has room for: a narrow one has less.
        const letters = Math.min(room.h, room.w * 0.72)

        // A page that has just come up says nothing of what was before.
        if (m.told < 0 || m.told > s.moments.length) m.told = s.moments.length
        for (; m.told < s.moments.length; m.told++) {
          const k = s.moments[m.told]
          const good = praise(s, k, m.praised)
          if (good) m.praised = s.tick
          const says = good ? ([good, 0.125] as const) : wordFor(s, k)
          if (!says || room.h < TILE) continue
          const [text, size] = says
          if (m.said && m.said.size > size && (s.tick - m.said.tick) / 60 < 0.3) continue
          const at =
            s.fall ? heIs(s) : point(c, k.x, s.height, s.z + (k.kind === 'honk' ? 1.6 : 0.5))
          m.said = {
            text,
            at,
            drift,
            size,
            tick: s.tick,
            lasts: LASTS + (size > BIG ? 0.2 : 0),
            turn: (m.told % 2 ? 1 : -1) * (6 + ((m.told * 5) % 6)),
            off: null,
            from: { x: 0, y: 0 },
          }
          setWord({ text, px: Math.round(size * letters) })
        }
        const f = s.fall
        const fell = s.falls.length ? s.falls[s.falls.length - 1].tick : -1
        const far = f !== null && f.kind !== 'up' && f.from - f.to > AGAIN.from
        if (far && f.time >= f.seat && m.again !== fell && room.h >= TILE) {
          m.again = fell
          const { size, lasts } = AGAIN
          const at = heIs(s)
          m.said = { text: 'AGAIN', at, drift, size, tick: s.tick, lasts, turn: -7, off: null, from: { x: 0, y: 0 } }
          setWord({ text: 'AGAIN', px: Math.round(size * letters), ink: 'milk' })
        }
        const said = m.said
        if (said) {
          const age = (s.tick - said.tick) / 60
          if (age < 0 || age > said.lasts) {
            m.said = m.word = null
            setWord(null)
          } else if (wordAt.current) {
            const at = spot(said.at)
            const px = said.size * letters
            const wide: [number, number] = [spread(said.text) * px, TALL * px]
            const [w, h] = wide
            if (!said.off) {
              const behind = over ? him.x + him.w + w / 2 : him.x - w / 2
              // In a jump he comes up into whatever stands over him.
              const up = s.jumping && s.vy > 0 && !over ? 1.4 * metre : 0
              const ahead = over ? him.x - him.w * 0.15 - room.w : him.x + him.w * 1.15
              said.off = best(
                s.fall ? everywhere(room) : [
                  [at.x - w * 0.2, at.y + h * 0.75],
                  [behind, at.y + h * 0.2],
                  [behind, feet.y - metre],
                  [behind, him.y + h * 0.5],
                  [feet.x, him.y + him.h + h * 0.6],
                  [behind, him.y - h * 0.4],
                  [feet.x, him.y - h * 0.6],
                ],
                wide,
                room,
                [
                  ...seen,
                  ...(m.stands && m.number ? [[m.number, 10] as const] : []),
                  [{ ...him, y: him.y - up, h: up }, 12],
                  [{ x: ahead, y: 0, w: room.w, h: room.h }, s.fall ? 0 : 2],
                ],
                { goes, near: s.fall ? middle : undefined },
              )
              said.from = at
            }
            const { x, y } = now(said)
            m.word = { x: x - w / 2, y: y - h / 2, w, h }
            pose(wordAt.current, { x, y }, wide, room, said, age, calm)
          }
        }

        // How deep: it counts beside him while he goes down, and stays a second where something had him. Over a whole turn
        // of the way it would say 4: that is no number for it (AGAIN).
        if (f && f.kind !== 'up' && f.kind !== 'drop' && room.h >= TILE) {
          const down = f.time < f.hit ? Math.min(f.deep, f.mouse[0].from[2] - along(f.mouse, f.time).up) : f.deep
          const n = Math.round(down)
          if (m.fell !== fell) Object.assign(m, { fell, count: 0, side: -1, hit: 0, stands: null })
          if (n > m.count) {
            m.count = n
            m.px = Math.round((0.1 + 0.09 * clamp(f.deep / 14)) * letters)
            setDeep({ text: `−${n}`, px: m.px })
          }
          if (!m.hit && f.time >= f.hit) m.hit = s.tick
        }
        if (m.count && deepAt.current) {
          const age = m.hit ? (s.tick - m.hit) / 60 : 0
          if (age > 1 || m.fell !== fell || s.tick < fell) {
            m.count = 0
            m.number = m.stands = null
            setDeep(null)
          } else {
            const wide: [number, number] = [spread('−12') * m.px, TALL * m.px]
            const { x, y } = middle
            const [dx, dy] = [(him.w * 1.2 + wide[0]) / 2, (him.h * 1.1 + wide[1]) / 2]
            const beside = [
              [x + dx, y - him.h * 0.1],
              [x + dx * 0.8, y - dy],
              [x - dx, y - him.h * 0.1],
              [x - dx * 0.8, y - dy],
              [x, y - dy],
              [x + dx * 0.8, y + dy],
              [x - dx * 0.8, y + dy],
            ] as [number, number][]
            if (!m.stands && m.hit && f) {
              const word: Seen[] = m.word ? [[m.word, 10]] : []
              const at = heIs(s)
              const off = best(everywhere(room), wide, room, [...seen, ...word], { goes, near: middle })
              m.stands = { at, drift, off, from: spot(at) }
            }
            const moves = m.stands ? null : best(beside, wide, room, seen, { now: m.side })
            if (moves) m.side = moves.i
            const to = moves ?? now(m.stands!)
            m.number = { x: to.x - wide[0] / 2, y: to.y - wide[1] / 2, w: wide[0], h: wide[1] }
            const slam = m.hit && !calm ? 0.28 * (1 - ease(age / 0.16)) : 0
            const at = `translate(${to.x.toFixed(1)}px, ${to.y.toFixed(1)}px)`
            deepAt.current.style.opacity = String(1 - clamp((age - 0.85) / 0.15))
            deepAt.current.style.transform = `${at} translate(-50%, -50%) rotate(${to.x < x ? -5 : 5}deg) scale(${(1 + slam).toFixed(3)})`
          }
        }
      },
    }),
    [],
  )
  return (
    <div className="roll-words" aria-hidden>
      {word && (
        <div
          key={word.text + word.px}
          ref={wordAt}
          style={{ opacity: 0, width: spread(word.text) * word.px, height: TALL * word.px }}
        >
          <Word text={word.text} ink={word.ink} />
        </div>
      )}
      {deep && (
        <div ref={deepAt} style={{ opacity: 0, width: spread(deep.text) * deep.px, height: TALL * deep.px }}>
          <Word text={deep.text} ink="milk" />
        </div>
      )}
    </div>
  )
})
