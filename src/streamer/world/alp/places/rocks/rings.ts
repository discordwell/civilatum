import { add, ball, turned } from '../../../../deadwatch/ending/mesh'
import { drip } from '../../../isle/pocket/smoke'
import { say } from '../../../ride/moments'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { PATH, ROOF } from './plan'
import type { Icicle } from './snow'

// The icicles have voices: whoever rides along close to them plays on them, a long one low and a short one high, as on glasses. And they drip.

/** The notes they may have, from the longest to the shortest: those of the chord the bells are tuned in. */
const NOTES = [74, 76, 79, 81, 83, 86, 88, 91, 93, 95] as const
/** Nearer than this to the edge of the roof he touches them; and so near one hears them all the same, but softly. */
const TOUCHES = 2.6, NEAR = 8.5
/** Seconds a drop hangs before it falls. */
const DRIPS = 1.9
export function rings(site: Site, ice: readonly Icicle[]): void {
  const tips = ice.map(({ at, long }) => add(at, [0, 1, 0], -long)), floor = ice.map(({ s }) => { const p = PATH.at(s); return site.land(p.x, p.z) })
  const note = (long: number): number => NOTES[Math.min(NOTES.length - 1, Math.max(0, Math.round((1 - long / 5) * (NOTES.length - 1))))]!
  site.actor<{ was: number; nth: number; glints: [number, number][] }>({
    id: 'rocks.icicles', at: ice[Math.floor(ice.length / 2)]!.at, wakes: 110, seen: 90,
    begin: () => ({ was: -1, nth: -1, glints: [] }),
    step(me, s) {
      const r = s.ride, p = PATH.near(r.at[0], r.at[2]), under = p.s > ROOF.from - 1 && p.s < ROOF.to + 1 && !s.fall && !s.rail && Math.abs(p.aside) < 9
      me.glints = me.glints.filter(([, tick]) => s.tick - tick < 40)
      if (under && me.was >= 0 && Math.abs(p.s - me.was) < 2) {
        const [a, b] = [Math.min(me.was, p.s), Math.max(me.was, p.s)]
        ice.forEach((it, i) => {
          if (it.s < a || it.s >= b || i === me.nth) return
          const far = Math.hypot(it.at[0] - r.at[0], it.at[2] - r.at[2])
          if (far > NEAR || (far > TOUCHES && i % 3 !== 0)) return
          me.nth = i
          me.glints.push([i, s.tick])
          say(s, 'note', 1, tips[i]!, far < TOUCHES ? 0.9 : 0.42 - 0.03 * far, `glass:${note(it.long)}`)
        })
      }
      // And under it all runs the water of the thaw.
      if (under && s.tick % 47 === (ice.length % 47)) say(s, 'drip', 1, tips[(s.tick * 7) % ice.length]!, 0.5)
      me.was = under ? p.s : -1
    },
    draw(me, sink, s) {
      const t = s.tick / 60
      for (const [i, tick] of me.glints) {
        // What has rung has a light run down it.
        const u = (s.tick - tick) / 40, { at, long } = ice[i]!
        ball(sink, turned(add(at, [0, 1, 0], -long * u), 0), [0.07 + 0.05 * (1 - u), 0.16, 0.07 + 0.05 * (1 - u)], [1.3, 1.45, 1.6], ALP.glow, 7)
      }
      for (let i = 0; i < ice.length; i += 2) {
        const [x, y, z] = tips[i]!, h = y - floor[i]!, own = (i * 0.618) % 1, a = ((t / (DRIPS + own) + own * 7) % 1) * (DRIPS + own), falls = Math.sqrt((2 * h) / 14.5)
        if (a < falls) drip([x, y - 7.25 * a * a, z], [0, -14.5 * a - 0.2, 0], 0.1 + 0.32 * a, 0.9, 0.045)
        else if (a < falls + 0.16) for (const k of [-1, 1]) drip([x + k * (a - falls) * 1.6, floor[i]! + 0.1 + (a - falls) * 1.4, z + k * (a - falls) * 0.9], [k, 1, k * 0.5], 0.12, 0.7, 0.03)
      }
    },
  })
}
