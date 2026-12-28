// The Oregon Trail Claude makes in the launch film: a small block world that is slightly wrong (a tree on its head, one
// wheel too big, a finish line somebody spelled in a hurry), and a trail that ends where the world does.
import type { ReactNode } from 'react'

/** Pixels per block, and where the world's far corner sits in the film's 1120 x 630. */
const K = 62
const LEFT = 478
const TOP = 180
const C = K * 0.866
const S = K * 0.5
type P3 = [x: number, y: number, z: number]
const at = ([x, y, z]: P3): [number, number] => [LEFT + (x - y) * C, TOP + (x + y) * S - z * K]
const poly = (...ps: P3[]): string => ps.map((p) => at(p).map((v) => v.toFixed(1)).join(',')).join(' ')

type Shades = [top: string, left: string, right: string]
const GRASS: Shades = ['#74cf5b', '#8a5f3c', '#6f4a2e']
const LEAF: Shades = ['#4fb04a', '#37913a', '#2b7a31']
const WOOD: Shades = ['#a4703f', '#8a5b31', '#6f4825']
const OX: Shades = ['#b5623a', '#97492a', '#7a381f']
const HORN: Shades = ['#fffaf0', '#f0e4cc', '#d8c8a8']
const POST: Shades = ['#ffffff', '#e9eef0', '#c7d0d4']

/** A box from its low corner. Only its top and the two sides that face the viewer are drawn. */
function Box({ from: [x, y, z], size: [w, d, h], c }: { from: P3; size: P3; c: Shades }) {
  const [X, Y, Z] = [x + w, y + d, z + h]
  return (
    <g strokeWidth="1" strokeLinejoin="round">
      <polygon points={poly([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z])} fill={c[1]} stroke={c[1]} />
      <polygon points={poly([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z])} fill={c[2]} stroke={c[2]} />
      <polygon points={poly([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z])} fill={c[0]} stroke={c[0]} />
    </g>
  )
}

function Tree({ x, y, upsideDown = false }: { x: number; y: number; upsideDown?: boolean }) {
  const trunk = <Box from={[x + 0.35, y + 0.35, upsideDown ? 1 : 0]} size={[0.3, 0.3, 0.75]} c={WOOD} />
  const leaves = <Box from={[x, y, upsideDown ? 0 : 0.7]} size={[1, 1, 1]} c={LEAF} />
  return upsideDown ? <>{leaves}{trunk}</> : <>{trunk}{leaves}</>
}

/** One piece of the world popping into being, `i` pieces after the first. */
const Pop = ({ i, children }: { i: number; children: ReactNode }) => (
  <g className="nm-pop" style={{ animationDelay: `${i * 0.085}s` }}>
    {children}
  </g>
)

function Wheel({ x, z, r }: { x: number; z: number; r: number }) {
  const [px, py] = at([x, 1, z])
  return (
    <g transform={`matrix(.866 .5 0 1 ${px} ${py})`}>
      <circle r={r * K} fill="#1b2023" />
      <g className="nm-wheel">
        <circle r={r * K * 0.5} fill="#dfe6e8" />
        <path d={`M${-r * K * 0.5} 0H${r * K * 0.5}`} stroke="#6b777c" strokeWidth="4" />
      </g>
    </g>
  )
}

/** The canvas over the wagon, end on: across the bed, and up. */
const HOOP: [y: number, z: number][] = [0, 1, 2, 3, 4, 5, 6].map((i) => {
  const a = (Math.PI * i) / 6
  return [0.5 - 0.5 * Math.cos(a), 0.72 + 0.62 * Math.sin(a)]
})
const CANVAS = ['#d9ceb4', '#efe6cf', '#fffaf0', '#fffdf6', '#f3ead4', '#e4d9bf']

