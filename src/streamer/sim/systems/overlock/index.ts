// The Overlock system: reports in, the audience's inputs and chat's moments out. Played well, Overlock is free
// entertainment; sat in front of or played on autopilot, chat is "so annoyed" (brief): the audience values idle
// below an empty frame and autopilot below nothing, and this system only says which one the player is doing.
import type { OverlockStatus } from '../../../overlock/report'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { feedAudience, openMoment } from '../audience'
import { OVERLOCK } from './tuning'

export { OVERLOCK }

/** Nobody is playing: no report lately. */
const IDLE: OverlockStatus = { kind: 'idle', why: 'no-input' }

/** How the play reads now: the last report's status, or idle once it is stale. */
export function overlockStatus(s: GameState): OverlockStatus {
  const r = s.overlock.last
  return r !== null && s.clock.sec - r.at <= OVERLOCK.staleSec ? r.status : IDLE
}

/** The keys are off the match on a short trip: its reports say "unfocused", for no longer than OVERLOCK.awaySec yet. */
function awayNow(s: GameState, status: OverlockStatus): boolean {
  const from = s.overlock.awayFrom
  return status.kind === 'idle' && status.why === 'unfocused' && from !== null && s.clock.sec - from < OVERLOCK.awaySec
}

function feed(s: GameState): void {
  const status = overlockStatus(s)
  const perf = status.kind === 'active' ? s.overlock.last!.perf : 0
  const away = awayNow(s, status)
  feedAudience(s, { overlock: { perf, autopilot: status.kind === 'autopilot', idle: status.kind === 'idle' && !away, away } })
}

export const overlockSystem: System = {
  id: 'overlock',
  init(s) {
    s.overlock = {
      last: null,
      awayFrom: null,
      momentUntil: 0,
      reading: null,
      today: { kills: 0, headshots: 0, deaths: 0, playSec: 0, autopilotSec: 0, idleSec: 0 },
    }
  },
  // Nobody plays Overlock on the bench: the audience reads it as idle, not the spine's default half-good player.
  onDayStart(s) {
    s.overlock.today = { kills: 0, headshots: 0, deaths: 0, playSec: 0, autopilotSec: 0, idleSec: 0 }
    feed(s)
  },
  onGoLive(s) {
    s.overlock.last = null
    s.overlock.awayFrom = null
    s.overlock.momentUntil = 0
    s.overlock.reading = null
    feed(s)
  },
  tick(s, dt) {
    feed(s)
    const o = s.overlock
    if (s.audience.share.overlock <= 0) {
      o.reading = null
      return
    }
    const status = overlockStatus(s)
    if (status.kind === 'active') o.today.playSec += dt
    else if (status.kind === 'autopilot') o.today.autopilotSec += dt
    else o.today.idleSec += dt
    if (status.kind !== o.reading) emit(s, { type: 'overlock/status', status })
    o.reading = status.kind
  },
  handle(s, a) {
    if (a.type !== 'overlock/report') return false
    if (s.clock.phase !== 'live' || s.clock.paused) return true
    const o = s.overlock
    const r = a.report
    o.last = { at: s.clock.sec, perf: r.perf, status: r.status, idleSec: r.idleSec, backSec: r.backSec, playedBack: r.playedBack, lent: r.lent, waiting: r.waiting, focused: r.focused, phase: r.phase }
    o.awayFrom = r.status.kind === 'idle' && r.status.why === 'unfocused' ? (o.awayFrom ?? s.clock.sec) : null
    o.today.kills += r.kills
    o.today.headshots += r.headshots
    o.today.deaths += r.deaths
    // The biggest thing in this second, if chat is not still reacting to the last one.
    const big = [...r.moments].sort((x, y) => y.size - x.size || x.valence - y.valence)[0]
    if (big && s.clock.sec >= o.momentUntil) {
      const seen = openMoment(s, { kind: big.kind, valence: big.valence, size: big.size, source: 'overlock' })
      if (seen) o.momentUntil = s.clock.sec + OVERLOCK.momentGapSec
    }
    feed(s)
    return true
  },
}
