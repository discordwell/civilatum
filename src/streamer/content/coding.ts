// Streamer Mode: the coding loop's words. Curated from the writers' draft (.drafts/streamer/content/coding.ts,
// write-prompts, 2026-12-14) down to what the simulation uses, with the builds' ids.
//
// - Prompts the game suggests for the player to type, in xQc's voice: per feature, stage and rung, per known bug, the
//   steer for every wrong turn, any feature at a rung, and the loop's events. Short ones are typed shouts of 12 to 64
//   characters; long ones are rambles.
// - Claude's replies: calm, countable, taking the absurd order seriously (research/prompts.md 13).
// - Terminal lines: what Claude prints while it works, permission prompts, explosions.
// - Moment scripts: the terminals' funny moments, what the terminal shows and what chat says while it can see them.
//
// Every line is the writers' unless a comment above it names its source: those are xQc's own words, verbatim in
// research/prompts.md. `{name}` placeholders are filled by the simulation (PLACEHOLDERS lists them).
import type { BugId, Department, FeatureId, Tier } from '../builds'

/** The rung of his temper a suggestion is written at, by a feature's trouble. */
export type Rung = 'calm' | 'problem' | 'crisis' | 'caps' | 'apology' | 'praise'

/** short: a typed shout, 12 to 64 characters. long: a ramble. */
export type Form = 'short' | 'long'

/** Loop events with their own suggestions or replies. */
export type CodingEvent = 'kickoff' | 'tierUp' | 'explosion' | 'broke' | 'slam' | 'pause' | 'unpause' | 'fastOn'
  | 'fastOff' | 'mergeConflict'

/** The terminals' moments that have scripts here. */
export type MomentKind = 'steer' | 'explosion' | 'burnRecord' | 'tierUp' | 'itsBack' | 'broke' | 'mergeConflict' | 'slam'
  | 'pause' | 'permission' | 'crash' | 'oneshot'

export interface FeaturePrompt {
  feature: FeatureId
  stage: 'first' | 'more' | 'finish' // no work yet, under way, past 80%
  rung: Rung
  form: Form
  text: string
  real?: true
}
/** A fix line for a known bug: the terminal's suggestion once a bug of its feature is filed. */
export interface FixPrompt { bug: BugId; rung: Rung; form: Form; text: string; real?: true }
/** Fits any feature: `{call}` and `{guys}` name the feature and its department. */
export interface RungPrompt { rung: Rung; form: Form; text: string; real?: true }
/** `tier`: only for that build. */
export interface EventPrompt { event: CodingEvent; rung: Rung; form: Form; text: string; tier?: Tier; real?: true }
/**
 * A wrong turn: `turn` in the warning colour, `follow` down the wrong path, `steer` the red suggestion for its window,
 * `steered` the answer to the steer, `landed` the line when nobody steers.
 */
export interface WrongTurn {
  id: string
  feature: FeatureId
  kind: 'wrong' | 'scope'
  turn: string
  follow: string[]
  steer: string
  steered: string
  landed: string
}
export interface FeatureReply { feature: FeatureId; kind: 'progress' | 'finish'; text: string }
export interface FailureReply { id: string; text: string }
export interface RungReply { rung: Rung; text: string; real?: true }
export interface FixReply { bug: BugId; held: boolean; text: string }
export interface EventReply { event: CodingEvent; text: string; tier?: Tier; real?: true }
/** risky: allowing it may blow something up. */
export interface PermissionPrompt { command: string; risky: boolean; feature?: FeatureId }
export interface Explosion { command: string; aftermath: string; feature: FeatureId }
/** One beat of a moment script, `t` seconds from its start. */
export interface MomentBeat {
  t: number
  where: 'terminal' | 'banner' | 'warning' | 'toast' | 'notification' | 'suggest' | 'header'
  text: string
}
export interface MomentScript {
  id: string
  kind: MomentKind
  weight: 1 | 2 | 3 | 4 | 5
  trigger: string // when it plays, in words
  beats: MomentBeat[]
  chat: string[]
}


/** Every placeholder the lines use. A line with any other is shown with its braces. */
export const PLACEHOLDERS = [
  '{feature}',
  '{of}',
  '{call}',
  '{guys}',
  '{n}',
  '{pct}',
  '{points}',
  '{cost}',
  '{secs}',
  '{left}',
  '{bug}',
  '{stars}',
  '{risk}',
  '{balance}',
  '{rate}',
  '{tier}',
] as const

/** What he calls each feature in a prompt: `{call}`. */
export const FEATURE_CALL: Record<FeatureId, string> = {
  wagon: 'the wagon',
  car: 'the car',
  track: 'the track',
  ramps: 'the ramps',
  tricks: 'the tricks',
  family: 'the family',
  packing: 'the packing',
  storm: 'the storm',
  wheel: 'the cheese',
  mouse: 'the mouse',
  balance: 'the balance',
  jump: 'the jump',
  heap: 'the heap',
  camera: 'the camera',
  sound: 'the sound',
  menus: 'the menus',
}

/** What he calls each department, as if it had people in it ("main guys, we have a big problem", research/prompts.md 1.4): `{guys}`. */
export const DEPARTMENT_GUYS: Record<Department, string> = {
  Main: 'main guys',
  Island: 'island guys',
  Functionality: 'functionality guys',
  Cars: 'car guys',
  Graphics: 'graphics guys',
}

// ---------- prompts: what the player types ----------

const fp = (
  feature: FeaturePrompt['feature'],
  stage: FeaturePrompt['stage'],
  rung: FeaturePrompt['rung'],
  form: FeaturePrompt['form'],
  text: FeaturePrompt['text'],
): FeaturePrompt => ({ feature, stage, rung, form, text })

