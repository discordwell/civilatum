import { mix, n, n2 } from '../vtuber/kit'
import { ease, move, size, swell } from './motion'
import type { Thing } from './types'

const GLASS = 'M-8-98H8L18-38L11-24H-11L-18-38Z'
const INK = '#281637'

interface Drop {
  x: number
  y: number
  rx: number
  ry: number
}

function wax({ x, y, rx, ry }: Drop) {
  return { cx: n(x), cy: n(y), rx: n(rx), ry: n(ry) }
}

// Draw the neck tangent to both drops. Pull the tangents in as the neck thins, until it pinches off.
// Work in the unit circle of each drop so that the join follows it even as it stretches.
function join(a: Drop, b: Drop): string {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const gap = Math.hypot(dx, dy)
  const reach = Math.hypot(a.rx * dx, a.ry * dy) + Math.hypot(b.rx * dx, b.ry * dy)
  const stretch = gap ** 2 / Math.max(1, reach)
  if (stretch > 1.45 || stretch < 0.27) return ''
  const pinch = ease(0.72, 1.45, stretch)
  const arc = mix(1.32, 0.13, pinch)
  function side(d: Drop, dir: number, sign: number) {
    const theta = Math.atan2(dir * dy / d.ry, dir * dx / d.rx) + sign * arc
    const x = d.x + d.rx * Math.cos(theta)
    const y = d.y + d.ry * Math.sin(theta)
    const pull = (0.48 + 0.34 * pinch) * Math.sin(arc) * sign
    const c = [n(x + pull * d.rx * Math.sin(theta)), n(y - pull * d.ry * Math.cos(theta))]
    return { p: [n(x), n(y)], c }
  }
  function edge(sign: number) {
    const l = side(sign === 1 ? a : b, sign, 1)
    const r = side(sign === 1 ? b : a, -sign, -1)
    return l.p + 'C' + l.c + ' ' + r.c + ' ' + r.p
  }
  return 'M' + edge(1) + 'L' + edge(-1) + 'Z'
}

export const lamp: Thing = {
  id: 'lamp',
  paint({ t, live, act }) {
    const time = live * t
    const a = act?.kind === 'glow' ? act.age : -1
    const heat = swell(0, 4, a, 0.84)
    const face = swell(0.47, 3.55, a, 0.94)
    const smile = swell(1.08, 2.95, a, 0.45)
    const wink = swell(1.92, 2.24, a, 0.13)
    const bob = smile * Math.sin(5 * a)
    const pool = { x: 0, y: -22, rx: 17, ry: 9 + 2 * Math.sin(time * 1.5) }
    const cap = { x: 0, y: -100, rx: 10, ry: 8 + 2 * Math.cos(time * 1.2) }
    // A drop slows against the glass, flattening as it arrives. Two different convection periods.
    function drop(phase: number, dir: number, r: number): Drop {
      const speed = Math.abs(Math.sin(phase))
      const x = dir * (3.7 + 2.1 * Math.sin(phase * 2)) + Math.cos(phase * 3)
      return {
        x: mix(x, dir * 5.8, face),
        y: mix(-61 + 31 * Math.cos(phase), -62 + bob, face),
        rx: mix(r - speed * 1.8, 4.4, face),
        ry: mix(r * (0.89 + speed * 0.6), 6 - (dir === 1 ? 5 * wink : 0), face),
      }
    }
    const l = drop(time * 0.84 + 1.1, -1, 8.6)
    const r = drop(time * 0.65 + 3.9, 1, 7)
    const bead = drop(time * 1.26 + 0.32, 1, 4.3)
    bead.y = mix(bead.y, -27, face)
    const neck = [
      join(l, pool), join(l, cap), join(r, pool), join(r, cap), join(bead, pool),
      join(bead, cap), join(l, bead), join(r, bead), face < 0.88 ? join(l, r) : '',
    ]
    return {
      left: wax(l),
      right: wax(r),
      bead: wax(bead),
      pool: wax(pool),
      cap: wax(cap),
      neck: { d: neck.join('') },
      heat: { opacity: n2(heat * (0.68 + 0.09 * Math.cos(a * 4))) },
      grin: { transform: move(0, -50 + bob) + size(smile) },
      pupilL: { transform: move(l.x, l.y) + size(smile) },
      pupilR: { transform: move(r.x, r.y) + size(smile * (1 - wink)) },
    }
  },
  Drawing({ id, url }) {
    return (
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <defs>
          <clipPath id={id('bottle')}><path d={GLASS} /></clipPath>
          <linearGradient id={id('brass')}>
            <stop stopColor="#da7426" />
            <stop offset=".33" stopColor="#ffed93" />
            <stop offset=".73" stopColor="#ffba39" />
            <stop offset="1" stopColor="#aa4a1e" />
          </linearGradient>
          <linearGradient id={id('wax')} x2="0" gradientUnits="userSpaceOnUse" y1="-94" y2="-26">
            <stop stopColor="#ff7431" />
            <stop offset=".52" stopColor="#ffb530" />
            <stop offset=".82" stopColor="#ff6325" />
            <stop offset="1" stopColor="#ffcb29" />
          </linearGradient>
        </defs>
        <g clipPath={url('bottle')} stroke="none">
          <path d={GLASS} fill="#6823bd" />
          <path d={GLASS} data-part="heat" fill="#fc37b6" />
          <g fill={url('wax')}>
            <path data-part="neck" />
            {['pool', 'cap', 'left', 'right', 'bead'].map((p) => <ellipse key={p} data-part={p} />)}
          </g>
          <path data-part="grin" d="M-6-2Q0 6 6-2" stroke="#ffbe3d" fill="none" />
          <circle data-part="pupilL" r="2.5" fill={INK} />
          <circle data-part="pupilR" r="2.5" fill={INK} />
          <path d="M-6-88L-8-75M-13-49L-14-40" stroke="#ffefe1" strokeOpacity=".7" />
        </g>
        <path d={GLASS} fill="none" />
        <path d="M-10-97L-8-110H8L10-97ZM-12-25H12L8-13L17-5V-2H-17V-5L-8-13Z" fill={url('brass')} />
        <path d="M-8-13H8" />
      </g>
    )
  },
}
