// A game of the open world in the Roblox window: the world's own picture, driven by the playtest, with what the game lays
// over it. While it is fetched and its map is built, its title and a line.
import { forwardRef, lazy, Suspense, useEffect, useImperativeHandle, useRef, useState, type ForwardedRef, type MutableRefObject } from 'react'
import { Breaks } from '../world/breaks'
import { Film, open as openFilm, remember, Ribbon, touched, type Tape } from '../world/film'
import type { Act, Look, State } from '../world/types'
import { moment, wouldStamp } from './core'
import { GameWindow } from './GameWindow'
import { drawsGl } from './drawsGl'
import { playtestReport } from './playtest'
import { still, TitleCard } from './titles'
import type { TitleBuild } from './titles'
import type { BuildConfig, WorldTest } from './types'
import { usePlaytest, type BuildViewHandle, type BuildViewProps } from './usePlaytest'
import { anew, botWorld, createWorldTest, neverPlayed, stepWorldTest, takeUp, worldKeys, worldPlays, type Loaded } from './worldGame'
import { load, loaded } from './worldLoad'

type Props = BuildViewProps & { cfg: BuildConfig }

const Picture = lazy(() => import('./WorldPicture'))

/** While the map is built: one line, as he would say it. */
const LOADING: Record<TitleBuild, string> = {
  trailWest: 'Feeding the ox',
  carGame: 'Cutting out the car',
  coneRally: 'Putting out the cones',
  flipLot: 'Pumping up the tyres',
  lastExit: 'Everybody back in the car',
  mouseGame: 'Deleting everything',
  bigCheeseBeta: 'Putting the island back',
  bigCheese: 'Putting the island back',
  alp: 'The sun is coming up',
}
const FAILED = 'It did not load. Reload the page: you go on from here.'

/** Lets everything else that waits have its turn. */
const rest = () => new Promise<void>((go) => setTimeout(go))

/** The autopilot plays so many seconds of it before the first picture, a slice at a time. */
async function playedFor(sec: number, s: WorldTest, g: Loaded): Promise<WorldTest> {
  for (let i = 0; i < sec * 60; i++) {
    stepWorldTest(s, g, botWorld(s, g), true)
    if (i % 10 === 0) await rest()
  }
  return s
}

/** Seconds he looks at you before he yawns, and to the next look. */
const YAWNS = { after: 6, every: 9 }

/**
 * The world as it stands while you type, `sec` into it: it is still, but he takes his eyes off it and looks at you, and if you
 * have a lot to say he yawns. `gone`: so long ago he went back to it.
 */
function listening(s: State, sec: number, gone: number | null): State {
  const from = (at: number): number => Math.round(s.tick - 60 * (sec - at))
  const look: Act = { kind: 'look', tick: from(0) }
  if (gone !== null) return gone > 0.15 ? s : { ...s, acting: { seen: s.act ?? null, from: look, tick: s.tick - Math.round(60 * gone) } }
  const round = Math.floor(sec / YAWNS.every) * YAWNS.every
  const yawns = sec - round >= YAWNS.after
  const act: Act = yawns ? { kind: 'yawn', tick: from(round + YAWNS.after) } : look
  return { ...s, act, acting: yawns ? { seen: look, from: null, tick: s.tick } : undefined }
}

interface Got {
  which: string
  g: Loaded | null
  begun?: WorldTest
}

/** So often a game may break and begin anew; after that its window says that it has crashed (ui/windows/BodyBoundary.tsx). */
const BREAKS = 2

export const WorldGameView = forwardRef<BuildViewHandle, Props>(function WorldGameView(props, ref) {
  const { cfg, input, underWay } = props
  const { id } = cfg
  const { level = 0 } = input
  const which = `${id} ${level}`
  const [got, setGot] = useState<Got>(() => ({ which, g: underWay ? null : loaded(id, level) }))
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let here = true
    const begin = async (): Promise<void> => {
      const g = await load(id, level, rest)
      const begun = underWay ? await playedFor(underWay, createWorldTest(cfg, input, g), g) : undefined
      if (here) setGot({ which, g, begun })
    }
    begin().catch((e) => {
      console.error(e)
      if (here) setFailed(true)
    })
    return () => {
      here = false
    }
  }, [which])
  const g = got.which === which ? got.g : null // another round may be on another map
  /** The playtest as it stands; and as it stood when the game last broke. */
  const now = useRef<WorldTest | null>(null)
  const [broke, setBroke] = useState<Broke>({ times: 0, test: null })
  if (!g) return <Wait ref={ref} failed={failed} {...props} />
  const play = <Play key={`${g.w.map.id} ${broke.times}`} ref={ref} g={g} begun={got.begun} now={now} broke={broke} {...props} />
  // Whatever breaks in a game, on the screen or in its rules, is not the end of the playtest.
  return broke.times < BREAKS ? <Breaks key={broke.times} then={() => setBroke({ times: broke.times + 1, test: now.current })}>{play}</Breaks> : play
})

interface Broke {
  times: number
  test: WorldTest | null
}
type PlayProps = Props & { g: Loaded; begun?: WorldTest; now: MutableRefObject<WorldTest | null>; broke: Broke }

