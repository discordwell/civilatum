import type { Shot, State, World } from '../../types'
import { heart } from '../../ride/cars'
import type { Car, V3 } from '../../types'
import { Said } from './Said'
import type { Rules } from './rules'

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
.cg-key { position: absolute; left: 41%; bottom: 7%; width: 2.1em; height: 2.1em; display: grid; place-items: center; font: 800 clamp(15px, 3.6cqh, 24px)/1 'Archivo Variable', system-ui, sans-serif;
  color: #2b2230; background: #fbf4e2; border: 2px solid #2b2230; border-radius: 0.35em; box-shadow: 0 0.2em 0 #2b2230; animation: cg-press 1.1s ease-in-out infinite }
@keyframes cg-press { 0%, 55%, 100% { translate: 0 0; box-shadow: 0 0.2em 0 #2b2230 } 70%, 85% { translate: 0 0.16em; box-shadow: 0 0.04em 0 #2b2230 } }
@media (prefers-reduced-motion: reduce) { .cg-key { animation: none } }`

export function Over({ r, s, shot }: { r: Rules; s: State; w: World; shot: Shot; press(key: string): void }) {
  const c = s.ride as Car
  const small = shot.w < 420
  const him: V3 = s.fall ? s.fall.him.at : heart(c)
  const head = shot.see([him[0], him[1] + (s.fall ? 0.9 : 1.9), him[2]])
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
    {r.scene === 'ready' && <kbd className="cg-key">W</kbd>}
  </div>
}
