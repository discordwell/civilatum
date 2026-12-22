// How viewers see and hear the player, as chosen while setting up (ui/opening/SetUp.tsx) or later under the
// microphone and camera icons (GearPanel.tsx), and kept in this browser for the next run. Whether a device is on is
// the sim's own switch (stream/senses); this is what is drawn and which voice reads.
import { useSyncExternalStore } from 'react'
import { VOICES } from '../../senses/tts/cast'
import type { VoiceId } from '../../senses/tts/cast'
import { CAST } from '../../senses/vtuber/cast'
import type { VtuberId } from '../../senses/vtuber/cast'
import { isDevSession } from '../url'

export interface You {
  /** The cartoon of yourself, which follows a webcam, or a VTuber. */
  see: 'webcam' | 'vtuber'
  vtuber: VtuberId
  /** Your microphone, or your typed words read out. */
  hear: 'mic' | 'type'
  voice: VoiceId
}

export const YOU_KEY = 'streamer/you'
// (user, 2026-12-22) "or, if you don't, the game will let you pick a VTuber avatar & TTS": what a player who chooses
// nothing gets.
const NEW: You = { see: 'vtuber', vtuber: CAST[0].id, hear: 'type', voice: VOICES[0].id }

function load(): You {
  if (isDevSession()) return NEW
  try {
    const kept = JSON.parse(globalThis.localStorage?.getItem(YOU_KEY) ?? 'null') as unknown
    const r = (kept ?? {}) as Partial<Record<keyof You, unknown>>
    return {
      see: r.see === 'webcam' ? 'webcam' : 'vtuber',
      vtuber: CAST.find((c) => c.id === r.vtuber)?.id ?? NEW.vtuber,
      hear: r.hear === 'mic' ? 'mic' : 'type',
      voice: VOICES.find((v) => v.id === r.voice)?.id ?? NEW.voice,
    }
  } catch {
    return NEW // storage blocked, or a record nobody can read
  }
}

let current: You | null = null
const subs = new Set<() => void>()

export const you = (): You => (current ??= load())

export function setYou(next: Partial<You>): void {
  current = { ...you(), ...next }
  for (const l of subs) l()
  if (isDevSession()) return
  try {
    globalThis.localStorage?.setItem(YOU_KEY, JSON.stringify(current))
  } catch {
    // Storage blocked or full: the choice lasts this visit.
  }
}

export function useYou(): You {
  return useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    you,
    you,
  )
}

/** The one `by` places along from the one named `id`, round and round. */
export function along<T extends { id: string }>(list: readonly T[], id: string, by: number): T {
  const at = Math.max(0, list.findIndex((x) => x.id === id))
  return list[(at + by + list.length) % list.length]!
}
