import { smooth, turned, type V3 } from '../../../../deadwatch/ending/mesh'
import { ox } from '../../../cast'
import { lives } from '../../../cast/craft/alive'
import { sized } from '../../../cast/paint'
import { FACES } from '../../../hero/faces'
import { wears } from '../../../hero/worn'
import { beats, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { regard } from '../../../ride/regard'
import type { Actor, Site, State } from '../../../types'

// Everybody has seen what a whirlwind has in it. When it has let go of him he is still turning, and so is the ox who was in there before him: twice round his head, chewing, and off. The next time it is three of them.

const ID = 'exit.devil.last', ROUND = 58, GOES = 150, FAR = 90
const theirs = (s: State): Beat | undefined => s.cast[ID] as Beat | undefined
const since = (s: State): number => { const m = theirs(s); return m && m.n > 0 && !s.fall && s.ride.kind === 'wheel' ? s.tick - m.tick : -1 }

export function carried(site: Site, at: V3): void {
  const me: Actor<Beat> = {
    id: ID, at, wakes: 140, seen: 1,
    begin: quiet,
    step(m, s) {
      if (s.moments.some((o) => o.tick === s.tick && o.kind === 'whirled') && !beats(m, s)) return
      const t = s.tick - m.tick, r = s.ride
      if (m.n < 1 || t > 200) return
      if (t === 30 || t === 92 || (which(m, 2) === 1 && (t === 50 || t === 70))) say(s, 'moo', 2, r.at, 1, 'ox')
      if (t === GOES + 14 && r.kind === 'wheel' && !s.fall) regard(r)
    },
    draw() {},
  }
  site.actor(me)
}
wears(ID, {
  pose(p, s) {
    const t = since(s)
    if (t < 0 || t > GOES + 40) return
    const k = 1 - smooth((t - GOES) / 40)
    // His eyes go round with it.
    Object.assign(p, { ...FACES.unsure, dizzy: 0.75 * k, cock: p.cock + 0.22 * k * Math.sin(t * 0.16) })
  },
  draw(sink, s, _at, shot) {
    const m = theirs(s), t = since(s)
    if (!m || t < 0 || t > GOES + 50) return
    const n = which(m, 2) === 0 ? 1 : 3, { at } = s.ride, gone = smooth(Math.max(0, t - GOES) / 50), k = Math.min(1, t / 14)
    for (let i = 0; i < n; i++) {
      const a = (t / ROUND) * 6.2832 + (i / n) * 6.2832 + 1, out = 2.7 + gone * FAR * 0.4, y = 2.1 + 0.5 * Math.sin(t * 0.07 + i * 2) + gone * 16
      // Between him and whoever looks it goes by low, before his wheel and not before his face.
      const [ex, ez] = [shot.at[0] - at[0], shot.at[2] - at[2]], before = Math.max(0, (Math.cos(a) * ex - Math.sin(a) * ez) / (Math.hypot(ex, ez) || 1))
      const o: V3 = [at[0] + Math.cos(a) * out, at[1] + y - 2.3 * smooth(before * 1.4) * (1 - gone), at[2] - Math.sin(a) * out]
      // Along the way it goes, on its side a little, and its legs do not mind.
      ox(sink, sized(turned(o, a + Math.PI / 2, 0.5, 0.25 * Math.sin(t * 0.1 + i)), (n > 1 ? 0.42 : 0.52) * k), { swim: (t / 40 + i * 0.3) % 1, coat: i * 2, chew: 0.5 + 0.5 * Math.sin(t * 0.3), live: lives(s, m, 40 + i) })
    }
  },
})
