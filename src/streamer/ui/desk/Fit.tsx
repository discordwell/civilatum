// A text as large as it goes whole in the room its box has, between two of the desk's sizes: what a terminal asks is one
// word or ninety letters, in a card of any width.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useGrid } from './grid'

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function Fit({ text }: { text: string }) {
  const g = useGrid()
  const ref = useRef<HTMLElement>(null)
  const fitted = useRef('')
  useBeforePaint(() => {
    const el = ref.current
    if (!el) return
    const key = `${text} ${el.clientWidth} ${el.clientHeight}`
    if (key === fitted.current) return
    fitted.current = key
    for (let px = g.t32; px >= g.t14; px--) {
      el.style.fontSize = `${px}px`
      if (el.scrollHeight <= el.clientHeight + 1) break
    }
  })
  return (
    <b ref={ref} className="big">
      {text}
    </b>
  )
}
