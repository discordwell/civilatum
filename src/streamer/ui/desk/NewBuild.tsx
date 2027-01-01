// A new version is an event: its title (builds/titles) takes the whole stream over whatever is on, under your face, and the
// wall behind the desk takes its colours. The rules pick the moment (sim/systems/build/arrival.ts).
import { useEffect, useReducer, useRef } from 'react'
import type { CSSProperties } from 'react'
import { TIERS } from '../../builds'
import { TitleCard } from '../../builds/titles'
import type { TitleBuild } from '../../builds/titles'
import { BUILD, titleUp } from '../../sim/systems/build'
import type { GameState } from '../../sim/types'
import { playTitle } from '../keys'
import { act } from '../store'

/** The two lights each title throws on the room. */
const LIGHTS: Record<TitleBuild, [string, string]> = {
  trailWest: ['#ff5a3c', '#2a2bd0'],
  carGame: ['#5f86cc', '#3f4c66'],
  coneRally: ['#ff7a1c', '#1c5cf0'],
  flipLot: ['#ff9a3c', '#c2256f'],
  lastExit: ['#ff8a4c', '#5b3a86'],
  mouseGame: ['#f2bb00', '#3f68b8'],
  bigCheeseBeta: ['#ffc62e', '#189ff0'],
  bigCheese: ['#ffc22c', '#e8433c'],
  alp: ['#ffc98a', '#5f8fd6'],
}

/** The game whose title is up, or null. */
export function titleBuild(s: GameState): TitleBuild | null {
  const up = titleUp(s)
  const build = up ? TIERS[up.tier]!.build : 'baseplate'
  return build === 'baseplate' ? null : build
}

/** Seconds since `from` on the stream's clock, which ticks ten times a second, on every frame between its ticks too. */
export function useSince(s: GameState, from: number): number {
  const [, draw] = useReducer((n: number) => n + 1, 0)
  const seen = useRef({ sec: s.clock.sec, at: 0 })
  const now = typeof performance === 'undefined' ? 0 : performance.now()
  if (seen.current.sec !== s.clock.sec || seen.current.at === 0) seen.current = { sec: s.clock.sec, at: now }
  useEffect(() => {
    let raf = requestAnimationFrame(function frame() {
      draw()
      raf = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(raf)
  }, [])
  return s.clock.sec - from + (s.clock.paused ? 0 : Math.min(0.1, (now - seen.current.at) / 1000))
}

function Title({ s, build, at, width }: { s: GameState; build: TitleBuild; at: number; width: number }) {
  const { closed } = s.build.arrival!
  const since = useSince(s, at)
  return (
    <div className="sm-title" style={{ width }} data-title={build} onClick={() => playTitle().forEach(act)}>
      <TitleCard build={build} at={since} bugs={closed} />
      {/* The first of them says PRESS ANY KEY itself. */}
      {build !== 'trailWest' && since > 1 && since < BUILD.titleSec - 0.4 && (
        <button className="sm-title-play">
          <kbd className="sm-cap">↵</kbd>
          Play
        </button>
      )}
    </div>
  )
}

/** Over what is on the stream, `width` of it (a guest and your face keep their column). */
export function NewBuild({ s, width }: { s: GameState; width: number }) {
  const build = titleBuild(s)
  return build && <Title key={build} s={s} build={build} at={titleUp(s)!.at} width={width} />
}

/** The wall, lit by a title until that fades. */
export function TitleLight({ s }: { s: GameState }) {
  const build = titleBuild(s)
  if (!build) return null
  const [a, b] = LIGHTS[build]
  const fades = s.clock.sec - titleUp(s)!.at > BUILD.titleSec - 0.5
  return <b key={build} className="sm-flood title" style={{ '--a': a, '--b': b, opacity: fades ? 0 : 1 } as CSSProperties} />
}
