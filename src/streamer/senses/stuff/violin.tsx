// Even the smallest violin has a first chair.
import { clamp, mix, n } from '../vtuber/kit'
import { ease, jerk, move, ring, size, swell, turn } from './motion'
import type { Thing } from './types'

const INK = '#1a172e'

export const violin: Thing = {
  id: 'violin',
  paint({ t, live, look, act }) {
    const time = t * live
    const a = act?.age ?? 0
    const p = act?.power ?? 0
    const long = p < 0.35
    const lasts = 1.4 + p * 5
    const play = act?.kind === 'play' ? swell(0, lasts, a, 0.18) : 0
    const bow = act?.kind === 'bow' ? swell(0.04, 1.2, a, 0.41) : 0
    const grand = p > 0.7 ? play : 0
    const sigh = Math.sin(a * 3.6) * play
    const lean = grand * (0.78 + 0.22 * Math.cos(a * 4))
    const rise = play * (1 + 0.19 * ring(a - 0.18, 4, 0.65))
    const stroke = long ? -Math.cos(Math.PI * clamp(a / lasts, 0, 1)) : Math.sin(a * (5 + 3 * p))
    const down = 12 * bow + 0.6 * Math.sin(time * 2)
    const sway = (long ? 2 : 5) * sigh - 12 * lean + 12 * bow
    const chin = (long ? 10 : -7) * play - lean * 14 + 42 * bow + 3 * sigh
    const shut = Math.max(play, bow, swell(2, 2.24, time % 4.1, 0.09))
    const mourn = long ? 0 : play
    const bored = jerk(time, 2, 4) * live
    const bowHand = mix(-14, 5 + stroke * 7, rise)
    const tear = ease(0.52, 1.38, a)
    const note = (delay: number) => {
      const u = (a + delay) % 1.18 / 1.18
      const drop = u * u
      return {
        transform: move(18 + 3 * Math.sin(6 * u), -50 + 42 * drop) + turn(17 * Math.sin(8 * u)),
        opacity: n(grand * swell(0, 1, u)),
      }
    }
    return {
      coat: { transform: move(0, bow * 4) + turn(sway, -3, -24) },
      head: { transform: move(-3 + 5 * bow, -48 + down + (long ? 2 * play : 0)) + turn(chin) },
      feelers: { transform: turn(4 * Math.sin(time * 2.6) + 9 * sigh - 18 * bow) + size(1, 1 - 0.24 * lean) },
      eyes: { transform: size(1, 1 - shut) },
      pupil: { transform: move(2 * look[0] + bored - 0.4, 1 - 2 * look[1]) },
      closed: { opacity: n(shut) },
      frown: { d: 'M-4 8Q1 ' + n(8 - 5 * mourn) + ' 5 8' },
      fiddle: { transform: move(0, -25 - 6 * rise + down * 0.4) + turn(56 - 67 * rise + 5 * sigh - 23 * bow) },
      stick: { transform: move(bowHand, -20 - 9 * rise - 5 * stroke * play) + turn(-42 + rise * 96 + 7 * sigh) },
      tear: {
        transform: move(-13 - 9 * Math.sin(tear * 2.4), -44 - 13 * Math.sin(tear * Math.PI) + 34 * tear ** 2)
          + turn(-40 + tear * 70),
        opacity: n(grand * swell(0, 1, tear)),
      },
      note1: note(0),
      note2: note(0.56),
    }
  },
  Drawing({ id, url }) {
    return (
      <g stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id={id('green')} x2="0" y2="1">
            <stop stopColor="#bafb5b" />
            <stop offset="1" stopColor="#48c76c" />
          </linearGradient>
          <linearGradient id={id('maple')} x2="0" y2="1">
            <stop stopColor="#ffca55" />
            <stop offset="1" stopColor="#e04a2a" />
          </linearGradient>
        </defs>
        <path d="M-5-20L-13-27L-8-3H-3M1-20L10-23L7-3H14" fill="none" strokeWidth="5" />
        <g data-part="coat">
          <path d="M-10-31L-21-11L-14-15L-15-9Q1-13 6-23L4-39Z" fill="#393652" />
          <path d="M-12-36L-2-19L6-36Z" fill="#fff" />
          <path d="M-9-38L3-30V-38L-9-30Z" fill="#ff3861" strokeWidth="2" />
          <g data-part="head">
            <g data-part="feelers" fill={INK}>
              <path d="M-5-9Q-8-22-16-20M4-8Q7-21 13-21" fill="none" />
              <circle cx="-16" cy="-20" r="1.4" />
              <circle cx="13" cy="-21" r="1.4" />
            </g>
            <ellipse rx="16" ry="13" fill={url('green')} strokeWidth="4" />
            <g data-part="eyes">
              {[-6, 7].map((x) => (
                <g key={x} transform={move(x, 0)}>
                  <path d="M-6-3H6C7 8-7 8-6-3Z" fill="#fff" strokeWidth="2.4" />
                  <circle data-part="pupil" r="2.5" fill={INK} stroke="none" />
                </g>
              ))}
            </g>
            <path data-part="closed" d="M-12-2Q-8 3-4-2M3-2Q7 3 11-2" fill="none" />
            <path data-part="frown" fill="none" strokeWidth="2.6" />
          </g>
        </g>
        <g data-part="fiddle">
          <path d="M6-4L23-3V1L6 2Z" fill={INK} />
          <path d="M-10 0C-10-8-4-9 1-5Q4-4 7-6C15-9 15 9 7 6Q4 4 1 5C-4 9-10 8-10 0Z" fill={url('maple')} />
          <path d="M-5 0H17" stroke="#78241a" strokeWidth="2.5" />
          <circle cx="21" r="3" fill="#ffab48" />
          <circle cx="14" cy="4" r="3.4" fill="#8ce667" />
        </g>
        <g data-part="stick">
          <path d="M-14 0Q0-5 15 0Z" fill="#fff2bc" strokeWidth="3" />
          <circle cx="-8" cy="1" r="3.8" fill="#8ce667" />
        </g>
        <path data-part="tear" d="M0-6Q8 4 0 6Q-8 4 0-6Z" fill="#70deff" stroke="#fff" strokeWidth="2" />
        {['note1', 'note2'].map((name) => (
          <g key={name} data-part={name} fill={INK} strokeWidth="2.7">
            <path d="M0 0V-9L4-6" fill="none" />
            <ellipse cx="-2.5" rx="2.5" ry="2" />
          </g>
        ))}
      </g>
    )
  },
}
