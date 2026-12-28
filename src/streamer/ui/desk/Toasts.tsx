// Private notices, at the top of chat in its flow, so no line of chat is half covered. Viewers do not see them.
import { useEffect } from 'react'
import { onEvents } from '../store'
import { toast, toastFor, useToasts } from '../toasts'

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
  if (all.length === 0) return null
  return (
    <div className="sm-toasts" aria-live="polite" data-toasts="chat">
      {all.map((t) => (
        <div key={t.id} className={`sm-toast ${t.tone}`}>
          <b>{t.title}</b>
          {t.detail && <span>{t.detail}</span>}
        </div>
      ))}
    </div>
  )
}
