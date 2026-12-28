// The launch film, on his monitor in the dark. It is calm and tasteful until somebody in it asks for what he
// is about to make himself: his first game is a wagon.
// What it says about the real company is true and neutral (a new Claude, and it writes code). No logo, no claim.
import { cue } from '../audio/engine'
import { isStill, useSteps } from './steps'
import { WagonGame } from './WagonGame'

const LINES = ["There's a new Claude.", 'It writes code.']
const ASK = 'make me oregon trail'
const WAITS = [0, 0.09, 0.07, 0.09, 0.12, 0.07, 0.08, 0.13, 0.07, 0.08, 0.06, 0.08, 0.06, 0.07, 0.13, 0.07, 0.08, 0.06, 0.08, 0.07]
const TYPE_FROM = 4.1
const KEYS = WAITS.map((_, i) => TYPE_FROM + WAITS.slice(0, i + 1).reduce((a, b) => a + b, 0))
const ENTER = KEYS[KEYS.length - 1]! + 0.45

/** What happens, and when, in seconds since the cut. The keys run between the prompt box and Enter. */
const FILM = [
  { at: 0.05, name: 'open' },
  { at: 0.35, name: 'line0' },
  { at: 2.15, name: 'line1' },
  { at: 3.65, name: 'box' },
  ...KEYS.map((at) => ({ at, name: 'key' })),
  { at: ENTER, name: 'sent' },
  { at: ENTER + 0.4, name: 'world' },
  { at: ENTER + 1.4, name: 'drive' },
  { at: ENTER + 3.1, name: 'drop' },
  { at: ENTER + 3.85, name: 'win' },
] as const
const TIMES = FILM.map((f) => f.at)

function sound(step: number): void {
  const { name } = FILM[step - 1]!
  if (name === 'open') cue('filmChord', { n: 0 })
  else if (name === 'line1') cue('filmChord', { n: 1 })
  else if (name === 'box') cue('filmChord', { n: 2 })
  else if (name === 'key' || name === 'sent') cue('keyTap', { v: name === 'sent' ? 1 : 0.4 })
  else if (name === 'world') cue('worldPop')
  else if (name === 'drop') cue('carFall')
  else if (name === 'win') cue('youWin')
}

export function LaunchFilm() {
  const { step } = useSteps(TIMES, sound)
  const on = (name: (typeof FILM)[number]['name']): boolean => FILM.findIndex((f) => f.name === name) < step
  const typed = FILM.slice(0, step).filter((f) => f.name === 'key').length
  const asked = typed > 0 && isStill() ? ASK : ASK.slice(0, typed)
  const line = on('box') ? null : on('line1') ? 1 : on('line0') ? 0 : null
  return (
    <div className="nm-shot nm-room">
      <div className="nm-push">
        <div className="nm-stand" />
        <div className="nm-monitor">
          <div className="nm-film">
            {/* Morning light through a window, and a plant moving in it. */}
            <svg className="nm-light" viewBox="0 0 1120 630" preserveAspectRatio="xMidYMid slice" aria-hidden>
              <g fill="#fffdf6" opacity=".85">
                <path d="M610 -60L820 -60L560 330L350 330ZM850 -60L1060 -60L800 330L590 330Z" />
                <path d="M330 360L540 360L290 735L80 735ZM570 360L780 360L530 735L320 735Z" />
              </g>
            </svg>
            <svg className="nm-plant" viewBox="0 0 1120 630" preserveAspectRatio="xMidYMid slice" aria-hidden>
              <g fill="#8d744d" opacity=".34">
                <path d="M1130 640C1000 520 930 380 905 190" fill="none" stroke="#8d744d" strokeWidth="9" />
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <g key={i} transform={`translate(${905 + i * i * 5.4} ${190 + i * 68}) rotate(${-14 + i * 4})`}>
                    <path d="M0 0C-50 -64 -140 -66 -190 -20C-130 14 -50 22 0 0Z" />
                    <path d="M0 0C40 -70 120 -92 180 -58C130 -8 60 16 0 0Z" />
                  </g>
                ))}
              </g>
            </svg>
            {line !== null && (
              <p key={line} className="nm-line">
                {LINES[line]}
              </p>
            )}
            {on('box') && (
              <div className={`nm-ask ${on('sent') ? 'sent' : ''}`}>
                <span>
                  {asked}
                  <i className={typed > 0 && !on('sent') ? 'busy' : ''} />
                </span>
                <b>
                  <svg viewBox="0 0 24 24" aria-hidden>
                    <path
                      d="M12 19V5M6 11L12 5L18 11"
                      fill="none"
                      stroke="#fff"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </b>
              </div>
            )}
            {on('world') && <WagonGame driving={on('drive')} dropped={on('drop')} won={on('win')} />}
          </div>
        </div>
      </div>
    </div>
  )
}
