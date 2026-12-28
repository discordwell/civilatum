// Streaming 101: the four things a streamer does, one at a time, live, on day 1. Each is learned by doing it, and chat
// answers at once. No lesson works against the game it interrupts: it holds it or takes it away whole, and hands it back
// with the keys, counted in. The words are the screen's (ui/opening/Lesson.tsx).
import { dayOne } from '../../dayOne'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { CHAT, keyViewer } from '../chat'
import { CLOCK, jumpTo } from '../clock'
import { fillFace, giveKeys, isGamePane, shownOn } from '../desk'
import { light, off } from '../lights'
import type { Lesson } from './types'

export const LESSONS: readonly Lesson[] = ['game', 'face', 'superchat', 'subscriber']

export const INTRO = {
  balls: 3, // the third ball at Gacha Gamblor, or the first kill in Deadwatch, is "play a game"
  playSec: 30, // or this long with one on the stream
  tellSec: 11, // to read what the face lesson is about
  holdSec: 1.5, // of the right face under each light
  readSec: 2, // of a name lesson's line, before talk in general counts as the name
  paid: 500,
  months: 61,
  countInSec: 2, // before a game a lesson hands back plays again
  // From a lesson learned to the next one: a beat for chat, and once a game is handed back, time to play it. After the last
  // it is how long "That's streaming." stands.
  beatSec: { game: 3, face: 13, superchat: 9, subscriber: 5 } satisfies Record<Lesson, number>,
  restSec: 30, // of the day, once that line has gone
}

/** What day 1 is teaching now; null between lessons, under a game's own light, once all are learned, and on every other day. */
export function lessonOf(s: GameState): Lesson | null {
  if (!dayOne(s) || s.clock.phase !== 'live' || s.clock.sec < s.intro.nextAt) return null
  if (s.lights.on && s.lights.on.cue !== 'lesson') return null
  return LESSONS[s.intro.learned.length] ?? null
}

export const allLearned = (s: GameState): boolean => s.intro.learned.length >= LESSONS.length

/** Everything is learned and said: the rest of day 1 is a stream like any other. */
export const lessonsOver = (s: GameState): boolean => allLearned(s) && s.clock.sec >= s.intro.nextAt

function learn(s: GameState, lesson: Lesson): void {
  const i = s.intro
  i.learned.push(lesson)
  emit(s, { type: 'intro/learned', lesson })
  if (allLearned(s)) {
    emit(s, { type: 'intro/done' })
    jumpTo(s, CLOCK.liveSec - INTRO.restSec - INTRO.beatSec[lesson])
    // The next name comes once that line has gone, and not with the jump.
    s.chat.nextRainbow = Math.max(s.chat.nextRainbow, s.clock.sec + 2 * INTRO.beatSec[lesson])
  }
  i.nextAt = s.clock.sec + INTRO.beatSec[lesson]
  if (lesson !== 'game') handBack(s)
}

/** The game the lesson interrupted has the keys again, and plays once it is counted in. */
function handBack(s: GameState): void {
  const game = shownOn(s.desk).find(isGamePane)
  s.intro.holds = false
  if (!game) return
  giveKeys(s, game)
  s.intro.playsAt = s.clock.sec + INTRO.countInSec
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
      ...{ learned: [], nextAt: 0, playedSec: 0, balls: 0, face: { step: 'told', sec: 0 } },
      ...{ holds: false, playsAt: 0, paid: INTRO.paid, months: INTRO.months },
    }
  },
  onGoLive(s) {
    if (dayOne(s)) s.intro.nextAt = 2
  },
  tick(s, dt) {
    const i = s.intro
    switch (lessonOf(s)) {
      case 'game':
        if (shownOn(s.desk).some(isGamePane)) i.playedSec += dt
        if (s.deadwatch.today.kills > 0 || i.balls >= INTRO.balls || i.playedSec >= INTRO.playSec) learn(s, 'game')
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
    if (ev.type === 'money/in' && ev.kind === 'gacha' && lesson === 'game') s.intro.balls++
  },
}
