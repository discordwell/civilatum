import type { Goods, Rock, Wave } from './run'

// Every time he reaches the West there is an update. Each brings more oxen, because that is what people liked.

export interface Round {
  /** What is new: it sticks on the name of the game (screen.ts). */
  update: string
  /** What there is in the West, by now. */
  nothing: string
  /** How many wait at the bank, and get on one by one when he squeaks. */
  herd: number
  /** Oxen that stand in the river and jump on when he comes near: how far along, and how many metres right of the middle. */
  stranded: readonly (readonly [d: number, u: number])[]
  waves: number
  rocks: number
  /** The river and its waves: m/s, and what a crest does. How much the weight of everybody does. */
  flow: number
  wave: number
  crew: number
  /** A footbridge hangs over the river. */
  bridge: boolean
  /** Greg is tired: he rides from the first metre, and the pegs pull. */
  tired: boolean
  /** The hour it begins. */
  hour: number
  /** What the left shed sells, and the right one. */
  sheds: readonly [Goods, Goods]
}

const FIRST: Round = {
  update: '', nothing: 'THERE IS NOTHING HERE YET.', herd: 0, stranded: [[50, -6.6], [72, 6.8], [94, -7.4], [115, 7.6]],
  waves: 5, rocks: 2, flow: 5, wave: 0.3, crew: 0.7, bridge: false, tired: false, hour: 0, sheds: ['barrels', 'piano'],
}
export function roundOf(level: number, best = 0): Round {
  if (level <= 0) return FIRST
  if (level === 1) return {
    ...FIRST, update: 'NOW WITH MORE OXEN', nothing: 'THERE IS STILL NOTHING HERE.', herd: 6, stranded: [[64, 7], [100, -7.4]],
    flow: 5.3, crew: 0.9, bridge: true, sheds: ['anvil', 'piano'],
  }
  if (level === 2) return {
    ...FIRST, update: 'NOW GREG IS TIRED', nothing: 'NOTHING. BUT NOW WITH OXEN.', herd: 4, stranded: [[56, -7], [80, 7], [108, -7.6]],
    waves: 6, flow: 5.5, wave: 0.33, crew: 0.9, tired: true, sheds: ['barrels', 'anvil'],
  }
  const sheds = [['barrels', 'piano'], ['anvil', 'piano'], ['barrels', 'anvil']] as const
  const news = [
    ['NOW WITH TOO MANY OXEN', 'NOTHING. GREG IS SURE OF IT.'], ['NOW WITH NIGHT', 'NOTHING. BUT NOW IN THE DARK.'],
    ['NOW WITH EVEN MORE OXEN', 'NOTHING. AND IT IS FULL.'], ['NOW WITH NIGHT AGAIN', 'STILL DARK. STILL NOTHING.'],
  ] as const
  const [update, nothing] = news[(level - 3) % news.length]!
  return {
    update, nothing, herd: Math.max(9, best + 2) - 1,
    stranded: level % 2 ? [[60, 7]] : [[60, -7], [102, 7.4]],
    waves: 6 + (level % 3), rocks: 2 + (level % 3),
    flow: 6, wave: 0.36, crew: 0.95, bridge: level % 3 === 0, tired: false, hour: level % 2 ? 0 : 8.4, sheds: sheds[level % 3]!,
  }
}

/** Where they come, by the dice: never one on the other. */
export function hazards({ waves, rocks, stranded }: Round, dice: () => number): { waves: Wave[]; rocks: Rock[] } {
  const [from, to] = [40, 130]
  const crests = Array.from({ length: waves }, (_, i): Wave => ({
    d: from + ((to - from) * (i + 0.2 + 0.5 * dice())) / waves, side: dice() < 0.5 ? 1 : -1, u: null, hit: false,
  }))
  const stones: Rock[] = []
  for (let i = 0; i < 40 && stones.length < rocks; i++) {
    const d = 46 + dice() * 76, u = (dice() < 0.5 ? -1 : 1) * (2.5 + dice() * 2)
    if (stones.some((k) => Math.abs(k.d - d) < 18) || stranded.some(([e]) => Math.abs(e - d) < 7)) continue
    stones.push({ d, u, hit: 0 })
  }
  return { waves: crests, rocks: stones }
}
