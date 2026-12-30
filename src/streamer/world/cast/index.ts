// Every builder appends to (sink, frame, pose = {}). Stand on y=0, face +x, right is +z.
// All controls optional, numeric, normally 0..1. Angles in radians. Set far=1 for distant geometry.

// carPose copies the four springs and turns from a ride. Or pass fl, fr, bl, br (0 extended to 1 compressed),
// turn (forward rotation) and optional individual turnFL, turnFR, turnBL, turnBR. steer left, pitch nose up,
// roll right. honk animates fittings, hit buckles the nose, tips the wing or bounces the load.
// burst separates the pieces. For independent placement use part=1..4 for wheels in FL FR BL BR order,
// 5 body, 6 detachable trim, 7 driver furniture. Omit or use 0 for the whole vehicle.
// Returned frames are in the caller's space. seat is the top book. wheel is the hub (rim radius .353,
// x axle, y up), or the hands on the reins. body follows the suspension. No driver is drawn.
export { carPose, type CarPose } from './car'
// bites 0..3, flat, peel sends wheels ahead. loose=1 omits wheels. cardWheel stands alone and takes turn.
export { cardCar, cardWheel, type CardPose } from './card'
export { racer } from './racer'
export { stuntCar } from './stunt'
// bags=0..3, default 3. The extra mom, kid, grandma and dog frames take sit=1.
// closed=1 gives the full rack and see-through hatch. roof and boot are the loading frames.
// hatch, open, off, tape. door 0 all, 1..4 FL FR BL BR. gone deletes through this step, piece isolates one.
// 1 luggage, 2 roof/hatch, 3..6 doors, 7 bonnet and shell, 8..11 wheels, 12 seat, 13..15 books, 16 steering.
export { familyCar, type FamilyCarPose } from './familyCar'
// ox stands between the shafts. sag (m) at sagX, sagZ in body space. roof is the contact frame.
// barrels, coupled (short drawbar), current (radians), reins (external target replaces shafts), slack, held (no reins: the driver draws his).
export type { WagonPose } from './wagon'
export { coveredWagon } from './wagon'
// The unoccupied red box car takes only turn, honk and hit.
export { oldCar } from './oldCar'

// All five racers take turn (radians), steer (-1..1 left), drive (cycles), look (yaw), win and lose
// (expression and gesture), eject (0 seated, .5 airborne, 1 landed on head). part 1 cart only, 2 duck only.
// squeeze through the tip, air opens each vehicle, wave with one wing, stop looks both ways to drive.
// cones 0..9 for the trolley. For the starter, push reaches forward with his bill.
export type { RacePose } from './race'
export { bathDuck } from './bath'
export { shoeDuck } from './shoe'
export { trolleyDuck } from './trolley'
export { cabinetDuck } from './cabinet'
export { tinyDuck } from './tiny'
// Loose driver. style 0 plain, 1..5 as above. look, nod and bank are head angles. flap, sleep and quack.
export { duck, type Bird } from './duck'

// step in cycles, look yaw, call opens bill, jump lifts, flat squashes. index 1..5 delays each duckling in the line.
// duckRow places all six. At full call the straggler heads the wrong way.
export { duckling, type Walk } from './duckling'
export { mother, duckRow, starterDuck } from './mother'
// judge 0..2 chooses face, score integer 0..10, lift raises board. Jury lifts left/middle/right, scores a/b/c.
// -1 is minus. flip reveals wish 0 mouse, 1 bucket, 2 pins, 3 moon, 4 self. away hides it.
// Jury uses flip and away for the third judge only. brow, hold, blown, ears. duckling takes score and lift.
export { judge, jury, type Verdict } from './jury'
// jump height, roll eye cycles, lean angle. The crowd uses beat (wave cycles) and jump (amplitude).
// count 7 in a row (default), 32 or 64 in four rows stepping back from the first, rain adds hats.
export { cone, coneCrowd } from './cone'

// talk opens mouth, point raises right hand, wave raises left, sleep shuts eyes. look yaw, lean right angle,
// out -1..1 hangs out either side. sit=1 puts hips on the frame origin. Dog always sits. spin turns the propeller.
// tee=1 holds both arms straight out. scream, getOut (-1 left to +1 right, from passenger frame), run to step cycles, carry raises hands to load.
// pointAt aims at a world point, map turns Mom's paper, swing swings Grandma's handbag. Omit to go without.
export type { FamilyPose } from './doll'
export { mom } from './mom'
export { kid } from './kid'
export { grandma, type GrandmaPose } from './grandma'
export { dog } from './dog'

// step cycles, run lengthens stride, graze lowers head, toss raises it, look yaw, chew moves the daisy,
// sit stacks every 1.75 m, flat every 0.75 m. leap, ears, sleep, eat, sneeze, tongue. swell 1..2.2.
// daisy defaults on for Greg. Use far=1 past 45 m.
// refuse plants all four feet and shakes the head to step.
export { ox } from './ox'
// turn neck yaw, nod head angle, wobble body roll. The flock shares one pose.
export { flamingo, flock } from './flamingo'
// flash lightning, chase bob and tilt, glare yaw.
export { stormCloud } from './cloud'
// Wall 90 m high. shut, target, suck (wire endpoint optional), sneeze, belch, small (dog size).
// sleep=1 gives the cave. mouth at its threshold, 17 m ahead. time seconds, peek opens one eye.
export { stormWall, type Storm } from './weather'
// flap lifts wings, look yaw, steal dives, prize=1 adds a chip. bill is a frame for other loot.
export { seagull } from './seagull'
export { pigeon } from './pigeon'
// slide -1..1 along local x, spin in turns, bonk turns the head backwards.
export { dummy } from './dummy'

// headOf(ox(s, frame, pose)) returns a hat mount. For a group, pass a zero-based index too.
// target is a point in the caller's space and overrides look.
export { headOf } from './pose'
export type { OxPose } from './ox'

// grandma takes chair (sleep defaults on), kick, hammer (includes sign), ring, knit (cycles), backwards (sits).
// Send pointAt while seated to indicate a destination. bathDuck takes sea=1 to float without wheels.
// duckStack count 1..5, step, call and lean. cake bottom/middle/top (metres), or slide, point (candle yaw).
export { duckStack, cake, packedDummy } from './passengers'
