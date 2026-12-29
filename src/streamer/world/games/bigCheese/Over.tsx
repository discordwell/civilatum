import type { FC } from 'react'
import { Arrive } from '../../isle/arrive'
import { COATS } from '../../isle/coats'
import { Trash } from '../../isle/Trash'
import { OpeningOver } from '../../places/plate/OpeningOver'
import type { Look, Shot, State, World } from '../../types'
import { OddOver } from './OddOver'
import type { Rules } from './rules'

/** What lies over the picture: the first keys, where he has come to, and the pause. */
export const Over: FC<{ r: Rules; s: State; w: World; shot: Shot; look?: Look; press(key: string): void }> = ({ r, s, w, shot, look = {}, press }) => <>
  <OddOver o={r.odd} s={s} />
  <OpeningOver o={r.opening} s={s} shot={shot} press={press} />
  <Arrive seen={r.seen} s={s} w={w} tint={COATS} />
  {r.pause && <Trash p={r.pause} been={r.seen.all} s={s} w={w} look={look} press={press} />}
</>
