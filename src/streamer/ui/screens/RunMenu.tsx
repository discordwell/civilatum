// Starting over, and the way back to the front screen (play-w3f: with a run saved there was no way to start a new one,
// and neither game linked back to "Legends of Vibe Coding"). The pause card shows these as they are; the bench keeps
// them in a small menu in its header. New run asks once, since it loses the run.
import { useState } from 'react'
import { FRONT_HREF } from '../../../front/pick'
import { RUN_TEXT } from '../../content/screens'
import { act, newGame } from '../store'
import './screens.css'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/** A new run: the save is forgotten, the devices close, and day 1's bench opens. */
export function startOver(): void {
  act({ type: 'stream/senses', mic: 'off', camera: false })
  newGame()
}

/** New run, then the one question before it loses the run. */
export function NewRunButton({ day }: { day: number }) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return (
      <button className="sm-btn sm-newrun" onClick={() => setAsking(true)}>
        {RUN_TEXT.newRun}
      </button>
    )
  return (
    <div className="sm-newrun-ask" role="alertdialog" aria-label={fill(RUN_TEXT.ask, { day })}>
      <span>{fill(RUN_TEXT.ask, { day })}</span>
      <button className="sm-btn sm-newrun-go" onClick={startOver}>
        {RUN_TEXT.startOver}
      </button>
      <button className="sm-btn" onClick={() => setAsking(false)}>
        {RUN_TEXT.keep}
      </button>
    </div>
  )
}

/** Back to the front screen that offers both games. The run is saved as it is for a closed tab. */
export function FrontLink() {
  return (
    <a className="sm-front-link" href={FRONT_HREF}>
      {RUN_TEXT.front}
    </a>
  )
}

/** The bench's run menu: a small button in its header that opens New run and the way back to the front screen. */
export function RunMenu({ day }: { day: number }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="sm-runmenu">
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
          <NewRunButton day={day} />
          <FrontLink />
        </div>
      )}
    </div>
  )
}
