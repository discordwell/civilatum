// The title of Big Cheese, over the whole Heap: BIG stands on CHEESE as he does, sways, nearly goes, and is saved. A
// key, and it goes, CHEESE after it, while the picture comes down to him. In a tile there is only the name.
import { forwardRef, useId, useImperativeHandle, useRef } from 'react'
import { Badge, Line } from '../builds/titles/Logo'
import { pop, progress } from '../builds/titles/frame'
import { ASKS } from './aside'
import { onPicture } from './camera'
import { courseOf, floor, width } from './course'
import { LOW } from './heap/picture'
import { clamp, mix } from './math'
import { sway, TITLE } from './menu'
import { point } from './model'
import type { Room } from './places'
import { TILE, type Overlay } from './words'
import type { Shot, State } from './types'

/** Seconds after the key until the last of it is out of the picture. */
export const GOES = 0.75
/** The logo's own measures: how wide its drawing is, and how high with the badge under it. */
const WIDE = 600
const HIGH = 400

/** The sky on both sides of the Heap above this height of the picture, as shares of its width. */
function skies(s: State, shot: Shot, room: Room, above: number) {
  const c = courseOf(s)
  let [left, right] = [room.w, 0]
  for (let x = 120; x < c.long; x += 3) {
    for (const z of [-width(c, x), width(c, x)]) {
      const at = onPicture(shot, point(c, x, floor(c, x), z))
      if (at.top * room.h > above) continue
      left = Math.min(left, at.left * room.w)
      right = Math.max(right, at.left * room.w)
    }
  }
  return { left: left / room.w, right: 1 - right / room.w }
}
/** From here down the Heap may be as broad as it is: the name ends above it. */
const FOOT = 0.42

interface Place {
  left: number
  top: number
  wide: number
}
/**
 * Beside the top of the Heap, best on the right: when it falls he stands on the left. It ends over your face and over what
 * viewers ask there, and when your face has grown to the top it is on the other side. In a picture with no room beside the
 * Heap it stands over it, and the Heap lower (heap/picture.ts).
 */
function placed(sky: { left: number; right: number }, { w, h, face }: Room): Place & { side: 'left' | 'right' | null } {
  const top = h * 0.05
  if (h < TILE) {
    const wide = Math.min(w * 0.66, h * 1.2)
    return { left: (w - wide) / 2, top: (h - 330 * (wide / WIDE)) / 2, wide, side: null }
  }
  const free = (x: number, wide: number) => {
    const foot = face && face.x < x + wide && face.x + face.w > x ? face.y - ASKS * face.h : h
    return Math.min(wide, ((foot - top) * WIDE) / HIGH)
  }
  if (w / h < LOW.under) {
    const wide = Math.min(w * 0.62, h * 0.56)
    // Your face has grown over all of it: it stays where it is.
    const fits = free((w - wide) / 2, wide)
    const is = fits > wide * 0.7 ? fits : wide
    return { left: (w - is) / 2, top, wide: is, side: null }
  }
  const on = (side: 'left' | 'right') => {
    const wide = Math.min(clamp(sky[side], 0.34, 0.41) * w, h * 0.85)
    return free(side === 'left' ? 0 : w - wide, wide)
  }
  const [left, right] = [on('left'), on('right')]
  return right > left * 0.8
    ? { left: w * 0.985 - right, top, wide: right, side: 'right' }
    : { left: w * 0.015, top, wide: left, side: 'left' }
}

/** The title is up, or on its way out. */
export const titled = (s: State) => s.menu?.kind === 'title' || (s.tick - s.woke) / 60 < GOES

const Part = forwardRef<HTMLDivElement, { children: React.ReactNode }>(function Part({ children }, ref) {
  return (
    <div ref={ref} className="roll-logo">
      <svg viewBox={`0 0 ${WIDE} 300`} width="100%" height="100%" overflow="visible">
        {children}
      </svg>
    </div>
  )
})

