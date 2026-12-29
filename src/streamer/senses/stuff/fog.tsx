// The fog machine. The fog is for his own entrance: it swallows him where he sits, deeper for what is duller, and falls off him from
// the top, his hat first. It stays on his side of the stream, for the game beside him has buttons.
import { blend, n } from '../vtuber/kit'
import type { Painted } from '../vtuber/kit'
import { dice, ease, move, ring, size, swell, turn } from './motion'
import type { Thing } from './types'

const INK = '#151122'

interface Puff {
  x: number // from the machine's foot
  y: number
  r: number
  row: number // 0 is the lowest
}
/** Row over row round him, up to his brow; the machine itself stands free of them, at the left. */
const ROWS: readonly { y: number; at: readonly (readonly [x: number, r: number])[] }[] = [
  { y: -16, at: [[70, 42], [126, 48], [186, 46], [246, 50], [304, 46]] },
  { y: -76, at: [[2, 35], [48, 42], [102, 46], [166, 48], [230, 46], [288, 42]] },
  { y: -133, at: [[12, 38], [62, 44], [124, 48], [188, 46], [250, 44], [292, 34]] },
  { y: -188, at: [[32, 35], [84, 45], [146, 48], [208, 45], [258, 34]] },
  { y: -236, at: [[70, 32], [120, 40], [174, 39], [222, 31]] },
]
const ROUND_HIM: readonly Puff[] = ROWS.flatMap(({ y, at }, row) => at.map(([x, r]) => ({ x, y: y + 26 * dice(x, row) - 11, r: r * (0.86 + 0.3 * dice(x, row + 9)), row })))
/** Along the floor of a room, for as wide as one gets. */
const BESIDE: readonly Puff[] = [-206, -148, -92, -44, 360, 416, 474, 530].flatMap((x, i) => [
  { x, y: -8 - 10 * dice(i, 4), r: 50, row: 0 },
  { x: x + 24, y: -62 - 14 * dice(i, 5), r: 40, row: 1 },
])
const PUFFS = [...ROUND_HIM, ...BESIDE]
/** So many of them, the first, are there when he is cut out over a game. */
export const STAGE = ROUND_HIM.length
/** Where it comes out. */
const NOZZLE = { x: 30, y: -22 }
/** Seconds into it: the topmost begins to go, and each row under it so much later. */
const PARTS_AT = 1.75
const ROW_LATER = 0.27

/** How many rows deep he sits in it. */
const deep = (power: number): number => (power < 0.6 ? 2 : power < 0.8 ? 3 : ROWS.length)

/** Each puff shoots out of the machine to its place, a little too large, hangs there, and thins out upward. */
function bank(a: number, power: number, t: number): Painted {
  const rows = deep(power)
  const out: Painted = { bank: { display: 'inline' } }
  for (const [i, { x, y, r, row }] of PUFFS.entries()) {
    const born = 0.1 + Math.hypot(x - NOZZLE.x, y - NOZZLE.y) / 620
    const u = Math.min(1, Math.max(0, (a - born) / 0.42))
    const goes = PARTS_AT + (rows - 1 - row) * ROW_LATER + 0.3 * dice(i, 6) - 0.1
    const gone = ease(goes, goes + 0.42, a)
    const flies = ease(born - 0.08, born + 0.34, a)
    const grown = row < rows && u > 0 ? (1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2) * (1 - gone) : 0
    const over = x - 134
    out[`puff${i}`] = {
      transform:
        move(NOZZLE.x + (x - NOZZLE.x) * flies + over * 0.16 * gone + 3 * Math.sin(t * 1.6 + i * 2.1), NOZZLE.y + (y - NOZZLE.y) * flies - 26 * gone + 3 * Math.sin(t * 2 + i))
        + size(Math.max(0, grown) * r),
    }
  }
  return out
}

/** What it thinks of this one: three little ones, up and away. */
function sigh(a: number): Painted {
  const out: Painted = { bank: { display: 'inline' } }
  for (let i = 0; i < 3; i++) {
    const u = Math.min(1, Math.max(0, (a - 0.34 - i * 0.1) / 0.45))
    out[`puff${i}`] = { transform: move(NOZZLE.x + 4 + u * (30 + 12 * i), NOZZLE.y - u * (34 + 9 * i)) + size((11 + 3 * i) * Math.sin(Math.PI * u ** 0.7)) }
  }
  return out
}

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
      ...(blow * live > 0 ? bank(a, act!.power, t) : cough * live > 0 ? sigh(a) : { bank: { display: 'none' } }),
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
  Over({ id, url, room }) {
    const all = [...PUFFS.entries()].slice(0, room ? undefined : STAGE)
    return (
      <g data-part="bank" display="none">
        <defs>
          <linearGradient id={id('puff')} x2="0" y2="1">
            <stop offset=".1" stopColor="#fff" />
            <stop offset="1" stopColor="#c3cef2" />
          </linearGradient>
        </defs>
        {ROWS.map((_, i) => ROWS.length - 1 - i).map((row) => {
          const mine = all.filter(([, p]) => p.row === row)
          return (
            <g key={row}>
              {mine.map(([i, p]) => (
                <circle key={i} data-part={`puff${i}`} r={1 + 3.4 / p.r} fill="#6a6ca6" />
              ))}
              {mine.map(([i]) => (
                <circle key={i} data-part={`puff${i}`} r="1" fill={url('puff')} />
              ))}
            </g>
          )
        })}
      </g>
    )
  },
}