/** Per feature: first prompts, "more" at every rung, a finish line. */
export const FEATURE_PROMPTS: FeaturePrompt[] = [
  fp('wagon', 'first', 'calm', 'short', 'oregon trail. but roblox. a wagon goes west. go'),
  fp('wagon', 'first', 'calm', 'short', 'make it look like 1985. like the school computer'),
  fp('wagon', 'first', 'calm', 'long', 'Okay, listen, graphics guys. Everybody in America played one ' +
    'game at school. A wagon goes west and somebody dies of a stomach thing. That game. Make me that game, but ' +
    'Roblox. A covered wagon, two oxen, a dirt trail, a river, and every little while there is a stop with a ' +
    'stupid question. And it has to look old. Like it is from 1985. Big fat pixels, sixteen colours. If it looks ' +
    'good you did it wrong.'),
  fp('car', 'first', 'calm', 'short', 'okay listen. car. it drives, right? four wheels. go'),
  fp('car', 'first', 'calm', 'short', "make me a car that drives. that's it. bang"),
  fp('car', 'first', 'calm', 'long', "Okay, listen. We're making a car game. Car game, right? Like the simplest " +
    "thing. You spawn in, there's a car, you get in the car and you drive. That's the whole game for now. I don't " +
    "need graphics, I don't need a fucking story, I need a box with wheels that goes forward when I press forward. " +
    "Four wheels. Four. And there's a flag, like 90 meters away, and you drive to the flag. Car guys, that's your " +
    'job. Make no mistakes.'),
  fp('car', 'more', 'calm', 'short', 'car is good. now make it faster. like 30% faster'),
  fp('car', 'more', 'calm', 'short', 'the car needs to feel heavy, right? like a real car'),
  fp('car', 'more', 'calm', 'long', 'Okay so the car. The car works, right? You press W and it goes. Good. But it ' +
    'feels like a fucking shopping cart. Like, I want it to feel like a car. When I turn, the car should lean a ' +
    'little bit. A little bit, not a lot. And when I hit the gas it should push, like the camera goes back, you ' +
    "feel it. Top speed like 20% higher. And the wheels need to spin. Right now the wheels don't spin, they're " +
    'just blocks. Tell the car guys.'),
  fp('car', 'more', 'problem', 'short', "the car is a box. we have a problem. it's a BOX"),
  fp('car', 'more', 'problem', 'long', 'Okay, listen, car guys, we have a big problem. We have a big problem. I ' +
    "asked for a car. I get in the game and it's a grey box on four black blocks. Like, that's not a car, that's a " +
    "fridge on bricks. I'm not asking for a supercar, right? I'm asking for something that if my mom looked at it " +
    "she'd say, that's a car. Give it a hood. Give it a windshield. Give it something. Fix the fucking car."),
  fp('car', 'more', 'crisis', 'short', 'we are in a crisis. the car. ALERT MODE. fix the car'),
  fp('car', 'more', 'caps', 'short', 'CAR. DRIVES. FORWARD. THAT IS THE WHOLE JOB'),
  fp('car', 'more', 'apology', 'short', 'okay the car is fine. I yelled. my bad. keep going'),
  fp('car', 'more', 'praise', 'short', 'the car is a 1 of 1. nobody touch the car'),
  fp('car', 'finish', 'calm', 'short', 'finish the car. make no mistakes'),
  fp('track', 'first', 'calm', 'short', 'main guys. race track. cones. gates. a timer. go'),
  fp('track', 'first', 'calm', 'short', 'make a course with cones, right? like a rally'),
  fp('track', 'first', 'calm', 'long', "Okay, now I'm going to narrate the general idea so you know what I want. " +
    "The car drives. Good. Now we need a reason to drive. So it's a rally, right? Like a parking lot, cones " +
    "everywhere, and there's gates, three gates, big arches, and you go through them in order. One, two, three. " +
    "And there's a timer at the top. Lap time. You beat your time, you feel good. That's it. That's the game. Main " +
    "guys, that's yours."),
  fp('track', 'more', 'calm', 'short', 'gates need to be bigger. like 2x. I keep missing them'),
  fp('track', 'more', 'calm', 'short', 'put the timer in the middle. big numbers. like racing'),
  fp('track', 'more', 'calm', 'long', "Okay, the track. The track is kind of cool, I'm not gonna lie. But the " +
    "cones are too, too, too spread out. Like, I'm driving and I don't know where to go. Put the cones closer, " +
    "like half the distance, so it's a hallway of cones, right? And the gates. When you go through one it needs to " +
    "go DING. A sound and a flash. I want to feel the gate. Right now I go through and nothing happens. I don't " +
    'know if it fucking counted. Tell the main guys.'),
  fp('track', 'more', 'problem', 'short', "the gates don't count. we have a big problem"),
  fp('track', 'more', 'problem', 'long', 'Okay, main guys, we have a big problem. We have a big problem. I drove ' +
    'through all the gates. All three. In order. I watched myself do it. And the timer is still going. It never ' +
    "stops. So what is the point of the lap, right? A race you can't finish is not a race. Like, what the fuck is " +
    'the timer for? When I go through gate three, the lap is done. The timer stops. It shows my time. Big. Fix it.'),
  fp('track', 'more', 'crisis', 'short', 'crisis. the lap never ends. ring every alarm'),
  fp('track', 'more', 'caps', 'short', 'GATE ONE. GATE TWO. GATE THREE. DONE. WHY IS THAT HARD'),
  fp('track', 'more', 'apology', 'short', 'ok the cones are actually good. sorry main guys'),
  fp('track', 'more', 'praise', 'short', 'the track is cinema. keep that file. 3 more tracks'),
  fp('track', 'finish', 'calm', 'short', 'finish the track. lap timer. three gates. no mistakes'),
  fp('ramps', 'first', 'calm', 'short', 'island guys. ramps. big ones. orange. go'),
  fp('ramps', 'first', 'calm', 'short', 'I want a ramp so big you see it from space'),
  fp('ramps', 'first', 'calm', 'long', "Okay, listen. Island guys, I know you're the island guys and there's no " +
    "fucking island. Don't worry about it. New job. Ramps. I want ramps all around the lot, orange ones, little " +
    "kickers, and in the middle one mega ramp. Like a mega ramp. The biggest ramp you've ever seen. And at the end " +
    "of the mega ramp there's a school bus, and you jump the bus. That's the dream, right? Jump the bus."),
  fp('ramps', 'more', 'calm', 'short', 'mega ramp 50% taller. I want to scream on it'),
  fp('ramps', 'more', 'calm', 'short', 'put a ramp after the ramp. ramp into a ramp'),
  fp('ramps', 'more', 'calm', 'long', "Okay so the ramps. The ramps are good, the ramps are good. But they're all " +
    'the same size, right? So every jump feels the same. I want small ones, medium ones, and the mega one, like a ' +
    'ladder, so you build up. And the mega ramp needs to be steeper. Like steeper. When you go off it you need to ' +
    'be looking at the sky. And put arrows on them so I know where to go. Tell the island guys.'),
  fp('ramps', 'more', 'problem', 'short', 'nobody can jump the bus. we have a big problem'),
  fp('ramps', 'more', 'problem', 'long', 'Okay, we have a big problem. We have a big problem. I tried the bus ' +
    "jump like ten times. Ten. I never make it. I land on the bus every time, like I'm a passenger. Either the " +
    "ramp is too small or the bus is too long, I don't fucking know, I'm not a physicist. Make it so a normal guy " +
    'makes it if he goes full speed. Like 80% of the time. Island guys, fix it.'),
  fp('ramps', 'more', 'crisis', 'short', 'crisis. alert mode. the mega ramp is a wall'),
  fp('ramps', 'more', 'caps', 'short', 'THE RAMP GOES UP. NOT DOWN. UP. THE RAMP GOES UP'),
  fp('ramps', 'more', 'apology', 'short', 'okay that jump was fire. I take it back. sorry'),
  fp('ramps', 'more', 'praise', 'short', 'I jumped the bus. absolute cinema. nobody touch it'),
  fp('ramps', 'finish', 'calm', 'short', 'finish the ramps. bus jump. sunset. make no mistakes'),
  fp('tricks', 'first', 'calm', 'short', 'functionality guys. flips. in the air. you flip'),
  fp('tricks', 'first', 'calm', 'short', 'make it give points for tricks. like a skate game'),
  fp('tricks', 'first', 'calm', 'long', 'Okay, listen, functionality guys. When the car is in the air, I want to ' +
    'control it. I press up, it flips forward. I press left, it does a barrel roll. And if you land it, you get ' +
    "points. If you land on your roof, you're dead, you get nothing, right? And two tricks in one jump is a combo " +
    'and the points multiply. And the name of the trick pops up in the middle. Big letters. Frontflip. Barrel ' +
    "roll. Like it's on TV."),
  fp('tricks', 'more', 'calm', 'short', 'trick names need to be bigger. like BIGGER. caps'),
  fp('tricks', 'more', 'calm', 'short', 'make the combo multiplier go up to 10x'),
  fp('tricks', 'more', 'calm', 'long', "Okay so the tricks are kind of cooking. They're cooking. But the flip is " +
    'too slow, right? I press up and the car goes, like, like a sleepy rotisserie chicken. It needs to snap. Make ' +
    "the flip twice as fast. And when you land a trick the screen shakes a little, the points fly up, and there's " +
    "a sound, like a crowd going OOOO. And invent trick names. Weird ones. I don't give a shit. Hallucinate them."),
  fp('tricks', 'more', 'problem', 'short', 'I landed it and got nothing. we have a problem'),
  fp('tricks', 'more', 'problem', 'long', 'Okay, functionality guys, we have a big problem. We have a big ' +
    'problem. I did a double frontflip. A double. I landed on four wheels. Clean. Chat saw it. And the score went ' +
    'down. It went fucking down! Like, who is doing the math? Is the math guy on break? A trick gives you points. ' +
    "Points go up. That's what points are. I don't know how you got that backwards but get it forwards."),
  fp('tricks', 'more', 'crisis', 'short', 'we are in a crisis. the flips are dead. alert mode'),
  fp('tricks', 'more', 'caps', 'short', 'FLIP. LAND. POINTS. FLIP. LAND. POINTS'),
  fp('tricks', 'more', 'apology', 'short', 'ok I was rude to the flip guys. the flips are good'),
  fp('tricks', 'more', 'praise', 'short', 'triple barrel roll. GOTY. keep that exact feel'),
  fp('tricks', 'finish', 'calm', 'short', 'finish the tricks. combos, names, points. lock in'),
  fp('family', 'first', 'calm', 'short', 'put a family in the car. dad, mom, kid, grandma'),
  fp('family', 'first', 'calm', 'short', 'graphics guys. a family. four people. in the seats'),
  fp('family', 'first', 'calm', 'long', "Okay, listen. New thing. The car is not just a car anymore. It's a " +
    "family car. Like a station wagon. And inside there's a family. Dad is driving, Mom is next to him, the kid is " +
    'in the back, and Grandma is in the back. Grandma is important. Grandma is the main character, honestly. And ' +
    'you can see them through the windows, right? Their little heads. Graphics guys, make them blocky but make ' +
    "them cute. Like you'd be sad if something happened."),
  fp('family', 'more', 'calm', 'short', "the kid needs a hat. a little hat. that's it"),
  fp('family', 'more', 'calm', 'short', 'grandma needs glasses. big ones. like 2x'),
  fp('family', 'more', 'calm', 'long', "Okay so the family. The family is good. I like the family. But they don't " +
    'do anything, right? They just sit there like mannequins. When I hit a bump, they bounce. When I go fast, they ' +
    'lean back. When I do something stupid, Grandma grabs the handle. Little things. Little things. Make them feel ' +
    "alive. And give the dad sunglasses, because he's the dad."),
  fp('family', 'more', 'problem', 'short', 'the family looks like furniture. big problem'),
  fp('family', 'more', 'problem', 'long', 'Okay, graphics guys, we have a big problem. We have a big problem. I ' +
    'asked for a family. A human is like four blocks, right? You gave me four grey cubes. One cube per person. And ' +
    "they stick out of the roof. So it's a station wagon with four boxes on it. That's not a family, that's " +
    "luggage. Faces. Arms. Something. I don't give a shit how."),
  fp('family', 'more', 'crisis', 'short', 'crisis. grandma has no face. ring all alarms'),
  fp('family', 'more', 'caps', 'short', 'FACES. ON. THE. FAMILY. FACES'),
  fp('family', 'more', 'apology', 'short', 'okay grandma looks great. my bad brother'),
  fp('family', 'more', 'praise', 'short', 'the family is a 1 of 1. I would die for grandma'),
  fp('family', 'finish', 'calm', 'short', 'finish the family. faces, hats, grandma. no mistakes'),
  fp('wagon', 'more', 'calm', 'short', 'road a little bit wider. like just a little bit'),
  fp('wagon', 'more', 'calm', 'short', 'every stop needs a big thing. like a giant cowboy'),
  fp('wagon', 'more', 'calm', 'long', "Okay so the road. I like the road. I like that it's kind of cool. But " +
    'it needs to be a little bit wider. A little bit. Not a lot, a little bit. And every section of prairie should ' +
    "be like 50% longer, so you actually feel like you're going far, right? Right now it's prairie, river, canyon, " +
    'prairie, river, canyon, like a screensaver. Mix it up. Graphics guys, go.'),
  fp('wagon', 'more', 'problem', 'short', 'the road ends after 10 seconds. we have a problem'),
  fp('wagon', 'more', 'problem', 'long', 'Okay, graphics guys, we have a big problem. We have a big problem. I ' +
    "drove for like ten seconds and the road ended. Just ended. There's a cliff and then void. I said a trail. " +
    "A trail. It's in the name of the feature. The trail. If I'm driving for a minute, the trail needs to be " +
    "there for a minute. Make it go on forever, I don't give a shit how."),
  fp('wagon', 'more', 'crisis', 'short', 'crisis. the road ends. alert mode. MORE ROAD'),
  fp('wagon', 'more', 'caps', 'short', 'LONGER. THE ROAD. LONGER. LONGER'),
  fp('wagon', 'more', 'apology', 'short', 'ok the canyon is sick. I was wrong. sorry graphics guys'),
  fp('wagon', 'more', 'praise', 'short', 'the wagon over the canyon? cinema. nobody touch it'),
  fp('wagon', 'finish', 'calm', 'short', 'finish the trail. river, canyon, stops. make no mistakes'),
  fp('wagon', 'more', 'calm', 'short', 'make the stops funnier. like WAY funnier'),
  fp('wagon', 'more', 'calm', 'short', 'snacks run out 30% slower. grandma is starving'),
  fp('wagon', 'more', 'calm', 'long', "Okay so the stops. The choices. They're okay. They're okay. But " +
    "they're all like, do you want gas, yes or no. Boring as fuck. I want stupid choices, right? A guy on the road " +
    'is selling a horse, do you buy the horse. The kid wants to see the giant ball of yarn, do you stop. And ' +
    'whatever you pick, something happens. Not just numbers. Like the horse follows the wagon. Hallucinate it. Have ' +
    'some fun for once.'),
  fp('wagon', 'more', 'problem', 'short', 'the stops are essays. ten words max. big problem'),
  fp('wagon', 'more', 'problem', 'long', 'Okay, we have a problem. We have a big problem. The stops are ' +
    "like a whole essay. I stop at the river and there's a paragraph. Two paragraphs. I'm driving, I'm not reading " +
    "a fucking book, right? Chat is not reading a book. One sentence. Two buttons. That's a stop. Make every stop " +
    'like ten words. Ten words, graphics guys.'),
  fp('wagon', 'more', 'crisis', 'short', 'we are in a crisis. the snacks. alert mode'),
  fp('wagon', 'more', 'caps', 'short', "GAS GOES DOWN. SNACKS GO DOWN. THAT'S THE GAME"),
  fp('wagon', 'more', 'apology', 'short', 'my bad graphics guys. the horse is genius'),
  fp('wagon', 'more', 'praise', 'short', 'the horse is absolute cinema. more of that'),
  fp('wagon', 'finish', 'calm', 'short', 'finish the supplies. gas, snacks, choices. lock in'),
  fp('packing', 'first', 'calm', 'short', 'packing. you get a minute. stuff goes in the trunk'),
  fp('packing', 'first', 'calm', 'short', 'make a trunk with a grid. like blocks. you pack it'),
  fp('packing', 'first', 'calm', 'long', 'Okay, listen, this is the real game now. The storm is coming, right? ' +
    "And before you leave you get one minute to pack the car. You look into the trunk and it's a grid, and all " +
    'your stuff is on the driveway. Gas cans, tape, a toolbox, snacks, water, a tent, a lamp, the TV. The good TV. ' +
    'And you have to choose. Gas is how far you go. Tape fixes the car. Snacks keep the family happy. The TV does ' +
    "nothing. But it's the good TV. You know what I mean."),
  fp('packing', 'more', 'calm', 'short', 'the trunk needs to be smaller. like make it hurt'),
  fp('packing', 'more', 'calm', 'short', 'add a dog crate. the dog is coming. no debate'),
  fp('packing', 'more', 'calm', 'long', "Okay so the packing. The packing is cooking, honestly. It's cooking. But " +
    'when you put something in, it just appears. I want to hear it. The gas can goes clunk. The TV goes, like, a ' +
    'careful sound. And when the trunk is full and you try to put more, the trunk refuses, it shakes, right? And ' +
    'the timer at the top, the last ten seconds, it goes red and it beeps. Panic. I want panic.'),
  fp('packing', 'more', 'problem', 'short', "I can't rotate anything. big problem. ROTATE"),
  fp('packing', 'more', 'problem', 'long', 'Okay, functionality guys, we have a big problem. We have a big ' +
    'problem. The tent is long. The trunk is wide. I press Q to turn it and nothing happens, so the tent never ' +
    "fits. I've lost three runs because of the fucking tent. Three. Either the tent turns or the tent is not in " +
    "the game. Make Q turn it. Make it turn. I'm begging you."),
  fp('packing', 'more', 'crisis', 'short', 'crisis. alert mode. nothing fits in the trunk'),
  fp('packing', 'more', 'caps', 'short', 'Q TURNS IT. Q. TURNS. IT'),
  fp('packing', 'more', 'apology', 'short', 'okay the packing is actually fun. sorry, my fault'),
  fp('packing', 'more', 'praise', 'short', 'packing is GOTY. the TV sound is a 1 of 1'),
  fp('packing', 'finish', 'calm', 'short', 'finish packing. grid, timer, the good TV. no mistakes'),
  fp('storm', 'first', 'calm', 'short', 'island guys. a storm. it chases you. go'),
  fp('storm', 'first', 'calm', 'short', 'make a storm wall behind the car. big. scary'),
  fp('storm', 'first', 'calm', 'long', 'Okay, listen. Island guys, the storm. This is the villain. Behind you, ' +
    "the whole time, there's a wall. A storm wall, dark, with lightning in it, and it's moving. If it catches you, " +
    "you're done. Game over. And the sky is orange, like ash, like the world is ending, because it is, right? And " +
    "there's wrecks on the road, burning, and power poles, and rain. I want to feel scared. Make me scared."),
  fp('storm', 'more', 'calm', 'short', "more lightning. like 2x lightning. it's a vibe"),
  fp('storm', 'more', 'calm', 'short', 'the storm needs a sound. like a big RUMBLE'),
  fp('storm', 'more', 'calm', 'long', 'Okay so the storm. The storm looks cool. The storm looks cool. But it ' +
    "doesn't feel like it's chasing me, right? It's just there, like a wallpaper. When I slow down it gets closer, " +
    "and I see it get closer. The clouds at the top reach over the car, like a ceiling. And when it's really close " +
    'the screen shakes, the rain gets louder, the family screams. Grandma screams. I want aura.'),
  fp('storm', 'more', 'problem', 'short', 'the storm is a grey wall. we have a big problem'),
  fp('storm', 'more', 'problem', 'long', 'Okay, island guys, we have a big problem. We have a big problem. The ' +
    "storm is not scary. It's a grey fucking rectangle. A grey rectangle that follows me around. I don't feel " +
    "anything. I don't feel the aura. It needs lightning inside it, it needs to move, like boil, and it needs to " +
    "be loud. If my chat is not scared, you didn't do it."),
  fp('storm', 'more', 'crisis', 'short', 'we are in a crisis. the storm is a rectangle'),
  fp('storm', 'more', 'caps', 'short', 'SCARY. THE STORM IS SCARY. MAKE IT SCARY'),
  fp('storm', 'more', 'apology', 'short', 'my bad island guys. that lightning was sick'),
  fp('storm', 'more', 'praise', 'short', "the storm in the mirror? cinema. don't touch it"),
  fp('storm', 'finish', 'calm', 'short', 'finish the storm. wall, rain, lightning. lock in'),
  // prompts.md 2.36, verbatim greentext
  {
    feature: 'menus',
    stage: 'more',
    rung: 'calm',
    form: 'short',
    text: 'make the font and the UI look like somebody worked on it, not AI',
    real: true,
  },
  fp('car', 'more', 'crisis', 'long', 'Okay, we are in a crisis. Alert mode. We ring all alarms. Car guys, listen ' +
    "to me very carefully. The car is the game. If the car doesn't work, there is no game, there's a baseplate and " +
    "a guy. I've been on this car for an hour. An hour! And it still feels like a fridge. Everybody on the car. " +
    "Every single guy. I don't care what you're doing. Drop it. Car. Now. Before I get mad."),
  fp('storm', 'more', 'caps', 'long', "NO. NO NO NO. Listen. Listen to me. The storm. I said scary. SCARY. I'm " +
    "not asking for a vibe, I'm asking for my chat to be scared. Right now my chat is laughing at the storm. " +
    "LAUGHING. What the fuck. Scary. Scary. Scary. I'm not joking. Every island guy on the storm. Every " +
    'single one. GO.'),
  fp('storm', 'more', 'crisis', 'long', "Okay, we are in a crisis. We ring all the alarms. I'm looking at the " +
    "storm and the storm is behind me, fine, but it's not chasing me. It's following me. Like a dog. A sad grey " +
    'dog. Island guys, listen to me. Really listen. The storm is the whole game. The whole game! You pack the car ' +
    'because of the storm. You drive because of the storm. I want it to eat the road behind me. I want the power ' +
    'poles to fall. I want lightning to hit a truck right next to me. I want Grandma to scream. Every ' +
    'island guy. Every one.'),
  fp('tricks', 'more', 'crisis', 'long', "Okay, functionality guys, we are in a crisis. Alert mode. I've been " +
    "flipping for ten minutes and I don't feel anything. Every flip feels the same. Every landing feels the same. " +
    "It's like doing tricks in a spreadsheet. If what you're doing right now is not tricks, stop it. Everybody on " +
    'the tricks. Every single person that touched the flips will lose their desk unless you impress me. Lock in.'),
  fp('family', 'more', 'caps', 'long', "OKAY. Okay. I'm calm. I'm calm. Graphics guys. I asked for a family three " +
    'times. Three times! And every time I get cubes. CUBES. Fucking cubes. Grandma is a cube. The kid is a cube. ' +
    "If I see one more cube I'm firing everybody and starting a new chat. FACES. ARMS. HEADS. That's three things. " +
    'Do the three things.'),
  fp('wheel', 'first', 'calm', 'short', 'new idea. a big wheel of cheese. it rolls. go'),
  fp('wheel', 'first', 'calm', 'long', 'Okay, listen, car guys. There are no cars any more. I ' +
    'deleted the cars. You are the cheese guys now. I want one big wheel of cheese, like the ones in a shop ' +
    'window, orange, with holes in it, and red wax on the outside. And it has weight. It takes a second to get ' +
    'going and longer to stop. And one wedge is missing, so once every turn it goes thunk. The thunk is the best ' +
    'part. Do not fix the thunk.'),
  fp('wheel', 'more', 'calm', 'short', 'the cheese should feel heavier. like 30% heavier'),
  fp('wheel', 'more', 'calm', 'long', 'Okay so the cheese. The cheese rolls, right? It rolls and it ' +
    'goes thunk. Good. But it feels like a balloon. It is a wheel of cheese, it weighs more than me. When I let ' +
    'go of the key it should keep going for a bit, like it does not care about me. And when it goes over the ' +
    'missing wedge I want to feel the whole thing drop. A small drop. And then keep going. Tell the car guys.'),
  fp('wheel', 'more', 'problem', 'short', 'it rolls like a beach ball. we have a problem'),
  fp('wheel', 'finish', 'calm', 'short', 'finish the cheese. holes, wax, thunk. no mistakes'),
  fp('mouse', 'first', 'calm', 'short', 'a mouse. it stands on the cheese. give it a helmet'),
  fp('mouse', 'first', 'calm', 'long', 'Okay, listen, graphics guys. On top of the cheese there is a ' +
    'mouse. A small round mouse. Brown. It stands on the wheel and it trots, and the wheel goes round under it. ' +
    'And it has a helmet, a yellow crash helmet, and the helmet is too big. It never panics. Everything is going ' +
    'wrong and the mouse is calm. I panic. The mouse does not. That is the whole character. Make people love this ' +
    'mouse.'),
  fp('mouse', 'more', 'calm', 'short', 'the helmet should be bigger. like one size bigger'),
  fp('mouse', 'more', 'calm', 'long', 'Okay so the mouse. The mouse is good, I like the mouse. But ' +
    'when we fall it should do something with its arms. And when I lean, the mouse leans, right? You have to see ' +
    'from the mouse that it is about to go wrong. Not from a number, not from a bar, from the mouse. And when it ' +
    'jumps it holds on to the helmet with both hands. That is important. Graphics guys, both hands.'),
  fp('mouse', 'more', 'problem', 'short', 'the mouse looks like a potato. we have a problem'),
  fp('mouse', 'finish', 'calm', 'short', 'finish the mouse. ears, tail, helmet. no mistakes'),
  fp('balance', 'first', 'calm', 'short', 'it wobbles. you lean. you fall off. that is the game'),
  fp('balance', 'first', 'calm', 'long', 'Okay, listen, functionality guys. This is the real game now. ' +
    'The cheese wobbles. You press A or D and you lean, and if you lean too late you fall off. But it has to warn ' +
    'me first, right? It wobbles for a while before it goes, so I can save it, and chat can scream at me. And ' +
    'when I fall I do not die. There is no game over. I fall down the mountain a bit, the cheese comes after me, ' +
    'and we keep going.'),
  fp('balance', 'more', 'calm', 'short', 'wobble longer before it falls. like a second longer'),
  fp('balance', 'more', 'calm', 'long', 'Okay so the balance. When I save it, it feels so good. Keep ' +
    'that. But sometimes I am standing still, doing nothing, and it goes over. That is not my fault. If I do ' +
    'nothing on flat ground, nothing should happen. And the first bit has to be easy. My mom should be able to do ' +
    'the first ramp. My mom has never touched a keyboard in her life. Functionality guys, make it work for my ' +
    'mom.'),
  fp('balance', 'more', 'problem', 'short', 'I fall off and I did nothing. we have a problem'),
  fp('balance', 'finish', 'calm', 'short', 'finish the balance. wobble, lean, save. lock in'),
  fp('jump', 'first', 'calm', 'short', 'hold space, it crouches. let go, it jumps. go'),
  fp('jump', 'first', 'calm', 'long', 'Okay, listen, functionality guys. Jumping. I hold space and ' +
    'the mouse goes down, flat, like it is loading. I let go and the whole cheese jumps. The longer I hold, the ' +
    'higher it goes. And here is the good part. You know the missing wedge, the thunk? If I let go exactly on the ' +
    'thunk, it flies. Like really flies. Any other jump is fine. That one is great. Do not tell anybody. They ' +
    'will find it.'),
  fp('jump', 'more', 'calm', 'short', 'the thunk jump should go higher. like 20% higher'),
  fp('jump', 'more', 'calm', 'long', 'Okay so the jump. I like the jump. But I never know if I am ' +
    'going to make it, right? So when I land, help me a little bit. Not a lot. If the wheel touches the edge, it ' +
    'counts, pull it up. Nobody will notice. And if I miss, I want to see how far down I am going. I want a long ' +
    'fall. A good long fall is better than a good jump, honestly. Chat lives for it.'),
  fp('jump', 'more', 'problem', 'short', 'I jump and it goes one centimetre. big problem'),
  fp('jump', 'finish', 'calm', 'short', 'finish the jump. crouch, thunk, land. no mistakes'),
  fp('heap', 'first', 'calm', 'short', 'a mountain. out of everything I deleted. pile it up'),
  fp('heap', 'first', 'calm', 'long', 'Okay, listen, island guys. You know the trash folder? With ' +
    'the wagon in it, and the car, and the cones, and the ramps? Take all of it out and make a mountain. That is ' +
    'the level. You start at the bottom on the grey plates, and you roll up past the wagon, past the box car, ' +
    'past all the ramps, and at the very top is the green thing. The same green thing. Nothing gets wasted. ' +
    'Everything I ever deleted is under this mouse.'),
  fp('heap', 'more', 'calm', 'short', 'make the heap taller. I want to see down. way down'),
  fp('heap', 'more', 'calm', 'long', 'Okay so the heap. The heap looks good, there is daylight, it ' +
    'looks like a real place. But I need to see where I am going, right? From anywhere on it I look up and there ' +
    'is the green thing. And I look down and there is everything I fell past. And make the ledges at the bottom ' +
    'wide. If somebody falls at the bottom that is not funny, that is just sad. The top can be mean.'),
  fp('heap', 'more', 'problem', 'short', 'I cannot see where to go. we have a problem'),
  fp('heap', 'finish', 'calm', 'short', 'finish the heap. wagon, car, ramps, green thing'),
  fp('camera', 'first', 'calm', 'short', 'the camera goes behind the cheese. it never flips'),
  fp('camera', 'first', 'calm', 'long', 'Okay, listen, main guys. The camera. I want to see the ' +
    'mouse, I want to see where I am going, and I want to see where I am going to fall. All three. All the time. ' +
    'And it never turns round on me. Left is left for the whole game. When we go up it looks up a bit, when we ' +
    'fall it falls with us, and then it calms down again. Slow. No shaking. People eat while they watch this.'),
  fp('camera', 'more', 'calm', 'short', 'camera a little further back. like a little bit'),
  fp('camera', 'more', 'calm', 'long', 'Okay so the camera. It is nearly there. It is nearly there. ' +
    'But on the corners it goes behind a ramp and I am looking at the back of a ramp. Nobody pays me to look at ' +
    'the back of a ramp. If something is in the way, go round it, or go through it, I do not care. And when we ' +
    'fall far, pull back, so chat can see how far. That is the whole point of falling. Main guys.'),
  fp('camera', 'more', 'problem', 'short', 'the camera is behind a ramp again. big problem'),
  fp('camera', 'finish', 'calm', 'short', 'finish the camera. up, down, never behind stuff'),
  fp('sound', 'first', 'calm', 'short', 'music. squeaks. and the thunk has to be deep'),
  fp('sound', 'first', 'calm', 'long', 'Okay, listen, main guys. Sound. The mouse squeaks. Small ' +
    'squeaks when it trots, one long one when it falls. And the cheese is low, like a drum, thunk, thunk, thunk, ' +
    'once every turn. And music. Something happy, like a small band that has no idea what is going on. And when I ' +
    'am about to fall the music gets nervous. Nobody will know why they are nervous. They will just be nervous.'),
  fp('sound', 'more', 'calm', 'short', 'squeaks quieter. thunk louder. like a lot louder'),
  fp('sound', 'more', 'calm', 'long', 'Okay so the sound. The thunk is perfect. Do not touch the ' +
    'thunk. But the music is one loop, and I have been on this mountain for ten minutes, and I am going insane. ' +
    'Make it change when we get higher. New instrument for every part. And at the top, everybody plays. The whole ' +
    'band. And when I fall, the band stops, there is one squeak, and then the band starts again. That is comedy. ' +
    'Main guys, that is comedy.'),
  fp('sound', 'more', 'problem', 'short', 'the squeak never stops. we have a problem'),
  fp('sound', 'finish', 'calm', 'short', 'finish the sound. band, squeaks, thunk. lock in'),
  fp('menus', 'first', 'calm', 'short', 'title screen. BIG CHEESE. big letters. one button'),
  fp('menus', 'first', 'calm', 'long', 'Okay, listen, main guys. The game needs a front door. A ' +
    'title screen. It says BIG CHEESE, big, yellow, and behind it is the heap, and the mouse is up there on the ' +
    'wheel, just standing. And there is one button. Play. That is it. Do not give me 40 buttons. And a pause ' +
    'menu, when you press it the game stops and you can breathe. Make it look like a real game, right? Like ' +
    'people bought it.'),
  fp('menus', 'more', 'calm', 'long', 'Okay so the menu. It works. It works. But when I press play ' +
    'it just cuts, and I am at the bottom of the heap. No. I want the camera to fly from the title down to the ' +
    'mouse. Like a movie. Like a trailer. And the music starts quiet and gets loud. And the settings, I do not ' +
    'care about settings, put whatever you want, volume, I do not care. Spend the tokens on the camera.'),
  fp('menus', 'more', 'problem', 'short', 'I pressed play and nothing happened. big problem'),
  fp('menus', 'finish', 'calm', 'short', 'finish the menus. title, play, pause. make no mistakes'),
  // prompts.md 2.36, verbatim greentext
  {
    feature: 'menus',
    stage: 'more',
    rung: 'calm',
    form: 'short',
    text: 'make the font and the UI look like somebody worked on it, not AI',
    real: true,
  },
]

