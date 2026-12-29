import { mix, n, n2 } from '../vtuber/kit'
import { ease, move, size } from './motion'
import type { Thing } from './types'

const INK = '#281a3c'

export const hat: Thing = {
  id: 'hat',
  paint({ t, live, interest, turns }) {
    const spin = turns * Math.PI * 2
    const fast = ease(0.8, 0.91, interest)
    const limp = 1 - ease(0.09, 0.2, interest)
    const flick = live * Math.sin(t * 27)
    const lift = fast * (9 + 0.9 * flick)
    const corner = n(-2.5 - lift * 1.4)
    const cuff = 'M-58 ' + corner + 'Q-61 ' + n(-8 - lift) + ' -54 ' + n(-15 - lift)
      + 'Q0 ' + n(-30 + lift) + ' 54 ' + n(-15 - lift) + 'Q61 ' + n(-8 - lift) + ' 58 ' + corner
      + 'Q0 ' + n(-4 + lift * 1.4) + ' -58 ' + corner + 'Z'
    // A blade seen nearly end on goes behind the button. When it gives up it folds over the crown.
    const x = mix(Math.cos(spin), 0.88, limp)
    const y = 0.08 * Math.sin(spin)
    const blade = (dir: number) => ({
      transform: 'matrix(' + [x * dir, dir * y + 0.42 * limp, 0, 0.66 + Math.abs(x) * 0.22, 0, -50].map(n2).join(' ') + ')',
    })
    return {
      cuff: { d: cuff },
      red: blade(1),
      yellow: blade(-1),
      blades: { opacity: n(1 - 0.85 * fast) },
      blur: { transform: move(0, -50) + size(1, 0.97 + flick * 0.08), opacity: n(fast * 0.87) },
      crown: { transform: size(1, 1 + live * Math.sin(3 * t) * 0.009) },
    }
  },
  Drawing({ id, url }) {
    const blade = 'M0 0C17-2 28-10 38-6C48-2 42 6 33 6Q17 5 0 0Z'
    return (
      <g stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id={id('blue')} x2="0" y2="1">
            <stop stopColor="#51efff" />
            <stop offset="1" stopColor="#1987fb" />
          </linearGradient>
        </defs>
        <g data-part="crown">
          <path d="M-51-16C-51-47 51-47 51-16Z" fill="#31d879" />
          <path d="M-51-16Q-45-39 0-41Q-23-33-21-16Z" fill="#ff4254" />
          <path d="M-22-10Q-21-38 0-41Q20-38 22-10Z" fill="#ffde26" />
          <path d="M20-14Q16-37 0-41Q46-36 51-16Z" fill="#50ef58" />
          <path d="M-40-25l6-5M-16-29l4-5" stroke="#fff" strokeOpacity=".8" />
          <path data-part="cuff" fill={url('blue')} />
          <path d="M-13-15v2M-4-16v2M5-16v2M14-15v2" stroke="#1275d8" />
        </g>
        <path d="M0-41V-53" strokeWidth="6" />
        <g data-part="blades">
          <path data-part="yellow" d={blade} fill="#ffda29" />
          <path data-part="red" d={blade} fill="#ff4358" />
        </g>
        <g data-part="blur" strokeWidth="3">
          <ellipse rx="48" ry="8" fill="#ffb844" />
          <path d="M-44 0Q-31-9 37-4M43 1Q36 7-24 5" fill="none" stroke="#fff8b7" strokeWidth="4" />
        </g>
        <circle cy="-50" r="7" fill="#ff5261" />
      </g>
    )
  },
}
