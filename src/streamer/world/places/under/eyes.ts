import { add, len, mix3, sub, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Lens, State } from '../../types'
import { glance } from '../exit/film'
import { comes, headAt, T, wholeOf, type CatMe, type Push, type Wave } from './mind'
import { DEEP } from './plan'

// Where one looks from in the black room. It is his own eye that turns a little, so that whoever is in the light is in the picture with him; and at the end two of its own: across the table, and from below.

const ROOM: Pick<Lens, 'at' | 'half'> = { at: [6, DEEP - 20, 214], half: [70, 60, 60] }
const soft = (x: number): number => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u) }
interface Room { came: number; cat: CatMe; waves: Wave[] }

/** His own eye, but twelve metres off: nothing stands in its way here, and what it would keep clear of cannot be seen. Nothing is out of the lens: a line is a line. */
const FAR = 12.5
function off(eye: Eye, s: State, came: number): Eye {
  // He drops in, and it with him: by itself it would come after him when he has landed.
  const by: V3 = [0, (s.ride.at[1] + 1.95 - eye.aim[1]) * (1 - soft((s.tick - came - 60) / 40)), 0]
  const d = sub(eye.at, eye.aim), aim = add(eye.aim, by)
  return { ...eye, at: add(aim, d, Math.max(1, FAR / (len(d) || 1))), aim, soft: 0 }
}
const here = (s: State): Room | null => { const me = s.cast.under as Room | undefined; return me?.came ? me : null }
const own: Lens = { id: 'under.own', ...ROOM, blend: 0.9, eye(s, _shape, eye) { const me = here(s); return me && off(eye, s, me.came) } }
/** While it sleeps, and he is still near the hole; and later whenever a squeak has found it. */
const looks: Lens = {
  id: 'under.looks', ...ROOM, blend: 1.1,
  eye(s, shape, eye) {
    const me = here(s)
    if (!me || me.cat.push || s.fall) return null
    const c = me.cat, at = headAt(c), bed = c.seat === 0 && s.ride.at[2] < 214, shown = me.waves.some((v) => { const t = s.tick - comes(v, at); return t > -20 && t < 130 })
    if (!bed && (!shown || len(sub(at, s.ride.at)) > 34)) return null
    const it = wholeOf(c)
    return glance(off(eye, s, me.came), shape, s.ride.at, it.at, it.size)
  },
}
const out = (p: Push, at: V3, a: number, w: number, y: number): V3 => add(add(add(at, p.ahead, a), p.way, w), [0, y, 0])
/** He in the middle, it behind him, and its paw comes from the side; he is pushed across the picture. */
const paw: Lens = {
  id: 'under.paw', ...ROOM, blend: 1.4,
  eye(s) {
    const p = here(s)?.cat.push
    if (!p || s.tick < p.since + 6 || (p.off && s.tick - p.off >= T.gone)) return null
    // It keeps its place: only when he goes does it go along a little.
    const him = p.touch ? add(p.from, p.way, 0.45 * Math.max(0, along(s, p.from, p.way))) : mix3(p.from, s.ride.at, 0.35), near = soft((s.tick - p.since - 40) / 220)
    return { at: out(p, him, 9.6 - 1.4 * near, -0.7, 3.7), aim: out(p, him, -3.4, -1.3, 2.5), up: [0, 1, 0], wide: 0.78, soft: 0 }
  },
}
/** From below him, and above him it looks after him. A cut: nobody is carried through a floor. Under the table, a little to the side, and it goes down with him, a little faster than he does. */
const after: Lens = {
  id: 'under.after', ...ROOM, blend: 0,
  eye(s, shape) {
    const p = here(s)?.cat.push
    if (!p?.off || s.tick - p.off < T.gone) return null
    const him = s.fall?.him.at ?? s.ride.at, rim = p.rim ?? p.from, t = (s.tick - p.off) / 60, k = shape < 1.2 ? 1.2 : 1, [a, w] = p.last ? [1.8, 8] : [5.6, 6.4]
    return { at: out(p, rim, a * k, w * k, Math.min(-5.2, him[1] - rim[1] - 5.4 * soft(t / 0.9))), aim: mix3(him, out(p, rim, 0, 0.8, 2), 0.56 - 0.26 * soft(t / 1.7)), up: [0, 1, 0], wide: k, soft: 0 }
  },
}
const along = (s: State, from: V3, way: V3): number => { const d = sub(s.ride.at, from); return d[0] * way[0] + d[2] * way[2] }
export const EYES: readonly Lens[] = [after, paw, looks, own]
