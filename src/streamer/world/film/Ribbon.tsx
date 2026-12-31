import { useEffect, useRef, useState } from 'react'
import { due, worth, type Worth } from './worth'
import './film.css'

/** Milliseconds it takes to go (film.css). */
const GOES = 260

/** "Clip that?": it is there for six seconds after something rare, or says why there is no film, or not yet, and is nothing the rest of the time. How long, only worth.ts says: with an animation as
 * long as that it was gone too soon wherever the game's clock is slower than the wall's. */
export function Ribbon({ press }: { press(): void }) {
  const [now, set] = useState<Worth | null>(null)
  /** What was there until just now, and can still be pressed as it goes. */
  const [last, goes] = useState<Worth | null>(null), was = useRef(now)
  const asks = useRef(press)
  asks.current = press
  useEffect(() => {
    const id = setInterval(() => (due() ? asks.current() : set(worth())), 200)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    goes(now ? null : was.current)
    was.current = now
    const id = setTimeout(goes, GOES, null)
    return () => clearTimeout(id)
  }, [now])
  const it = now ?? last
  if (!it) return null
  if (!it.what) return <p className="film-ribbon" data-goes={!now || undefined} role="status">{it.words}</p>
  return <button className="film-ribbon" data-goes={!now || undefined} onClick={(e) => { e.currentTarget.blur(); press() }}>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 6.5h13v8h-13zM1.5 6.5l1-3.6 12.4-1.4.3 2.6zM5 6l1.3-3.5M9.3 5.6l1.3-3.5" /></svg>{it.words}<kbd>C</kbd>
  </button>
}
