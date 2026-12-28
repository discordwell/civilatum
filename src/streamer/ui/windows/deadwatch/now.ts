// The match in Deadwatch's window, for what stands beside it: your face flinches and smiles with it (facecam/you.ts). Its
// own module, so that nobody loads the shooter to ask.
import type { DeadwatchState } from '../../../deadwatch/engine'

let match: DeadwatchState | null = null

export const matchNow = (): DeadwatchState | null => match

export function setMatch(m: DeadwatchState | null): void {
  match = m
}