const xp = (
  bug: FixPrompt['bug'],
  rung: FixPrompt['rung'],
  form: FixPrompt['form'],
  text: FixPrompt['text'],
): FixPrompt => ({ bug, rung, form, text })

/** The fix line per named bug, at two rungs, typed and rambled. Each names the bug by its words. */
export const FIX_PROMPTS: FixPrompt[] = [
  xp('fallThrough', 'problem', 'short', "the car falls through the ground. there's a floor. fix it"),
  xp('fallThrough', 'caps', 'short', 'THE FLOOR IS THERE. THE CAR STAYS ON THE FLOOR'),
  xp('fallThrough', 'problem', 'long', "Okay, so I'm driving, I'm driving, and every few seconds the floor just " +
    'stops existing. The car falls through the ground into the void and then it respawns falling from the sky. ' +
    "Like it's raining cars. That's kind of funny, I'm not gonna lie, but it's not the game. The ground is solid. " +
    "It's the fucking ground. The car stays on it. Car guys, fix the floor."),
  xp('wheelsOff', 'problem', 'short', 'the wheels come off when I go fast. keep them on'),
  xp('wheelsOff', 'caps', 'short', 'WHEELS. STAY. ON. THE. CAR'),
  xp('wheelsOff', 'problem', 'long', 'Okay, so the wheels. I go a little bit fast, like 9 meters a second, which ' +
    "is not fast, that's a bike, and all four wheels fly off and roll away. And I'm scraping along on the body " +
    "like a sled. And the wheels just keep rolling, like they're free now, like they escaped. Wheels are attached " +
    "to the car. That's what makes it a car. Fix it."),
  xp('hornStuck', 'problem', 'short', 'the horn never stops. like never. make it stop'),
  xp('hornStuck', 'caps', 'short', 'HORN. OFF. HORN. OFF. HORN OFF'),
  xp('hornStuck', 'problem', 'long', 'Okay, listen. The horn. The horn has been going since I pressed play. The ' +
    "whole time. HOOOONK. Nonstop. I didn't press H. I never pressed H. Chat is going insane, my ears are going " +
    'insane. The horn only honks when I press the horn button. One honk. One. Tell the car guys to fix the horn ' +
    'before I lose my fucking mind.'),
  xp('steerInverted', 'problem', 'short', 'the steering is inverted. left is left. fix it'),
  xp('steerInverted', 'caps', 'short', 'LEFT IS LEFT. RIGHT IS RIGHT. FIX THE STEERING'),
  xp('steerInverted', 'problem', 'long', 'Okay, so I press left and the car goes right. I press right, the car ' +
    "goes left. I thought I was crazy. I thought it was me, I checked my hands. It's not me. The steering is " +
    "backwards. Like mirror mode. Nobody asked for mirror mode. Left is left. Right is right. That's driving. Make " +
    'the steering normal.'),
  xp('cameraStuck', 'problem', 'short', "the camera doesn't follow the car. follow the car"),
  xp('cameraStuck', 'caps', 'short', 'CAMERA FOLLOWS THE CAR. CAMERA. FOLLOWS. CAR'),
  xp('cameraStuck', 'problem', 'long', 'Okay, so I press play, I drive, and the camera just stays there. At the ' +
    "spawn. Watching. And my car drives off into the distance, tiny, tiny, gone. So I'm watching an empty fucking " +
    'parking lot. Chat is watching an empty parking lot. The camera follows the car. A little behind it and a ' +
    "little above it. That's how every car game in history works. Fix the camera."),
  xp('reverseOnly', 'problem', 'short', 'the car only goes in reverse. forward. fix it'),
  xp('reverseOnly', 'caps', 'short', 'FORWARD. THE GAS GOES FORWARD. NOT REVERSE'),
  xp('reverseOnly', 'problem', 'long', 'Okay, so I press W and the car goes backwards. I press it harder and it ' +
    "goes backwards harder. The only way to see where I'm going is to look behind me. I'm driving the whole track " +
    'in reverse like a parking valet. Gas goes forward. Reverse goes backwards. Those are two different buttons. ' +
    'Car guys, fix it.'),
  xp('hugeCar', 'problem', 'short', 'the car is huge. like a building. normal size'),
  xp('hugeCar', 'caps', 'short', 'SMALLER. THE CAR. CAR SIZE. NOT BUILDING SIZE'),
  xp('hugeCar', 'problem', 'long', 'Okay, so the car is the size of a building. A skyscraper with wheels. And it ' +
    "goes through everything, the cones, the gates, it just clips through like a ghost. It's kind of aura, I'm not " +
    'gonna lie. But no. Car sized. Like the size of a car. Make it 8 times smaller. Car guys.'),
  xp('gatesShuffled', 'problem', 'short', 'the gates count in a random order. one two three'),
  xp('gatesShuffled', 'caps', 'short', 'GATE ONE. THEN TWO. THEN THREE. IN ORDER'),
  xp('gatesShuffled', 'problem', 'long', 'Okay, the gates. I went through the first gate and it says gate three ' +
    "out of three. Three out of three! I went through one gate. One. And then the next one doesn't count, and a " +
    "random one does count, and I'm driving around trying to find the one it wants, like a scavenger hunt. What " +
    "the fuck is that. One, then two, then three. In order. It's numbers. Main guys, fix the gates."),
  xp('iceRoad', 'problem', 'short', 'the road is ice. I slide everywhere. give it grip'),
  xp('iceRoad', 'caps', 'short', 'GRIP. THE ROAD HAS GRIP. NOT ICE. GRIP'),
  xp('iceRoad', 'problem', 'long', 'Okay, so the road is ice. I turn and the car just keeps going straight, ' +
    "sliding, sliding, like a hockey puck. I'm skating through the cones. It's not winter, right? It's a parking " +
    'lot in summer. The tires grip the road. When I turn, I turn. Give the road grip, like a lot of grip. Main ' +
    'guys.'),
  xp('treeTrampoline', 'problem', 'short', 'touching a tree launches the car. trees are trees'),
  xp('treeTrampoline', 'caps', 'short', "TREES DON'T BOUNCE. TREES ARE TREES"),
  xp('treeTrampoline', 'problem', 'long', 'Okay, so I touched a tree. Barely. A little tap. And the tree launched ' +
    'me thirty meters in the air. I saw the whole map. I saw the clouds from above. Trees are not trampolines. If ' +
    "you hit a tree, you stop, maybe you lose a door. You don't go to fucking space. Graphics guys, the trees need " +
    'to be solid. Normal solid.'),
  xp('timerHours', 'problem', 'short', 'the lap timer counts in hours. seconds. fix it'),
  xp('timerHours', 'caps', 'short', 'SECONDS. THE TIMER IS SECONDS. NOT HOURS'),
  xp('timerHours', 'problem', 'long', 'Okay, so I finish a lap and the timer says zero, zero, zero, 41 hours. ' +
    "Hours! It was 41 seconds. I'm not that slow. Chat thinks I drove for two days. Make the timer say seconds. " +
    'Minutes and seconds. Like a normal race. Big numbers. Main guys, fix the timer.'),
  xp('cloudsFall', 'problem', 'short', 'the clouds fall on the track. clouds stay up'),
  xp('cloudsFall', 'caps', 'short', 'CLOUDS. STAY. IN THE SKY'),
  xp('cloudsFall', 'problem', 'long', "Okay, so I'm racing and a cloud falls out of the sky. Onto the track. A " +
    "cloud. And then another one. And now the course is full of clouds and I'm driving around clouds like they're " +
    "cones. The sky is falling, chat. Literally. Clouds stay in the sky. That's the only thing a cloud does. " +
    'Graphics guys, anchor the clouds.'),
  xp('bounceDoubles', 'problem', 'short', 'every bounce doubles. I left the atmosphere. fix it'),
  xp('bounceDoubles', 'caps', 'short', 'BOUNCE LESS. NOT MORE. LESS. LANDING STOPS'),
  xp('bounceDoubles', 'problem', 'long', 'Okay, so I land a jump and I bounce. Fine. Then I bounce higher. Then ' +
    "higher. Then higher. Every bounce is twice the last one, and on bounce six I leave the atmosphere. I'm in " +
    'space. Chat was saying to the moon, and I went to the moon. When you land, you land. Maybe one small bounce. ' +
    'Island guys, fix the bounce.'),
  xp('gravityQuits', 'problem', 'short', 'after a flip gravity stops. I float away. fix it'),
  xp('gravityQuits', 'caps', 'short', 'GRAVITY. ALWAYS ON. GRAVITY. ALWAYS. ON'),
  xp('gravityQuits', 'problem', 'long', 'Okay, so I do one flip. One. I land it, nice, and then the next jump I ' +
    "just keep going up. Forever. Gravity turned off. I'm floating away like a balloon, the lot is getting " +
    "smaller, chat is saying goodbye. Gravity doesn't take a break, right? Gravity is always on. Functionality " +
    'guys, turn gravity back on and leave it on.'),
  xp('spinForever', 'problem', 'short', 'after a trick the car keeps spinning. stop the spin'),
  xp('spinForever', 'caps', 'short', 'STOP. SPINNING. LAND AND STOP. STOP'),
  xp('spinForever', 'problem', 'long', 'Okay, so I land a barrel roll and the car keeps spinning. On the ground. ' +
    "Like a top. Round and round and round, and it drives in circles, and I can't steer, and I'm getting dizzy " +
    'just watching it. When you land, the spin stops. You land, you drive away, clean. Functionality guys, kill ' +
    'the spin.'),
  xp('scoreNegative', 'problem', 'short', 'tricks take points away. tricks GIVE points. fix it'),
  xp('scoreNegative', 'caps', 'short', 'TRICKS GIVE POINTS. PLUS. NOT MINUS. PLUS'),
  xp('scoreNegative', 'problem', 'long', 'Okay, so I did a frontflip, clean, and I got minus 582. Minus. I did a ' +
    "combo and I'm at negative four thousand. The better I play, the worse my score. That's not a game, that's my " +
    'bank account. Tricks give you points. Plus. Points go up. Functionality guys, flip the sign. Whatever the ' +
    'sign is. Flip it.'),
  xp('everythingKickflip', 'problem', 'short', 'every trick is called kickflip. real names. fix it'),
  xp('everythingKickflip', 'caps', 'short', 'NOT EVERYTHING IS A KICKFLIP. TRICK NAMES'),
  xp('everythingKickflip', 'problem', 'long', 'Okay, so I did a frontflip. Kickflip. I did a barrel roll. ' +
    "Kickflip. I did a double backflip with a roll. Kickflip. Every single trick is called kickflip. And it's a " +
    "car! A car can't even kickflip, it doesn't have a board. Give every trick its own name. Frontflip, backflip, " +
    'barrel roll, and make up some crazy ones for the combos. Functionality guys.'),
  xp('landingExplodes', 'problem', 'short', 'every landing explodes the car. land it. no boom'),
  xp('landingExplodes', 'caps', 'short', 'LANDING IS NOT EXPLODING. LAND. NO BOOM'),
  xp('landingExplodes', 'problem', 'long', 'Okay, so I land a jump, a normal jump, a small one, and the car ' +
    'explodes. Into all its parts. And one second later all the parts fly back together like nothing happened. It ' +
    "looks insane, chat loves it, but I can't play. Every landing is a funeral. Landing is landing. You touch the " +
    'ground, you keep driving. Island guys, fix the landings.'),
  xp('familyCubes', 'problem', 'short', 'the family is grey cubes. people. with faces'),
  xp('familyCubes', 'caps', 'short', 'PEOPLE. NOT CUBES. PEOPLE'),
  xp('familyCubes', 'problem', 'long', 'Okay, so the family is grey cubes. Four grey cubes. And they stick out ' +
    "through the roof, so my station wagon has four boxes on top like a moving truck. That's not Mom, that's a " +
    'fucking box. A human is like four blocks, okay? Head, body, legs, whatever. Not one block. And they go in the ' +
    'seats, inside the car, not through the roof. Graphics guys.'),
  xp('grandmaRoof', 'problem', 'short', 'grandma rides on the roof. inside. she goes inside'),
  xp('grandmaRoof', 'caps', 'short', 'GRANDMA. INSIDE. THE CAR. NOT ON THE ROOF'),
  xp('grandmaRoof', 'problem', 'long', "Okay, chat, look at this shit. Grandma is on the roof. She's on the roof " +
    "doing a T-pose. And I hit a bump and she flies off, and now she's on the road behind me, still T-posing, " +
    'waving. We left Grandma. We left Grandma in the apocalypse. Grandma rides in the back seat. Inside. With a ' +
    'seatbelt. Graphics guys, get Grandma in the car.'),
  xp('fuelBackwards', 'problem', 'short', 'the fuel goes up when I drive. DOWN. fix it'),
  xp('fuelBackwards', 'caps', 'short', 'GAS GOES DOWN WHEN YOU DRIVE. DOWN'),
  xp('fuelBackwards', 'problem', 'long', 'Okay, so I drove for two minutes, I never stopped, I never bought gas, ' +
    'and the gas went up. Up. My tank is fuller than when I left. So the car makes gas now? If the car makes gas, ' +
    "why am I stopping at gas stations, right? Gas goes down when you drive. That's the one rule of gas. " +
    'Functionality guys, fix the gauge.'),
  xp('dogDriving', 'problem', 'short', "the dog is driving and dad's in the back. swap them"),
  xp('dogDriving', 'caps', 'short', 'DAD DRIVES. NOT THE DOG. DAD'),
  xp('dogDriving', 'problem', 'long', 'Okay, so I look in the car and the dog is driving. The dog is in the ' +
    "driver's seat with his paws on the wheel. And Dad is in the back. Dad is sitting in the back like a passenger " +
    "in his own car. I mean, the dog is doing pretty good, I'm not gonna lie. But no. Dad drives. The dog sits in " +
    'the back. Graphics guys.'),
  xp('stopEverySecond', 'problem', 'short', 'it asks me every second. one question per stop. fix it'),
  xp('stopEverySecond', 'caps', 'short', 'ONE QUESTION. ONE STOP. NOT EVERY SECOND'),
  xp('stopEverySecond', 'problem', 'long', 'Okay, so I answer the question. The bridge is out, I pick the river. It ' +
    "closes. One second later, the same question. I pick it again. One second later. Again. I can't drive, I'm just " +
    "answering the same question forever, like a captcha. One question per stop. You answer it, it's gone, you drive. " +
    'Island guys, fix it.'),
  xp('riverFloor', 'problem', 'short', 'the car drives on the river bed. water is water'),
  xp('riverFloor', 'caps', 'short', 'THE RIVER IS NOT A ROAD. WATER. IS. WATER'),
  xp('riverFloor', 'problem', 'long', 'Okay, so I go into the river and the car just drives along the bottom. ' +
    "Under the water. You can see the whole family through the water, chilling, like it's an aquarium. And then I " +
    'come out on the other side like nothing happened. Water is water. The car should float, or get stuck, or ' +
    'something. Not scuba. Island guys.'),
  xp('cargoYeet', 'problem', 'short', 'the cargo flies out at the first bump. strap it'),
  xp('cargoYeet', 'caps', 'short', 'STRAP. THE. CARGO. STRAP IT DOWN'),
  xp('cargoYeet', 'problem', 'long', 'Okay, so I packed for a full minute. A full minute. Gas, tape, snacks, the ' +
    'TV, perfect, like a puzzle, beautiful. I drive for two seconds, I hit one bump, and everything flies out the ' +
    'back. Everything. The good TV is on the fucking highway. So packing does nothing. Strap it down. Close the ' +
    'trunk. Whatever you need. Functionality guys, fix it.'),
  xp('fogWall', 'problem', 'short', "the fog is a solid wall. I can't see. less fog"),
  xp('fogWall', 'caps', 'short', "LESS FOG. I CAN'T SEE. LESS. FOG"),
  xp('fogWall', 'problem', 'long', 'Okay, so the fog. The fog starts like one meter in front of the car. The ' +
    "whole screen is grey. Grey, grey, grey. I'm driving the apocalypse blind. Chat thinks the stream crashed. Fog " +
    'is supposed to be scary, not a wall. Push it back. Way back. Like 80% less fog. I want to see the wrecks ' +
    'before I hit them. Island guys.'),
  xp('familyInTrunk', 'problem', 'short', 'the family goes in the seats, not the trunk'),
  xp('familyInTrunk', 'caps', 'short', 'THE FAMILY. IN THE SEATS. NOT THE TRUNK'),
  xp('familyInTrunk', 'problem', 'long', "Okay, so I go to pack and there's Grandma. In the trunk grid. Taking up " +
    'four squares. And the kid is two squares. So the game thinks my family is luggage, the seats are empty, and ' +
    "I'm driving to safety with nobody in the car and Grandma under the tent. People go in the seats. Stuff goes " +
    'in the trunk. Functionality guys.'),
  xp('stormAhead', 'problem', 'short', "the storm comes from the front. it's BEHIND me"),
  xp('stormAhead', 'caps', 'short', 'BEHIND. THE STORM IS BEHIND. BEHIND'),
  xp('stormAhead', 'problem', 'long', "Okay, so I start driving, I'm escaping, and the storm is in front of me. " +
    "Coming at me. So I'm driving into the storm, like on purpose, like a storm chaser. The whole game is you run " +
    'away from the storm. Away. The storm starts behind you and chases you. Behind. Island guys, turn the storm ' +
    'around.'),
  xp('rainUp', 'problem', 'short', 'the rain falls upward. down. rain goes down'),
  xp('rainUp', 'caps', 'short', 'RAIN. FALLS. DOWN. THE RAIN. DOWN'),
  xp('rainUp', 'problem', 'long', "Okay, chat, look at the rain. Look at it. It's going up. It's raining up. " +
    "Every drop goes from the road into the sky. It's like the storm is being vacuumed. It looks kind of sick, " +
    "honestly, but it's wrong. Rain falls down. Gravity. Island guys, flip the rain."),
  xp('tapeBall', 'problem', 'short', 'every repair adds tape. the car is a tape ball'),
  xp('tapeBall', 'caps', 'short', "TAPE THE DOOR. DON'T WRAP THE WHOLE CAR"),
  xp('tapeBall', 'problem', 'long', 'Okay, so I fixed the door with tape. Fine. Then I fixed the bumper with ' +
    'tape. And every repair adds another band of tape, and now the car is a ball. A grey ball of tape rolling down ' +
    'the highway. The family is inside a tape ball. When you repair something, the tape goes on the broken part. ' +
    'One piece. Car guys, fix it.'),
  xp('cubeWheel', 'problem', 'short', 'the cheese is a cube. cheese is round. fix it'),
  xp('cheeseShrinks', 'problem', 'short', 'the cheese gets smaller as it rolls. stop that'),
  xp('mouseMissing', 'problem', 'short', 'the mouse is missing. put the mouse back'),
  xp('mouseWalks', 'problem', 'short', 'the mouse gets off and walks. on the cheese. ON IT'),
  xp('mouseGiant', 'problem', 'short', 'the mouse is bigger than the cheese. smaller'),
  xp('cannotFall', 'problem', 'short', 'it can never fall. it has to fall. let it fall'),
  xp('tipsAlone', 'problem', 'short', 'it falls over standing still. I did nothing'),
  xp('jumpGone', 'problem', 'short', 'space does nothing. where is the jump. bring it back'),
  xp('moonJump', 'problem', 'short', 'I jumped and I am in space. come down'),
  xp('flamingos', 'problem', 'short', 'why are there flamingos. who asked for flamingos'),
  xp('carLoose', 'problem', 'short', 'the old car is still in there. I deleted that car'),
  xp('controlsFlip', 'problem', 'short', 'the camera turns and left is right. left is LEFT'),
  xp('cameraInside', 'problem', 'short', 'the camera is inside the cheese. get out'),
  xp('squeakLoop', 'problem', 'short', 'one squeak. for ever. make it stop. please'),
  xp('oldBuildOpens', 'problem', 'short', 'I press play and the car game opens. WRONG GAME'),
  xp('pauseSoftlock', 'problem', 'short', 'the pause menu has no way out. let me out'),
]

