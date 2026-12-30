import type { Frame, Sink } from './paint'
import { tinCar, type TinCar } from './figures/tincar'

/** The unoccupied red car: a toy of tin (figures/tincar.ts). */
export const oldCar = (s: Sink, f: Frame, p: TinCar = {}): void => tinCar(s, f, p)
