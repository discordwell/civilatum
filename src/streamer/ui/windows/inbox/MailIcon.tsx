// The inbox's own line icons, drawn in currentColor on a 16 px grid (look.md section 13's nav and buttons).
import type { ReactElement } from 'react'

const S = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const PATHS = {
  inbox: (
    <>
      <path
        {...S}
        d="M2 9.5 3.8 3.6A1.5 1.5 0 0 1 5.2 2.5h5.6a1.5 1.5 0 0 1 1.4 1.1L14 9.5V12a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12Z"
      />
      <path {...S} d="M2 9.5h3.2l1 1.6h3.6l1-1.6H14" />
    </>
  ),
  tag: (
    <>
      <path {...S} d="M8.6 2.5H13.5v4.9l-6 6a1.2 1.2 0 0 1-1.7 0L2.6 10.2a1.2 1.2 0 0 1 0-1.7Z" />
      <circle cx="11" cy="5" r="1" fill="currentColor" />
    </>
  ),
  deal: (
    <>
      <path {...S} d="M2.5 3.5h11v9h-11Z" />
      <path {...S} d="m5 8 2 2 4-4" />
    </>
  ),
  archive: (
    <>
      <rect {...S} x="2" y="2.5" width="12" height="3" rx="1" />
      <path {...S} d="M3 5.5v7a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-7M6.5 8.5h3" />
    </>
  ),
  clock: (
    <>
      <circle {...S} cx="8" cy="8" r="5.5" />
      <path {...S} d="M8 5v3.2l2 1.3" />
    </>
  ),
  bolt: <path d="M9.3 1.3 3.3 9.3H8l-1.3 5.4 6-8H8Z" fill="currentColor" />,
  star: <path {...S} d="m8 2 1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3 4.3 13.3l.8-4.1L2 6.3l4.2-.5Z" />,
  mic: (
    <>
      <rect {...S} x="5.5" y="1.8" width="5" height="8" rx="2.5" />
      <path {...S} d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.2" />
    </>
  ),
} satisfies Record<string, ReactElement>

export type MailIconName = keyof typeof PATHS

export function MailIcon({ name, size = 16 }: { name: MailIconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}
