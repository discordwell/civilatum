// tsx river.check.ts [trips]   What the river does to people who play it well, so so, badly and not at all: by round, how often it goes round, how
// many oxen come aboard and how many arrive. They see the lean a while after it is there, and some of them look away.
import type { Input, State } from '../../types'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { BRIDGE } from './course'
import { afloat } from './game'
import { game } from './index'
import type { Run } from './run'

const trips = Number(process.argv[2] ?? 60)
const w = buildNow(game.map)
/** How late he sees it, how often a second he looks away, how much of its swing he feels, how short he can press, whether he steers and hops, and how many of the herd he takes. */
type Player = { late: number; sloppy: number; feels: number; press: number; steers: boolean; hops: boolean; takes: number }
const PLAYERS: Record<string, Player | null> = {
  nobody: null,
  child: { late: 0.45, sloppy: 0.4, feels: 0, press: 0.45, steers: false, hops: false, takes: 9 },
  beginner: { late: 0.36, sloppy: 0.3, feels: 0.3, press: 0.3, steers: true, hops: false, takes: 3 },
  average: { late: 0.27, sloppy: 0.15, feels: 0.55, press: 0.18, steers: true, hops: false, takes: 5 },
  good: { late: 0.19, sloppy: 0, feels: 0.75, press: 0.1, steers: true, hops: true, takes: 12 },
}

for (const level of [0, 1, 2, 3]) for (const [name, p] of Object.entries(PLAYERS)) {
  const sums = { rounds: 0, once: 0, most: 0, ashore: 0, sec: 0, pegs: 0, bad: 0 }
  for (let seed = 1; seed <= trips; seed++) {
    const s: State = create(w, { ride: 'wagon', seed })
    const r = (s.game = game.begin(s, w, level)) as Run
    afloat(r, s, p?.takes ?? 3)
    const seen: [number, number, number][] = []
    let away = 0, held = 0, since = 0, wild = 7919 * seed + 48271
    const dice = () => ((wild = (wild * 16807) % 2147483647) / 2147483647)
    let t = 0
    for (; t < 60 * 90 && r.now === 'floats'; t++) {
      let key: Input = {}
      const f = r.float
      seen.push([f.a, f.b, f.u])
      if (p && !f.round) {
        const [a, b, u] = seen[Math.max(0, seen.length - 1 - Math.round(p.late * 60))]!
        if (away > 0) away--
        else if (dice() < p.sloppy / 60) away = Math.round(30 + dice() * 50)
        const next = r.oxen.find((o) => o.where === 'waits' && o.d > f.d)
        const lean = p.steers && next && next.d - f.d < 24 ? Math.max(-0.22, Math.min(0.22, (next.u * 0.4 - u) * 0.06)) : 0
        const off = a + b * p.feels - lean
        const want = off > 0.09 ? -1 : off < -0.09 ? 1 : 0
        since++
        if (!away && want !== held && since > p.press * 60) {
          held = want
          since = 0
        }
        key = { lean: held }
        const crest = r.float.waves.find((c) => c.u !== null && !c.hit)
        if (p.hops && crest) {
          const eta = ((crest.u! - f.u) * crest.side) / 5.4
          key.jump = eta > 0.24 && eta < 0.7
        }
        // They can read, and hold the key as long as it says so.
        if (r.bridge && !r.bridge.done && f.d > BRIDGE.d - 12) key.jump = true
      }
      const own = game.input!(r, s, w, key)
      step(w, s, own)
      game.step(r, s, w, own)
    }
    sums.rounds += r.rounds
    sums.once += r.rounds > 0 ? 1 : 0
    sums.most += r.most
    sums.ashore += r.oxen.filter((o) => o.where === 'rides').length
    sums.pegs += r.pegs.filter((q) => q.where === 'roof').length
    sums.sec += t / 60
    if (!r.float.d || !Number.isFinite(s.ride.at[0]) || r.now === 'floats') sums.bad++
  }
  const k = (v: number) => (v / trips).toFixed(1).padStart(5)
  console.log(`round ${level + 1} ${name.padEnd(9)} goes round ${k(sums.rounds)} a trip, ${(100 * sums.once / trips).toFixed(0).padStart(3)}% at least once   `
    + `oxen at most ${k(sums.most)}, ashore ${k(sums.ashore)}   pegs ${k(sums.pegs)}   ${k(sums.sec)} s${sums.bad ? `   STUCK ${sums.bad}` : ''}`)
}
