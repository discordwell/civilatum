// Gacha Gamblor alone, at ?game=streamer&only=gacha, with a pretend wallet in the parent's place: it spins the
// engine, charges bets, banks payouts as balls land and runs auto-spin, as the simulation will.
//
// URL: seed=<n> (default 1), size=<w>x<h> or fill (default 520x620), auto=off|on|none (default off: owned, off),
// money=<dollars> (default 20000), bet=<dollars> (default 100), mute=1, win=legendary|jackpot (a big win a second after
// loading), at=<sec> (with win: that second of it, held still), run=<n> (so many called right in a row), closed=<n> (how
// often he has been closed), still=1 (nobody calls: his face as the work row's card has it). Keys while the board has focus: ← and → call a ball, Space spins, X spins ×10, A switches
// auto-spin, [ and ] change the bet. `window.gacha` holds a snapshot, `spin(count)` and `call(right)`.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAudio } from './audio'
import { BIG_WIN_SEC, bigWinOf, earnsShow, isBig, showOn } from './bigwin'
import type { BigSlot, BigWin } from './bigwin'
import { CLOSING } from './duel/times'
import { autoDue, createMachine, dropRate, land, rig, spin } from './engine'
import { SLOT_LOOK } from './draw'
import { GachaView } from './GachaView'
import { sideOf } from './board'
import type { DropRate, GachaDrop, Side, Slot, SpinCount } from './types'
import './part.css'

/** economy.md's bet ladder. */
const BETS = [20, 100, 500, 2500]
/** SPEC 10: auto-spin drops one ball a second. */
const AUTO_RATE = 1

interface Params {
  seed: number
  size: { w: number; h: number } | 'fill'
  auto: boolean | undefined
  money: number
  bet: number
  mute: boolean
  win: BigSlot | null
  at: number | null
  run: number
  closed: number
  still: boolean
}

function readParams(search: string): Params {
  const q = new URLSearchParams(search)
  const num = (k: string, d: number) => {
    const v = Number(q.get(k))
    return q.has(k) && Number.isFinite(v) ? v : d
  }
  const sizeM = /^(\d+)x(\d+)$/.exec(q.get('size') ?? '')
  const autoQ = q.get('auto')
  const auto = autoQ === 'none' ? undefined : autoQ === 'on'
  const bet = num('bet', 100)
  return {
    seed: Math.floor(num('seed', 1)),
    size: q.get('size') === 'fill' ? 'fill' : sizeM ? { w: Number(sizeM[1]), h: Number(sizeM[2]) } : { w: 520, h: 620 },
    auto,
    money: num('money', 20_000),
    bet: BETS.includes(bet) ? bet : 100,
    mute: q.get('mute') === '1',
    win: q.get('win') === 'jackpot' ? 'jackpot' : q.get('win') === 'legendary' ? 'legendary' : null,
    run: num('run', 0),
    closed: num('closed', 0),
    still: q.get('still') === '1',
    at: q.has('at') ? Math.max(0, Math.min(BIG_WIN_SEC - 0.01, num('at', 0))) : null,
  }
}

interface Tally {
  spent: number
  won: number
  drops: number
  landed: number
  best: Slot | null
  last: Slot | null
  jackpots: number
}

const RANK: Slot[] = ['common', 'rare', 'epic', 'legendary', 'jackpot']
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

