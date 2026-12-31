// After the show. First Streamr.tv, where everybody plays his game, until a key; then the picture he posts: the finished game, running, with his name and his
// face on it, and the receipt of the run. From there he goes on with the stream (user, 2026-12-31: "Anyhow, you can continue playing"), or begins a new run. A
// reload comes back to the page until he has done one of the two.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BUILDS, PIVOT, TIERS } from '../../builds'
import type { Cover, PlaytestReport } from '../../builds'
import { BuildView } from '../../builds/BuildView'
import { drawsGl } from '../../builds/drawsGl'
import { Logo } from '../../builds/titles/Logo'
import { ENDINGS } from '../../content/screens'
import type { EndingText, EndingWhen } from '../../content/screens'
import { useChannel } from '../../identity/record'
import { AllPlaying, DrawnGame, EndingCard } from '../../launch'
import type { RunReceipt } from '../../launch'
import { carried } from '../../sim/systems/build'
import { clockLabel, paceOf, scoreValue } from '../../sim/systems/clock'
import { isBroke } from '../../sim/systems/money'
import { bills, owns } from '../../sim/systems/stuff'
import type { GameState } from '../../sim/types'
import { gameOut } from '../audio/engine'
import { FACE_WIDE } from '../desk/grid'
import { fmtInt, fmtMoney } from '../format'
import { readBest, sensesClass } from '../save'
import { act, useGame } from '../store'
import { NewRunAsk, startOver } from './RunMenu'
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
    nonsense: bills(s).reduce((a, x) => a + x.price, 0),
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

/** What moves him, in the finished game too. */
const MOVES = /^(?:[wasd ]|Arrow\w+)$/i

/**
 * The finished game on autopilot, in the middle of it and with the hats he found, and its title: past the game's own, for the
 * card has one. Drawn small and shown large: it is the only thing that costs here.
 *
 * And it is his: the first key that moves him takes it over from where it is, and Esc gives it back. "That is the moment I wanted to play most", and W and D did nothing
 * (a stranger, 2026-12-29).
 */
function Finished({ s, seed, mine, onMine }: { s: GameState; seed: number; mine: boolean; onMine: (mine: boolean) => void }) {
  const id = useId()
  const { picture, room } = useRoom()
  const [run, setRun] = useState(0)
  const [gl] = useState(drawsGl)
  /** Whoever has it to the end, or gives it back, begins again: he at the title, the autopilot out on the road. */
  const [fromTitle, setFromTitle] = useState(false)
  const input = useMemo(() => {
    const { tier } = TIERS[FINISHED]!
    return { tier, seed: seed + run * 7919, bugs: [], ...carried(s, tier), at: fromTitle ? null : OPENS.at }
  }, [s, seed, run])
  const pressed = useRef<string | null>(null)
  useEffect(() => {
    if (!gl || mine) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.altKey || e.ctrlKey || e.metaKey || !MOVES.test(e.key)) return
      e.preventDefault()
      pressed.current = e.key
      onMine(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gl, mine])
  // The game listens from now on, and has not heard the key that began it.
  useEffect(() => {
    if (mine && pressed.current) window.dispatchEvent(new KeyboardEvent('keydown', { key: pressed.current }))
    pressed.current = null
  }, [mine])
  const over = ({ endReason }: PlaytestReport): void => {
    const goesOn = mine && endReason !== 'quit'
    setFromTitle(goesOn || (!mine && run > 0))
    if (!goesOn) onMine(false)
    setRun((r) => r + 1)
  }
  return (
    <>
      <div className="sm-finished" data-mine={mine || undefined} ref={picture}>
        {gl
          ? <BuildView key={run} input={input} underWay={fromTitle ? 0 : OPENS.after} bot={!mine} demo={!mine} keys={mine} cover={room?.face} spot={mine ? undefined : room?.spot} sound={mine ? gameOut : undefined} onReport={over} />
          : room && <DrawnGame spot={room.spot} />}
      </div>
      {gl && <p className="sm-finished-keys">{mine ? <><kbd>Esc</kbd>Let it roll</> : <><kbd>W</kbd>Play it</>}</p>}
      <svg className="sm-finished-title" data-mine={mine || undefined} viewBox="-30 -30 660 480" role="img" aria-label={BUILDS.bigCheese.title}>
        <Logo id={id} at={9} beta={false} narrow={false} />
      </svg>
    </>
  )
}

function Card({ s }: { s: GameState }) {
  const { name } = useChannel()
  const [mine, setMine] = useState(false)
  const [asks, setAsks] = useState(false)
  const goOn = (): void => act({ type: 'clock/goOn' })
  const ready = useScreenKeys((e) => {
    // In his own hands Enter is the game's, and on New run, which Tab gets to, it is that one's.
    if (e.key === 'Enter' && !mine && !asks && !(e.target instanceof HTMLButtonElement)) return goOn(), true
  }, GATES.ending)
  const receipt = runReceipt(s)
  return (
    <EndingCard
      game={<Finished s={s} seed={2 + 2 * (Math.abs(s.seed) % 500)} mine={mine} onMine={setMine} />}
      busy={mine}
      name={name}
      ending={pickEnding(s, receipt)}
      receipt={receipt}
      onGoOn={ready ? goOn : undefined}
      onNewRun={ready ? () => setAsks(true) : undefined}
      asks={asks && <NewRunAsk day={s.clock.day} onStartOver={startOver} onKeep={() => setAsks(false)} />}
    />
  )
}

/** `opens`: which of the two it opens on. */
export function EndingScreen({ opens = 'page' }: { opens?: 'page' | 'card' }) {
  const s = useGame()
  const [card, setCard] = useState(opens === 'card')
  return card ? <Card s={s} /> : <Playing s={s} onNext={() => setCard(true)} />
}
