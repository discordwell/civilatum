// A window too small to read the desk in says so. While its card stands the stream waits, and what is behind the card can
// be neither pressed (App.tsx makes it inert) nor reached by a key.
import { useEffect, useRef } from 'react'
import { act, getState, pauseStream } from './store'

// Regression (deskcheck4): Esc started the stream again behind the card, and Tab and Enter ended it. Added as the page
// loads, so it comes before every other listener. What the browser does itself, Tab and Enter on the card's button, stays.
let shut = false
if (typeof window !== 'undefined') window.addEventListener('keydown', (e) => shut && e.stopImmediatePropagation(), true)

export function SmallWindow({ onAnyway }: { onAnyway: () => void }) {
  const button = useRef<HTMLButtonElement>(null)
  /** The card stopped the stream, so its button starts it again. */
  const stopped = useRef(false)
  useEffect(() => {
    const { phase, paused } = getState().clock
    stopped.current ||= phase === 'live' && !paused
    pauseStream()
    shut = true
    button.current?.focus()
    return () => void (shut = false)
  }, [])
  const anyway = (): void => {
    if (stopped.current) act({ type: 'clock/pause', paused: false })
    onAnyway()
  }
  return (
    <div className="sm-screen sm-paused">
      <div className="sm-card">
        <h1>Too small</h1>
        <p className="sm-lede">
          This desk needs a bigger window. Make it bigger, or open it on a computer with a keyboard.
        </p>
        <button ref={button} className="sm-btn" onClick={anyway}>
          Play anyway
        </button>
      </div>
    </div>
  )
}
