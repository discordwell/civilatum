// tsx src/streamer/world/places/heap/way/way.check.ts [seeds] [act]: people go up the seven acts, each alone or all of them. How long, how
// often each act throws them off, how long it takes from the edge until they roll again.
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { person, PEOPLE, type Who } from '../../../ride/people'
import type { Input, State, V3 } from '../../../types'
import { shut } from '../gate'
import { onTrack } from '../ball'
import { ACTS, actAt, refereeOf } from './acts'
import { climbs, sees } from './hands'
import { beside, locate, ROUTE as t, yawOf } from './route'

const w = buildNow(MAPS.island!)
const seeds = Number(process.argv[2] ?? 10)
const only = process.argv[3]
/** There stands the ring, and in the beta what is stretched over it throws him back. */
const END = 291
const [from, to] = only ? [ACTS.find((a) => a.id === only)!.from - 3, Math.min(END, ACTS.find((a) => a.id === only)!.to + 2)] : [32, END]
const most = Number(process.env.MOST ?? (only ? 60 : 240))
const route = { points: t.at.map((p): [number, number] => [p[0], p[2]]), leaps: [], loop: false }

type Hands = (s: State) => Input
const hands: Record<string, (seed: number) => Hands> = {
  W: () => () => ({ drive: 1 }),
  bot: () => (s) => climbs(s) ?? { drive: 1 },
  ...Object.fromEntries((Object.keys(PEOPLE) as Who[]).flatMap((who) => ([false, 'keeps'] as const).map((busy) => [busy ? `busy ${who}` : who, (seed: number): Hands => {
    const me = person(who, seed, route, busy, (s) => sees(s, (refereeOf(s)?.falls[actAt(locate(s.ride.at)?.d ?? 0)] ?? 0) > 0))
    let fell = true
    return (s) => {
      // Set down again somewhere else, he looks where he is.
      if (fell && !s.fall) {
        const d = locate(s.ride.at)?.d ?? 0
        me.at = Math.max(1, t.far.findIndex((f) => f > d + 3))
      }
      fell = !!s.fall
      return me(s)
    }
  }]))),
}
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / (a.length || 1)
for (const [name, make] of Object.entries(hands)) {
  if (process.env.WHO && !process.env.WHO.split(',').includes(name)) continue
  const [times, falls, back]: [number[], number[][], number[]] = [[], [], []]
  let [there, fell, saves, hung, hauled] = [0, 0, 0, 0, 0]
  for (let seed = 1; seed <= seeds; seed++) {
    const { go } = onTrack(t, from)
    const s = create(w, { seed, ride: 'wheel', at: { at: beside(from) as V3, yaw: yawOf(go) } })
    if (!process.env.FULL) shut(s)
    s.ride.v = 6
    const me = make(seed)
    const n = ACTS.map(() => 0)
    let [was, since, lay] = [0, 0, false]
    for (;;) {
      step(w, s, me(s))
      const ref = refereeOf(s)
      const off = ref?.off as { tick: number; act: number } | null | undefined
      if (off && off.tick !== was) (was = off.tick), n[off.act]!++, (since = s.tick)
      else if (since && !off) back.push((s.tick - since) / 60), (since = 0)
      if (s.fall && !lay && !off) fell++
      lay = !!s.fall
      for (const m of s.moments) if (m.tick === s.tick) {
        if (m.kind === 'save') m.what === 'hang' ? hauled++ : saves++
        if (m.kind === 'hang') hung++
      }
      const d = locate(s.ride.at)?.d ?? 0
      if ((d >= to && !s.fall) || s.tick > most * 60) break
    }
    if (s.tick <= most * 60) there++
    times.push(s.tick / 60)
    falls.push(n)
  }
  console.log(times.map((t,i)=>t>=239?(i+1)+":"+falls[i].join():"").filter(Boolean).join(" "));console.log(`${name.padEnd(14)} there ${there}/${seeds} in ${mean(times).toFixed(0)} s (${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)}), fell over ${(fell / seeds).toFixed(1)}, saved ${(saves / seeds).toFixed(1)}, hung by his paws ${(hung / seeds).toFixed(2)} (up again ${(hauled / seeds).toFixed(2)}), thrown ${mean(falls.map((n) => n.reduce((a, b) => a + b, 0))).toFixed(1)}: ${ACTS.map((a, i) => `${a.id} ${mean(falls.map((n) => n[i]!)).toFixed(1)}`).join('  ')}; back in ${mean(back).toFixed(1)} s, at most ${Math.max(0, ...back).toFixed(1)}`)
}
