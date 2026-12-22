// Gacha Gamblor's big win: which balls get the show, and what happens when. (user, 2026-12-22) "Gamblor is easy;
// there's a ~15-second long big win animation, you can look up how casino games do it." From how they do it: the
// machine goes dark and holds its breath, then a counter rolls up from nothing, faster and faster, through names that
// get bigger; it sticks just short of the end, and the true amount slams in. The drawing (bigwinDraw.ts) and the
// sound (bigwinSound.ts) both read their times here, on the simulation's clock, so a pause holds all of it still.
import type { GachaDrop } from './types'

/** As long as the lights behind the game stay on (sim/systems/lights LIGHTS.sec): they start and end together. */
export const BIG_WIN_SEC = 15
/**
 * After a show, the next Legendary within this long gets the short banner: at a ball a second one lands about every two
 * minutes, and a show that never stops is no event. The Jackpot always gets its show.
 */
export const REST_SEC = 120

export type BigSlot = 'legendary' | 'jackpot'
export const isBig = (slot: GachaDrop['slot']): slot is BigSlot => slot === 'legendary' || slot === 'jackpot'

export interface BigWin {
  /** The ball that won it, and its fall: the show bursts out of the bin it landed in. */
  id: number
  pathId: number
  slot: BigSlot
  amount: number
  /** The parent's clock when it landed. */
  at: number
}

export const showOn = (w: BigWin | null, now: number): w is BigWin => w !== null && now - w.at < BIG_WIN_SEC

/** Whether a ball that lands now starts a show, `last` being the one before it. */
export const earnsShow = (last: BigWin | null, slot: BigSlot, now: number): boolean =>
  slot === 'jackpot' || last === null || now - last.at >= BIG_WIN_SEC + REST_SEC

export const bigWinOf = (d: GachaDrop, slot: BigSlot, now: number): BigWin => ({
  id: d.id,
  pathId: d.pathId,
  slot,
  amount: d.payout,
  at: now,
})

// ---------- what happens when, in seconds of the show ----------

/** The names it climbs through and when each slams in. The last one comes with the true amount. */
export const TIERS: Record<BigSlot, readonly { name: string; at: number }[]> = {
  legendary: [
    { name: 'BIG WIN', at: 1.4 },
    { name: 'STUPID WIN', at: 4.8 },
    { name: 'ILLEGAL WIN', at: 8.2 },
    { name: 'LEGENDARY', at: 11.6 },
  ],
  jackpot: [
    { name: 'BIG WIN', at: 1.4 },
    { name: 'STUPID WIN', at: 4 },
    { name: 'ILLEGAL WIN', at: 6.5 },
    { name: 'CALL YOUR MOM', at: 8.8 },
    { name: 'JACKPOT', at: 11.6 },
  ],
}
/** The counter rolls from here to here, sticks a moment short of the amount, and slams at SLAM. */
export const COUNT_FROM = 1.4
export const COUNT_TO = 11
export const SLAM = 11.6
/** The lights come back up and the coins drain away, until BIG_WIN_SEC. */
export const LEAVE = 14.1
/** The share of the amount the counter sticks at. */
const STICKS_AT = 0.97

/** How far through its climb the counter is, 0 to 1, in time. */
export const climb = (t: number): number => Math.max(0, Math.min(1, (t - COUNT_FROM) / (COUNT_TO - COUNT_FROM)))

/** Dollars on the counter at second `t` of the show: slow, then faster, then stuck, then all of it. */
export function counted(w: Pick<BigWin, 'amount'>, t: number): number {
  if (t >= SLAM) return w.amount
  return Math.floor(w.amount * STICKS_AT * climb(t) ** 2.3)
}

/**
 * Beats a minute under the counter, at its first dollar and its last: the tune and the ball's bounce both keep to it.
 */
const BPM = [124, 176] as const
const START = BPM[0] / 60
const GAIN = (BPM[1] - BPM[0]) / 60 / (COUNT_TO - COUNT_FROM)
/** Beats gone by at `t`, from the counter's first dollar, and the second at which beat `n` falls. */
export const beatAt = (t: number): number => START * (t - COUNT_FROM) + (GAIN * (t - COUNT_FROM) ** 2) / 2
export const whenBeat = (n: number): number => COUNT_FROM + (Math.sqrt(START * START + 2 * GAIN * n) - START) / GAIN

/** The name showing at `t`: its place on the ladder, or -1 in the dark before the first. */
export function tierAt(slot: BigSlot, t: number): number {
  let i = -1
  for (const tier of TIERS[slot]) if (t >= tier.at) i++
  return i
}

// ---------- where it may put its words ----------

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/**
 * The biggest clear part of the stage for the words, which run about twice as wide as high: beside what covers it, or
 * under.
 */
export function clearBox(w: number, h: number, cover: Box | null): Box {
  const all = { x: 0, y: 0, w, h }
  if (!cover) return all
  const right = cover.x + cover.w
  const under = cover.y + cover.h
  const parts: Box[] = [
    { x: 0, y: 0, w: cover.x, h },
    { x: right, y: 0, w: w - right, h },
    { x: 0, y: under, w, h: h - under },
    { x: 0, y: 0, w, h: cover.y },
  ]
  const room = (b: Box): number => Math.min(b.w / 2, b.h)
  return parts.reduce((best, b) => (room(b) > room(best) ? b : best))
}
