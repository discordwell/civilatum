import type { State, World } from '../types'
import type { Near } from './bodies'

/**
 * Job `car` writes this file. It comes after the ride has moved: what he runs into flies, and pushes back on him with
 * `knock` of wheel.ts.
 */
export function stepLoose(_w: World, _s: State, _near: readonly Near[]): void {}
