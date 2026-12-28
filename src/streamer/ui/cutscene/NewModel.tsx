// (user, 2026-12-22) "Day 2, you get a cutscene about how Anthropic has just released a new model."
// Half a minute, five shots, cut hard: the phone, the launch film, his face, the name. Escape or Skip jumps to the
// name, where the one button is, so nobody goes live without pressing it.
import { useEffect, useState } from 'react'
import { cue, hushMusic } from '../audio/engine'
import { Face } from './Face'
import { LaunchFilm } from './LaunchFilm'
import { Phone } from './Phone'
import { useSteps } from './steps'
import { Wagon } from './WagonGame'
import './newmodel.css'

/** Seconds into the film at which each shot after the first is cut to. */
const CUTS = [1.5, 6.9, 17.6, 27.5]
const NAME = CUTS.length

function DayTwo() {
  // The phone is heard before it is seen, and rattles the words.
  const { step } = useSteps([0.3, 1.15], (n) => n === 2 && cue('phoneBuzz'))
  return <div className="nm-shot nm-day">{step > 0 && <h1 className={step > 1 ? 'nm-buzz-a' : ''}>DAY 2</h1>}</div>
}

function Name({ onDone }: { onDone: () => void }) {
  const { step } = useSteps([0.25, 1.5], (n) => n === 1 && cue('slam'))
  if (step === 0) return <div className="nm-shot" />
  return (
    <div className="nm-shot nm-name">
      <div className="nm-rays" />
      <svg className="nm-name-car" viewBox="0 0 260 240" aria-hidden>
        <Wagon x={72} y={100} />
      </svg>
      {/* (user, 2026-12-14) "VIBESLOP is a good name" */}
      <h1>VIBESLOP</h1>
      {step > 1 && (
        <button className="sm-btn live nm-go" autoFocus onClick={onDone}>
          Go live
        </button>
      )}
    </div>
  )
}

export function NewModel({ onDone }: { onDone: () => void }) {
  const [skipped, setSkipped] = useState(false)
  const { step } = useSteps(CUTS)
  const shot = skipped ? NAME : step
  useEffect(() => {
    hushMusic(true)
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setSkipped(true)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      hushMusic(false)
    }
  }, [])
  return (
    <div className="nm">
      {shot === 0 && <DayTwo />}
      {shot === 1 && <Phone />}
      {shot === 2 && <LaunchFilm />}
      {shot === 3 && <Face />}
      {shot === NAME && <Name onDone={onDone} />}
      {shot < NAME && (
        <button className="nm-skip" onClick={() => setSkipped(true)}>
          Skip <kbd className="sm-key">Esc</kbd>
        </button>
      )}
    </div>
  )
}
