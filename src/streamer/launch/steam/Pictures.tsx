import { useEffect, useRef, useState } from 'react'
import { Breaks } from '../../world/breaks'
import { drawsGl } from '../../builds/drawsGl'
import { progress } from '../../builds/titles/frame'
import type { Run } from '../island/stage'
import { isReady, prepareShow, type Ready } from '../ready'
import { launch } from '../timing'
import { Drawn } from './Drawn'

type What = 'button' | 'slop' | 'alp'
const whatAt = (t: number): What => (t < launch.upload ? 'button' : t < launch.over ? 'slop' : 'alp')

/** What the page has a frame for: live where it can be, and until its first picture is there, or if it never comes, drawn. `now` goes on where the show stands in stills. */
/** `w` and `h`: the window; `bw` and `bh`: what the page gives the picture of it. */
export function Pictures({ t, now, w, h, bw, bh, still, run, late = 0.25 }: { t: number; now: number; w: number; h: number; bw: number; bh: number; still: boolean; run: Run & { level?: number }; late?: number }) {
  const [can, cannot] = useState(() => !still && drawsGl())
  const [ready, set] = useState<Ready | null>(() => (can && late >= 0 ? isReady() : null))
  const [shown, show] = useState<What | null>(null)
  const from = useRef(now)
  useEffect(() => {
    // A stream that was reloaded stands still until he goes on with it: time enough to build all of it again.
    if (can && late >= 0 && !ready?.alp) prepareShow(run.level).then(() => set((was) => was ?? isReady()), console.error)
  }, [])
  // The button is in the window already, or it is not worth waiting for: from the next picture on it may be there.
  const missed = can && !ready && now - from.current > late && t < launch.upload
  const what = whatAt(t)
  return <>
    {(shown !== what || !can || !ready) && <Drawn t={t}/>}
    {can && ready && !missed && w > 0 && <Breaks then={() => cannot(false)}><ready.Live t={t} w={w} h={h} bw={bw} bh={bh} run={run} ready={ready} small={t > (launch.release + launch.turned) / 2} onShown={show} cannot={() => cannot(false)}/></Breaks>}
    <Cloud t={t} waits={shown !== 'alp' && can && !!ready && !missed}/>
  </>
}

/** Up through it, and out over it. It is thick for as long as what lies over it is not there; but not for ever. */
function Cloud({ t, waits }: { t: number; waits: boolean }) {
  const comes = progress(t, launch.opens + 0.05, launch.over - launch.opens - 0.1), goes = waits && t < launch.over + 2 ? 0 : progress(t, launch.over + 0.1, 1.1)
  if (!comes || goes === 1) return null
  return <div className="st-cloud" style={{ opacity: Math.min(1, comes * 1.6) * (1 - goes) ** 1.5 }}>
    {[0, 1, 2].map((i) => <i key={i} style={{ transform: `translateY(${(-90 + 130 * ((comes * (1.1 + i * 0.3) + goes * 0.8 + i * 0.27) % 1.4)).toFixed(1)}%)` }}/>)}
  </div>
}
