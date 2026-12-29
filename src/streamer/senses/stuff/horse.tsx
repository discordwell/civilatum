// His hooves go first. Getting the rest of him to follow takes some doing.
import { n } from '../vtuber/kit'
import { ease, move, ring, size, swell, turn } from './motion'
import type { Thing } from './types'

const INK = '#382032'
const CREAM = '#ffe6a2'

export const horse: Thing = {
  id: 'horse',
  paint({ t, live, act }) {
    const time = t * live
    const a = act?.age ?? 0
    const walk = act?.kind === 'walk' ? ease(0, 0.14, a) : 0
    const step = a * 1.6
    const nod = walk * Math.sin(Math.PI * step - 0.6)
    const look = act?.kind === 'look' ? ease(0.08, 0.43, a) + 0.15 * ring(a - 0.43, 3, 0.6) : 0
    const jump = act?.kind === 'jump' ? 1 : 0
    const kick = jump * swell(0.14, 0.64, a, 0.16)
    const sit = jump * (swell(0, 0.25, a, 0.12) + swell(0.52, 0.8, a, 0.12))
    const breath = Math.sin(time * 2.3)
    const sink = 5 * sit - kick + walk * Math.cos(step * 2 * Math.PI) - 0.7 * breath
    const toss = kick * Math.cos((a - 0.25) * 9)
    const swish = Math.max(0, Math.sin(time * 1.3)) ** 8
    const chew = look * Math.sin(a * 8)
    const blink = (delay: number) => {
      const close = Math.max(swell(0.62, 0.86, (a - delay) % 3, 0.1) * look, swell(3.1, 3.36, time % 4.6, 0.1))
      return size(1, 1 - 0.88 * close)
    }
    // Four beats: near hind, near fore, far hind, far fore. Swing the toe clear, then plant it.
    function leg(x: number, beat: number) {
      const p = ((step + 4 - beat) % 4) / 4
      const air = ease(0.6, 1, p)
      const arc = Math.sin(air * Math.PI)
      const forward = 1 - 2 * ease(0, 0.6, p) + 2 * air
      const fly = jump * swell(beat % 2 ? 0.1 : 0.2, beat % 2 ? 0.58 : 0.67, a, 0.12)
      const angle = -walk * (forward * 18 - arc * 12) + (x < 0 ? 52 : -58) * fly
      const lift = arc * walk * 4 + 2 * fly
      return { transform: move(x, -2 - lift) + turn(angle, 0, -16) + size(1, 1 - sit * 0.18) }
    }
    return {
      nearHind: leg(-21, 0),
      nearFore: leg(13, 1),
      farHind: leg(-11, 2),
      farFore: leg(4, 3),
      body: { transform: move(0, sink) + turn(2 * nod - 3 * toss, -3, -26) },
      tail: { transform: turn(3 + 4 * nod + 9 * kick + swish * (6 + 5 * Math.sin(time * 14)), -22, -34) },
      head: { transform: move(18 - 4 * look, -40 + 1.6 * nod + 2 * sit) + turn(5 * nod - 10 * toss + 3 * chew) },
      ear: { transform: move(8 * look, 0) + turn(12 * swish * Math.sin(time * 24), 6, -12) },
      fringe: { transform: move(2 * look, -3 * look - 2 * kick + nod) + turn(-4 * nod + 8 * toss) },
      eye: { transform: move(4 - 12 * look, 1) + blink(0) },
      other: { transform: move(10 - 2 * look, 1) + size(look, 1) + blink(0.34) },
      nose: { transform: move(10 - 10 * look + chew, 11 + Math.abs(chew) * 1.6) },
      nostril: { opacity: n(Math.min(1, look)) },
    }
  },
  Drawing({ id, url }) {
    const leg = (name: string, coat: string) => (
      <g data-part={name}>
        <path d="M-5-19Q-6-12-4-4L4-3L5-19" fill={coat} />
        <path d="M-4-6H4L6 0H-4Z" fill={INK} />
      </g>
    )
    return (
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <defs>
          <linearGradient id={id('coat')} x2="0" y2="1">
            <stop stopColor="#ffb752" />
            <stop offset="1" stopColor="#d65a36" />
          </linearGradient>
          <linearGradient id={id('mane')} x2="0" y2="1">
            <stop stopColor="#fff9d5" />
            <stop offset="1" stopColor="#ffcd6e" />
          </linearGradient>
        </defs>
        {leg('farHind', '#a64332')}
        {leg('farFore', '#a64332')}
        {leg('nearHind', '#ee8040')}
        {leg('nearFore', '#ee8040')}
        <g data-part="body">
          <path data-part="tail" d="M-21-33C-35-38-38-27-38-11L-33-15L-31-9Q-30-24-21-24Z" fill={url('mane')} />
          <path d="M-27-26C-27-40-14-44-2-39L10-49Q26-46 20-23C14-2-28-4-27-26Z" fill={url('coat')} />
          <path d="M-21-31Q-19-35-13-35" fill="none" stroke="#ffda83" />
          <path d="M14-49Q1-51-6-28L1-32L1-24Q11-30 15-40Z" fill={CREAM} />
          <g data-part="head">
            <path data-part="ear" d="M3-10L10-21Q15-14 10-7Z" fill="#f08b42" />
            <path d="M-12-6Q-19-16-12-21L-5-13C10-19 15-7 15 6Q12 19 0 15Q-15 11-12-6Z" fill={url('coat')} />
            <g fill={INK} stroke="none">
              <ellipse data-part="eye" rx="2.6" ry="4.3" />
              <ellipse data-part="other" rx="2.6" ry="4.3" />
            </g>
            <g data-part="nose">
              <rect x="-11" y="-6" width="21" height="14" rx="7" fill="#ffcb98" />
              <path d="M5-1v1M-4 7h9" />
              <path data-part="nostril" d="M-5-1v1" />
            </g>
            <g data-part="fringe">
              <path d="M-14-9C-11-19 10-21 16-8L11-9Q12-3 9 2L4-4Q1 3-8 6L-6-1L-15 3Z" fill={url('mane')} />
              <path d="M-8-10Q-4-13 2-12" stroke="#fff" fill="none" />
            </g>
          </g>
        </g>
      </g>
    )
  },
}
