// Streaming 101: the four things a streamer does, one at a time, live, on day 1. Each is learned by doing it, and chat
// answers at once. The words are the screen's (ui/opening/Lesson.tsx).
import { dayOne } from '../../dayOne'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { keyViewer } from '../chat'
import { CLOCK, jumpTo } from '../clock'
import { fillFace } from '../desk'
import { light, off } from '../lights'
import { handsPlaying } from '../senses'
import type { Lesson } from './types'

export const LESSONS: readonly Lesson[] = ['game', 'face', 'superchat', 'subscriber']

const INTRO = {
  playSec: 10, // of play, for "play a game"
  beatSec: 4, // between lessons
  tellSec: 11, // to read what the face lesson is about
  holdSec: 1.5, // of the right face under each light
  paid: 500,
  months: 61,
  restSec: 90, // what is left of the day once everything is learned
}

/** What day 1 is teaching now; null between lessons, once all are learned, and on every other day. */
export function lessonOf(s: GameState): Lesson | null {
  if (!dayOne(s) || s.clock.phase !== 'live' || s.clock.sec < s.intro.nextAt) return null
  return LESSONS[s.intro.learned.length] ?? null
}

function learn(s: GameState, lesson: Lesson): void {
  const i = s.intro
  i.learned.push(lesson)
  i.nextAt = s.clock.sec + INTRO.beatSec
  emit(s, { type: 'intro/learned', lesson })
  if (i.learned.length < LESSONS.length) return
  emit(s, { type: 'intro/done' })
  jumpTo(s, CLOCK.liveSec - INTRO.restSec)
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

/** The player has read it: on to the green light. */
export const skipTold = (s: GameState): void => void (s.intro.face.sec = Math.max(s.intro.face.sec, INTRO.tellSec))

export const introSystem: System = {
  id: 'intro',
  init(s) {
    s.intro = { learned: [], nextAt: 0, playedSec: 0, face: { step: 'told', sec: 0 }, paid: INTRO.paid, months: INTRO.months }
  },
  onGoLive(s) {
    if (dayOne(s)) s.intro.nextAt = 2
  },
  tick(s, dt) {
    const i = s.intro
    switch (lessonOf(s)) {
      case 'game':
        if (handsPlaying(s) && (i.playedSec += dt) >= INTRO.playSec) learn(s, 'game')
        return
      case 'face':
        faceLesson(s, dt)
        return
      case 'superchat':
        if (!s.chat.rainbow) keyViewer(s, { paid: i.paid })
        return
      case 'subscriber':
        if (!s.chat.rainbow) keyViewer(s, { months: i.months })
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
  },
}
