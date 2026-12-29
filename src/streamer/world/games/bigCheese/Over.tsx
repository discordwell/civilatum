import type { FC } from 'react'
import { Arrive } from '../../isle/arrive'
import type { Shot, State, World } from '../../types'
import { COATS } from '../../isle/coats'
import type { Rules } from './rules'

export const Over: FC<{ r: Rules; s: State; w: World; shot: Shot; press(key: string): void }> = ({ r, s, w }) =>
  <Arrive seen={r.seen} s={s} w={w} tint={COATS} />
