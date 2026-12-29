// What Gacha Gamblor reports to the rest of Streamer Mode. The simulation imports these types; the engine (engine.ts)
// and the board (board.ts) make them. Money is in dollars, times in sim seconds.

/** The five prize slots, cheapest first. The board draws them as nine bins, mirrored around a narrow Jackpot. */
export type Slot = 'common' | 'rare' | 'epic' | 'legendary' | 'jackpot'

/** Single spin, or ×10. */
export type SpinCount = 1 | 10

/** A side of the board as the player sees it: left or right. */
export type Side = -1 | 1

/** What Gamblor knows of the next ball, and what his face says of it. */
export interface Tell {
  /** Where it goes. The Jackpot is in the middle whatever he knows. */
  side: Side
  /** Where his eyes go. */
  looks: Side
  /** He shows his teeth: he means to lie. Now and then he gets either wrong, and is the first to be surprised. */
  teeth: boolean
}

/** One ball, decided the moment its bet is spent. */
export interface GachaDrop {
  /** Unique within its machine, rising. */
  id: number
  bet: number
  slot: Slot
  /** What the slot pays: bet × the slot's multiple. Banked when the ball lands. */
  payout: number
  /** A Common that grazed the Jackpot's rim on the way down: chat groans. */
  nearMiss: boolean
  /** Fixes the ball's fall: `ballPath(drop)` replays the same bounces into the same bin every time. */
  pathId: number
  /** When the ball leaves the chute. Later than the spin when balls are queued (×10, or fast clicking). */
  releaseAt: number
  /** When it lands, pays out and raises its moment: releaseAt + FALL_SEC. */
  landsAt: number
  /** The side the player called before it came, and what Gamblor's face had said of it. */
  call?: { side: Side; tell: Tell }
}

/** What a spin did. The parent charges `cost` when it is accepted. */
export interface GachaSpin {
  cost: number
  drops: GachaDrop[]
}

/** How busy the machine looks to chat: the input to the audience model's gacha value. */
export interface DropRate {
  /** Drops a second, an exponential average with a 4 s time constant. 0..5. */
  perSec: number
  /** Under 0.1 a second: a still machine on stream is dead air. About 9 s after a steady 1 a second stops. */
  idle: boolean
  /** Seconds since the last ball left the chute; null before the first. */
  sinceLast: number | null
}

/**
 * The machine's state: plain data, so it can live in the simulation's state and be saved. The engine's functions
 * change it in place, as the simulation's systems change theirs.
 */
export interface GachaMachine {
  /** mulberry32 state: path ids and new decks come from here. */
  dice: number
  /** The odds are a shuffled deck of 1,000 tickets (a gacha's pity): the permutation's key and how many are drawn. */
  deck: { key: number; drawn: number }
  nextId: number
  /** When the last ball spun so far leaves the chute (it may be queued in the future); null before the first. */
  lastRelease: number | null
  /** The drop-rate average over balls that have landed: its value at `at`, the release that last moved it. */
  rate: { v: number; at: number | null }
  /** What he knows of the next ball: dealt before anybody calls it. */
  tell: Tell
  /** Decided and not yet landed, in release order. At most 8 are falling at once; more may wait in the chute. */
  balls: GachaDrop[]
}
