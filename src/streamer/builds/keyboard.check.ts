// Every car prototype played on the keyboard by a person-like driver (keyDriver.ts), seed after seed, with what each run that
// missed its goal lost to. Also the bot for comparison, and the drivers a build must beat: one who only holds W, one who
// stops for 5 s (at 10, 30 or 60 s), one who dawdles. Exits 1 when a clean build misses the bar.
//
//   npx tsx src/streamer/builds/keyboard.check.ts [--seeds 1-10] [--tiers 1-5] [--react 0.2] [--bugs id,id]
//     [--drivers keys,bot,holdW,stop@10,stop@30,stop@60,dawdles] [--every 3] [--quiet]
import { botInput } from './bot'
import { step } from './engine'
import { keyDriver, keysInput, NO_KEYS } from './keyDriver'
import { BUILDS, TIERS } from './ladder'
import { startDrive } from './playtest'
import type { BugId, CarConfig, DriveInput, DriveState, Tier } from './types'
import { ROAD_HALF, roadX } from './world'

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1]! : fallback
}
const range = (r: string) => {
  const [a, b] = r.split('-').map(Number)
  return Array.from({ length: (b ?? a!) - a! + 1 }, (_, i) => a! + i)
}
const seeds = range(arg('seeds', '1-10'))
const tiers = range(arg('tiers', '1-5')) as Tier[]
const react = Number(arg('react', '0.2'))
const bugs = arg('bugs', '').split(',').filter(Boolean) as BugId[]
const quiet = process.argv.includes('--quiet')
const only = arg('drivers', '').split(',').filter(Boolean)
/**
 * A coarser person: decides every n ticks and holds the keys between, as the Chrome drive does (keydrive: about 20
 * looks a second through the browser's input). --react is then in its own looks (0.1 at n 3 is 0.2 s).
 */
const every = Number(arg('every', '1'))
const coarse = (d: Driver): Driver => {
  if (every <= 1) return d
  let last: DriveInput | null = null
  return (s) => {
    if (s.tick % every === 0 || last === null) {
      last = d(s)
      return last
    }
    return { ...last, choice: null, pack: null }
  }
}
/** The bar: a person on keys reaches the goal on 8 of 10 seeds, on every tier. */
const BAR = 0.8
/** A stop of a few seconds, which the storm must catch wherever in the drive it comes (verify-builds2-w3e-r1). */
const STOP_SECONDS = 5

type Driver = (s: DriveState) => DriveInput

interface Run {
  goal: boolean
  /** Seconds of driving when the goal was reached. */
  goalAt: number | null
  end: string
  secs: number
  dist: number
  score: number
  wrecks: number
  bumps: number
  respawns: number
  offRoad: number
  stormGap: number
  avgSpeed: number
}

function drive(tier: Tier, seed: number, driver: Driver): Run {
  const s = startDrive(BUILDS[TIERS[tier]!.build] as CarConfig, { tier, seed, bugs })
  let wrecks = 0
  let was = 0
  let offRoad = 0
  let stormGap = Infinity
  let bumps = 0
  let goalAt: number | null = null
  for (let i = 0; i < 60 * 260 && s.phase !== 'over'; i++) {
    step(s, driver(s))
    if (s.car.wrecked > 0 && was <= 0) wrecks++
    was = s.car.wrecked
    if (s.phase === 'drive' && BUILDS[s.build].world === 'highway' && s.car.grounded) {
      if (Math.abs(s.car.pos[0] - roadX(s.car.pos[2])) > ROAD_HALF + 2) offRoad += 1 / 60
    }
    if (s.phase === 'drive' && BUILDS[s.build].features.includes('storm')) stormGap = Math.min(stormGap, Math.abs(s.car.pos[2] - s.storm.z))
    if (s.goalReached && goalAt === null) goalAt = s.t - s.driveStart
    bumps += s.toasts.filter((x) => x.t === s.t && x.text === 'CRUNCH').length
  }
  const secs = s.t - s.driveStart
  return {
    goal: s.goalReached,
    goalAt,
    end: s.endReason ?? 'cap',
    secs,
    dist: Math.round(s.stats.distance),
    score: s.score,
    wrecks,
    bumps,
    respawns: s.stats.respawns,
    offRoad,
    stormGap,
    avgSpeed: secs > 0 ? s.stats.distance / secs : 0,
  }
}

