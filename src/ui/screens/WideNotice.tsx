// The one notice a phone, a portrait tablet or a tiny window gets: the game is a keyboard and a wide desk, and
// at this size its text cannot be read. "Play anyway" hides it for the rest of the browser session. It is drawn
// at the window's own size, outside the scaled stage, so it is readable where the game is not.
import { useEffect, useState } from 'react'
import { windowProblem } from '../kit/Stage'
import { pauseDay } from '../store'
import './WideNotice.css'

const DISMISS_KEY = 'civilatum/play-anyway'

function dismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

function problemNow(): ReturnType<typeof windowProblem> {
  return typeof window === 'undefined' ? null : windowProblem(window.innerWidth, window.innerHeight)
}

const FIX = {
  turn: 'Turn the screen sideways or widen the window, or open it on a computer with a keyboard.',
  small: 'Make the window bigger, or open it on a computer with a keyboard.',
}

export function WideNotice() {
  const [problem, setProblem] = useState(problemNow)
  const [closed, setClosed] = useState(dismissed)
  useEffect(() => {
    const onResize = () => setProblem(problemNow())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const open = problem !== null && !closed
  // A day the notice covers does not run on behind it.
  useEffect(() => {
    if (open) pauseDay()
  }, [open])
  const playAnyway = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // it shows again next load; nothing else to do
    }
    setClosed(true)
  }
  // While it is up, keys belong to it: the game behind it must not start on an Enter.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation()
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault()
        playAnyway()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open])

  if (problem === null || closed) return null
  return (
    <div className="wide-notice" role="dialog" aria-modal="true" aria-labelledby="wide-notice-title">
      <div className="wide-notice-card">
        <b className="wide-notice-mark">Civilatum</b>
        <h1 id="wide-notice-title">Two laptops do not fit on this screen.</h1>
        <p>
          The game is a desk with two laptops on it and a keyboard you type on. At this size its print is smaller than
          the footnotes in a procurement manual.
        </p>
        <p>{FIX[problem]}</p>
        <button type="button" className="wide-notice-go" onClick={playAnyway}>
          Play anyway
        </button>
      </div>
    </div>
  )
}
