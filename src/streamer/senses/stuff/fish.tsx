// He can fit into the castle, technically.
import { clamp, mix, n } from '../vtuber/kit'
import { ease, move, ring, size, swell, turn } from './motion'
import type { Thing } from './types'

const BOWL = 'M-25-59C-49-42-40-11-20-5Q0 0 20-5C40-11 49-42 25-59Z'
const INK = '#15223f'

export const fish: Thing = {
  id: 'fish',
  paint({ t, live, look: [lx, ly], act }) {
    const a = act?.age ?? 0
    const hides = act?.kind === 'hide'
    const out = act?.kind === 'out'
    const jump = act?.kind === 'jump' ? 1 : 0
    const hit = act?.kind === 'slosh' ? 1 : 0
    const inside = hides ? ease(0.06, 0.4, a) : out ? 1 - ease(0.32, 0.87, a) : 0
    const peep = out ? swell(0.02, 0.52, a, 0.14) : 0
    const idle = 1 - Math.max(inside, (jump + hit) * swell(0, hit ? 1.5 : 1.3, a))
    const time = t * live
    const memory = time % 6
    const stop = swell(3.9, 5, memory) * idle
    const blink = (swell(4.13, 4.35, memory, 0.08) + swell(4.51, 4.69, memory, 0.08)) * stop
    const pop = ring(memory - 4.69, 2.7, 1.1) * idle
    // Lose a second on each lap, hovering absolutely still. His pupils already have the new target.
    const swim = time - Math.floor(time / 6) - clamp(memory - 4, 0, 1)
    const lap = swim * Math.PI * 0.4
    const reach = live ? 0.6 - 0.4 * Math.cos(lap) : 1
    const x = mix(4 + 8 * Math.sin(lap), lx * 12 * reach, Math.abs(lx))
    const y = -35 - 2 * Math.sin(swim * 3) - 5 * ly * reach
    const yaw = mix(Math.cos(lap + 0.3), lx * Math.sin(lap + 0.3), Math.abs(lx))
    const face = clamp(yaw * 2.4, -1, 1)
    const dive = jump * swell(0, 0.26, a, 0.12)
    const air = clamp((a - 0.14) / 0.84, 0, 1)
    const leap = jump * 4 * air * (1 - air)
    const flip = jump * (360 * ease(0.14, 0.97, a) - 54 * swell(0.06, 0.5, a))
    const splash = jump * ring(a - 0.9, 2.9, 0.47)
    const spin = hit * ease(0, 1.46, a) * 4 * Math.PI
    const orbit = hit * swell(0, 1.5, a, 0.26)
    const toss = hit * ring(a, 2.4, 1.7)
    const wave = 19 * toss + 12 * splash + 7 * jump * ring(a - 0.17, 3, 0.6)
    const ripple = wave + 1.6 * Math.sin(time * 2)
    const surface = 'M-42 ' + n(-50 - ripple) + 'C-14 ' + n(-46 + 2 * ripple)
      + ' 14 ' + n(-54 - 2 * ripple) + ' 42 ' + n(-50 + ripple)
    const exit = out ? ring(a - 0.77, 2.7, 0.34) * (1 - ease(0.92, 1, a)) : 0
    const fx = mix(x * idle + orbit * 13 * Math.cos(spin) + leap * (air - 0.5) * 30 + 3 * exit, -11, inside)
    const height = mix(y, -34, 1 - idle) + 6 * dive - 66 * leap + 9 * splash + orbit * 9 * Math.sin(spin)
    const fy = mix(height, -16 - 3 * peep, inside)
    const angle = (5 * Math.sin(swim * 4) - 11 * ly) * idle + flip + 180 * spin / Math.PI + splash * 20
    const side = mix(face, 0.95, Math.max(inside, 1 - idle))
    const small = 1 - inside + 0.15 * peep
    const eyes = (1 - 0.43 * inside + 0.24 * pop + 0.2 * peep) * (1 - 0.08 * orbit)
    const bubble = ease(4.25, 5.33, memory)
    const fin = Math.sin(swim * 9) * (1 - stop) + Math.sin(a * 23) * (leap + orbit)
    const spray = (dir: number) => {
      const u = ease(0.85, 1.28, a)
      return {
        transform: move(3 + dir * (8 + u * 14), -49 - Math.sin(Math.PI * u) * (29 + 4 * dir))
          + turn(dir * (35 + u * 86)) + size(jump * swell(0, 1, u)),
      }
    }
    return {
      sprayL: spray(-1),
      sprayR: spray(1),
      bowl: { transform: turn(toss * 4, 0, -31) },
      water: { d: surface + 'V0H-42Z' },
      foam: { d: surface },
      stuck: { transform: move(-21, -16) + turn(10 * Math.sin(time * 7)) + size(inside * 0.85) },
      fish: { transform: move(fx, fy) + turn(angle) + size(1 - 0.14 * orbit, 1 - dive * 0.23) },
      scales: { transform: size(small) },
      tail: { transform: move(-12 * side, 0) + turn(fin * 14) + size(side * (0.84 + leap * 0.15), 1) },
      jaw: { transform: move(side * 6, 7.5) + size(1, 0.85 + stop * 0.43) },
      eyes: { transform: move(side * 5 * (1 - inside), -5 * (1 - inside)) + size(eyes, eyes * (1 - blink * 0.93)) },
      pupils: { transform: move(2.3 * lx + 1.1 * side * (1 - stop), -2 * ly - peep * 2) + size(1 - pop * 0.36) },
      bubble: {
        transform: move(x + 6 * face + 16 * Math.sin(1.7 * bubble), mix(y + 6, -51, bubble)),
        opacity: n(swell(4.25, 5.33, memory) * idle),
      },
    }
  },
  Drawing({ id, url }) {
    const tail = 'M1 0Q-8-11-13-9L-11 0L-13 9Q-8 11 1 0Z'
    return (
      <g stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <clipPath id={id('bowl')}><path d={BOWL} /></clipPath>
          <linearGradient id={id('blue')} x2="0" y2="1">
            <stop stopColor="#6ef7fd" />
            <stop offset="1" stopColor="#3475ce" />
          </linearGradient>
          <linearGradient id={id('gold')} x2="0" y2="1">
            <stop stopColor="#ffbe20" />
            <stop offset=".7" stopColor="#ff6b14" />
            <stop offset="1" stopColor="#ffcb59" />
          </linearGradient>
        </defs>
        <g data-part="bowl">
          <path d={BOWL} fill="#c6faff" />
          <g clipPath={url('bowl')}>
            <path data-part="water" fill={url('blue')} stroke="none" />
            <path data-part="foam" fill="none" stroke="#fff" />
            <path d="M-33-8Q-26-18-17-10Q-8-15 1-10Q10-17 19-11Q28-18 33-10V0H-33Z" fill="#b493eb" />
            <path data-part="stuck" d={tail} fill="#ff6626" />
            <path d="M-22-8V-27H-16V-23H-12V-27H-7V-23H-3V-27H2V-8Z" fill="#ffcf85" strokeWidth="3" />
            <path d="M-19-9V-15C-19-23-3-23-3-15V-9Z" fill="#423671" strokeWidth="2.5" />
            <path d="M-26-6h5m12 0h5m14-2h4" stroke="#ffe5b1" />
          </g>
          <path d={BOWL} fill="none" />
          <rect x="-30" y="-64" width="60" height="7" rx="3.5" fill="#9ceaf7" />
          <path d="M-32-35Q-32-42-27-47M30-28l-2 5" fill="none" stroke="white" />
        </g>
        <g data-part="fish">
          <g data-part="scales">
            <path data-part="tail" d={tail} fill="#ff632e" />
            <path d="M-12-6Q-11-20 4-14L7-7" fill="#ff6624" strokeWidth="3" />
            <ellipse rx="16" ry="13.5" fill={url('gold')} />
            <ellipse data-part="jaw" rx="3.2" ry="3.2" fill={INK} stroke="none" />
          </g>
          <g data-part="eyes">
            {[-7, 7].map((x) => (
              <g key={x} transform={move(x, 0)}>
                <ellipse rx="7.4" ry="8" fill="#fff" strokeWidth="3" />
                <circle data-part="pupils" r="2.9" fill={INK} stroke="none" />
              </g>
            ))}
          </g>
        </g>
        <g fill="#62edff" strokeWidth="2.5">
          <path data-part="sprayL" d="M0 6Q-8-6 0-6Q8-6 0 6Z" />
          <path data-part="sprayR" d="M0 6Q-8-6 0-6Q8-6 0 6Z" />
        </g>
        <circle data-part="bubble" r="4" stroke="#fff" strokeWidth="2.5" fill="#84f7ff" />
      </g>
    )
  },
}
