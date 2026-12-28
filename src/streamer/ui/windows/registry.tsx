// The window bodies. Any file ui/windows/<kind>/body.tsx that default-exports a component becomes the body of every
// window of that kind (chat, gacha, deadwatch, terminal, roblox, inbox, facecam), with no edit here: a new one adds
// their folder and their app shows up in its windows. A kind with no body yet shows a labelled placeholder.
import type { ComponentType } from 'react'
import { PANE_KINDS } from '../../sim/systems/desk'
import type { PaneKind } from '../../sim/systems/desk/types'
import { Placeholder } from './Placeholder'
import type { BodyProps } from './types'

const FOUND = import.meta.glob<{ default: ComponentType<BodyProps> }>('./*/body.tsx', { eager: true })

const isKind = (x: string): x is PaneKind => (PANE_KINDS as readonly string[]).includes(x)

/** The folder a body file sits in: './facecam/body.tsx' is 'facecam'. */
export const kindOfPath = (path: string): string => path.replace(/^\.\//, '').replace(/\/body\.tsx$/, '')

/** Folders with a body.tsx that names no kind of pane: a typo would otherwise fail quietly into a placeholder. */
export const STRAY_BODIES: readonly string[] = Object.keys(FOUND).map(kindOfPath).filter((k) => !isKind(k))

export const BODIES: Partial<Record<PaneKind, ComponentType<BodyProps>>> = Object.fromEntries(
  Object.entries(FOUND)
    .map(([path, mod]) => [kindOfPath(path), mod.default] as const)
    .filter(([kind, body]) => isKind(kind) && body !== undefined),
)

export function bodyFor(kind: PaneKind): ComponentType<BodyProps> {
  return BODIES[kind] ?? Placeholder
}
