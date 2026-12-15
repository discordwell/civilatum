// Gacha Gamblor alone, at ?game=streamer&only=gacha, with a pretend wallet in the parent's place: it spins the
// engine, charges bets, banks payouts as balls land and runs auto-spin, as the simulation will.
//
// URL: seed=<n> (default 1), size=<w>x<h> or fill (default 520x620), auto=0|0.5|1|1.5|none (default 0: owned, off),
// money=<dollars> (default 20000), bet=<dollars> (default 100), mute=1. Keys while the board has focus: Space spins,
// X spins ×10, A steps auto-spin, [ and ] change the bet. `window.gacha` holds a snapshot and `spin(count)`.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Out } from '../../ui/audio/synth'
import { autoDue, createMachine, dropRate, land, spin } from './engine'
import { SLOT_LOOK } from './draw'
import { GachaView } from './GachaView'
import type { AutoRate, DropRate, GachaDrop, Slot, SpinCount } from './types'
import './part.css'

/** economy.md's bet ladder. */
const BETS = [20, 100, 500, 2500]
const AUTO_RATES: AutoRate[] = [0, 0.5, 1, 1.5]

interface Params {
  seed: number
  size: { w: number; h: number } | 'fill'
  auto: AutoRate | undefined
  money: number
  bet: number
  mute: boolean
}

function readParams(search: string): Params {
  const q = new URLSearchParams(search)
  const num = (k: string, d: number) => {
    const v = Number(q.get(k))
    return q.has(k) && Number.isFinite(v) ? v : d
  }
  const sizeM = /^(\d+)x(\d+)$/.exec(q.get('size') ?? '')
  const autoQ = q.get('auto')
  const auto = autoQ === 'none' ? undefined : (AUTO_RATES.find((r) => r === Number(autoQ ?? 0)) ?? 0)
  const bet = num('bet', 100)
  return {
    seed: Math.floor(num('seed', 1)),
    size: q.get('size') === 'fill' ? 'fill' : sizeM ? { w: Number(sizeM[1]), h: Number(sizeM[2]) } : { w: 520, h: 620 },
    auto,
    money: num('money', 20_000),
    bet: BETS.includes(bet) ? bet : 100,
    mute: q.get('mute') === '1',
  }
}

/** The page's own audio: a master level into a gentle compressor. Created at once, woken by the first press. */
function useAudio(mute: boolean): Out | null {
  const [out, setOut] = useState<Out | null>(null)
  useEffect(() => {
    if (mute || typeof AudioContext === 'undefined') return
    const ctx = new AudioContext()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 4
    comp.attack.value = 0.004
    comp.release.value = 0.2
    const master = ctx.createGain()
    master.gain.value = 0.9
    master.connect(comp)
    comp.connect(ctx.destination)
    const wake = () => void ctx.resume()
    window.addEventListener('pointerdown', wake, { capture: true })
    window.addEventListener('keydown', wake, { capture: true })
    setOut({ ctx, dest: master })
    return () => {
      window.removeEventListener('pointerdown', wake, { capture: true })
      window.removeEventListener('keydown', wake, { capture: true })
      void ctx.close()
    }
  }, [mute])
  return out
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
  const audio = useAudio(q.mute)
  const t0 = useRef(performance.now())
  const clock = useMemo(() => () => (performance.now() - t0.current) / 1000, [])
  const machine = useRef(createMachine(q.seed))
  const wallet = useRef(q.money)
  const tally = useRef<Tally>({ spent: 0, won: 0, drops: 0, landed: 0, best: null, last: null, jackpots: 0 })
  const [bet, setBet] = useState(q.bet)
  const betRef = useRef(bet)
  betRef.current = bet
  const [auto, setAuto] = useState<AutoRate | undefined>(q.auto)
  const autoRef = useRef(auto)
  autoRef.current = auto
  const [drops, setDrops] = useState<readonly GachaDrop[]>([])
  const [rate, setRate] = useState<DropRate>(() => dropRate(machine.current, 0))
  const [, redraw] = useState(0)

  /** The parent's half of a spin: check the money, spin the engine, charge the bet. */
  const trySpin = (count: SpinCount): boolean => {
    const cost = betRef.current * count
    if (wallet.current < cost) return false
    const got = spin(machine.current, betRef.current, count, clock())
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
      if (a && autoDue(m, a, now)) trySpinRef.current(1)
      const landed = land(m, now)
      if (landed.length > 0) {
        const t = tally.current
        for (const d of landed) {
          wallet.current += d.payout
          t.won += d.payout
          t.landed++
          t.last = d.slot
          if (d.slot === 'jackpot') t.jackpots++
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

  // A snapshot for scripts that drive the page.
  useEffect(() => {
    const w = window as unknown as { gacha?: unknown }
    w.gacha = {
      spin: (count: SpinCount = 1) => trySpinRef.current(count),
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
          clock={clock}
          bet={bet}
          bets={BETS}
          onBet={setBet}
          onSpin={(count) => trySpin(count)}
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
          Space spins, X spins ×10, A steps auto-spin, [ and ] change the bet, while the board has focus.
          <br />
          <code>?seed=7&amp;size=440x300&amp;auto=1&amp;money=5000&amp;bet=500&amp;mute=1</code>
        </p>
      </aside>
    </div>
  )
}