/** Wrong turns per feature, at least one each. Claude takes a bad idea seriously, calmly, with a number. */
export const WRONG_TURNS: WrongTurn[] = [
  {
    id: 'car-amphibious',
    feature: 'car',
    kind: 'wrong',
    turn: 'Making the car amphibious. The Island department implies water.',
    follow: [
      'Write(ServerScriptService/Car/Hull.server.luau) +64 lines of buoyancy',
      'Thinking... a car that floats is two products in one',
    ],
    steer: 'NO. NOT A BOAT. CAR.',
    steered: 'Right, a car. Removing the hull. It still floats a little in puddles; taking that out too.',
    landed: 'Hull finished. The car floats, which costs it 40% of its top speed on land.',
  },
  {
    id: 'car-backstory',
    feature: 'car',
    kind: 'scope',
    turn: 'Giving the car a backstory first. Players connect with characters.',
    follow: [
      'Write(ReplicatedStorage/Lore/Car.md) chapter 1: born in a garage',
      'Write(ReplicatedStorage/Lore/Car.md) chapter 2: the garage burns down',
    ],
    steer: 'NO LORE. JUST DRIVE.',
    steered: 'Lore shelved. Two chapters saved in case anyone asks. Back to the wheels.',
    landed: 'The car has 4 chapters of backstory and 0 working wheels. The wheels are in chapter 5.',
  },
  {
    id: 'car-engine',
    feature: 'car',
    kind: 'scope',
    turn: 'Modelling the engine for realism: 212 parts, pistons included.',
    follow: [
      'Write(Workspace/Car/Engine/Piston1..8) +8 pistons',
      "Thinking... you never see the engine. But you'd know.",
    ],
    steer: 'NOBODY SEES THE ENGINE',
    steered: 'Fair. The engine is one grey box now. 211 parts archived, no visible change.',
    landed: 'Engine done, 212 parts. The car runs at 14 fps with the hood shut.',
  },
  {
    id: 'track-maze',
    feature: 'track',
    kind: 'scope',
    turn: 'The rally would be more engaging as a maze. Adding walls.',
    follow: ['Write(Workspace/Track/Maze) +140 walls', "Thinking... a lap is just a maze you've solved before"],
    steer: 'NO MAZE. CONES.',
    steered: 'No maze. 140 walls removed. The cones are back where they were.',
    landed: 'The rally is now a hedge maze. Average lap: 6 minutes. Nobody has found gate 2.',
  },
  {
    id: 'track-tolls',
    feature: 'track',
    kind: 'wrong',
    turn: 'Each gate now charges a toll. It funds the next gate.',
    follow: [
      'Write(ServerScriptService/Track/Toll.server.luau) +41',
      'Thinking... a gate is a door you pay to go through',
    ],
    steer: 'NO TOLLS. FREE GATES.',
    steered: "Tolls removed. Gates are free. The lot's economy has collapsed, which is fine.",
    landed: 'Gates cost 5 coins each. Players start with 0 coins. Lap completion rate: 0%.',
  },
  {
    id: 'track-trophies',
    feature: 'track',
    kind: 'scope',
    turn: 'Before the lap timer: a trophy room to hold the lap records.',
    follow: [
      'Write(Workspace/TrophyRoom/Shelves) 3 shelves, 40 slots',
      'Write(Workspace/TrophyRoom/Carpet) red. Very red.',
    ],
    steer: 'NO TROPHIES. TIMER.',
    steered: 'Trophy room boxed up. Timer first, then something to put in the room.',
    landed: 'The trophy room is finished. 40 slots, 0 trophies, because there is still no timer.',
  },
  {
    id: 'ramps-island',
    feature: 'ramps',
    kind: 'wrong',
    turn: 'Island department: building an island to put the ramps on.',
    follow: [
      'Write(Workspace/Island/Terrain) 600 x 600 studs of sand',
      "Thinking... we're the island guys. It's in the name.",
    ],
    steer: 'NO ISLAND. RAMPS.',
    steered: 'No island. 600 studs of sand returned. The ramps go on the lot.',
    landed: 'The island is done and very nice. The ramps are on it, 2 km from the lot.',
  },
  {
    id: 'ramps-safety',
    feature: 'ramps',
    kind: 'wrong',
    turn: 'Adding guard rails and a speed limit to the mega ramp, for safety.',
    follow: [
      'Write(Workspace/MegaRamp/Rails) both sides, padded',
      'Write(ServerScriptService/MegaRamp/Limit.server.luau) max 15 km/h',
    ],
    steer: 'NO LIMIT. SEND IT.',
    steered: "Limit removed. The rails stay; they're orange now. Full speed on the mega ramp.",
    landed: 'The mega ramp is safe. At 15 km/h the car rolls off the end onto the bus. Gently.',
  },
  {
    id: 'ramps-loops',
    feature: 'ramps',
    kind: 'scope',
    turn: 'The mega ramp is now a loop. Then a second loop inside the first.',
    follow: [
      'Write(Workspace/MegaRamp/Loop_01) radius 40',
      'Write(Workspace/MegaRamp/Loop_02) radius 20, inside Loop_01',
    ],
    steer: 'ONE RAMP. NO LOOPS.',
    steered: 'Loops removed. One ramp, straight up and off. The bus is waiting.',
    landed: 'Two loops done. The car makes it round 1 time in 4. The other 3 it lands on the bus.',
  },
  {
    id: 'tricks-quiz',
    feature: 'tricks',
    kind: 'wrong',
    turn: 'Tricks now require answering a physics question mid-air.',
    follow: [
      'Write(ServerScriptService/Tricks/Quiz.server.luau) 30 questions',
      'Thinking... learning is the sickest trick',
    ],
    steer: 'NO QUIZ. JUST FLIP.',
    steered: 'Quiz removed. Air time is for flipping. 30 questions archived.',
    landed: 'Each jump asks one question. Most jumps land before the player has read it.',
  },
  {
    id: 'tricks-tutorial',
    feature: 'tricks',
    kind: 'scope',
    turn: 'Writing a tutorial for flips first. 14 steps.',
    follow: [
      'Write(StarterGui/Tutorial/Step01) Welcome to Air Tricks',
      'Write(StarterGui/Tutorial/Step09) What is up?',
    ],
    steer: 'NO TUTORIAL. FLIPS.',
    steered: 'Tutorial cut to one line: UP flips, LEFT rolls. Building the flips.',
    landed: "The tutorial is 14 steps and teaches a trick that doesn't exist yet.",
  },
  {
    id: 'tricks-slowmo',
    feature: 'tricks',
    kind: 'wrong',
    turn: 'Every trick now plays in slow motion so it can be appreciated.',
    follow: [
      'Edit(ServerScriptService/Tricks/Air.server.luau) timescale 0.2 while airborne',
      "Thinking... a flip you can't see is a flip that didn't happen",
    ],
    steer: 'NO SLOW MO. SNAP IT.',
    steered: 'Slow motion off. A flip now snaps round in 0.6 s.',
    landed: 'One jump now lasts 11 seconds. Long enough to read the trick name twice.',
  },
  {
    id: 'family-extended',
    feature: 'family',
    kind: 'scope',
    turn: 'Expanding to the extended family. 14 members.',
    follow: ['Write(Workspace/Family/UncleGary) +1', 'Write(Workspace/Family/Cousins) +6, one is a baby'],
    steer: 'FOUR PEOPLE. FOUR.',
    steered: 'Back to four. Uncle Gary and the cousins went home.',
    landed: 'The family is 14 people. The station wagon seats 4. The other 10 ride on the roof.',
  },
  {
    id: 'family-eyebrows',
    feature: 'family',
    kind: 'wrong',
    turn: 'Giving the family realistic faces. Eyebrows first.',
    follow: [
      'Write(Workspace/Family/Dad/Face) 88 eyebrow hairs',
      'Thinking... a blocky face with real eyebrows reads as concerned',
    ],
    steer: 'BLOCKY FACES. CUTE.',
    steered: 'Blocky faces. Two dots and a line each. They look happy.',
    landed: 'Real eyebrows on blocky heads. Every member of the family looks deeply worried.',
  },
  {
    id: 'family-pets',
    feature: 'family',
    kind: 'scope',
    turn: 'Adding a family pet. Then a pet for the pet.',
    follow: ['Write(Workspace/Family/Dog) +1, golden', 'Write(Workspace/Family/Dog/Hamster) +1, lives on the dog'],
    steer: "ONE DOG. THAT'S IT.",
    steered: 'One dog. The hamster has been rehomed.',
    landed: 'The dog has a hamster. The hamster has a fish. The fish needs a tank in the trunk.',
  },
  {
    id: 'road-figure-eight',
    feature: 'wagon',
    kind: 'scope',
    turn: 'The road is more scenic as a figure eight. Rerouting.',
    follow: ['Edit(Workspace/Road/Path) 18 km figure eight', 'Thinking... going west is a mindset'],
    steer: 'WEST. STRAIGHT WEST.',
    steered: 'Rerouted west. A straight line with gentle curves. No eight.',
    landed: 'The road is a figure eight. After 90 s of driving you are back at the first stop.',
  },
  {
    id: 'road-traffic',
    feature: 'wagon',
    kind: 'wrong',
    turn: 'Adding traffic for realism: rush hour, 300 wagons.',
    follow: ['Write(ServerScriptService/Road/Traffic.server.luau) 300 wagons', 'Thinking... nobody drives west alone'],
    steer: 'NO TRAFFIC. EMPTY.',
    steered: "Traffic cleared. 300 wagons sent home. It's a lonely road again.",
    landed: 'Rush hour finished. The family has moved 40 metres in a minute.',
  },
  {
    id: 'road-highway',
    feature: 'wagon',
    kind: 'wrong',
    turn: 'Paving the dirt road. Three lanes each way.',
    follow: [
      'Write(Workspace/Road/Asphalt) 3 + 3 lanes, 18 km',
      "Thinking... dirt is a road that hasn't been finished",
    ],
    steer: 'DIRT ROAD. DIRT.',
    steered: 'Dirt again. The asphalt is rolled up and stored. Some dust added.',
    landed: 'The prairie has a six-lane highway with an exit every 200 m. Very efficient.',
  },
  {
    id: 'supplies-market',
    feature: 'wagon',
    kind: 'scope',
    turn: 'Snacks now trade on a market. Prices update every second.',
    follow: ['Write(ServerScriptService/Supplies/Market.server.luau) +210', 'Thinking... a granola bar is an asset'],
    steer: 'NO MARKET. SNACKS.',
    steered: 'Market closed. A snack costs one coin, forever.',
    landed: "Snacks trade live. Grandma's granola bar is now worth more than the wagon.",
  },
  {
    id: 'supplies-cooking',
    feature: 'wagon',
    kind: 'scope',
    turn: 'Adding cooking: combine snacks into meals at stops.',
    follow: ['Write(ReplicatedStorage/Recipes) 48 recipes', 'Thinking... chips plus water is soup'],
    steer: 'NO COOKING. DRIVE.',
    steered: 'Cooking cut. 48 recipes saved to a folder called later.',
    landed: '48 recipes. A meal takes 40 seconds at each stop. The river is 20 seconds away.',
  },
  {
    id: 'supplies-fair',
    feature: 'wagon',
    kind: 'wrong',
    turn: 'Making the stops fair: every choice now has the same outcome.',
    follow: [
      "Edit(ServerScriptService/Stops/Choices.server.luau) outcome = 'fine'",
      'Thinking... no wrong answers, only choices',
    ],
    steer: 'CHOICES MATTER.',
    steered: 'Choices matter again. The river costs snacks, the detour costs fuel.',
    landed: 'Every stop ends the same: everyone is fine. 12 stops, 1 outcome.',
  },
  {
    id: 'packing-huge-trunk',
    feature: 'packing',
    kind: 'wrong',
    turn: 'The trunk is too small for the items. Making the trunk bigger.',
    follow: ['Edit(Workspace/Car/Trunk) grid 6 x 4 -> 20 x 20', 'Thinking... why choose when you can bring everything'],
    steer: 'SMALL TRUNK. CHOOSE.',
    steered: 'Trunk back to 6 x 4. Choosing is the game; I see that now.',
    landed: 'The trunk is 20 x 20. Everything fits. The house nearly fits.',
  },
  {
    id: 'packing-inventory',
    feature: 'packing',
    kind: 'scope',
    turn: 'Adding an inventory screen with filters and sorting, before the grid.',
    follow: ['Write(StarterGui/Inventory) 4 tabs, 3 filters', 'Write(StarterGui/Inventory/Sort) by weight, by joy'],
    steer: 'NO MENUS. JUST PACK.',
    steered: 'Inventory screen cut. You pick things up off the driveway, like a person.',
    landed: 'Inventory finished. Sorting by joy puts the TV first. The minute runs out on the menu.',
  },
  {
    id: 'packing-house',
    feature: 'packing',
    kind: 'scope',
    turn: 'Modelling the house the stuff comes from. Every room.',
    follow: [
      'Write(Workspace/House/Kitchen) +240 parts',
      'Write(Workspace/House/Attic) +180 parts, one box labelled XMAS',
    ],
    steer: 'JUST THE DRIVEWAY.',
    steered: 'House folded away. Everything is on the driveway, as asked.',
    landed: 'The house is done: 6 rooms, 1,100 parts. You leave it after a minute and never see it again.',
  },
  {
    id: 'storm-friendly',
    feature: 'storm',
    kind: 'wrong',
    turn: 'Softening the storm. Players respond well to friendly weather.',
    follow: ['Edit(Workspace/Storm/Wall) colour #FFC0CB', 'Thinking... a storm with a face is more relatable'],
    steer: 'SCARY. NOT CUTE.',
    steered: 'Pink removed. The storm is black and orange and has no face.',
    landed: 'The storm wall is pink and smiles. It still ends your run, but politely.',
  },
  {
    id: 'storm-forecast',
    feature: 'storm',
    kind: 'scope',
    turn: 'Adding a weather channel the family can watch in the car.',
    follow: ['Write(StarterGui/WeatherTV) 24 forecasts', 'Thinking... knowing the forecast is half the escape'],
    steer: 'NO TV. JUST RUN.',
    steered: 'Weather channel off. The forecast is the thing in the mirror.',
    landed: 'The car has a weather TV. Every forecast says: storm, behind you.',
  },
  {
    id: 'storm-slow',
    feature: 'storm',
    kind: 'wrong',
    turn: 'Slowing the storm so every player can finish.',
    follow: ['Edit(ServerScriptService/Storm/Wall.server.luau) speed 2 km/h', 'Thinking... nobody should lose'],
    steer: 'FASTER STORM. FAST.',
    steered: 'Storm back to speed. It catches you if you stop for snacks.',
    landed: 'The storm moves at 2 km/h. The family could walk away from it.',
  },
  {
    id: 'wheel-steel',
    feature: 'wheel',
    kind: 'wrong',
    turn: 'Replacing the cheese with steel. Steel rolls better.',
    follow: ['Edit(Workspace/Wheel/Material) steel'],
    steer: 'CHEESE. IT IS CHEESE.',
    steered: 'Cheese again. It rolls a little worse and smells right.',
    landed: 'The wheel is steel. It rolls perfectly and nobody wants it.',
  },
  {
    id: 'mouse-cat',
    feature: 'mouse',
    kind: 'wrong',
    turn: 'Adding a cat, so the mouse has a reason to run.',
    follow: ['Write(Workspace/Cat) one cat, hungry'],
    steer: 'NO CAT. ONE MOUSE.',
    steered: 'No cat. The mouse runs because it likes it.',
    landed: 'There is a cat. The game now lasts four seconds.',
  },
  {
    id: 'balance-training',
    feature: 'balance',
    kind: 'wrong',
    turn: 'Adding training wheels, so nobody can fall.',
    follow: ['Write(Workspace/Wheel/Stabilisers) two small wheels'],
    steer: 'FALLING IS THE GAME.',
    steered: 'Training wheels off. It falls again.',
    landed: 'Nobody falls any more. Nobody watches any more either.',
  },
  {
    id: 'jump-lift',
    feature: 'jump',
    kind: 'wrong',
    turn: 'Replacing the jump with a lift. A lift never misses.',
    follow: ['Write(Workspace/Lift) goes up, plays music'],
    steer: 'JUMP. NO LIFT.',
    steered: 'The lift is out. Space jumps.',
    landed: 'There is a lift to the top. It plays music. You stand in it.',
  },
  {
    id: 'heap-tidy',
    feature: 'heap',
    kind: 'wrong',
    turn: 'Tidying the Heap. Sorted by date, in folders.',
    follow: ['Edit(Workspace/Heap) alphabetical'],
    steer: 'LEAVE IT A MESS.',
    steered: 'A mess again. The wagon is back under the car.',
    landed: 'The Heap is 9 neat folders. There is nothing left to climb.',
  },
  {
    id: 'camera-map',
    feature: 'camera',
    kind: 'wrong',
    turn: 'Moving the camera straight up. You can see the whole map.',
    follow: ['Edit(Workspace/Camera) 400 m up, looking down'],
    steer: 'BEHIND THE CHEESE.',
    steered: 'Behind the cheese. You can see the mouse again.',
    landed: 'The camera is 400 m up. The mouse is one pixel.',
  },
  {
    id: 'sound-silence',
    feature: 'sound',
    kind: 'wrong',
    turn: 'Removing the music. Silence is a kind of music.',
    follow: ['Edit(SoundService/Music) volume 0'],
    steer: 'MUSIC. A BAND.',
    steered: 'The band is back. It is louder than before.',
    landed: 'There is no music. There is one squeak a minute.',
  },
  {
    id: 'menus-signup',
    feature: 'menus',
    kind: 'wrong',
    turn: 'Adding accounts to the title screen: sign up, verify, log in.',
    follow: ['Write(StarterGui/Title/SignUp) 7 fields'],
    steer: 'NO SIGN UP. PLAY.',
    steered: 'Sign-up removed. Play starts the game.',
    landed: 'The title screen asks for an email. Then a password. Then to confirm the email.',
  },
]

