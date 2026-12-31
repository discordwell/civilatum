// The Gacha Gamblor system: spins charge the bet through money and let the engine decide each ball, landings bank
// their payouts and raise chat's moments, and the audience reads the real drop rate, bet and auto flag (stream.md 10).
// Steady play is best by the audience's curve, not by a rule here: a burst buys the same balls for less show.
import { bigWinOf, earnsShow, isBig, showOn } from '../../../gacha/bigwin'
import type { BigWin } from '../../../gacha/bigwin'
import { computerOff } from '../happening/off'
import { NEAR_MISS, SLOT_TABLE, autoDue, createMachine, dropRate, land, spin } from '../../../gacha/engine'
import type { GachaDrop, Side } from '../../../gacha/types'
import { afterwards } from '../../afterwards'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { AUDIENCE, feedAudience, openMoment, stakeHeat } from '../audience'
import { light } from '../lights'
import { canAfford, charge, earn, isBroke } from '../money'
import { handsOnGame } from '../senses'
import { soundKey } from '../senses/sound'
import { callEarly, calledRate, callOpen, claudeWaits, holdChat, judge, newDuel, noteCall, openShop, shut, teach } from './duel'
import { GACHA } from './tuning'

export { GACHA }
export { DUEL, callOpen, shut } from './duel'

/** The bets the player may pick now, low to high. */
export const betsOpen = (s: GameState): number[] => GACHA.bets.slice(0, s.gacha.open)

/** The next bet to open and the fans it needs, or null at the top of the ladder. */
export function nextBet(s: GameState): { bet: number; fans: number } | null {
  const i = s.gacha.open
  return i < GACHA.bets.length ? { bet: GACHA.bets[i]!, fans: GACHA.betFans[i]! } : null
}

/**
 * Claude Auto-Spin may drop now: bought, switched on, the machine on stream and money at least GACHA.autoFloor.
 * (user, 2026-12-14) "There actually is an upgrade that makes Claude auto-spin for you."
 */
export const autoSpins = (s: GameState): boolean => hasLever(s) && s.money.balance >= autoSpinNeeds(s)

/** Claude is at the machine: bought, switched on, and the machine on stream. */
const hasLever = (s: GameState): boolean =>
  s.gacha.autoOwned && s.gacha.auto && s.clock.phase === 'live' && s.audience.share.gacha > 0 && !computerOff(s)

/** The player dropped a ball by hand within GACHA.handSec: their hands are on the machine (a call-out reads it). */
export const handPlaying = (s: GameState): boolean =>
  s.gacha.handAt !== null && s.clock.sec - s.gacha.handAt <= GACHA.handSec

/**
 * The money Claude Auto-Spin needs before it drops: its floor, or the bet if that is higher. The window says so under
 * it. Regression (verify-economy-w3e-r1): under $1,000 the button still read "1/s" while no ball dropped.
 */
export const autoSpinNeeds = (s: GameState): number => Math.max(GACHA.autoFloor, s.gacha.bet)

/** Auto-spin is doing the dropping: it may, and the player has not dropped a ball by hand lately. */
export function autoPlaying(s: GameState): boolean {
  const g = s.gacha
  return autoSpins(s) && (g.handAt === null || s.clock.sec - g.handAt > GACHA.handSec)
}

const earnedBets = (fans: number): number => GACHA.betFans.filter((f) => fans >= f).length

/** Open the bets the channel's fans have earned. */
function openBets(s: GameState): void {
  const g = s.gacha
  const earned = earnedBets(s.audience.fans)
  for (; g.open < earned; g.open++) emit(s, { type: 'gacha/unlocked', bet: GACHA.bets[g.open]! })
}

/**
 * Claude has the lever, so he watches the money: too little of it for the player's bet, and he takes a smaller ball till
 * there is enough again (GACHA.autoLow). A sponsor's bet he plays to the end of the deal.
 */
