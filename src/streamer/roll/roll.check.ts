// node node_modules/tsx/dist/cli.mjs src/streamer/roll/roll.check.ts
import { create, step, type Input, type State } from './engine'
import { bot } from './bot'
import { T } from './tuning'

// The players commit to a guessed duration on seeing the lip. Decisions wait in a reaction queue.
// Holding a correction until the lean looks safe makes the beginner overshoot.
function human(seed: number, beginner: boolean) {
  let dice = seed * 62071
  const rand = () => {
    dice = (Math.imul(22695477, dice) + 1) >>> 0
    return dice / 4294967296
  }
  const player = beginner ? T.beginner : T.average
  const delay = Math.round(player.delay * 60)
  const queue: Input[] = []
  let target = 0
  let hold = 0
  let wait = 0
  let steer = 0
  let next = 0
  return (s: State) => {
    if (s.fall) {
      hold = wait = target = steer = 0
      queue.length = 0
      return {}
    }
    if (s.tick >= next) {
      const lean = s.lean + s.z * 0.16
      steer = Math.abs(lean) > player.threshold ? -Math.sign(lean) : 0
      next = s.tick + player.cadence
    }
    const gap = T.gaps.find(([, b]) => s.x < b)
    if (gap && gap[0] !== target && gap[0] - s.x < 8 && !s.air) {
      target = gap[0]
      hold = Math.round(60 * (player.hold + rand() * player.variation))
      const aim = 1.05 + (rand() - 0.5) * player.spread
      wait = Math.round((target - aim - s.x) / T.speed * 60 + Math.max(0, T.speed - s.speed) ** 2 * 2.25) - delay - hold
    }
    const jump = wait-- <= 0 && hold > 0
    if (jump) hold--
    queue.push({ drive: 1, lean: steer, jump })
    return queue.length > delay ? queue.shift()! : {}
  }
}

const median = (xs: number[]) => {
  xs.sort((a, b) => a - b)
  return (xs[(xs.length - 1) >> 1] + xs[xs.length >> 1]) / 2
}
console.log('Player | Flag by 90 s /100 | Median s | Fell /100 | Falls | Mean drop m | Saves | Thunk jumps | Rail /100')
for (const name of ['Beginner', 'Average', 'Bot']) {
  const times: number[] = []
  let falls = 0, drops = 0, saves = 0, fell = 0, boosts = 0, rails = 0
  for (let seed = 1; seed <= 100; seed++) {
    const s = create({ seed })
    const play = name === 'Bot' ? bot : human(seed, name === 'Beginner')
    let high = false
    while (!s.goal && s.tick < 90 * 60) {
      step(s, play(s))
      high ||= s.high
    }
    if (s.goal) times.push(s.tick / 60)
    if (high) rails++
    falls += s.falls.length
    if (s.falls.length) fell++
    for (const f of s.falls) drops += f.drop
    saves += s.saves
    boosts += s.thunkJumps
  }
  const time = times.length ? median(times).toFixed(2) : '–'
  const depth = falls ? (drops / falls).toFixed(2) : '–'
  console.log([name, times.length, time, fell, falls, depth, saves, boosts, rails].join(' | '))
}
