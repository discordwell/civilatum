// The live preview of Civilatum, the game inside the game. It fills its parent at any size and redraws at
// about 20 fps while it is on screen. Tier 0..6 picks which systems exist; progress (0..1 toward the next tier)
// adds detail inside the tier. The map comes from a fixed seed, so every player watches the same world grow.
// hud={false} is the bare map, for when the preview is a backdrop (behind the title): no buttons or bars, and no
// words on the map, the city names and the diplomacy bubble (user, 2026-11-28: "Having words at the beginning makes
// it hard.").
import { useEffect, useRef } from 'react'
import { TIERS } from '../../content/tiers'
import '../theme' // the fonts the canvas draws with
import { PreviewRenderer } from './renderer'
import './CivPreview.css'

export function CivPreview({ tier, progress, hud = true }: { tier: number; progress: number; hud?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<PreviewRenderer | null>(null)
  const props = useRef({ tier, progress, hud })
  props.current = { tier, progress, hud }

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas) return
    const r = new PreviewRenderer(canvas, host, props.current.tier, props.current.progress, props.current.hud)
    rendererRef.current = r
    return () => {
      r.destroy()
      rendererRef.current = null
    }
  }, [])

  useEffect(() => {
    rendererRef.current?.setProps(tier, progress, hud)
  }, [tier, progress, hud])

  const def = TIERS[Math.max(0, Math.min(TIERS.length - 1, Math.floor(tier) || 0))]
  return (
    <div className="civ-preview" ref={hostRef}>
      <canvas ref={canvasRef} role="img" aria-label={def ? `Civilatum preview, ${def.name}: ${def.previewNote}` : 'Civilatum preview'} />
    </div>
  )
}
