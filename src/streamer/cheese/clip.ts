import type { ComponentType } from 'react'
import type { Out } from '../../ui/audio/synth'
import type { Game, Input, State, World } from '../world/types'

// "Clip that" (world/film/index.ts says how one uses it). As long as it is not there nothing of it is to be seen on the page: no button, no key. It comes after the
// first picture, and he remembers from then on.

type Tape = object
interface Clip {
  remember(w: World, game: Game<any>, s: State, keys: Input): void
  touched(): void
  forget(): void
  open(): Tape | null
  Ribbon: ComponentType<{ press(): void }>
  Film: ComponentType<{ tape: Tape; close(): void; sound?: () => Out | null }>
}
const there = Object.values(import.meta.glob<Clip>('../world/film/index.ts'))[0]

let has: Clip | null = null
export const clip = (): Clip | null => has
export const fetchClip = async (): Promise<void> => { has ??= (await there?.()) ?? null }
export type { Tape }
