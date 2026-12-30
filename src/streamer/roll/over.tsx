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
  return (
    <div ref={box} className={`roll-view${overFace(look) ? ' over' : ''}${shot.far > 0.5 ? ' far' : ''}`}>
      <div hidden={!!m}><Words ref={words} /></div>
      {titled(s) && <Title ref={title} press={press && (() => press('Enter'))} />}
      {m?.kind === 'title' && m.age < BLINK && has(s, 'oldBuildOpens') && <div className="roll-blink" />}
      {m?.kind === 'pause' && <Pause s={s} face={face} press={press} />}
      {m?.kind === 'oldBuild' && <div className="roll-old"><Suspense fallback={null}><OldBuild seed={s.seed} keys /></Suspense></div>}
    </div>
  )
}