function Play_({ g, begun, now, broke, cfg, ...props }: PlayProps, ref: ForwardedRef<BuildViewHandle>) {
  const { input, demo = false, cover = null, sound, talking = false, paused = false, waits = false } = props
  /** When you began to type, and when you were done, by the page's clock. */
  const typed = useRef<{ at: number; done: number | null } | null>(null)
  if (waits && typed.current?.done !== null) typed.current = { at: performance.now(), done: null }
  if (!waits && typed.current?.done === null) typed.current.done = performance.now()
  /** The painter gets ready before its first picture, and the game waits for that. */
  const [seen, setSeen] = useState(false)
  const [gl] = useState(drawsGl)
  const [from] = useState(() => {
    const { test, times } = broke
    // Where he stood, and if it breaks there again, from the beginning.
    if (test) return { drive: anew(test, cfg, input, g, times === 1), sent: test.forgot + test.moments.length }
    const { drive, sent } = props.from ?? {}
    return drive && 'world' in drive ? { drive: takeUp(drive, cfg, input, g), sent: sent! } : null
  })
  /** The last forty seconds as a film (key C): the playtest stands still under it. */
  const [film, setFilm] = useState<Tape | null>(null)
  const clip = (s = state()): void => {
    const tape = demo || props.bot || s.phase === 'over' ? null : openFilm()
    if (!tape) return
    setFilm(tape)
    // Chat had said so all along.
    moment(s, { kind: 'wow', t: s.t, weight: 4 })
  }
  const { state, advance, report } = usePlaytest<WorldTest>({ ...props, keys: props.keys !== false && !film, from }, ref, {
    begin: () => begun ?? createWorldTest(cfg, input, g),
    onKey: (_, s, e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key.toLowerCase() === 'c' && !s.world.inside) return clip(s)
      press(e.key, s)
    },
    keepsEsc: (s) => !!s.world.inside || !!g.game.esc?.(s.world.game, s.world),
    frame: (s) => {
      s.world.lit = props.ships?.(wouldStamp(s)) ?? false
      s.world.finish = input.finish
    },
    tick: (s, held, bot) => {
      const i = bot ? botWorld(s, g) : worldKeys(held)
      const plays = !bot && worldPlays(s, i, g)
      stepWorldTest(s, g, i, bot)
      if (!bot && !demo) remember(g.w, g.game, s.world, i)
      return plays
    },
  })
  now.current = state()
  const press = (key: string, s = state()): void => {
    if (s.phase === 'drive') g.game.key?.(s.world.game, key, s.world, g.w)
    touched()
  }
  // With nothing to draw it, the playtest still runs.
  useEffect(() => {
    if (gl) return
    let raf = requestAnimationFrame(function frame(now) {
      advance(now)
      raf = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(raf)
  }, [gl])
  const look: Look = { style: g.game.style, finish: input.finish, face: cover, spot: props.spot }
  return (
    <GameWindow s={state()} props={props} noGl={!gl && !demo}>
      <div className="bv-canvas" onPointerDown={report}>
        {!gl && <TitleCard build={cfg.id as TitleBuild} at={still} />}
        {gl && (
          <Suspense fallback={null}>
            <Picture
              g={g}
              indoors={() => !!g.game.indoors?.(state().world.game)}
              frame={(now) => {
                const s = advance(now).world
                const t = typed.current
                const clock = performance.now()
                return t ? listening(s, ((t.done ?? clock) - t.at) / 1000, t.done === null ? null : (clock - t.done) / 1000) : s
              }}
              look={look}
              press={demo || state().phase === 'over' ? undefined : press}
              talking={talking}
              drawn={(canvas) => {
                // The card stays until there is a picture: it had gone with the first try at one, and behind it it was black for as long as that took (2027-01-01).
                if (!seen) setSeen(true)
                if (!demo) props.onDrawn?.(canvas)
              }}
              sound={() => (sound && !props.bot && !paused && state().phase !== 'over' ? sound() : null)}
            />
          </Suspense>
        )}
        {gl && !demo && !props.bot && <div className="bv-clip" onPointerDown={(e) => e.stopPropagation()}><Ribbon press={() => clip()} /></div>}
        {film && <Suspense fallback={null}><Film tape={film} close={() => setFilm(null)} sound={() => sound?.() ?? null} /></Suspense>}
        {gl && !seen && <Card cfg={cfg} bare={props.underWay !== undefined} />}
      </div>
    </GameWindow>
  )
}
const Play = forwardRef(Play_)

/** Before there is anything to play. Esc ends a playtest here too. */
const Wait = forwardRef<BuildViewHandle, Props & { failed: boolean }>(function Wait({ failed, cfg, input, underWay, onReport, keys, paused }, ref) {
  const over = useRef(false)
  const quit = (): void => {
    if (over.current) return
    over.current = true
    onReport(playtestReport(neverPlayed(cfg, input)))
  }
  useImperativeHandle(ref, () => ({ report: () => [], say: () => [], quit, state: () => null }))
  const listens = keys !== false && !paused
  useEffect(() => {
    if (!listens) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      if (!e.repeat) quit()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [listens])
  return (
    <div className={`bv bv-${cfg.id}`} data-phase="loading">
      <Card cfg={cfg} failed={failed} bare={underWay !== undefined} />
    </div>
  )
})

/** `bare`: whoever shows it has put a title on it already. */
function Card({ cfg, failed = false, bare = false }: { cfg: BuildConfig; failed?: boolean; bare?: boolean }) {
  const build = cfg.id as TitleBuild
  if (bare) return <div className="bv-wait bare" />
  return (
    <div className="bv-wait">
      <TitleCard build={build} at={still} loading />
      <p role="status" className={failed ? 'failed' : ''}>
        {failed ? FAILED : LOADING[build]}
      </p>
    </div>
  )
}
