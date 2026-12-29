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
export { cardCar } from './card'
export { racer } from './racer'
export { stuntCar } from './stunt'
// bags=0..3, default 3. The extra mom, kid, grandma and dog frames take sit=1.
export { familyCar } from './familyCar'
// ox is the ground frame between the shafts.
export { coveredWagon } from './wagon'
// The unoccupied red box car takes only turn, honk and hit.
export { oldCar } from './oldCar'

// All five racers take turn (radians), steer (-1..1 left), drive (cycles), look (yaw), win and lose
// (expression and gesture), eject (0 seated, .5 airborne, 1 landed on head). part 1 cart only, 2 duck only.
export type { RacePose } from './race'
export { bathDuck } from './bath'
export { shoeDuck } from './shoe'
export { trolleyDuck } from './trolley'
export { cabinetDuck } from './cabinet'
export { tinyDuck } from './tiny'
// Loose driver. style 0 plain, 1..5 as above. look, nod and bank are head angles. flap, sleep and quack.
export { duck, type Bird } from './duck'

// step in cycles, look yaw, call opens bill, jump lifts. index 1..5 delays each duckling in the line.
// duckRow places all six. At full call the straggler heads the wrong way.
export { duckling, type Walk } from './duckling'
export { mother, duckRow } from './mother'
// judge 0..2 chooses face, score integer 0..10, lift raises board. Jury lifts left/middle/right, scores a/b/c.
export { judge, jury } from './jury'
// jump height, roll eye cycles, lean angle. The crowd uses beat (wave cycles) and jump (amplitude).
export { cone, coneCrowd } from './cone'

// talk opens mouth, point raises right hand, wave raises left, sleep shuts eyes. look yaw, lean right angle,
// out -1..1 hangs out either side. sit=1 puts hips on the frame origin. Dog always sits. spin turns the propeller.
export type { FamilyPose } from './doll'
export { mom } from './mom'
export { kid } from './kid'
export { grandma } from './grandma'
export { dog } from './dog'

// step cycles, run lengthens stride, graze lowers head, toss raises it, look yaw, chew moves the daisy,
// refuse plants all four feet and shakes the head to step.
export { ox } from './ox'
// turn neck yaw, nod head angle, wobble body roll. The flock shares one pose.
export { flamingo, flock } from './flamingo'
// flash lightning, chase bob and tilt, glare yaw.
export { stormCloud, stormWall } from './cloud'
// flap lifts wings, look yaw, steal dives, prize=1 adds a chip. bill is a frame for other loot.
export { seagull } from './seagull'
// slide -1..1 along local x, spin in turns, bonk turns the head backwards.
export { dummy } from './dummy'
