import type { FC } from 'react'
import { Arrive } from '../../isle/arrive'
import { inFinale } from '../../isle/finale'
import { FinaleKeys } from '../../isle/finale/FinaleKeys'
import { COATS } from '../../isle/coats'
import { HALT } from '../../isle/eyes'
import { justThere } from '../../isle/lift'
import { storyOf } from '../../isle/story'
import { StoryPress } from '../../isle/story/Press'
import { Trash, usePainted } from '../../isle/Trash'
import type { Look, Shot, State, World } from '../../types'
import { OpeningOver } from '../../places/plate/OpeningOver'
import { Goal } from './Goal'
import { OddOver } from './OddOver'
import { Cap } from '../../hands'
import { shown } from '../../places/plate/opening'
import { wordsOf } from './rounds'
import { drops, type Rules } from './rules'

/** The key under him, while his cheese itches in the air (whirl.ts). */
const Kick: FC<{ s: State; shot: Shot }> = ({ s, shot }) => {
  const at = shown(shot, s)
  return at && <div className="plate-keys" data-tap style={{ left: at.x, top: `min(${at.y}px, 100% - var(--floor, 0px) - 2.8em)` }}><Cap k="Space" /></div>
}

/** What lies over the picture: where he has come to, and the pause. */
export const Over: FC<{ r: Rules; s: State; w: World; shot: Shot; look?: Look; press(key: string): void }> = ({ r, s, w, shot, look = {}, press }) => {
  usePainted(w, s, look, false)
  return <>
    {/* While somebody gets off the keys do nothing. */}
    {r.open && !r.pause && !justThere(w, s, HALT) && <OpeningOver o={r.open} s={s} shot={shot} press={press} />}
    {r.whirl?.at ? <Kick s={s} shot={shot} /> : null}
    {storyOf(s)?.show && !r.pause && <StoryPress s={s} shot={shot} press={press} />}
    <Goal r={r} s={s} w={w} shot={shot} />
    <OddOver o={r.odd} s={s} />
    {/* The title has it as a sticker, and he does not come past the title. */}
    {drops(r, s) && s.tick > 50 && r.level > 0 && !r.beta && <b className="isle-news">{wordsOf(r.level)}</b>}
    {!inFinale(s) && <Arrive seen={r.seen} s={s} w={w} tint={COATS} />}
    <FinaleKeys s={s} shot={shot} />
    {r.pause && <Trash p={r.pause} been={r.seen.all} s={s} w={w} look={look} press={press} />}
  </>
}
