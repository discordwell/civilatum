// The area under the HUD: a laptop's screen while you sit at it, else the world you stand in (world/WorldView).
// (user, 2026-11-28) "Maybe you have to walk between your computers or something." Sitting down moves into the
// laptop's screen (the room zooms into it during the sim's SIT_SEC, then the screen takes over), and standing up moves
// back out to the room, with you by the desk or the bed. Only what is on screen is drawn: at a laptop the world is
// not, and walking about, neither laptop is.
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Seat, View } from '../../sim/types'
import { isSeat } from '../../sim/world'
import { HomeScreen } from '../home/HomeScreen'
import { cx } from '../kit'
import { useGame } from '../store'
import { WorkScreen } from '../work/WorkScreen'
import { WorldView } from '../world/WorldView'
import { Laptop } from './Laptop'
import { ROOM_ART } from './RoomScene'
import './Viewport.css'

type Shown = Seat | 'world'
const shownOf = (v: View): Shown => (isSeat(v) ? v : 'world')

/** What one view looks like on the stage, frame included. */
function ViewContent({ shown }: { shown: Shown }) {
  switch (shown) {
    case 'work':
      return (
        <Laptop side="work">
          <WorkScreen />
        </Laptop>
      )
    case 'home':
      return (
        <Laptop side="home">
          <HomeScreen />
        </Laptop>
      )
    case 'world':
      return <WorldView />
  }
}

interface Scene {
  id: number
  shown: Shown
  /** The view handing over to `shown`, drawn under it until the hand-over ends. */
  leaving: Shown | null
}

/** How long a hand-over between a laptop and the room takes. */
const HAND_MS = 320

export function Viewport() {
  const s = useGame()
  const shown = shownOf(s.player.view)
  const [scene, setScene] = useState<Scene>({ id: 0, shown, leaving: null })
  // Derived during render, so the first frame of the new view is already handing over.
  const cur = scene.shown === shown ? scene : { id: scene.id + 1, shown, leaving: scene.shown }
  if (cur !== scene) setScene(cur)
  useEffect(() => {
    if (!cur.leaving) return
    const t = window.setTimeout(() => setScene((sc) => (sc.id === cur.id ? { ...sc, leaving: null } : sc)), HAND_MS)
    return () => window.clearTimeout(t)
  }, [cur.id])

  // Standing up, the room opens out of the screen you were at.
  const seat: Seat | null = cur.leaving === 'work' || cur.leaving === 'home' ? cur.leaving : cur.shown === 'work' || cur.shown === 'home' ? cur.shown : null
  const zoom = seat ? ROOM_ART.screen[seat] : null
  const style = zoom ? ({ ['--ox' as string]: `${zoom.x}px`, ['--oy' as string]: `${zoom.y}px`, ['--tx' as string]: `${720 - zoom.x}px`, ['--ty' as string]: `${420 - zoom.y}px`, ['--k' as string]: zoom.k, ['--hand' as string]: `${HAND_MS}ms` } as CSSProperties) : undefined
  const motion = cur.leaving === null ? null : cur.shown === 'world' ? 'stand' : 'sit'

  return (
    <div className={cx('vp', motion && `vp-${motion}`)} style={style}>
      {cur.leaving && (
        <section key={`${cur.id}-${cur.leaving}`} className="vp-layer vp-exit" data-view={cur.leaving} aria-hidden="true">
          <ViewContent shown={cur.leaving} />
        </section>
      )}
      <section key={cur.shown} className={cx('vp-layer', cur.leaving && 'vp-enter')} data-view={cur.shown}>
        <ViewContent shown={cur.shown} />
      </section>
    </div>
  )
}
