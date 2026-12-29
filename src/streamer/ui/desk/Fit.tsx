// A text as large as it goes whole in the room it has: what a terminal asks is one word or ninety letters, in a card of
// any width.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useGrid } from './grid'

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
export const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** `most` is the largest type it takes; the smallest is the desk's for reading. Its card has a height, or a greatest one. */
export function Fit({ text, most, className = 'big' }: { text: string; most: number; className?: string }) {
  const { t14 } = useGrid()
  const ref = useRef<HTMLElement>(null)
  const fitted = useRef('')
  useBeforePaint(() => {
    const el = ref.current
    const room = el?.closest('.sm-place, .tm-log')
    if (!el || !room) return
    // Its own width too: in a log it changes as the words beside your face do.
    const key = (): string => [text, most, room.clientWidth, room.clientHeight, el.clientWidth].join()
    if (key() === fitted.current) return
    const card = el.closest<HTMLElement>('.tm-card, .tm-slip') // in a log it stands as high as its words, out of the top if need be
    for (let px = most; px >= t14; px--) {
      el.style.fontSize = `${px}px`
      const inRoom = !card || card.offsetHeight <= room.clientHeight
      if (inRoom && el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) break
    }
    fitted.current = key()
  })
  return (
    <b ref={ref} className={className}>
      {text}
    </b>
  )
}
