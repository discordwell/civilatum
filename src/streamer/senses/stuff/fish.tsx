// He can fit into the castle, technically.
import { clamp, mix, n } from '../vtuber/kit'
import { ease, move, ring, size, swell, turn } from './motion'
import type { Thing } from './types'

const BOWL = 'M-25-59C-49-42-40-11-20-5Q0 1 20-5C40-11 49-42 25-59Z'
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
    const lap = Math.sin(swim * Math.PI * 0.4)
    const reach = ease(0, 0.86, (swim * 0.4) % 1)
    const aim = live ? 0.25 + 0.75 * reach : 1
    const x = mix(lap * 10, lx * 15, Math.abs(lx) * aim)
    const y = -32 - 3 * Math.sin(swim * 3) - 6 * ly * aim
    const yaw = Math.cos(swim * Math.PI * 0.4 + 0.3)
    const face = clamp(yaw * 2.4 + lx * (1 - 2 * ease(0.76, 1, reach)), -1, 1)
    const dive = jump * swell(0, 0.26, a, 0.12)
    const air = clamp((a - 0.14) / 0.84, 0, 1)
    const leap = jump * 4 * air * (1 - air)
    const flip = jump * (360 * ease(0.14, 0.97, a) - 54 * swell(0.06, 0.5, a))
    const splash = jump * ring(a - 0.9, 2.9, 0.47)
    const spin = hit * ease(0, 1.46, a) * 4 * Math.PI
    const orbit = hit * swell(0, 1.5, a, 0.26)
    const toss = hit * ring(a, 2.4, 1.7)
    const wave = 19 * toss + 12 * splash + 7 * jump * ring(a - 0.17, 3, 0.6)
    const surface = 'M-42 ' + n(-50 - wave) + 'q21 ' + n(2 + wave * 2) + ' 42 0t42 0'
    const exit = out ? ring(a - 0.77, 2, 0.47) : 0
    const fx = mix(x * idle + orbit * 13 * Math.cos(spin) + leap * (air - 0.5) * 30 + 9 * exit, -11, inside)
    const fy = mix(y + 6 * dive - 73 * leap + 9 * splash + orbit * 10 * Math.sin(spin), -17 - 3 * peep, inside)
    const angle = (5 * Math.sin(swim * 4) - 11 * ly) * idle + flip + 180 * spin / Math.PI + splash * 20
    const side = mix(face, 0.85, Math.max(inside, 1 - idle))
    const small = 1 - inside + 0.15 * peep
    const eyes = (1 - 0.43 * inside + 0.24 * pop + 0.2 * peep) * (1 - 0.08 * orbit)
    const bubble = ease(4.25, 5.33, memory)
    const fin = Math.sin(swim * 9) * (1 - stop) + Math.sin(a * 23) * (leap + orbit)
    return {
      bowl: { transform: turn(toss * 4, 0, -31) },
      water: { d: surface + 'V0H-42Z' },
      foam: { d: surface },
      stuck: { transform: move(-21, -16) + turn(10 * Math.sin(time * 7)) + size(inside * 0.85) },
      fish: { transform: move(fx, fy) + turn(angle) + size(1 - 0.14 * orbit, 1 - dive * 0.23) },
      scales: { transform: size(small) },
      tail: { transform: move(-11 * side, 0) + turn(fin * 17) + size(side, 1) },
      jaw: { transform: move(side * 9, 6) + size(1, 1 + stop * 0.65) },
      eyes: { transform: move(side * 5 * (1 - inside), -4 * (1 - inside)) + size(eyes, eyes * (1 - blink * 0.93)) },
      pupils: { transform: move(2.7 * lx + 1.5 * side * (1 - stop), -2 * ly - peep * 2) + size(1 - pop * 0.36) },
      bubble: {
        transform: move(x + 9 * face + 3 * Math.sin(bubble * 8), mix(y + 4, -51, bubble)),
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
            <path d="M-22-8V-29H-16V-25H-12V-29H-7V-25H-3V-29H2V-8Z" fill="#ffcf85" strokeWidth="3" />
            <path d="M-19-9V-16C-19-25-3-25-3-16V-9Z" fill={INK} />
            <path d="M-26-6h5m12 0h5m14-2h4" stroke="#ffe5b1" />
          </g>
          <path d={BOWL} fill="none" />
          <rect x="-30" y="-64" width="60" height="7" rx="3.5" fill="#9ceaf7" />
          <path d="M-32-35Q-32-42-27-47M30-28l-2 5" fill="none" stroke="white" />
        </g>
        <g data-part="fish">
          <g data-part="scales">
            <path data-part="tail" d={tail} fill="#ff632e" />
            <path d="M-10-8Q-7-20 5-13L7-7" fill="#ff5920" />
            <ellipse rx="16" ry="13.5" fill={url('gold')} />
            <ellipse data-part="jaw" rx="3" ry="3" fill={INK} strokeWidth="1" />
          </g>
          <g data-part="eyes">
            {[-7, 7].map((x) => (
              <g key={x} transform={move(x, 0)}>
                <ellipse rx="7.5" ry="8.5" fill="#fff" strokeWidth="3" />
                <circle data-part="pupils" r="2.9" fill={INK} stroke="none" />
              </g>
            ))}
          </g>
        </g>
        <circle data-part="bubble" r="4" stroke="#fff" strokeWidth="2.5" fill="#84f7ff" />
      </g>
    )
  },
}
