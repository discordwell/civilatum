// Streaming 101: the four things a streamer does, one at a time, live, on day 1. Each is learned by doing it, and chat
// answers at once. He plays first, and again before each of the others: they come between two waves of the dead, or at the
// machine after so many balls, and never while he types. No lesson works against the game it interrupts: it holds it or takes
// it away whole, and hands it back with the keys, counted in. The words are the screen's (ui/opening/Lesson.tsx).
import { FALL_SEC } from '../../../gacha/board'
import { dayOne } from '../../dayOne'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { CHAT, keyViewer } from '../chat'
import { CLOCK, jumpTo } from '../clock'
import { endingNow } from '../deadwatch'
import { lookedAt, onARun } from '../gacha/duel'
import { fillFace, giveKeys, isGamePane, shownOn } from '../desk'
import { light, off } from '../lights'
import { midLine } from '../senses'
import type { Lesson } from './types'

export const LESSONS: readonly Lesson[] = ['game', 'face', 'superchat', 'subscriber']

export const INTRO = {
  // Until 2026-12-29 the first kill called the second lesson, and three strangers were interrupted four times in the first
  // minute of their first fight. Now it takes a wave of the dead, or
  balls: 8, // this many at Gacha Gamblor, in no less than
  ballsSec: 15, // this long (ten of them are one press), or
  drySec: 40, // this long without a kill or a ball, or
  playSec: 60, // this long with one or the other now and then.
  tellSec: 11, // to read what the face lesson is about
  holdSec: 1.5, // of the right face under each light
  readSec: 2, // of a name lesson's line, before talk in general counts as the name
  paid: 500,
  months: 61,
  countInSec: 2, // before a game a lesson hands back plays again
  beatSec: 3.2, // from the end of a wave to the lesson: its scoreboard, and what chat makes of it
  afterSec: 1, // from the end of what kept it waiting: a light, a line of his, the last ball on its way
  fallSec: 8, // for whoever drops one after the other, at most this much later: ten are down after four
  doneSec: 5, // "That's streaming." stands
  deafSec: 0.5, // a lesson that has just come up takes no key: his finger was still on the trigger
  restSec: 85, // of the day, once that line has gone. 30 until 2026-12-29: two newcomers had just begun to play, and midnight came with ten balls in the air
}

/** What day 1 is teaching now; null between lessons, under a game's own light, once all are learned, and on every other day. */
export function lessonOf(s: GameState): Lesson | null {
  if (!dayOne(s) || s.clock.phase !== 'live' || s.intro.upAt === null) return null
  if (s.lights.on && s.lights.on.cue !== 'lesson') return null
  return LESSONS[s.intro.learned.length] ?? null
}

export const allLearned = (s: GameState): boolean => s.intro.learned.length >= LESSONS.length

/** Everything is learned and said: the rest of day 1 is a stream like any other. */
export const lessonsOver = (s: GameState): boolean => allLearned(s) && s.clock.sec >= (s.intro.nextAt ?? 0)

/**
 * One is up or about to be, over a game he plays: until it is learned no wave comes, or the match would be torn away as the first of
 * them climb in.
 */
export const lessonDue = (s: GameState): boolean =>
  dayOne(s) && s.intro.learned.length > 0 && !allLearned(s) && (s.intro.upAt !== null || s.intro.nextAt !== null)

/** A lesson has only just come up, over whatever his hands were at in the game. */
export function lessonDeaf(s: GameState): boolean {
  const lesson = lessonOf(s)
  return lesson !== null && lesson !== 'game' && s.clock.sec - s.intro.upAt! < INTRO.deafSec
}

const noPlay = (): GameState['intro']['play'] => ({ sec: 0, dry: 0, waves: 0, balls: 0 })

/** He has had his play before the next lesson. */
function played(s: GameState, dt: number): boolean {
  const p = s.intro.play
  if (shownOn(s.desk).some(isGamePane)) {
    p.sec += dt
    p.dry += dt
  }
  return p.waves > 0 || (p.balls >= INTRO.balls && p.sec >= INTRO.ballsSec) || p.dry >= INTRO.drySec || p.sec >= INTRO.playSec
}

/** The next lesson is due and comes up now, if nothing else has him: no light, no match's end, no line of his, and for a while no ball that still falls. */
function comeUp(s: GameState, dt: number): void {
  const i = s.intro
  const now = s.clock.sec
  if (i.nextAt === null || now < i.nextAt) return
  // In the middle of a run against Gamblor its time stands still (2026-12-29: it came as he put his sunglasses on), and it waits while one still looks at
  // what became of the last call, a run of one's end too: the 1 had only begun to fall when the machine was gone.
  if (onARun(s)) return void (i.nextAt += dt)
  if (!lookedAt(s, now - i.nextAt)) return
  // Two times ten balls and a line typed meanwhile, and it came with most of them still at the top (2026-12-29).
  if (s.lights.on || endingNow(s) !== null || midLine(s)) i.nextAt = now + INTRO.afterSec
  else if (now >= (s.gacha.machine.lastRelease ?? 0) + FALL_SEC + INTRO.afterSec || now > i.nextAt + INTRO.fallSec) i.upAt = now
}

