import type { Out } from '../../../ui/audio/synth'
import { scene } from './scenes'
import { TOUR } from './tour'
export const takes = TOUR.map((c) => ({ name: `tour ${c.id}`, sec: c.sec + 1, draw: (o: Out) => `voices ${scene(o, c.ride, (t, s) => (t < c.sec ? c.script(t, s) : null), c.look).voices}` }))
