import type { CSSProperties, FC } from 'react'

/** Its name, as it stands over the morning (Over.tsx), and over every picture of it that stands still (builds/titles/Alp.tsx): plain, no number, nothing on it. How it looks is in over.css. */
export const Name: FC<{ style?: CSSProperties; className?: string }> = ({ style, className = '' }) =>
  <div className={`alp-title ${className}`} style={{ letterSpacing: '0.22em', ...style }} role="img" aria-label="Big Cheese"><span>BIG</span> <span>CHEESE</span></div>
