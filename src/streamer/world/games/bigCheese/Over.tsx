import type { FC } from 'react'
import { Arrive } from '../../isle/arrive'
import type { Shot, State, World } from '../../types'
import { COATS } from '../../isle/coats'
import { OpeningOver } from '../../places/plate/OpeningOver'
import type { Rules } from './rules'

export const Over: FC<{ r: Rules; s: State; w: World; shot: Shot; press(key: string): void }> = ({ r, s, w, shot, press }) => <>
  <Arrive seen={r.seen} s={s} w={w} tint={COATS} />
  <OpeningOver o={r.opening} s={s} shot={shot} press={press} />
</>
