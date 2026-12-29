import type { SelfState } from './Self'

/** A button that has been pressed: what is to be heard, what stands above it, and where he stands meanwhile, if one does not drive. */
export interface Press {
  name: string
  how?: string
  /** A moment (moments.ts), or `topple`. */
  kind: string
  power?: number
  what?: string
  weight?: number
  wish: SelfState
}
