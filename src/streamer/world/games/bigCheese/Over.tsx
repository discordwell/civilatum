import type { FC } from 'react'
import { Arrive } from '../../isle/arrive'
import { inFinale } from '../../isle/finale'
import { FinaleKeys } from '../../isle/finale/FinaleKeys'
import { COATS } from '../../isle/coats'
import { Trash, usePainted } from '../../isle/Trash'
import type { Look, Shot, State, World } from '../../types'
import { OpeningOver } from '../../places/plate/OpeningOver'
import { Goal } from './Goal'
import { OddOver } from './OddOver'
import { wordsOf } from './rounds'
import { drops, type Rules } from './rules'

/** What lies over the picture: where he has come to, and the pause. */
export const Over: FC<{ r: Rules; s: State; w: World; shot: Shot; look?: Look; press(key: string): void }> = ({ r, s, w, shot, look = {}, press }) => {
  usePainted(w, s, look, false)
  return <>
    {r.open && !r.pause && <OpeningOver o={r.open} s={s} shot={shot} press={press} />}
    <Goal r={r} s={s} w={w} shot={shot} />
    <OddOver o={r.odd} s={s} />
    {/* The title has it as a sticker, and he does not come past the title. */}
    {drops(r, s) && s.tick > 50 && r.level > 0 && !r.beta && <b className="isle-news">{wordsOf(r.level)}</b>}
    {!inFinale(s) && <Arrive seen={r.seen} s={s} w={w} tint={COATS} />}
    <FinaleKeys s={s} shot={shot} />
    {r.pause && <Trash p={r.pause} been={r.seen.all} s={s} w={w} look={look} press={press} />}
  </>
}
