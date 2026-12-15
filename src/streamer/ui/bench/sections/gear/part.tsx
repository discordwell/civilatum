// The gear check as the bench draws it, in a bench rail's width and in a wide column, with the senses bridge running:
// `?game=streamer&only=ui-bench-sections-gear`. Add `&voice=fake&speech=fake&camera=fake` to switch each sense on with
// no device, or a variant (`&camera=fake:refused`, `&voice=fake:denied`, `&speech=fake:no-api`) to see its refusal.
import { useEffect } from 'react'
import { Root } from '../../../Root'
import { installSenses } from '../../../senses/bridge'
import { startTicker } from '../../../store'
import { useToasts } from '../../../toasts'
import GearSection, { title } from './section'
import '../../../desk/desk.css'

/** The toasts a refusal raises, as the desk would draw them. */
function Toasts() {
  const toasts = useToasts()
  return (
    <div className="sm-toasts" style={{ right: 40, top: 40, width: 360 }} aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`sm-toast ${t.tone}`}>
          <i className="ic" />
          <b>{t.title}</b>
          {t.detail && <span>{t.detail}</span>}
        </div>
      ))}
    </div>
  )
}

const RAIL = {
  width: 268,
  padding: '14px 16px',
  borderRadius: 14,
  background: 'rgba(4, 16, 19, 0.55)',
  backdropFilter: 'blur(12px)',
  boxShadow: 'inset 0 0 0 1px var(--sm-line), 0 20px 40px -20px rgba(0, 0, 0, 0.6)',
} as const

export default function GearPart() {
  useEffect(() => installSenses(), [])
  useEffect(() => startTicker(), [])
  return (
    <Root>
      <div className="sm-screen" style={{ display: 'flex', gap: 40, padding: 40, alignItems: 'flex-start' }}>
        {/* As the bench's rail draws a section: a 268 px panel of dark glass, its title above it. */}
        <section style={RAIL}>
          <h2 style={{ fontSize: 14, fontWeight: 750, marginBottom: 10 }}>{title}</h2>
          <GearSection />
        </section>
        <section style={{ width: 420 }}>
          <h2 style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>{title}, wide</h2>
          <GearSection />
        </section>
        <Toasts />
      </div>
    </Root>
  )
}
