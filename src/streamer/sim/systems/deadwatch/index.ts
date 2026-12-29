// The Deadwatch system: reports in, the audience's inputs and chat's moments out. Played well, Deadwatch is free
// entertainment; sat in front of or played on autopilot, chat is "so annoyed" (brief): the audience values idle
// below an empty frame and autopilot below nothing, and this system only says which one the player is doing.
// (user, 2026-12-14; the game was named Deadwatch on 2026-12-21) "You can play OverLock, Which is like a basic shooting
// game. It does not cost money." "So playing Overlock is like your recovery mode because if you're playing and you're
// engaging and you're responding, you still have to talk and respond to people in the chat."
import { GLANCE_SEC } from '../../../deadwatch/report'
import type { DeadwatchStatus } from '../../../deadwatch/report'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { dayOne, heldFor, playsFrom } from '../../dayOne'
import { feedAudience, openMoment } from '../audience'
import { titleUp } from '../build/arrival'
import { light } from '../lights'
import { waitsForWords } from '../senses'
import { DEADWATCH } from './tuning'

export { DEADWATCH }

/** Nobody is playing: no report lately. */
const IDLE: DeadwatchStatus = { kind: 'idle', why: 'no-input' }

const PLAYED: DeadwatchStatus = { kind: 'active' }

/** The match is won or lost and the scene of it plays: how it went, or null. The streak ends with a loss. */
export function endingNow(s: GameState): 'won' | 'lost' | null {
  const { last, streak } = s.deadwatch
  if (last?.phase !== 'ended' || s.clock.sec - last.at > DEADWATCH.staleSec) return null
  return streak > 0 ? 'won' : 'lost'
}

/**
 * How the play reads now: the last report's status, or idle once it is stale. Behind a new build's title the match stands
 * still, and reads as it did. A match's ending is a show, whatever the hands did before it and do meanwhile. Regression (the
 * testers of 2026-12-28): it kept the reading of the seconds before it, nothing after a death, and YOU LOSE took interest
 * from 61 to 6 and viewers from 58,000 to 35,000.
 */
export function deadwatchStatus(s: GameState): DeadwatchStatus {
  if (endingNow(s)) return PLAYED
  const r = s.deadwatch.last
  return r !== null && (s.clock.sec - r.at <= DEADWATCH.staleSec || titleUp(s) !== null) ? r.status : IDLE
}

/**
 * The keys are off the match on a short trip: its reports say "unfocused", for no longer than DEADWATCH.awaySec yet.
 */
function awayNow(s: GameState, status: DeadwatchStatus): boolean {
  const from = s.deadwatch.awayFrom
  return status.kind === 'idle' && status.why === 'unfocused' && from !== null && s.clock.sec - from < DEADWATCH.awaySec
}

/**
 * He is in his mail or with a Claude, and the dead wait for him as they do while he types: as long as chat does. Regression (two
 * newcomers, 2026-12-29): three lives were gone over one letter.
 */
export function deadWait(s: GameState): boolean {
  const { last } = s.deadwatch
  return last !== null && s.desk.focus !== 'deadwatch' && endingNow(s) === null && awayNow(s, last.status)
}

/**
 * Just put on stream, and its match has not reported since: the hands are on their way to it, not idle. Nor are they on
 * day 1 while a lesson holds the match, or in the seconds it takes a stranger to find the keys: chat called him AFK for
 * doing what the lesson had told him.
 */
export function deadwatchStarting(s: GameState): boolean {
  const { airFrom, last } = s.deadwatch
  // The tick it goes on stream, chat speaks before this system has seen it there.
  if (airFrom === null) return s.audience.share.deadwatch > 0
  if (heldFor(s) > 0) return true
  const from = Math.max(airFrom, dayOne(s) ? playsFrom(s) : 0)
  const since = s.clock.sec - from
  if (last === null || last.at < from) return since < DEADWATCH.staleSec
  return dayOne(s) && since < DEADWATCH.findKeysSec && last.idleSec > last.at - from - 1
}

