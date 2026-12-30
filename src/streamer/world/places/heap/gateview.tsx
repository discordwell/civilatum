import { useEffect, useRef, useState } from 'react'
import type { Out } from '../../../../ui/audio/synth'
import { create } from '../../../roll/engine'
import { KeyHints, tried } from '../../../roll/hints'
import { live } from '../../../roll/sound'
import { RollView } from '../../../roll/view'
import { useHands } from '../../hands'
import type { Look, Shot, State } from '../../types'
import { gateOf, IRIS, type Gate } from './gate'
import { RING } from './shape'
import { WayKeys } from './way/WayKeys'
import './gateview.css'

/** From here on the climb's picture is made ready, so that nobody waits for it in the dark. */
const READY = 34
/** In a window narrower than this, in CSS pixels, nobody plays: it is a small picture of the game. */
const SMALL = 420
/** His face in the first picture of the climb, in shares of it. */
const FACE = { x: 0.34, y: 0.42 }

const nobody = create({ course: 'full' })

interface Props { s: State; shot: Shot; look: Look; sound?: () => Out | null; talking?: boolean }

export default function GateView({ s, shot, look, sound, talking = false }: Props) {
  const me = gateOf(s), held = useHands() !== 'keys'
  useEar(s, sound, talking)
  // Which key he has used, whoever comes in with one held down too: it counts from the iris on, before the first hint shows.
  useEffect(() => { if (me?.climb && !s.auto) tried(me.climb, s.input) })
  const [x, , z] = s.ride.at
  if (!me || (!me.climb && !me.iris && Math.hypot(x - RING.at[0], z - RING.at[2]) > READY)) return <WayKeys s={s} shot={shot} />
  return <>
    {!me.climb && !me.iris && <WayKeys s={s} shot={shot} />}
    <div className="gate-climb" data-rests={!me.climb}>
      <RollView frame={() => gateOf(s)?.climb ?? nobody} lit={s.lit} face={look.face} rests={!me.climb} />
    </div>
    {me.climb && <KeyHints s={me.climb} on={!s.auto && !me.iris && !me.climb.menu && (held || shot.w > SMALL)} className="gate-keys" />}
    <Iris me={me} s={s} shot={shot} calm={look.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches} />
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

function Iris({ me, s, shot, calm }: { me: Gate; s: State; shot: Shot; calm: boolean }) {
  const { iris } = me
  if (!iris || calm) return null
  const age = s.tick - iris.tick
  // Open 1, shut 0.
  const wide = age < IRIS.close ? 1 - (age / IRIS.close) ** 1.6 : age < IRIS.close + IRIS.dark ? 0 : ((age - IRIS.close - IRIS.dark) / IRIS.open) ** 1.6
  const { w, h } = shot
  const his = !me.climb && shot.see([s.ride.at[0], s.ride.at[1] + 2.5, s.ride.at[2]])
  const [x, y] = his ? [his.x, his.y] : [w * FACE.x, h * FACE.y]
  const size = 2 * wide * Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
  return <div className="gate-iris" data-shut={size < 12}><i style={{ left: x, top: y, width: size, height: size }} /></div>
}
