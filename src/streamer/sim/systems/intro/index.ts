// Streaming 101: the four things a streamer does, one at a time, live, on day 1. Each is learned by doing it, and chat
// answers at once. The words are the screen's (ui/opening/Lesson.tsx).
import { dayOne } from '../../dayOne'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { keyViewer } from '../chat'
import { CLOCK, jumpTo } from '../clock'
import { handsPlaying } from '../senses'
import type { Lesson } from './types'

export const LESSONS: readonly Lesson[] = ['game', 'face', 'superchat', 'subscriber']

const INTRO = {
  playSec: 10, // of play, for "play a game"
  beatSec: 4, // between lessons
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

export const introSystem: System = {
  id: 'intro',
  init(s) {
    s.intro = { learned: [], nextAt: 0, playedSec: 0, faces: { happy: false, frustrated: false }, paid: INTRO.paid, months: INTRO.months }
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
        if (i.faces.happy && i.faces.frustrated) learn(s, 'face')
        return
      case 'superchat':
        if (!s.chat.rainbow) keyViewer(s, { paid: i.paid })
        return
      case 'subscriber':
        if (!s.chat.rainbow) keyViewer(s, { months: i.months })
    }
  },
  onEvent(s, ev) {
    const lesson = lessonOf(s)
    // A face counts from the camera or from its key, not from a shout.
    if (lesson === 'face' && ev.type === 'stream/gesture' && (ev.via === 'camera' || ev.via === 'keys')) {
      if (ev.valence === 1) s.intro.faces.happy = true
      if (ev.valence === -1) s.intro.faces.frustrated = true
    }
    if (ev.type === 'chat/shoutout' && (lesson === 'superchat' || lesson === 'subscriber')) learn(s, lesson)
  },
}
