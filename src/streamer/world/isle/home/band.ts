import { atIn, stamp, turned, within, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, gold, honey, lathe, line, metal, oak, pink, puff, red, teal, violet, white } from '../../../roll/props/kit'
import { TUNE } from '../../../roll/music'
import { cone } from '../../cast'
import { paperHat } from '../../cast/figures/peg'
import { sized } from '../../cast/paint'
import { say } from '../../ride/moments'
import type { Site, State } from '../../types'
import { confetti } from '../finds'
import type { Guest, HomeMe } from './out'
import { SEATS } from './seats'
import { bake, clamp, smooth } from './sums'
import { TABLE } from './who'

// Eleven cones sat round the table from the beginning, with paper hats on and nothing on the plates. Whoever comes home takes the place of one of them, and that one goes and stands on the boards
// under the tree. When the cake is there they have a reason: all of them are the band.

/** Where each of them sits, and for whom he gets up; the last two sit where nobody else will. */
const PLACES: readonly { x: number; z: number; for?: Guest }[] = [
  ...(['flamingo', 'one', 'grandma', 'ducks', 'pigeon', 'green'] as const).map((g) => ({ x: SEATS[g].x, z: SEATS[g].z, for: g })), { x: -6.3, z: 0, for: 'dummy' }, { x: 6.4, z: 0, for: 'ox' }, { x: 3.9, z: -2.05, for: 'ducks' }, { x: 0.3, z: -2.05 }, { x: 1.4, z: 2 },
]
/** The boards: their middle, which way they look, and half their size. */
const STAGE = { x: -9.4, z: -5.6, yaw: -0.62, long: 2.9, deep: 1.7, high: 0.34 } as const
const stage = turned([STAGE.x, 0, STAGE.z], STAGE.yaw)
/** Five in front and six behind them, the drum in the middle; along z, for they look along x. */
const STANDS: readonly V3[] = PLACES.map((_, i) => (i < 5 ? [0.85, STAGE.high, (i - 2) * 1.12] : [-0.75, STAGE.high + 0.42, (i - 7.5) * 0.98]))
type Plays = 'trumpet' | 'tuba' | 'drum' | 'bell' | 'pipe'
const PLAYS: readonly Plays[] = ['trumpet', 'pipe', 'drum', 'pipe', 'trumpet', 'tuba', 'trumpet', 'bell', 'bell', 'trumpet', 'tuba']
const HATS = [teal, pink, gold, violet]

/** A tick is a sixtieth of a second, and an eighth of the evening's tune so many of them: slower than on the road, for it is late. */
const EIGHTH = 17, BASS = [41, 36, 43, 36]
const melody = TUNE.flat()

export function boards(site: Site, f: Frame): void {
  site.draw((s) => {
    const g = within(f, stage)
    for (const [x, y, d] of [[0.85, STAGE.high, 0.85], [-0.75, STAGE.high + 0.42, 0.75]] as const) for (let i = 0; i < 7; i++) {
      block(s, at(g, [x, y / 2 - 0.1, (i - 3) * (STAGE.long / 3.5)]), [d, y / 2 + 0.1, STAGE.long / 3.5 / 2 - 0.012], i % 2 ? honey : oak, 0.03, 25)
    }
  }, { solid: true, floor: 'wood' })
}

/** The cake is there: since that tick they play. Below 0: it was there from the beginning. */
export interface BandMe { fed: number; beat: number }

export function plays(b: BandMe, s: State, far: number): void {
  if (!b.fed || s.tick - b.fed < 420 || s.tick % EIGHTH) return
  b.beat = Math.floor(s.tick / EIGHTH)
  if (far > 70) return
  const at: V3 = [TABLE.x + STAGE.x, s.ride.at[1] + 1.5, TABLE.z + STAGE.z], note = melody[b.beat % melody.length]
  if (note) say(s, 'plays', 1, at, 0.7, `${Math.floor(b.beat / 64) % 2 ? 'pipe' : 'trumpet'}:${note - 12}`)
  if (b.beat % 4 === 0) say(s, 'plays', 1, at, 0.6, `tuba:${BASS[Math.floor(b.beat / 16) % 4]!}`)
}

