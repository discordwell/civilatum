// A text as large as it goes whole in the room it has: what a terminal asks is one word or ninety letters, in a card of
// any width.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useGrid } from './grid'

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
export const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * In no more than three lines, or this many letters a line: in a narrow card a question stood as five lines of one or two words,
 * "(38" alone on one of them (2026-12-29).
 */
const LETTERS = 16
const linesFor = (text: string): number => Math.max(3, Math.ceil(text.length / LETTERS))
const linesOf = (el: HTMLElement): number => {
  const range = document.createRange()
  range.selectNodeContents(el)
  return range.getClientRects().length // one text: a box a line
}
/** What stands in brackets begins with more than one word. */
const glued = (text: string): string => text.replace(/\((\S+) /g, '($1\u00a0')

/** `most` is the largest type it takes; the smallest is the desk's for reading. Its card has a height, or a greatest one. */
export function Fit({ text, most, className = 'big' }: { text: string; most: number; className?: string }) {
  const { t14 } = useGrid()
  const ref = useRef<HTMLElement>(null)
  const fitted = useRef('')
  useBeforePaint(() => {
    const el = ref.current
    const room = el?.closest('.sh-slip, .sm-place, .tm-log')
    if (!el || !room) return
    // Its own width too: in a log it changes as the words beside your face do.
    const key = (): string => [text, most, room.clientWidth, room.clientHeight, el.clientWidth].join()
    if (key() === fitted.current) return
    // In a log it stands as high as its words, out of the top if need be, and with its margins clear of the shade up there.
    const card = el.closest<HTMLElement>('.tm-card, .tm-slip')
    const fits = (px: number, fontStretch = ''): boolean => {
      Object.assign(el.style, { fontSize: `${px}px`, fontStretch })
      const inRoom = !card || card.offsetHeight + 26 <= room.clientHeight
      return inRoom && linesOf(el) <= linesFor(text) && el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1
    }
    let px = Math.max(most, t14)
    while (!fits(px) && px > t14) px = Math.max(t14, px - 1)
    // Smaller than the desk's type for reading it does not get: there the letters close up instead.
    if (px === t14 && !fits(px)) fits(px, '70%')
    fitted.current = key()
  })
  return (
    <b ref={ref} className={className}>
      {glued(text)}
    </b>
  )
}
