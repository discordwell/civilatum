// They walk in along the foot of the stream, behind him and out into chat, the way those people walk: knights who lag, sets, sleepers on
// tiptoe, three of Gary's and a lamp, boxes in step that take one step back, fins, pigeons who leave when somebody says DOG.
import { memo, useRef } from 'react'
import type { CSSProperties } from 'react'
import { isRaider } from '../../../content/happenings'
import type { Raider } from '../../../content/happenings/script'
import type { Scene } from '../../../sim/systems/happening/types'
import { WALKERS } from './walkers'

/** How long one takes from edge to edge, and how long after the one before he comes, in seconds. */
const PACE: Readonly<Record<Raider, readonly [across: number, gap: number]>> = {
  lagsalot: [4.2, 0.36],
  telly: [6.4, 0.6],
  slots: [8.5, 1],
  gary: [8, 1.5],
  code: [6, 0.62],
  chum: [6, 0.75],
  bigTony: [7, 0.7],
}

const Walkers = memo(function Walkers({ of, since, paused, up }: { of: Raider; since: number; paused: boolean; up: boolean }) {
  const [across, gap] = PACE[of]
  return (
    <div className={`sm-parade${paused ? ' paused' : ''}${up ? ' ledge' : ''}`} data-from={of} aria-hidden>
      {WALKERS[of].map((who, i) => (
        <i key={i} style={{ '--across': `${across}s`, '--late': `${(i * gap - since).toFixed(2)}s`, '--i': i } as CSSProperties}>
          <b>{who}</b>
        </i>
      ))}
    </div>
  )
})

/** DOG: they were still about. */
const Off = memo(function Off({ since }: { since: number }) {
  return (
    <div className="sm-parade up" data-from="bigTony" aria-hidden>
      {Array.from({ length: 13 }, (_, i) => (
        <i key={i} style={{ '--at': `${(i * 37) % 100}%`, '--late': `${(((i * 7) % 13) * 0.05 - since).toFixed(2)}s`, '--turn': i % 2 ? 1 : -1 } as CSSProperties}>
          <b>{WALKERS.bigTony[i % WALKERS.bigTony.length]}</b>
        </i>
      ))}
    </div>
  )
})

/** `up`: a game has its readings and its buttons along the foot of the stream, and they walk on top of those. */
export function Parade({ scene, paused, up }: { scene: Scene; paused: boolean; up: boolean }) {
  // Where it was when this page first drew it: after a reload it goes on from there.
  const from = useRef({ id: scene.id, look: scene.look, t: scene.t })
  if (from.current.id !== scene.id || from.current.look !== scene.look) from.current = { id: scene.id, look: scene.look, t: scene.t }
  if (!isRaider(scene.kind)) return null
  if (scene.look === 'off') return <Off since={from.current.t - scene.lookAt} />
  const [across, gap] = PACE[scene.kind]
  if (scene.t > across + gap * WALKERS[scene.kind].length) return null
  return <Walkers of={scene.kind} since={from.current.t} paused={paused} up={up} />
}