function learn(s: GameState, lesson: Lesson): void {
  const i = s.intro
  i.learned.push(lesson)
  i.upAt = null
  i.play = noPlay()
  emit(s, { type: 'intro/learned', lesson })
  if (allLearned(s)) {
    emit(s, { type: 'intro/done' })
    jumpTo(s, CLOCK.liveSec - INTRO.restSec - INTRO.doneSec)
    // The next name comes once that line has gone, and not with the jump.
    s.chat.nextRainbow = Math.max(s.chat.nextRainbow, s.clock.sec + 2 * INTRO.doneSec)
    i.nextAt = s.clock.sec + INTRO.doneSec
  } else i.nextAt = lesson === 'game' ? s.clock.sec + INTRO.beatSec : null
  if (lesson !== 'game') handBack(s)
}

/**
 * The game the lesson interrupted has the keys again, and plays once it is counted in. Between two waves the match counts by
 * itself.
 */
function handBack(s: GameState): void {
  const game = shownOn(s.desk).find(isGamePane)
  s.intro.holds = false
  if (!game) return
  giveKeys(s, game)
  // So it does before a match that begins anew: after a won one 2, 1 stood over the picture, and then ROUND 1 IN 4.
  const phase = game === 'deadwatch' ? s.deadwatch.last?.phase : undefined
  const between = phase === 'over' || phase === 'intro'
  s.intro.playsAt = s.clock.sec + (between ? 0 : INTRO.countInSec)
}

/**
 * (user, 2026-12-22) "you have to make a happy face and angry face so the player can see how the recognition works & what
 * it's expecting." His face fills the stream; the light goes green until he has been thrilled, then red until he has been
 * furious.
 */
function faceLesson(s: GameState, dt: number): void {
  const f = s.intro.face
  if (f.step === 'told') {
    if (f.sec === 0) fillFace(s, true)
    f.sec += dt
    if (f.sec < INTRO.tellSec) return
    f.step = 'happy'
    f.sec = 0
    light(s, 'happy', 'lesson')
    return
  }
  f.sec = s.lights.on?.face === 'right' ? f.sec + dt : 0
  if (f.sec < INTRO.holdSec) return
  f.sec = 0
  if (f.step === 'happy') {
    f.step = 'angry'
    light(s, 'angry', 'lesson')
  } else {
    off(s)
    fillFace(s, false)
    learn(s, 'face')
  }
}

/**
 * A viewer whose name is to be said. The game waits, and so do they; without a microphone the Say box has the keys, whatever
 * is clicked meanwhile.
 */
function nameLesson(s: GameState, why: { paid: number } | { months: number }): void {
  if (!s.intro.holds) keyViewer(s, why)
  s.intro.holds = true
  const r = s.chat.rainbow
  if (r) {
    r.until = s.clock.sec + 2 * CHAT.rainbowSec
    // Whatever he says is meant for them (chat keyViewer), once he has had the time to read who it is.
    s.chat.selected = s.clock.sec - r.at < INTRO.readSec ? null : r.id
  }
  if (s.senses.config.mic === 'off') giveKeys(s, 'chat')
}

/** The player has read it: on to the green light. */
export const skipTold = (s: GameState): void => void (s.intro.face.sec = Math.max(s.intro.face.sec, INTRO.tellSec))

export const introSystem: System = {
  id: 'intro',
  init(s) {
    s.intro = {
      ...{ learned: [], nextAt: 0, upAt: null, play: noPlay(), face: { step: 'told', sec: 0 } },
      ...{ holds: false, playsAt: 0, paid: INTRO.paid, months: INTRO.months },
    }
  },
  onGoLive(s) {
    if (dayOne(s)) s.intro.nextAt = 2
  },
  tick(s, dt) {
    const i = s.intro
    if (!dayOne(s) || allLearned(s)) return
    if (i.upAt === null) {
      if (i.nextAt === null && played(s, dt)) i.nextAt = s.clock.sec + INTRO.beatSec
      comeUp(s, dt)
    }
    switch (lessonOf(s)) {
      case 'game':
        if (played(s, dt)) learn(s, 'game')
        return
      case 'face':
        faceLesson(s, dt)
        return
      case 'superchat':
        nameLesson(s, { paid: i.paid })
        return
      case 'subscriber':
        nameLesson(s, { months: i.months })
    }
  },
  handle(s, a) {
    if (a.type !== 'intro/read') return false
    if (lessonOf(s) === 'face' && s.intro.face.step === 'told') skipTold(s)
    return true
  },
  onEvent(s, ev) {
    const lesson = lessonOf(s)
    if (ev.type === 'chat/shoutout' && (lesson === 'superchat' || lesson === 'subscriber')) learn(s, lesson)
    const { play } = s.intro
    if (ev.type === 'money/in' && ev.kind === 'gacha') Object.assign(play, { balls: play.balls + 1, dry: 0 })
    if (ev.type === 'deadwatch/killed') play.dry = 0
    if (ev.type === 'deadwatch/cleared') play.waves++
  },
}