export default function GachaPart() {
  const q = useMemo(() => readParams(location.search), [])
  const audio = useAudio(q.mute, 0.9)
  const t0 = useRef(performance.now())
  const clock = useMemo(
    () => () => {
      const now = (performance.now() - t0.current) / 1000
      const w = bigWinRef.current
      return w && q.at !== null ? w.at + q.at : now
    },
    [q],
  )
  const machine = useRef(createMachine(q.seed))
  const [bigWin, setBigWin] = useState<BigWin | null>(null)
  const bigWinRef = useRef(bigWin)
  bigWinRef.current = bigWin
  const wallet = useRef(q.money)
  const tally = useRef<Tally>({ spent: 0, won: 0, drops: 0, landed: 0, best: null, last: null, jackpots: 0 })
  const [bet, setBet] = useState(q.bet)
  const betRef = useRef(bet)
  betRef.current = bet
  const [auto, setAuto] = useState<boolean | undefined>(q.auto)
  const autoRef = useRef(auto)
  autoRef.current = auto
  const [drops, setDrops] = useState<readonly GachaDrop[]>([])
  const [rate, setRate] = useState<DropRate>(() => dropRate(machine.current, 0))
  const [, redraw] = useState(0)

  /** The parent's half of a spin: check the money, spin the engine, charge the bet. */
  const duel = useRef<{ run: number; closed: number; closedAt: number | null }>({ run: q.run, closed: q.closed, closedAt: null })
  const shut = () => duel.current.closedAt !== null && clock() - duel.current.closedAt < CLOSING.open
  const trySpin = (count: SpinCount, side?: Side): boolean => {
    const cost = betRef.current * count
    if (wallet.current < cost || shut()) return false
    const got = spin(machine.current, betRef.current, count, clock(), side)
    if (!got) return false
    wallet.current -= got.cost
    tally.current.spent += got.cost
    tally.current.drops += got.drops.length
    setDrops([...machine.current.balls])
    redraw((n) => n + 1)
    return true
  }
  const trySpinRef = useRef(trySpin)
  trySpinRef.current = trySpin

  // The parent's tick: auto-spin, then bank whatever has landed.
  useEffect(() => {
    let lastRate = 0
    const id = setInterval(() => {
      const now = clock()
      const m = machine.current
      const a = autoRef.current
      if (a && autoDue(m, AUTO_RATE, now)) trySpinRef.current(1)
      const landed = land(m, now)
      if (landed.length > 0) {
        const t = tally.current
        for (const d of landed) {
          wallet.current += d.payout
          t.won += d.payout
          t.landed++
          t.last = d.slot
          if (d.slot === 'jackpot') t.jackpots++
          if (d.call) {
            const k = duel.current
            k.run = d.slot === 'jackpot' || sideOf(d) === d.call.side ? k.run + 1 : 0
            if (k.run >= 10) duel.current = { run: 0, closed: k.closed + 1, closedAt: now }
          }
          if (isBig(d.slot) && earnsShow(bigWinRef.current, d.slot, now)) setBigWin(bigWinOf(d, d.slot, now))
          if (t.best === null || RANK.indexOf(d.slot) > RANK.indexOf(t.best)) t.best = d.slot
        }
        setDrops([...m.balls])
        redraw((n) => n + 1)
      }
      if (now - lastRate > 0.25) {
        lastRate = now
        setRate(dropRate(m, now))
      }
    }, 50)
    return () => clearInterval(id)
  }, [clock])

  useEffect(() => {
    if (!q.win || machine.current.nextId > 1) return // once, though React's StrictMode runs this twice
    rig(machine.current, q.win, q.bet, clock() + 0.2)
    setDrops([...machine.current.balls])
  }, [q, clock])

  // A snapshot for scripts that drive the page.
  useEffect(() => {
    const w = window as unknown as { gacha?: unknown }
    w.gacha = {
      spin: (count: SpinCount = 1) => trySpinRef.current(count),
      /** Calls the next ball right, or wrong. */
      call: (right = true) => trySpinRef.current(1, (right ? machine.current.tell.side : -machine.current.tell.side) as Side),
      snapshot: () => ({
        wallet: wallet.current,
        ...tally.current,
        bet: betRef.current,
        auto: autoRef.current ?? null,
        onBoard: machine.current.balls.length,
        rate: dropRate(machine.current, clock()),
      }),
    }
  }, [clock])

  // The board takes the keyboard from the start, so Space spins without a click first.
  useEffect(() => {
    ;(document.querySelector('.gg') as HTMLElement | null)?.focus()
  }, [])

  const t = tally.current
  const box = q.size === 'fill' ? undefined : { width: q.size.w, height: q.size.h }
  const ret = t.spent > 0 ? t.won / t.spent : null
  return (
    <div className={`ggp${q.size === 'fill' ? ' ggp-fill' : ''}`}>
      <div className="ggp-window" style={box} data-testid="gacha-window">
        <GachaView
          drops={drops}
          show={showOn(bigWin, clock()) ? bigWin : null}
          clock={clock}
          bet={bet}
          bets={BETS}
          onBet={setBet}
          onSpin={(count) => trySpin(count)}
          onCall={(side) => trySpin(1, side)}
          duel={{
            tell: machine.current.tell,
            ball: machine.current.nextId,
            run: duel.current.run,
            closed: duel.current.closed,
            closedAt: duel.current.closedAt,
            open: !q.still && !shut() && !drops.some((d) => d.call),
            early: null,
          }}
          arrows={!q.still}
          money={wallet.current}
          auto={auto}
          onAuto={setAuto}
          audio={audio}
        />
      </div>
      <aside className="ggp-side" aria-label="Pretend wallet">
        <h1>Pretend wallet</h1>
        <dl>
          <dt>Wallet</dt>
          <dd data-testid="wallet">{money(wallet.current)}</dd>
          <dt>Spent</dt>
          <dd data-testid="spent">{money(t.spent)}</dd>
          <dt>Won</dt>
          <dd data-testid="won">{money(t.won)}</dd>
          <dt>Return</dt>
          <dd data-testid="return">{ret === null ? '-' : ret.toFixed(2)}</dd>
          <dt>Drops</dt>
          <dd data-testid="drops">
            {t.landed} <small>landed of {t.drops}</small>
          </dd>
          <dt>Drop rate</dt>
          <dd data-testid="rate">
            {rate.perSec.toFixed(2)}/s <small>{rate.idle ? 'idle' : 'busy'}</small>
          </dd>
          <dt>Best</dt>
          <dd data-testid="best" style={t.best ? { color: SLOT_LOOK[t.best].fill } : undefined}>
            {t.best ? SLOT_LOOK[t.best].name : '-'}
          </dd>
        </dl>
        <p>
          Space spins, X spins ×10, A switches auto-spin, [ and ] change the bet, while the board has focus.
          <br />
          <code>?seed=7&amp;size=440x300&amp;auto=on&amp;money=5000&amp;bet=500&amp;mute=1</code>
          <br />
          <code>?win=jackpot</code> or <code>?win=legendary</code> plays a big win at once
        </p>
      </aside>
    </div>
  )
}
