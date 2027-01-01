import { Suspense, useMemo, type FC } from 'react'
import { TrashFoot } from '../world/isle/trashfoot'
import { PRESS } from '../world/isle/trashkeys'
import { meOf } from '../world/places/runner/rival/state'
import { here } from './big'
import type { Edition, Lies } from './edition'
import { cheese, whole } from './game'
import { asks, Buttons, Hints } from './Hints'
import { islandOf, restOf } from './island'
import { asked, fetchPost, fetchSoon, post } from './letters'
import { Opens, pauseFoot } from './Pause'
import { begun, own, rulesOf } from './run'

// The island on its page (edition.ts): Big Cheese 1.0, as one makes it in Streamer Mode. Since 2027-01-01 it is the version before, and whoever wants it says so in the address (`?island`) or rolls into the bin (alp/bin.ts).

const Over: FC<Lies> = ({ s, w, next, shot, look, level, shows, does }) => {
  const r = rulesOf(s), { Over } = cheese, Send = post()?.Send
  const Foot = useMemo(() => pauseFoot({ again: does.again, next: () => (rulesOf(s).won ? level + 1 : null), film: does.film, go: () => does.press(PRESS.resume), seen: does.seen }), [does, s, level])
  return <TrashFoot.Provider value={Foot}>
    {Over && here(r) ? <Suspense fallback={null}><Over r={r} s={s} w={w} shot={shot} look={look} press={does.inside} /></Suspense> : r.pause && <Opens p={r.pause} s={s} next={next} look={look} Foot={Foot} press={does.inside} />}
    <Hints r={r} s={s} />
    {/* Asked with each picture: what it is fetched with comes after the first one. */}
    {!shows && !r.pause && Send && <Send s={s} />}
    {!shows && <Buttons r={r} press={does.taps} squeak={does.squeak} film={does.film} />}
  </TrashFoot.Provider>
}

export const isle: Edition = {
  id: 'isle', game: cheese, saves: own,
  worldOf: islandOf, restOf, grown: whole, here: (s) => here(rulesOf(s)), begun, Over,
  again(s, level) {
    // The button on the top was down: the next round is another one, and he keeps what he has on his head.
    const { won } = rulesOf(s)
    return { level: level + Number(won), hats: won ? s.found : [] }
  },
  sleeps: (s) => rulesOf(s).film?.woke === 0,
  alone: (s) => rulesOf(s).film?.woke === 0 || !!meOf(s)?.other?.opened,
  asks: (s) => asks(rulesOf(s), s),
  key: (key, s) => /^l$/i.test(key) && !!post()?.send(s),
  later: fetchPost,
  sent: {
    asked, soon: fetchSoon,
    visits: (...who) => post()?.visits(...who) ?? null,
  },
}
