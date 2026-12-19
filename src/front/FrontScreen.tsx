// (user, 2026-12-14) "Both games will stay under the same screen but the screen is going to say 'Legends of Vibe
// Coding' and you're going to choose between Civilatum and ... Streamer Mode, which is what we're going to call it."
import { StrictMode, useCallback, useEffect, useId, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/anybody/standard-italic.css'
import mapUrl from './civ-map.svg'
import faceUrl from './face.svg'
import { gameHref } from './pick'
import type { GameId } from './pick'
import { NEW_RUN_TEXT, discardStreamerRun, newRunAsk, readStreamerRun } from './streamerRun'
import './FrontScreen.css'

const CARDS = [
  {
    id: 'civilatum',
    style: 'civ',
    name: 'Civilatum',
    who: 'You play a Treasury CIO',
    pitch: 'One more turn. One more breach.',
    key: '1',
  },
  {
    id: 'streamer',
    style: 'sm',
    name: 'Streamer Mode',
    who: 'You play xQc',
    // The goal and the score on the card (play-first10: they were never stated), in the clock's lines (CLOCK.earlyBy,
    // lateFrom), which the bench's goal test checks; the front's 45 words leave the card 14, and the bench says the
    // rest. No day ends the run (user, 2026-12-19: "let's not have a time limit or fail state"), so no deadline, and
    // late has no end ("or late, whenever": verify-screens-w3i-r1).
    pitch: 'Publish your game: early by day 6, on time by 10, or late, whenever.',
    key: '2',
  },
] as const

const PICK_KEY = 'legends/game'
const REALISM_MODES = ['vibes', 'standard', 'staff'] as const
type Records = Partial<Record<(typeof REALISM_MODES)[number], { days?: unknown } | null>>

function readPick(): GameId {
  try {
    const saved = localStorage.getItem(PICK_KEY)
    if (saved === 'civilatum' || saved === 'streamer') return saved
  } catch {
    // The first visit and unavailable storage both use the default card.
  }
  return 'streamer'
}

function rememberPick(id: GameId): void {
  try {
    localStorage.setItem(PICK_KEY, id)
  } catch {
    // The link still opens the game if storage is unavailable.
  }
}

function readBestDays(): number | undefined {
  let best: number | undefined
  for (const key of ['civilatum/best', 'civilatum/best/type']) {
    try {
      const records = JSON.parse(localStorage.getItem(key) ?? 'null') as Records | null
      for (const mode of REALISM_MODES) {
        const days = records?.[mode]?.days
        if (typeof days === 'number' && days >= 1 && (best === undefined || days < best)) best = days
      }
    } catch {
      // Each input type has its own record, so a bad one can't hide the other.
    }
  }
  return best
}

function MiniDesk() {
  return (
    <div className="lc-art sm-art" aria-hidden="true">
      <span className="mini-bar"><i className="mini-live" /><i /><i /><i /></span>
      <span className="mini-frame"><span className="mini-plinko" /><img src={faceUrl} alt="" /></span>
      <span className="mini-term"><i /><i /><i /><i className="y" /></span>
      <span className="mini-chat"><i /><i /><i className="r" /><i /><i /><i /><i /></span>
    </div>
  )
}

interface NewRunProps {
  day: number
  asking: boolean
  onAsk(): void
  onKeep(): void
  onStartOver(): void
}

/** Under Streamer Mode's card while a run is saved: start over, after one question, since it loses the run. */
export function NewRun({ day, asking, onAsk, onKeep, onStartOver }: NewRunProps) {
  if (!asking)
    return (
      <button type="button" className="front-newrun" onClick={onAsk}>
        {NEW_RUN_TEXT.button} <kbd>N</kbd>
      </button>
    )
  return (
    <div className="front-newrun asking" role="alertdialog" aria-label={newRunAsk(day)}>
      <span>{newRunAsk(day)}</span>
      <button type="button" className="go" onClick={onStartOver} autoFocus>
        {NEW_RUN_TEXT.startOver} <kbd>↵</kbd>
      </button>
      <button type="button" onClick={onKeep}>
        {NEW_RUN_TEXT.keep} <kbd>Esc</kbd>
      </button>
    </div>
  )
}

export function FrontScreen() {
  const cardIdPrefix = useId()
  const [picked, setPicked] = useState(readPick)
  const [best] = useState(readBestDays)
  // A saved Streamer Mode run: its card continues it, and New run starts over after asking once (play-w3f).
  const [run] = useState(readStreamerRun)
  const [asking, setAsking] = useState(false)
  const askingRef = useRef(asking)
  askingRef.current = asking
  const pickedRef = useRef(picked)
  const links = useRef<Record<GameId, HTMLAnchorElement | null>>({ civilatum: null, streamer: null })

  const pick = useCallback((id: GameId) => {
    pickedRef.current = id
    setPicked(id)
  }, [])

  /** The answer to "Lose day N?": the save goes, and the game opens on a new run. */
  const startOver = useCallback(() => {
    discardStreamerRun()
    links.current.streamer?.click()
  }, [])

  useEffect(() => {
    const opensAt = performance.now() + 600

    function onKeyDown(e: KeyboardEvent) {
      const active = document.activeElement
      const onCard = active === links.current.civilatum || active === links.current.streamer

      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || performance.now() < opensAt) {
        // A focused link can activate on Enter even when the game shortcuts are gated.
        if (onCard && e.key === 'Enter') e.preventDefault()
        return
      }

      // While New run asks, Enter starts over and Escape keeps the run.
      if (askingRef.current) {
        if (e.key === 'Enter') {
          e.preventDefault()
          startOver()
        } else if (e.key === 'Escape') setAsking(false)
        return
      }

      if (e.key === 'Enter') {
        if (onCard) return
        e.preventDefault()
        links.current[pickedRef.current]?.click()
        return
      }

      if ((e.key === 'n' || e.key === 'N') && run) {
        e.preventDefault()
        pick('streamer')
        setAsking(true)
        return
      }

      // With two cards, a clamped step in either direction always lands on that side.
      let next: GameId
      if (e.key === '1' || e.key === 'ArrowLeft') next = 'civilatum'
      else if (e.key === '2' || e.key === 'ArrowRight') next = 'streamer'
      else return

      e.preventDefault()
      pick(next)
      links.current[next]?.focus()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pick, run, startOver])

  return (
    <main className="front">
      <span className="spot civ" aria-hidden="true" />
      <span className="spot sm" aria-hidden="true" />
      <h1 className="legends">Legends of Vibe Coding</h1>
      <nav className="cards" aria-label="Games">
        {CARDS.map((card) => {
          const nameId = `${cardIdPrefix}-${card.id}-name`
          const typeId = `${cardIdPrefix}-${card.id}-type`
          const pitchId = `${cardIdPrefix}-${card.id}-pitch`

          return (
            <div key={card.id} className="legend-slot">
              <a
                ref={(link) => { links.current[card.id] = link }}
                className={`legend ${card.style}-card`}
                data-picked={picked === card.id ? 'true' : undefined}
                href={gameHref(card.id)}
                aria-labelledby={nameId}
                aria-describedby={`${typeId} ${pitchId}`}
                onPointerEnter={(e) => {
                  pick(card.id)
                  const active = document.activeElement
                  if (active === links.current.civilatum || active === links.current.streamer) {
                    e.currentTarget.focus({ preventScroll: true })
                  }
                }}
                onFocus={() => pick(card.id)}
                onClick={() => rememberPick(card.id)}
              >
                <div className="lc-inner">
                  <header id={nameId} className={`lc-name ${card.style}-name`}>{card.name}</header>
                  {card.id === 'civilatum' ? (
                    <div className="lc-art civ-art"><img className="civ-map" src={mapUrl} alt="" /></div>
                  ) : <MiniDesk />}
                  <p id={typeId} className="lc-type">{card.who}</p>
                  <p id={pitchId} className="lc-line">{card.pitch}</p>
                  <div className="lc-foot">
                    {card.id === 'streamer' &&
                      (run ? (
                        <span className="lc-best lc-continue">
                          Continue <b>day {run.day}</b>
                        </span>
                      ) : (
                        <span className="lc-best lc-new">New</span>
                      ))}
                    {card.id === 'civilatum' && best !== undefined && (
                      <span className="lc-best">Best <b>{best} {best === 1 ? 'day' : 'days'}</b></span>
                    )}
                    <kbd className="lc-key">{card.key}</kbd>
                  </div>
                </div>
              </a>
              {card.id === 'streamer' && run && (
                <NewRun
                  day={run.day}
                  asking={asking}
                  onAsk={() => {
                    pick('streamer')
                    setAsking(true)
                  }}
                  onKeep={() => setAsking(false)}
                  onStartOver={startOver}
                />
              )}
            </div>
          )
        })}
      </nav>
      <div className="front-keys">
        <span><kbd>←</kbd><kbd>→</kbd> Choose</span>
        <span><kbd>↵</kbd> Play</span>
      </div>
      {/* No footer line: "we don't need the footer" (user, 2026-12-15). */}
    </main>
  )
}

export function boot(root: HTMLElement): void {
  document.title = 'Legends of Vibe Coding'
  createRoot(root).render(
    <StrictMode>
      <FrontScreen />
    </StrictMode>,
  )
}
