// Each game is its own page at its own address (the owner, 2026-12-20: "each should be its own thing"): Civilatum's
// page is index.html, Streamer Mode's streamer.html (vite.config.ts builds one of them). A link to either shows that
// game's own name, words and preview image, and neither page names the other game.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string): Buffer => readFileSync(new URL(`../${path}`, import.meta.url))
const page = (path: string): string => read(path).toString('utf8')
const meta = (html: string, key: string): string | undefined =>
  html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1]

/** A PNG's width and height, from its header. */
function pngSize(file: Buffer): [number, number] {
  expect(file.subarray(1, 4).toString('latin1')).toBe('PNG')
  return [file.readUInt32BE(16), file.readUInt32BE(20)]
}

describe("Streamer Mode's page", () => {
  const html = page('streamer.html')

  it('is named Streamer Mode, in one plain sentence, and names no other game', () => {
    expect(html).toMatch(/<title>Streamer Mode<\/title>/)
    expect(meta(html, 'og:title')).toBe('Streamer Mode')
    const about = meta(html, 'og:description') ?? ''
    expect(about).toMatch(/^[^.!?]+[.!?]$/)
    expect(meta(html, 'description')).toBe(about)
    expect(html).not.toMatch(/civilatum|legends/i)
  })

  it('has a preview of its own at its own address, 1200 by 630', () => {
    expect(meta(html, 'og:url')).toBe('https://discordwell.com/streamer/')
    expect(meta(html, 'og:image')).toBe('https://discordwell.com/streamer/og.png')
    expect(meta(html, 'twitter:image')).toBe('https://discordwell.com/streamer/og.png')
    expect(meta(html, 'twitter:card')).toBe('summary_large_image')
    expect(pngSize(read('public/streamer/og.png'))).toEqual([1200, 630])
  })

  // The regression of src/ui/screens/boot.test.ts, for this page: no blank page while the game downloads.
  it('shows its name in #root until React replaces it, with its styles inline', () => {
    const root = html.match(/<div id="root">([\s\S]*?)<\/div>\s*<script/)?.[1] ?? ''
    expect(root).toMatch(/Streamer Mode/)
    expect(html).not.toMatch(/<link[^>]+stylesheet/)
  })
})

describe("Civilatum's page", () => {
  const html = page('index.html')

  it('keeps its own name and preview, and names no other game', () => {
    expect(html).toMatch(/<title>Civilatum<\/title>/)
    expect(meta(html, 'og:image')).toBe('https://discordwell.com/civilatum/og.png')
    expect(pngSize(read('public/civilatum/og.png'))).toEqual([1200, 630])
    expect(html).not.toMatch(/streamer|legends/i)
  })
})
