// The voices that read out what the player types. (user, 2026-12-22) "pick a VTuber avatar & TTS so you can type and
// it'll read your 'responses' live to you."
//
// Each is a character made from whatever voice this device has: a few it would rather have, then its pitch and its
// pace, so the six stay apart on a device with a single voice. Only a voice that runs on this device is ever used: a
// cloud voice would send the player's words out of the browser (docs/STREAMER.md, "Privacy").

export interface VoiceCharacter {
  id: string
  name: string
  /** What it says as it is picked. */
  line: string
  /** Device voices it would rather have, best first, by how their names start (macOS, Windows, ChromeOS, Linux). */
  likes: RegExp[]
  /** 0 to 2, 1 is the voice's own. */
  pitch: number
  /** 1 is the voice's own pace. */
  rate: number
}

export const VOICES: readonly [VoiceCharacter, ...VoiceCharacter[]] = [
  {
    id: 'hype',
    name: 'Hype',
    line: "LET'S GO! I have no idea what is happening!",
    likes: [/^samantha/i, /^microsoft (zira|jenny)/i, /^(karen|tessa|allison)/i],
    pitch: 1.25,
    rate: 1.22,
  },
  {
    id: 'trailer',
    name: 'Movie trailer',
    line: 'In a world where I forgot to mute myself.',
    likes: [/^(alex|tom|aaron)/i, /^ralph/i, /^microsoft (david|guy)/i, /^(rocko|reed)/i],
    pitch: 0.35,
    rate: 0.84,
  },
  {
    id: 'nana',
    name: 'Nana',
    line: 'Hello, dears. Which one of you is the internet?',
    likes: [/^grandma/i, /^(kathy|moira|fiona)/i, /^microsoft (hazel|susan|zira)/i],
    pitch: 0.95,
    rate: 0.86,
  },
  {
    id: 'robot',
    name: 'Definitely human',
    line: 'I am a normal human. I enjoy water.',
    likes: [/^zarvox/i, /^(trinoids|fred)/i, /^microsoft mark/i],
    pitch: 0.7,
    rate: 0.95,
  },
  {
    id: 'helium',
    name: 'Helium',
    line: 'This is my real voice. STOP LAUGHING!',
    likes: [/^(junior|princess|flo|sandy)/i, /^(samantha|kathy)/i, /^microsoft zira/i],
    pitch: 2,
    rate: 1.18,
  },
  {
    id: 'posh',
    name: 'Posh',
    line: 'Five dollars? How frightfully generous.',
    likes: [/^(daniel|oliver|arthur|jamie)/i, /^microsoft (george|ryan|hazel)/i, /^(kate|serena)/i],
    pitch: 0.92,
    rate: 0.98,
  },
]
export type VoiceId = string

export const voiceCharacter = (id: VoiceId): VoiceCharacter => VOICES.find((v) => v.id === id) ?? VOICES[0]

/**
 * This device's voice for a character: one it likes, else any English one, else any at all. Null when no voice runs on
 * the device itself; a cloud voice is never the answer.
 */
export function deviceVoice(c: VoiceCharacter, all: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const here = all.filter((v) => v.localService === true)
  const english = here.filter((v) => /^en\b/i.test(v.lang.replace('_', '-')))
  for (const like of c.likes) {
    const v = english.find((x) => like.test(x.name))
    if (v) return v
  }
  return english.find((v) => v.default) ?? english[0] ?? here[0] ?? null
}
