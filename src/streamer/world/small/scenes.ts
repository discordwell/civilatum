import { MIDDLE, type Scene } from './lay'

// Somebody has emptied his drawer. `plate`, `grass` and `road` are composed like a still of a film: ?game=streamer&only=world-small&scene=plate

export const SCENES: Readonly<Record<string, Scene>> = {
  plate: { ...MIDDLE.plate, him: [0, 0, 2.2], from: [2.6, 0.9, 4.2], to: [0, 1.2, 0], wide: 0.85, things: [
    ['mug', -2.6, -1.4, 0.9], ['paperClip', 1, 1, 0.4], ['bentClip', 1.8, 1.9, 2], ['keyW', 0.5, 2, 0.3], ['keyA', 1.1, 2.4, 1.2],
  ] },
}
