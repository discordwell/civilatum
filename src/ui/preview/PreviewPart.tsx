// `?only=preview` harness. tier=0..6 and progress=0..1 pick the state (default tier 3 at 0.4).
//   &box=480x270   draw it at the home laptop's size instead of filling the window
//   &grow=8        climb from tier 0 to 6 by itself, 8 seconds per tier
//   &hud=0         the bare map, as a backdrop behind the title: no HUD and no words
//   tier=all       every tier side by side at `progress`
import { useEffect, useState } from 'react'
import { TIERS } from '../../content/tiers'
import { CivPreview } from './CivPreview'
import './PreviewPart.css'

const num = (v: string | null, fallback: number): number => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : fallback)

export function PreviewPart() {
  const q = new URLSearchParams(location.search)
  const progress = num(q.get('progress'), 0.4)
  if (q.get('tier') === 'all') return <Gallery progress={progress} />
  const box = /^(\d+)x(\d+)$/.exec(q.get('box') ?? '')
  const grow = q.has('grow') ? num(q.get('grow'), 8) : 0
  const hud = q.get('hud') !== '0'
  const view = grow > 0 ? <Grow secPerTier={grow} /> : <CivPreview tier={num(q.get('tier'), 3)} progress={progress} hud={hud} />
  if (!box) return <div className="civ-harness-fill">{view}</div>
  return (
    <div className="civ-harness">
      <div className="civ-harness-box" style={{ width: Number(box[1]), height: Number(box[2]) }}>
        {view}
      </div>
    </div>
  )
}

function Grow({ secPerTier }: { secPerTier: number }) {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const id = setInterval(() => setLevel(Math.min(6, (performance.now() - start) / 1000 / secPerTier)), 100)
    return () => clearInterval(id)
  }, [secPerTier])
  return <CivPreview tier={Math.floor(level)} progress={level % 1} />
}

function Gallery({ progress }: { progress: number }) {
  return (
    <div className="civ-gallery">
      {TIERS.map((def) => (
        <figure key={def.tier}>
          <div className="civ-gallery-tile">
            <CivPreview tier={def.tier} progress={progress} />
          </div>
          <figcaption>
            Tier {def.tier}, {def.name}: {def.previewNote}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
