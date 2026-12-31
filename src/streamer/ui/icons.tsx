// Streamer Mode's line icons (from the look spike's icons.svg), drawn in currentColor on a 16 px grid.
import type { ReactElement } from 'react'

const S = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const PATHS = {
  chat: <path {...S} d="M3 3.5h10a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 13 11.5H7l-3 2.5v-2.5H3A1.5 1.5 0 0 1 1.5 10V5A1.5 1.5 0 0 1 3 3.5Z" />,
  term: (
    <>
      <rect {...S} x="1.5" y="2.5" width="13" height="11" rx="2" />
      <path {...S} d="m4.5 6 2 2-2 2M8 10.5h3.5" />
    </>
  ),
  gacha: (
    <>
      <circle {...S} cx="8" cy="9" r="5.5" />
      <path {...S} d="M2.6 8h10.8M12.5 1.5v2.6M11.2 2.8h2.6" />
      <circle cx="8" cy="8" r="1.6" fill="currentColor" />
    </>
  ),
  deadwatch: (
    <>
      <circle {...S} cx="8" cy="8" r="5" />
      <path {...S} d="M8 1v3.5M8 11.5V15M1 8h3.5M11.5 8H15" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
    </>
  ),
  play: (
    <>
      <rect {...S} x="1.5" y="2.5" width="13" height="11" rx="2.5" />
      <path d="M6.5 5.6v4.8L10.6 8Z" fill="currentColor" />
    </>
  ),
  mail: (
    <>
      <rect {...S} x="1.5" y="3" width="13" height="10" rx="2" />
      <path {...S} d="m2.5 4.5 5.5 4 5.5-4" />
    </>
  ),
  face: (
    <>
      <rect {...S} x="1.5" y="3.5" width="9" height="9" rx="2" />
      <path {...S} d="m10.5 7 4-2.2v6.4l-4-2.2" />
    </>
  ),
  mic: (
    <>
      <rect {...S} x="6" y="1.8" width="4" height="7.4" rx="2" />
      <path {...S} d="M3.6 7.6a4.4 4.4 0 0 0 8.8 0M8 12v2.2" />
    </>
  ),
  plus: <path {...S} strokeWidth={1.5} d="M4 8h8M8 4v8" />,
  eye: (
    <>
      <path {...S} d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </>
  ),
  shop: (
    <>
      <path {...S} d="M4.6 7.5h7.2l1.4 5a1 1 0 0 1-1 1.3H4.2a1 1 0 0 1-1-1.3Z" />
      <path {...S} d="M5 7.3a3.2 3.6 0 0 1 6.4 0M3.6 11.6 1 8.4" />
    </>
  ),
  bolt: <path d="M9.3 1.3 3.3 9.3H8l-1.3 5.4 6-8H8Z" fill="currentColor" />,
} satisfies Record<string, ReactElement>

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}
