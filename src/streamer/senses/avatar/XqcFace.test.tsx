import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { XqcFace } from './XqcFace'

/** The attributes of the element drawn for one moving part. */
const part = (html: string, name: string) => new RegExp(`<[a-z]+ data-part="${name}"([^>]*)>`).exec(html)?.[1] ?? ''

describe('the facecam face', () => {
  it('is an image named "This is you"', () => {
    const html = renderToStaticMarkup(<XqcFace />)
    expect(html).toMatch(/<svg[^>]*role="img"[^>]*aria-label="This is you"/)
  })

  it('draws the pose it is given on the first frame, before any animation runs', () => {
    expect(part(renderToStaticMarkup(<XqcFace pose={{ present: false }} />), 'who')).toContain('visibility="hidden"')
    expect(part(renderToStaticMarkup(<XqcFace pose={{ present: true }} />), 'who')).toContain('visibility="visible"')
  })

  it('a pose reader that throws draws the idle instead of taking the page down', () => {
    const broken = () => {
      throw new Error('camera gone')
    }
    const html = renderToStaticMarkup(<XqcFace pose={broken} mood="happy" />)
    expect(part(html, 'who')).toContain('visibility="visible"')
  })

  it('nonsense from a plain-JS caller still draws a whole face, never NaN', () => {
    const junk = { head: { yaw: Infinity }, eyes: { lookX: Number.NaN }, mouth: { open: -5 } }
    // @ts-expect-error a mood that does not exist
    const html = renderToStaticMarkup(<XqcFace pose={junk} mood="ecstatic" voice={{ talk: Number.NaN, yell: true }} at={Number.NaN} />)
    expect(html.match(/"[^"]*(NaN|Infinity)[^"]*"/g)).toBeNull()
    expect(part(html, 'who')).toContain('visibility="visible"')
  })

  it('two faces on one page do not share gradient or clip ids', () => {
    const html = renderToStaticMarkup(
      <>
        <XqcFace mood="happy" />
        <XqcFace mood="bored" />
      </>,
    )
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBeGreaterThan(20)
    expect(new Set(ids).size).toBe(ids.length)
    // Every url(#...) points at an id that exists.
    for (const [, ref] of html.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(ref)
  })
})
