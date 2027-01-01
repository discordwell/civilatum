// He has published: for the better part of a minute the whole stream is the show (src/streamer/launch), in which he puts it on Steam, with your face in it as it is, its
// music, and the room in its light. It runs on the stream's clock, so a pause holds all of it still, and a stream a reload brought back goes on from its second.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { LaunchShow, launch, showAt, showReady } from '../../../launch'
import { mayLeave, sawIt } from '../../../launch/seen'
import { launchScore } from '../../../launch/sound'
import { WAITS, rolled, since } from '../../../launch/timing'
import { TIERS } from '../../../builds'
import { carried } from '../../../sim/systems/build'
import type { Launch as Out } from '../../../sim/systems/build/types'
import type { GameState } from '../../../sim/types'
import { duckBed, gameOut } from '../../audio/engine'
import { useChannel } from '../../../identity/record'
import { useSince } from '../../desk/NewBuild'
import { act } from '../../store'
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
    if (played.current < at) duckBed(0, launch.end - at + WAITS + 3) // it comes back once the page is up; and it is still while he is waited for
    played.current = Math.max(played.current, upto)
  })
}

export function Launch({ s, out }: { s: GameState; out: Out }) {
  const life = useSince(s, out.at), { t, asks, waited } = showAt(out, out.at + life), at = Math.min(launch.end, t)
  const { name } = useChannel(), loads = out.loads === null
  useScore(at)
  useEffect(() => {
    if (!loads) return
    const id = setInterval(() => void (showReady() && act({ type: 'build/loaded' })), 120)
    return () => clearInterval(id)
  }, [loads])
  const over = at >= launch.slam
  useEffect(() => {
    if (over) sawIt()
  }, [over])
  const run = useMemo(() => {
    const { hats = [], level } = carried(s, TIERS.at(-1)!.tier)
    return { seed: s.seed, hats, level }
  }, [])
  return <LaunchShow at={at} life={life} asks={s.clock.paused ? null : asks} waited={waited} onPress={() => act({ type: 'build/press' })} l={out} name={name} face={<FaceOut s={s} />} run={run} leaves={mayLeave()} />
}

/** The room: its light is what the picture has. Dim beside the page, green while it goes, white over the clouds, out while nothing happens; it warms while they roll in, holds its breath, and is gold. */
const ROOM = [
  [0, 'gold'], [launch.upload, 'page'], [launch.take + 0.05, 'green'], [launch.over, 'sky'], [launch.back, 'page'], [launch.turned, 'none'], [launch.ding, 'page'], [launch.rolls, 'climb'], [launch.halts, 'stuck'], [launch.slam + 0.16, 'gold'], [launch.cut, 'out'],
] as const
export function LaunchLight({ s }: { s: GameState }) {
  const { launch: out } = s.build
  if (!out) return null
  const { t } = showAt(out, s.clock.sec), beat = since(ROOM, t)?.[1] ?? 'page'
  const up = beat === 'out' ? 1 - (t - launch.cut) / (launch.line - launch.cut) : rolled(t)
  return <b className={`sm-flood launch ${beat}`} style={{ '--up': Math.max(0, Math.min(1, up)).toFixed(2) } as CSSProperties} />
}

const past = (s: GameState, at: number): boolean => s.build.launch !== null && showAt(s.build.launch, s.clock.sec).t >= at
/** The picture shrinks: nothing on the stream asks for anything now. */
export const switchingOff = (s: GameState): boolean => past(s, launch.cut)
/** The set is dark: the stream is over, though the clock still runs for a second. */
export const signedOff = (s: GameState): boolean => past(s, launch.line)
