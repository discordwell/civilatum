import type { BuildId } from '../types'

export type TitleBuild = Exclude<BuildId, 'baseplate'>

export interface Frame {
  at: number
  narrow: boolean
  id: string
}

export const still = 2.4
export const progress = (at: number, start: number, span: number) => Math.min(1, Math.max(0, (at - start) / span))
export const out = (t: number) => 1 - (1 - t) ** 3
export const pop = (t: number) => 1 + (t - 1) ** 2 * (2.6 * t - 1)

export function Wash({ id, colors }: { id: string; colors: string[] }) {
  return <linearGradient id={id} x2="0" y2="1">
    {colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />)}
  </linearGradient>
}
