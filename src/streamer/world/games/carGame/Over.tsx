import type { Shot, State, World } from '../../types'
import { heart } from '../../ride/cars'
import type { Car, V3 } from '../../types'
import { Said } from './Said'
import type { Rules } from './rules'
import './over.css'

// What lies over the picture: the numbers nobody took out, the word beside his head, and the one key there is to know.

export function Over({ r, s, shot }: { r: Rules; s: State; w: World; shot: Shot; press(key: string): void }) {
  const c = s.ride as Car
  const small = shot.w < 420
  const him: V3 = s.fall ? s.fall.him.at : heart(c)
  const head = shot.see([him[0], him[1] + (s.fall ? 0.9 : 1.9), him[2]])
  return <div className="cg" data-small={small || undefined}>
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
