import { describe, expect, it } from 'vitest'
import { B, BLENDSHAPES, POPULATION_BASELINE as REST, type Blendshape } from './expression'
import { RESTING_POSE, poseOf } from './pose'

function shapes(set: Partial<Record<Blendshape, number>> = {}) {
  const b = new Float32Array(BLENDSHAPES.length)
  b[B.browDownLeft] = b[B.browDownRight] = REST.browDown
  b[B.browInnerUp] = REST.browInnerUp
  b[B.browOuterUpLeft] = b[B.browOuterUpRight] = REST.browOuterUp
  b[B.eyeBlinkLeft] = b[B.eyeBlinkRight] = REST.blink
  b[B.eyeSquintLeft] = b[B.eyeSquintRight] = REST.squint
  b[B.jawOpen] = REST.jawOpen
  for (const [k, v] of Object.entries(set)) b[B[k as Blendshape]] = v
  return b
}
const head = (yaw = REST.yaw, pitch = REST.pitch, roll = REST.roll) => ({ yaw, pitch, roll })

describe('the pose for the cartoon face', () => {
  it('is straight, open-eyed and closed-mouthed for the resting face', () => {
    const pose = poseOf(shapes(), head(), REST)
    expect(pose.present).toBe(true)
    for (const k of ['turn', 'tilt', 'nod', 'mouthOpen', 'browLeft', 'browRight'] as const)
      expect(pose[k]).toBeCloseTo(0, 1)
    expect(pose.eyeLeft).toBeCloseTo(1)
    expect(pose.eyeRight).toBeCloseTo(1)
  })

  it("is mirrored like a selfie view: the player's left side shows on the screen's left", () => {
    // MediaPipe's Left shapes are the player's own left side; the image's right is the player's left too.
    const wink = poseOf(shapes({ eyeBlinkLeft: 0.95 }), head(), REST)
    expect(wink.eyeLeft).toBeLessThan(0.2)
    expect(wink.eyeRight).toBeCloseTo(1)
    const browUp = poseOf(shapes({ browOuterUpLeft: 0.9 }), head(), REST)
    expect(browUp.browLeft).toBeGreaterThan(0.3)
    expect(browUp.browRight).toBeLessThan(browUp.browLeft)
    // Turning toward the image's right is turning to the player's left: on screen, to the left.
    expect(poseOf(shapes(), head(REST.yaw + 20), REST).turn).toBeCloseTo(-0.5)
    expect(poseOf(shapes(), head(undefined, undefined, REST.roll + 15), REST).tilt).toBeCloseTo(-0.5)
    expect(poseOf(shapes(), head(undefined, REST.pitch + 12.5), REST).nod).toBeCloseTo(0.5)
  })

  it('keeps every number in its documented range, whatever the tracker says', () => {
    const wild = poseOf(
      shapes({
        jawOpen: 1, mouthSmileLeft: 1, mouthSmileRight: 1, browDownLeft: 1, browOuterUpRight: 1, browInnerUp: 1,
      }),
      head(170, -90, 200),
      REST,
    )
    for (const k of ['turn', 'tilt', 'nod', 'browLeft', 'browRight'] as const) {
      expect(wild[k]).toBeGreaterThanOrEqual(-1)
      expect(wild[k]).toBeLessThanOrEqual(1)
    }
    for (const k of ['mouthOpen', 'smile', 'eyeLeft', 'eyeRight'] as const) {
      expect(wild[k]).toBeGreaterThanOrEqual(0)
      expect(wild[k]).toBeLessThanOrEqual(1)
    }
    expect(wild.browLeft).toBeLessThan(0)
    expect(RESTING_POSE.present).toBe(false)
  })
})
