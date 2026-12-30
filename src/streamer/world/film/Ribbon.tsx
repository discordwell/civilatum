import { useEffect, useRef, useState } from 'react'
import { due, worth, type Worth } from './worth'
import './film.css'

/** "Clip that?": it is there for four seconds after something rare, or says why there is no film, or not yet, and is nothing the rest of the time. */
export function Ribbon({ press }: { press(): void }) {
  const [now, set] = useState<Worth | null>(null)
  const asks = useRef(press)
  asks.current = press
  useEffect(() => {
    const id = setInterval(() => (due() ? asks.current() : set(worth())), 200)
    return () => clearInterval(id)
  }, [])
  if (now && !now.what) return <p className="film-ribbon" data-stays={now.stays} role="status">{now.words}</p>
  return now && <button className="film-ribbon" onClick={(e) => { e.currentTarget.blur(); press() }}>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 6.5h13v8h-13zM1.5 6.5l1-3.6 12.4-1.4.3 2.6zM5 6l1.3-3.5M9.3 5.6l1.3-3.5" /></svg>{now.words}<kbd>C</kbd>
  </button>
}
