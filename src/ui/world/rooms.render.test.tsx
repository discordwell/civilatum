// The building's rooms, rendered to markup: each draws whoever it is given in its own world, follows the clock,
// keeps the camera inside its drawing, and takes its writers' text.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GROUND_Y, PERSON_H, PX_PER_PACE, VIEW, wrap } from './building'
import { LAUNDRY_SIGNS, LAUNDRY_SIZE, LAUNDRY_SPOTS, LaundryScene, laundryCamera } from './LaundryScene'
import type { LaundrySigns } from './LaundryScene'
import { LOBBY_SIGNS, LOBBY_SIZE, LOBBY_SPOTS, LobbyScene, lobbyCamera, mailLabel } from './LobbyScene'
import { ROOF_SIZE, ROOF_SPOTS, RoofScene, roofCamera } from './RoofScene'

const MORNING = 9 * 60 + 30
const DUSK = 18 * 60 + 10
const NIGHT = 23 * 60
const marker = <circle data-testid="actor" cx={1} cy={GROUND_Y} r={1} />

/** The words a drawing shows, its wrapped lines joined back up. */
function words(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

/** The x the room's world layer is slid to, from its inline transform. */
function slide(html: string): number {
  const m = html.match(/class="bw-layer"[^>]*style="transform:translateX\((-?[\d.]+)px\)"/g)
  const last = m?.[m.length - 1]?.match(/translateX\((-?[\d.]+)px\)/)
  return Number(last?.[1])
}

describe('the rooms fit the world', () => {
  it('has every spot inside its walk and its drawing, with room for a person on both sides', () => {
    for (const [spots, size] of [
      [LOBBY_SPOTS, LOBBY_SIZE],
      [ROOF_SPOTS, ROOF_SIZE],
      [LAUNDRY_SPOTS, LAUNDRY_SIZE],
    ] as const) {
      expect(size.w).toBeGreaterThanOrEqual(VIEW.w)
      for (const pace of Object.values(spots)) {
        const x = pace * PX_PER_PACE
        expect(x - 40).toBeGreaterThan(size.x)
        expect(x + 40).toBeLessThan(size.x + size.w)
      }
    }
    expect(GROUND_Y - PERSON_H).toBeGreaterThan(0)
  })

  it('puts the map’s errand spots where world.md has them', () => {
    expect(ROOF_SPOTS.planters).toBe(115)
    expect(LAUNDRY_SPOTS.washers).toBe(95)
  })

  it('signs the stairs on every level with where they go from there', () => {
    expect(words(renderToStaticMarkup(<RoofScene minute={MORNING} cameraX={70} />))).toContain('▼ HALLWAY ▼▼ LOBBY ▼▼▼ LAUNDRY')
    expect(words(renderToStaticMarkup(<LobbyScene minute={MORNING} cameraX={80} />))).toContain('▲▲ ROOF ▲ HALLWAY ▼ LAUNDRY')
    expect(words(renderToStaticMarkup(<LaundryScene minute={MORNING} cameraX={60} />))).toContain('▲▲▲ ROOF ▲▲ HALLWAY ▲ LOBBY')
  })
})

describe('LobbyScene', () => {
  it('draws its children and slides with the camera, but never past its ends', () => {
    const at = (cam: number) => slide(renderToStaticMarkup(<LobbyScene minute={MORNING} cameraX={cam}>{marker}</LobbyScene>))
    expect(renderToStaticMarkup(<LobbyScene minute={MORNING} cameraX={80}>{marker}</LobbyScene>)).toContain('data-testid="actor"')
    expect(at(60)).toBeGreaterThan(at(90))
    expect(at(-500)).toBe(at(lobbyCamera(0)))
    expect(at(5000)).toBe(at(lobbyCamera(LOBBY_SPOTS.front)))
  })

  it('takes the writers’ notices and lets the street’s light change with the hour', () => {
    const html = renderToStaticMarkup(<LobbyScene minute={MORNING} cameraX={80} signs={{ liftSign: 'Lift dreams of stairs.' }} />)
    expect(words(html)).toContain('Lift dreams of stairs.')
    expect(words(html)).toContain('WHITLOCK-HALE, PRESIDENT')
    expect(words(html)).toContain('No flyers. Except mine.')
    expect(html).not.toBe(renderToStaticMarkup(<LobbyScene minute={NIGHT} cameraX={80} signs={{ liftSign: 'Lift dreams of stairs.' }} />))
  })
})

describe('mailLabel', () => {
  it('puts the capitals on the box’s name holder and the rest on a note, losing no words', () => {
    expect(mailLabel('WHITLOCK-HALE, PRESIDENT. No flyers. Except mine.')).toEqual({ name: 'WHITLOCK-HALE, PRESIDENT', note: 'No flyers. Except mine.' })
    expect(mailLabel('T. BRISBEE (gm). No bank letters, ser.')).toEqual({ name: 'T. BRISBEE (gm)', note: 'No bank letters, ser.' })
    expect(mailLabel('No name. Full of pizza menus.')).toEqual({ name: '', note: 'No name. Full of pizza menus.' })
    expect(mailLabel('CURRENT RESIDENT')).toEqual({ name: 'CURRENT RESIDENT', note: '' })
    for (const text of Object.values(LOBBY_SIGNS.mailboxLabels)) {
      const { name, note } = mailLabel(text)
      expect(`${name} ${note}`.replace(/[.,]/g, '').trim()).toBe(text.replace(/[.,]/g, ''))
    }
  })
})

describe('RoofScene', () => {
  it('has a sky that keeps the time: a sun in the morning, stars and a moon at night', () => {
    const morning = renderToStaticMarkup(<RoofScene minute={MORNING} cameraX={70} />)
    const night = renderToStaticMarkup(<RoofScene minute={NIGHT} cameraX={70} />)
    expect(morning).not.toBe(night)
    // Two roofs on one page keep their own skies.
    const both = renderToStaticMarkup(
      <>
        <RoofScene minute={MORNING} cameraX={70} />
        <RoofScene minute={NIGHT} cameraX={70} />
      </>,
    )
    const ids = [...both.matchAll(/linearGradient id="([^"]+-sky)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(2)
  })

  it('moves the skylines slower than the roof', () => {
    const at = (cam: number) => {
      const html = renderToStaticMarkup(<RoofScene minute={MORNING} cameraX={cam} />)
      return [...html.matchAll(/translateX\((-?[\d.]+)px\)/g)].map((m) => Number(m[1]))
    }
    const [farL, midL, roofL] = at(roofCamera(0))
    const [farR, midR, roofR] = at(roofCamera(ROOF_SPOTS.chess + 60))
    expect(roofL! - roofR!).toBeGreaterThan(midL! - midR!)
    expect(midL! - midR!).toBeGreaterThan(farL! - farR!)
    expect(farL! - farR!).toBeGreaterThan(0)
  })
})

describe('LaundryScene', () => {
  it('is one view wide, so the camera holds still', () => {
    const at = (cam: number) => slide(renderToStaticMarkup(<LaundryScene minute={MORNING} cameraX={cam} />))
    expect(LAUNDRY_SIZE.w).toBe(VIEW.w)
    expect(at(0)).toBe(at(laundryCamera(LAUNDRY_SPOTS.vending)))
  })

  it('labels the vending machine from its slots, sold out where it says so', () => {
    const html = renderToStaticMarkup(<LaundryScene minute={NIGHT} cameraX={60} />)
    for (const slot of LAUNDRY_SIGNS.vendingLabels) expect(words(html)).toContain(slot.label)
    expect(html.match(/>SOLD OUT</g)).toHaveLength(LAUNDRY_SIGNS.vendingLabels.filter((s) => s.soldOut).length)
  })

  it('draws what each slot sells from its label, whichever row it is in', () => {
    const slots: LaundrySigns['vendingLabels'] = [
      { label: 'PROTEIN BAR · Compliance Training flavor' },
      { label: 'MYSTERY CRISPS' },
      { label: 'ENERGY DRINK · Flavor: Blue' },
      { label: 'MATCHA, CANNED', soldOut: true },
    ]
    const html = renderToStaticMarkup(<LaundryScene minute={NIGHT} cameraX={60} signs={{ vendingLabels: slots }} />)
    expect([...html.matchAll(/data-item="(\w+)"/g)].map((m) => m[1])).toEqual(['bar', 'bag', 'can', 'none'])
  })

  it('lets the hour in by the street windows: morning, dusk and night differ', () => {
    const at = (m: number) => renderToStaticMarkup(<LaundryScene minute={m} cameraX={60} />)
    expect(new Set([at(MORNING), at(DUSK), at(NIGHT)]).size).toBe(3)
  })
})

describe('wrap', () => {
  it('keeps words whole and ends a text that runs out of lines in an ellipsis', () => {
    expect(wrap('Lift repair is scheduled. The date is also scheduled.', 14, 5)).toEqual(['Lift repair is', 'scheduled. The', 'date is also', 'scheduled.'])
    expect(wrap('one two three four five', 5, 2)).toEqual(['one', 'two…'])
    expect(wrap('[REDACTED]', 4, 2)).toEqual(['[REDACTED]'])
  })
})