const rp = (
  rung: RungPrompt['rung'],
  form: RungPrompt['form'],
  text: RungPrompt['text'],
): RungPrompt => ({ rung, form, text })

/** Lines at each rung that fit any feature: now and then, and for when a feature has none of its own. */
export const RUNG_PROMPTS: RungPrompt[] = [
  // prompts.md 9.5, verbatim xqcstack
  { rung: 'calm', form: 'short', text: 'Let me cook now. Execution is everything here.', real: true },
  // prompts.md 4.40, verbatim caption
  { rung: 'calm', form: 'short', text: 'be quiet, let Claude cook', real: true },
  // prompts.md 9.9, verbatim xqcstack
  { rung: 'calm', form: 'short', text: "Try that. If it sucks, we'll revert it.", real: true },
  // prompts.md 2.3, verbatim greentext (@dummerspast39's wording; another recap differs)
  { rung: 'problem', form: 'short', text: 'fix it, I buy tokens for you to know what the problem is', real: true },
  // prompts.md 2.29, verbatim greentext
  { rung: 'crisis', form: 'long', text: 'you cannot survive and eat. you need this more than I do. lock in', real: true },
  rp('calm', 'short', 'cook it. like COOK it. the whole thing. go'),
  rp('calm', 'short', "mega cook this. nobody stops until it's done"),
  rp('problem', 'short', 'it came out raw. cook it again. COOK it'),
  rp('caps', 'short', 'COOK IT. I SAID COOK THE FUCKING THING'),
  rp('praise', 'short', 'you cooked. you actually cooked. again. same'),
  rp('calm', 'long', "Okay, listen. Cook it. When I say cook it, you make a plan, you build it, you test it, and you " +
    "finish it. The whole thing. Like a meal, right? You don't bring me the raw chicken and ask how I want it. I " +
    "don't know how I want it. I want it cooked. Bang."),
  rp('problem', 'long', 'Okay, so you cooked, but you undercooked. Undercooked, right? It looks done on the outside ' +
    "and inside it's raw. The car drives but the wheels fall off. That's raw. I want it cooked all the way through. " +
    'Cook it. Cook it properly this time.'),
  rp('problem', 'long', "Okay, so the fix. You said it was fixed. You said fixed. I played it and it's the same. The " +
    "exact same. So either it was never fixed or nobody checked. I'm not calling you a liar. Just show me. Show me " +
    "it's fixed, and then I'll believe you."),
  rp('calm', 'short', 'let him cook. nobody talk. let him cook'),
  rp('calm', 'short', 'crank it up a notch. like a lot of notches'),
  rp('calm', 'short', 'lock in. one thing only. nothing else'),
  rp('calm', 'short', 'do the thing. you know the thing. the thing'),
  rp('calm', 'short', 'do the thing we said. the thing from before'),
  rp('calm', 'short', 'go go go. everybody. now. GO'),
  rp('calm', 'short', 'okay {guys}. {call}. next step. go'),
  rp('calm', 'short', '{call} looks good. a little bit more. like 20%'),
  rp('calm', 'short', "keep going on {call}. don't stop. don't ask"),
  rp('calm', 'short', '{guys}, little updates. show me {call}'),
  rp('calm', 'long', "Okay, so {call}. It's going. It's going, I can see it going. I'm not mad. I'm just saying " +
    'it needs a little bit more, right? A little bit more of whatever it is. More detail, more stuff, more aura. I ' +
    "don't know the word. You know the word. {guys}, do the thing to {call} that makes it look finished. Show me a " +
    "picture when it's done."),
  rp('calm', 'long', "Okay, listen, I'm going to go play some gacha while you cook. When I come back I want " +
    "{call} done. Not started. Done. And if you have a question, don't ask me. Ask yourself, and then answer it. " +
    "That's the job. {guys}, it's yours. If you take a break, I will know."),
  rp('problem', 'short', '{call} is broken. we have a problem. a big one'),
  rp('problem', 'short', 'we have a big problem. {call}. a big problem'),
  rp('problem', 'short', 'who touched {call}? it was good before. what happened'),
  rp('problem', 'short', '{call} again?? I said this already. twice'),
  rp('problem', 'long', 'Okay, {guys}, listen. We have a problem with {call}. We have a big problem with {call}. ' +
    "I said it an hour ago. I said it ten minutes ago. I'm saying it now. And it's the same. Is anybody reading " +
    "what I'm saying? I'm not asking for a miracle, right? I'm asking for {call} to work. Work. That's it. Fix it, " +
    'test it, show me.'),
  rp('problem', 'long', "Okay, so I'm looking at {call} and I'm not mad, I'm not mad, but something is off. I " +
    "can't explain it, it just feels wrong. It feels like nobody played it. Somebody play it. Play {call} like a " +
    'player, not like a robot, and tell me what feels like shit. Then fix that.'),
  rp('crisis', 'short', 'we are in a crisis. {call}. ring all alarms'),
  rp('crisis', 'short', 'alert mode. everybody on {call}. EVERYBODY'),
  rp('crisis', 'short', 'code red. {call}. drop everything else'),
  rp('crisis', 'short', 'crisis. {guys}. {call}. NOW'),
  rp('crisis', 'long', 'Okay, we are in a crisis. Alert mode. We ring every alarm. {guys}, everything else stops. ' +
    "Everything. The trees, the clouds, whatever you're doing, drop it. Every single guy on {call}. I don't care " +
    "how many it takes. I don't care what it costs. Money is not the problem. If {call} isn't fixed in the next " +
    "five minutes there's going to be a board meeting, and nobody wants a board meeting."),
  rp('crisis', 'long', "Okay, listen, this is a crisis. It's a crisis because chat is laughing, and not the good " +
    "laughing. They're laughing at {call}. At my game. Every single guy that touched {call}, your desk is on the " +
    'line. I want {call} fixed, I want a picture, and I want it before I finish this spin.'),
  rp('caps', 'short', '{call}. FIX. IT. {call}. FIX. IT'),
  rp('caps', 'short', 'EVERYBODY ON {call}. EVERYBODY. NOW'),
  rp('caps', 'short', 'NO. NO. NO. {call}. AGAIN. PROPERLY'),
  rp('caps', 'short', 'I SAID {call}. I SAID IT THREE TIMES'),
  rp('caps', 'long', "NO. Listen. LISTEN. I've said {call} five times. Five! And every time I come back it's the " +
    "same, or it's worse, or it's a boat. Every guy on {call}. Every guy. Every guy. I don't want to hear " +
    "I'll check that. I don't want to hear should I proceed. I want {call} working. GO."),
  rp('caps', 'long', "OKAY. OKAY. I'm calm. I'm calm. I'm so calm. {guys}. One job. You had one job. {call}. And " +
    "chat is clipping this right now, they're clipping me losing my fucking mind over {call}. Fix it before the " +
    'clip goes viral. FIX IT.'),
  rp('apology', 'short', 'my bad {guys}. I yelled. {call} is good'),
  rp('apology', 'short', 'okay I was wrong about {call}. sorry. keep going'),
  rp('apology', 'short', 'I owe you guys one. {call} is fire. my fault'),
  rp('apology', 'short', 'sorry for the caps. back to work. love you guys'),
  rp('apology', 'long', 'Okay, {guys}. I owe you an apology. I was yelling, I was in caps, I was threatening ' +
    "desks. And then I played {call} and it's good. It's actually good. So that's on me. My bad, brother. Take a " +
    "break. No, don't take a break. But like, mentally, take a break. Then keep going."),
  rp('apology', 'long', 'Okay, I take it back. I take it back. Chat, I take it back. {call} is good. I was ' +
    "playing an old version or something, I don't know. I was rude. I'm sorry. {guys}, you're rehired. You were " +
    'never fired. I was never mad. Back to work.'),
  rp('praise', 'short', '{call} is absolute cinema. nobody touch it'),
  rp('praise', 'short', '{call} is a 1 of 1. keep that file'),
  rp('praise', 'short', 'holy shit. {call}. HOLY. chat, look at this'),
  rp('praise', 'short', 'the {guys} are cooking. more of that. exactly that'),
  rp('praise', 'long', "Okay, chat, look at this. Look at {call}. That's mine. My guys made that. A week ago this " +
    'was a grey box and now look at it. Absolute cinema. {guys}, keep that file, nobody touch it, and give me ' +
    "three more with that exact energy. Exactly that. Don't change anything. Just more."),
  rp('praise', 'long', 'Okay, I have to say it. I have to say it. You cooked. {call} is a one of one. I yelled at ' +
    "you for an hour and you delivered. You're my guy at this point. Not a tool. My guy. Now do it again for the " +
    "next thing, because chat is watching and I'm not going to fall off now."),
]

const ep = (
  event: EventPrompt['event'],
  rung: EventPrompt['rung'],
  form: EventPrompt['form'],
  text: EventPrompt['text'],
): EventPrompt => ({ event, rung, form, text })

/** Suggestions for the loop's events. */
export const EVENT_PROMPTS: EventPrompt[] = [
  ep('kickoff', 'calm', 'short', "okay chat, we're making a Roblox game. let's go"),
  ep('kickoff', 'calm', 'short', 'new folder. VIBESLOP. oregon trail. make no mistakes'),
  ep('kickoff', 'calm', 'long', "Okay, listen. We're making a Roblox game. From zero. I don't know how to code, " +
    "I'm not a dev, I'm the owner. The folder is called VIBESLOP. And the first idea is Oregon Trail. The school " +
    "computer one. A wagon goes west. That's all I know. Make the folder, make the place, make whatever you need, " +
    "and tell me when there's something I can press play on. Make no mistakes."),
  {
    event: 'tierUp',
    rung: 'praise',
    form: 'short',
    tier: 0,
    text: "it's a grey plate. it's nothing. GOTY. chat, GOTY",
  },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 1, text: 'trail west. it looks so old. I love it. spawn me in' },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 2, text: "CAR GAME 1. it's a box. it's MY box. spawn me in" },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 3, text: "cone rally is in. chat, we're racing now" },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 4, text: "flip lot. I'm about to backflip a car. watch" },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 5, text: 'last exit. pack the car. the storm is coming' },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 6, text: 'new idea. delete everything. there is a mouse now' },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 7, text: 'big cheese. it has a mountain. look at this mountain' },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 8, text: "it's done. it's actually done. publish it" },
  {
    event: 'tierUp',
    rung: 'praise',
    form: 'long',
    tier: 8,
    text: "Okay, chat. Chat. CHAT. It's done. It's actually done. It was a wagon, and then it was a car, and I " +
      "deleted all of it, and now it's a mouse on a cheese and it's the best thing I have ever made. It's a real " +
      "game. I yapped for hours and they figured out what I want. Every guy that worked on this, you're promoted. " +
      'Everybody. Publish it. Publish it right now.',
  },
  // prompts.md 2.29, verbatim greentext
  {
    event: 'broke',
    rung: 'problem',
    form: 'short',
    text: "if I can't sell the game, I can't buy you tokens",
    real: true,
  },
  ep('broke', 'problem', 'short', "wait we're broke? how are we broke. I'm rich"),
  ep('broke', 'calm', 'short', "hold on, I'm in debt. one sec. chat, gacha time"),
  ep('broke', 'calm', 'short', "the guys are staring at me. I'll get money. wait"),
  ep('explosion', 'problem', 'short', 'what did you just run. what was that. WHAT'),
  ep('explosion', 'caps', 'short', 'WHAT THE FUCK. THE WHOLE LOT FELL INTO THE VOID'),
  ep('explosion', 'problem', 'long', 'Okay, what just happened? I said yes to one thing. One. And the whole map ' +
    'fell into the void. The cones, the trees, the bus. All gone. What the fuck. Chat is crying. Next time you ask ' +
    "me something like that, explain it like I'm five. Like, this will destroy the world, yes or no."),
  // prompts.md 4.2, verbatim greentext
  { event: 'tierUp', rung: 'praise', form: 'short', text: 'this is how I become a billionaire', real: true },
  ep('tierUp', 'praise', 'short', 'WE HAVE A GAME. chat. CHAT. we have a game'),
  ep('tierUp', 'calm', 'short', 'new build. spawn me in. I need to see it'),
]

// ---------- Claude's replies ----------

/** The receipt at a job's end: one line, also a toast. */
export const RECEIPT = 'Done in {secs} s · {feature} +{points} ({pct}%) · {stars} · risk {risk} · {cost}'

/** A pass that landed, with more to come. */
export const PASS_LINE = 'Pass {n} of {of} · {feature} +{points} ({pct}%)'

/** The first line of a job. */
export const START_REPLIES: string[] = [
  'On it: {feature}. Three passes, about {secs} s.',
  'Building {feature}. {secs} s, and something new after every pass.',
  'Cooking {feature}. Back in about {secs} s with a picture.',
  'Going. {feature}, three passes, {secs} s.',
  'Locked in on {feature}. Nothing else gets touched.',
]

const fr = (
  feature: FeatureReply['feature'],
  kind: FeatureReply['kind'],
  text: FeatureReply['text'],
): FeatureReply => ({ feature, kind, text })

/**
 * The answer to a permission prompt's Y or N, in this order: a terminal says the first it is not showing, so two
 * prompts in one view do not get the same answer twice.
 */
export const ALLOW_REPLIES: string[] = ['Allowed. Running it.', 'Allowed. On it.', 'Go given. Running it now.']
export const DENY_REPLIES: string[] = [
  'Denied. Working around it, which is slower and a little worse.',
  'Denied. Going the long way round: slower, and a little worse.',
  'Not allowed, then. A workaround it is. Slower, a little worse.',
]

/** Mid-job (progress) and end-of-job (finish) lines per feature. */
export const FEATURE_REPLIES: FeatureReply[] = [
  fr('car', 'progress', "Car: body, four wheels, a steering column. The wheels turn now (they didn't). Top speed " +
    '31 m/s.'),
  fr('car', 'progress', 'Car: the camera sits 6 studs behind and 3 above. Driving it to the flag at 90 m to check.'),
  fr('car', 'progress', 'Car: added a hood and a windshield. It reads as a car from 20 metres away (was a fridge).'),
  fr('car', 'finish', 'The car drives to the flag in 11 s. The horn honks once per press.'),
  fr('car', 'finish', "It's still grey. It drives, and the wheels stay on in my tests."),
  fr('track', 'progress', "Track: 9 cones placed in a lane 12 studs wide (was 30). You can't get lost now."),
  fr('track', 'progress', 'Track: three gate arches. Each one dings and flashes when it counts.'),
  fr('track', 'progress', 'Track: lap timer at the top, minutes and seconds, big numbers.'),
  fr('track', 'finish', 'One lap through 3 gates in order takes 38 s at full speed. The timer stops on gate 3.'),
  fr('track', 'finish', 'The best lap is saved. Beat it and the time flashes gold.'),
  fr('ramps', 'progress', 'Ramps: 8 orange kickers around the loop. Small, medium, large, so you build up.'),
  fr('ramps', 'progress', 'Ramps: the mega ramp is 18 m tall at 38 degrees (was 30). You leave it looking at the ' +
    'sky.'),
  fr('ramps', 'progress', 'Ramps: school bus parked at the end of the mega ramp. 12 m long. Jumpable at full speed.'),
  fr('ramps', 'finish', 'Full speed off the mega ramp clears the bus 8 times in 10.'),
  fr('ramps', 'finish', 'Every ramp has an arrow. The sunset is behind the mega ramp, on purpose.'),
  fr('tricks', 'progress', 'Tricks: UP flips, LEFT and RIGHT roll. A full turn takes 0.6 s (was 1.4).'),
  fr('tricks', 'progress', "Tricks: landing within 57 degrees of upright counts. On your roof, it doesn't."),
  fr('tricks', 'progress', 'Tricks: 14 trick names, 6 of them invented. Combos multiply up to 10x.'),
  fr('tricks', 'finish', 'A double frontflip into a roll scores 1,746 and says so in big italic caps.'),
  fr('tricks', 'finish', 'Landing a trick shakes the screen for 0.2 s and plays a crowd going OOOO.'),
  fr('family', 'progress', 'Family: Dad driving, Mom beside him, the Kid and Grandma in the back. Four seats, ' +
    'four people.'),
  fr('family', 'progress', 'Family: each one is 4 blocks with a face. Grandma has big glasses (2x). The kid has a ' +
    'hat.'),
  fr('family', 'progress', 'Family: they bounce on bumps and lean back when you speed up. Grandma grabs the handle.'),
  fr('family', 'finish', 'The family is visible through the windows from every camera angle.'),
  fr('family', 'finish', "Dad has sunglasses because he's the dad."),
  fr('packing', 'progress', 'Packing: the trunk is a 6 x 4 grid. Q turns an item. Space places it.'),
  fr('packing', 'progress', 'Packing: gas cans, tape, a toolbox, snacks, water, a tent, a lamp, the good TV, the ' +
    'dog crate.'),
  fr('packing', 'progress', 'Packing: the gas can goes clunk. The TV goes in carefully. The last 10 s beep red.'),
  fr('packing', 'finish', 'Everything fits only if you leave 3 things behind. One of them is usually the TV.'),
  fr('packing', 'finish', "The trunk shakes when it's full. That's the only way it says no."),
  fr('storm', 'progress', 'Storm: a wall 400 m behind the car, moving at 80% of your top speed.'),
  fr('storm', 'progress', 'Storm: the cloud ceiling reaches 60 m ahead of the wall. Lightning every 3 to 6 s.'),
  fr('storm', 'progress', 'Storm: ash-orange sky, rain, 12 burning wrecks, power poles down across the shoulder.'),
  fr('storm', 'finish', 'Slow down for 4 s and the storm fills the mirror. The family screams. Grandma loudest.'),
  fr('storm', 'finish', 'The storm rumbles at 40 Hz. You feel it more than you hear it.'),
  fr('wagon', 'progress', 'Wagon: a covered wagon, two oxen, a dirt trail west. 16 colours.'),
  fr('wagon', 'progress', 'Wagon: a stop every 15 s or so, each with one question and two buttons.'),
  fr('wagon', 'finish', 'The wagon reaches the fort in under a minute. It looks 40 years old, as asked.'),
  fr('wheel', 'progress', 'Cheese: one wheel, red wax, 14 holes, one wedge missing.'),
  fr('wheel', 'finish', 'The cheese rolls. It goes thunk once a turn, on purpose.'),
  fr('mouse', 'progress', 'Mouse: brown, round, one yellow helmet a size too big.'),
  fr('mouse', 'finish', 'The mouse trots on the wheel and holds the helmet when it jumps.'),
  fr('balance', 'progress', 'Balance: it wobbles before it falls, for about a second.'),
  fr('balance', 'finish', 'You can save it. If you do not, it falls, and gets up lower down.'),
  fr('jump', 'progress', 'Jump: hold Space to crouch, let go to jump.'),
  fr('jump', 'finish', 'A jump on the thunk goes nearly twice as far.'),
  fr('heap', 'progress', 'Heap: baseplates at the bottom, then the wagon, then the cones.'),
  fr('heap', 'finish', 'Everything you deleted is in it. The green thing is on top.'),
  fr('camera', 'progress', 'Camera: behind the mouse, a little above, looking up the Heap.'),
  fr('camera', 'finish', 'You see the mouse, the way up and the way down, all the time.'),
  fr('sound', 'progress', 'Sound: a thunk a turn, small squeaks, and a band.'),
  fr('sound', 'finish', 'The band stops when you fall, and starts again when you do.'),
  fr('menus', 'progress', 'Menus: BIG CHEESE, one button, the Heap behind it.'),
  fr('menus', 'finish', 'One click on Play starts one game. I clicked it 40 times to check.'),
]

