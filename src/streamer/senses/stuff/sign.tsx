// His neon sign, at his feet: his name, and LIVE in red. The letters that are out stay, dark, where they were (ui/stuff/sign.ts
// says which). One flickers before it goes, and when it goes it spits.
import { n, n2 } from '../vtuber/kit'
import { dice, ease } from './motion'
import type { Thing } from './types'
import type { Painted } from '../vtuber/kit'

const LINE = '#140c24'
/** The longest name there is, and LIVE. */
const CELLS = 30
const WIDE = 318
const NAME = '#54f0ff'
const LIVE = '#ff4664'

export const sign: Thing = {
  id: 'sign',
  paint({ words, t, live, act }) {
    const chars = [...words].slice(0, CELLS)
    const cell = Math.min(17, WIDE / Math.max(1, chars.length))
    const size = Math.min(21, cell * 1.42)
    const from = -((chars.length - 1) * cell) / 2
    const going = act?.kind === 'out' ? act.age : null
    const out: Painted = {
      board: { width: n(chars.length * cell + 14), x: n(from - cell / 2 - 7) },
      wire: { d: `M${n(from - cell / 2 - 7)} -14h-9v18M${n(-from + cell / 2 + 7)} -14h9v18` },
    }
    // The one that goes next, or has just gone.
    const next = chars.findIndex((c, i) => c !== '_' && c !== ' ' && dice(i, chars.length) > 0.72)
    for (let i = 0; i < CELLS; i++) {
      const c = chars[i] ?? ' '
      const off = c === '_'
      const red = i >= chars.length - 4
      // Every tube hums, and one of them is not well.
      const hum = 0.93 + 0.07 * Math.sin(t * 50 + i)
      const ill = i === next && live && dice(Math.floor(t * 11), 5) > 0.62 && Math.sin(t * 0.9) > 0.3 ? 0.25 : 1
      const all = going !== null && going < 0.7 && live ? (dice(Math.floor(going * 26), i % 3) > 0.45 ? 1 : 0.15) : 1
      const lit = off ? 0 : hum * ill * all
      out[`c${i}`] = {
        text: off ? '' : c,
        x: n(from + i * cell),
        'font-size': n(size),
        fill: lit > 0.5 ? '#fff' : red ? '#7c2436' : '#1d6470',
        stroke: red ? LIVE : NAME,
        'stroke-opacity': n2(lit),
      }
      out[`d${i}`] = { x: n(from + i * cell - cell * 0.3), width: n(cell * 0.6), opacity: off ? '1' : '0' }
    }
    const spits = going !== null ? Math.max(0, 1 - Math.abs(going - 0.35) / 0.35) : 0
    out.spit = { transform: `translate(${n(from + Math.max(0, chars.indexOf('_')) * cell)} -14) scale(${n2(spits * 1.3)}) rotate(${n(t * 400)})`, opacity: n(spits) }
    out.whole = { transform: `rotate(${n2(going === null ? 0 : ease(0.2, 0.3, going) * Math.exp(-4 * Math.max(0, going - 0.3)) * Math.sin(going * 40) * 1.6)} -160 -20)` }
    return out
  },
  Drawing() {
    return (
      <>
        <path data-part="wire" fill="none" stroke={LINE} strokeWidth="4" />
        <rect data-part="board" y="-27" height="26" rx="8" fill="#241640" stroke={LINE} strokeWidth="4" />
        <g fontFamily="inherit" fontWeight="900" textAnchor="middle" strokeWidth="3.4" strokeLinejoin="round" style={{ paintOrder: 'stroke', fontStretch: '88%' }}>
          {Array.from({ length: CELLS }, (_, i) => (
            <text key={i} data-part={`c${i}`} y="-7" />
          ))}
        </g>
        {Array.from({ length: CELLS }, (_, i) => (
          <rect key={i} data-part={`d${i}`} y="-10" height="3" rx="1.5" fill="#4c3b70" />
        ))}
        <path data-part="spit" d="M0-13L3-4L12-6L5 1L9 10L0 5L-9 10L-5 1L-12-6L-3-4Z" fill="#fff3a0" stroke="#ff9d2e" strokeWidth="2" />
      </>
    )
  },
}