function thrift(s: GameState): void {
  const g = s.gacha
  const own = g.own ?? g.bet
  const least = (bet: number): number => (bet > g.bet ? GACHA.showBalls : g.insists ? GACHA.autoLast : GACHA.autoLow)
  const asked = Math.max(0, ...s.inbox.deals.map((d) => (d.kind === 'onAir' && d.source === 'gacha' ? GACHA.bets[d.betLevel]! : 0)))
  const pays = (b: number): boolean => s.money.balance >= b * least(b) || (b === g.bet && b <= asked)
  const bet = betsOpen(s).filter((b) => b <= own && pays(b)).at(-1) ?? GACHA.bets[0]!
  if (s.money.balance >= own * GACHA.autoLow) g.insists = false
  if (bet < g.bet) emit(s, { type: 'gacha/saves', bet })
  g.bet = bet
  g.own = bet < own ? own : null
}

/**
 * Charge and drop `count` balls at the bet, or one the player calls. False when refused: the money cannot cover it, the
 * chute is full, or the shop is shut.
 */
function drop(s: GameState, count: number, call?: Side): boolean {
  const g = s.gacha
  if (shut(s) || !canAfford(s, g.bet * count, 'gacha')) return false
  const got = spin(g.machine, g.bet, count, s.clock.sec, call)
  if (!got) return false
  charge(s, got.cost, 'gacha')
  if (call) noteCall(s)
  teach(s)
  return true
}

/** The two words as the ear has them. */
const SAID: Partial<Record<string, Side>> = { [soundKey('left')]: -1, [soundKey('right')]: 1 }

/** Left or right, and there it goes. */
function call(s: GameState, side: Side): void {
  if (s.clock.phase !== 'live' || s.clock.paused || computerOff(s)) return
  if (!callOpen(s)) return callEarly(s, side)
  if (drop(s, 1, side)) s.gacha.handAt = s.clock.sec
  noteBroke(s)
}

/** The big win playing in the machine's window now, or null. */
export const bigWinOn = (s: GameState): BigWin | null => (showOn(s.gacha.bigWin, s.clock.sec) ? s.gacha.bigWin : null)

/**
 * A big one is down: the show, and the green light with it. (user, 2026-12-22) "These have explicit in-game cues.
 * Gamblor is easy; there's a ~15-second long big win animation". The light is for a face chat can judge, so it needs
 * viewers who saw the ball (`seen`). A Legendary's show needs them too, and gives way to a light that is already on;
 * the Jackpot plays whatever else is going on, but leaves the face lesson its lights.
 */
function bigWin(s: GameState, win: BigWin, seen: boolean): void {
  const g = s.gacha
  if (!earnsShow(g.bigWin, win.slot, s.clock.sec)) return
  if (win.slot === 'legendary' && (!seen || s.lights.on)) return
  g.bigWin = win
  if (seen && s.lights.on?.cue !== 'lesson') light(s, 'happy', 'bigWin')
}

function pay(s: GameState, d: GachaDrop): void {
  earn(s, d.payout, 'gacha')
  s.gacha.most = Math.max(s.gacha.most, d.payout)
}

/** Bank what has landed and raise what chat saw. */
function landBalls(s: GameState): void {
  for (const d of land(s.gacha.machine, s.clock.sec)) {
    pay(s, d)
    const heat = stakeHeat(s, d.bet)
    const moment = d.nearMiss ? NEAR_MISS.moment : SLOT_TABLE[d.slot].moment
    const big = heat >= GACHA.bigHeat
    const size = moment === 0 ? 0 : Math.abs(moment) + (big ? 1 : heat < GACHA.smallHeat ? -1 : 0)
    const kind = d.nearMiss ? 'near miss' : d.slot
    const win = isBig(d.slot) ? bigWinOf(d, d.slot, s.clock.sec) : null
    const seen = size > 0 && openMoment(s, { kind, valence: moment > 0 ? 1 : -1, size, source: 'gacha' })
    if (win && seen && win.amount > (s.gacha.best?.amount ?? 0)) s.gacha.best = win
    if (win) bigWin(s, win, seen)
    if (big && s.audience.share.gacha > 0) emit(s, { type: 'gacha/bigBall', lost: Math.max(0, d.bet - d.payout) })
    judge(s, d)
  }
}