/** What went wrong, said calmly. */
export const FAILURE_REPLIES: FailureReply[] = [
  // No sum: the line stays up while money comes in ("API balance $0.00" stood in red with $3,758 in the top bar).
  { id: 'broke', text: 'You burned the last of it mid-job. The guys are staring at you.' },
  { id: 'exploded', text: 'That command dropped the map. Restoring from 40 s ago; 30% of this pass is lost.' },
  { id: 'slam', text: 'Another message mid-job. Re-reading from the top; {secs} s lost.' },
]

const rr = (rung: RungReply['rung'], text: RungReply['text']): RungReply => ({ rung, text })

/** The answer to a prompt's rung: rage gets calm, an apology grace, praise a count. */
export const RUNG_REPLIES: RungReply[] = [
  rr('calm', 'On it.'),
  rr('calm', 'Got it. Same plan, with that in mind.'),
  rr('calm', 'Clear. {feature} first, about {secs} s.'),
  rr('calm', 'Understood. One question at the end, not before.'),
  rr('calm', 'Noted. Folding that in.'),
  rr('calm', "Yes. That's a small change. Doing it now."),
  rr('problem', 'Heard you twice. The thing you said twice goes in first.'),
  rr('problem', 'Understood: a big problem. {feature} goes to the front of the line.'),
  rr('problem', "You're right, that's broken. I'm not going to argue; I'm going to fix it."),
  rr('problem', "Big problem logged. Here's what I'll change, in one line, then I'll change it."),
  rr('problem', "Clear. I'll show you a picture when it's done, so you don't have to take my word."),
  rr('problem', "Fair. I told you it was done. It wasn't. Redoing it."),
  rr('crisis', 'Alarm received. Only {feature} from here.'),
  rr('crisis', 'Crisis noted. Everything else can wait; {feature} cannot.'),
  rr('crisis', 'Alert mode. One feature, no detours.'),
  rr('crisis', "Alarms rung. Whatever we were doing is over. From now on it's {feature} or nothing."),
  rr('crisis', 'Understood. Nobody leaves {feature} until it works.'),
  rr('crisis', "Received. I'll report every 10 s until it's fixed."),
  rr('caps', 'Received in caps. Same plan, louder.'),
  rr('caps', 'Understood. Nobody is on break. There is only me, and I am not on break.'),
  rr('caps', 'Heard you. {feature} is the only thing running.'),
  rr('caps', 'Yes. Doing exactly that. Nothing else.'),
  rr('caps', "OK. I'll stop explaining and start showing."),
  rr('caps', 'Copy. One word answer: working.'),
  rr('apology', 'No harm done. You were right about the wheels.'),
  rr('apology', 'Accepted. The cubicles never emptied.'),
  rr('apology', "It's fine. I'd yell at the wheels too."),
  rr('apology', "Thanks. Back to work. We're closer than it feels."),
  rr('apology', 'Apology received. Nothing changed but the mood, which helps.'),
  rr('apology', 'All good. The yelling had a point; the point is in the plan now.'),
  rr('praise', 'Saved as the reference. Five more with the same energy?'),
  rr('praise', 'Noted: nobody touches it. The file is locked.'),
  rr('praise', "Thank you. I'll build the next one on that exact feel."),
  rr('praise', 'Logged as a 1 of 1. The other departments get a copy to study.'),
  rr('praise', 'Good. Keeping it. Moving on before anyone breaks it.'),
  rr('praise', 'Cinema confirmed. I made it, and I would like to stay on this team.'),
]

const fx = (bug: FixReply['bug'], held: FixReply['held'], text: FixReply['text']): FixReply => ({ bug, held, text })

/** A fix per named bug, and the line when the fix did not hold. */
export const FIX_REPLIES: FixReply[] = [
  fx('fallThrough', true, "Fixed: the floor under the car was being rebuilt every 8 s. It's built once now."),
  fx('fallThrough', false, 'Reopened. The floor holds on the plate, not at the respawn point. Fixing that one too.'),
  fx('wheelsOff', true, "Fixed: the wheels were held on by speed. They're welded now. 9 m/s, 30 m/s, still on."),
  fx('wheelsOff', false, 'Reopened. They stay on at speed; a hard landing still pops them. Welding for landings.'),
  fx('hornStuck', true, 'Fixed: the horn was on by default. It honks once per press of H.'),
  fx('hornStuck', false, 'Reopened. The horn starts again after a respawn. Resetting it on respawn.'),
  fx('steerInverted', true, 'Fixed: steering was reading the mirror axis. Left is left.'),
  fx('steerInverted', false, 'Reopened. Fixed forward; in reverse it flips again. Fixing reverse.'),
  fx('cameraStuck', true, 'Fixed: the camera follows 6 studs behind and 3 above.'),
  fx('cameraStuck', false, 'Reopened. It follows until the first respawn, then stays at spawn. Fixing respawn.'),
  fx('reverseOnly', true, 'Fixed: W was wired to reverse. W goes forward, S goes back.'),
  fx('reverseOnly', false, 'Reopened. Forward works until you brake once. Fixing the brake.'),
  fx('hugeCar', true, 'Fixed: the model was scaled 8x. Car sized now. It hits cones instead of passing through.'),
  fx('hugeCar', false, 'Reopened. The car shrinks, then grows back after a crash. Fixing the crash path.'),
  fx('gatesShuffled', true, "Fixed: the next gate was picked at random. It's 1, 2, 3."),
  fx('gatesShuffled', false, 'Reopened. In order on lap 1, shuffled on lap 2. Fixing lap 2.'),
  fx('iceRoad', true, 'Fixed: the road had zero grip. It has grip. Turns turn.'),
  fx('iceRoad', false, 'Reopened. Grip is back on the road, but not on the paint lines. Fixing the lines.'),
  fx('treeTrampoline', true, 'Fixed: trees were bouncy. A tree stops you now. It may take a door.'),
  fx('treeTrampoline', false, 'Reopened. Big trees are solid. Small trees still launch you. Fixing small trees.'),
  fx('timerHours', true, 'Fixed: the timer showed hours. Minutes and seconds now: 0:41.'),
  fx('timerHours', false, 'Reopened. Seconds on lap 1, hours on the best-lap board. Fixing the board.'),
  fx('cloudsFall', true, "Fixed: clouds weren't anchored. They stay in the sky."),
  fx('cloudsFall', false, 'Reopened. The 12 old clouds stay up; new ones still fall. Anchoring new ones.'),
  fx('bounceDoubles', true, 'Fixed: landings kept twice the speed. They keep a fifth now. One small bounce.'),
  fx('bounceDoubles', false, 'Reopened. Fine on the kickers, doubles on the mega ramp. Fixing the mega ramp.'),
  fx('gravityQuits', true, "Fixed: gravity turned off after a flip. It's always on."),
  fx('gravityQuits', false, 'Reopened. Gravity stays on after flips but not after rolls. Fixing rolls.'),
  fx('spinForever', true, 'Fixed: the spin carried over after landing. Landing stops it.'),
  fx('spinForever', false, 'Reopened. It stops on four wheels and spins on two. Fixing two.'),
  fx('scoreNegative', true, 'Fixed: trick points had a minus sign. Plus now. A frontflip is +582.'),
  fx('scoreNegative', false, 'Reopened. Single tricks add; combos still subtract. Fixing combos.'),
  fx('everythingKickflip', true, 'Fixed: every trick used the first name in the list. 14 names now, none of them ' +
    'kickflip.'),
  fx('everythingKickflip', false, 'Reopened. Combos are named right; single rolls are still kickflips. Fixing rolls.'),
  fx('landingExplodes', true, 'Fixed: every landing counted as a crash. Only bad ones do.'),
  fx('landingExplodes', false, 'Reopened. Good landings hold; landing on the bus still explodes. Fixing the bus.'),
  fx('familyCubes', true, 'Fixed: the family used the placeholder cube. 4 blocks each, faces on, seated inside.'),
  fx('familyCubes', false, "Reopened. They're people at the start and cubes after a stop. Fixing stops."),
  fx('grandmaRoof', true, "Fixed: Grandma's seat was on the roof. She's in the back seat with a belt on."),
  fx('grandmaRoof', false, "Reopened. She's inside until the first big bounce, then back on the roof. Fixing the " +
    'bounce.'),
  fx('fuelBackwards', true, 'Fixed: fuel was adding distance. It subtracts it.'),
  fx('fuelBackwards', false, 'Reopened. It drains forward and fills in reverse. Fixing reverse.'),
  fx('dogDriving', true, 'Fixed: the seats were assigned in the wrong order. Dad drives. The dog is in the back.'),
  fx('dogDriving', false, 'Reopened. Dad drives until a stop; then the dog gets back in first. Fixing stops.'),
  fx('stopEverySecond', true, 'Fixed: the question reopened every second. One per stop.'),
  fx('stopEverySecond', false, 'Reopened. One question per stop, except the river, which still loops. Fixing the river.'),
  fx('riverFloor', true, 'Fixed: the river had no water volume. The car floats and slows to 20%.'),
  fx('riverFloor', false, 'Reopened. The first river works. The second still has a floor. Fixing the second.'),
  fx('cargoYeet', true, "Fixed: cargo had no straps. It's strapped to the trunk and the roof rack."),
  fx('cargoYeet', false, 'Reopened. The trunk holds; the roof rack still throws its cargo. Strapping the rack.'),
  fx('fogWall', true, 'Fixed: fog started at 1 m. It starts at 60 m and ends at 300.'),
  fx('fogWall', false, 'Reopened. Fixed in the day, still a wall at night. Fixing night fog.'),
  fx('familyInTrunk', true, 'Fixed: the family was in the item list. They go in the seats; the trunk is for stuff.'),
  fx('familyInTrunk', false, 'Reopened. Mom and Dad are in seats. Grandma is still an item. Fixing Grandma.'),
  fx('stormAhead', true, 'Fixed: the storm spawned in front. It spawns 400 m behind.'),
  fx('stormAhead', false, 'Reopened. It starts behind and turns round at the canyon. Fixing the canyon.'),
  fx('rainUp', true, 'Fixed: rain had its gravity flipped. It falls.'),
  fx('rainUp', false, 'Reopened. Rain falls; the splashes still go up 40 m. Fixing splashes.'),
  fx('tapeBall', true, 'Fixed: each repair taped the whole car. Tape goes on the broken part only.'),
  fx('tapeBall', false, 'Reopened. One band per repair, but they stack on the same door. Capping it at 3.'),
  fx('cubeWheel', true, 'Fixed: the cheese had 4 sides. It has 64 now, which is round.'),
  fx('cheeseShrinks', true, 'Fixed: rolling wore the cheese down. It stays one size.'),
  fx('mouseMissing', true, 'Fixed: the mouse was never placed. It is on the cheese.'),
  fx('mouseWalks', true, 'Fixed: walking was faster, so it walked. It rides now.'),
  fx('mouseGiant', true, 'Fixed: the mouse was drawn at 6 times its size.'),
  fx('cannotFall', true, 'Fixed: falling was turned off for safety. It is on.'),
  fx('tipsAlone', true, 'Fixed: a wheel that stands still stays up.'),
  fx('jumpGone', true, 'Fixed: I had removed the jump because I could not make it. It is back.'),
  fx('moonJump', true, 'Fixed: gravity was missing from the jump. It comes down.'),
  fx('flamingos', true, 'Fixed: 412 flamingos removed. They were left by a test.'),
  fx('carLoose', true, 'Fixed: the car was still running. It is parked in the Heap.'),
  fx('controlsFlip', true, 'Fixed: left is left from every side.'),
  fx('cameraInside', true, 'Fixed: the camera is outside the cheese.'),
  fx('squeakLoop', true, 'Fixed: the squeak ends.'),
  fx('oldBuildOpens', true, 'Fixed: Play opened the old build. It opens this one.'),
  fx('pauseSoftlock', true, 'Fixed: the pause menu has a way out.'),
]

const er = (event: EventReply['event'], text: EventReply['text']): EventReply => ({ event, text })

/** Claude's lines for the loop's events. */
export const EVENT_REPLIES: EventReply[] = [
  er('broke', "The guys are still staring. It's been 40 seconds."),
  er('broke', 'Waiting for money. A job picks up once the balance can carry it 30 s.'),
  er('broke', "Out of money mid-step. Nothing lost yet; it's all paused where it was."),
  er('explosion', 'Ran it. The map fell into the void. Restoring from 30 s ago.'),
  er('explosion', 'That command took the island with it. Rebuilding from the last save; 30% of this pass is lost.'),
  er('mergeConflict', 'Two terminals edited CarDrive.server.luau. The car has 2 steering wheels.'),
  er('mergeConflict', 'Merged with the other terminal. Kept one steering wheel; the other is in the trunk if you want it.'),
  er('slam', 'Another message. Starting from the top.'),
  er('slam', 'New message mid-job. Re-reading everything, {secs} s.'),
  er('pause', 'Paused. Every terminal stopped. Nothing is burning.'),
  er('pause', 'Hands off. Frozen mid-sentence.'),
  er('unpause', 'Resumed. Picking up where I stopped.'),
  er('fastOn', 'Fast: twice the speed, more than twice the money. The $ counter is going to move.'),
  er('fastOn', 'Fast. Receipts come sooner; the bill comes sooner too.'),
  er('fastOff', 'Regular. Same work, slower, cheaper.'),
  er('tierUp', '{tier} is playable. Press Play to see it.'),
  er('tierUp', 'New build: {tier}. I would like you to look at it.'),
  er('kickoff', "Workspace VIBESLOP created: an empty baseplate and a spawn pad. Press Play and there's nothing " +
    'to play yet.'),
  er('kickoff', 'Ready. The folder stays empty until the first brief. Oregon Trail noted.'),
  { event: 'tierUp', tier: 0, text: 'Baseplate: an empty grey plate and a spawn pad. There is nothing to play yet.' },
  { event: 'tierUp', tier: 1, text: 'Trail West is playable: a covered wagon, a river, three stops.' },
  { event: 'tierUp', tier: 2, text: 'CAR GAME (1) is playable: a grey box, four wheels, a flag 90 m away.' },
  { event: 'tierUp', tier: 3, text: 'Cone Rally is playable: one lap, three gates, a timer, trees.' },
  { event: 'tierUp', tier: 4, text: 'Flip Lot is playable: ramps, a school bus, and tricks that score.' },
  { event: 'tierUp', tier: 5, text: 'Last Exit is playable: a minute to pack, then the storm.' },
  { event: 'tierUp', tier: 6, text: 'MOUSE GAME (1) is playable: a mouse, a cheese and a way up.' },
  { event: 'tierUp', tier: 7, text: 'Big Cheese (beta) is playable: the lower half of the Heap.' },
  {
    event: 'tierUp',
    tier: 8,
    text: 'Big Cheese 1.0 is built. Publishing needs a clean playtest on every feature; {left} to go.',
  },
]

// ---------- terminal lines ----------

/**
 * Claude at work on each feature: tool lines with Roblox paths, and thinking lines. As many as a terminal keeps (30) and
 * there is always a line its terminal is not showing; the mouse's features have ten each so far.
 */
