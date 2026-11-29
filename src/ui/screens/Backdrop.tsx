// The game you are building, full-bleed behind the title and ending screens. A faint hex field glows underneath
// so the scene holds together while the preview is still drawing. The preview runs without its own HUD here:
// its buttons and resource bar would show through behind the screen's.
import { cx } from '../kit'
import { CivPreview } from '../preview/CivPreview'
import './Backdrop.css'

export function GameBackdrop({ tier, progress, muted, className }: { tier: number; progress: number; muted?: boolean; className?: string }) {
  return (
    <div className={cx('sc-back', muted && 'sc-back-muted', className)} aria-hidden="true">
      <HexField />
      <div className="sc-back-preview">
        <CivPreview tier={tier} progress={progress} hud={false} />
      </div>
      <div className="sc-back-scrim" />
    </div>
  )
}

function HexField() {
  return (
    <svg className="sc-hexfield" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="sc-hex" width="84" height="145.5" patternUnits="userSpaceOnUse" patternTransform="translate(10 0)">
          <path d="M42 0 L84 24.25 L84 72.75 L42 97 L0 72.75 L0 24.25 Z M42 97 L42 145.5" fill="none" stroke="#b49bff" strokeOpacity="0.22" strokeWidth="1.5" />
        </pattern>
        <radialGradient id="sc-hexglow" cx="0.74" cy="0.42" r="0.55">
          <stop offset="0" stopColor="#9c7bff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#7cf5c8" stopOpacity="0.12" />
          <stop offset="1" stopColor="#1d1729" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sc-hexfade" cx="0.74" cy="0.42" r="0.6">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <mask id="sc-hexmask">
          <rect width="1440" height="900" fill="url(#sc-hexfade)" />
        </mask>
      </defs>
      <rect width="1440" height="900" fill="url(#sc-hexglow)" />
      <rect width="1440" height="900" fill="url(#sc-hex)" mask="url(#sc-hexmask)" />
    </svg>
  )
}
