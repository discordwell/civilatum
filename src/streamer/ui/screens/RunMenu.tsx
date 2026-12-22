// Starting over (play-w3f: with a run saved there was no way to start a new one). The pause card shows New run as it
// is; the bench keeps it in a small menu in its header. New run asks once, since it loses the run. Streamer Mode is its
// own page (the owner, 2026-12-20: "each should be its own thing"), so neither place links to another game or a front.
import { useEffect, useRef, useState } from 'react'
import { LOGIN_TEXT } from '../../content/login'
import { RUN_TEXT } from '../../content/screens'
import { logInForNewRun, logOut, useChannel } from '../../identity/record'
import { act, newGame } from '../store'
import './screens.css'

/**
 * New run's one question, worded once for the pause card and the bench menu, with the same keys in both: Enter starts
 * over, Escape keeps the run (verify-teach-w3g-r1: one place asked "Lose day 3?" with keys, another "Lose day 3 and
 * start over?" with none).
 */
export const NEW_RUN_TEXT = {
  button: 'New run',
  startOver: 'Start over',
  keep: 'Keep it',
} as const

export const newRunAsk = (day: number): string => `Lose day ${day}?`

/** A new run: the save is forgotten, the devices close, and the login opens before day 1's bench (identity/record). */
export function startOver(): void {
  act({ type: 'stream/senses', mic: 'off', camera: false })
  newGame()
  logInForNewRun()
}

/**
 * New run's question: Enter starts over and Escape keeps the run. Its keys are taken in the capture phase and stopped
 * there while it asks, so the pause card's Escape does not also resume the stream and the bench's Enter does not also
 * go live.
 */
export function NewRunAsk({ day, onStartOver, onKeep }: { day: number; onStartOver(): void; onKeep(): void }) {
  const on = useRef({ onStartOver, onKeep })
  on.current = { onStartOver, onKeep }
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      if (e.repeat) return
      if (e.key === 'Enter') on.current.onStartOver()
      else on.current.onKeep()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])
  return (
    <div className="sm-newrun-ask" role="alertdialog" aria-label={newRunAsk(day)}>
      <span>{newRunAsk(day)}</span>
      <button className="sm-btn sm-newrun-go" onClick={onStartOver}>
        {NEW_RUN_TEXT.startOver} <kbd className="sm-key">↵</kbd>
      </button>
      <button className="sm-btn" onClick={onKeep}>
        {NEW_RUN_TEXT.keep} <kbd className="sm-key">Esc</kbd>
      </button>
    </div>
  )
}

/** New run, then the one question before it loses the run. `onAsking` hears when the question opens and closes. */
export function NewRunButton({ day, onAsking }: { day: number; onAsking?(asking: boolean): void }) {
  const [asking, setAsking] = useState(false)
  const heard = useRef(onAsking)
  heard.current = onAsking
  useEffect(() => heard.current?.(asking), [asking])
  useEffect(() => () => heard.current?.(false), []) // a menu that closes takes the question with it
  if (!asking)
    return (
      <button className="sm-btn sm-newrun" onClick={() => setAsking(true)}>
        {NEW_RUN_TEXT.button}
      </button>
    )
  return <NewRunAsk day={day} onStartOver={startOver} onKeep={() => setAsking(false)} />
}

/**
 * Log out of the channel: the Streamr.tv login comes back to choose another, and the run waits behind it as it is
 * (the name is kept apart from the run's save).
 */
export function LogOutButton() {
  const { name } = useChannel()
  // By a function, so that a name's $& or $$ is not read as a replacement pattern.
  const label = LOGIN_TEXT.logOut.replace('{name}', () => name)
  return (
    <button className="sm-btn sm-logout" onClick={logOut}>
      {label}
    </button>
  )
}

/**
 * The bench's run menu: a small button in its header that opens New run and Log out. Esc and a press outside it close it, as the
 * top bar's gear check does (play-first10: only a second click on ⋯ closed it). An Esc New run's question took (it
 * answers "Keep it") leaves the menu open.
 */
export function RunMenu({ day, onAsking }: { day: number; onAsking?(asking: boolean): void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent): void => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !e.defaultPrevented) setOpen(false)
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', esc) // the bubble phase: New run's question takes its Esc first, in capture
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div className="sm-runmenu" ref={box}>
      <button
        className="sm-runmenu-toggle"
        aria-expanded={open}
        aria-label={RUN_TEXT.menu}
        title={RUN_TEXT.menu}
        onClick={() => setOpen(!open)}
      >
        ⋯
      </button>
      {open && (
        <div className="sm-runmenu-pop" role="menu">
          <NewRunButton day={day} onAsking={onAsking} />
          <LogOutButton />
        </div>
      )}
    </div>
  )
}