const fmt = (r: Run) =>
  `${r.goal ? `GOAL ${r.goalAt!.toFixed(0).padStart(3)} s` : 'miss      '} ${r.end.padEnd(5)} ${r.secs.toFixed(1).padStart(5)} s ${String(r.dist).padStart(5)} m ` +
  `avg ${r.avgSpeed.toFixed(1).padStart(4)} m/s score ${String(r.score).padStart(5)} wrecks ${r.wrecks} bumps ${r.bumps} ` +
  `respawns ${r.respawns} off-road ${r.offRoad.toFixed(1)} s` + (Number.isFinite(r.stormGap) ? ` storm gap min ${r.stormGap.toFixed(0)} m` : '')

const drivers: Record<string, (seed: number) => Driver> = {
  keys: (seed) => coarse(keyDriver({ seed, react })),
  bot: () => botInput,
  // W held from start to end, no steering: a build this wins is trivial.
  holdW: () => (s) => (s.phase === 'drive' && !s.card ? keysInput({ ...NO_KEYS, up: true }) : botInput(s)),
  // The keyboard driver who lets go of every key for 5 s, 10, 30 or 60 s into the drive: the storm catches each.
  ...Object.fromEntries(
    [10, 30, 60].map((at) => [
      `stop@${at}`,
      (seed: number): Driver => {
        const k = keyDriver({ seed, react })
        return (s) => {
          const i = k(s)
          const t = s.t - s.driveStart
          return s.phase === 'drive' && !s.card && t >= at && t < at + STOP_SECONDS ? keysInput(NO_KEYS) : i
        }
      },
    ]),
  ),
  // The keyboard driver who dawdles: lets go of W one second in every two.
  dawdles: (seed) => {
    const k = keyDriver({ seed, react })
    return (s) => {
      const i = k(s)
      return s.phase === 'drive' && Math.floor(s.t - s.driveStart) % 2 === 1 ? { ...i, throttle: Math.min(0, i.throttle) } : i
    }
  },
}

let failed = false
for (const tier of tiers) {
  if (tier === 0) continue
  console.log(`\n== tier ${tier} ${TIERS[tier]!.title}${bugs.length ? ` bugs ${bugs.join(',')}` : ''}`)
  for (const [name, make] of Object.entries(drivers)) {
    const storm = BUILDS[TIERS[tier]!.build].features.includes('storm')
    const stops = name.startsWith('stop@')
    if ((stops || name === 'dawdles') && !storm) continue
    if (only.length > 0 && !only.includes(name)) continue
    const runs = seeds.map((seed) => ({ seed, r: drive(tier, seed, make(seed)) }))
    const won = runs.filter((x) => x.r.goal).length
    const at = runs.filter((x) => x.r.goal).map((x) => x.r.goalAt!).sort((a, b) => a - b)
    const median = at.length > 0 ? ` (median at ${at[Math.floor(at.length / 2)]!.toFixed(0)} s, slowest ${at.at(-1)!.toFixed(0)} s)` : ''
    console.log(`${name.padEnd(8)} ${won}/${runs.length} reached the goal${median}`)
    if (!quiet || name === 'keys') for (const { seed, r } of runs) if (!quiet || !r.goal) console.log(`  seed ${String(seed).padStart(3)} ${fmt(r)}`)
    if (name === 'keys' && bugs.length === 0 && won < runs.length * BAR) {
      console.log(`  FAIL: keys reached the goal on ${won} of ${runs.length}, the bar is ${BAR * 100}%`)
      failed = true
    }
    if ((stops || name === 'dawdles') && runs.some((x) => x.r.goal)) {
      console.log(`  FAIL: a driver who ${stops ? `stops for ${STOP_SECONDS} s at ${name.slice(5)} s` : 'dawdles'} reached the goal`)
      failed = true
    }
    // CAR GAME (1) is the broken driving test whose bugs are the content (design/builds.md): its flag is straight ahead.
    if (name === 'holdW' && bugs.length === 0 && won > 0 && TIERS[tier]!.build !== 'carGame') {
      console.log('  FAIL: holding W alone reached the goal')
      failed = true
    }
  }
}
process.exit(failed ? 1 : 0)
