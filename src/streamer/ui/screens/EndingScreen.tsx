// After the show the run is over (user, 2026-12-19: "let's not have a time limit or fail state": publishing is the only end).
// First Streamr.tv, where everybody plays his game, until a key; then the picture he posts: the finished game, running, with his
// name and his face on it, and the receipt of the run. A reload comes back to the page, for as long as he starts no new run.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BUILDS, PIVOT, TIERS } from '../../builds'
import type { Cover } from '../../builds'
import { BuildView } from '../../builds/BuildView'
import { drawsGl } from '../../builds/MouseView'
import { Logo } from '../../builds/titles/Logo'
import { ENDINGS } from '../../content/screens'
import { GOODS } from '../../content/stuff'
import type { EndingText, EndingWhen } from '../../content/screens'
import { logInForNewRun, useChannel } from '../../identity/record'
import { AllPlaying, DrawnGame, EndingCard } from '../../launch'
import type { RunReceipt } from '../../launch'
import { carried } from '../../sim/systems/build'
import { clockLabel, paceOf, scoreValue } from '../../sim/systems/clock'
import { isBroke } from '../../sim/systems/money'
import { owns } from '../../sim/systems/stuff'
import type { GameState } from '../../sim/types'
import { FACE_WIDE } from '../desk/grid'
import { fmtInt, fmtMoney } from '../format'
import { readBest, sensesClass } from '../save'
import { newGame, useGame } from '../store'
import { GATES, useScreenKeys } from './useScreenKeys'
import './ending.css'

/** What the run did, for the receipt and the ending's words. */
export function runReceipt(s: GameState): RunReceipt {
  const score = s.clock.score!
  const best = readBest()[sensesClass(s)]
  return {
    day: score.day,
    time: clockLabel(score.sec),
    ...(best && { best: scoreValue(best) === scoreValue(score) ? 'THIS ONE' : `DAY ${best.day} · ${clockLabel(best.sec)}` }),
    longestFall: Math.round(s.build.run.fall),
    bugsFound: s.build.run.bugs,
    gamesDeleted: PIVOT - 1, // every build before the mouse but the empty Baseplate
    biggestWin: s.gacha.most,
    faster: s.chat.faster,
    things: s.stuff.owned.length,
    nonsense: s.stuff.owned.reduce((a, x) => a + GOODS[x.id].price, 0),
    tokens: s.money.tokens,
    net: s.money.earned - s.money.spent,
  }
}

const HOLDS: Record<EndingWhen, (s: GameState, r: RunReceipt) => boolean> = {
  early: (_, r) => paceOf(r.day) === 'early',
  late: (_, r) => paceOf(r.day) === 'late',
  broke: isBroke,
  rich: (s) => s.money.balance >= 150_000,
  fell: (_, r) => r.longestFall >= 10,
  ball: (_, r) => r.biggestWin >= 20_000,
  bugs: (_, r) => r.bugsFound >= 14,
  faster: (_, r) => r.faster >= 150,
  autoSpin: (s) => s.gacha.autoOwned,
  fans: (s) => s.audience.fans >= 100_000,
  horse: (s) => owns(s, 'horse'),
  bird: (s) => owns(s, 'parrot'),
}

/** Published early is what the ending is about; else one of the things that hold, by the run's seed. */
export function pickEnding(s: GameState, r: RunReceipt): EndingText {
  const about = ENDINGS.filter((e) => e.when && HOLDS[e.when](s, r))
  const early = about.filter((e) => e.when === 'early')
  const pool = early.length > 0 ? early : about.length > 0 ? about : ENDINGS.filter((e) => !e.when)
  const { title, text } = pool[Math.abs(s.seed) % pool.length]!
  const v: Record<string, string> = {
    day: String(r.day),
    money: fmtMoney(s.money.balance),
    fans: fmtInt(s.audience.fans),
    fall: fmtInt(r.longestFall),
    win: fmtMoney(r.biggestWin),
    bugs: fmtInt(r.bugsFound),
    faster: fmtInt(r.faster),
    playing: fmtInt(s.build.launch!.playing),
  }
  return { title, text: text.replace(/\{(\w+)\}/g, (a, k: string) => v[k] ?? a) }
}

