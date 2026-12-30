import { Cap } from '../../hands'
import type { Car, Shot, State, World } from '../../types'
import { add } from '../../../deadwatch/ending/mesh'
import { him } from './huge'
import { mirrorAt, mirrored } from './light'
import { Said, Written } from './Said'
import { GREENS, standing, type Greens } from './green'
import type { Rules } from './state'

// What lies over the picture: the numbers nobody took out, the word beside his head, and the one key there is to know.

const CSS = `
.cg { position: absolute; inset: 0; pointer-events: none; overflow: hidden }
.cg-debug { position: absolute; left: 10px; top: 8px; margin: 0; font: 600 12px/1.35 'Martian Mono Variable', ui-monospace, monospace; letter-spacing: -0.02em; color: #fff;
  text-shadow: 0 1px 0 rgb(43 34 48 / 0.55), 0 0 2px rgb(43 34 48 / 0.5); padding: 4px 8px; background: rgba(24, 24, 32, 0.5); }
.cg-said { position: absolute; left: 0; top: 0; transform-origin: 0 70%; line-height: 1; will-change: transform }
.cg-said svg { display: block; height: 1em; overflow: visible }
.cg-said path { fill: none; stroke-linecap: round; stroke-linejoin: round }
.cg-paper { stroke: #fbf4e2; stroke-width: 3.1 }
.cg-pen { stroke: #2b2230; stroke-width: 1.05 }
.cg-said[data-kind=motor] .cg-pen, .cg-said[data-kind=brm] .cg-pen { stroke-width: 0.95 }
.cg-mirror { position: absolute; overflow: visible }
.cg-mirror > path { fill: #c99a68; fill-rule: evenodd; stroke: #2b2230; stroke-width: 2.4; stroke-linejoin: round }
.cg-mirror > rect { fill: #f2e3bd; opacity: 0.94 }
.cg-mirror svg { display: block; height: 1em; overflow: visible }
.cg-mirror div path { fill: none; stroke: #2b2230; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round }
.cg-mirror .cg-paper { display: none }
.cg-arrow { position: absolute; left: 50%; top: 3%; width: clamp(44px, 11cqw, 112px); height: auto; aspect-ratio: 1; transform: translateX(-50%); overflow: visible; stroke-linejoin: round; stroke-linecap: round; fill: none }
.cg-key { position: absolute; left: max(41%, var(--face-l, 0px) + 26%); bottom: max(7%, var(--floor, 0px) + 6px); width: 2.1em; height: 2.1em; display: grid; place-items: center; font: 800 clamp(15px, 3.6cqh, 24px)/1 'Archivo Variable', system-ui, sans-serif;
  color: #2b2230; background: #fbf4e2; border: 2px solid #2b2230; border-radius: 0.35em; box-shadow: 0 0.2em 0 #2b2230; animation: cg-press 1.1s ease-in-out infinite }
.cg-left { left: max(36%, var(--face-l, 0px) + 20%) }
.cg-right { left: max(45%, var(--face-l, 0px) + 32%); animation-delay: 0.55s }
@keyframes cg-press { 0%, 55%, 100% { translate: 0 0; box-shadow: 0 0.2em 0 #2b2230 } 70%, 85% { translate: 0 0.16em; box-shadow: 0 0.04em 0 #2b2230 } }
@media (prefers-reduced-motion: reduce) { .cg-key { animation: none } }`

export function Over({ r, s, shot }: { r: Rules; s: State; w: World; shot: Shot; press(key: string): void }) {
  const c = s.ride as Car
  const small = shot.w < 420
  const head = shot.see(add(him(s), [0, 1, 0], s.fall ? 0.9 : 1.9))
  return <div className="cg" data-small={small || undefined}>
    <style>{CSS}</style>
    {!small && <pre className="cg-debug">{[
      'v0.0.1 (DEBUG)',
      `speed = ${Math.hypot(c.v, c.side)}`,
      `time = ${r.time / 60}`,
      `boxes = ${r.boxes}`,
      `green things = ${r.greens}`,
      'TODO: make the hud look good',
    ].join('\n')}</pre>}
    {head && <Said m={r.mouth} tick={s.tick} x={head.x} y={head.y} far={head.far} shot={shot} />}
    {mirrored(r, s, shot.w) && <Mirror {...mirrorAt(shot.w)} />}
    <Arrow r={r} s={s} shot={shot} />
    {r.scene === 'ready' && <Cap k="W" className="cg-key" />}
    {((!r.steers && r.greens > 0) || r.lost > 0) && r.scene !== 'won' && <><Cap k="A" className="cg-key cg-left" /><Cap k="D" className="cg-key cg-right" /></>}
  </div>
}

/** Where the green thing is, cut out of a box: "the goal is green things, no arrow" (a newcomer after 77 s and four edges, 2026-12-29). */
function Arrow({ r, s, shot }: { r: Rules; s: State; shot: Shot }) {
  const green = (s.cast[GREENS] as Greens | undefined)?.all[standing(s)]
  if (r.scene !== 'drive' || !green || s.auto) return null
  const [x, z] = [green.at[0] - s.ride.at[0], green.at[2] - s.ride.at[2]]
  if (Math.hypot(x, z) < 13) return null
  const [fx, fz] = [shot.aim[0] - shot.at[0], shot.aim[2] - shot.at[2]]
  // It hangs on a string, and never quite still.
  const turn = Math.atan2(z * fx - x * fz, x * fx + z * fz) + 0.05 * Math.sin(s.tick * 0.09)
  return <svg className="cg-arrow" viewBox="-50 -50 100 100" aria-hidden>
    <g transform={`rotate(${(turn * 180) / Math.PI})`}>
      <path d="M0 -44L35 -6L16 -8L18 41L-15 43L-17 -7L-36 -4Z" fill="#c99a68" stroke="#fbf4e2" strokeWidth="10" />
      <path d="M0 -44L35 -6L16 -8L18 41L-15 43L-17 -7L-36 -4Z" fill="#c99a68" stroke="#2b2230" strokeWidth="4.5" />
      <path d="M-1 -31L17 -14M-14 -13L8 -27M-9 -4L9 -14M-9 8L9 -2M-9 20L9 10M-9 32L10 22" stroke="#2fb457" strokeWidth="7" />
      <path d="M-22 26L-8 38" stroke="#f2e3bd" strokeWidth="9" opacity="0.9" />
    </g>
  </svg>
}

/** A frame of cardboard round what one sees behind him, stuck to the picture with tape. */
function Mirror({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const b = Math.max(7, h * 0.09)
  return <svg className="cg-mirror" style={{ left: x - b, top: y - b }} width={w + 2 * b} height={h + 2.4 * b} aria-hidden>
    <path d={`M2 4L${w + 2 * b - 3} 1L${w + 2 * b - 1} ${h + 2.3 * b - 4}L4 ${h + 2.3 * b - 1}ZM${b} ${b}V${b + h}H${b + w}V${b}Z`} />
    <rect x={w * 0.42} y={-b * 0.3} width={w * 0.2} height={b * 1.1} transform={`rotate(-3 ${w / 2} 0)`} />
    <foreignObject x={w * 0.62} y={h + b * 1.02} width={w * 0.4} height={b * 1.4}><div style={{ fontSize: b * 1.25 }}><Written word="MIRROR" /></div></foreignObject>
  </svg>
}
