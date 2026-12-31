// node node_modules/tsx/dist/cli.mjs src/streamer/roll/signs.check.ts [climbs] [first seed]
// Somebody who has never been in the wire basket and does what the picture tells him, and nothing else: how often he falls, by what was told until 2026-12-31 and by what tells.ts
// tells. He does not know which way A and D go there, seen from the side; out of habit he steers as he did on the way up; he answers as late as the beginner of people.ts.
// The same seeds have the same whims in both. How clumsy he is was set by the old signs alone, after the half hour of a stranger (17 falls in one climb, 7 of them jumps, too short,
// too soon or not made at all); he is still gentler than that one was, 7 falls. `V=1` lists where he fell.
import { leapsOf, jumpAt } from './bot'
import { courseOf } from './course'
import { create, step } from './engine'
import { teller, type Tells } from './tells'
import { PEOPLE, T } from './tuning'
import type { Input, State } from './types'

const climbs = Number(process.argv[2] ?? 20), first = Number(process.argv[3] ?? 1), LIMIT = 300 * 60
const p = PEOPLE.beginner

/** As it was: the key under him once he was in danger, for his first four saves; Space in words, and nothing of how far. */
const before = () => ({ look: (s: State): Tells => ({ lean: !s.fall && s.peril && s.saves < 4 ? (s.lean > 0 ? -1 : 1) : 0, much: 1, down: false, space: '', spot: null, lands: null }) })

function stranger(seed: number) {
  let dice = seed * 62071
  const rand = (): number => (dice = (Math.imul(22695477, dice) + 1) >>> 0) / 4294967296
  const late = Math.round(p.delay * 60), shown: Tells[] = []
  let [whim, until, whims, guess, seen, wrong, told] = [120 + rand() * 120, 0, 0, 0, -1, 0.5, 0]
  let [target, slip, hold, down, off, misses, looks] = [-1, 0, 0, false, 0, 0, true]
  return (s: State, tells: Tells): Input => {
    shown.push(tells)
    const sees = shown.length > late ? shown.shift()! : undefined
    if (s.fall) {
      // Each fall over the side teaches him a little which key is which.
      if (guess) wrong *= 0.8
      ;[target, hold, down, guess] = [-1, 0, false, 0]
      return {}
    }
    // The way up has taught him: a tap to the left now and then, sometimes to the right.
    if (s.tick >= whim) [whims, until, whim] = [rand() < 0.7 ? -1 : 1, s.tick + 60 * (0.15 + 0.45 * rand()), s.tick + 60 * (4 + 6 * rand())]
    // He sees that he leans, and tries a key: which one he cannot know, unless one is there.
    if (Math.abs(s.lean) > p.threshold && !guess) [guess, seen] = [Math.sign(s.lean) * (rand() < wrong ? 1 : -1), s.tick + late]
    if (Math.abs(s.lean) < T.saved) guess = 0
    // The key that is there he presses, and so he learns which is which.
    if (sees?.lean && sees.lean !== told) wrong *= 0.7
    told = sees?.lean ?? 0
    const lean = sees?.lean || (guess && s.tick >= seen ? guess : s.tick < until ? whims : 0)

    const leaps = leapsOf(courseOf(s)), n = leaps.findIndex((l) => s.x < l.edge), leap = leaps[n]
    if (leap && !s.air && leap.to - s.x < 9 && (n !== target || (!down && hold <= 0 && s.speed < 0.3))) {
      // Nobody has told him how long: a tap at first, and longer each time it was too short.
      misses = leap.gap ? s.misses[courseOf(s).gaps.findIndex((g) => g.from === leap.edge)]! : 0
      ;[target, hold, slip, off] = [n, Math.round(60 * (0.08 + 0.4 * rand()) * 1.6 ** misses), (rand() - 0.5) * p.spread * 0.6 - (leap.gap ? 0.7 : 0.1), (rand() - 0.5) * 0.3]
      if (rand() < p.lapse) slip += rand() < 0.5 ? 1.6 : -3
      // Sometimes he has eyes for the ox and not for the end of the planks.
      looks = rand() > 0.15
    }
    let jump = false
    if (sees?.spot && sees.space !== 'soon') {
      // Told: down when the key goes down, and up where the strip lies. He sees it come, so that he is not late for it, but up to 0.15 s off.
      const { from, to } = sees.spot
      down = s.x + s.speed * off < (from + to) / 2
      jump = down
      hold = 0
    } else if (leap) {
      jump = looks && hold > 0 && (down || s.x + (Math.max(0, s.speed) * hold) / 60 >= jumpAt(leap, s.speed) + slip)
      if (jump) hold--
      down = jump
    }
    return { drive: 1, lean, jump }
  }
}

const table: string[][] = [['', 'up %', 'median s', 'falls', 'tipped over', 'too short', 'full crouches']]
for (const [name, make] of [['before', before], ['now', () => teller({ lean: 0, jump: 0 })]] as const) {
  const all = Array.from({ length: climbs }, (_, i) => {
    const s = create({ seed: first + i }), hand = stranger(first + i), tell = make()
    let [keys, short, full, since] = [{} as Input, 0, 0, 0]
    while (!s.goal && s.tick < LIMIT) {
      const tells = tell.look(s, keys)
      since = tells.lean || tells.spot ? since + 1 : 0
      keys = hand(s, tells)
      const [n, crouch, lay, m] = [s.falls.length, s.charge, s.lean, s.misses.reduce((a, b) => a + b, 0)]
      step(s, keys)
      if (crouch < 1 && s.charge >= 1) full++
      if (s.falls.length === n) continue
      const missed = s.misses.reduce((a, b) => a + b, 0) > m
      short += +missed
      if (process.env.V) console.log(name, `climb ${first + i}, ${(s.tick / 60).toFixed(0)} s, x ${s.falls.at(-1)!.from.toFixed(1)}: ${missed ? 'too short' : 'tipped over'}, told for ${(since / 60).toFixed(1)} s, lean ${lay.toFixed(1)}`)
    }
    return { s, short, full }
  })
  const mean = (of: (a: (typeof all)[number]) => number) => (all.reduce((n, a) => n + of(a), 0) / climbs).toFixed(2)
  const times = all.map((a) => a.s.tick / 60).sort((a, b) => a - b)
  table.push([name, String(Math.round((all.filter((a) => a.s.goal).length / climbs) * 100)), times[climbs >> 1]!.toFixed(0), mean((a) => a.s.falls.length), mean((a) => a.s.falls.length - a.short), mean((a) => a.short), mean((a) => a.full)])
}
for (const row of table) console.log(row.map((c) => c.padEnd(13)).join(''))
