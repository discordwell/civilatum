// The walkable world's drawings, rendered to markup: each piece draws for every input a scene will give it.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { REGULAR_LOOKS, lookOf } from '../hallway/looks'
import { AVATAR_POSES, AVATAR_SIZE, Avatar, avatarBox } from './Avatar'
import { FIG_H, RUN, STAIR, ankleAt, ankleOf, avatarCycleSec, climbAnkleAt, climbHipAt, hipAt, solveLeg } from './gait'
import { REGULARS, Regular, regularBox } from './Regular'
import { STAIRWELL_ART, Stairwell } from './Stairwell'
import { PX_PER_PACE, STREET_LEN, StreetScene, streetCamera, streetLight } from './StreetScene'
import { WorldArtGallery } from './WorldArtGallery'

const ids = (html: string) => [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!)
const refs = (html: string) => [...html.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]!)

describe('Avatar', () => {
  it('draws every pose at every place size, both ways', () => {
    for (const size of Object.values(AVATAR_SIZE))
      for (const pose of AVATAR_POSES)
        for (const facing of [1, -1] as const) {
          const html = renderToStaticMarkup(<Avatar pose={pose} facing={facing} size={size} />)
          expect(html).toContain(`av-pose-${pose}`)
          expect(html).toContain(`width="${avatarBox(size).width}"`)
          expect(html).toContain(`scale(${facing} 1)`)
        }
  })

  it('puts its feet on the point it is given', () => {
    const b = avatarBox(AVATAR_SIZE.street)
    const html = renderToStaticMarkup(<Avatar pose="idle" facing={1} size={AVATAR_SIZE.street} x={400} y={700} />)
    expect(html).toContain(`x="${400 - b.footX}"`)
    expect(html).toContain(`y="${700 - b.footY}"`)
  })

  it('steps at the pace the scene moves it, a scurry at walking speed', () => {
    const pxPerSec = 50 * PX_PER_PACE
    const cycle = avatarCycleSec(AVATAR_SIZE.street, pxPerSec)
    const html = renderToStaticMarkup(<Avatar pose="walk" facing={1} size={AVATAR_SIZE.street} pxPerSec={pxPerSec} />)
    expect(html).toContain(`--av-cycle:${Math.round(cycle * 1000) / 1000}s`)
  })

  it('keeps one tempo from room to street: a hurry everywhere, a blur nowhere', () => {
    // px per pace: the room is 100 paces across 1440 px, the hallway's doors are 20 paces apart at 140 px.
    const stepsPerSec = (size: number, pxPerPace: number) => 2 / avatarCycleSec(size, 50 * pxPerPace)
    const room = stepsPerSec(AVATAR_SIZE.room, 14.4)
    const street = stepsPerSec(AVATAR_SIZE.street, PX_PER_PACE)
    for (const s of [room, stepsPerSec(AVATAR_SIZE.hallway, 7), street]) {
      expect(s).toBeGreaterThan(3.5)
      expect(s).toBeLessThan(6)
    }
    expect(street / room).toBeLessThan(1.15) // stepping outside does not speed you up
  })

  it('keeps the planted foot still and reaches every point of the run', () => {
    for (let i = 0; i < 200; i++) {
      const t = i / 200
      const a = ankleAt(t)
      if (a.planted) expect(a.x + RUN.stride * t).toBeCloseTo(ankleAt(0).x, 6)
      const leg = solveLeg(a, hipAt(t))
      const back = ankleOf(leg.thigh, leg.knee, hipAt(t))
      expect(Math.hypot(back.x - a.x, back.y - a.y)).toBeLessThan(0.05)
    }
  })
})

describe('StreetScene', () => {
  it('lights the lamps from dusk, not in the morning or the afternoon', () => {
    expect(renderToStaticMarkup(<StreetScene minute={9 * 60 + 30} cameraX={50} />)).not.toContain('st-light')
    expect(renderToStaticMarkup(<StreetScene minute={17 * 60 + 30} cameraX={50} />)).not.toContain('st-light')
    expect(renderToStaticMarkup(<StreetScene minute={18 * 60 + 10} cameraX={50} />)).toContain('st-light')
    expect(renderToStaticMarkup(<StreetScene minute={23 * 60} cameraX={50} />)).toContain('st-light')
  })

  it('takes the light down with the sky: warm at dusk, dark by night', () => {
    const at = (h: number, m = 0) => streetLight(h * 60 + m)
    expect(at(9, 30)).toEqual({ warm: 0, dark: 0, lamps: 0, windows: 0 })
    expect(at(17, 30).warm).toBeGreaterThan(0.8)
    expect(at(18, 10).dark).toBeGreaterThan(0.25)
    expect(at(23).dark).toBe(1)
    expect(at(23).warm).toBe(0)
  })

  it('dims the paper on the street at night along with the walls', () => {
    const day = renderToStaticMarkup(<StreetScene minute={9 * 60 + 30} cameraX={STREET_LEN} />)
    const night = renderToStaticMarkup(<StreetScene minute={23 * 60} cameraX={STREET_LEN} />)
    for (const paper of ['#ffd23f', '#fbfaf6', '#dfe9ff', '#ff9a7a']) {
      expect(day).toContain(`fill="${paper}"`)
      expect(night).not.toContain(`fill="${paper}"`)
    }
  })

  it('gives two streets on one page their own gradients, each reference resolving inside its own street', () => {
    const one = renderToStaticMarkup(<StreetScene minute={9 * 60} cameraX={50} />)
    const both = renderToStaticMarkup(
      <>
        <StreetScene minute={9 * 60} cameraX={50} />
        <StreetScene minute={23 * 60} cameraX={140} />
      </>,
    )
    const all = ids(both)
    expect(new Set(all).size).toBe(all.length)
    for (const r of refs(one)) expect(ids(one)).toContain(r)
    for (const r of refs(both)) expect(all).toContain(r)
  })

  it('draws the content writers’ signs and the scene’s people', () => {
    const html = renderToStaticMarkup(
      <StreetScene minute={600} cameraX={140} signs={{ fence: 'Closed.' }}>
        <circle data-who="you" />
      </StreetScene>,
    )
    expect(html).toContain('Closed.')
    expect(html).toContain('data-who="you"')
  })

  it('follows you in the middle and stops at the drawn ends', () => {
    expect(streetCamera(100)).toBe(100)
    expect(streetCamera(0)).toBe(streetCamera(20))
    expect(streetCamera(STREET_LEN)).toBe(streetCamera(STREET_LEN - 20))
    expect(streetCamera(0)).toBeLessThan(streetCamera(STREET_LEN))
  })
})