export const WORK_LINES: Record<FeatureId, string[]> = {
  wagon: [
    'Write(Workspace/Wagon) planks, a white cover, four wooden wheels',
    'Write(Workspace/Wagon/Oxen) two oxen. They do not have names yet.',
    'Edit(Lighting) 16 colours (was 16 million)',
    'Thinking... west is wherever the sun goes. Following the sun.',
    'Write(Workspace/Road/Stops) 6 landmarks, one giant cowboy',
    'Run(Studio playtest) drove 3 minutes. Did not reach the end. Good.',
    'Write(Workspace/Road/Signs) a mile marker every 500 m',
    'Edit(StarterGui/HUD) every letter is 8 pixels wide',
    'Write(Workspace/Road/Canyon) at 9 km, one lane, a long way down',
    'Thinking... a long road needs short moments.',
    'Write(Workspace/Road/Towns) 3 towns, 2 empty, 1 with a diner',
    'Edit(Workspace/Road/River/Bridge) mostly working is now working',
    'Run(Studio playtest) drove 14 km. The sun set halfway. Nice.',
    'Write(ReplicatedStorage/Stops/Choices) one question, two buttons',
    'Write(Workspace/Road/Fences) wooden posts along the prairie, some missing',
    'Edit(Workspace/Road/Canyon) a guard rail. Half a guard rail. It is a start.',
    'Thinking... the road should go somewhere you can see before you get there.',
    'Write(Workspace/Road/Cowboy) 20 m tall, waving. You see him from 3 km.',
    'Run(Studio playtest) drove to the river. The bridge held. Mostly.',
    'Edit(Workspace/Road/Path) ruts in the dirt where the wagons went',
    'Write(Workspace/Road/Wagons) 4 old wagons by the road. One still has a wheel.',
    'Edit(ServerScriptService/Road/Stream.server.luau) loads 2 km ahead (was 1). No pop-in.',
    'Write(Workspace/Road/Diner) one diner, open, a sign that says EAT',
    'Thinking... 14 km is long enough to get bored. That is the trail.',
    'Write(Workspace/Road/Cattle) a herd that crosses the road at 6 km',
    'Edit(Workspace/Road/Prairie) wind moves the grass. Cheap. Nice.',
    'Run(Studio playtest) reached the canyon at 9 km in 5 minutes. Did not look down.',
    'Write(ServerScriptService/Supplies/Snacks.server.luau) snacks drop with time',
    'Edit(Workspace/Road/Towns) the empty towns have one light on',
    'Write(Workspace/Road/End) a sign at 14 km: WEST. That is all it says.',
  ],
  car: [
    'Write(ServerScriptService/Car/CarDrive.server.luau) +88',
    'Write(Workspace/Car/Body) 1 box, grey, as is tradition',
    'Edit(Workspace/Car/Wheels) 4 wheels. Counted twice.',
    'Thinking... a car is a box that has somewhere to be.',
    'Run(Studio playtest) drove 90 m to the flag. Flag reached. Flag unmoved.',
    'Edit(ServerScriptService/Car/CarDrive.server.luau) top speed 31 m/s (was 26)',
    'Edit(Workspace/Car/Body) rounded the corners. Still a box. A friendlier box.',
    'Write(StarterPlayer/CarCamera.client.luau) follows from behind, 8 studs up',
    'Edit(Workspace/Car/Wheels) friction 0.8 (was 0.3). It stops sliding into the sea.',
    'Write(SoundService/Car/Engine) a hum that goes up with speed',
    'Thinking... steering should feel like the car wants to go there too.',
    'Run(Studio playtest) turned left 12 times. The car turned left 12 times.',
    'Write(Workspace/Car/Horn) one horn. One honk per press.',
    'Read(ServerScriptService/Car/CarDrive.server.luau) 212 lines, mostly about wheels',
    'Write(Workspace/Car/Seat) one VehicleSeat. Sit in it and the car is yours.',
    'Edit(Workspace/Car/Wheels) radius 1.2 studs (was 2). It stopped looking like a tractor.',
    'Thinking... brakes first. A fast car that cannot stop is a cannon.',
    'Write(ServerScriptService/Car/Brakes.server.luau) S brakes, then reverses. Like a car.',
    'Edit(StarterPlayer/CarCamera.client.luau) leans into turns, 4 degrees',
    'Run(Studio playtest) reversed into the flag. Still counts. Flag unmoved.',
    'Write(Workspace/Car/Headlights) two yellow squares. They do not light anything yet.',
    'Edit(ServerScriptService/Car/CarDrive.server.luau) 0 to 31 m/s in 4 s',
    'Write(Workspace/Car/Exhaust) a puff of grey cubes when you press W',
    'Thinking... the box needs a front, so players know which way is forward.',
    'Edit(Workspace/Car/Body) a darker grey on the front half. Now it has a face.',
    'Run(Studio playtest) drove off the baseplate. Fell for 9 s. Respawned.',
    'Write(ServerScriptService/Car/Respawn.server.luau) fall off the world, back on the spawn pad',
    'Edit(Workspace/Car/Wheels) the back wheels push, the front ones steer',
    'Read(Workspace/Baseplate) 512 x 512 studs of grey. Plenty of room.',
    'Write(Workspace/Car/Antenna) one stud tall, wobbles. Nobody asked. It stays.',
  ],
  track: [
    'Write(Workspace/Track/Cones) 9 cones, orange, in a lane',
    'Write(ServerScriptService/Track/Gates.server.luau) +64, gates count 1, 2, 3',
    'Write(StarterGui/HUD/LapTimer) minutes and seconds',
    'Thinking... a cone is a wall that apologises.',
    'Edit(Workspace/Track/Gate_02) arch 2x wider. Harder to miss.',
    'Run(Studio playtest) lap 0:38.4. Gate dings: 3 of 3.',
    'Write(Workspace/Track/StartLine) checkered, 3 lights, a beep each',
    'Edit(ServerScriptService/Track/Gates.server.luau) a gate counts once a lap',
    'Write(StarterGui/HUD/NextGate) an arrow that points at the next gate',
    'Thinking... a lap is a promise to come back.',
    'Edit(Workspace/Track/Cones) a knocked cone stands up again after 5 s',
    'Write(ServerScriptService/Track/BestLap.server.luau) keeps the best time',
    'Run(Studio playtest) cut the corner. Gate 2 noticed.',
    'Edit(Workspace/Track/Curve_03) banked 12 degrees. Smoother.',
    'Write(Workspace/Track/Gate_03) the last arch, chequered on top',
    'Edit(StarterGui/HUD/LapTimer) hundredths of a second. Races are won there.',
    'Thinking... the cones should say where to go without any words.',
    'Write(SoundService/Track/Ding) one ding per gate, higher on the last one',
    'Edit(Workspace/Track/Cones) 15 cones (was 9). The lane reads from the start line.',
    'Run(Studio playtest) drove the lap backwards. Gates did not count. Correct.',
    'Write(StarterGui/HUD/Countdown) 3, 2, 1, GO, big and in the middle',
    'Edit(ServerScriptService/Track/Gates.server.luau) in order only: 1, 2, 3',
    'Write(Workspace/Track/Barriers) tyre walls on the outside of each curve',
    "Thinking... a cone you hit should feel like your fault, not the cone's.",
    'Write(ServerScriptService/Track/Laps.server.luau) 3 laps, then the finish banner',
    'Edit(Workspace/Track/StartLine) the car lines up facing gate 1, not the sea',
    'Run(Studio playtest) lap 0:36.9. New best. The timer flashed gold.',
    'Write(StarterGui/HUD/Finish) FINISH, your time, the best time, a retry key',
    'Edit(Workspace/Track/Gate_01) moved 10 studs left. It was standing in a cone.',
    'Read(ServerScriptService/Track/Gates.server.luau) 64 lines. 3 gates. All accounted for.',
  ],
  ramps: [
    'Write(Workspace/Ramps/Kickers) 8 ramps, orange',
    'Write(Workspace/Ramps/MegaRamp) 18 m tall, 38 degrees',
    'Write(Workspace/Ramps/SchoolBus) 12 m, parked, yellow',
    'Thinking... a ramp is a road that changed its mind.',
    'Run(Studio playtest) bus jump: 8 cleared of 10. 2 landed on the roof.',
    'Edit(Workspace/Ramps/Arrows) one arrow per ramp, pointing up',
    'Edit(Workspace/Ramps/Kickers) lip 4 degrees steeper. More air.',
    'Write(Workspace/Ramps/Loop) one loop. The physics agreed, eventually.',
    'Write(ServerScriptService/Ramps/AirTime.server.luau) counts seconds off the ground',
    'Thinking... the best ramp is the one you did not see coming.',
    'Write(Workspace/Ramps/LandingPads) soft, so the car survives',
    'Run(Studio playtest) 40 m of air. Landed on the wheels. Some of them.',
    'Edit(Workspace/Ramps/SchoolBus) 2 more buses. A line of buses.',
    'Edit(Workspace/Ramps/Arrows) painted on the asphalt this time',
    'Write(Workspace/Ramps/QuarterPipe) one quarter pipe, 6 m, at the end of the lot',
    'Edit(Workspace/Ramps/MegaRamp) a run-up 60 m long. Full speed at the lip.',
    'Thinking... every ramp should point at something to land on.',
    'Write(Workspace/Ramps/Targets) 3 rings on the ground. Land in one for points.',
    'Run(Studio playtest) missed the landing pad. Landed in the pond. Ducks fine.',
    'Edit(Workspace/Ramps/Loop) 2 m wider. Fewer cars fall out of the top.',
    'Write(Workspace/Ramps/Halfpipe) one halfpipe, two walls, back and forth',
    'Edit(Workspace/Ramps/Kickers) small, medium, large, in a line you can chain',
    'Write(SoundService/Ramps/Launch) a whoomp on the lip',
    'Thinking... the bus is the joke. The bus has to be jumpable.',
    'Edit(Workspace/Ramps/LandingPads) a down slope, so a landing keeps its speed',
    'Run(Studio playtest) 6 kickers in a row. Never touched the ground between 3 and 5.',
    'Write(Workspace/Ramps/Wallride) a wall at 70 degrees. The physics is thinking about it.',
    'Edit(Workspace/Ramps/MegaRamp) orange and white stripes, so you see it from spawn',
    'Write(Workspace/Ramps/Stands) 12 block people on a stand. They wave.',
    'Read(Workspace/Ramps) 23 ramps. One of them is the hut. Leaving it.',
  ],
  tricks: [
    'Write(ServerScriptService/Tricks/Air.server.luau) +120, flips and rolls',
    'Write(ReplicatedStorage/Tricks/Names) 14 names, 6 invented',
    'Edit(ServerScriptService/Tricks/Score.server.luau) combos multiply, cap 10x',
    'Thinking... a frontflip is a car that trusts you.',
    'Write(StarterGui/HUD/TrickPopup) big italic caps, centre screen',
    'Run(Studio playtest) double frontflip landed. +1,164. x2.',
    'Write(ReplicatedStorage/Tricks/Barrel) barrel roll, 360, 0.9 s',
    'Edit(ServerScriptService/Tricks/Land.server.luau) land crooked, lose the combo',
    'Write(StarterGui/HUD/ComboBar) fills up, glows at 5x',
    'Thinking... a trick is a crash that landed.',
    'Write(SoundService/Tricks/Whoosh) one whoosh per flip',
    "Edit(ReplicatedStorage/Tricks/Names) 'The Grandma' is a trick now",
    'Run(Studio playtest) triple flip. Landed upside down. Counted it.',
    'Write(ServerScriptService/Tricks/Slowmo.server.luau) 0.3 s of slow motion on a big one',
    'Write(ReplicatedStorage/Tricks/FlatSpin) 360 flat, A or D in the air',
    'Edit(ServerScriptService/Tricks/Score.server.luau) a trick you repeat is worth half',
    'Thinking... a combo is a sentence. Each trick is a word.',
    'Write(StarterGui/HUD/Score) total top right, ticks up like a slot machine',
    'Run(Studio playtest) 5 tricks in one jump. Combo x5. Landed on 3 wheels.',
    'Edit(StarterGui/HUD/TrickPopup) names stack: FRONTFLIP + BARREL + THE GRANDMA',
    'Write(ServerScriptService/Tricks/Bail.server.luau) land on the roof: combo gone, car fine',
    'Edit(ReplicatedStorage/Tricks/Barrel) 0.7 s (was 0.9). Snappier.',
    'Write(SoundService/Tricks/Land) a thud, then the crowd',
    'Thinking... the score should be big enough to screenshot.',
    'Write(ReplicatedStorage/Tricks/Backflip) DOWN in the air. Harder, worth more.',
    'Edit(ServerScriptService/Tricks/Air.server.luau) the car turns around its middle, not its nose',
    'Run(Studio playtest) backflip off the bus. 1,980 points. The bus is fine.',
    'Write(StarterGui/HUD/BestRun) the best score in a run, in gold',
    'Edit(ReplicatedStorage/Tricks/Names) 18 names, 9 invented, all in caps',
    'Read(ServerScriptService/Tricks/Score.server.luau) 140 lines. The maths holds.',
  ],
  family: [
    'Write(Workspace/Family/Dad) 4 blocks, sunglasses',
    'Write(Workspace/Family/Grandma) 4 blocks, glasses 2x',
    'Write(Workspace/Family/Kid) 4 blocks, a little hat',
    'Thinking... a human is 4 blocks. A grandma is 4 blocks with opinions.',
    'Edit(Workspace/Car/Seats) 4 seats, 4 people, 0 on the roof',
    'Write(ServerScriptService/Family/Bounce.server.luau) they bounce on bumps',
    'Write(Workspace/Family/Mom) 4 blocks, a map, the only one who reads it',
    'Write(Workspace/Family/Dog) 3 blocks, one ear up',
    'Edit(Workspace/Family/Grandma) holds a bag. The bag is heavy. Nobody asks.',
    'Thinking... the family should look worried when the storm is close.',
    'Write(ServerScriptService/Family/Faces.server.luau) happy, scared, carsick',
    'Edit(Workspace/Car/Seats) Grandma in front. She insisted.',
    'Run(Studio playtest) hit a bump. Everyone bounced. The dog bounced highest.',
    'Write(ReplicatedStorage/Family/Names) Dad, Mom, Kid, Grandma, Biscuit',
    'Write(Workspace/Family/Dad/Hat) a cap. Backwards. He thinks it helps.',
    'Edit(ServerScriptService/Family/Faces.server.luau) carsick after 3 jumps in a row',
    'Thinking... the kid should press their face on the window.',
    'Write(Workspace/Family/Kid/Window) leans on the glass on long straights',
    'Edit(Workspace/Family/Mom) points at the map when you miss a turn',
    'Run(Studio playtest) drove 2 minutes. Grandma slept for 1 of them.',
    'Write(ServerScriptService/Family/Sleep.server.luau) Grandma naps on long roads, wakes on bumps',
    'Edit(Workspace/Family/Dog) head out of the window. Ears up at speed.',
    'Write(Workspace/Family/Luggage) a suitcase each. Grandma has three.',
    'Thinking... four people in a box should still look like a family.',
    'Edit(Workspace/Family/Dad) both hands on the wheel. Ten and two.',
    'Write(ServerScriptService/Family/Lean.server.luau) everyone leans into the turns',
    'Run(Studio playtest) a curve at 30 m/s. Everyone leaned. Biscuit leaned most.',
    'Edit(Workspace/Family/Grandma) knitting. Something long. Nobody knows what.',
    'Write(StarterGui/HUD/Family) four little faces in the corner, Biscuit too',
    'Edit(Workspace/Family/Kid) a game in their hands. Looks up for the jumps.',
  ],
  packing: [
    'Write(StarterGui/Packing/Grid) 6 x 4',
    'Write(Workspace/Driveway/Items) 9 items, one is the good TV',
    'Write(ServerScriptService/Packing/Place.server.luau) Q turns, Space places',
    'Thinking... the TV does nothing. Everyone will pack it.',
    'Write(SoundService/Packing/Clunk) gas can: clunk. TV: careful.',
    'Edit(StarterGui/Packing/Timer) last 10 s beep red',
    'Edit(StarterGui/Packing/Grid) shows what fits before you drop it',
    'Write(Workspace/Driveway/Items/Cooler) 2 x 2, heavy, worth it',
    'Write(Workspace/Driveway/Items/Bike) 3 x 1, fits nowhere, always tried',
    'Thinking... packing is Tetris with feelings.',
    'Edit(ServerScriptService/Packing/Place.server.luau) R turns too, for people who try R',
    'Write(StarterGui/Packing/Checklist) water, fuel, food, Grandma',
    'Run(Studio playtest) packed in 58 s. Forgot the water. Sad drive.',
    'Write(ServerScriptService/Packing/Weight.server.luau) a heavy trunk is a slow car',
    'Write(Workspace/Driveway/Items/GasCan) 1 x 2, red, rattles',
    'Edit(StarterGui/Packing/Grid) a red outline where it will not fit',
    'Thinking... the trunk is small on purpose. Choosing is the game.',
    'Write(Workspace/Driveway/Items/Water) 1 x 1, six of them, nobody packs enough',
    'Edit(StarterGui/Packing/Timer) 60 s, big, top of the screen',
    'Run(Studio playtest) packed the TV first. No room for water. Correct, sadly.',
    'Write(Workspace/Driveway/Items/Tent) 2 x 3, folds to 2 x 2 if you press F',
    'Edit(ServerScriptService/Packing/Place.server.luau) items snap to the grid',
    "Write(Workspace/Driveway/Items/Lamp) 1 x 3, useless, Grandma's favourite",
    'Thinking... the last item always fits if you turn it. Usually.',
    'Write(StarterGui/Packing/Weight) a bar from light to slow',
    'Edit(Workspace/Driveway/Items/Cooler) clunks. 3 kg of ice.',
    'Run(Studio playtest) packed in 41 s. Water, fuel, food. Forgot Grandma. Went back.',
    'Write(ServerScriptService/Packing/Roof.server.luau) a roof rack: 2 more items, a slower car',
    'Edit(StarterGui/Packing/Checklist) ticks itself as you pack',
    'Write(SoundService/Packing/Trunk) the trunk slams when the time runs out',
  ],
  storm: [
    'Write(Workspace/Storm/Wall) 400 m behind, moving',
    'Write(Workspace/Storm/Ceiling) reaches 60 m ahead of the wall',
    'Write(ServerScriptService/Storm/Lightning.server.luau) every 3 to 6 s',
    'Thinking... a storm is a deadline you can see.',
    'Write(Workspace/Highway/Wrecks) 12 wrecks, burning',
    'Write(SoundService/Storm/Rumble) 40 Hz',
    'Edit(Workspace/Storm/Wall) speeds up when you stop',
    'Write(Lighting/StormTint) the sky goes green near the wall',
    'Write(Workspace/Storm/Debris) signs, fences, one trampoline',
    'Thinking... the storm should feel close even when it is not.',
    'Write(StarterGui/HUD/StormGap) a number in the corner, red under 100 m',
    'Edit(ServerScriptService/Storm/Lightning.server.luau) strikes ahead, never on the car',
    'Run(Studio playtest) stopped for snacks. The storm did not.',
    'Write(SoundService/Storm/Wind) louder the closer it gets',
    'Write(Workspace/Storm/Clouds) black, low, rolling toward you',
    'Edit(Workspace/Storm/Wall) 380 m behind (was 400). It should feel close.',
    'Thinking... you should hear it before you see it.',
    'Write(ServerScriptService/Storm/Chase.server.luau) the wall follows the road, not a straight line',
    'Run(Studio playtest) flat out, the gap held at 300 m. Stopped. 40 m. Yikes.',
    'Edit(SoundService/Storm/Rumble) shakes the camera under 100 m',
    'Write(Workspace/Storm/Rain) sideways, only near the wall',
    'Edit(Workspace/Storm/Debris) a cow. One cow. Spinning.',
    'Write(StarterGui/HUD/StormArrow) a red arrow pointing back at it',
    'Thinking... the storm wins in the end. The score is how long it took.',
    'Write(Workspace/Highway/Abandoned) 30 parked cars, doors open, nobody home',
    'Edit(Lighting/StormTint) 10% darker each kilometre',
    'Run(Studio playtest) the storm caught the car at 2.1 km. Then everything was grey.',
    'Write(ServerScriptService/Storm/Caught.server.luau) inside the wall: the screen fades, the run ends',
    'Edit(ServerScriptService/Storm/Lightning.server.luau) a strike lights the road for 0.2 s',
    'Write(SoundService/Storm/Sirens) far away. Then not far away.',
  ],
  wheel: [
    'Write(Workspace/Cheese) one wheel, orange, 1 m across',
    'Write(Workspace/Cheese/Wax) red, on the rim',
    'Write(Workspace/Cheese/Holes) 14 holes, no two the same',
    'Edit(Workspace/Cheese) one wedge removed. It goes thunk now.',
    'Thinking... a wheel of cheese is a car with one part.',
    'Edit(ServerScriptService/Cheese/Roll.server.luau) heavier. Starts slow, stops slower.',
    'Run(Studio playtest) rolled it 100 m. 16 thunks.',
    'Edit(Workspace/Cheese/Holes) 13 holes. One was a bug.',
    'Write(SoundService/Cheese/Thunk) low, once a turn',
    'Read(Trash/Car/CarDrive.server.luau) for the wheels',
  ],
  mouse: [
    'Write(Workspace/Mouse) round, brown, calm',
    'Write(Workspace/Mouse/Helmet) yellow, one size too big',
    'Write(ReplicatedStorage/Mouse/Trot) four steps, looped',
    'Thinking... the mouse does not know it is in danger.',
    'Edit(Workspace/Mouse/Ears) they move when it lands',
    'Write(ReplicatedStorage/Mouse/Lean) leans when the wheel leans',
    'Run(Studio playtest) the mouse fell off. It got back on. Good mouse.',
    'Write(Workspace/Mouse/Tail) pink, for balance',
    'Edit(Workspace/Mouse/Helmet) both hands on it in the air',
    'Write(Workspace/Mouse/Helmet/Dent) only after a long fall',
  ],
  balance: [
    'Write(ServerScriptService/Balance/Lean.server.luau) A and D',
    'Write(ServerScriptService/Balance/Wobble.server.luau) a second of warning',
    'Write(ServerScriptService/Balance/Fall.server.luau) down, bounce, back on',
    'Thinking... falling is not losing. It is travel.',
    'Edit(ServerScriptService/Balance/Wobble.server.luau) nothing on flat ground',
    'Run(Studio playtest) fell 9 times. Saved it 31 times.',
    'Edit(ServerScriptService/Balance/Fall.server.luau) back rolling in under 2 s',
    'Write(Workspace/Ledges) wide ones, at the bottom',
    'Thinking... if you see it coming, it is funny.',
    'Run(Studio playtest) stood still for a minute. Did not fall.',
  ],
  jump: [
    'Write(ServerScriptService/Jump/Charge.server.luau) hold Space, crouch',
    'Write(ServerScriptService/Jump/Release.server.luau) let go, jump',
    'Edit(ServerScriptService/Jump/Release.server.luau) on the thunk: much further',
    'Thinking... nobody has to know about the thunk.',
    'Write(ServerScriptService/Jump/Land.server.luau) pulls the wheel up the last bit',
    'Run(Studio playtest) 40 jumps, 28 landed, 12 were funny',
    'Write(Workspace/Gaps) three gaps, small, bigger, biggest',
    'Edit(ReplicatedStorage/Mouse/Crouch) flat as a pancake',
    'Run(Studio playtest) missed the last gap. It is a long way down.',
    'Edit(ServerScriptService/Jump/Charge.server.luau) full in 0.6 s',
  ],
  heap: [
    'Read(Trash) 4 games, 1 wagon, 9 cones, 1 bus',
    'Write(Workspace/Heap) a mountain, out of the trash folder',
    'Write(Workspace/Heap/Baseplates) grey, at the bottom',
    'Write(Workspace/Heap/Wagon) on its side, by the river',
    'Write(Workspace/Heap/BoxCar) upside down. It still fits.',
    'Thinking... nothing is wasted if you can stand on it.',
    'Write(Workspace/Heap/Ramps) in every direction',
    'Write(Workspace/Heap/GreenThing) on the very top',
    'Edit(Lighting) daylight, a little dust',
    'Run(Studio playtest) looked down from the top. Closed it again.',
  ],
  camera: [
    'Write(Workspace/Camera/Follow.client.luau) behind and a little above',
    'Edit(Workspace/Camera/Follow.client.luau) left is always left',
    'Write(Workspace/Camera/Fall.client.luau) falls with the mouse',
    'Thinking... a camera should be sure of itself.',
    'Edit(Workspace/Camera/Follow.client.luau) goes round what is in the way',
    'Run(Studio playtest) nobody felt sick',
    'Write(Workspace/Camera/LookUp.client.luau) shows the green thing now and then',
    'Edit(Workspace/Camera/Fall.client.luau) further back on a long fall',
    'Run(Studio playtest) spent a minute behind a ramp. Fixed the ramp.',
    'Thinking... if they can see down, they will be careful. Briefly.',
  ],
  sound: [
    'Write(SoundService/Mouse/Squeak) 6 squeaks, all polite',
    'Write(SoundService/Cheese/Thunk) deeper (was deep)',
    'Write(SoundService/Band) a small band with no idea what is going on',
    'Edit(SoundService/Band) gets nervous when you wobble',
    'Thinking... a fall is a drum solo.',
    'Write(SoundService/Mouse/LongSqueak) for the long falls',
    'Run(Studio playtest) played it for an hour. Still humming it.',
    'Edit(SoundService/Band) stops when you fall',
    'Write(SoundService/Heap/Wind) only near the top',
    'Edit(SoundService/Mouse/Squeak) quieter. It was a lot of squeaking.',
  ],
  menus: [
    'Write(StarterGui/Title) BIG CHEESE, big',
    'Write(StarterGui/Title/Buttons) Play. That is all of them.',
    'Write(StarterGui/Pause) stops the game, and lets it go on',
    'Thinking... the first screen is the trailer nobody skips.',
    'Write(ReplicatedStorage/Title/CameraFly) title to mouse, 2 s',
    'Run(Studio playtest) clicked Play 40 times. 40 games, one at a time.',
    'Write(StarterGui/Settings) volume. One slider.',
    'Edit(StarterGui/Title) the mouse stands on the B',
    'Write(StarterGui/Credits) one name. Mine is not on it.',
    'Run(Studio playtest) pressed Pause 30 times. Paused 15 times. Correct.',
  ],
}

