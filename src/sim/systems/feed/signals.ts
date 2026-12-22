// (user, 2026-11-27) The feed is noise with signal in it, not an early alert. When something goes wrong at work
// (a system probed or compromised, a boss ping waiting, a meeting ringing, the breach going public, a
// congressional letter) one post about it goes up as it happens, mixed in with the ordinary posts and written like
// them. Tracking the feed costs your own reading time; mods.feedRadar is the chance a signal post is tagged so it
// stands out. Each emergency gets at most one post.
import type { GameEvent, GameState, Post } from '../../types'
import { CONGRESS_CLERK, CONGRESS_LETTERS, RADAR_POSTS, type RadarSignal } from '../../../content/feed'
import { chance } from '../../rng'
import { fmtClock } from '../../util'
import { deliverLetter, isBossPing } from '../work'
import { fill, pickContent, type Slots } from './content'
import { addPost, postContent } from './posts'

/** Tag a fresh signal post with chance mods.feedRadar. */
function tag(s: GameState, post: Post): void {
  post.tagged = chance(s, s.mods.feedRadar)
}

function signalPost(s: GameState, signal: RadarSignal, slots?: Slots): void {
  const def = pickContent(s, RADAR_POSTS, [(p) => p.signal === signal])
  if (def) tag(s, postContent(s, def, slots))
}

/**
 * A system under attack is one emergency from its probe until it is back to ok. A probe always starts a new one
 * (only an ok system can be probed); a fall gets a post only when its probe had none.
 */
function breachSignal(s: GameState, nodeId: string, probe: boolean): void {
  const key = `node:${nodeId}`
  const known = s.feed.signaled.includes(key)
  if (known && !probe) return
  if (!known) s.feed.signaled.push(key)
  signalPost(s, 'breach')
}

/** Forget emergencies that are over, so the next one on the same system gets its own post. */
export function pruneSignals(s: GameState): void {
  const f = s.feed
  if (f.signaled.length === 0) return
  f.signaled = f.signaled.filter((key) => {
    const node = s.incident.nodes.find((n) => `node:${n.id}` === key)
    return !!node && node.state !== 'ok'
  })
}

/** The feed's side of a work event: a signal post, or nothing. */
export function onWorkEvent(s: GameState, ev: GameEvent): void {
  switch (ev.type) {
    case 'nodeProbed':
    case 'nodeCompromised':
      return breachSignal(s, ev.nodeId, ev.type === 'nodeProbed')
    case 'pingArrived': {
      const ping = s.work.pings.find((p) => p.id === ev.pingId)
      if (ping && isBossPing(ping)) signalPost(s, 'boss')
      return
    }
    case 'meetingRinging': {
      const m = s.work.meetings.find((x) => x.id === ev.meetingId)
      if (m) signalPost(s, 'meeting', { title: m.title, time: fmtClock(m.startMin), organizer: m.organizer })
      return
    }
    case 'breachPublic':
      return signalPost(s, 'public')
    case 'congressLetter': {
      const letter = pickContent(s, CONGRESS_LETTERS, [() => true])
      if (!letter) return
      const text = fill(s, letter.text)
      tag(s, addPost(s, { ...CONGRESS_CLERK, text: `LETTER TO THE TREASURY (FW: FW: FW: THE CIO): ${text}`, category: 'radar', about: 'press' }))
      deliverLetter(s, text) // the letter the feed is reading is the one on your desk
      return
    }
    default:
      return
  }
}
