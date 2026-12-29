// What stands on the roof, and how it leans, swings, tips and comes down. It is a broom on a hand: it tips to the side one has to steer
// to. Pure: it hears how the car is pulled and says what fell.

export const TOWER = {
  /** Degrees of lean for each metre its middle is high and each m/s² of pull sideways. */
  leans: 1,
  /** Seconds for one swing, and how soon it stops (1 is at once). */
  swing: 1.4, calm: 0.35,
  /** Up to here it is only funny. From here on the straps let go; at `falls` the top thing goes. */
  slips: 24, falls: 45,
  /** Seconds from the one to the other, and degrees a second at which it comes back once somebody saves it. */
  tips: 1.2, back: 62,
  /** Seconds after a loss in which nothing else goes, and how many more with each one: he ties better every time. */
  holds: 6.5, ties: 5,
  /** Forwards and backwards it only nods. */
  nods: 0.9,
}

export interface Load { id: string; tall: number; weight: number }
export interface Tower {
  /** From the bottom to the top. */
  up: Load[]
  /** Degrees, to the right above 0, and how fast. */
  lean: number
  leanV: number
  /** Degrees, forwards above 0, and how fast. */
  nod: number
  nodV: number
  /** 0, or the side to which it is going over: -1 left, 1 right. */
  tip: number
  /** Ticks it has been going over; ticks for which it holds after a loss; how many it has lost by leaning. */
  tipping: number
  holds: number
  lost: number
  /** How far its things have come apart, 0 to 1: in the air. */
  apart: number
  apartV: number
}
export const newTower = (): Tower => ({ up: [], lean: 0, leanV: 0, nod: 0, nodV: 0, tip: 0, tipping: 0, holds: 0, lost: 0, apart: 0, apartV: 0 })

export const tall = (t: Tower) => t.up.reduce((sum, l) => sum + l.tall, 0)
/** How high its middle lies above the roof, by weight. */
export function middle(t: Tower): number {
  let y = 0, all = 0, sum = 0
  for (const l of t.up) {
    sum += (y + l.tall / 2) * l.weight
    all += l.weight
    y += l.tall
  }
  return all ? sum / all : 0
}
/** 0 to 1: how near it is to losing something. */
export const danger = (t: Tower) => Math.min(1, Math.max(0, (Math.abs(t.lean) - TOWER.slips * 0.6) / (TOWER.falls - TOWER.slips * 0.6)))

/** The car as the tower feels it: m/s² to the right and forwards, and whether it hangs in the air. */
export interface Pull { side: number; fore: number; air: boolean }
export type Told = 'slips' | 'saved' | 'falls' | null

const DT = 1 / 60
export function stepTower(t: Tower, pull: Pull): Told {
  if (!t.up.length) {
    Object.assign(t, { lean: 0, leanV: 0, nod: 0, nodV: 0, tip: 0, tipping: 0 })
    return null
  }
  const high = middle(t), w = (Math.PI * 2) / TOWER.swing, rub = 2 * TOWER.calm * w
  if (t.holds) t.holds--
  // A pull to the left throws it to the right.
  const goal = Math.max(-52, Math.min(52, -pull.side * high * TOWER.leans))
  const nod = Math.max(-16, Math.min(16, -pull.fore * high * TOWER.nods * 0.45))
  t.nodV += ((nod - t.nod) * w * w - t.nodV * rub) * DT
  t.nod += t.nodV * DT
  // In the air everything floats up, and comes down in order.
  t.apartV += ((pull.air ? 1 : 0) - t.apart) * (pull.air ? 5 : 60) * DT - t.apartV * (pull.air ? 2.2 : 7) * DT
  t.apart = Math.max(0, t.apart + t.apartV * DT)

  if (t.tip) {
    t.tipping++
    const out = goal * t.tip
    // Steering to where it falls brings it back, and so does the brake. Going straight only gives one longer.
    const saves = out < -4 || (pull.fore < -7 && out < 14)
    const v = saves ? -TOWER.back : ((TOWER.falls - TOWER.slips) / TOWER.tips) * (out > 9 ? 1.05 : 0.7)
    t.leanV += (v * t.tip - t.leanV) * (saves ? 0.16 : 0.12)
    t.lean += t.leanV * DT
    if (t.lean * t.tip < TOWER.slips - 5) {
      t.tip = 0
      return 'saved'
    }
    if (t.lean * t.tip < TOWER.falls) return null
    t.leanV = -t.tip * 46
    t.lean = t.tip * (TOWER.slips - 2)
    t.tip = 0
    t.holds = (TOWER.holds + TOWER.ties * t.lost++) * 60
    return 'falls'
  }
  // For a while after a loss the straps hold whatever comes.
  const most = t.holds ? TOWER.slips - 3 : Infinity
  t.leanV += ((Math.max(-most, Math.min(most, goal)) - t.lean) * w * w - t.leanV * rub) * DT
  t.lean += t.leanV * DT
  if (t.holds && Math.abs(t.lean) > most) {
    t.lean = Math.sign(t.lean) * most
    t.leanV *= -0.25
  }
  if (Math.abs(t.lean) < TOWER.slips || t.leanV * t.lean < 0) return null
  t.tip = Math.sign(t.lean)
  t.tipping = 0
  return 'slips'
}
/** A kerb, a pole, a crooked landing: so many degrees, to one side. */
export const jolt = (t: Tower, degrees: number) => { t.leanV += degrees * ((Math.PI * 2) / TOWER.swing) * 1.35 }
