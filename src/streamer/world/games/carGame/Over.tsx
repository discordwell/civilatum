import type { Car, Shot, State, V3, World } from '../../types'
import { add, sub } from '../../../deadwatch/ending/mesh'
import { heart, HUGE } from '../../ride/cars'
import { mirrorAt, mirrored } from './light'
import { Said, Written } from './Said'
import type { Rules } from './state'

// What lies over the picture: the numbers nobody took out, the word beside his head, and the one key there is to know.

const CSS = `
.cg { position: absolute; inset: 0; pointer-events: none; overflow: hidden }
.cg-debug { position: absolute; left: 10px; top: 8px; margin: 0; font: 600 12px/1.35 'Martian Mono Variable', ui-monospace, monospace; letter-spacing: -0.02em; color: #fff;
  text-shadow: 0 1px 0 rgb(43 34 48 / 0.55), 0 0 2px rgb(43 34 48 / 0.5) }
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
.cg-key { position: absolute; left: max(41%, var(--face-l, 0px) + 26%); bottom: max(7%, var(--floor, 0px) + 6px); width: 2.1em; height: 2.1em; display: grid; place-items: center; font: 800 clamp(15px, 3.6cqh, 24px)/1 'Archivo Variable', system-ui, sans-serif;
  color: #2b2230; background: #fbf4e2; border: 2px solid #2b2230; border-radius: 0.35em; box-shadow: 0 0.2em 0 #2b2230; animation: cg-press 1.1s ease-in-out infinite }
.cg-left { left: max(36%, var(--face-l, 0px) + 20%) }
.cg-right { left: max(45%, var(--face-l, 0px) + 32%); animation-delay: 0.55s }
@keyframes cg-press { 0%, 55%, 100% { translate: 0 0; box-shadow: 0 0.2em 0 #2b2230 } 70%, 85% { translate: 0 0.16em; box-shadow: 0 0.04em 0 #2b2230 } }
@media (prefers-reduced-motion: reduce) { .cg-key { animation: none } }`

export function Over({ r, s, shot }: { r: Rules; s: State; w: World; shot: Shot; press(key: string): void }) {
  const c = s.ride as Car
  const small = shot.w < 420
  const him: V3 = s.fall ? s.fall.him.at : heart(c)
  const huge = !s.fall && s.bugs.includes('hugeCar')
  const head = shot.see(huge ? add(c.at, sub(add(him, [0, 1, 0], 1.9), c.at), HUGE) : add(him, [0, 1, 0], s.fall ? 0.9 : 1.9))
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
    {r.scene === 'ready' && <kbd className="cg-key">W</kbd>}
    {!r.steers && r.greens > 0 && r.scene !== 'won' && <><kbd className="cg-key cg-left">A</kbd><kbd className="cg-key cg-right">D</kbd></>}
  </div>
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
