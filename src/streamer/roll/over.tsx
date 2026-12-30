// What lies over the picture of the climb: the words, the title, the pause. The picture itself is the island's (world/places/heap/inside.ts).
import '@fontsource-variable/archivo/standard.css'
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { overFace } from './aside'
import { Pause } from './pause'
import { asksOver, written, type Box, type Room } from './places'
import { has } from './state'
import { Title, titled } from './title'
import type { Look, Shot, State } from './types'
import { Words, type Overlay } from './words'
import './over.css'

/** CAR GAME (1), for oldBuildOpens. */
const OldBuild = lazy(() => import('../builds/OldBuild').then((m) => ({ default: m.OldBuild })))
/** Ticks of dark between CAR GAME (1) and the title: nobody was meant to see that. */
const BLINK = 9

/** Drawn anew with every picture. `face` is the corner that your face has, in CSS pixels of the box; `press` a key that somebody has pressed with the pointer (menu.ts menuKey). */
export function ClimbOver({ s, shot, look, w, h, face = null, press }: {
  s: State; shot: Shot; look: Look; w: number; h: number; face?: Box | null; press?: (key: string) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const words = useRef<Overlay>(null), title = useRef<Overlay>(null)
  // Once it has begun the title needs one more turn, or its first picture has no place for it.
  const [, again] = useState(false)
  useLayoutEffect(() => {
    const room: Room = { w, h, face, asks: face && asksOver(face), written: () => written(box.current!) }
    words.current?.draw(s, shot, room, look)
    title.current?.draw(s, shot, room, look)
  })
  useLayoutEffect(() => again(true), [])
  const m = s.menu
  // The eye is in the cheese: one sees out through its holes, and once a turn where the wedge is missing. It swells from the wheel's own place.
  const k = shot.inside ** 2
  const swells = k > 0 && {
    transform: `translate(${(shot.hub[0] + (0.5 - shot.hub[0]) * k) * w}px, ${(1 - shot.hub[1] + (0.48 - 1 + shot.hub[1]) * k) * h}px) rotate(${shot.hub[2]}rad) scale(${(h / 200) * (0.2 + 2.15 * k)})`,
  }
  return (
    <div ref={box} className={`roll-view${overFace(look) ? ' over' : ''}${shot.far > 0.5 ? ' far' : ''}`}>
      {swells && <svg className="roll-inside" aria-hidden><g style={swells}><use href="#roll-slab" className="deep" /><Slab /></g></svg>}
      <div hidden={!!m}><Words ref={words} /></div>
      {titled(s) && <Title ref={title} press={press && (() => press('Enter'))} />}
      {m?.kind === 'title' && m.age < BLINK && has(s, 'oldBuildOpens') && <div className="roll-blink" />}
      {m?.kind === 'pause' && <Pause s={s} face={face} press={press} />}
      {m?.kind === 'oldBuild' && <div className="roll-old"><Suspense fallback={null}><OldBuild seed={s.seed} keys /></Suspense></div>}
    </div>
  )
}

/** The holes of the cheese (draw/surface.ts), a little larger: from the left, from the top, how large, of a hundred. And the wedge. */
const HOLES = [[-49, -34, 21.5], [11.5, -61.5, 17], [20, -8.5, 23.5], [63.1, -29, 13], [49.2, 37, 17], [-28.1, 6.4, 12], [-53, 37, 16.5], [-11.9, -36.2, 7], [34.8, 60.8, 8], [-76, -2, 9], [77, 6, 7.5]] as const
const SLAB = `M0 0L${-100 * Math.sin(0.595)} ${100 * Math.cos(0.595)}A100 100 0 1 1 ${100 * Math.sin(0.595)} ${100 * Math.cos(0.595)}Z`
  + HOLES.map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join('')
const Slab = () => <>
  <radialGradient id="roll-flesh" cx="-30" cy="-50" r="150" gradientUnits="userSpaceOnUse">
    <stop offset="0" stopColor="#ffd650" /><stop offset="0.55" stopColor="#f3a71f" /><stop offset="1" stopColor="#9c4c0c" />
  </radialGradient>
  <path id="roll-slab" d={SLAB} fillRule="evenodd" fill="url(#roll-flesh)" />
</>
