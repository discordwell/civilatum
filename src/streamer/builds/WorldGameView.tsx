// A game of the open world in the Roblox window: the world's own picture, driven by the playtest, with what the game lays
// over it. While it is fetched and its map is built, its title and a line.
import { forwardRef, lazy, Suspense, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Look } from '../world/types'
import { wouldStamp } from './core'
import { GameWindow } from './GameWindow'
import { drawsGl } from './MouseView'
import { playtestReport } from './playtest'
import { still, TitleCard } from './titles'
import type { TitleBuild } from './titles'
import type { BuildConfig, WorldTest } from './types'
import { usePlaytest, type BuildViewHandle, type BuildViewProps } from './usePlaytest'
import { botWorld, createWorldTest, goesOn, neverPlayed, stepWorldTest, worldKeys, worldPlays, type Loaded } from './worldGame'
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
}
const FAILED = 'It did not load. Reload the page: you go on from here.'

/** Lets everything else that waits have its turn. */
const rest = () => new Promise<void>((go) => setTimeout(go))

export const WorldGameView = forwardRef<BuildViewHandle, Props>(function WorldGameView(props, ref) {
  const { id } = props.cfg
  const { level = 0 } = props.input
  const which = `${id} ${level}`
  const [got, setGot] = useState(() => ({ which, g: loaded(id, level) }))
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let here = true
    load(id, level, rest).then((g) => here && setGot({ which, g }), (e) => {
      console.error(e)
      if (here) setFailed(true)
    })
    return () => {
      here = false
    }
  }, [which])
  const g = got.which === which ? got.g : null // another round may be on another map
  return g ? <Play key={g.w.map.id} ref={ref} g={g} {...props} /> : <Wait ref={ref} failed={failed} {...props} />
})

function Play_({ g, cfg, ...props }: Props & { g: Loaded }, ref: React.ForwardedRef<BuildViewHandle>) {
  const { input, demo = false, cover = null, underWay, sound, talking = false, paused = false } = props
  const [gl] = useState(drawsGl)
  /** Silent while the autopilot plays. */
  const byHand = useRef(false)
  const [from] = useState(() => {
    const d = props.from?.drive
    return d && 'world' in d && goesOn(d, g) ? props.from : null
  })
  const { state, advance, report } = usePlaytest<WorldTest>({ ...props, from }, ref, {
    begin: () => {
      const s = createWorldTest(cfg, input, g)
      for (let i = 0; i < (underWay ?? 0) * 60; i++) stepWorldTest(s, g, botWorld(s, g), true)
      return s
    },
    onKey: (_, s, e) => {
      if (!e.altKey && !e.ctrlKey && !e.metaKey) press(e.key, s)
    },
    frame: (s) => {
      s.world.lit = props.ships?.(wouldStamp(s)) ?? false
    },
    tick: (s, held, bot) => {
      byHand.current = !bot
      const i = bot ? botWorld(s, g) : worldKeys(held)
      const plays = !bot && worldPlays(s, i, g)
      stepWorldTest(s, g, i, bot)
      return plays
    },
  })
  const press = (key: string, s = state()): void => {
    if (s.phase === 'drive') g.game.key?.(s.world.game, key, s.world, g.w)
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
  const look: Look = { style: g.game.style, finish: input.finish, face: cover }
  return (
    <GameWindow s={state()} props={props} noGl={!gl}>
      <div className="bv-canvas" onPointerDown={report}>
        {gl && (
          <Suspense fallback={<Card cfg={cfg} />}>
            <Picture g={g} now={state().world} frame={(now) => advance(now).world} look={look} press={demo || state().phase === 'over' ? undefined : press} talking={talking}
              sound={() => (sound && byHand.current && !demo && !paused && state().phase !== 'over' ? sound() : null)} />
          </Suspense>
        )}
      </div>
    </GameWindow>
  )
}
const Play = forwardRef(Play_)

/** Before there is anything to play. Esc ends a playtest here too. */
const Wait = forwardRef<BuildViewHandle, Props & { failed: boolean }>(function Wait({ failed, cfg, input, onReport }, ref) {
  const over = useRef(false)
  useImperativeHandle(ref, () => ({
    report: () => [],
    say: () => [],
    quit: () => {
      if (over.current) return
      over.current = true
      onReport(playtestReport(neverPlayed(cfg, input)))
    },
    state: () => null,
  }))
  return (
    <div className={`bv bv-${cfg.id}`} data-phase="loading">
      <Card cfg={cfg} failed={failed} />
    </div>
  )
})

function Card({ cfg, failed = false }: { cfg: BuildConfig; failed?: boolean }) {
  const build = cfg.id as TitleBuild
  return (
    <div className="bv-wait">
      <TitleCard build={build} at={still} />
      <p role="status" className={failed ? 'failed' : ''}>
        {failed ? FAILED : LOADING[build]}
      </p>
    </div>
  )
}
