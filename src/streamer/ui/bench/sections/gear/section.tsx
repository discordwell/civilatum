// The gear check, a section of the bench (SPEC 10's contract: default export, `title`, `order`; SPEC 11's controls).
// Before a stream: turn the microphone, names by voice and the camera on or off, calibrate the voice, and pull the two
// faces the camera has to see. The top bar's microphone and camera icons open the same panel live.
import { GearPanel } from '../../../senses/GearPanel'

export const title = 'Gear check'
export const order = 20

export default function GearSection() {
  return <GearPanel />
}
