// Draws what said.ts says over the picture, in the letters of the logo: THUNK, BOING, and how deep he falls.
import { forwardRef, useImperativeHandle, useRef, useState, type RefObject } from 'react'
import { spread, TALL, Word } from './letters'
import type { Room } from './places'
import { speaker, type Shown } from './said'
import type { Look, Shot, State } from './types'

/** What lies over the picture and goes with it, drawn anew after each frame. */
export interface Overlay {
  draw(s: State, shot: Shot, room: Room, look: Look): void
}

type Written = Pick<Shown, 'text' | 'px' | 'ink'>
/** The letters are React's, and where they are is not: that changes with every picture. */
function useShown() {
  const [says, setSays] = useState<Written | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const show = (to: Shown | null) => {
    setSays((was) => (was?.text === to?.text && was?.px === to?.px ? was : to))
    if (!to || !ref.current) return
    const { x, y, turn, size, opacity } = to
    const at = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    ref.current.style.opacity = String(opacity)
    ref.current.style.transform = `${at} rotate(${turn.toFixed(1)}deg) scale(${size.toFixed(3)})`
  }
  return { says, ref, show }
}

const Says = ({ says: { text, px, ink }, at }: { says: Written; at: RefObject<HTMLDivElement> }) => (
  <div ref={at} style={{ opacity: 0, width: spread(text) * px, height: TALL * px }}>
    <Word text={text} ink={ink} />
  </div>
)

export const Words = forwardRef<Overlay>(function Words(_, ref) {
  const [speak] = useState(speaker)
  const [word, number] = [useShown(), useShown()]
  useImperativeHandle(
    ref,
    () => ({
      draw(s, shot, room, look) {
        const says = speak(s, shot, room, look)
        word.show(says.word)
        number.show(says.number)
      },
    }),
    [],
  )
  return (
    <div className="roll-words" aria-hidden>
      {word.says && <Says key={word.says.text + word.says.px} says={word.says} at={word.ref} />}
      {number.says && <Says says={number.says} at={number.ref} />}
    </div>
  )
})
