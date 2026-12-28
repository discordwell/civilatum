// node node_modules/tsx/dist/cli.mjs src/streamer/roll/roll.check.ts [course|all] [seeds] [people|bugs|pairs|feel]
// Each course by the people of people.ts and by the bot. `people`: how long they take and how they fall, what the autopilot
// shows in a hundred climbs, and who lets go of the keys is safe anywhere. `bugs`: the same climb with each bug on. `pairs`:
// with any two of them. `feel`: with each slider of the Feel panel at both its ends. Every number has to stay a number.
import { bot } from './bot'
import { WORKING } from './bugs'
import { COURSES, floor, sectionAt } from './course'
import { create, startAt, step } from './engine'
import { free, locked } from './menu'
import { person } from './people'
import type { Begin } from './state'
import { FEEL, PACE } from './tuning'
import type { Bug, CourseId, Feel, Input, State } from './types'

const [course = 'all', count = '100', what = 'people'] = process.argv.slice(2)
const seeds = Number(count)
const LIMIT = 240
type Hands = (s: State) => Input
const PLAYERS: Record<string, (seed: number) => Hands> = {
  beginner: (n) => person('beginner', n),
  average: (n) => person('average', n),
  'beginner, busy': (n) => person('beginner', n, true),
  'average, busy': (n) => person('average', n, true),
  bot: () => bot,
}
const at = (xs: number[], u: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * u))]
const pad = (v: unknown, n: number) => String(v).padEnd(n)
const table = (rows: [head: string, wide: number, cells: unknown[]][]) => {
  for (let i = -1; i < rows[0][2].length; i++) console.log(rows.map(([head, wide, cells]) => pad(i < 0 ? head : cells[i], wide)).join('  '))
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** So many climbs, to the top or till the time is up. */
function climbs(who: string, o: Begin, n = seeds): State[] {
  return Array.from({ length: n }, (_, i) => {
    const s = create({ ...o, seed: i + 1 })
    const play = PLAYERS[who](i + 1)
    while (!s.goal && s.tick < LIMIT * 60) {
      step(s, play(s))
      // The pause that has no way out: they report it.
      if (locked(s)) free(s)
    }
    if (![s.x, s.height, s.lean, s.z, s.speed, s.radius].every(Number.isFinite)) console.log(`NOT A NUMBER: ${JSON.stringify(o)} ${who} seed ${i + 1}`)
    return s
  })
}
const up = (all: State[]) => Math.round((all.filter((s) => s.goal).length / all.length) * 100)
const secs = (all: State[], u: number) => (at(all.map((s) => s.tick), u) / 60).toFixed(0)
const each = (all: State[], of: (s: State) => number) => (sum(all.map(of)) / all.length).toFixed(1)
const share = (all: State[], of: (s: State) => boolean) => Math.round((all.filter(of).length / all.length) * 100)
const heard = (kind: string) => (s: State) => s.moments.some((m) => m.kind === kind)

function people(id: CourseId) {
  const runs = Object.keys(PLAYERS).map((who) => climbs(who, { course: id }))
  const col = (of: (all: State[]) => unknown) => runs.map(of)
  const kind = (k: string) => col((all) => each(all, (s) => s.falls.filter((f) => f.kind === k).length))
  table([
    ['player', 14, Object.keys(PLAYERS)], ['top %', 5, col(up)], ['median', 6, col((a) => secs(a, 0.5))], ['95%', 4, col((a) => secs(a, 0.95))],
    ['falls', 5, col((a) => each(a, (s) => s.falls.length))], ['slip', 4, kind('slip')], ['drop', 4, kind('drop')], ['well', 4, kind('well')],
    ['saves', 5, col((a) => each(a, (s) => s.saves))], ['thunk', 5, col((a) => each(a, (s) => s.thunkJumps))],
    ['rail %', 6, col((a) => share(a, heard('rail')))], ['up %', 4, col((a) => share(a, heard('up')))],
    ['where', 5, col((a) => {
      const places = new Map<string, number>()
      for (const f of a.flatMap((s) => s.falls)) {
        const place = sectionAt(COURSES[id], f.from).id
        places.set(place, (places.get(place) ?? 0) + 1)
      }
      return [...places].map(([place, n]) => `${place} ${(n / a.length).toFixed(1)}`).join(', ')
    })],
  ])
  // What whoever watches the autopilot sees.
  const a = runs[4]
  const time = sum(a.map((s) => s.tick)) / 60
  const falls = a.flatMap((s) => s.falls)
  console.log(`autopilot: a wobble saved every ${(time / sum(a.map((s) => s.saves))).toFixed(0)} s, a slip every ${
    (time / falls.filter((f) => f.kind === 'slip').length).toFixed(0)} s; a drop or the well in ${share(a, (s) => s.falls.some((f) => f.kind !== 'slip'))
  } of 100 climbs, the long one in ${share(a, (s) => s.falls.some((f) => f.kind === 'well' && f.from > 230))}; up within 90 s in ${share(a, (s) => s.goal && s.tick < 5400)}`)

  // Let go anywhere: from full speed with a middling lean, no key for 5 s.
  const c = COURSES[id]
  let tries = 0
  const where = new Set<number>()
  for (let x = 2; x < c.goal - 2; x += 1.7) for (const lean of [-0.25, 0, 0.25]) {
    if (c.gaps.some((g) => x > g.from - 3 && x < g.to)) continue
    const s = startAt({ course: id, seed: Math.round(x * 7) }, x)
    Object.assign(s, { speed: PACE, lean })
    for (let i = 0; i < 300 && !s.fall; i++) step(s)
    tries++
    if (s.fall) where.add(Math.round(x))
  }
  console.log(`hands off: fell at ${where.size} of ${tries / 3} places${where.size ? `, x ${[...where].join(' ')}` : ''}; the top is ${floor(c, c.goal).toFixed(1)} m up`)
}

/** Climbs with these changes to them, a line each: can one get up with it, and what does it cost? */
function changed(list: [string, Begin][], who: string[], n: number) {
  const runs = list.map(([, o]) => who.map((w) => climbs(w, o, n)))
  table([['with', 28, list.map(([name]) => name)], ...who.flatMap((w, i): [string, number, unknown[]][] => [
    [`${w}: top %`, w.length + 7, runs.map((r) => up(r[i]))], ['median', 6, runs.map((r) => secs(r[i], 0.5))],
    ['falls', 6, runs.map((r) => each(r[i], (s) => s.falls.length))],
  ])])
}

for (const id of Object.keys(COURSES) as CourseId[]) {
  if (course !== 'all' && course !== id) continue
  console.log(`\n${id}, ${what}, ${seeds} seeds`)
  if (what === 'people') people(id)
  if (what === 'bugs') changed([['none', { course: id }], ...WORKING.map((b): [string, Begin] => [b, { course: id, bugs: [b] }])], ['average', 'beginner', 'bot'], seeds)
  if (what === 'pairs') {
    const pairs = WORKING.flatMap((a, i) => WORKING.slice(i + 1).map((b): Bug[] => [a, b]))
    changed(pairs.map((bugs) => [bugs.join(' '), { course: id, bugs }]), ['bot', 'average'], seeds)
  }
  if (what === 'feel') {
    const ends: Partial<Record<keyof Feel, [number, number]>> = { speed: [3, 6.5], weight: [0.3, 2.5], warn: [0.7, 3], pull: [3.5, 13], crouch: [0.15, 1.2], jump: [1.6, 4], cost: [0.1, 1.5] }
    changed([['as it is', { course: id }], ...Object.entries(ends).flatMap(([k, vs]) => vs.map((v): [string, Begin] => [`${k} ${v}`, { course: id, feel: { ...FEEL, [k]: v } }])),
      ['rolls by himself', { course: id, feel: { ...FEEL, rolls: true } }]], ['average', 'beginner', 'bot'], seeds)
  }
}
