import { createContext, type FC } from 'react'
import type { State } from '../types'
import type { Paused } from './trashkeys'

export type Foot = FC<{ p: Paused; s: State; press(key: string): void }>
/** What stands along the foot of the window called Trash instead of its three buttons, for a page that has no desk round it (cheese/). */
export const TrashFoot = createContext<Foot | null>(null)
