// The bench's six gauges (harness.md 8): what a harness does per 1,000 points, measured by running seeded jobs of it
// on their own, away from any stream: Speed, Cost, Bugs, Polish, Hands and Chaos. Same cards, same numbers, same
// order rules as the jobs on stream (cards.ts compile, tuning.ts); the player is a profile that steers some wrong
// turns and answers permission prompts after a while.
import { chance, rand } from '../../rng'
import type { Dice } from '../../rng'
import { MODS } from '../upgrades/tuning'
import { agentShare, compile } from './cards'
import { AGENTS } from './tuning'
import type { Harness } from './types'
import { promptPower } from './words'

const T = AGENTS

export interface GaugeOpts {
  chars?: number // characters a prompt has (30: harness.md's measure)
  fast?: boolean
  conductor?: boolean // the head ring's Conductor prompts itself
  cap?: number // the worker cap (upgrades workerCap())
  price?: number // a worker-second's share of its list price (upgrades tokenPrice())
  seeTurn?: number // the share of wrong turns the player steers (0.25: harness.md's streamer)
  permSec?: number // how long a permission prompt waits for the player
  permRight?: number
  typeCps?: number // the player's characters a second
  boost?: number // points count this many times: a new project's start (jobs.ts newProject)
  jobs?: number
  seed?: number
}

export interface Gauges {
  sec: number // a job's seconds: its stages' work, and the three below
  askSec: number // of which, waiting on a permission prompt's answer
  redoSec: number // of which, the Judge's redos
  gapSec: number // of which, the Conductor walking to its next ticket
  points: number // a job's points
  perSec: number // Speed
  costPerPoint: number // Cost
  bugsPer1000: number // Bugs: hidden bugs it leaves per 1,000 points
  polish: number // Polish
  handsPer1000: number // Hands: the player's seconds per 1,000 points
  chaosPerMin: number // Chaos: moments a minute
}

/** Run `jobs` seeded jobs of a harness and average them. A few milliseconds for the bench's 400. */
export function gauges(h: Harness, o: GaugeOpts = {}): Gauges {
  const d: Dice = { rng: o.seed ?? 7 }
  const jobs = o.jobs ?? 400
  const stages = compile(h)
  const auto = o.conductor ?? false
  const tm = o.fast ? 1 / T.fastSpeed : 1
  const overhead = stages.length > 1 || stages.some((st) => st.agents > 1) ? T.overhead : 1
  const cm = (o.fast ? T.fastCost : 1) * (auto ? T.conductorCost : 1) * overhead * (o.price ?? 1)
  const chars = o.chars ?? 30
  const power = auto ? T.autoPower : promptPower(chars)
  const seeTurn = auto ? 0 : (o.seeTurn ?? 0.25)
  const permSec = auto ? T.conductorAskSec : (o.permSec ?? 10)
  const permRight = auto ? T.conductorRight : (o.permRight ?? 0.75)
  const cap = o.cap ?? MODS.baseWorkers
  const boost = o.boost ?? 1
  let sec = 0
  let askSec = 0
  let redoSec = 0
  let gapSec = 0
  let cost = 0
  let points = 0
  let qSum = 0
  let hidden = 0
  let hands = 0
  let moments = 0
  for (let j = 0; j < jobs; j++) {
    let logic = 0
    let feel = 0
    let made = 0 // this job's points
    let q = 0 // this job's points x polish
    const pending: { points: number; q: number; bug: number }[] = []
    if (!auto) hands += chars / (o.typeCps ?? 3.5)
    const spend = (kind: keyof typeof T.rate, n: number, s: number) => {
      sec += s * tm
      cost += T.rate[kind] * n * T.workerSec * s * tm * cm
    }
    for (const st of stages) {
      const n = Math.min(st.agents, cap)
      if (st.kind === 'plan') spend('plan', n, st.sec)
      else if (st.kind === 'test') {
        spend('test', n, st.sec)
        logic *= T.testMiss ** n
      } else if (st.kind === 'judge') {
        spend('judge', n, st.sec)
        for (const p of pending.splice(0)) {
          if (!chance(d, 1 - T.judgeMiss ** n)) continue
          spend('redo', 1, T.stageSec.redo)
          redoSec += T.stageSec.redo * tm
          made += p.points
          q += p.q * p.points
          feel -= p.bug
          moments++
        }
        q += (made - q) * (1 - T.judgePolish ** n)
      } else if (st.kind === 'build') {
        const pq = Math.min(1, T.polishBase + T.polishPower * power + (st.planned ? T.planPolish : 0))
        const turnP = T.turnChance * (st.planned ? T.planTurn : 1) * (st.tired > 0 ? T.tiredTurn : 1)
        // The stage's passes (AGENTS.passSec), each with its own wrong turns, bugs and permission prompt.
        for (let at = 0; at < st.sec; at += T.passSec) {
          const passSec = Math.min(T.passSec, st.sec - at)
          let pass = 0
          for (let i = 0; i < n; i++) {
            const strength = T.tired ** st.tired * (st.planned ? T.planPoints : 1) * agentShare(i)
            // A boost counts every point the pass makes, its wrong turns' losses and their redos too, as land() does.
            let u = T.pointsPerSec * passSec * power * strength * boost
            if (rand(d) < turnP) {
              if (rand(d) < seeTurn) {
                u *= 1 - T.steerLoss
                hands += 4
                moments++
              } else {
                pending.push({ points: u * T.turnLoss, q: pq, bug: T.turnBug })
                feel += T.turnBug
                u *= 1 - T.turnLoss
              }
            }
            pass += u
          }
          const lambda = pass * T.bugsPerPoint * (st.planned ? T.planBugs : 1) * (n > 1 ? T.swarmBugs : 1)
          logic += lambda * T.logicShare
          feel += lambda * (1 - T.logicShare)
          if (rand(d) < T.askChance) {
            sec += permSec
            askSec += permSec
            if (!auto) hands += 1
            const risky = rand(d) < T.riskyShare
            if (rand(d) >= permRight) {
              if (risky && rand(d) < T.explodeChance) {
                pass *= 1 - T.explodeLoss
                feel += T.explodeBug
                moments++
              } else if (!risky) logic += T.denyBug
            }
          }
          made += pass
          q += pq * pass
        }
        spend('build', n, st.sec)
      }
    }
    points += made
    qSum += q
    if (auto) {
      sec += T.autoGap
      gapSec += T.autoGap
      if (rand(d) < T.sideQuest) moments++
    }
    hidden += logic + feel
  }
  const per = (x: number) => (1000 * x) / Math.max(points, 1e-9)
  return {
    sec: sec / jobs,
    askSec: askSec / jobs,
    redoSec: redoSec / jobs,
    gapSec: gapSec / jobs,
    points: points / jobs,
    perSec: points / Math.max(sec, 1e-9),
    costPerPoint: cost / Math.max(points, 1e-9),
    bugsPer1000: per(hidden),
    polish: qSum / Math.max(points, 1e-9),
    handsPer1000: per(hands),
    chaosPerMin: (60 * moments) / Math.max(sec, 1e-9),
  }
}