/** `press` is a click on it. Without one it is the autopilot's, and asks for nothing. */
export const Title = forwardRef<Overlay, { press?: () => void }>(function Title({ press }, ref) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const parts = {
    under: useRef<HTMLDivElement>(null),
    big: useRef<HTMLDivElement>(null),
    face: useRef<HTMLDivElement>(null),
    badge: useRef<HTMLDivElement>(null),
    say: useRef<HTMLParagraphElement>(null),
  }
  const mem = useRef({ at: null as Place | null, side: null as 'left' | 'right' | null, age: 0 })
  useImperativeHandle(
    ref,
    () => ({
      draw(s, shot, room) {
        if (!box.current) return
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
        const tile = room.h < TILE
        const m = mem.current
        if (s.menu || !m.at) {
          const { side, ...to } = placed(skies(s, shot, room, room.h * FOOT), room)
          const age = s.menu?.age ?? 0
          // It goes over to the other side when your face grows, or comes back.
          const past = (age - m.age) / 60
          const go = !m.at || calm || past < 0 || past > 1 ? 1 : 1 - Math.exp(-past * 9)
          const { left, top, wide } = m.at ?? to
          m.at = { left: mix(left, to.left, go), top: mix(top, to.top, go), wide: mix(wide, to.wide, go) }
          m.side = side
          m.age = age
        }
        const { left, top, wide } = m.at
        const k = wide / WIDE
        Object.assign(box.current.style, {
          left: `${left}px`,
          top: `${top}px`,
          width: `${wide}px`,
          height: `${300 * k}px`,
          opacity: '1',
        })

        const at = s.menu ? (calm ? 9 : s.menu.age / 60) : 9
        const gone = s.menu ? 0 : (s.tick - s.woke) / 60
        const put = (el: HTMLElement | null, x: number, y: number, turn: number, sx: number, sy = sx, show = 1) => {
          if (!el) return
          el.style.transform = `translate(${(x * k).toFixed(2)}px, ${(y * k).toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
          el.style.opacity = String(show)
        }
        if (calm && gone) {
          box.current.style.opacity = String(1 - clamp(gone / 0.2))
          return
        }
        // CHEESE gives under what lands on it.
        const hit = at - TITLE.lands
        const give = hit < 0 ? 0 : Math.exp(-hit * 9) * Math.cos(hit * 24) * 0.13
        const size = pop(progress(at, 0, 0.3))
        const late = Math.max(0, gone - 0.1)
        const under: [number, number, number, number, number] = [
          -late * 90,
          late * late * 2700 + 14 * Math.max(0, give) * 8,
          -1.5 - late * 60,
          size * (1 + give * 0.6),
          size * (1 - give),
        ]
        put(parts.under.current, ...under)
        put(parts.face.current, ...under)
        const fall = clamp((at - TITLE.drop) / (TITLE.lands - TITLE.drop))
        const lean = calm ? 0 : sway(at - TITLE.lands)
        const away = m.side === 'left' ? -1 : 1
        const tip = gone ? away * (24 * Math.min(1, gone / 0.16) + 300 * Math.max(0, gone - 0.1)) : 0
        put(
          parts.big.current,
          (lean + tip) * 1.5 + away * gone * 240,
          -560 * (1 - fall * fall) +
            110 * Math.max(0, give) +
            Math.max(0, gone - 0.12) ** 2 * 2900 -
            60 * Math.sin(Math.min(1, gone / 0.24) * Math.PI) * (gone ? 1 : 0),
          -3 + lean + tip,
          1 + give * 0.5,
          1 - give * 0.8,
          at > TITLE.drop ? 1 : 0,
        )
        const stamp = tile ? 0 : progress(at, TITLE.badge - 0.16, 0.16)
        put(
          parts.badge.current,
          late * 60,
          late * late * 2300,
          5 + late * 90,
          1 + (1 - stamp) ** 2 * 2,
          undefined,
          stamp,
        )
        if (parts.say.current) {
          const on = at > TITLE.press && !gone && !tile ? 1 : 0
          parts.say.current.style.opacity = String(on * (0.88 + 0.12 * Math.cos((at - TITLE.press) * 3.4)))
          parts.say.current.style.fontSize = `${Math.round(clamp(k * 40, 15, 34))}px`
        }
      },
    }),
    [],
  )
  return (
    <div
      className="roll-title"
      onPointerDown={(e) => {
        e.stopPropagation()
        press?.()
      }}
    >
      <div ref={box} style={{ opacity: 0 }} role="img" aria-label="Big Cheese 1.0. Press anything.">
        <Part ref={parts.under}>
          <Line id={id + 'u'} line="cheese" part="under" />
        </Part>
        <Part ref={parts.big}>
          <Line id={id + 'b'} line="big" />
        </Part>
        <Part ref={parts.face}>
          <Line id={id + 'f'} line="cheese" part="face" />
        </Part>
        <Part ref={parts.badge}>
          <g transform="translate(486 352)">
            <Badge beta={false} />
          </g>
        </Part>
        {press && (
          <p ref={parts.say} style={{ opacity: 0 }}>
            press anything
          </p>
        )}
      </div>
    </div>
  )
})
