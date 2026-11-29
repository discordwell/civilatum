import { describe, expect, it } from 'vitest'
import { windowProblem } from './Stage'

// Regression: on a portrait phone or tablet the 1440x900 stage was a strip with 2-7 px text and nothing said why.
// And a landscape phone was told to turn the screen sideways: it is too small either way up.
describe('windowProblem', () => {
  it('flags portrait and stages scaled below readable, and nothing a laptop or desktop opens', () => {
    for (const [w, h] of [[820, 1180], [720, 900]]) expect(windowProblem(w, h), `${w}x${h}`).toBe('turn')
    for (const [w, h] of [[390, 844], [375, 667], [844, 390], [667, 375], [800, 500]]) expect(windowProblem(w, h), `${w}x${h}`).toBe('small')
    for (const [w, h] of [[1440, 900], [1280, 720], [1024, 768], [1180, 820], [1920, 1080], [2560, 1080]]) expect(windowProblem(w, h), `${w}x${h}`).toBeNull()
  })
})
