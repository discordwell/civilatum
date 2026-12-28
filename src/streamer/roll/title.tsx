// The title of Big Cheese, over the whole Heap: BIG stands on CHEESE as he does, sways, nearly goes, and is saved. A
// key, and it goes, CHEESE after it, while the picture comes down to him. In a tile there is only the name.
import { forwardRef, useId, useImperativeHandle, useRef } from 'react'
import { Badge, Line } from '../builds/titles/Logo'
import { pop, progress } from '../builds/titles/frame'
import { onPicture } from './camera'
import { courseOf, floor, width } from './course'
import { clamp } from './math'
import { sway, TITLE } from './menu'
import { point } from './model'
import { TILE, type Overlay, type Room } from './words'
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
  return { left: left / room.seen, right: 1 - right / room.seen }
}
/**
 * With less than this beside the Heap the name stands over its top. Best on the right: when it falls he stands on the
 * left.
 */
const BESIDE = 0.28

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
  const sky = useRef({ left: 0, right: 0 })
  useImperativeHandle(
    ref,
    () => ({
      draw(s, shot, room) {
        if (!box.current) return
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
        const tile = room.h < TILE
        if (s.menu) sky.current = skies(s, shot, room, room.h * 0.42)
        const side = sky.current.right > BESIDE ? 'right' : 'left'
        const beside = !tile && sky.current[side] > BESIDE
        // Not into the face either, when it is on that side.
        const { face } = room
        const foot = face && (face.x > 0 ? 'right' : 'left') === side ? face.y : room.h
        const wide = Math.min(
          room.seen * (tile ? 0.66 : beside ? clamp(sky.current[side], 0.385, 0.45) : 0.62),
          room.h * (tile ? 1.2 : beside ? 0.85 : 0.6),
          ((foot - room.h * 0.05) * WIDE) / HIGH,
        )
        const k = wide / WIDE
        const gap = room.seen * (beside ? 0.015 : 0.5)
        const left = !beside ? gap - wide / 2 : side === 'right' ? room.seen - gap - wide : gap + room.seen * 0.03
        const top = tile ? (room.h - 330 * k) / 2 : room.h * 0.05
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
        const away = beside && side === 'left' ? -1 : 1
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
          parts.say.current.style.opacity = String(on * (0.72 + 0.28 * Math.cos((at - TITLE.press) * 3.4)))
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
