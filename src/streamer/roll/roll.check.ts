// node node_modules/tsx/dist/cli.mjs src/streamer/roll/roll.check.ts [course] [seeds]
// Each course, by the people of people.ts and by the bot: how long they take and how they fall. Then the two promises: who
// lets go of the keys is safe anywhere, and every number stays a number.
import { bot } from './bot'
import { COURSES, floor, sectionAt } from './course'
import { create, startAt, step } from './engine'
import { person } from './people'
import type { CourseId, FallKind, Input, State } from './types'

const only = process.argv[2] as CourseId | undefined
const seeds = Number(process.argv[3] ?? 100)
const LIMIT = 240
type Hands = (s: State) => Input
const players: [string, (seed: number) => Hands][] = [
  ['beginner', (n) => person('beginner', n)],
  ['average', (n) => person('average', n)],
  ['beginner, busy', (n) => person('beginner', n, true)],
  ['average, busy', (n) => person('average', n, true)],
  ['bot', () => bot],
]
const at = (xs: number[], u: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * u))]
const pad = (v: unknown, n: number) => String(v).padEnd(n)

for (const course of Object.keys(COURSES) as CourseId[]) {
  if (only && only !== course) continue
  console.log(`\n${course}, ${seeds} seeds`)
  console.log(['player        ', 'top %', 'median', '95%   ', 'falls', 'slip', 'drop', 'well', 'metres', 'saves', 'wobble s', 'thunk', 'rail %', 'up %', 'where'].join('  '))
  for (const [name, make] of players) {
    const times: number[] = []
    const kinds: Record<FallKind, number> = { slip: 0, drop: 0, well: 0, up: 0 }
    const places = new Map<string, number>()
    let falls = 0, metres = 0, saves = 0, thunks = 0, rails = 0, ups = 0, ticks = 0
    for (let seed = 1; seed <= seeds; seed++) {
      const s = create({ seed, course })
      const play = make(seed)
      while (!s.goal && s.tick < LIMIT * 60) step(s, play(s))
      if (!Number.isFinite(s.x + s.height + s.lean)) console.log(`NOT A NUMBER: ${course} ${name} seed ${seed}`)
      if (s.goal) times.push(s.tick / 60)
      for (const f of s.falls) {
        kinds[f.kind]++
        metres += f.drop
        const place = sectionAt(COURSES[course], f.from).id
        places.set(place, (places.get(place) ?? 0) + 1)
      }
      falls += s.falls.length
      saves += s.saves
      thunks += s.thunkJumps
      ticks += s.tick
      if (s.moments.some((m) => m.kind === 'rail')) rails++
      if (s.moments.some((m) => m.kind === 'up')) ups++
    }
    const each = (n: number) => (n / seeds).toFixed(1)
    console.log([pad(name, 14), pad(Math.round((times.length / seeds) * 100), 5), pad(times.length ? at(times, 0.5).toFixed(0) : '-', 6),
      pad(times.length ? at(times, 0.95).toFixed(0) : '-', 6), pad(each(falls), 5), pad(each(kinds.slip), 4), pad(each(kinds.drop), 4),
      pad(each(kinds.well), 4), pad((metres / Math.max(1, falls)).toFixed(1), 6), pad(each(saves), 5),
      pad((ticks / 60 / Math.max(1, saves + kinds.slip)).toFixed(0), 8), pad(each(thunks), 5), pad(Math.round((rails / seeds) * 100), 6),
      pad(Math.round((ups / seeds) * 100), 4),
      [...places].map(([id, n]) => `${id} ${(n / seeds).toFixed(1)}`).join(', ')].join('  '))
  }

  // Let go anywhere: from full speed with a middling lean, no key for 5 s.
  const c = COURSES[course]
  let fell = 0, tries = 0
  const where = new Map<string, number>()
  for (let x = 2; x < c.goal - 2; x += 1.7) for (const lean of [-0.25, 0, 0.25]) {
    if (c.gaps.some((g) => x > g.from - 3 && x < g.to)) continue
    const s = startAt({ course, seed: Math.round(x * 7) }, x)
    Object.assign(s, { speed: 3.94, lean })
    for (let i = 0; i < 300 && !s.fall; i++) step(s)
    tries++
    if (!s.fall) continue
    fell++
    where.set(String(Math.round(x)), (where.get(String(Math.round(x))) ?? 0) + 1)
  }
  console.log(`hands off: ${fell} of ${tries} fell${fell ? `, let go at x ${[...where.keys()].join(' ')}` : ''}; the top is ${floor(c, c.goal).toFixed(1)} m up`)
}
