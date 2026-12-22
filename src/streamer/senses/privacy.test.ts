// The owner's hard rule: what the microphone and the camera capture is worked on in the player's browser and never
// leaves it. Any file of the senses could open a way out without the others seeing it, so this reads them all.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const STREAMER = fileURLToPath(new URL('..', import.meta.url))
const WAYS_OUT =
  /\bfetch\s*\(|new\s+(XMLHttpRequest|WebSocket|EventSource|RTCPeerConnection|WebTransport)\b|sendBeacon|processLocally\s*[:=]\s*false/

it('nothing in the senses can send what they hear or see out of the page, and speech stays on the device', () => {
  const files = ['senses', 'ui/senses'].flatMap((dir) =>
    readdirSync(join(STREAMER, dir), { recursive: true, encoding: 'utf8' }).map((f) => join(dir, f)),
  )
  // Not the benches and part pages, which play recordings of their own, nor camera/offline.ts, which shuts these ways out
  // for the face library.
  const game = files.filter((f) => /\.tsx?$/.test(f) && !/\.test\.|(^|\/)(bench|check)\/|part\.tsx$|offline\.ts$/.test(f))
  expect(game.length).toBeGreaterThan(10)
  expect(game.filter((f) => WAYS_OUT.test(readFileSync(join(STREAMER, f), 'utf8')))).toEqual([])
  expect(readFileSync(join(STREAMER, 'senses/speech/speech.ts'), 'utf8')).toContain('rec.processLocally = true')
})
