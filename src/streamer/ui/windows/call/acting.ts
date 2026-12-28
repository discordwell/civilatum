// How the guest on the call acts, from the call's own clock: they drop in, say their line, wait for you, doze off when you
// take too long, take your answer with a face, watch your stream in between, and wave before they sink.
import { GUESTS } from '../../../content/mail'
import type { GuestId } from '../../../content/mail'
import type { FaceMood, FaceVoice, PoseInput } from '../../../senses/avatar/types'
import { GUESTS_TUNING, farewell, openLine } from '../../../sim/systems/guests'
import type { GameState } from '../../../sim/types'
import { onEvents } from '../../store'

export interface Acting {
  doing: 'dropping' | 'landed' | 'talking' | 'waiting' | 'dozing' | 'watching' | 'glad' | 'lost' | 'cross' | 'waving' | 'sinking'
  mood: FaceMood
  pose?: PoseInput
  voice?: FaceVoice
}

/** The wall and the desk take the guest's colour for this long as they come. */
export const ARRIVE_SEC = 2
/** Where the drop ends (call.css sm-drop-*). */
const LANDS_SEC = 0.45
/** Nobody has answered yet: they say it again, and then they fall asleep. */
const AGAIN_SEC = 8
const DOZE_SEC = 14.5
/** The goodbye's end: they sink out of sight (call.css sm-sink). */
const SINK_SEC = 0.9
const FACE_SEC = { glad: 2.6, lost: 2.2, cross: 2.6 }

const ALL = { openScreenLeft: 1, openScreenRight: 1 }
const NONE = { openScreenLeft: 0, openScreenRight: 0 }
const STARTLED: PoseInput = {
  eyes: ALL,
  brows: { raiseScreenLeft: 1, raiseScreenRight: 1, furrow: 0 },
  mouth: { open: 0.85, smile: 0, pucker: 0.94 },
}
/** One brow up and the head on one side: that was not an answer. */
const LOST: PoseInput = {
  head: { roll: 14, yaw: 4 },
  eyes: { ...ALL, lookX: 0, lookY: -0.5 },
  brows: { raiseScreenLeft: 1, raiseScreenRight: 0, furrow: 0.2 },
  mouth: { open: 0.12, smile: 0, frown: 0.3, pucker: 0.3, shiftX: 0.6 },
}
const ASLEEP: PoseInput = { eyes: NONE, mouth: { open: 0, frown: 0.2 }, head: { roll: 10, pitch: 12 } }
/** You are below them, and what you stream is on their left. */
const AT_YOU: PoseInput = { head: { yaw: 0, pitch: 8 }, eyes: { ...ALL, lookX: 0, lookY: -0.8 } }
const AT_THE_STREAM: PoseInput = { head: { yaw: -24 }, eyes: { lookX: -0.9, lookY: -0.2 } }

type Took = { guest: GuestId; as: 'glad' | 'lost' | 'cross'; day: number; sec: number }
let took: Took | null = null
onEvents((ev, s) => {
  if (ev.type === 'guests/answered') took = { guest: ev.guest, as: ev.reply?.quote ? 'lost' : 'glad', day: s.clock.day, sec: s.clock.sec }
  else if (ev.type === 'guests/missed') took = { guest: ev.guest, as: 'cross', day: s.clock.day, sec: s.clock.sec }
})

/** How long a line takes to say. */
const sayingSec = (text: string): number => Math.min(5, 0.9 + text.length * 0.05)

/** The guest who is coming in now, for the desk to take their colour. */
export function arriving(s: GameState): { id: GuestId; color: string; at: number } | null {
  const v = s.guests.visit
  return v && s.clock.sec - v.startedAt < ARRIVE_SEC ? { id: v.guest, color: GUESTS[v.guest].color, at: v.startedAt } : null
}

export function acting(s: GameState): Acting {
  const now = s.clock.sec
  const v = s.guests.visit
  if (!v) {
    const since = now - s.guests.bye!.at
    if (since > GUESTS_TUNING.byeSec - SINK_SEC) return { doing: 'sinking', mood: 'happy' }
    return { doing: 'waving', mood: 'happy', voice: { talk: since < sayingSec(farewell(s)?.text ?? '') ? 1 : 0 } }
  }
  const here = now - v.startedAt
  if (here < LANDS_SEC) return { doing: 'dropping', mood: 'neutral', pose: STARTLED }
  const line = openLine(s)
  if (line) {
    const since = now - line.at
    const long = sayingSec(line.def.text)
    if (since < long || (since > AGAIN_SEC && since < AGAIN_SEC + long)) return { doing: 'talking', mood: 'neutral', voice: { talk: 1 } }
    if (since > DOZE_SEC) return { doing: 'dozing', mood: 'bored', pose: ASLEEP }
    return { doing: 'waiting', mood: 'neutral', pose: AT_YOU }
  }
  if (took && took.guest === v.guest && took.day === s.clock.day && now >= took.sec && now - took.sec < FACE_SEC[took.as]) {
    if (took.as === 'lost') return { doing: 'lost', mood: 'neutral', pose: now - took.sec < 0.7 ? STARTLED : LOST }
    return { doing: took.as, mood: took.as === 'glad' ? 'happy' : 'frustrated' }
  }
  if (here < GUESTS_TUNING.firstLineSec + 1) return { doing: 'landed', mood: 'happy' }
  // They see what you see.
  if (s.lights.on) return { doing: 'watching', mood: s.lights.on.feeling === 'happy' ? 'happy' : 'frustrated' }
  return { doing: 'watching', mood: 'neutral', pose: AT_THE_STREAM }
}