describe('Regular', () => {
  it('draws each regular idle and talking, talking with a halo', () => {
    for (const who of REGULARS) {
      const idle = renderToStaticMarkup(<Regular who={who} talking={false} size={AVATAR_SIZE.hallway} />)
      const talking = renderToStaticMarkup(<Regular who={who} talking size={AVATAR_SIZE.hallway} mood="pleased" />)
      expect(idle).toContain(`rg-${who}`)
      expect(idle).not.toContain('class="rg-halo"')
      expect(talking).toContain('rg-talking')
      expect(talking).toContain('class="rg-halo"')
    }
  })

  it('lands its anchor on the point it is given', () => {
    const b = regularBox('owner', AVATAR_SIZE.street)
    const html = renderToStaticMarkup(<Regular who="owner" talking={false} size={AVATAR_SIZE.street} x={1120} y={596} />)
    expect(html).toContain(`x="${1120 - b.anchorX}"`)
    expect(html).toContain(`y="${596 - b.anchorY}"`)
  })

  it('looks the same in the conversation as in the scene, and leaves the hallway’s neighbours as they were', () => {
    expect(lookOf('gus')).toBe(REGULAR_LOOKS.owner)
    expect(lookOf('mina')).toBe(REGULAR_LOOKS.cryptographer)
    expect(lookOf('pax')).toBe(REGULAR_LOOKS.founder)
    expect(lookOf('kip').mat).toBe('NAVAL COMBAT')
  })
})

describe('the stairs', () => {
  it('climbs and descends with the planted foot still and every point in the leg’s reach', () => {
    for (const way of [1, -1] as const)
      for (let i = 0; i < 200; i++) {
        const t = i / 200
        const a = climbAnkleAt(t, way)
        // the anchor moves two steps a cycle along the flight; a planted foot does not
        if (a.planted) {
          expect(a.x + 2 * STAIR.run * t).toBeCloseTo(climbAnkleAt(0, way).x, 6)
          expect(a.y - 2 * STAIR.rise * way * t).toBeCloseTo(climbAnkleAt(0, way).y, 6)
        }
        const leg = solveLeg(a, climbHipAt(t))
        const back = ankleOf(leg.thigh, leg.knee, climbHipAt(t))
        expect(Math.hypot(back.x - a.x, back.y - a.y)).toBeLessThan(0.05)
      }
  })

  it('lands each planted foot on a tread of the stairwell as drawn', () => {
    const k = AVATAR_SIZE.hallway / FIG_H
    for (const way of ['up', 'down'] as const) {
      const f = STAIRWELL_ART[way]
      const [run, rise] = f.step
      expect(Math.abs(run)).toBeCloseTo(STAIR.run * k, 6)
      expect(Math.abs(rise)).toBeCloseTo(STAIR.rise * k, 6)
      // From the flight's start, two steps a cycle: each planted sole is on a tread, in its middle third.
      for (let i = 0; i < 100; i++) {
        const t = i / 100
        const a = climbAnkleAt(t, way === 'up' ? 1 : -1)
        if (!a.planted) continue
        const soleX = f.start[0] + 2 * t * run + f.facing * a.x * k
        const soleY = f.start[1] + 2 * t * rise + (a.y + 5) * k
        const n = Math.round((soleY - f.from[1]) / rise)
        expect(soleY).toBeCloseTo(f.from[1] + n * rise, 4)
        expect(Math.abs(soleX - (f.from[0] + n * run))).toBeLessThan(Math.abs(run) / 3)
      }
    }
  })
})

describe('Stairwell', () => {
  const lit = (html: string) => [...html.matchAll(/sw-t-lit">([^<]+)</g)].map((m) => m[1])
  it('lights the way you are going', () => {
    expect(lit(renderToStaticMarkup(<Stairwell />))).toEqual([])
    expect(lit(renderToStaticMarkup(<Stairwell going="up" />))).toEqual(['▲ ROOF'])
    expect(lit(renderToStaticMarkup(<Stairwell going="down" />))).toEqual(['▼ LOBBY', '▼▼ LAUNDRY'])
  })
})

describe('the world-art gallery', () => {
  it('draws every section', () => {
    const html = renderToStaticMarkup(<WorldArtGallery />)
    for (const title of ['You, in every pose', 'You, where you already live', 'The street', 'The regulars', 'The run, frozen'])
      expect(html).toContain(title)
  })
})
