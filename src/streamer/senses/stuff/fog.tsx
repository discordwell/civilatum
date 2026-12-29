import { blend, n } from '../vtuber/kit'
import { ease, move, ring, size, swell, turn } from './motion'
import type { Thing } from './types'

const INK = '#151122'

export const fog: Thing = {
  id: 'fog',
  paint({ t, live, act }) {
    const a = act?.age ?? 0
    const cough = act?.kind === 'cough' ? 1 : 0
    const blow = act?.kind === 'blow' ? 1 : 0
    const clear = cough * (swell(0, 0.21, a, 0.09) + swell(0.2, 0.4, a, 0.09))
    const hop = cough * Math.sin(Math.PI * ease(0.32, 0.7, a))
    const puff = blow * swell(0, 3.05, a, 0.45)
    const strain = blow * (ease(0.38, 0.65, a) - ease(2.48, 2.94, a))
    const spent = blow * swell(2.72, 3.5, a, 0.25)
    const shake = cough * ring(a - 0.38, 7, 0.68) + strain * Math.sin(a * 37) * 0.22
    const shock = blow * ring(a - 2.89, 4, 0.6) + cough * ring(a - 0.67, 5, 0.4)
    const hot = Math.max(hop, strain, puff * 0.75, clear * 0.5)
    const think = 1.75 * t * live
    const tilt = -10 * strain - 4 * hop + shake * 2 - Math.abs(shock) * 6
    const tall = 1 - 0.18 * clear + 0.21 * puff - 0.17 * strain - 0.3 * spent - 0.15 * shock
    return {
      case: { transform: move(0, -5 * hop) + turn(tilt, -20, 0) + size(1 + puff * 0.075, tall) },
      nozzle: { transform: move(10, -13) + turn(-27 + 22 * shake + 24 * spent + 8 * strain + clear * 9) },
      lens: { fill: blend('#a21038', '#ff3323', hot) },
      glow: { opacity: n(hot * 0.4) },
      light: {
        transform: move(Math.sin(think) * (1 - hot) * 3, Math.cos(think) * (1 - hot) * 3)
          + size(1 + hot * 0.65, 1 - clear * 0.6 + hot * 0.5),
        fill: blend('#ff4a4e', '#fffbaa', hot),
      },
    }
  },
  Drawing({ id, url }) {
    return (
      <g data-part="case" stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <defs>
          <linearGradient id={id('case')} x2="0" y2="1">
            <stop stopColor="#57576a" />
            <stop offset="1" stopColor="#242235" />
          </linearGradient>
          <radialGradient id={id('glow')}>
            <stop stopColor="#ff8042" />
            <stop offset="1" stopColor="#ff0018" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M-18-6v3.8h6v-3.8M5-6v3.8h6v-3.8" fill="none" />
        <path d="M-15-19V-28H2V-19" fill="none" />
        <g data-part="nozzle">
          <path d="M0-4L13-6V6L0 4Z" fill="#a49db6" />
          <path d="M14-6V6" strokeWidth="6" />
        </g>
        <rect x="-23" y="-23" width="39" height="18" rx="4" fill={url('case')} />
        <path d="M-17-16v5M-10-16v5" />
        <g transform="translate(4 -14)" stroke="none">
          <circle data-part="lens" r="7.5" stroke={INK} strokeWidth="3" />
          <circle data-part="glow" r="14" fill={url('glow')} />
          <circle data-part="light" r="3.4" />
        </g>
      </g>
    )
  },
}
