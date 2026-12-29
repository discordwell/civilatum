// "Your computer will restart to install updates": over whatever is on the stream, a little larger each time it comes back, with a
// little less of a button to say Later with. Then ten seconds of a circle, which is all there is on the stream.
import type { CSSProperties } from 'react'
import type { Scene } from '../../../sim/systems/happening/types'
import { handsOnGame } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { useGrid } from '../../desk/grid'
import type { Grid } from '../../desk/grid'
import { roomIn, slots, steers } from '../../desk/stream'
import { altCap } from '../../KeyCap'
import { act } from '../../store'

const WORDS: Record<string, string> = {
  dialog4: 'It is Later.',
  back: 'Your computer is up to date.',
  more: '1 new update is available.',
}

/** What it says of itself, a second and a half each, and how far it is. */
const INSTALLS: readonly (readonly [text: string, done: number])[] = [
  ['Restarting', 0],
  ['Installing update 1 of 1', 12],
  ['Installing update 1 of 1', 71],
  ['Do not turn off your stream', 98],
  ['Installing update 2 of 1', 4],
  ['Nearly there', 99],
  ['Nearly there', 99],
  ['It was a big one', 100],
]

function Circle({ t }: { t: number }) {
  const [text, done] = INSTALLS[Math.min(INSTALLS.length - 1, Math.floor(t / 1.35))]!
  return (
    <div className="sm-circle" data-look="circle">
      <span className="dots">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} style={{ '--i': i } as CSSProperties} />
        ))}
      </span>
      <b>{text}</b>
      <small>{done}%</small>
    </div>
  )
}

/** From Gamblor's middle to the far side of the arrow beside him, in heights of the stream, and what the window keeps clear of it and of the edge, in widths. */
const GAMBLOR = 0.24
const CLEAR = 0.015

/** With his hands at the machine it hangs beside Gamblor: his face is the game there, as what he aims with is in a match. */
function besideGamblor(s: GameState, g: Grid): CSSProperties | undefined {
  const slot = slots(s, g).find((x) => x.pane === 'gacha')
  if (!slot || steers(s)) return undefined
  const { left, right } = roomIn(s, slot, g)
  const middle = slot.x + (left + slot.w - right) / 2
  const edge = CLEAR * g.sw
  const most = Math.max(middle, g.sw - middle) - GAMBLOR * g.sh - 2 * edge
  const at: CSSProperties = middle > g.sw / 2 ? { left: edge } : { left: 'auto', right: edge }
  return { ...at, translate: 'none', '--most': `${most}px` } as CSSProperties
}

export function Restart({ s, scene }: { s: GameState; scene: Scene }) {
  const g = useGrid()
  const { look, ask } = scene
  if (look === '') return null
  if (look === 'circle') return <Circle t={scene.t - scene.lookAt} />
  const times = Number(/^dialog(\d)/.exec(look)?.[1] ?? 1)
  const left = ask?.until ? Math.max(0, Math.ceil(ask.until - scene.t)) : null
  const key = s.desk.focus === 'chat' ? ['1', '2'] : [handsOnGame(s) ? 'T' : altCap('Y'), null]
  return (
    <div className={`sm-restart n${times}${look === 'back' || look === 'more' ? ' done' : ''}${s.desk.faceFills ? ' aside' : ''}`} key={look} style={besideGamblor(s, g)} role="alertdialog" data-look={look} data-keeps-keys>
      <header>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.4h-4.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Your computer
        {left !== null && <strong>0:{String(left).padStart(2, '0')}</strong>}
      </header>
      <p>{ask?.text ?? WORDS[look] ?? 'Your computer will restart to install updates.'}</p>
      {ask && (
        <footer>
          {ask.choices.map((c, i) => (
            <button
              key={c.id}
              className={i === 0 ? 'later' : 'now'}
              onPointerDown={(e) => {
                e.preventDefault()
                act({ type: 'happening/answer', id: ask.id, option: i })
              }}
            >
              {i === 0 ? 'Later' : 'Now'}
              {key[i] && <kbd className="sm-cap">{key[i]}</kbd>}
            </button>
          ))}
        </footer>
      )}
    </div>
  )
}