export function drawBand(s: Sink, { f, me, b, tick, him, head, carries }: { f: Frame; me: HomeMe; b: BandMe; tick: number; /** Where he is, from the middle of the table; and his head, on the island. */ him: V3; head: V3; carries: boolean }): void {
  const t = tick / 60, near = Math.hypot(him[0], him[2]) < 26, gone = b.fed ? tick - b.fed : -1, joy = clamp(1 - gone / 420) * +(gone >= 0)
  const beat = (tick % (EIGHTH * 2)) / (EIGHTH * 2)
  PLACES.forEach((p, i) => {
    // He gets up as soon as somebody has his place, and all of them do once they have seen the cake.
    const up = gone >= 0 ? clamp((gone - 300 - i * 11) / 70) : p.for && me.home.includes(p.for) ? clamp((tick - (me.came[p.for] ?? -1e6) + 20) / 60) : 0
    const u = smooth(up), to = atIn(stage, STANDS[i]!), o: V3 = [p.x + (to[0] - p.x) * u, to[1] * u + Math.abs(Math.sin(up * Math.PI * 4)) * 0.6, p.z + (to[2] - p.z) * u]
    const plays = up >= 1 && gone > 300
    // Their eyes are on him until he has brought it; then on the notes, and on one another.
    const look = near && gone < 0 ? Math.atan2(o[2] - him[2], him[0] - o[0]) : up >= 1 ? STAGE.yaw + 0.12 * Math.sin(t * 0.8 + i) : Math.atan2(o[2], -o[0])
    const hop = joy ? Math.max(0, Math.sin(t * 7 + i * 0.9)) * (0.25 + joy) : carries && near ? Math.max(0, Math.sin(t * 9 + i)) * 0.5 : 0
    const sway = plays ? Math.sin((t / (EIGHTH * 4)) * 60 * Math.PI + i * 0.2) * 0.11 : 0, bob = plays ? Math.abs(Math.sin(beat * Math.PI)) * 0.1 : 0
    const g = at(within(f, { ...WORLD, o }), [0, bob, 0], look, sway)
    const { crown } = cone(s, g, { jump: hop, roll: near && gone < 0 ? 0 : Math.sin(t * 0.7 + i) * 0.05, shout: joy ? clamp(hop) : 0, live: { now: t, seed: i, him: near && gone < 0 ? head : null, me } })
    paperHat(s, sized(at(crown, [0, -0.05, 0], 0, 0, 0.12 * ((i % 3) - 1)), 0.86), HATS[i % 4]!)
    if (gone >= 0 && up > 0.9) instrument(s, at(g, [0.42, 0.62, 0], 0, 0, plays ? 0.12 * Math.sin((beat + i * 0.13) * Math.PI * 2) : -0.5), PLAYS[i]!, plays ? beat : 0)
  })
  if (gone >= 0 && gone < 160) confetti(s, atIn(f, [0, 2.6, 0]), gone / 160, b.fed, 90)
}

function instrument(s: Sink, f: Frame, what: Plays, beat: number): void {
  if (what === 'drum') {
    // As big as he is, and he beats it with his forehead.
    const g = at(f, [0.42 - Math.max(0, 0.12 - beat) * 0.8, -0.05, 0])
    return stamp(s, bake('home drum', (k) => {
      lathe(k, turned([0, 0, 0], 0, 0, Math.PI / 2), [[-0.27, 0.5, white], [-0.24, 0.55], [0.24, 0.55, white], [0.27, 0.5]], red, 16)
      for (let i = 0; i < 8; i++) line(k, turned([0, 0, 0], 0, (i * Math.PI) / 4), [-0.25, 0.555, 0], [0.25, 0.555, 0.2], 0.015, gold, 3)
    }, true), g)
  }
  if (what === 'bell') {
    // A triangle on a string.
    const g = at(f, [0.05, 0.1, 0], 0, 0.3 * Math.sin(beat * 6.28))
    return stamp(s, bake('home triangle', (k) => { const p: V3[] = [[0, 0.16, 0], [0, -0.12, 0.17], [0, -0.12, -0.17]]; for (let i = 0; i < 3; i++) line(k, WORLD, p[i]!, p[(i + 1) % 3]!, 0.018, metal, 4) }), g)
  }
  stamp(s, bake(`home ${what}`, (k) => {
    const g = turned([0, 0, 0], 0, 0, -Math.PI / 2 + (what === 'tuba' ? 0 : 0.14))
    if (what === 'pipe') return lathe(k, g, [[-0.18, 0.05], [0.5, 0.05], [0.54, 0.075]], oak, 7)
    if (what === 'trumpet') {
      lathe(k, g, [[-0.2, 0.035], [0.34, 0.035], [0.5, 0.08], [0.6, 0.18], [0.6, 0.14], [0.45, 0.02]], gold, 9, 1, 'none')
      line(k, g, [0, 0.22, 0], [0.13, 0.22, 0], 0.06, gold, 4)
      return
    }
    // The tuba goes round him and opens over his head.
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 5; puff(k, turned([-0.1 + Math.cos(a) * 0.06, Math.sin(a) * 0.3, Math.cos(a) * 0.42], 0), [0.085, 0.13, 0.13], gold, 6, 1) }
    lathe(k, turned([-0.12, 0.1, 0.45], 0), [[0, 0.09], [0.6, 0.12], [0.85, 0.24], [1.0, 0.42], [1.0, 0.36], [0.8, 0.05]], gold, 14, 1, 'none')
  }, true), f)
}
