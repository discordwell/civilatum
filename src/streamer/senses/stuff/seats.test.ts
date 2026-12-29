// The stream leaves his face so much room (ui/desk/stream.ts, FACE_LADEN): beside it a game has its buttons, on its other side the stream
// ends. Whoever draws a pose, a performer or a thing knows nothing of the others: bored, everybody leaned what he wore over the stream's
// edge, and the fog lay on Spin and Play.
import { expect, test } from 'vitest'
import { slide } from '../avatar/rig'
import { STAGE, fog } from './fog'
import { seat, standsIn } from './seats'

const WHO = ['miso', 'lagsalot', 'gary', 'chum', 'bigTony', 'telly', 'you']
/** A cut-out's box in a performer's units, and how far over it a game keeps clear. */
const BOX = { left: 30, wide: 340 }
const CLEAR = 8

test('however he hangs his head, what stands on his outer shoulder is on the stream', () => {
  for (const who of WHO)
    for (const left of [false, true])
      for (let tilt = -40; tilt <= 40; tilt += 5) {
        const [tall, unit] = who === 'you' ? [120, 0.5647] : [220, 1]
        const by = slide(tilt, tall, { cut: true, left, laden: true }) / unit / BOX.wide
        const [from, to] = standsIn('lamp', who, ['lamp'], left)!
        if (left) expect(from + by, `${who} ${tilt}`).toBeGreaterThanOrEqual(0)
        else expect(to + by, `${who} ${tilt}`).toBeLessThanOrEqual(1)
      }
})

test('the fog stays on his side of the stream', () => {
  const [foot] = seat('fog', 'miso', ['fog'])
  let least = Infinity
  for (let age = 0; age < 3.5; age += 0.05) {
    const all = fog.paint({ t: age, live: 1, act: { kind: 'blow', age, power: 1 }, interest: 0, turns: 0, talking: 0, look: [0, 0], words: '' })
    for (let i = 0; i < STAGE; i++) {
      const [x, , r] = all[`puff${i}`]!.transform!.match(/-?[\d.]+/g)!.map(Number)
      if (r! > 0) least = Math.min(least, foot + x! - r!)
    }
  }
  expect(least).toBeGreaterThanOrEqual(BOX.left - CLEAR)
})
