// He has published: for fifteen seconds the whole stream is the show (src/streamer/launch), with your face in it as it is, its
// music, and the room in its light. It runs on the stream's clock, so a pause holds all of it still, and a stream a reload
// brought back goes on from its second.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { LaunchShow, launch } from '../../../launch'
import { launchScore } from '../../../launch/sound'
import { TIERS } from '../../../builds'
import { carried } from '../../../sim/systems/build'
import type { Launch as Out } from '../../../sim/systems/build/types'
import type { GameState } from '../../../sim/types'
import { duckBed, gameOut } from '../../audio/engine'
import { useSince } from '../../desk/NewBuild'
import { FaceOut } from '../facecam/FaceOut'

/** Sounds are handed to the audio clock this far ahead. */
const AHEAD_SEC = 0.12

/** Play the score as `at` goes by. What had gone by before the show was opened, or while it was muted, is not played. */
function useScore(at: number): void {
  const [score] = useState(launchScore)
  const played = useRef(-1)
  useEffect(() => {
    const o = gameOut()
    if (!o) return
    const upto = at + AHEAD_SEC
    const since = Math.max(played.current, at - 0.05)
    for (const s of score) if (s.t > since && s.t <= upto) s.play(o, o.ctx.currentTime + 0.01 + Math.max(0, s.t - at))
    if (played.current < at) duckBed(0, launch.end - at + 3) // it comes back once the page is up
    played.current = Math.max(played.current, upto)
  })
}

export function Launch({ s, out }: { s: GameState; out: Out }) {
  const at = Math.min(launch.end, useSince(s, out.at))
  useScore(at)
  const run = useMemo(() => {
    const { hats = [], names, level } = carried(s, TIERS.at(-1)!.tier)
    return { seed: s.seed, hats, names, level }
  }, [])
  return <LaunchShow at={at} viewers={out.viewers} playing={out.playing} face={<FaceOut s={s} />} run={run} />
}

/** The room: in the title's colours, dark while the counter sticks, all gold at the hit, and out with the set. */
export function LaunchLight({ s }: { s: GameState }) {
  const { launch: out } = s.build
  if (!out) return null
  const at = s.clock.sec - out.at
  const beat = at < launch.stick ? 'climb' : at < launch.slam ? 'stuck' : at < launch.cut ? 'gold' : 'out'
  const up = beat === 'out' ? 1 - (at - launch.cut) / (launch.line - launch.cut) : at / launch.stick
  return <b className={`sm-flood launch ${beat}`} style={{ '--up': Math.max(0, Math.min(1, up)).toFixed(2) } as CSSProperties} />
}

const past = (s: GameState, at: number): boolean => s.build.launch !== null && s.clock.sec - s.build.launch.at >= at
/** The picture shrinks: nothing on the stream asks for anything now. */
export const switchingOff = (s: GameState): boolean => past(s, launch.cut)
/** The set is dark: the stream is over, though the clock still runs for a second. */
export const signedOff = (s: GameState): boolean => past(s, launch.line)
