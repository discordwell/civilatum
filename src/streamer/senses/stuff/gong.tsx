// Suspended from the crossbar. A particularly persuasive argument sends it right over the top.
import { mix, n } from '../vtuber/kit'
import { ease, jerk, move, ring, size, swell, turn } from './motion'
import type { Thing } from './types'

const INK = '#321829'

export const gong: Thing = {
  id: 'gong',
  paint({ t, live, act }) {
    const a = act?.kind === 'hit' ? act.age : -1
    const p = act?.power ?? 0
    const since = a - 0.22
    const lasts = 1 + 2 * p
    const wind = ease(0, 0.14, a) - ease(0.14, 0.22, a)
    const hit = swell(0.14, 0.43, a, 0.08)
    const bounce = ring(since, 3, 0.79)
    const check = swell(0.62, lasts + 0.47, a, 0.25)
    const force = 0.35 + p * 0.65
    const over = p > 0.7
    const loop = over ? ease(0, 0.76, since) : 0
    // Foreshorten about the horizontal bar. At the far side it passes behind the bar.
    const phase = loop * 2 * Math.PI
    const far = ease(0, 0.81, -Math.cos(phase))
    const swing = force * ring(since - (over ? 0.65 : 0), 1.85, lasts)
    const bend = force * ring(since, 8, lasts)
    const rattle = force * ring(since, 13, lasts)
    const depth = Math.cos(phase) * (1 - far * 0.7)
    const wide = 1 - 0.51 * far - 0.13 * Math.abs(swing) + 0.09 * bend
    const drift = 0.7 * live * Math.sin(t * 1.7)
    const x = 22 + wind * 4 - hit * 20 + bounce * 8 - check * 4
    const y = -24 - wind * 22 - hit * 9 + 4 * bounce - check * 5 + drift
    const glance = jerk(t * live, 1.6, 17) * live
    const blink = swell(0.14, 0.35, a, 0.06) || live * swell(3, 3.19, t % 4, 0.08)
    const wave = (delay: number) => {
      const u = ease(0, 0.49 + p * 0.48, since - delay)
      return { r: n(mix(6, 35, Math.sqrt(u))), opacity: n((1 - u) * ease(0, 0.1, u) * force) }
    }
    return {
      disc: {
        transform: move(-2, -64) + turn(14 * swing + 4 * rattle + drift) + size(wide, depth * (1 - 0.13 * swing)),
      },
      boss: { transform: move(-7 * bend, 2 * rattle) + size(1 + 0.21 * bend) },
      bar: { transform: move(0, 1.6 * rattle) },
      inner: wave(0.13),
      outer: wave(0),
      spring: { transform: move(23, -7) + turn(Math.atan2(x - 23, -7 - y) * 180 / Math.PI)
        + size(1, Math.hypot(x - 23, y + 7) / 25) },
      mallet: { transform: move(x, y) + turn(12 - wind * 44 + hit * 27 + bounce * 20 - check * 17) },
      eye: { transform: size(1, 1 - 0.93 * blink) },
      iris: { transform: move(-1 - 1.4 * check + glance * (1 - check), -0.8 - 1.2 * check) },
      brow: { transform: move(0, 3 * wind - 3 * check) + turn(-18 * wind + 27 * check) },
    }
  },
  Drawing({ id, url }) {
    const coil = 'M0 0L-4-5L4-10L-4-15L4-20L0-25'
    return (
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <defs>
          <linearGradient id={id('brass')} x2=".45" y2="1">
            <stop stopColor="#fffbc3" />
            <stop offset=".45" stopColor="#ffc943" />
            <stop offset="1" stopColor="#cc641b" />
          </linearGradient>
          <linearGradient id={id('red')} x2="0" y2="1">
            <stop stopColor="#ff6554" />
            <stop offset="1" stopColor="#ad1238" />
          </linearGradient>
        </defs>
        <path d="M-34-4V-70H-26V-4M25-4V-70H33V-4" fill="#b72a36" />
        <path d="M-36-2V-8H36V-2Z" fill={url('red')} />
        <g data-part="disc">
          <path d="M-13 0L-9 15M12 0L9 15" />
          <circle cy="29" r="24" fill={url('brass')} />
          <circle cy="29" r="17" fill="#ef9532" stroke="#a24416" />
          <path d="M-18 20Q-15 13-8 11" fill="none" stroke="#fffcd0" />
          <g data-part="boss">
            <circle cy="29" r="11" fill={url('brass')} />
            <path d="M-5 26l2-2" stroke="#fff" />
          </g>
        </g>
        <g data-part="bar">
          <path d="M-37-72Q0-66 37-72L34-61Q0-57-34-61Z" fill={url('red')} />
          <path d="M-28-67Q-9-64 7-65" stroke="#ffad70" fill="none" strokeWidth="3" />
        </g>
        <g fill="none" stroke="#fff7aa" strokeWidth="3">
          <circle data-part="outer" cx="-2" cy="-37" />
          <circle data-part="inner" cx="-2" cy="-37" />
        </g>
        <g data-part="spring" fill="none">
          <path d={coil} strokeWidth="7" />
          <path d={coil} stroke="#bbacc4" strokeWidth="3" />
        </g>
        <g data-part="mallet">
          <rect x="-11" y="-10" width="21" height="20" rx="6" fill={url('red')} />
          <g data-part="eye">
            <circle r="7" fill="#fff" strokeWidth="3" />
            <circle data-part="iris" r="3.1" fill={INK} stroke="none" />
          </g>
          <path data-part="brow" d="M-6-6L5-10" />
        </g>
      </g>
    )
  },
}
