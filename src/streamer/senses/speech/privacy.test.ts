// Nothing the microphone captures may leave the page (SPEC 6, coordinator.md). The sense's own code has no way out:
// no network call of any kind. The part page is left out, since its bench mode fetches a recording into the page.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const here = new URL('.', import.meta.url).pathname
const SENSE = readdirSync(here).filter((f) => /\.ts$/.test(f) && !/\.test\.ts$|\.fixture\.ts$/.test(f))
const WAYS_OUT = /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|RTCPeerConnection|\bimport\s*\(/

describe('privacy', () => {
  it('has no network call anywhere in the sense', () => {
    expect(SENSE).toEqual(expect.arrayContaining(['speech.ts', 'ears.ts', 'match.ts', 'fake.ts']))
    for (const f of SENSE) expect(readFileSync(here + f, 'utf8'), f).not.toMatch(WAYS_OUT)
  })

  it('never turns off on-device processing', () => {
    for (const f of SENSE) expect(readFileSync(here + f, 'utf8'), f).not.toMatch(/processLocally\s*[:=]\s*false/)
  })
})