/** Spending the last of the money at the machine is a moment, once, when the last ball is down. */
function noteBroke(s: GameState): void {
  const g = s.gacha
  if (!isBroke(s)) {
    g.broke = false
    return
  }
  const m = g.machine
  const lately = m.lastRelease !== null && s.clock.sec - m.lastRelease <= GACHA.brokeSec
  if (g.broke || m.balls.length > 0 || !lately) return
  g.broke = true
  openMoment(s, { kind: 'broke', ...GACHA.brokeMoment, source: 'gacha' })
}

function feed(s: GameState): void {
  const g = s.gacha
  const live = s.clock.phase === 'live'
  const rate = live ? Math.max(dropRate(g.machine, s.clock.sec).perSec, bigWinOn(s) ? GACHA.bigWinRate : 0, calledRate(s)) : 0
  feedAudience(s, { gacha: { rate, bet: Math.max(0, GACHA.bets.indexOf(g.bet)), auto: live && autoPlaying(s) } })
}

export const gachaSystem: System = {
  id: 'gacha',
  init(s) {
    s.gacha = {
      machine: createMachine(s.seed ^ 0x5eed6ac4),
      bet: GACHA.startBet,
      open: earnedBets(AUDIENCE.startFans),
      autoOwned: false,
      auto: true,
      own: null,
      insists: false,
      handAt: null,
      bigWin: null,
      best: null,
      most: 0,
      broke: false,
      duel: newDuel(),
    }
  },
  // Off stream the machine is still: the audience reads it as no drops, not the spine's free ball a second.
  onDayStart(s) {
    openShop(s)
    openBets(s)
    feed(s)
  },
  // The stream's clock starts at 0 again: the machine's times start with it.
  onGoLive(s) {
    const m = s.gacha.machine
    m.lastRelease = null
    m.rate = { v: 0, at: null }
    s.gacha.handAt = null
    s.gacha.bigWin = null
    s.gacha.best = null
    Object.assign(s.gacha.duel, { calledAt: null, closedAt: null, ended: null, early: null })
    openBets(s)
  },
  tick(s, dt) {
    const g = s.gacha
    const now = s.clock.sec
    openBets(s)
    // A ball by hand resets the chute's clock, so Claude fills only the seconds the player leaves empty.
    if (hasLever(s) && !claudeWaits(s) && autoDue(g.machine, GACHA.autoRate, now)) {
      thrift(s)
      if (autoSpins(s)) drop(s, 1)
    }
    landBalls(s)
    const { duel } = g
    if (duel.early !== null && !g.machine.balls.some((b) => b.call)) {
      const side = duel.early
      duel.early = null
      if (callOpen(s)) call(s, side)
    }
    noteBroke(s)
    holdChat(s, dt)
    feed(s)
  },
  handle(s, a) {
    const g = s.gacha
    switch (a.type) {
      case 'gacha/spin':
        if (s.clock.phase !== 'live' || s.clock.paused || computerOff(s)) return true
        if (drop(s, a.count)) g.handAt = s.clock.sec
        noteBroke(s)
        return true
      case 'gacha/call':
        call(s, a.side)
        return true
      case 'gacha/bet':
        if (!betsOpen(s).includes(a.bet)) return true
        g.bet = a.bet
        g.own = null
        g.insists = s.money.balance < a.bet * GACHA.autoLow
        return true
      case 'gacha/auto':
        if (!g.autoOwned) return true
        g.auto = a.on
        // His hands off the lever, the bet is the player's again.
        if (!a.on && g.own !== null) g.bet = g.own
        if (!a.on) g.own = null
        return true
      case 'gacha/buyAuto':
        if (!g.autoOwned && !afterwards(s)) g.autoOwned = charge(s, GACHA.autoPrice, 'autoSpin')
        return true
      default:
        return false
    }
  },
  // He says it aloud: LEFT, go left, left left left. In a longer sentence it is only a word.
  onEvent(s, ev) {
    if (ev.type !== 'stream/words' || ev.typed || ev.words.length > 3 || handsOnGame(s) !== 'gacha') return
    const said = [...ev.words].reverse().find((w) => w in SAID)
    if (said) call(s, SAID[said]!)
  },
  // Balls still falling were paid for: they land when the stream ends, and nobody sees them.
  onDayEnd(s) {
    for (const d of land(s.gacha.machine, Infinity)) pay(s, d)
    s.gacha.bigWin = null
    feed(s)
  },
}