/** Seconds since this was mounted, twelve times a second: as often as the page's little pictures move. */
function useSeconds(): number {
  const [at, setAt] = useState(0)
  useEffect(() => {
    const from = performance.now()
    let raf = requestAnimationFrame(function frame(now) {
      setAt(Math.max(0, Math.floor(((now - from) / 1000) * 12) / 12))
      raf = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(raf)
  }, [])
  return at
}

/** Of those who play it already, so many more join every second. */
const JOIN_PER_SEC = 1 / 20_000

function Playing({ s, onNext }: { s: GameState; onNext: () => void }) {
  const { name } = useChannel()
  const at = useSeconds()
  const ready = useScreenKeys((e) => {
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return
    onNext()
    return true
  }, GATES.playing)
  const { playing } = s.build.launch!
  return (
    <div style={{ display: 'contents' }} onClick={ready ? onNext : undefined}>
      <AllPlaying at={at} name={name} playing={playing + Math.floor(playing * JOIN_PER_SEC * at)} />
    </div>
  )
}

/** The card's picture opens here, so many seconds later: on the road that plays the tune, on his way to the prairie. An even seed goes
 * there (world/isle/tour.ts). */
const OPENS = { at: { at: [-26, 4.2, 169], yaw: Math.PI }, after: 5.4 } as const
const FINISHED = TIERS.length - 1

/** What else is on the card's picture: your face (.ln-author) in its corner, and between that and the title the room for him and all his hats. */
function useRoom() {
  const picture = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState<{ face: Cover; spot: { x: number; foot: number; top: number } } | null>(null)
  useLayoutEffect(() => {
    const el = picture.current!
    const measure = (): void => {
      const { clientWidth: w, clientHeight: h } = el
      const wide = Math.min(0.347 * h, 0.1 * w + 0.17 * h)
      const high = wide / FACE_WIDE
      // As .sm-finished-title has it (ending.css): on the right, or in a tall picture over him.
      const tall = w / h < 1.2
      const title = tall ? Math.min(0.54 * h, 0.92 * w) : Math.min(0.78 * h, 0.177 * w + 0.47 * h, 0.92 * w)
      const spot = tall ? { x: (wide + w) / 2, foot: 0.93 * h, top: 0.07 * h + 0.73 * title } : { x: (wide + 0.985 * w - title) / 2, foot: 0.88 * h, top: 0.09 * h }
      setRoom({ face: { x: 0, y: h - high, w: wide, h: high }, spot })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return { picture, room }
}

/**
 * The finished game on autopilot, in the middle of it and with the hats he found, and its title: past the game's own, for the
 * card has one. Drawn small and shown large: it is the only thing that costs here.
 */
function Finished({ s, seed }: { s: GameState; seed: number }) {
  const id = useId()
  const { picture, room } = useRoom()
  const [run, setRun] = useState(0)
  const [gl] = useState(drawsGl)
  const input = useMemo(() => {
    const { tier } = TIERS[FINISHED]!
    return { tier, seed: seed + run * 7919, bugs: [], ...carried(s, tier), at: run === 0 ? OPENS.at : null }
  }, [s, seed, run])
  return (
    <>
      <div className="sm-finished" ref={picture}>
        {gl
          ? <BuildView key={run} input={input} underWay={run === 0 ? OPENS.after : 0} bot demo keys={false} cover={room?.face} spot={room?.spot} onReport={() => setRun((r) => r + 1)} />
          : room && <DrawnGame spot={room.spot} />}
      </div>
      <svg className="sm-finished-title" viewBox="-30 -30 660 480" role="img" aria-label={BUILDS.bigCheese.title}>
        <Logo id={id} at={9} beta={false} narrow={false} />
      </svg>
    </>
  )
}

function Card({ s }: { s: GameState }) {
  const { name } = useChannel()
  const again = (): void => {
    newGame()
    logInForNewRun()
  }
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return again(), true
  }, GATES.ending)
  const receipt = runReceipt(s)
  return (
    <EndingCard
      game={<Finished s={s} seed={2 + 2 * (Math.abs(s.seed) % 500)} />}
      name={name}
      ending={pickEnding(s, receipt)}
      receipt={receipt}
      onNewRun={ready ? again : undefined}
    />
  )
}

/** `opens`: which of the two it opens on. */
export function EndingScreen({ opens = 'page' }: { opens?: 'page' | 'card' }) {
  const s = useGame()
  const [card, setCard] = useState(opens === 'card')
  return card ? <Card s={s} /> : <Playing s={s} onNext={() => setCard(true)} />
}
