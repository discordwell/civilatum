// Private notices, at the top of chat in its flow, so no line of chat is half covered; one about a thing on the desk (the
// publish question) sits just over that thing instead. Viewers see neither.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { onEvents } from '../store'
import { toast, toastFor, useToasts } from '../toasts'
import type { Toast } from '../toasts'
import { grid } from './grid'

/** The element a toast is about, while it is drawn. */
const anchorOf = (t: Toast): HTMLElement | null =>
  t.near && typeof document !== 'undefined' ? document.querySelector<HTMLElement>(`.sm-desk ${t.near}`) : null

const NEAR_W = 300
const NEAR_GAP = 10

/** Its foot just over the element, its left at the element's, inside the window. */
function NearToast({ t }: { t: Toast }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const r = anchorOf(t)?.getBoundingClientRect()
    if (!r) return
    const x = Math.round(Math.max(12, Math.min(r.left / grid().scale, grid().w - 12 - NEAR_W)))
    const y = Math.round(r.top / grid().scale - NEAR_GAP)
    if (at?.x !== x || at?.y !== y) setAt({ x, y })
  })
  return (
    <div ref={ref} className="sm-toasts near" style={at ? { left: at.x, top: at.y, width: NEAR_W } : { visibility: 'hidden' }} aria-live="polite" data-toasts="near">
      <Card t={t} />
    </div>
  )
}

const Card = ({ t }: { t: Toast }) => (
  <div className={`sm-toast ${t.tone}`}>
    <b>{t.title}</b>
    {t.detail && <span>{t.detail}</span>}
  </div>
)

export function Toasts() {
  const all = useToasts()
  useEffect(
    () =>
      onEvents((ev, st) => {
        const t = toastFor(ev, st)
        if (t) toast(t)
      }),
    [],
  )
  const near = all.filter((t) => anchorOf(t))
  const here = all.filter((t) => !near.includes(t))
  return (
    <>
      {here.length > 0 && (
        <div className="sm-toasts" aria-live="polite" data-toasts="chat">
          {here.map((t) => (
            <Card key={t.id} t={t} />
          ))}
        </div>
      )}
      {near.map((t) => (
        <NearToast key={t.id} t={t} />
      ))}
    </>
  )
}
