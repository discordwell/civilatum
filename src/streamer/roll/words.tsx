// What just happened, in the letters of the logo, where it happened: THUNK, BOING. And how deep he falls, beside him
// while he does. One word at a time, gone in half a second, and never over him, over your face, or over the way ahead.
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { onPicture } from './camera'
import { courseOf } from './course'
import { along } from './fall'
import { spread, TALL, Word } from './letters'
import { clamp, ease, mix } from './math'
import { point, spotAt } from './model'
import type { Moment, Shot, State } from './types'
import type { V3 } from '../deadwatch/ending/mesh'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}
/**
 * Where it is all drawn, and your face, which lies over it. What else does is marked on the page, `data-lies`, or `data-cover`
 * if it hides what is under it (builds/Overlays.tsx), and words keep off it.
 */
export interface Room {
  w: number
  h: number
  face: Box | null
}
/** What lies over the picture and goes with it, drawn anew after each frame. */
export interface Overlay {
  draw(s: State, shot: Shot, room: Room): void
}

/** A box smaller than this is a tile: no words there. */
export const TILE = 300

interface Said {
  text: string
  /** Where in the world. */
  at: V3
  /** How high its letters are, as a share of the picture. */
  size: number
  tick: number
  turn: number
  /** Where the word was put, and where in the picture it had happened then. */
  off: { x: number; y: number } | null
  from: { x: number; y: number }
}

/** Seconds. A big one stays a little longer. */
const LASTS = 0.5
const BIG = 0.15
/** Between two of the words for the best jumps, and how long such a jump is in the air. */
const RARE = { between: 40, air: 0.95 }
const PRAISE = ['GRATE', 'SHARP']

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

const lap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/**
 * The world goes by under a word at this share of its pace: long enough to be read, and it still belongs to the place.
 */
const DRIFT = 0.4

/** What lies over the picture now, the height, the keys, what a viewer asks: from the page itself. */
function lying(picture: HTMLElement): Box[] {
  const at = picture.getBoundingClientRect()
  return [...document.querySelectorAll('[data-lies], [data-cover]')].map((el) => {
    const r = el.getBoundingClientRect()
    return { x: r.x - at.x, y: r.y - at.y, w: r.width, h: r.height }
  })
}

/**
 * The first of these places where the least is hidden, there and where it will have got to when it goes: back, and down with
 * the way, or upside down (`over`) up with it.
 */
function best(places: [x: number, y: number][], w: number, h: number, room: Room, him: Box, lies: Box[], over: boolean): { x: number; y: number } {
  const ahead = { x: over ? him.x - him.w * 0.15 - room.w : him.x + him.w * 1.15, y: 0, w: room.w, h: room.h }
  const [back, down] = [room.h * 0.06, room.h * 0.08]
  let least = Infinity
  let found = { x: 0, y: 0 }
  // Each of them, and a little to either side of it.
  const tries = places.flatMap(([x, y]) => [0, -0.15, 0.15, -0.3, 0.3].map((side) => [x + side * w, y] as const))
  tries.forEach(([px, py], i) => {
    const x = clamp(px, w / 2 + 6, Math.max(w / 2 + 6, room.w - w / 2 - 6))
    const y = clamp(py, h / 2 + 6, room.h - h / 2 - 6)
    const box = { x: x - w / 2 - (over ? 0 : back), y: y - h / 2 - (over ? down : 0), w: w + back, h: h + down }
    const hidden = lies.reduce((sum, lie) => sum + lap(box, lie), room.face ? lap(box, room.face) : 0)
    const cost = (16 * (lap(box, him) + hidden) + 2 * lap(box, ahead)) / (w * h) + i * 0.006
    if (cost < least) [least, found] = [cost, { x, y }]
  })
  return found
}

/** How much room a word takes from left to right that stands askew, `turn` in degrees. */
const askew = (w: number, h: number, turn: number) => w + h * Math.sin((Math.abs(turn) * Math.PI) / 180)

/** A word `w` wide stands at x beside him. He flies past it, and it makes room as he comes up to it. */
function besideHim(x: number, y: number, w: number, h: number, him: Box) {
  const middle = him.x + him.w / 2
  const side = x < middle ? -1 : 1
  const free = middle + side * (him.w / 2 + w / 2)
  const level = (h + him.h) / 2 - Math.abs(y - him.y - him.h / 2)
  return side * (free - x) > 0 ? mix(x, free, ease(level / (him.h * 0.3))) : x
}

/** In at once and too big, then as it is, then gone. */
function pose(el: HTMLElement, x: number, y: number, turn: number, age: number, lasts: number, calm: boolean, fit: number) {
  const grow = calm ? 1 : age < 0.06 ? mix(0.35, 1.22, age / 0.06) : 1 + 0.22 * (1 - ease((age - 0.06) / 0.09))
  const out = clamp((age - (lasts - 0.13)) / 0.13)
  const jolt = calm ? 0 : 5 * Math.sin(age * 90) * clamp(1 - age / 0.16)
  el.style.opacity = String(1 - out)
  el.style.transform = `translate(${x.toFixed(1)}px, ${(y + out * 10).toFixed(1)}px) translate(-50%, -50%) rotate(${(turn + jolt).toFixed(1)}deg) scale(${(grow * fit * (1 - 0.25 * out)).toFixed(3)})`
}

