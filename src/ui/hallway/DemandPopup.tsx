// Someone knocking at your door: a drop-in with an ask, or a recruited neighbour with a demand. Rendered by the shell
// in every view; draws nothing unless someone is knocking at a shut door. It is a strip across the top, in a band
// the view steps back to make for it (see shell/DayScreen.css), so it covers nothing you can click: no meeting bar,
// no SOC header, no menu, no button.
// A knock is answered at your door: until you open it the strip offers one thing, to go there (a walk to your door
// that opens it on arrival). Once it is open they stand in the doorway and ask, in a speech bubble the world view
// draws over them (world/WorldPanels Doorway), and the strip steps aside; this still takes the digits that answer
// there. Where you stand, 1-3 pick; on the laptops the digits belong to pings and decision cards, so there you click
// and every laptop key keeps its job.
// On a visit at someone else's door the digits are the visit's pitches: the knock waits (the sim stops its clock),
// and going to your door is a click that says it walks off the visit.
import type { DemandDef, NeighborDef } from '../../content/types'
import { NEIGHBOR_TUNING, atYourDoor, caller, fromWhere, neighborDef, visiting, yourDoorFrom } from '../../sim/systems/neighbors'
import type { Caller } from '../../sim/systems/neighbors'
import type { GameState, View } from '../../sim/types'
import { canUse, fmtMoney } from '../../sim/util'
import { sfx } from '../audio'
import { act, useGame } from '../store'
import { digitOf, useViewKeys } from '../shell/keys'
import { Choice, CountdownRing, StatusPill, WorldScope, cx } from '../kit'
import type { Tone } from '../kit'
import { firstName } from './facts'
import { lookOf } from './looks'
import { Portrait } from './Portrait'
import './DemandPopup.css'

type Option = DemandDef['options'][number]
const T = NEIGHBOR_TUNING
const SIDE = (v: View): 'work' | 'home' | 'center' => (v === 'work' || v === 'home' ? v : 'center')
/** The views where you stand: the digits answer the knock there. */
const STANDING: readonly View[] = ['room', 'hallway', 'roof', 'lobby', 'laundry', 'street']

/** The fridge, the phone and a shop's counter pick with digits too. While one is open it keeps them: eating by
 * mistake costs a few seconds, answering a knock by mistake can cost an account. Those panels are the world view's,
 * so this reads whether one is on screen (world/WorldPanels Popover marks itself data-digits). */
const menuOpen = (): boolean => typeof document !== 'undefined' && document.querySelector('[data-digits]') !== null

/** What a demand's answer costs you, in words, with the neighbours system's own numbers. Friendship shows as a
 * number only once the game has revealed it. */
function costOf(o: Option, s: GameState, def: NeighborDef): { text: string; tone: Tone } {
  switch (o.effect) {
    case 'money':
      return s.economy.money < T.demandMoney
        ? { text: `Costs ${fmtMoney(T.demandMoney)}. You have ${fmtMoney(s.economy.money)}`, tone: 'bad' }
        : { text: `Costs ${fmtMoney(T.demandMoney)}`, tone: 'warn' }
    case 'time':
      return { text: `${T.demandTimeSec} s away from both laptops`, tone: 'warn' }
    case 'friendship': {
      const n = s.neighbors.list.find((x) => x.id === def.id)
      const last = n !== undefined && n.friendship - T.demandFriendshipCost <= T.pullAtFriendship
      // Before the reveal the threshold shows only in their face.
      if (last) return { text: s.neighbors.revealed ? 'Last straw: they pull the account' : 'They look fed up', tone: 'bad' }
      return { text: s.neighbors.revealed ? `A grudge: −${T.demandFriendshipCost} friendship` : 'A grudge', tone: 'warn' }
    }
    case 'loseAccount':
      return { text: `You lose ${firstName(def)}'s account`, tone: 'bad' }
  }
}

/**
 * The answers in the open doorway (world/WorldPanels Doorway draws them). An ask is answered in a word or two and
 * nothing under it: what they want and where is in their own words, and the note says it again once you agree
 * (user, 2026-11-28: "Too many words. Having words at the beginning makes it hard."). A demand's answers each say
 * what they cost you.
 */
