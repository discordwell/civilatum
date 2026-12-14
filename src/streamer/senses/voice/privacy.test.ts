// Nothing the microphone hears may leave the page (SPEC section 6). The sense's code holds no way to send anything:
// if one is ever added, this fails and names the file.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const NETWORK = /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection|importScripts)\b|\bimport\s*\(\s*['"`]https?:/

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return e.name === 'bench' || e.name === 'test' ? [] : sources(join(dir, e.name))
    return /\.tsx?$/.test(e.name) && !e.name.endsWith('.test.ts') ? [join(dir, e.name)] : []
  })
}

describe('the voice sense', () => {
  it('has no code that could send what it hears anywhere', () => {
    const files = sources(__dirname)
    expect(files.length).toBeGreaterThan(5)
    const offenders = files.filter((f) => NETWORK.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })
})
