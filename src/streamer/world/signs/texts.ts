import type { BoardLook } from './boards'
import type { BoardKind } from './kinds'

// Every text of the eight sheets, on what it stands on. The places take their words from here or write them themselves; the page
// puts all of them up.

type Row = readonly [text: string, kind: BoardKind, look?: BoardLook]
export const TEXTS: Record<string, readonly Row[]> = {
  plate: [['CAR (back)', 'card'], ['BRICK', 'card'], ['HEAVY', 'card'], ['HOLE', 'card'], ['SHARK', 'card'], ['TREE', 'card'], ['SAME TREE', 'card'],
    ['HOUSE', 'card'], ['SHOP', 'card'], ['OTHER SHOP', 'card'], ['TALL HOUSE', 'card'],
    ['fun goes here', 'card', { high: 0.34 }], ['WALL (door)', 'card'], ['YOU WIN (probably)', 'card', { wide: 4 }], ['Delete "mouse"?', 'paper'], ['DUCK', 'tape']],
  trail: [['FORT SUNDOWN', 'wood', { post: 3, high: 0.9 }], ['EVERYTHING MUST GO WEST', 'wood', { wide: 6 }], ['HATS', 'wood'], ['PIANOS', 'wood'],
    ['UNDERTAKER', 'wood', { under: 'closed. nobody died' }],
    ['OXEN DO NOT SWIM', 'wood', { wide: 4 }], ['NOT FOR OXEN', 'arrow'], ['WEST, PROBABLY', 'arrow'], ['do not eat', 'card', { bite: true }], ['DISK 1', 'tape'],
    ['THE WEST', 'wood', { under: 'nothing here yet' }]],
  exit: [['LAST EXIT', 'green', { high: 1, post: 3.4 }], ['GAS yes', 'green'], ['MORE ROAD SOON', 'yellow', { wide: 3.6 }], ['for when we get there', 'label'],
    ['the good TV', 'label'], ['FREE', 'card'],
    ['out of order (works)', 'paper'], ['← VIEW', 'arrow'], ['storm (1)', 'tape'], ['HOME', 'green'], ['GRANDMA\nMOM\nKID\nDOG\nDAD', 'wood', { high: 0.34, post: 0.4 }]],
  coast: [['beach is done. added flamingos. claude', 'card', { wide: 4 }], ['fixed the holes. claude', 'card', { wide: 3.4 }], ['FLAMINGO 1 PC', 'label'],
    ['LIGHTHOUSE', 'tape'], ['RESERVED', 'paper'],
    ['NO FLAMINGOS', 'red'], ['BOAT', 'tape'], ['BOAT 2', 'tape'], ['BOAT 2 (1)', 'tape'], ['BOAT FINAL', 'tape'], ['FLAMINGO', 'tape'], ['LIFEGUARD', 'tape'],
    ['rest of sea: later', 'card', { wide: 3 }], ['SUN', 'tape'], ['LEAVE ON', 'tape']],
  flips: [['fliplot final FINAL 2', 'banner'], ['BOUNCE', 'wood', { under: 'leave it' }], ['MAX 1 CAR', 'red'], ['IN', 'arrow'], ['← OUT', 'arrow'],
    ['LANDING AREA', 'yellow'], ['KEEP GOING', 'yellow'], ['PIPE (half)', 'tape'],
    ['NOT A RAMP', 'card'], ['JURY', 'wood', { under: 'do not feed' }], ['BEST JUMP', 'green']],
  heap: [['misc', 'file'], ['aim better', 'note', { high: 0.6 }], ['THIS SIDE UP', 'label'], ['do not unplug', 'tape'], ['make it fun', 'paper'],
    ['make it more fun', 'paper'], ['undo undo', 'paper'],
    ['ok good. now delete it', 'paper'], ['Trash (2)', 'file'], ['Empty Trash? 3,412 items', 'file'], ['Cancel', 'tape'], ['Empty', 'tape'],
    ['FALL 27 m\nBUGS 183\nGAMES DELETED 5\nTOKENS -$784,109', 'roll']],
  rally: [['CONE RALLY', 'banner'], ['BACK', 'tape'], ['TREE', 'tape'], ['BRIDGE', 'tape'], ['CLOSED', 'yellow'], ['MOUNTAIN', 'tape'], ['DO NOT MOVE', 'tape'],
    ['CAR', 'tape'], ['VAN', 'tape'], ['BUS', 'tape'], ['LAP 4182/3', 'green'], ['WET PAINT', 'paper'], ['PROTEST', 'paper']],
  island: [['MAX 5 m', 'red'], ['BUS', 'yellow', { under: 'no' }], ['FLOOR', 'card'], ['ROAD CLOSED', 'yellow'], ['DOOR SCALED', 'yellow'], ['LOAD CODERS', 'yellow'],
    ['CARS ONLY', 'red'], ['DO NOT SHAKE', 'label'], ['1x HUMAN', 'label'],
    ['INSERT COIN', 'file'], ['tree (1)', 'label'], ['tree (2)', 'label'], ['tree (3)', 'label'], ['wall_02', 'label'], ['floor_final', 'label'],
    ['do not touch', 'label'], ['hat??', 'label'], ['now with ducks', 'tape'], ['now at night', 'tape'], ['now with snow', 'tape'], ['now with everything', 'tape'],
    ['MOUSE IS MISSING', 'paper'], ['STILL MISSING', 'paper']],
}
