import { useEffect, useRef, useState } from 'react'
import type { Out } from '../../../../ui/audio/synth'
import { KeyHints, tried } from '../../../roll/hints'
import { live } from '../../../roll/sound'
import { ClimbOver } from '../../../roll/over'
import { useHands } from '../../hands'
import type { Look, Shot, State } from '../../types'
import { gateOf } from './gate'
import { seenOf } from './inside'
import { WayKeys } from './way/WayKeys'
import './gateview.css'

/** In a window narrower than this, in CSS pixels, nobody plays: it is a small picture of the game. */
const SMALL = 420

interface Props { s: State; shot: Shot; look: Look; sound?: () => Out | null; talking?: boolean }

export default function GateView({ s, shot, look, sound, talking = false }: Props) {
  const me = gateOf(s), held = useHands() !== 'keys'
  useEar(s, sound, talking)
  // Which key he has used, whoever comes in with one held down too: it counts before the first hint shows.
  useEffect(() => { if (me?.climb && !s.auto) tried(me.climb, s.input) })
  if (!me?.climb) return me?.glide ? null : <WayKeys s={s} shot={shot} />
  const seen = seenOf(me.climb)
  return <>
    {seen && <div className="gate-climb"><ClimbOver s={me.climb} {...seen} w={shot.w} h={shot.h} face={look.face} press={look.press} /></div>}
    <KeyHints s={me.climb} on={!s.auto && !me.climb.menu && (held || shot.w > SMALL)} className="gate-keys" />
  </>
}

/** In there it sounds as the climb sounds everywhere, with its own music; out here nothing of it is heard. */
function useEar(s: State, sound: Props['sound'], talking: boolean): void {
  const [ear] = useState(() => (sound ? live(sound) : null))
  const heard = useRef({ tick: 0, talking: false })
  useEffect(() => () => ear?.close(), [ear])
  useEffect(() => {
    if (!ear) return
    const climb = gateOf(s)?.climb
    const last = heard.current
    if (last.talking !== talking) ear.soften((last.talking = talking))
    if (!climb) ear.hush()
    else for (let n = Math.min(3, s.tick - last.tick); n > 0; n--) ear.tick(climb)
    last.tick = s.tick
  })
}