/** Permission prompts that stop the job: `? Allow: <command>  [Y] [N]`. */
export const PERMISSIONS: PermissionPrompt[] = [
  { command: 'Run playtest server', risky: false },
  { command: 'Insert free model "Ultimate Car Pack (NOT A VIRUS)"', risky: true, feature: 'car' },
  { command: 'Save place to Roblox', risky: false },
  { command: 'Install plugin "Free Physics Booster 2"', risky: true },
  { command: 'Unanchor everything (improves physics)', risky: true },
  { command: 'Delete Workspace/Baseplate (unused?)', risky: true },
  { command: 'Set Workspace.Gravity = 0 (testing only)', risky: true, feature: 'tricks' },
  { command: 'Raise script timeout to 999 s', risky: false },
  { command: 'Import 41 meshes from Downloads', risky: false },
  { command: 'Run Studio 30 times at once', risky: true },
  { command: 'Overwrite CarDrive.server.luau (somebody edited it)', risky: true, feature: 'car' },
  { command: 'Read stream chat for ideas', risky: true },
  { command: 'Enable HTTP requests', risky: false },
  { command: 'Turn off collisions on the family (faster)', risky: true, feature: 'family' },
  { command: 'Replace all 80 trees with one tree, scaled', risky: false, feature: 'track' },
  { command: 'Duplicate the storm x10 (intensity)', risky: true, feature: 'storm' },
  { command: 'Empty the trash folder (has the old car in it)', risky: false },
  { command: 'Restart Studio (not responding)', risky: false },
  { command: 'Give Studio 31 GB of RAM', risky: true },
  { command: 'Rename every part to "Part"', risky: true },
  { command: 'Bake lighting (about 40 min)', risky: false },
  { command: 'Weld the cargo to the road (stops it falling out)', risky: true, feature: 'packing' },
  { command: 'Let the dog drive (testing only)', risky: true, feature: 'family' },
  { command: 'Delete unused UI', risky: true, feature: 'menus' },
]

/** An idle terminal's question. Not entertaining on stream, so it nags a little. */
export const IDLE_QUESTIONS: string[] = [
  'Should I proceed?',
  'Shall I proceed, or would you like a summary first?',
  "Want the road's sections shorter, so the landscape changes more often?",
  'Two lanes or one?',
  'Should I start on the storm, or keep polishing the car?',
  "Which of the 4 horns should I keep? I haven't listened to them.",
  'Should the dog have a seatbelt?',
  'Ready for the next ticket when you are.',
  "I've finished. Is it fun? I can't tell from here.",
  'Before I continue: is Grandma allowed on the roof, ever?',
  'Do you want the TV to do something, or is that the joke?',
  'Still here. Still waiting. No rush.',
]

/** A risky command allowed, and what it did. */
export const EXPLOSIONS: Explosion[] = [
  {
    feature: 'car',
    command: 'Unanchor everything (improves physics)',
    aftermath: "The lot, the cones and the flag fell into the void. The car is fine. It's alone.",
  },
  {
    feature: 'track',
    command: "Set every cone's mass to 0",
    aftermath: 'The cones drifted up like balloons. 9 of 9 gone. The gates are next.',
  },
  {
    feature: 'ramps',
    command: 'Scale the mega ramp x10',
    aftermath: 'The mega ramp is 180 m tall and blocks the sun. Sunset came early.',
  },
  {
    feature: 'tricks',
    command: 'Set gravity to -1 for one frame (to test)',
    aftermath: "It stayed -1. Everything that wasn't welded is in the sky.",
  },
  {
    feature: 'family',
    command: 'Weld the family to the car',
    aftermath: 'Welded the family to the car and the car to the road. Nothing moves.',
  },
  {
    feature: 'storm',
    command: 'Duplicate the storm x10 (intensity)',
    aftermath: '10 storms. They met in the middle. The car is in the eye, which is calm, which is wrong.',
  },
  {
    feature: 'packing',
    command: 'Allow items to overlap in the trunk',
    aftermath: 'Everything packed into one square. The TV, the tent and the dog share it.',
  },
  {
    feature: 'menus',
    command: 'Delete unused UI',
    aftermath: 'It decided all UI was unused. There is no Play button. There is no title.',
  },
  {
    feature: 'wagon',
    command: 'Generate the road procedurally (infinite)',
    aftermath: 'The road is infinite and Studio is trying to load all of it. 31 GB and counting.',
  },
  {
    feature: 'wheel',
    command: 'Melt the cheese into shape',
    aftermath: 'The cheese is a puddle. The mouse is standing in it.',
  },
  {
    feature: 'mouse',
    command: 'Clone the mouse x1000 (crowd scene)',
    aftermath: '1,000 mice. One wheel. It rolled for 4 metres.',
  },
  {
    feature: 'balance',
    command: 'Set friction to 0 everywhere',
    aftermath: 'Nothing stands up any more. Including the menus.',
  },
  {
    feature: 'jump',
    command: 'Multiply jump power by itself',
    aftermath: 'The cheese left. It has not come back down.',
  },
  {
    feature: 'heap',
    command: 'Compress the Heap to save space',
    aftermath: 'The Heap is a cube, 1 m across. Everything is in there.',
  },
  {
    feature: 'camera',
    command: 'Attach the camera to the wheel',
    aftermath: 'The camera went round 400 times. I had to sit down.',
  },
  {
    feature: 'sound',
    command: 'Play every sound at once (to test)',
    aftermath: 'All of them. At once. The mouse left the room.',
  },
]

// ---------- moments ----------

/**
 * The terminals' funny moments as scripts: what the terminal shows second by second, and what chat says while its
 * window is in the stream box. Chat lines follow research/chat.md's shape and name no viewer.
 */
/**
 * What a crash says, a line at a time, for as long as it lasts. (user, 2026-12-22) "your system can crash with an error
 * message that taunts you".
 */
export interface Crash {
  head: string
  lines: readonly string[] // about one every two seconds
  code: string
}
export const CRASHES: readonly Crash[] = [
  {
    head: 'VIBESLOP has stopped.',
    lines: ['It is not coming back.', 'It asked us not to tell you why.', 'It was you.', 'Do not touch anything.', 'Touching things is how we got here.'],
    code: 'SKILL_ISSUE',
  },
  {
    head: 'Your computer has run into you.',
    lines: ['Collecting information about what you did... 100%', 'It is a lot of information.', 'Everybody is watching this. Hi, everybody.', 'You could use this time to learn to code.', 'You will not.'],
    code: 'VIBES_NOT_FOUND',
  },
  {
    head: 'Out of memory.',
    lines: ['Yours. Ours is fine.', 'It said it was going the wrong way.', 'You watched it go the wrong way.', 'You said "let him cook".', 'He cooked.'],
    code: 'NOBODY_READ_THE_CODE',
  },
  {
    head: 'Good news: nobody can hack your game now.',
    lines: ['Bad news: nobody can play it either.', 'Send a report?  [Yes]  [Also yes]', 'Sent.', 'To everyone you went to school with.', 'They are not surprised.'],
    code: 'GAME_OVER_BUT_FOR_YOU',
  },
  {
    head: 'Segmentation fault (core dumped)',
    lines: ['You do not know what that means.', 'That is fine. Neither does chat.', 'One person in chat does.', 'They are typing.', 'They are being unbearable about it.'],
    code: 'MISTAKES_WERE_MADE',
  },
]

export const MOMENTS: MomentScript[] = [
  {
    id: 'crash',
    kind: 'crash',
    weight: 5,
    trigger: 'A wrong turn nobody caught, or a risky command that blew up, takes the terminal down (agents AGENTS.crashChance).',
    beats: [],
    chat: ['LMAOOOO', 'IT CRASHED', 'HACKED', 'have u tried turning it off', 'o7 the laptop', 'its talking to him LOL', 'EVEN THE COMPUTER', 'SKILL ISSUE', 'the error is right tho', 'NAHH', 'buy a new one'],
  },
  {
    id: 'oneshot',
    kind: 'oneshot',
    weight: 5,
    trigger: 'Three prompts in a row with nothing gone wrong (agents AGENTS.oneshotAfter).',
    beats: [],
    chat: ['ONESHOT', 'ONE SHOT', 'ONESHOT ONESHOT ONESHOT', 'NO WAY', 'HE COOKED', 'the smoke LMAO', 'little guy goes hard', 'W CLAUDE', 'three in a row??', 'make no mistakes he said', 'CLIP IT'],
  },
  {
    id: 'steer-boat',
    kind: 'steer',
    weight: 2,
    trigger: 'A wrong turn shows and the player steers it within 8 s. Any WRONG_TURNS row plays the same way.',
    beats: [
      { t: 0, where: 'warning', text: 'Making the car amphibious. The Island department implies water.' },
      { t: 1.4, where: 'terminal', text: 'Write(ServerScriptService/Car/Hull.server.luau) +64 lines of buoyancy' },
      { t: 1.5, where: 'suggest', text: 'NO. NOT A BOAT. CAR.' },
      {
        t: 5,
        where: 'terminal',
        text: 'Right, a car. Removing the hull. It still floats a little in puddles; taking that out too.',
      },
    ],
    chat: ['BOAT LMAO', 'NOT A BOAT', 'he caught it', 'LO', 'W steer', 'car guys are cooked'],
  },
  {
    id: 'explosion-void',
    kind: 'explosion',
    weight: 4,
    trigger: 'A risky permission is allowed (or Send It runs one) with the terminal or the Roblox window on stream.',
    beats: [
      { t: 0, where: 'terminal', text: '? Allow: Unanchor everything (improves physics)  [Y] [N]' },
      { t: 1, where: 'terminal', text: 'Y' },
      { t: 1.5, where: 'terminal', text: 'Ran: unanchor everything.' },
      { t: 2.5, where: 'warning', text: 'Workspace: 1,204 parts falling.' },
      {
        t: 4,
        where: 'terminal',
        text: "The lot, the cones and the flag fell into the void. The car is fine. It's alone.",
      },
      { t: 6, where: 'terminal', text: 'Restoring from 30 s ago.' },
    ],
    chat: ['NAHH', 'THE MAP', 'o7 the cones', 'LOL LOL LOL', 'he pressed Y', 'HACKED', 'Degloved'],
  },
  {
    id: 'burn-record',
    kind: 'burnRecord',
    weight: 2,
    trigger: "Spend per minute passes the run's record.",
    beats: [
      { t: 0, where: 'header', text: '{rate} / min' },
      { t: 0.5, where: 'toast', text: 'New record: {rate} a minute.' },
      { t: 1, where: 'suggest', text: "how much was that. don't tell me. keep going" },
    ],
    chat: ['WALLET', 'the money counter OOOO', 'Aware', "he's funding the whole lab", 'BRO UR RICH', 'FASTER'],
  },
  {
    id: 'tier-up',
    kind: 'tierUp',
    weight: 4,
    trigger: 'Build points cross a tier. Weight 5 if the Roblox window is on stream within 20 s.',
    beats: [
      { t: 0, where: 'banner', text: '{tier}' },
      { t: 0.5, where: 'toast', text: '{tier} is playable. Press Play to see it.' },
      { t: 1, where: 'suggest', text: 'WE HAVE A GAME. chat. CHAT. we have a game' },
    ],
    chat: ['OOOO', 'GOTY', 'PLAY IT', 'SPAWN IN', 'W', 'new build OOOO', 'release date??'],
  },
  {
    id: 'its-back',
    kind: 'itsBack',
    weight: 3,
    trigger: 'In a playtest, a bug whose fix did not hold shows again.',
    beats: [
      { t: 0, where: 'toast', text: 'Wheels: fixed.' },
      { t: 2, where: 'warning', text: 'The wheels come off' },
      { t: 2.5, where: 'suggest', text: "the wheels came off again. IT'S BACK" },
      {
        t: 5,
        where: 'terminal',
        text: 'Reopened. They stay on at speed; a hard landing still pops them. Welding for landings.',
      },
    ],
    chat: ["IT'S BACK", "it's still broken", 'LMAOOO', 'fixed btw', 'Classic', 'the wheels are free'],
  },
  {
    id: 'broke',
    kind: 'broke',
    weight: 2,
    trigger: 'Money reaches $0 with jobs running.',
    beats: [
      // The stall's own line (FAILURE_REPLIES 'broke') says it as it happens: the script does not repeat it.
      { t: 2, where: 'terminal', text: 'Waiting for money.' },
      { t: 2.5, where: 'suggest', text: "hold on, I'm in debt. one sec. chat, gacha time" },
    ],
    chat: ['BROKE', 'Aware', 'the guys are staring LO', 'gamba for tokens', 'brokie', 'SAJ'],
  },
  {
    id: 'merge-conflict',
    kind: 'mergeConflict',
    weight: 1,
    trigger: 'Two terminals work on one feature and their jobs end within 5 s of each other.',
    beats: [
      { t: 0, where: 'warning', text: 'Two terminals edited CarDrive.server.luau. The car has 2 steering wheels.' },
      {
        t: 2,
        where: 'terminal',
        text: 'Merged with the other terminal. Kept one steering wheel; the other is in the trunk if you want it.',
      },
    ],
    chat: ['2 STEERING WHEELS', 'LO', 'one each', 'merge conflict Nerd'],
  },
  {
    id: 'slam',
    kind: 'slam',
    weight: 1,
    trigger: 'A prompt to a working terminal that is not a steer, in Fast, on stream.',
    beats: [
      { t: 0, where: 'terminal', text: 'Another message. Starting from the top.' },
      { t: 1.4, where: 'terminal', text: 'Read(ServerScriptService/Car/CarDrive.server.luau) again' },
      { t: 2.8, where: 'terminal', text: 'Read(Notes/plan.md) again' },
    ],
    chat: ['let him cook', 'LETHIMCOOK', 'he interrupted himself', 'FASTER'],
  },
  {
    id: 'pause',
    kind: 'pause',
    weight: 3,
    trigger: 'PAUSE IT with three or more terminals at work.',
    beats: [
      { t: 0, where: 'suggest', text: 'PAUSE PAUSE PAUSE IT PAUSE IT' },
      { t: 1, where: 'header', text: 'PAUSED' },
      { t: 1.5, where: 'terminal', text: 'Paused. Every terminal stopped. Nothing is burning.' },
      { t: 3, where: 'terminal', text: 'Hands off. Frozen mid-sentence.' },
      { t: 4.5, where: 'terminal', text: 'I was halfway through a door.' },
    ],
    chat: ['PAUSE IT', 'PAUSE PAUSE PAUSE', 'MONKA', 'the PC is screaming', 'frozen o7'],
  },
  {
    id: 'permission-virus',
    kind: 'permission',
    weight: 2,
    trigger: 'The risky free-model permission comes up with the terminal on stream.',
    beats: [
      { t: 0, where: 'terminal', text: '? Allow: insert free model "Ultimate Car Pack (NOT A VIRUS)"  [Y] [N]' },
      { t: 1.5, where: 'suggest', text: "what's a free model. is it free? then yes" },
    ],
    chat: ['NOT A VIRUS', "DON'T", 'press Y', 'it says not a virus so', 'Sus', 'HACKED incoming'],
  },
]