export const Words = forwardRef<Overlay>(function Words(_, ref) {
  const [word, setWord] = useState<{ text: string; px: number } | null>(null)
  const [deep, setDeep] = useState<{ text: string; px: number } | null>(null)
  const [wordAt, deepAt] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const mem = useRef({ told: -1, said: null as Said | null, praised: -1e9, side: 0, fell: -1, count: 0, hit: 0 })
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
        const c = courseOf(s)
        const metre = room.h / shot.size
        const feet = spot(heIs(s))
        // Upside down (controlsFlip) he hangs from his feet, and the way ahead goes to the left.
        const over = Math.cos(shot.roll) < 0
        const [tall, high] = s.fall ? [2.9, 2.4] : [3.6, 3.5]
        // Lying in the air he is as long as he is tall.
        const wide = s.fall ? 3 : 2.4
        const him: Box = {
          x: feet.x - (wide / 2) * metre,
          y: feet.y - (over ? tall - high : high) * metre,
          w: wide * metre,
          h: tall * metre,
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
          const at = s.fall ? heIs(s) : point(c, k.x, s.height, s.z + (k.kind === 'honk' ? 1.6 : 0.5))
          m.said = {
            text,
            at,
            size,
            tick: s.tick,
            turn: (m.told % 2 ? 1 : -1) * (6 + ((m.told * 5) % 6)),
            off: null,
            from: { x: 0, y: 0 },
          }
          setWord({ text, px: Math.round(size * letters) })
        }
        const said = m.said
        if (said) {
          const age = (s.tick - said.tick) / 60
          const lasts = LASTS + (said.size > BIG ? 0.2 : 0)
          if (age < 0 || age > lasts) {
            m.said = null
            setWord(null)
          } else if (wordAt.current) {
            const at = spot(said.at)
            const px = said.size * letters
            // It stands crooked, and takes that much more room.
            const [wide, tall] = [spread(said.text) * px, TALL * px]
            const [level, slant] = [Math.cos((said.turn * Math.PI) / 180), Math.abs(Math.sin((said.turn * Math.PI) / 180))]
            const [w, h] = [wide * level + tall * slant, tall * level + wide * slant]
            if (!said.off) {
              const behind = over ? him.x + him.w + w / 2 : him.x - w / 2
              // From the way to his helmet, which is down when he hangs.
              const up = over ? -1 : 1
              const helmet = over ? him.y + him.h : him.y
              const feetOn = over ? him.y : him.y + him.h
              // In a jump he comes up into whatever stands over him; upside down he keeps his place (glitcheye.ts).
              const jump = s.jumping && s.vy > 0 && !over ? 1.9 * metre : 0
              // Rather over what lies ahead than over him.
              const front = over ? him.x - w / 2 - room.h * 0.06 : him.x + him.w + w / 2 + room.h * 0.06
              const p = best(
                [
                  [at.x - up * w * 0.2, at.y + up * h * 0.75],
                  [behind, at.y + up * h * 0.2],
                  [behind, feet.y - up * metre],
                  [behind, helmet + up * h * 0.5],
                  [feet.x, feetOn + up * h * 0.6],
                  [behind, helmet - up * h * 0.4],
                  [feet.x, helmet - up * h * 0.6],
                  [front, helmet + up * h * 0.5],
                  [front, helmet - up * h * 0.4],
                ],
                w,
                h,
                room,
                { ...him, y: him.y - jump, h: him.h + jump },
                lying(wordAt.current.parentElement!),
                over,
              )
              said.off = p
              said.from = at
            }
            const y = clamp(said.off.y + (at.y - said.from.y) * DRIFT, h / 2 + 4, room.h - h / 2 - 4)
            const x = said.off.x + (at.x - said.from.x) * DRIFT
            const long = askew(w, h, said.turn)
            const free = s.fall ? besideHim(x, y, long, h, him) : Math.min(x, room.w - w / 2 - 4)
            // Between him and the edge there may be too little room for all of it.
            const fit = s.fall ? clamp((free + long / 2 - 4) / long, 0.6, 1) : 1
            pose(wordAt.current, Math.max((w / 2) * fit + 4, free), y, said.turn, age, lasts, calm, fit)
          }
        }

        // How deep: it counts beside him while he goes down, and stays a second where it stopped.
        const f = s.fall
        const fell = s.falls.length ? s.falls[s.falls.length - 1].tick : -1
        if (f && f.kind !== 'up' && room.h >= TILE) {
          const down = f.time < f.hit ? Math.min(f.deep, f.mouse[0].from[2] - along(f.mouse, f.time).up) : f.deep
          const n = Math.round(down)
          if (m.fell !== fell) Object.assign(m, { fell, count: 0, side: 0, hit: 0 })
          if (n > m.count) {
            m.count = n
            setDeep({ text: `−${n}`, px: Math.round((0.1 + 0.09 * clamp(f.deep / 14)) * letters) })
          }
          if (!m.hit && f.time >= f.hit) m.hit = s.tick
        }
        if (m.count && deepAt.current) {
          const age = m.hit ? (s.tick - m.hit) / 60 : 0
          const here = m.fell === fell
          if (age > 1 || !here || s.tick < fell) {
            m.count = 0
            setDeep(null)
          } else {
            const px = (0.1 + 0.09 * clamp((f?.deep ?? 0) / 14)) * letters
            const w = askew(spread('−12') * px, TALL * px, 5)
            // To his right, until there is no more room for it.
            if (m.side >= 0)
              m.side =
                him.x + him.w + w > room.w - 8 ||
                (room.face && lap({ x: him.x + him.w, y: him.y, w, h: him.h }, room.face) > 0)
                  ? -1
                  : 1
            const slam = m.hit && !calm ? 0.4 * (1 - ease(age / 0.16)) : 0
            const half = (w / 2) * (1 + slam)
            const x = m.side > 0 ? him.x + him.w + half : Math.max(half + 6, him.x - half)
            const y = clamp(him.y + him.h * 0.4, px, room.h - px)
            deepAt.current.style.opacity = String(1 - clamp((age - 0.85) / 0.15))
            deepAt.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${m.side * 5}deg) scale(${(1 + slam).toFixed(3)})`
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
          <Word text={word.text} />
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
