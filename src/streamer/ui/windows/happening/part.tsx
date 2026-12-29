// What an ordinary day has of its own. `?game=streamer&only=ui-windows-happening` shows who walks in, large. On the desk one begins at
// once with `&happening=<name>` beside any fixture: `?game=streamer&fixture=midRun&happening=lagsalot` (ui/url.ts).
import { WALKERS } from './walkers'
import './happening.css'

export default function HappeningPart() {
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'auto', padding: 20, background: '#2f6f6a', color: '#fff' }}>
      {Object.entries(WALKERS).map(([of, all]) => (
        <section key={of} className="sm-parade" data-from={of} style={{ position: 'relative', height: 'auto', display: 'flex', gap: 24, fontSize: 130, margin: '0 0 14px' }}>
          <span style={{ width: 90, fontSize: 14 }}>{of}</span>
          {all.map((who, i) => <div key={i}>{who}</div>)}
        </section>
      ))}
    </div>
  )
}