function feed(s: GameState): void {
  const status = deadwatchStatus(s)
  const ending = endingNow(s)
  const perf = ending ? DEADWATCH.endingPerf[ending] : status.kind === 'active' ? s.deadwatch.last!.perf : 0
  // Longer than a glance, his line over his face is a trip of the hands like any other: the game is paused.
  const { open } = s.senses.line
  const types = waitsForWords(s) && open !== null && s.clock.sec - open >= GLANCE_SEC
  const away = types || awayNow(s, status) || deadwatchStarting(s)
  feedAudience(s, { deadwatch: { perf, autopilot: status.kind === 'autopilot', idle: status.kind === 'idle' && !away, away } })
}

export const deadwatchSystem: System = {
  id: 'deadwatch',
  init(s) {
    s.deadwatch = {
      last: null,
      hitAt: null,
      awayFrom: null,
      airFrom: null,
      momentUntil: 0,
      streak: 0,
      reading: null,
      today: { kills: 0, headshots: 0, deaths: 0, playSec: 0, autopilotSec: 0, idleSec: 0 },
    }
  },
  // Nobody plays Deadwatch off stream: the audience reads it as idle, not the spine's default half-good player.
  onDayStart(s) {
    s.deadwatch.today = { kills: 0, headshots: 0, deaths: 0, playSec: 0, autopilotSec: 0, idleSec: 0 }
    feed(s)
  },
  onGoLive(s) {
    s.deadwatch.last = null
    s.deadwatch.hitAt = null
    s.deadwatch.awayFrom = null
    s.deadwatch.airFrom = null
    s.deadwatch.momentUntil = 0
    s.deadwatch.reading = null
    feed(s)
  },
  tick(s, dt) {
    const o = s.deadwatch
    o.airFrom = s.audience.share.deadwatch > 0 ? (o.airFrom ?? s.clock.sec) : null
    // The match stands still while he types over his face, or is off for a moment: its last report stays as fresh as it was.
    if (o.last && (waitsForWords(s) || deadWait(s))) o.last.at += dt
    feed(s)
    if (s.audience.share.deadwatch <= 0) {
      o.reading = null
      return
    }
    const status = deadwatchStatus(s)
    if (status.kind === 'active') o.today.playSec += dt
    else if (status.kind === 'autopilot') o.today.autopilotSec += dt
    else o.today.idleSec += dt
    if (status.kind !== o.reading) emit(s, { type: 'deadwatch/status', status })
    o.reading = status.kind
  },
  handle(s, a) {
    if (a.type !== 'deadwatch/report') return false
    if (s.clock.phase !== 'live' || s.clock.paused) return true
    const o = s.deadwatch
    const r = a.report
    const was = o.last?.phase
    o.last = { at: s.clock.sec, perf: r.perf, status: r.status, idleSec: r.idleSec, backSec: r.backSec, playedBack: r.playedBack, lent: r.lent, waiting: r.waiting, focused: r.focused, phase: r.phase, fired: r.window.shots > 0, hurt: r.damageTaken > 0 }
    if (r.hits > 0) o.hitAt = s.clock.sec
    o.awayFrom = r.status.kind === 'idle' && r.status.why === 'unfocused' ? (o.awayFrom ?? s.clock.sec) : null
    o.today.kills += r.kills
    o.today.headshots += r.headshots
    o.today.deaths += r.deaths
    o.streak = r.streak
    if (r.kills > 0) emit(s, { type: 'deadwatch/killed' })
    if ((r.phase === 'over' || r.phase === 'ended') && (was === 'play' || was === 'down')) emit(s, { type: 'deadwatch/cleared' })
    // The biggest thing in this second, if chat is not still reacting to the last one. A match won or lost never waits:
    // its ending plays now, and the light with it.
    const big = [...r.moments].sort((x, y) => y.size - x.size || x.valence - y.valence)[0]
    const ends = big?.kind === 'victory' || big?.kind === 'defeat'
    if (big && (ends || s.clock.sec >= o.momentUntil)) {
      const seen = openMoment(s, { kind: big.kind, valence: big.valence, size: big.size, source: 'deadwatch' })
      if (seen) o.momentUntil = s.clock.sec + DEADWATCH.momentGapSec
      if (seen && big.kind === 'victory') light(s, 'happy', 'victory')
      if (seen && big.kind === 'defeat') light(s, 'angry', 'defeat')
    }
    feed(s)
    return true
  },
}
