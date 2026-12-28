// While Alt is held the desk says what it does (AltKeys.tsx). A chord struck quickly shows nothing.
import { useEffect, useState } from 'react'

const HOLD_MS = 160

export function useAlt(on: boolean): boolean {
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (!on) return
    let timer = 0
    const drop = (): void => {
      window.clearTimeout(timer)
      setHeld(false)
    }
    const down = (e: KeyboardEvent): void => {
      if (e.key !== 'Alt' || e.repeat || e.ctrlKey || e.metaKey) return
      e.preventDefault() // on its own it opens the browser's menu
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setHeld(true), HOLD_MS)
    }
    const up = (e: KeyboardEvent): void => {
      if (e.key !== 'Alt') return
      e.preventDefault()
      drop()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', drop)
    return () => {
      drop()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', drop)
    }
  }, [on])
  return on && held
}
