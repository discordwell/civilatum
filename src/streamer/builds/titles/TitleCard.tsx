import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BUILDS } from '../ladder'
import { Alp } from './Alp'
import { BigCheese } from './BigCheese'
import { ConeRally } from './ConeRally'
import { FlipLot } from './FlipLot'
import { progress, still, type Frame, type TitleBuild } from './frame'
import { LastExit } from './LastExit'
import { Prototype } from './Prototype'
import { TrailWest } from './TrailWest'

function scraps(id: string) {
  const mini = (i: number): Frame => ({ at: still, narrow: false, id: id + 'old' + i })
  return [
    <TrailWest key="1" {...mini(1)} />,
    <Prototype key="2" {...mini(2)} mouse={false} joke="" />,
    <ConeRally key="3" {...mini(3)} />,
    <FlipLot key="4" {...mini(4)} />,
    <LastExit key="5" {...mini(5)} />,
  ]
}

interface Props {
  build: TitleBuild
  /** Seconds from the reveal. The published game can stay on screen indefinitely. */
  at: number
  bugs?: number
  /** The game itself is not there yet: nothing on its title asks for a key. */
  loading?: boolean
}

// All scenes are 600 high. In a half-stream we rearrange the art inside the middle 534 units.
// The sky and ground extend past both frames to allow for other aspect ratios, including tiles.
export function TitleCard({ build, at, bugs = 0, loading = false }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const [narrow, setNarrow] = useState(false)
  const [reduced, setReduced] = useState(false)
  const id = useId()
  const old = useMemo(() => build === 'mouseGame' ? scraps(id) : undefined, [build, id])

  useLayoutEffect(() => {
    const box = host.current!
    const size = () => setNarrow(box.clientWidth < box.clientHeight * 1.32)
    const observer = new ResizeObserver(size)
    observer.observe(box)
    size()
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(media.matches)
    change()
    media.addEventListener('change', change)
    return () => {
      media.removeEventListener('change', change)
      observer.disconnect()
    }
  }, [])

  const frame = { at: reduced ? still : at, narrow, id }
  // The finished game has no cover: that is a picture of itself.
  const itself = build === 'alp'
  const published = build === 'bigCheese' || build === 'alp'
  const opacity = reduced || published ? 1 : 1 - progress(at, 4.7, 0.3)
  const mouse = build === 'mouseGame'
  const joke = 'Deleted the car games.' + (bugs ? ` ${bugs} bug${bugs === 1 ? '' : 's'} fixed.` : '')

  return (
    <div ref={host} style={{ position: itself ? 'relative' : undefined, width: '100%', height: '100%', overflow: 'hidden', opacity, pointerEvents: 'none' }}>
      {itself && <Alp />}
      {!itself && at >= 0 && (published || at < 5) && (
        <svg width="100%" height="100%" viewBox={narrow ? '266 0 534 600' : '0 0 1066 600'}
          role="img" aria-label={BUILDS[build].title + (mouse ? '. ' + joke : '')} style={{ display: 'block' }}>
          {(build === 'bigCheese' || build === 'bigCheeseBeta') &&
            <BigCheese {...frame} beta={build === 'bigCheeseBeta'} />}
          {build === 'trailWest' && <TrailWest {...frame} prompt={!loading} />}
          {build === 'coneRally' && <ConeRally {...frame} />}
          {build === 'flipLot' && <FlipLot {...frame} />}
          {build === 'lastExit' && <LastExit {...frame} />}
          {(build === 'carGame' || mouse) && <Prototype {...frame} mouse={mouse} joke={joke} scraps={old} />}
        </svg>
      )}
    </div>
  )
}