export function answers(c: Caller, s: GameState): { label: string; detail?: string; tone: Tone }[] {
  if (c.kind === 'ask') return [{ label: 'Sure', tone: 'warn' }, { label: 'Not now', tone: 'neutral' }]
  return c.demand.options.map((o) => {
    const cost = costOf(o, s, c.neighbor)
    return { label: o.text, detail: cost.text, tone: cost.tone }
  })
}

export function DemandPopup() {
  const s = useGame()
  const knocking = caller(s)
  const view = s.player.view
  const open = knocking?.knock.open ?? false
  // The one you are on a visit with, if any: the digits are theirs, and the knock waits.
  const talkingTo = visiting(s) ? neighborDef(s.neighbors.convo!.neighborId) : null
  // Checked again at the keypress: the room's menu may have opened since this render.
  const digitsFree = () => STANDING.includes(view) && talkingTo === null && !menuOpen()
  const keyed = digitsFree()
  const choices = knocking && open ? answers(knocking, s) : []

  /** Not yet open: walk to your door, which opens it on arrival (or open it, standing there). */
  const goToDoor = () => {
    if (!knocking || open) return
    sfx('click', SIDE(view))
    act(atYourDoor(s) ? { type: 'neighbors/openDoor' } : { type: 'player/goTo', spot: yourDoorFrom(s) })
  }
  const answer = (option: number) => {
    // A walk eats the click; say so instead of doing nothing.
    if (!canUse(s, view)) return sfx('deny', SIDE(view))
    sfx('click', SIDE(view))
    act({ type: 'neighbors/answer', option })
  }
  const onKey = (e: KeyboardEvent) => {
    const d = digitOf(e)
    if (!knocking || !digitsFree() || d < 1) return false
    if (!open) {
      if (d !== 1) return false
      goToDoor()
      return true
    }
    if (d > choices.length) return false
    answer(d - 1)
    return true
  }
  for (const v of STANDING) useViewKeys(v, onKey)

  // Open, they are in your doorway: the world view draws them and their ask.
  if (!knocking || open) return null
  const { neighbor: def, knock } = knocking
  const look = lookOf(def.id)
  const busy = s.player.busy
  const urgent = knock.timeTotal > 0 && knock.timeLeft / knock.timeTotal <= 0.34
  const who = firstName(def)

  // Who knocks, how long they wait, and the door: no line on which key to press (user, 2026-11-28: "Too many words.
  // Having words at the beginning makes it hard."). Only what changes the answer is said: you are on a visit (the
  // brief: "They wait while you talk to …"), your hands are busy, or ignoring a demand costs the account.
  return (
    <WorldScope world="game">
      <div className={cx('dp', `dp-in-${view}`)} role="alertdialog" aria-label={`${who} is knocking at your door`}>
        <section className={cx('dp-card', urgent && 'dp-urgent')}>
          <header className="dp-head">
            <div className="dp-face" style={{ ['--room' as string]: look.room }}>
              <Portrait look={look} mood="wary" companions={false} />
            </div>
            <div className="dp-who">
              <b>Knock knock.</b>
              <span>{`${who} from ${fromWhere(def)}`}</span>
            </div>
          </header>
          <div className="dp-ring">
            <CountdownRing timeLeft={knock.timeLeft} timeTotal={knock.timeTotal} size={44} label={`${Math.ceil(Math.max(0, knock.timeLeft))} seconds`} />
          </div>
          <footer className="dp-foot">
            {busy ? <StatusPill tone="warn">You are busy: {busy.label}</StatusPill> : talkingTo && <span>They wait while you talk to {firstName(talkingTo)}.</span>}
            {knocking.kind === 'demand' && <span className="dp-threat">Ignore it and they pull the account.</span>}
          </footer>
          <div className="dp-options">
            <Choice
              k={keyed ? '1' : undefined}
              label="Door"
              detail={talkingTo ? <span className="k-tone-warn dp-effect">Walk off on {firstName(talkingTo)}</span> : undefined}
              disabled={busy !== null}
              onClick={goToDoor}
            />
          </div>
        </section>
      </div>
    </WorldScope>
  )
}