/** The wagon and its one ox, its rear corner on the ground at (x, y) of whatever it is drawn in. */
export function Wagon({ x, y }: { x: number; y: number }) {
  const end = HOOP.map(([a, z]): P3 => [1.3, a, z])
  return (
    <g transform={`translate(${x} ${y}) scale(1.25) translate(${-LEFT} ${-TOP})`}>
      <Box from={[0, 0, 0.36]} size={[1.3, 1, 0.36]} c={WOOD} />
      <g strokeWidth="1" strokeLinejoin="round">
        {CANVAS.map((c, i) => {
          const [a, b] = [HOOP[i]!, HOOP[i + 1]!]
          return <polygon key={c} points={poly([0, a[0], a[1]], [1.3, a[0], a[1]], [1.3, b[0], b[1]], [0, b[0], b[1]])} fill={c} stroke={c} />
        })}
        <polygon points={poly(...end)} fill="#c9b894" />
        <polygon points={poly(...HOOP.map(([a, z]): P3 => [1.3, 0.5 + (a - 0.5) * 0.74, 0.72 + (z - 0.72) * 0.74]))} fill="#4b3a2a" />
      </g>
      <Box from={[1.3, 0.46, 0.42]} size={[0.5, 0.08, 0.08]} c={WOOD} />
      {[1.78, 2.2].map((x0) => (
        <g key={x0}>
          <Box from={[x0, 0.28, 0]} size={[0.14, 0.14, 0.3]} c={OX} />
          <Box from={[x0, 0.6, 0]} size={[0.14, 0.14, 0.3]} c={OX} />
        </g>
      ))}
      <Box from={[1.72, 0.24, 0.28]} size={[0.68, 0.54, 0.46]} c={OX} />
      <Box from={[2.36, 0.2, 0.86]} size={[0.1, 0.1, 0.2]} c={HORN} />
      <Box from={[2.36, 0.3, 0.46]} size={[0.32, 0.42, 0.4]} c={OX} />
      <Box from={[2.36, 0.72, 0.86]} size={[0.1, 0.1, 0.2]} c={HORN} />
      {[0.38, 0.58].map((y0) => (
        <polygon key={y0} points={poly([2.68, y0, 0.66], [2.68, y0 + 0.07, 0.66], [2.68, y0 + 0.07, 0.75], [2.68, y0, 0.75])} fill="#1b2023" />
      ))}
      <Wheel x={0.4} z={0.42} r={0.42} />
      <Wheel x={1.1} z={0.2} r={0.2} />
    </g>
  )
}

export function WagonGame({ driving, dropped, won }: { driving: boolean; dropped: boolean; won: boolean }) {
  const [cx, cy] = at([0.3, 2.1, 0])
  const [bx, by] = at([7.25, 3.72, 2.02])
  return (
    <svg className="nm-game" viewBox="0 0 1120 630" aria-hidden>
      <ellipse className="nm-pop" cx="560" cy="592" rx="330" ry="34" fill="#5d4a2c" opacity=".16" />
      <Pop i={0}>
        <Box from={[0, 0, -0.6]} size={[8, 4.9, 0.6]} c={GRASS} />
      </Pop>
      <Pop i={1}>
        <polygon points={poly([0, 1.9, 0], [8, 1.9, 0], [8, 3.6, 0], [0, 3.6, 0])} fill="#b98a4e" />
        {[2.25, 3.05].map((y) => (
          <polygon key={y} points={poly([0, y, 0], [8, y, 0], [8, y + 0.16, 0], [0, y + 0.16, 0])} fill="#9a6e39" />
        ))}
      </Pop>
      <Pop i={2}><Tree x={0.7} y={0.75} /></Pop>
      <Pop i={4}><Tree x={2.9} y={0.75} upsideDown /></Pop>
      <Pop i={3}><Tree x={5} y={0.75} /></Pop>
      <Pop i={6}>
        <Box from={[7.05, 1.6, 0]} size={[0.2, 0.2, 2.1]} c={POST} />
      </Pop>
      <Pop i={5}>
        <g className={driving ? 'nm-drive' : ''}>
          <g className={dropped ? 'nm-drop' : ''}>
            <Wagon x={cx} y={cy} />
          </g>
        </g>
      </Pop>
      <Pop i={6}>
        <Box from={[7.05, 3.62, 0]} size={[0.2, 0.2, 2.1]} c={POST} />
        <polygon
          points={poly([7.25, 1.6, 1.4], [7.25, 3.82, 1.4], [7.25, 3.82, 2.1], [7.25, 1.6, 2.1])}
          fill="#17191c"
        />
        <text className="nm-finish" transform={`matrix(.866 -.5 0 1 ${bx} ${by})`} x="3" y="30">
          FINSH
        </text>
      </Pop>
      <Pop i={7}>
        <Box from={[1.1, 4, 0]} size={[0.8, 0.6, 0.45]} c={LEAF} />
        <Box from={[4.7, 3.95, 0]} size={[0.6, 0.6, 0.35]} c={LEAF} />
      </Pop>
      {driving && (
        <text className="nm-hud nm-pop" x="52" y="575">
          SPEED: YES
        </text>
      )}
      {won && (
        <text className="nm-win nm-pop" x="560" y="372" textAnchor="middle">
          YOU WIN!
        </text>
      )}
    </svg>
  )
}
