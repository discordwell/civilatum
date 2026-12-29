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
    const down = 16 * bow + 0.7 * Math.sin(time * 2)
    const sway = (long ? 2 : 5) * sigh - 12 * lean + 12 * bow
    const chin = (long ? 10 : -6) * play - lean * 15 + 54 * bow + 4 * sigh
    const shut = Math.max(play, bow, swell(2, 2.24, time % 4.1, 0.09))
    const mourn = long ? 0 : play
    const bored = jerk(time, 2, 4) * live
    // Slide the bow through one point on the strings, frog first. His hand goes with it.
    const draw = ease(0.5, 1, rise) * (9 * stroke - 1)
    const bowX = mix(-14, 4, ease(0, 0.7, rise))
    const bowY = mix(-19, -29, rise)
    const angle = mix(66, -51 + 6 * sigh, rise)
    const headX = -2 - 3.6 * lean + 1.2 * sigh + 7 * bow
    const flick = 5 * Math.sin(time * 2.6) + 7 * sigh
    const wilt = 0.92 - 0.14 * lean + 0.04 * Math.sin(time * 3)
    const headY = -49 + down + (long ? 2 * play : 0)
    const tear = ease(0.52, 1.38, a)
    const radians = angle * Math.PI / 180
    const note = (delay: number) => {
      const u = (a + delay) % 1.18 / 1.18
      const drop = u * u
      return {
        transform: move(17 + 2 * Math.sin(6 * u), -51 + 42 * drop) + turn(17 * Math.sin(8 * u)),
        opacity: n(grand * swell(0, 1, u)),
      }
    }
    return {
      coat: { transform: move(0, bow * 4) + turn(sway, -3, -24) },
      head: { transform: move(headX, headY) + turn(chin) },
      feelers: { transform: turn(flick - chin * 0.9) + size(1, wilt) },
      eyes: { transform: size(1, 1 - shut) },
      pupil: { transform: move(2 * look[0] + bored - 0.4, 1 - 2 * look[1]) },
      closed: { opacity: n(shut) },
      frown: { d: 'M-4 8Q1 ' + n(8 - 5 * mourn) + ' 5 8' },
      fiddle: { transform: move(0, -20 - 8 * rise) + turn(35 - 49 * rise + 3 * sigh - 16 * bow) },
      sleeve: {
        d: 'M-9-31Q-20-20 ' + n(bowX + (draw - 12) * Math.cos(radians)) + ' '
          + n(bowY + (draw - 12) * Math.sin(radians)),
      },
      stick: { transform: move(bowX, bowY) + turn(angle) + move(draw, 0) },
      tear: {
        transform: move(-12 - 9 * Math.sin(tear * 2.4), -47 - 14 * Math.sin(tear * Math.PI) + 34 * tear ** 2)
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
        <path d="M-6-20L-15-24L-10-3H-5M1-20L10-22L6-3H13" fill="none" strokeWidth="4.5" />
        <g data-part="coat">
          <path d="M-12-33L-20-10L-13-14L-14-8Q-4-10 5-21L7-39Z" fill="#464561" />
          <path d="M-11-37L-3-19L7-37Z" fill="#fff" strokeWidth="2" />
          <path d="M-10-38L4-30V-38L-10-30Z" fill="#ff3458" stroke="#a9203d" strokeWidth="2" />
        </g>
        <g data-part="head">
            <g data-part="feelers" fill={INK}>
              <path d="M-5-9Q-7-19-13-18M4-8Q7-19 12-18" fill="none" />
              <circle cx="-13" cy="-18" r="1.4" />
              <circle cx="12" cy="-18" r="1.4" />
            </g>
            <ellipse rx="16" ry="12" fill={url('green')} strokeWidth="4" />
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
        <path data-part="sleeve" fill="none" strokeWidth="5" />
        <g data-part="fiddle">
          <path d="M6 0H21" strokeWidth="5" />
          <path d="M-12 0C-12-10-5-11 0-6Q3-3 6-6C14-10 15 9 6 6Q3 3 0 6C-5 11-12 10-12 0Z"
            fill={url('maple')} />
          <path d="M-6 0H15" stroke="#963623" strokeWidth="2.6" />
          <circle cx="20" r="3" fill="#ffab48" />
          <circle cx="14" cy="4" r="3.2" fill="#9eef65" strokeWidth="2.5" />
        </g>
        <g data-part="stick">
          <path d="M-15 0Q0-3 14 0" strokeWidth="6" fill="none" />
          <path d="M-13 0L13 0" stroke="#ffedb3" strokeWidth="2.5" />
          <circle cx="-12" r="3.5" fill="#9eef65" strokeWidth="2.5" />
        </g>
        <path data-part="tear" d="M0-6Q8 4 0 6Q-8 4 0-6Z" fill="#70deff" stroke="#fff" strokeWidth="2" />
        {['note1', 'note2'].map((name) => (
          <g key={name} data-part={name} fill={INK} strokeWidth="2.7">
            <path d="M0 0V-9L4-6" fill="none" stroke="#fff" strokeWidth="4.5" />
            <path d="M0 0V-9L4-6" fill="none" />
            <ellipse cx="-2.5" rx="2.5" ry="2" />
          </g>
        ))}
      </g>
    )
  },
}
