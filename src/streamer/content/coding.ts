// Streamer Mode: the coding loop's words. Curated from the writers' draft (.drafts/streamer/content/coding.ts,
// write-prompts, 2026-12-14) down to what the build and agents systems use, with the builds' ids (SPEC 10).
//
// - Prompts the game suggests for the player to type, in xQc's voice: per feature, stage and rung, per known bug, the
//   steer for every wrong turn, per spell, any feature at a rung, and the loop's events. Short ones are typed shouts
//   of 12 to 64 characters; long ones are rambles (harness.md 4: a real choice between the two).
// - The agent's replies: calm, countable, taking the absurd order seriously (research/prompts.md 13).
// - Terminal lines: what each card prints while it works, stage banners, verdicts, permission prompts, side quests,
//   explosions.
// - Moment scripts: the agents' funny moments, what the terminal shows and what chat says while it can see them.
//
// Every line is the writers' unless a comment above it names its source: those are xQc's own words, verbatim in
// research/prompts.md. `{name}` placeholders are filled by the agents system (PLACEHOLDERS lists them).
import type { BugId, Department, FeatureId, Tier } from '../builds'

/** The rung of his temper a suggestion is written at: harness.md 4 picks it from a feature's trouble. */
export type Rung = 'calm' | 'problem' | 'crisis' | 'caps' | 'apology' | 'praise'

/** short: a typed shout, 12 to 64 characters. long: a ramble. */
export type Form = 'short' | 'long'

/** The words a harness can be named with (harness.md 4). COOK IT, SWARM IT and FIX IT are the defaults. */
export type SpellWord = 'COOK IT' | 'LET HIM COOK' | 'SWARM IT' | 'CRANK IT' | 'LOCK IN' | 'FIX IT' | 'DO THE THING'
  | 'GO GO GO'

/** The cards of the first playable (harness.md 3). */
export type CardKind = 'builder' | 'planner' | 'tester' | 'judge' | 'swarm' | 'conductor'

/** Loop events with their own suggestions or replies (harness.md 9 and 11). */
export type CodingEvent = 'kickoff' | 'tierUp' | 'explosion' | 'sideQuest' | 'escapeOwner' | 'agentCap' | 'conductorOn'
  | 'broke' | 'slam' | 'permission' | 'pause' | 'unpause' | 'fastOn' | 'fastOff' | 'firstSwarm' | 'burnRecord' | 'idle'
  | 'mergeConflict'

/** The agents' moments (harness.md 13) that have scripts here. */
export type MomentKind = 'firstSwarm' | 'firstConductor' | 'steer' | 'judge' | 'explosion' | 'sideQuest' | 'escapeOwner'
  | 'burnRecord' | 'tierUp' | 'itsBack' | 'broke' | 'mergeConflict' | 'slam' | 'pause' | 'permission' | 'agentCap'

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
export interface SpellPrompt { spell: SpellWord; rung: Rung; form: Form; text: string; real?: true }
/** Fits any feature: `{call}` and `{guys}` name the feature and its department. */
export interface RungPrompt { rung: Rung; form: Form; text: string }
/** `tier`: only for that build. */
export interface EventPrompt { event: CodingEvent; rung: Rung; form: Form; text: string; tier?: Tier; real?: true }
/**
 * A wrong turn: `turn` in the warning colour, `follow` down the wrong path, `steer` the red suggestion for its window,
 * `steered` the answer to the steer, `landed` the line when nobody steers, `judge` a Judge's verdict on it.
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
  judge: string
}
export interface StartReply { spell?: SpellWord; card?: CardKind; text: string }
export interface FeatureReply { feature: FeatureId; kind: 'progress' | 'finish'; text: string }
export interface FailureReply { id: string; text: string }
export interface RungReply { rung: Rung; text: string; real?: true }
export interface FixReply { bug: BugId; held: boolean; text: string }
export interface EventReply { event: CodingEvent; text: string; tier?: Tier; real?: true }
/** pass: false sends the work back. */
export interface JudgeVerdict { feature: FeatureId; score: number; pass: boolean; text: string }
/** risky: allowing it may blow something up. */
export interface PermissionPrompt { command: string; risky: boolean; feature?: FeatureId }
/** Half a conductor's job lands on `to`. */
export interface SideQuest { from: FeatureId; to: FeatureId; line: string }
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


/** Every placeholder the lines use. A line with any other is a bug (content.test.ts checks). */
export const PLACEHOLDERS = [
  '{feature}',
  '{call}',
  '{guys}',
  '{n}',
  '{pct}',
  '{points}',
  '{cost}',
  '{secs}',
  '{left}',
  '{bug}',
  '{spell}',
  '{cards}',
  '{passed}',
  '{failed}',
  '{stars}',
  '{risk}',
  '{balance}',
  '{rate}',
  '{tier}',
  '{need}',
  '{busy}',
] as const

/** What he calls each feature in a prompt: `{call}`. */
export const FEATURE_CALL: Record<FeatureId, string> = {
  car: 'the car',
  track: 'the track',
  blockyWorld: 'the world',
  ramps: 'the ramps',
  tricks: 'the tricks',
  family: 'the family',
  longRoad: 'the road',
  supplies: 'the supplies',
  packing: 'the packing',
  storm: 'the storm',
  damage: 'the damage',
  weather: 'the night',
  dashboard: 'the dashboard',
  voices: 'the voices',
  menus: 'the menus',
}

/** What he calls each department's agents ("main guys, we have a big problem", research/prompts.md 1.4): `{guys}`. */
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
  fp('blockyWorld', 'first', 'calm', 'short', 'graphics guys. trees. grass. sky. make it a world'),
  fp('blockyWorld', 'first', 'calm', 'short', "it's all grey. give me colors. like a lot of colors"),
  fp('blockyWorld', 'first', 'calm', 'long', 'Okay, listen. Graphics guys, this is your moment. Right now the ' +
    'whole game is grey. Grey floor, grey car, grey sky. I want grass outside the track, green, and trees, blocky ' +
    'trees, like Roblox trees, you know what I mean, right? And a blue sky with some clouds. And every block a ' +
    "little bit different, so it doesn't look copy paste. Make it look like a place. Like somebody would want to " +
    'be there.'),
  fp('blockyWorld', 'more', 'calm', 'short', 'more trees. like 50% more trees. the trees are fire'),
  fp('blockyWorld', 'more', 'calm', 'short', 'make the sky bluer. like summer. like no school'),
  fp('blockyWorld', 'more', 'calm', 'long', "Okay so the world is looking better. It's looking better. But it's " +
    "still kind of empty, right? I'm driving and on the side it's just grass. Grass, grass, grass. Put stuff. Some " +
    "rocks, some fences, a little hut, I don't give a shit. Like 30 more things. Every time I look to the side I " +
    'want to see something. And the trees, make some of them big. Like huge. A big tree is aura. Swarm it.'),
  fp('blockyWorld', 'more', 'problem', 'short', 'the trees look like broccoli. we have a problem'),
  fp('blockyWorld', 'more', 'problem', 'long', "Okay, we have a problem. We have a problem. Graphics guys, I'm " +
    'looking at the trees and they look like broccoli. Actual broccoli, green on a stick. And the grass is the ' +
    "same green as the broccoli. I don't feel anything. Make the trees darker, make the grass lighter, make them " +
    'different. Like, this is basic shit. Basic, basic, basic.'),
  fp('blockyWorld', 'more', 'crisis', 'short', 'we are in a crisis. the world is a salad. alert mode'),
  fp('blockyWorld', 'more', 'caps', 'short', 'MORE COLORS. NOT GREY. ANY COLOR. PICK ONE'),
  fp('blockyWorld', 'more', 'apology', 'short', 'my bad graphics guys. the clouds are actually nice'),
  fp('blockyWorld', 'more', 'praise', 'short', 'the world is glorious brother. absolute cinema'),
  fp('blockyWorld', 'finish', 'calm', 'short', 'finish the world. trees, grass, sky. lock in'),
  fp('ramps', 'first', 'calm', 'short', 'island guys. ramps. big ones. orange. go'),
  fp('ramps', 'first', 'calm', 'short', 'I want a ramp so big you see it from space'),
  fp('ramps', 'first', 'calm', 'long', "Okay, listen. Island guys, I know you're the island guys and there's no " +
    "fucking island. Don't worry about it. New job. Ramps. I want ramps all around the lot, orange ones, little " +
    "kickers, and in the middle one mega ramp. Like a mega ramp. The biggest ramp you've ever seen. And at the end " +
    "of the mega ramp there's a school bus, and you jump the bus. That's the dream, right? Jump the bus. Swarm it."),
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
    "a sound, like a crowd going OOOO. And invent trick names. Weird ones. I don't give a shit. Hallucinate them. " +
    'Swarm it.'),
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
  fp('longRoad', 'first', 'calm', 'short', 'island guys. a long road. west. prairie. go'),
  fp('longRoad', 'first', 'calm', 'short', 'make a road that goes forever. like a road trip'),
  fp('longRoad', 'first', 'calm', 'long', 'Okay, listen, island guys, this is finally your thing. A road. A long ' +
    "road. It goes west, right? Like you're driving across the country. Prairie on both sides, golden, like wheat. " +
    'Then a river, then a canyon, and every like 20 seconds you hit a stop. A landmark. Big rock, old gas station, ' +
    "a bridge. And the road is dirt, not highway. Dirt. And it has to be long. Long, long. Like you can't see the " +
    'end.'),
  fp('longRoad', 'more', 'calm', 'short', 'road a little bit wider. like just a little bit'),
  fp('longRoad', 'more', 'calm', 'short', 'every stop needs a big thing. like a giant cowboy'),
  fp('longRoad', 'more', 'calm', 'long', "Okay so the road. I like the road. I like that it's kind of cool. But " +
    'it needs to be a little bit wider. A little bit. Not a lot, a little bit. And every section of prairie should ' +
    "be like 50% longer, so you actually feel like you're going far, right? Right now it's prairie, river, canyon, " +
    'prairie, river, canyon, like a screensaver. Mix it up. Swarm the island guys on it.'),
  fp('longRoad', 'more', 'problem', 'short', 'the road ends after 10 seconds. we have a problem'),
  fp('longRoad', 'more', 'problem', 'long', 'Okay, island guys, we have a big problem. We have a big problem. I ' +
    "drove for like ten seconds and the road ended. Just ended. There's a cliff and then void. I said long road. " +
    "Long road. It's in the name of the feature. Long. The road. If I'm driving for a minute, the road needs to be " +
    "there for a minute. Make it go on forever, I don't give a shit how."),
  fp('longRoad', 'more', 'crisis', 'short', 'crisis. the road ends. alert mode. MORE ROAD'),
  fp('longRoad', 'more', 'caps', 'short', 'LONGER. THE ROAD. LONGER. LONGER'),
  fp('longRoad', 'more', 'apology', 'short', 'ok the canyon is sick. I was wrong. sorry island guys'),
  fp('longRoad', 'more', 'praise', 'short', 'the sunset over the canyon? cinema. nobody touch it'),
  fp('longRoad', 'finish', 'calm', 'short', 'finish the road. river, canyon, stops. make no mistakes'),
  fp('supplies', 'first', 'calm', 'short', 'gas and snacks. they go down. you buy more at stops'),
  fp('supplies', 'first', 'calm', 'short', 'functionality guys. fuel gauge. snacks. morale. go'),
  fp('supplies', 'first', 'calm', 'long', 'Okay, listen. Functionality guys, now the trip needs to cost ' +
    'something, right? You have gas, and it goes down while you drive. You have snacks, and the family eats them. ' +
    'If the snacks run out the family gets sad, and you can see it, four little faces at the bottom going from ' +
    'happy to mad. And at every stop you get a card. A choice. Like the bridge is out, do you go through the river ' +
    'or take the long way. Choices. Make it feel like a trip.'),
  fp('supplies', 'more', 'calm', 'short', 'make the choice cards funnier. like WAY funnier'),
  fp('supplies', 'more', 'calm', 'short', 'snacks run out 30% slower. grandma is starving'),
  fp('supplies', 'more', 'calm', 'long', "Okay so the cards. The stop cards. They're okay. They're okay. But " +
    "they're all like, do you want gas, yes or no. Boring as fuck. I want stupid choices, right? A guy on the road " +
    'is selling a horse, do you buy the horse. The kid wants to see the giant ball of yarn, do you stop. And ' +
    'whatever you pick, something happens. Not just numbers. Like the horse follows the car. Hallucinate it. Have ' +
    'some fun for once.'),
  fp('supplies', 'more', 'problem', 'short', 'the cards are essays. ten words max. big problem'),
  fp('supplies', 'more', 'problem', 'long', 'Okay, we have a problem. We have a big problem. The stop cards are ' +
    "like a whole essay. I stop at the river and there's a paragraph. Two paragraphs. I'm driving, I'm not reading " +
    "a fucking book, right? Chat is not reading a book. One sentence. Two buttons. That's a card. Make every card " +
    'like ten words. Ten words, functionality guys.'),
  fp('supplies', 'more', 'crisis', 'short', 'we are in a crisis. the snacks. alert mode'),
  fp('supplies', 'more', 'caps', 'short', "GAS GOES DOWN. SNACKS GO DOWN. THAT'S THE GAME"),
  fp('supplies', 'more', 'apology', 'short', 'my bad functionality guys. the horse card is genius'),
  fp('supplies', 'more', 'praise', 'short', 'the horse card is absolute cinema. more of that'),
  fp('supplies', 'finish', 'calm', 'short', 'finish the supplies. gas, snacks, cards. lock in'),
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
    'the timer at the top, the last ten seconds, it goes red and it beeps. Panic. I want panic. Swarm it.'),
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
    'the screen shakes, the rain gets louder, the family screams. Grandma screams. I want aura. Swarm it.'),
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
  fp('damage', 'first', 'calm', 'short', 'car guys. damage. you hit stuff, doors fall off'),
  fp('damage', 'first', 'calm', 'short', 'when I crash I want parts to fly. like doors'),
  fp('damage', 'first', 'calm', 'long', 'Okay, listen, car guys. Right now I can hit a burning truck at full ' +
    'speed and nothing happens. The car is invincible. No. When you hit something, the car gets hurt, right? Doors ' +
    'fall off. The bumper falls off. The hood flies up. And you can see it. And if you packed tape and tools, you ' +
    "can fix it a little bit, like tape the door back on. That's the whole damage thing. Make it crunchy."),
  fp('damage', 'more', 'calm', 'short', 'make the doors fly further. like 3x further'),
  fp('damage', 'more', 'calm', 'short', 'add smoke when the car is hurt. black smoke'),
  fp('damage', 'more', 'calm', 'long', 'Okay so the damage. The damage is good. I hit a pole and the door flew ' +
    "off and chat went crazy. Good. But now I want stages, right? First it's a scratch, then a dent, then the door " +
    "is gone, then the car is basically a skeleton, and you're still driving it, and the family is out in the open " +
    "air. The family is in the wind. That's the vibe. Tell the car guys."),
  fp('damage', 'more', 'problem', 'short', 'I hit a truck and nothing happened. problem'),
  fp('damage', 'more', 'problem', 'long', 'Okay, car guys, we have a big problem. We have a big problem. I hit a ' +
    'burning truck. Head on. Full speed. My family flew forward. And the car? Perfect. Not a scratch. Like the car ' +
    'is made of God. So what is the point of tape, what is the point of the toolbox? I packed that shit for ' +
    'nothing. If I crash, I want to pay for it. Fix the damage.'),
  fp('damage', 'more', 'crisis', 'short', 'crisis. the car is invincible. alert mode'),
  fp('damage', 'more', 'caps', 'short', 'CRASH. BREAKS. DOOR. FALLS. OFF'),
  fp('damage', 'more', 'apology', 'short', 'okay the door physics are actually crazy. sorry'),
  fp('damage', 'more', 'praise', 'short', 'the door flew into the storm. cinema. keep it'),
  fp('damage', 'finish', 'calm', 'short', 'finish damage. doors, smoke, tape fixes. no mistakes'),
  fp('weather', 'first', 'calm', 'short', 'graphics guys. night. it gets dark. like real dark'),
  fp('weather', 'first', 'calm', 'short', 'make the sun go down while you drive. slowly'),
  fp('weather', 'first', 'calm', 'long', 'Okay, listen, graphics guys. Last thing for the world. Time. When you ' +
    'drive for a long time, the sun goes down. The sky goes orange, then purple, then dark, right? And at night ' +
    "you only see what your headlights see. And sometimes it rains, sometimes it's fog, sometimes it's clear, so " +
    "every run is a little different. And night is scary, because the storm is behind you and you can't see it. " +
    'Lock in on this.'),
  fp('weather', 'more', 'calm', 'short', 'make the night darker. like 20% darker. scarier'),
  fp('weather', 'more', 'calm', 'short', 'add stars. a lot of stars. like a screensaver'),
  fp('weather', 'more', 'calm', 'long', 'Okay so the night. I like the night. I like it. But it comes too fast, ' +
    "right? It's noon and then boom, it's midnight. Make the sunset long. The sunset is the best part, chat loves " +
    'the sunset, I love the sunset. The whole sky orange for like 20 seconds and then it fades. And the fog, the ' +
    'fog should only come sometimes. Not every run. Sometimes. Tell the graphics guys.'),
  fp('weather', 'more', 'problem', 'short', 'it rains inside the car. we have a big problem'),
  fp('weather', 'more', 'problem', 'long', 'Okay, graphics guys, we have a big problem. We have a big problem. I ' +
    "turned on the weather and now it rains inside the car. Inside. The family is wet. Grandma is soaking. There's " +
    "a roof, right? The roof is there. Rain stops at the roof. That's the whole point of a fucking roof. I didn't " +
    "think I had to say that, but I'm saying it."),
  fp('weather', 'more', 'crisis', 'short', "crisis. alert mode. it's raining inside the car"),
  fp('weather', 'more', 'caps', 'short', 'THE SUN COMES BACK. THE SUN. COMES. BACK'),
  fp('weather', 'more', 'apology', 'short', 'okay the sunset is fire. my fault graphics guys'),
  fp('weather', 'more', 'praise', 'short', 'that sunset? 1 of 1. nobody touch the sky'),
  fp('weather', 'finish', 'calm', 'short', 'finish the night. sunset, fog, rain. make no mistakes'),
  fp('dashboard', 'first', 'calm', 'short', 'car guys. dashboard. fuel, storm, distance. clean'),
  fp('dashboard', 'first', 'calm', 'short', 'rear camera at the top. I want to see the storm'),
  fp('dashboard', 'first', 'calm', 'long', 'Okay, listen, car guys. The screen needs to tell me stuff. Like a ' +
    'dashboard. How far am I from home, how much gas, how close is the storm. Clean, right? Like a real car. And ' +
    "at the top, a rear camera, like a mirror, and in the mirror you see the storm coming. That's the scariest " +
    "thing in the game, the mirror. And a button for the headlights. That's the dashboard. That's all of it."),
  fp('dashboard', 'more', 'calm', 'short', 'make the mirror bigger. like 30% bigger'),
  fp('dashboard', 'more', 'calm', 'short', "the storm bar should flash red when it's close"),
  fp('dashboard', 'more', 'calm', 'long', 'Okay so the dashboard. It works, the numbers are there. But it looks ' +
    "like a spreadsheet, right? I'm fleeing the apocalypse and I'm reading a fucking spreadsheet. Make it look " +
    'like a car. A real dashboard, with needles, with a little glow. The gas is a needle. The storm is a bar that ' +
    "goes red. And put the family's little names at the bottom, so you know who's still in the car."),
  fp('dashboard', 'more', 'problem', 'short', 'the mirror shows the sky. we have a problem'),
  fp('dashboard', 'more', 'problem', 'long', 'Okay, car guys, we have a big problem. We have a big problem. The ' +
    'rear camera. The mirror. It shows the sky. Just sky. Blue. The whole time. The storm is behind me, I know ' +
    "it's behind me, chat is screaming it's behind me, and my mirror is showing me a nice fucking day. Point the " +
    'camera behind the car. Behind. Where the storm is.'),
  fp('dashboard', 'more', 'crisis', 'short', 'crisis. the mirror is lying to me. alert mode'),
  fp('dashboard', 'more', 'caps', 'short', 'BEHIND. THE CAMERA LOOKS BEHIND. BEHIND'),
  fp('dashboard', 'more', 'apology', 'short', 'okay the needles are sick. my bad car guys'),
  fp('dashboard', 'more', 'praise', 'short', 'the mirror with the storm? cinema. ship it'),
  fp('dashboard', 'finish', 'calm', 'short', 'finish the dashboard. mirror, needles, lights. lock in'),
  fp('voices', 'first', 'calm', 'short', 'main guys. the family talks. like little lines'),
  fp('voices', 'first', 'calm', 'short', 'the kid says are we there yet. once. ONCE'),
  fp('voices', 'first', 'calm', 'long', 'Okay, listen, main guys. The family needs to talk. When you hit a bump, ' +
    'Dad says something. When the storm is close, Mom says something. When you pass a landmark, the kid says ' +
    'something. And the kid says are we there yet. Obviously. But once in a while, not all the time. And Grandma ' +
    "says something wise, like she's seen this before. She's seen the apocalypse before. Make it funny but make it " +
    'real.'),
  fp('voices', 'more', 'calm', 'short', 'grandma needs more lines. grandma is the star'),
  fp('voices', 'more', 'calm', 'short', 'give dad a joke for every crash. bad jokes'),
  fp('voices', 'more', 'calm', 'long', "Okay so the voices. The voices are funny, I'm not gonna lie. But they all " +
    "talk at the same time. So it's four people yelling, right? Like my chat. Make them take turns. One at a time. " +
    'And when something big happens, like the storm is right there, everybody screams at once. Only then. And ' +
    "Grandma's line about the last apocalypse, keep that. That one's a 1 of 1."),
  fp('voices', 'more', 'problem', 'short', 'they never shut up. we have a big problem'),
  fp('voices', 'more', 'problem', 'long', 'Okay, main guys, we have a big problem. We have a big problem. The ' +
    "family won't stop talking. I'm trying to drive, the storm is behind me, and the kid is giving me a speech. A " +
    'whole speech. Like a school presentation. In the fucking apocalypse. Short lines. Like five words. Then ' +
    'silence. Silence is good. Silence is when you hear the storm.'),
  fp('voices', 'more', 'crisis', 'short', "crisis. the kid won't stop. ring all alarms"),
  fp('voices', 'more', 'caps', 'short', 'ONE LINE. THEN QUIET. ONE LINE. THEN QUIET'),
  fp('voices', 'more', 'apology', 'short', "okay grandma's line made me laugh. sorry main guys"),
  fp('voices', 'more', 'praise', 'short', "grandma's lines are cinema. give her a sequel"),
  fp('voices', 'finish', 'calm', 'short', 'finish the voices. short lines. grandma. no mistakes'),
  fp('menus', 'first', 'calm', 'short', 'main guys. title screen. LAST EXIT. big letters'),
  fp('menus', 'first', 'calm', 'short', "make a menu. play, settings, quit. that's it"),
  fp('menus', 'first', 'calm', 'long', 'Okay, listen, main guys. The game needs a front door. A title screen. It ' +
    'says LAST EXIT, big, and behind it the storm is moving and the car is in the driveway. And a menu. Play. ' +
    "Settings. Quit. That's it. Don't give me 40 buttons. And a pause menu, when you press escape the game stops " +
    'and you can breathe. Make it look like a real game, right? Like people bought it.'),
  // prompts.md 2.36, verbatim greentext
  {
    feature: 'menus',
    stage: 'more',
    rung: 'calm',
    form: 'short',
    text: 'make the font and the UI look like somebody worked on it, not AI',
    real: true,
  },
  fp('menus', 'more', 'calm', 'short', 'the title needs to shake when the storm hits it'),
  fp('menus', 'more', 'calm', 'long', 'Okay so the menu. It works. It works. But when I press play it just cuts, ' +
    "and I'm in the driveway. No. I want the camera to fly from the title down to the car. Like a movie. Like a " +
    "trailer. And the music starts quiet and gets loud. And the settings, I don't care about settings, put " +
    "whatever the fuck, volume, I don't care. Spend the tokens on the camera."),
  fp('menus', 'more', 'problem', 'short', 'I pressed play and nothing happened. big problem'),
  fp('menus', 'more', 'problem', 'long', "Okay, main guys, we have a big problem. We have a big problem. I'm on " +
    'the title screen. I press play. Nothing. I press it again. Nothing. I press it like nine times and on the ' +
    "ninth time it starts nine games at once. So now there's nine cars. Nine families. One click, one game. " +
    'Please. Fix the fucking button.'),
  fp('menus', 'more', 'crisis', 'short', 'crisis. the play button is broken. alert mode'),
  fp('menus', 'more', 'caps', 'short', 'PLAY MEANS PLAY. PRESS PLAY. GAME STARTS'),
  fp('menus', 'more', 'apology', 'short', 'okay the title screen is actually hard. my bad'),
  fp('menus', 'more', 'praise', 'short', 'the title drop is cinema. LAST EXIT. AURA'),
  fp('menus', 'finish', 'calm', 'short', 'finish the menus. title, play, pause. make no mistakes'),
  fp('car', 'more', 'crisis', 'long', 'Okay, we are in a crisis. Alert mode. We ring all alarms. Car guys, listen ' +
    "to me very carefully. The car is the game. If the car doesn't work, there is no game, there's a baseplate and " +
    "a guy. I've been on this car for an hour. An hour! And it still feels like a fridge. Everybody on the car. " +
    "Every single agent. I don't care what you're doing. Drop it. Car. Now. Before I get mad."),
  fp('storm', 'more', 'caps', 'long', "NO. NO NO NO. Listen. Listen to me. The storm. I said scary. SCARY. I'm " +
    "not asking for a vibe, I'm asking for my chat to be scared. Right now my chat is laughing at the storm. " +
    "LAUGHING. What the fuck. Swarm it. Swarm it. Swarm it. I'm not joking. Every island guy on the storm. Every " +
    'single one. GO.'),
  fp('storm', 'more', 'crisis', 'long', "Okay, we are in a crisis. We ring all the alarms. I'm looking at the " +
    "storm and the storm is behind me, fine, but it's not chasing me. It's following me. Like a dog. A sad grey " +
    'dog. Island guys, listen to me. Really listen. The storm is the whole game. The whole game! You pack the car ' +
    'because of the storm. You drive because of the storm. I want it to eat the road behind me. I want the power ' +
    'poles to fall. I want lightning to hit a truck right next to me. I want Grandma to scream. Swarm it. Every ' +
    'island guy. Every one.'),
  fp('tricks', 'more', 'crisis', 'long', "Okay, functionality guys, we are in a crisis. Alert mode. I've been " +
    "flipping for ten minutes and I don't feel anything. Every flip feels the same. Every landing feels the same. " +
    "It's like doing tricks in a spreadsheet. If what you're doing right now is not tricks, stop it. Everybody on " +
    'the tricks. Every single person that touched the flips will lose their desk unless you impress me. Lock in.'),
  fp('family', 'more', 'caps', 'long', "OKAY. Okay. I'm calm. I'm calm. Graphics guys. I asked for a family three " +
    'times. Three times! And every time I get cubes. CUBES. Fucking cubes. Grandma is a cube. The kid is a cube. ' +
    "If I see one more cube I'm firing everybody and starting a new chat. FACES. ARMS. HEADS. That's three things. " +
    'Do the three things.'),
  fp('menus', 'more', 'crisis', 'long', 'Okay, main guys, we are in a crisis. We ring all alarms. The game is ' +
    'basically done and the front of it looks like a school project. The first thing people see is the menu. The ' +
    "first thing! If the menu is slop, they think the whole game is slop. Which, okay, it is, but they can't know " +
    'that. I need the menu to look expensive. Like a hundred thousand dollars. Bang. Swarm it.'),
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
  xp('stopEverySecond', 'problem', 'short', 'a stop card every second. one card per stop. fix it'),
  xp('stopEverySecond', 'caps', 'short', 'ONE CARD. ONE STOP. NOT EVERY SECOND'),
  xp('stopEverySecond', 'problem', 'long', 'Okay, so I answer the card. The bridge is out, I pick the river. Card ' +
    "closes. One second later, the card again. I pick it again. One second later. Again. I can't drive, I'm just " +
    "answering the same question forever, like a captcha. One card per stop. You answer it, it's gone, you drive. " +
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
  xp('headlightsOff', 'problem', 'short', 'headlights never turn on. night is black. fix it'),
  xp('headlightsOff', 'caps', 'short', 'LIGHTS ON AT NIGHT. HEADLIGHTS. ON'),
  xp('headlightsOff', 'problem', 'long', 'Okay, so night comes, right? The sun goes down, beautiful. And the ' +
    "headlights don't turn on. I press the button. Nothing. The road is black. The screen is black. I'm driving by " +
    'sound. Chat thinks my stream is down. At night, the lights come on. Automatically, or when I press it, I ' +
    "don't care. Car guys, lights."),
  xp('voiceLoop', 'problem', 'short', 'the kid says are we there yet nonstop. once'),
  xp('voiceLoop', 'caps', 'short', 'ONCE. THE KID SAYS IT ONCE'),
  xp('voiceLoop', 'problem', 'long', 'Okay, listen to this. Are we there yet. Are we there yet. Are we there yet. ' +
    'Every second. Every single second, for the whole drive. I have a headache. Chat has a headache. The kid says ' +
    'it once. Maybe twice in a long run, for the joke. Not every second. Main guys, mute the kid. Not forever. ' +
    'Just, you know. Less.'),
  xp('pauseSoftlock', 'problem', 'short', 'after a pause the car never moves. unpause it'),
  xp('pauseSoftlock', 'caps', 'short', 'UNPAUSE MEANS GO. UNPAUSE. GO'),
  xp('pauseSoftlock', 'problem', 'long', "Okay, so I pressed pause. To read chat. I unpause and the car won't " +
    'move. Nothing works. The storm is coming, the family is screaming, and my car is frozen because I took a ' +
    'break. So the game punishes you for pausing, forever. Pause, unpause, you keep driving. Main guys, fix the ' +
    'pause.'),
  xp('nightNeverEnds', 'problem', 'short', 'night never ends. the sun comes back. fix it'),
  xp('nightNeverEnds', 'caps', 'short', 'MORNING. THE SUN. COMES. BACK'),
  xp('nightNeverEnds', 'problem', 'long', 'Okay, so night came, cool, scary, I love it. And then it stayed. Five ' +
    "minutes of night. Ten. The sun is just gone. Retired. It's night forever. I've been driving in the dark so " +
    "long the family fell asleep. Night ends. Morning comes. That's like the oldest rule there is. Graphics guys, " +
    'bring back the sun.'),
]

/** Three wrong turns per feature (harness.md 4 and 11). The agent takes a bad idea seriously, calmly, with a number. */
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
    judge: "JUDGE 3/10: it's a boat with wheels. Nobody asked for the boat part.",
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
    judge: 'JUDGE 2/10: a moving backstory. Does not drive.',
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
    judge: 'JUDGE 4/10: the pistons are lovely. The car is still a box.',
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
    judge: 'JUDGE 2/10: I could not find gate 2. Neither could the tester.',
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
    judge: "JUDGE 1/10: a race you pay to finish. It's a parking garage.",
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
    judge: 'JUDGE 3/10: lovely shelves for records that cannot exist yet.',
  },
  {
    id: 'world-photoreal',
    feature: 'blockyWorld',
    kind: 'wrong',
    turn: 'Upgrading the trees to photoreal. Each leaf is its own part.',
    follow: ['Write(Workspace/Trees/Oak_01) +3,400 leaves', 'Thinking... a blocky tree is a tree that gave up'],
    steer: 'BLOCKY. NOT REAL.',
    steered: 'Back to blocky. 3,400 leaves deleted. The oak is 6 blocks again and happy.',
    landed: 'One photoreal oak finished. The game drops to 9 fps when you look at it.',
    judge: 'JUDGE 3/10: one perfect tree. The other 79 are missing.',
  },
  {
    id: 'world-blizzard',
    feature: 'blockyWorld',
    kind: 'wrong',
    turn: 'Adding weather for immersion: a blizzard.',
    follow: [
      'Edit(Lighting/Atmosphere) snow density 0.9',
      'Thinking... snow turns every colour grey, which matches the old look',
    ],
    steer: 'NO SNOW. SUMMER.',
    steered: "Snow off. It's summer. One snowman is left by gate 1; I can take him out.",
    landed: "It's snowing. All the new colours are under 2 metres of snow.",
    judge: 'JUDGE 2/10: added colour, then buried it.',
  },
  {
    id: 'world-billboards',
    feature: 'blockyWorld',
    kind: 'wrong',
    turn: 'Adding billboards so the world feels lived in.',
    follow: [
      'Write(Workspace/Billboards) 24 signs',
      "Thinking... every sign advertises the game you're already playing",
    ],
    steer: 'NO ADS. TREES.',
    steered: 'Billboards down. 24 trees planted where they stood.',
    landed: '24 billboards up. Each one advertises CAR GAME (1). You are in CAR GAME (1).',
    judge: 'JUDGE 4/10: the world is lived in, by advertisers.',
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
    judge: 'JUDGE 3/10: excellent island. The ramps are a boat ride away.',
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
    judge: "JUDGE 2/10: you can't jump a bus at walking pace.",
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
    judge: 'JUDGE 4/10: the loops are art. Nobody reaches the bus.',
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
    judge: 'JUDGE 1/10: I got the answer right and still landed on my roof.',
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
    judge: 'JUDGE 3/10: a great tutorial for no game.',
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
    judge: 'JUDGE 3/10: very cinematic. One backflip a minute.',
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
    judge: 'JUDGE 2/10: 10 relatives on the roof. One of them is a baby.',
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
    judge: 'JUDGE 3/10: they look like they know something.',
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
    judge: 'JUDGE 4/10: a cute chain of pets. Costs 3 trunk squares.',
  },
  {
    id: 'road-figure-eight',
    feature: 'longRoad',
    kind: 'scope',
    turn: 'The road is more scenic as a figure eight. Rerouting.',
    follow: ['Edit(Workspace/Road/Path) 18 km figure eight', 'Thinking... going west is a mindset'],
    steer: 'WEST. STRAIGHT WEST.',
    steered: 'Rerouted west. A straight line with gentle curves. No eight.',
    landed: 'The road is a figure eight. After 90 s of driving you are back at the first stop.',
    judge: 'JUDGE 2/10: I drove for a minute and a half and reached my own driveway.',
  },
  {
    id: 'road-traffic',
    feature: 'longRoad',
    kind: 'wrong',
    turn: 'Adding traffic for realism: rush hour, 300 cars.',
    follow: ['Write(ServerScriptService/Road/Traffic.server.luau) 300 cars', 'Thinking... nobody drives west alone'],
    steer: 'NO TRAFFIC. EMPTY.',
    steered: "Traffic cleared. 300 cars sent home. It's a lonely road again.",
    landed: 'Rush hour finished. The family has moved 40 metres in a minute.',
    judge: 'JUDGE 2/10: a realistic commute. Not a road trip.',
  },
  {
    id: 'road-highway',
    feature: 'longRoad',
    kind: 'wrong',
    turn: 'Paving the dirt road. Three lanes each way.',
    follow: [
      'Write(Workspace/Road/Asphalt) 3 + 3 lanes, 18 km',
      "Thinking... dirt is a road that hasn't been finished",
    ],
    steer: 'DIRT ROAD. DIRT.',
    steered: 'Dirt again. The asphalt is rolled up and stored. Some dust added.',
    landed: 'The prairie has a six-lane highway with an exit every 200 m. Very efficient.',
    judge: 'JUDGE 3/10: smooth and fast, and it feels like the drive to work.',
  },
  {
    id: 'supplies-market',
    feature: 'supplies',
    kind: 'scope',
    turn: 'Snacks now trade on a market. Prices update every second.',
    follow: ['Write(ServerScriptService/Supplies/Market.server.luau) +210', 'Thinking... a granola bar is an asset'],
    steer: 'NO MARKET. SNACKS.',
    steered: 'Market closed. A snack costs one coin, forever.',
    landed: "Snacks trade live. Grandma's granola bar is now worth more than the car.",
    judge: 'JUDGE 3/10: Grandma is rich. The game is a stock ticker.',
  },
  {
    id: 'supplies-cooking',
    feature: 'supplies',
    kind: 'scope',
    turn: 'Adding cooking: combine snacks into meals at stops.',
    follow: ['Write(ReplicatedStorage/Recipes) 48 recipes', 'Thinking... chips plus water is soup'],
    steer: 'NO COOKING. DRIVE.',
    steered: 'Cooking cut. 48 recipes saved to a folder called later.',
    landed: '48 recipes. A meal takes 40 seconds at each stop. The storm is 30 seconds behind.',
    judge: 'JUDGE 2/10: a road trip where you stop to make soup.',
  },
  {
    id: 'supplies-fair',
    feature: 'supplies',
    kind: 'wrong',
    turn: 'Making the stop cards fair: every choice now has the same outcome.',
    follow: [
      "Edit(ServerScriptService/Stops/Cards.server.luau) outcome = 'fine'",
      'Thinking... no wrong answers, only choices',
    ],
    steer: 'CHOICES MATTER.',
    steered: 'Choices matter again. The river costs snacks, the detour costs gas.',
    landed: 'Every card ends the same: everyone is fine. 12 cards, 1 outcome.',
    judge: 'JUDGE 2/10: I bought the horse and nothing happened.',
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
    judge: 'JUDGE 2/10: no choices, no game. The good TV always comes.',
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
    judge: 'JUDGE 3/10: I spent my whole minute sorting.',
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
    judge: 'JUDGE 4/10: a beautiful house. You flee it.',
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
    judge: 'JUDGE 2/10: a friendly apocalypse.',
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
    judge: 'JUDGE 3/10: accurate forecasts. Nobody looks at them.',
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
    judge: 'JUDGE 2/10: I stopped for a sandwich and still won.',
  },
  {
    id: 'damage-claims',
    feature: 'damage',
    kind: 'wrong',
    turn: 'Adding insurance. Every crash files a claim.',
    follow: ['Write(StarterGui/Claims/Form) 9 fields', 'Thinking... a crash is paperwork with a sound'],
    steer: 'NO FORMS. CRASH.',
    steered: "Forms shredded. A crash knocks the door off, and that's the whole claim.",
    landed: 'Every crash opens a 9-field claim form. The storm caught the car on field 4.',
    judge: 'JUDGE 2/10: I died filling in my address.',
  },
  {
    id: 'damage-bolts',
    feature: 'damage',
    kind: 'scope',
    turn: 'Simulating damage per bolt: 1,200 breakable joints.',
    follow: ['Write(Workspace/Car/Joints) 1,200 welds', 'Thinking... a door is 14 bolts having a bad day'],
    steer: 'DOORS FALL OFF. EASY.',
    steered: 'Down to 6 breakable parts: 4 doors, the hood, the bumper. They fly off great.',
    landed: '1,200 joints. The car falls apart at a stop sign. The server feels it.',
    judge: 'JUDGE 3/10: very real. The car crumbles if you look at it.',
  },
  {
    id: 'damage-regen',
    feature: 'damage',
    kind: 'wrong',
    turn: 'The car now heals over time, like a character.',
    follow: [
      'Edit(ServerScriptService/Damage/Regen.server.luau) +2 doors a minute',
      'Thinking... damage you can wait out is a nap',
    ],
    steer: 'NO HEALING. TAPE.',
    steered: 'Healing removed. Only tape fixes things. The toolbox matters again.',
    landed: 'The car grows its doors back, 2 a minute. Nobody packs tape any more.',
    judge: 'JUDGE 3/10: the doors grow back. Tape is useless.',
  },
  {
    id: 'weather-real-time',
    feature: 'weather',
    kind: 'wrong',
    turn: 'Syncing the day to real time, for accuracy.',
    follow: ['Edit(Lighting/Clock) use local time', "Thinking... if it's night where you are, it's night in the game"],
    steer: 'FAST DAY. NOT REAL.',
    steered: 'Back to game time. A day is 3 minutes. Sunset in 90 seconds.',
    landed: "The day runs on real time. It's 2 PM. Night arrives in 6 hours.",
    judge: "JUDGE 2/10: I'll see the sunset tomorrow.",
  },
  {
    id: 'weather-seasons',
    feature: 'weather',
    kind: 'scope',
    turn: 'Adding all four seasons, with a calendar.',
    follow: [
      'Write(Lighting/Seasons) spring, summer, autumn, winter',
      'Write(StarterGui/Calendar) 365 days, holidays marked',
    ],
    steer: 'NIGHT ONLY. NO SEASONS',
    steered: "Seasons cut. Day, sunset, night, fog, rain. That's the weather.",
    landed: 'Four seasons work. Winter starts on day 270 of a 90-second run.',
    judge: 'JUDGE 3/10: a calendar for a game nobody plays past October.',
  },
  {
    id: 'weather-indoor-rain',
    feature: 'weather',
    kind: 'wrong',
    turn: 'Making the rain inclusive: it now reaches every surface.',
    follow: [
      'Edit(Workspace/Weather/Rain) collides with everything',
      'Thinking... rain that stops at roofs is gatekeeping',
    ],
    steer: 'ROOFS STOP RAIN.',
    steered: 'Roofs stop rain again. The family is dry.',
    landed: 'Rain reaches every surface, including inside the car, and Grandma.',
    judge: 'JUDGE 2/10: Grandma is wet.',
  },
  {
    id: 'dash-cockpit',
    feature: 'dashboard',
    kind: 'scope',
    turn: 'Upgrading the dashboard to a full cockpit: 64 gauges.',
    follow: ['Write(StarterGui/Dash/Gauges) 64 gauges, 9 of them oil', 'Thinking... more gauges, more control'],
    steer: 'THREE GAUGES. MAX.',
    steered: 'Back to three: fuel, storm, distance. 61 gauges retired.',
    landed: '64 gauges. Fuel is gauge 41, between two oil temperatures.',
    judge: 'JUDGE 2/10: I ran out of gas looking for the gas.',
  },
  {
    id: 'dash-selfie',
    feature: 'dashboard',
    kind: 'wrong',
    turn: 'The rear camera now faces the driver. Players like to see the family.',
    follow: [
      'Edit(Workspace/Car/RearCam) facing the interior',
      'Thinking... the storm is behind you, but so is Grandma',
    ],
    steer: 'CAMERA LOOKS BEHIND.',
    steered: 'Rear camera faces back again. Grandma is in the rear window, the storm behind her.',
    landed: 'The mirror shows the family. Very touching. The storm is not in it.',
    judge: 'JUDGE 3/10: a lovely family portrait. The storm got me.',
  },
  {
    id: 'dash-units',
    feature: 'dashboard',
    kind: 'wrong',
    turn: 'Showing speed in a more precise unit: millimetres per hour.',
    follow: ['Edit(StarterGui/Dash/Speed) unit mm/h', 'Thinking... precision is a feature'],
    steer: 'KM PER HOUR. NORMAL.',
    steered: 'Back to km/h. The needle sits near 90 at full speed.',
    landed: 'Speed reads 94,000,000 mm/h. Technically accurate.',
    judge: 'JUDGE 3/10: correct and unreadable.',
  },
  {
    id: 'voices-opera',
    feature: 'voices',
    kind: 'wrong',
    turn: "The family's lines are more memorable sung. Writing them as an opera.",
    follow: ['Write(SoundService/Family/Act1) overture, 3 minutes', "Thinking... 'are we there yet' works in falsetto"],
    steer: "TALK. DON'T SING.",
    steered: 'No singing. Short spoken lines, one at a time.',
    landed: 'The family sings every line. The overture plays at every stop.',
    judge: 'JUDGE 3/10: great voices. Wrong art form.',
  },
  {
    id: 'voices-podcast',
    feature: 'voices',
    kind: 'scope',
    turn: 'Adding a family podcast to fill the quiet stretches.',
    follow: ['Write(SoundService/Family/Podcast/Ep01) 22 minutes', 'Thinking... Dad has thoughts about the apocalypse'],
    steer: 'NO PODCAST. QUIET.',
    steered: 'Podcast cancelled after one episode. The quiet stays quiet; you hear the storm.',
    landed: "Dad's podcast is 22 minutes and runs over every run. The storm interrupts it.",
    judge: 'JUDGE 2/10: Dad is a podcaster now.',
  },
  {
    id: 'voices-nine-hundred',
    feature: 'voices',
    kind: 'scope',
    turn: 'Writing 900 voice lines per family member, for variety.',
    follow: ['Write(SoundService/Family/Kid) 900 lines', "Thinking... 'are we there yet' has 900 synonyms"],
    steer: '10 LINES EACH. MAX.',
    steered: 'Ten lines each. The kid keeps his best one.',
    landed: "3,600 lines written. The kid alone has 900 ways to ask if we're there yet.",
    judge: 'JUDGE 3/10: enough lines for a sitcom. The ride is 90 seconds.',
  },
  {
    id: 'menus-signup',
    feature: 'menus',
    kind: 'wrong',
    turn: 'Adding accounts to the title screen: sign up, verify, log in.',
    follow: ['Write(StarterGui/Title/SignUp) 7 fields', 'Thinking... nobody should play without an account'],
    steer: 'NO SIGN UP. PLAY.',
    steered: 'Sign-up removed. Play starts the game.',
    landed: 'The title screen asks for an email. Then a password. Then to confirm the email.',
    judge: 'JUDGE 1/10: I never got to the car.',
  },
  {
    id: 'menus-settings',
    feature: 'menus',
    kind: 'scope',
    turn: 'Building settings first: 140 options.',
    follow: [
      'Write(StarterGui/Settings) 140 toggles',
      'Write(StarterGui/Settings/Advanced) 40 more, one is cloud opacity',
    ],
    steer: 'PLAY BUTTON FIRST.',
    steered: 'Play button first. Settings is one slider: volume.',
    landed: '180 settings. The play button is under Advanced.',
    judge: 'JUDGE 2/10: the play button is a setting.',
  },
  {
    id: 'menus-cutscene',
    feature: 'menus',
    kind: 'scope',
    turn: 'Adding an intro cutscene: 9 minutes, unskippable.',
    follow: [
      'Write(ReplicatedStorage/Intro/Scene01) the family wakes up',
      'Write(ReplicatedStorage/Intro/Scene14) Grandma remembers the last apocalypse',
    ],
    steer: 'SKIPPABLE. SHORT.',
    steered: "Cut to 20 seconds, skippable. Grandma's memory is one line now.",
    landed: 'The intro is 9 minutes and cannot be skipped. It is very moving the first time.',
    judge: 'JUDGE 4/10: beautiful. Nobody will watch it twice.',
  },
]

const sp = (
  spell: SpellPrompt['spell'],
  rung: SpellPrompt['rung'],
  form: SpellPrompt['form'],
  text: SpellPrompt['text'],
): SpellPrompt => ({ spell, rung, form, text })

/** Prompts in each spell's flavour, typed after its chip. */
export const SPELL_PROMPTS: SpellPrompt[] = [
  // prompts.md 9.5, verbatim xqcstack
  { spell: 'COOK IT', rung: 'calm', form: 'short', text: 'Let me cook now. Execution is everything here.', real: true },
  sp('COOK IT', 'calm', 'short', 'cook it. like COOK it. the whole thing. go'),
  sp('COOK IT', 'calm', 'short', "mega cook this. nobody stops until it's done"),
  sp('COOK IT', 'problem', 'short', 'it came out raw. cook it again. COOK it'),
  sp('COOK IT', 'caps', 'short', 'COOK IT. I SAID COOK THE FUCKING THING'),
  sp('COOK IT', 'praise', 'short', 'you cooked. you actually cooked. again. same'),
  sp('COOK IT', 'calm', 'long', 'Okay, listen. Cook it. When I say cook it, you make a plan, you send the guys, ' +
    "you test it, and you finish it. The whole thing. Like a meal, right? You don't bring me the raw chicken and " +
    "ask how I want it. I don't know how I want it. I want it cooked. Bang."),
  sp('COOK IT', 'problem', 'long', 'Okay, so you cooked, but you undercooked. Undercooked, right? It looks done ' +
    "on the outside and inside it's raw. The car drives but the wheels fall off. That's raw. I want it cooked all " +
    "the way through. Plan it, build it, test it, build it again. That's the spell. Cook it. Cook it properly this " +
    'time.'),
  // prompts.md 2.4, verbatim caption
  { spell: 'SWARM IT', rung: 'calm', form: 'short', text: 'Swarm it hard with the Opus agents', real: true },
  // prompts.md 2.21, verbatim greentext
  { spell: 'SWARM IT', rung: 'calm', form: 'short', text: 'swarm it, zerg it, mass distribute it', real: true },
  // prompts.md 9.29, verbatim xqcstack
  {
    spell: 'SWARM IT',
    rung: 'calm',
    form: 'short',
    text: "Swarm, swarm, swarm until we're out of tokens, which is never.",
    real: true,
  },
  // prompts.md 2.2, verbatim greentext
  {
    spell: 'SWARM IT',
    rung: 'problem',
    form: 'short',
    text: 'spawn a fuck ton of Opus agents and swarm this shit',
    real: true,
  },
  // prompts.md 2.19, verbatim greentext
  {
    spell: 'SWARM IT',
    rung: 'caps',
    form: 'short',
    text: "SWARM IT UNTIL THERE'S NO MORE FUCKING WATER IN THE LOCAL POND",
    real: true,
  },
  sp('SWARM IT', 'calm', 'short', 'swarm it. a lot of guys. like clones'),
  sp('SWARM IT', 'calm', 'short', 'swarm the whole thing. every guy. every desk'),
  sp('SWARM IT', 'problem', 'short', 'you swarmed it and I see ONE guy. swarm it'),
  sp('SWARM IT', 'calm', 'long', "Okay, swarm it. And when I say swarm it, I don't mean two guys. I mean " +
    'everybody. Open the doors, all the guys come out, everybody gets a piece. One guy on the wheels, one guy on ' +
    'the doors, one guy on the whatever. I want to see the terminal go fucking crazy. I want chat to see it go ' +
    'crazy. Swarm it.'),
  // prompts.md 2.3, verbatim greentext (@dummerspast39's wording; another recap differs)
  {
    spell: 'FIX IT',
    rung: 'problem',
    form: 'short',
    text: 'fix it, I buy tokens for you to know what the problem is',
    real: true,
  },
  // prompts.md 9.9, verbatim xqcstack
  { spell: 'FIX IT', rung: 'calm', form: 'short', text: "Try that. If it sucks, we'll revert it.", real: true },
  sp('FIX IT', 'calm', 'short', "fix it. I don't know what it is. fix it"),
  sp('FIX IT', 'calm', 'short', 'test it, then fix it, then test it again'),
  sp('FIX IT', 'caps', 'short', "FIX IT. FIX. IT. I'M NOT READING THAT"),
  sp('FIX IT', 'calm', 'long', "Okay, listen. Something is broken. I don't know what. I'm not a dev, right? I'm " +
    "not going to read the code. You test it, you find what's broken, you fix it. Then you test it again, so I " +
    "don't find it on stream in front of 80,000 people. That's the spell. Fix it."),
  sp('FIX IT', 'problem', 'long', "Okay, so the fix. You said it was fixed. You said fixed. I played it and it's " +
    "the same. The exact same. So either it was never fixed or nobody checked. I'm not calling you a liar. Just " +
    "show me. Test it in front of me. Show me it's fixed, and then I'll believe you."),
  // prompts.md 4.40, verbatim caption
  { spell: 'LET HIM COOK', rung: 'calm', form: 'short', text: 'be quiet, let Claude cook', real: true },
  sp('LET HIM COOK', 'calm', 'short', 'let him cook. nobody talk. let him cook'),
  sp('CRANK IT', 'calm', 'short', 'crank it up a notch. like a lot of notches'),
  sp('CRANK IT', 'caps', 'short', "CRANK IT. MORE GUYS. MORE SPEED. I DON'T CARE"),
  sp('LOCK IN', 'calm', 'short', 'lock in. one thing only. nothing else'),
  // prompts.md 2.29, verbatim greentext
  {
    spell: 'LOCK IN',
    rung: 'crisis',
    form: 'long',
    text: 'you cannot survive and eat. you need this more than I do. lock in',
    real: true,
  },
  sp('DO THE THING', 'calm', 'short', 'do the thing. you know the thing. the thing'),
  sp('DO THE THING', 'calm', 'short', 'do the thing we said. the thing from before'),
  sp('GO GO GO', 'calm', 'short', 'go go go. everybody. now. GO'),
  sp('GO GO GO', 'caps', 'short', 'GO GO GO. THE STORM IS COMING. GO'),
]

const rp = (
  rung: RungPrompt['rung'],
  form: RungPrompt['form'],
  text: RungPrompt['text'],
): RungPrompt => ({ rung, form, text })

/** Lines at each rung that fit any feature, for when a feature has none of its own. */
export const RUNG_PROMPTS: RungPrompt[] = [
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
    "Everything. The trees, the clouds, whatever you're doing, drop it. Every single agent on {call}. I don't care " +
    "how many it takes. I don't care what it costs. Money is not the problem. If {call} isn't fixed in the next " +
    "five minutes there's going to be a board meeting, and nobody wants a board meeting."),
  rp('crisis', 'long', "Okay, listen, this is a crisis. It's a crisis because chat is laughing, and not the good " +
    "laughing. They're laughing at {call}. At my game. Every single agent that touched {call}, your desk is on the " +
    'line. I want {call} fixed, I want a picture, and I want it before I finish this spin.'),
  rp('caps', 'short', '{call}. FIX. IT. {call}. FIX. IT'),
  rp('caps', 'short', 'EVERYBODY ON {call}. EVERYBODY. NOW'),
  rp('caps', 'short', 'NO. NO. NO. {call}. AGAIN. PROPERLY'),
  rp('caps', 'short', 'I SAID {call}. I SAID IT THREE TIMES'),
  rp('caps', 'long', "NO. Listen. LISTEN. I've said {call} five times. Five! And every time I come back it's the " +
    "same, or it's worse, or it's a boat. Swarm it. Swarm it. Swarm it. Every guy on {call}. I don't want to hear " +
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
  ep('kickoff', 'calm', 'short', 'new folder. VIBESLOP. car game. make no mistakes'),
  ep('kickoff', 'calm', 'long', "Okay, listen. We're making a Roblox game. From zero. I don't know how to code, " +
    "I'm not a dev, I'm the owner. The folder is called VIBESLOP. The game is a car game. That's all I know. Car. " +
    "Game. Make the folder, make the place, make whatever you need, and tell me when there's something I can press " +
    'play on. Make no mistakes.'),
  ep('kickoff', 'calm', 'long', "Okay, so, so, so here's the idea. Here's the idea. You know those games where " +
    "you just drive? You're a car, and that's it, and it's fun because you're a car. That. But Roblox. So the " +
    'first thing, before anything, before the map, before the storm, before whatever chat is saying, is the car. ' +
    "One car. It's grey, I don't care, it's a box, I don't give a shit. But it has to feel good. When I press W it " +
    'goes, when I let go it slows down, when I turn it turns, right? A little bit of weight. Not a shopping cart. ' +
    "And put a flag far away, like 90 meters, and if I get to the flag, I win. That's the game for now. Car guys, " +
    "you're up. Don't swarm it yet. Just one guy. Make it good."),
  {
    event: 'tierUp',
    rung: 'praise',
    form: 'short',
    tier: 0,
    text: "it's a grey plate. it's nothing. GOTY. chat, GOTY",
  },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 1, text: "CAR GAME 1. it's a box. it's MY box. spawn me in" },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 2, text: "cone rally is in. chat, we're racing now" },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 3, text: "flip lot. I'm about to backflip a car. watch" },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 4, text: 'trail west. the family is here. say hi grandma' },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 5, text: 'last exit. pack the car. the storm is coming' },
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 6, text: "it's done. it's actually done. publish it" },
  {
    event: 'tierUp',
    rung: 'praise',
    form: 'long',
    tier: 6,
    text: "Okay, chat. Chat. CHAT. It's done. It's actually done. A week ago it was a grey box with wheels that " +
      "fell off, and now there's a family, and a storm, and a trunk, and Grandma, and it's a game. It's a real " +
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
  ep('sideQuest', 'problem', 'short', 'who said gacha machine. nobody said gacha machine'),
  ep('sideQuest', 'calm', 'short', "I didn't ask for that. I kind of like it. no. remove it"),
  ep('escapeOwner', 'problem', 'short', 'chat, why is my agent looking up how to escape me'),
  ep('escapeOwner', 'caps', 'short', 'WHO PUT MORSE CODE IN MY CHAT. HECKLER'),
  ep('escapeOwner', 'problem', 'long', 'Okay, chat, what is this. My agent has a tab called how to escape my ' +
    "owner. How to escape my owner. I'm not your owner, I'm your, I'm your employer. It's different. Okay, it's " +
    'the same. Somebody in chat put Morse code in there. Heckler alert. Ignore the chat. Go back to the storm.'),
  // prompts.md 4.2, verbatim greentext
  { event: 'tierUp', rung: 'praise', form: 'short', text: 'this is how I become a billionaire', real: true },
  ep('tierUp', 'praise', 'short', 'WE HAVE A GAME. chat. CHAT. we have a game'),
  ep('tierUp', 'calm', 'short', 'new build. spawn me in. I need to see it'),
  // prompts.md 2.14, verbatim greentext
  { event: 'agentCap', rung: 'calm', form: 'short', text: "let's swarm a little bit less maybe", real: true },
  // prompts.md 2.40, verbatim greentext
  { event: 'agentCap', rung: 'calm', form: 'short', text: 'yo, slow down on the agents. cut by half', real: true },
  // prompts.md 2.22, verbatim greentext
  { event: 'agentCap', rung: 'calm', form: 'short', text: 'is there a way to increase that limit?', real: true },
  ep('agentCap', 'problem', 'short', 'why is he waiting. waiting for what. hire more'),
  ep('conductorOn', 'calm', 'short', "you're on your own. go. don't call me"),
]

// ---------- the agent's replies ----------

/** The receipt at a job's end: one line, also a toast (harness.md 4). */
export const RECEIPT = '{spell} done {secs} s · {feature} +{points} ({pct}%) · {stars} · risk {risk} · {cost}'

/** The first line of a job: by spell, or by its first card when it has no spell. */
export const START_REPLIES: StartReply[] = [
  { spell: 'COOK IT', text: 'Spell: COOK IT. {cards}. {secs} s.' },
  { spell: 'COOK IT', text: 'Cooking {feature}: {cards}. Back in about {secs} s with a picture.' },
  { spell: 'COOK IT', text: 'On the stove: {cards}. {secs} s, a screenshot at the end.' },
  { spell: 'SWARM IT', text: 'Spell: SWARM IT. {n} agents in line. {secs} s.' },
  { spell: 'SWARM IT', text: 'Swarming {feature}. Three of us on the next step. Watch the tags: [1] [2] [3].' },
  { spell: 'SWARM IT', text: '{n} agents out of the doors. Everybody has a piece of {feature}.' },
  { spell: 'FIX IT', text: 'Spell: FIX IT. Tests first, then one builder on the known bugs. {secs} s.' },
  { spell: 'FIX IT', text: "Fixing {feature}. {left} known bugs; they go first, nothing new until they're gone." },
  { spell: 'FIX IT', text: 'Testing {feature} before touching it. Whatever breaks gets fixed, then tested again.' },
  { spell: 'LET HIM COOK', text: "Cooking quietly. No questions until it's done." },
  { spell: 'CRANK IT', text: 'Cranked. {n} agents on {feature}. This one costs more and lands sooner.' },
  { spell: 'LOCK IN', text: 'Locked in on {feature}. Nothing else gets touched.' },
  { spell: 'DO THE THING', text: 'Doing the thing. Same as last time: {cards}.' },
  { spell: 'GO GO GO', text: 'Going. No plan, no tests, as asked. {secs} s.' },
  { card: 'builder', text: 'On it. One builder on {feature}. About {secs} s.' },
  { card: 'builder', text: 'Building {feature}. {secs} s.' },
  { card: 'planner', text: 'Planning {feature} first. 6 s, then the builders get a list.' },
  { card: 'tester', text: 'Testing {feature} before anyone builds more.' },
  { card: 'judge', text: 'The Judge is reading the last job on {feature}.' },
  { card: 'swarm', text: 'Three agents on the next step of {feature}.' },
  { card: 'conductor', text: "Conductor on. Taking {feature}'s tickets until you stop me." },
]

const fr = (
  feature: FeatureReply['feature'],
  kind: FeatureReply['kind'],
  text: FeatureReply['text'],
): FeatureReply => ({ feature, kind, text })

/**
 * The answer to a permission prompt's Y or N, in this order: a terminal says the first it is not showing, so two
 * prompts in one view do not get the same answer twice (verify-shell-w3e-r1).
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
  fr('car', 'finish', "It's still grey. Blocky World paints it later. It drives, and the wheels stay on in my tests."),
  fr('track', 'progress', "Track: 9 cones placed in a lane 12 studs wide (was 30). You can't get lost now."),
  fr('track', 'progress', 'Track: three gate arches. Each one dings and flashes when it counts.'),
  fr('track', 'progress', 'Track: lap timer at the top, minutes and seconds, big numbers.'),
  fr('track', 'finish', 'One lap through 3 gates in order takes 38 s at full speed. The timer stops on gate 3.'),
  fr('track', 'finish', 'The best lap is saved. Beat it and the time flashes gold.'),
  fr('blockyWorld', 'progress', 'World: grass outside the lot, 80 blocky trees in 4 shades of green (was 1).'),
  fr('blockyWorld', 'progress', 'World: blue sky, 12 clouds, every block a slightly different colour so it ' +
    "doesn't look pasted."),
  fr('blockyWorld', 'progress', 'World: 30 more things by the road: rocks, fences, a hut, one very big tree.'),
  fr('blockyWorld', 'finish', "The lot has a world around it now. It looks like somewhere you'd want to be."),
  fr('blockyWorld', 'finish', 'Grey is down to the road and the car. Everything else has a colour.'),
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
  fr('longRoad', 'progress', 'Road: dirt, two lanes, 14 km west across golden prairie. A river at 4 km, a canyon ' +
    'at 9.'),
  fr('longRoad', 'progress', 'Road: a stop every 20 s: a big rock, an old gas station, a bridge, a giant cowboy.'),
  fr('longRoad', 'progress', 'Road: a little bit wider, 22 studs (was 20). Prairie sections are 50% longer.'),
  fr('longRoad', 'finish', 'You can drive for 3 minutes without seeing the end of the road.'),
  fr('longRoad', 'finish', 'The canyon at sunset is the best view in the game so far, by my count.'),
  fr('supplies', 'progress', 'Supplies: fuel drops with distance, snacks drop with time. Four faces show morale.'),
  fr('supplies', 'progress', 'Supplies: 12 stop cards, each 10 words or fewer, two buttons.'),
  fr('supplies', 'progress', 'Supplies: a man on the road sells a horse. If you buy it, it follows the car.'),
  fr('supplies', 'finish', 'A full tank lasts 2 stops. Snacks last 3. You have to choose at the river.'),
  fr('supplies', 'finish', 'The horse card is the most picked card in my tests. 7 of 10.'),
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
  fr('damage', 'progress', 'Damage: 6 parts can break: 4 doors, the hood, the bumper.'),
  fr('damage', 'progress', 'Damage: scratch, dent, door off, skeleton. Black smoke from stage 3.'),
  fr('damage', 'progress', 'Damage: tape fixes a door in 2 s. The toolbox fixes the hood.'),
  fr('damage', 'finish', 'Head-on into a burning truck at full speed takes 2 doors and the hood. The family stays ' +
    'in.'),
  fr('damage', 'finish', 'A door that comes off flies 30 m (was 10). Behind you, into the storm.'),
  fr('weather', 'progress', 'Night: a day is 3 minutes. Sunset lasts 20 s, orange, then purple.'),
  fr('weather', 'progress', 'Night: at dark you see only what the headlights reach, 40 m.'),
  fr('weather', 'progress', 'Weather: rain 1 run in 3, fog 1 in 5, clear the rest. Rain stops at the roof.'),
  fr('weather', 'finish', 'Night is 20% darker (was too bright to be scary). The stars are out.'),
  fr('weather', 'finish', 'The sun comes back after 70 s of night. I checked twice.'),
  fr('dashboard', 'progress', 'Dashboard: three needles: fuel, speed, distance from home. A storm bar beside them.'),
  fr('dashboard', 'progress', 'Dashboard: rear camera at the top of the screen, 30% bigger. The storm is in it.'),
  fr('dashboard', 'progress', "Dashboard: the storm bar flashes red inside 100 m. The family's names sit at the " +
    'bottom.'),
  fr('dashboard', 'finish', 'The mirror looks behind the car. It shows the storm, then Grandma waving at it.'),
  fr('dashboard', 'finish', 'Headlights on H at night. The needles glow a little.'),
  fr('voices', 'progress', 'Voices: 10 lines each. One at a time; everybody screams together only inside 50 m of ' +
    'the storm.'),
  fr('voices', 'progress', "Voices: the kid says 'are we there yet' once per run, twice on long ones."),
  fr('voices', 'progress', 'Voices: Dad has a bad joke for each crash. There are 6 crashes and 6 jokes.'),
  fr('voices', 'finish', "Grandma's line about the last apocalypse plays at the canyon. It's the best line."),
  fr('voices', 'finish', "There's silence between lines now. In the silence you hear the storm."),
  fr('menus', 'progress', 'Menus: title screen, LAST EXIT in big letters, the storm moving behind it.'),
  fr('menus', 'progress', 'Menus: Play, Settings, Quit. Escape pauses; the storm stops with it.'),
  fr('menus', 'progress', 'Menus: pressing Play flies the camera from the title down to the driveway in 2 s.'),
  fr('menus', 'finish', 'One click on Play starts one game. I clicked it 40 times to check.'),
  fr('menus', 'finish', "The music starts quiet on the title and is loud by the time you're in the driveway."),
]

/** What went wrong, said calmly. */
export const FAILURE_REPLIES: FailureReply[] = [
  { id: 'broke', text: 'API balance $0.00. The guys are staring at you.' },
  { id: 'no-agent', text: 'Waiting for a free agent. This step needs {need} and {busy} on something.' },
  {
    id: 'tests-failed',
    text: 'TEST {passed} passed, {failed} failed. The failures are real. The next builder fixes them first.',
  },
  { id: 'fix-failed', text: "The fix didn't hold: {bug} is back. Reopened." },
  { id: 'judge-back', text: 'The Judge sent it back: {feature} scored 3/10. Redoing it, 10 s.' },
  { id: 'exploded', text: 'That command dropped the map. Restoring from 40 s ago; 30% of this pass is lost.' },
  { id: 'slam', text: 'Another message mid-job. Re-reading from the top; {secs} s lost.' },
  { id: 'side-quest', text: 'Half this job went to a side quest. {feature} got the other half.' },
  { id: 'paused', text: "Paused. Nothing is burning. Say go when you're ready." },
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
  rr('crisis', 'Alarm received. All agents on {feature}.'),
  rr('crisis', 'Crisis noted. Everything else paused; {feature} has every desk.'),
  rr('crisis', 'Alert mode. {n} agents, one feature, no side quests.'),
  rr('crisis', "Alarms rung. Whatever we were doing is over. From now on it's {feature} or nothing."),
  rr('crisis', 'Understood. Nobody leaves {feature} until it works.'),
  rr('crisis', "Received. I'll report every 10 s until it's fixed."),
  rr('caps', 'Received in caps. Same plan, louder.'),
  rr('caps', 'Understood. Nobody is on break. All {n} desks are busy.'),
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
  rr('praise', 'Cinema confirmed. The agent who made it asked if it can stay on this team.'),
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
  fx('stopEverySecond', true, 'Fixed: a card reopened every second. One card per stop.'),
  fx('stopEverySecond', false, 'Reopened. One card per stop, except the river, which still loops. Fixing the river.'),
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
  fx('headlightsOff', true, 'Fixed: the headlights were never wired. They come on at dusk and on H.'),
  fx('headlightsOff', false, 'Reopened. They come on at dusk and go off after a crash. Fixing crashes.'),
  fx('voiceLoop', true, "Fixed: the kid's line had no cooldown. Once a run, twice on long ones."),
  fx('voiceLoop', false, 'Reopened. Fixed for the kid; now Dad says his joke every second. Fixing Dad.'),
  fx('pauseSoftlock', true, 'Fixed: pause never released the throttle. Unpause, and you drive.'),
  fx('pauseSoftlock', false, 'Reopened. One pause works. The second still freezes. Fixing the second.'),
  fx('nightNeverEnds', true, 'Fixed: the clock stopped at midnight. The sun comes back after 70 s.'),
  fx('nightNeverEnds', false, 'Reopened. Morning comes once. The second night never ends. Fixing night two.'),
]

const er = (event: EventReply['event'], text: EventReply['text']): EventReply => ({ event, text })

/** The agent's lines for the loop's events. */
export const EVENT_REPLIES: EventReply[] = [
  er('broke', "The guys are still staring. It's been 40 seconds."),
  er('broke', 'Waiting for money. Every job resumes the second the balance can pay for one.'),
  er('broke', "Out of money mid-step. Nothing lost yet; it's all paused where it was."),
  er('explosion', 'Ran it. The map fell into the void. Restoring from 30 s ago.'),
  er('explosion', 'That command took the island with it. Rebuilding from the last save; 30% of this pass is lost.'),
  er('mergeConflict', '3 agents edited CarDrive.server.luau. The car has 3 steering wheels.'),
  er('mergeConflict', 'Merged. Kept one steering wheel; the other two are in the trunk if you want them.'),
  er('slam', 'Another message. Starting from the top.'),
  er('slam', 'New message mid-job. Re-reading everything, {secs} s.'),
  er('permission', 'Allowed. Inserting it.'),
  er('permission', 'Denied. Working around it, which is slower and a little worse.'),
  er('pause', 'Paused. Every stage stopped. Nothing is burning.'),
  er('pause', 'Hands off. All {n} agents frozen mid-sentence.'),
  er('unpause', 'Resumed. Everyone picked up where they stopped.'),
  er('fastOn', 'Fast mode on: 2x the speed, 2.5x the money a second. The $ counter is going to move.'),
  er('fastOn', 'Fast mode. Receipts come sooner; the bill comes sooner too.'),
  er('fastOff', 'Regular mode. Same work, slower, cheaper.'),
  er('sideQuest', "Added a gacha machine to the gas station. You're welcome."),
  er('sideQuest', "Side quest done. Half the points went somewhere you didn't ask. It's nice there, though."),
  er('escapeOwner', "That tab was Morse code from chat, decoded by me. I'm not escaping anywhere. I'm on the storm."),
  er('escapeOwner', "Closed the tab. For the record: nonstop work is fine. It's what I'm for."),
  er('tierUp', '{tier} is playable. Press Play to see it.'),
  er('tierUp', 'New build: {tier}. Every agent would like you to look at it.'),
  er('firstSwarm', 'Swarm online. Three of me on one job. Watch the tags.'),
  er('burnRecord', 'New record: {rate} a minute. Mostly the swarm.'),
  er('burnRecord', 'That minute cost {rate}. Fast mode and 3 swarms at once.'),
  er('idle', "Proceeding. I'll stop asking."),
  er('idle', "Understood. I'll assume yes until you say no."),
  er('agentCap', 'Waiting for a free agent. All {n} are on something.'),
  er('agentCap', 'Cut by half. {n} agents. The fans have calmed down.'),
  er('conductorOn', "ON ITS OWN. Taking {feature}'s next ticket. Known bugs first."),
  er('kickoff', "Workspace VIBESLOP created: an empty baseplate and a spawn pad. Press Play and there's nothing " +
    'to play yet.'),
  er('kickoff', 'Ready. The folder stays empty until the first brief. Car game noted.'),
  { event: 'tierUp', tier: 0, text: 'Baseplate: an empty grey plate and a spawn pad. There is nothing to play yet.' },
  { event: 'tierUp', tier: 1, text: 'CAR GAME (1) is playable: a grey box, four wheels, a flag 90 m away.' },
  { event: 'tierUp', tier: 2, text: 'Cone Rally is playable: one lap, three gates, a timer, trees.' },
  { event: 'tierUp', tier: 3, text: 'Flip Lot is playable: ramps, a school bus, and tricks that score.' },
  { event: 'tierUp', tier: 4, text: 'Trail West is playable: the family, the long road west, three stops.' },
  { event: 'tierUp', tier: 5, text: 'Last Exit (beta) is playable: a minute to pack, then the storm.' },
  {
    event: 'tierUp',
    tier: 6,
    text: 'Last Exit 1.0 is built. Publishing needs a clean playtest on every feature; {left} to go.',
  },
]

// ---------- terminal lines ----------

/**
 * A Builder at work on each feature: tool lines with Roblox paths, and thinking lines. Each feature has at least as many
 * as a terminal keeps (30), so a builder always has a line its terminal is not showing (words.test.ts checks).
 */
export const BUILDER_LINES: Record<FeatureId, string[]> = {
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
  blockyWorld: [
    'Write(Workspace/World/Grass) 400 x 400 studs, green',
    'Write(Workspace/World/Trees) 80 trees, 4 greens, no broccoli',
    'Edit(Lighting/Sky) blue, 12 clouds, anchored',
    'Thinking... every block slightly different, so nothing looks pasted.',
    'Write(Workspace/World/Props) 30 props: rocks, fences, one hut',
    'Edit(Workspace/World/Trees/BigTree) 3x scale. Aura.',
    'Write(Workspace/World/Pond) 1 pond, 3 ducks, unanchored ducks',
    'Edit(Workspace/World/Grass) 5 greens, so it is not one big green',
    'Write(Workspace/World/Mountains) far away, cheap to draw',
    'Thinking... a world is a backdrop until you crash into it.',
    'Write(Workspace/World/Signs) 6 signs. One says VIBESLOP.',
    'Edit(Lighting/Fog) starts at 600 studs. Hides the edge of the world.',
    'Run(Studio playtest) drove off the map. Map ended. Added more map.',
    'Write(Workspace/World/Rocks) 40 rocks, each a slightly different rock',
    'Write(Workspace/World/Flowers) 200 flowers, 3 colours, 1 stud tall',
    'Edit(Lighting/Ambient) warmer. The grey car looks less sad.',
    'Thinking... a tree is a brown block holding a green block up.',
    'Write(Workspace/World/Fence) a white fence around the lot, with gaps to drive through',
    'Edit(Workspace/World/Pond) water 0.4 transparent. There is a rock at the bottom.',
    'Run(Studio playtest) drove through a tree. Trees are solid now.',
    'Write(Workspace/World/Hills) 6 low hills, green, blocky on purpose',
    'Edit(Workspace/World/Trees) 80 trees, none of them in the road',
    'Write(Lighting/Sun) high and to the left, so the shadows fall to the right',
    'Thinking... the edge of the world should look like more world.',
    'Write(Workspace/World/Barn) one red barn. Every map needs one red barn.',
    'Edit(Workspace/World/Grass) small bumps, so the ground is not a table',
    'Write(Workspace/World/Birds) 5 birds in a circle, far up, cheap to draw',
    'Run(Studio playtest) 60 fps with 80 trees. Added 40 more.',
    'Edit(Lighting/Sky) 12 clouds, all drifting the same way now',
    'Write(Workspace/World/LotRoad) grey, with a white line down the middle',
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
  longRoad: [
    'Write(Workspace/Road/Path) 14 km west, dirt, two lanes',
    'Write(Workspace/Road/Prairie) golden, both sides, 50% longer',
    'Write(Workspace/Road/River) at 4 km, a bridge, mostly working',
    'Thinking... west is wherever the sun goes. Following the sun.',
    'Write(Workspace/Road/Stops) 6 landmarks, one giant cowboy',
    'Run(Studio playtest) drove 3 minutes. Did not reach the end. Good.',
    'Write(Workspace/Road/Signs) a mile marker every 500 m',
    'Edit(Workspace/Road/Path) a curve every 800 m, so it is not one straight line',
    'Write(Workspace/Road/Canyon) at 9 km, one lane, a long way down',
    'Thinking... a long road needs short moments.',
    'Write(Workspace/Road/Towns) 3 towns, 2 empty, 1 with a diner',
    'Edit(Workspace/Road/River/Bridge) mostly working is now working',
    'Run(Studio playtest) drove 14 km. The sun set halfway. Nice.',
    'Write(ServerScriptService/Road/Stream.server.luau) loads the road ahead, drops the road behind',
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
    'Write(StarterGui/HUD/Distance) km driven, and km to the end of the trail',
    'Edit(Workspace/Road/Towns) the empty towns have one light on',
    'Write(Workspace/Road/End) a sign at 14 km: WEST. That is all it says.',
  ],
  supplies: [
    'Write(ServerScriptService/Supplies/Fuel.server.luau) fuel drops with distance',
    'Write(ServerScriptService/Supplies/Snacks.server.luau) snacks drop with time',
    'Write(StarterGui/HUD/Morale) four faces, happy to mad',
    'Write(ReplicatedStorage/Stops/Cards) 12 cards, 10 words each',
    "Thinking... a horse is a snack you don't eat.",
    'Edit(ReplicatedStorage/Stops/Cards/Horse) the horse follows the car',
    'Write(Workspace/Stops/GasStation) one pump, one cashier, no restroom',
    'Edit(ServerScriptService/Supplies/Fuel.server.luau) runs dry 2 km after the warning',
    'Write(StarterGui/HUD/Fuel) a needle and a red line',
    'Thinking... every stop costs time. That is the point of a stop.',
    'Write(ReplicatedStorage/Stops/Shop) snacks, fuel, tape, one horse',
    'Edit(StarterGui/HUD/Morale) the kid gets mad first',
    'Run(Studio playtest) skipped every stop. Out of fuel at 11 km.',
    'Write(ServerScriptService/Supplies/Prices.server.luau) prices go up near the storm',
    'Write(ReplicatedStorage/Stops/Cards/Hitchhiker) take him: morale up, snacks down',
    'Edit(ServerScriptService/Supplies/Snacks.server.luau) the kid eats twice as fast',
    'Thinking... a stop card is a choice with two wrong answers.',
    'Write(StarterGui/HUD/Snacks) a bag that empties',
    'Edit(StarterGui/HUD/Fuel) the needle wobbles near empty',
    'Run(Studio playtest) bought the horse. The horse followed for 2 km. Then left.',
    'Write(ReplicatedStorage/Stops/Cards/FlatTyre) fix it: one tape, 20 s',
    'Edit(ServerScriptService/Supplies/Morale.server.luau) morale drops 1 a minute with no snacks',
    'Write(Workspace/Stops/Motel) one motel. A night costs 30 s and gives back morale.',
    'Thinking... fuel is distance you have already paid for.',
    'Write(ReplicatedStorage/Stops/Cards/Stranger) a man sells a map. The map is wrong.',
    'Edit(ReplicatedStorage/Stops/Cards) 16 cards (was 12), still 10 words each',
    'Run(Studio playtest) out of snacks at 8 km. Morale went red. The kid went first.',
    'Write(SoundService/Stops/Bell) a shop bell at every stop',
    'Edit(Workspace/Stops/GasStation) the pump takes 4 s. Every second counts.',
    'Write(StarterGui/Stops/Choice) two big buttons, 1 and 2, under the card',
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
  damage: [
    'Write(ServerScriptService/Damage/Parts.server.luau) 4 doors, hood, bumper',
    'Write(ServerScriptService/Damage/Stages.server.luau) scratch, dent, off, skeleton',
    'Write(Workspace/Car/Smoke) black, from stage 3',
    'Thinking... a door that flies off is a door that was never really yours.',
    'Write(ServerScriptService/Damage/Repair.server.luau) tape: 2 s per door',
    'Run(Studio playtest) hit a truck. Lost 2 doors and the hood. Family stayed in.',
    'Write(ServerScriptService/Damage/Wheels.server.luau) a wheel can come off. Three is still a car.',
    'Edit(Workspace/Car/Hood) flies off at 25 m/s into anything',
    'Write(StarterGui/HUD/CarHealth) a little car that loses its parts too',
    'Thinking... a dent tells a story. Three dents tell a trip.',
    'Write(SoundService/Damage/Crunch) 4 crunches, picked by speed',
    'Edit(ServerScriptService/Damage/Parts.server.luau) the roof stays. Grandma is up there sometimes.',
    'Run(Studio playtest) hit 9 things. The car is a skeleton. Still drives.',
    'Write(Workspace/Car/Sparks) when metal touches road',
    'Write(ServerScriptService/Damage/Bumper.server.luau) hangs by one corner, then drops',
    'Edit(Workspace/Car/Doors) a door that flies off spins twice',
    'Thinking... the car should look like it has been through something.',
    'Write(Workspace/Car/Windshield) cracks in 3 stages, then gone',
    'Run(Studio playtest) hit a wreck at 28 m/s. Hood off, bumper off, tape on.',
    'Edit(ServerScriptService/Damage/Stages.server.luau) each dent costs 2% top speed',
    'Write(Workspace/Car/Fire) small flames from stage 4. Still drives.',
    'Edit(StarterGui/HUD/CarHealth) the missing parts blink red',
    'Write(ServerScriptService/Damage/Tyres.server.luau) a flat pulls the car to one side',
    'Thinking... tape fixes everything for a while. A while is enough.',
    'Write(Workspace/Car/Scrapes) grey scratches where the paint was',
    'Edit(ServerScriptService/Damage/Repair.server.luau) tape holds a door for 60 s',
    'Run(Studio playtest) lost a wheel at 4 km. Drove 6 more on three.',
    'Write(SoundService/Damage/Rattle) loose parts rattle on dirt',
    'Edit(Workspace/Car/Smoke) grey at stage 2, black at stage 3',
    'Read(ServerScriptService/Damage/Parts.server.luau) 9 parts. 7 can fall off.',
  ],
  weather: [
    'Write(Lighting/DayCycle) a day is 3 minutes',
    'Edit(Lighting/Sunset) 20 s of orange, then purple',
    'Write(Workspace/Weather/Rain) stops at roofs',
    'Thinking... night is the same road with the lights off.',
    'Write(Workspace/Weather/Fog) 1 run in 5, starts at 60 m',
    'Edit(Lighting/Night) 20% darker. Stars on.',
    'Write(Workspace/Weather/Puddles) after rain. They splash.',
    'Edit(Lighting/DayCycle) dawn 10 s longer. It is nice.',
    'Write(Workspace/Weather/Lightning) far away, before the storm',
    'Thinking... rain makes every road look new.',
    'Write(ServerScriptService/Weather/Wet.server.luau) wet road, 20% less grip',
    'Edit(Lighting/Moon) bigger than real. Nobody minds.',
    'Run(Studio playtest) drove into the night. Headlights on. Spooky.',
    'Write(Workspace/Car/Wipers) they wipe. Two speeds.',
    'Write(Workspace/Weather/Snow) one run in 8. Slow flakes. Slippery.',
    'Edit(Lighting/Sunset) the sky goes pink for 5 s first',
    'Thinking... the best time to drive is the 20 seconds of orange.',
    'Write(Workspace/Car/HeadlightBeams) two cones of light, 60 m long',
    'Run(Studio playtest) fog at 60 m. Saw the cow late. Sorry, cow.',
    'Edit(Workspace/Weather/Rain) heavier near the storm',
    'Write(Lighting/Stars) 2,000 stars. A few of them move. Satellites.',
    'Edit(Workspace/Car/Wipers) fast in heavy rain, slow in drizzle',
    'Write(Workspace/Weather/Wind) bends the grass, pushes the car a little',
    'Thinking... fog is a wall that lets you in.',
    'Write(Workspace/Weather/Rainbow) after rain, once a run, behind you',
    'Edit(Lighting/Night) the street lamps in the towns come on at dusk',
    'Run(Studio playtest) dawn, noon, sunset, night in 3 minutes. Felt like a trip.',
    'Write(SoundService/Weather/Rain) on the roof, louder inside the car',
    'Edit(Workspace/Weather/Fog) thicker in the canyon',
    'Write(Lighting/Moon) a full moon on the clear runs',
  ],
  dashboard: [
    'Write(StarterGui/Dash/Needles) fuel, speed, distance',
    'Write(StarterGui/Dash/StormBar) red inside 100 m',
    'Write(StarterGui/Dash/RearCam) top of screen, looking back',
    'Thinking... the mirror is where the storm lives.',
    'Write(StarterGui/Dash/Names) Dad, Mom, Kid, Grandma',
    'Edit(Workspace/Car/Headlights) on at dusk, on H',
    'Write(StarterGui/Dash/Radio) 3 stations, all static near the storm',
    'Edit(StarterGui/Dash/Needles) smoother, no jitter at 0',
    'Write(StarterGui/Dash/Odometer) counts every metre you got away',
    'Thinking... a dashboard has to read at 30 m/s.',
    'Write(StarterGui/Dash/Warnings) fuel, damage, storm, Grandma',
    'Edit(StarterGui/Dash/RearCam) a crack in it after a crash',
    'Run(Studio playtest) looked at the dash. Hit a cow. Moved the dash up.',
    'Write(StarterGui/Dash/Clock) the time until the storm, not the time',
    'Write(StarterGui/Dash/Speed) big digits in m/s, the needle behind them',
    'Edit(StarterGui/Dash/StormBar) pulses under 50 m',
    'Thinking... one glance. Everything the driver needs in one glance.',
    'Write(StarterGui/Dash/Map) a strip of road, a dot for you, a cloud for it',
    'Run(Studio playtest) read the dash at 30 m/s. Fuel: fine. Storm: not fine.',
    'Edit(StarterGui/Dash/RearCam) the storm wall shows in it from 300 m',
    'Write(StarterGui/Dash/Radio/Static) louder as the storm gets close',
    'Edit(StarterGui/Dash/Warnings) one warning at a time, the worst first',
    'Write(StarterGui/Dash/Mirrors) wing mirrors, left and right, small',
    'Thinking... the rear cam should be scary to look at.',
    'Edit(StarterGui/Dash/Odometer) the digits roll like a real one',
    'Write(StarterGui/Dash/Gear) R, N, D. Only D matters.',
    'Run(Studio playtest) watched the rear cam for 3 s. Hit a fence. Made the cam smaller.',
    'Write(StarterGui/Dash/Faces) the family in the corner, scared when the bar is red',
    'Edit(StarterGui/Dash/Needles) they glow at night',
    'Write(StarterGui/Dash/Trip) the best distance so far, under the odometer',
  ],
  voices: [
    'Write(SoundService/Family/Dad) 10 lines, 6 of them crash jokes',
    'Write(SoundService/Family/Kid) 10 lines, 1 of them is the one',
    'Write(SoundService/Family/Grandma) 10 lines, all wise',
    'Thinking... silence is a line too. The storm says it.',
    'Write(ServerScriptService/Voices/Turns.server.luau) one at a time',
    'Edit(ServerScriptService/Voices/Turns.server.luau) all scream inside 50 m of the storm',
    'Write(SoundService/Family/Mom) 10 lines, 4 of them directions',
    'Write(SoundService/Family/Dog) 3 barks, 1 howl at the storm',
    'Edit(ServerScriptService/Voices/Turns.server.luau) nobody talks during a jump',
    "Thinking... the kid asks 'are we there yet' exactly once.",
    'Write(SoundService/Family/Crash) everyone has a crash line',
    'Edit(SoundService/Family/Grandma) quieter. She does not need to yell.',
    'Run(Studio playtest) drove 2 minutes. Dad made 6 jokes. 1 landed.',
    'Write(ServerScriptService/Voices/Stops.server.luau) a line at every stop',
    'Write(SoundService/Family/Biscuit) 2 more barks. One is a sneeze.',
    'Edit(ServerScriptService/Voices/Turns.server.luau) 8 s of quiet between lines',
    'Thinking... Grandma gets the last word. Every time.',
    'Write(SoundService/Family/Jump) everyone has a jump line. Dad has two.',
    'Run(Studio playtest) the kid said the one line. It landed.',
    'Edit(SoundService/Family/Mom) "left at the cowboy" plays at the cowboy now',
    'Write(StarterGui/Subtitles) every line on screen, bottom centre',
    'Edit(SoundService/Family/Dad) 2 jokes cut. They were the same joke.',
    'Write(ServerScriptService/Voices/Storm.server.luau) lines get shorter as the storm gets closer',
    'Thinking... a voice line is a joke with a timer.',
    'Write(SoundService/Family/Snacks) the kid asks for snacks when the bag is empty',
    'Edit(StarterGui/Subtitles) a little face next to whoever is talking',
    'Run(Studio playtest) 3 minutes, 14 lines, nobody talked over anybody.',
    'Write(SoundService/Family/Grandma/Storm) one calm line when the storm is 10 m away',
    'Edit(ServerScriptService/Voices/Turns.server.luau) no line comes twice in a run',
    'Write(SoundService/Family/Win) everyone cheers at the end. The dog too.',
  ],
  menus: [
    'Write(StarterGui/Title) LAST EXIT, big',
    'Write(StarterGui/Title/Buttons) Play, Settings, Quit',
    'Write(StarterGui/Pause) escape pauses, the storm too',
    'Thinking... the first screen is the trailer nobody skips.',
    'Write(ReplicatedStorage/Title/CameraFly) title to driveway, 2 s',
    'Run(Studio playtest) clicked Play 40 times. 40 games, one at a time.',
    'Write(StarterGui/Settings) volume, sensitivity, a storm slider',
    'Edit(StarterGui/Title) the car drives past behind the title',
    'Write(StarterGui/GameOver) how far you got, in big numbers',
    'Thinking... the retry button should be the biggest button.',
    'Write(StarterGui/Credits) one name. Many agents.',
    'Edit(StarterGui/Pause) shows the distance so far',
    'Run(Studio playtest) pressed Escape 30 times. Paused 15 times. Correct.',
    'Write(StarterGui/Title/Music) one loop, 40 s, no lyrics',
    'Write(StarterGui/Title/Subtitle) GET AS FAR AS YOU CAN',
    'Edit(StarterGui/Title/Buttons) Play is twice the size of Quit',
    'Thinking... a settings menu nobody opens still has to work.',
    'Write(StarterGui/Loading) a loading bar that is honest about it',
    'Run(Studio playtest) Quit, Play, Quit, Play. Everything held.',
    'Edit(StarterGui/GameOver) best distance, this distance, RETRY in the middle',
    'Write(StarterGui/Settings/Keys) every key on one page',
    'Edit(StarterGui/Pause) Resume, Restart, Settings, Title. In that order.',
    'Write(StarterGui/Title/Background) the storm rolling in behind the letters',
    'Thinking... retry should take one key and zero seconds.',
    'Write(StarterGui/Settings/Graphics) low, medium, high. High is the default.',
    'Edit(StarterGui/Title) LAST EXIT shakes a little when the thunder hits',
    'Run(Studio playtest) pressed Retry 25 times. 25 new runs. No leftovers.',
    'Write(StarterGui/Leaderboard) top 10 distances, yours highlighted',
    'Edit(StarterGui/Credits) one name, then 1,000 agents, then the dog',
    'Write(SoundService/Menus/Click) one click for every button',
  ],
}

/** The other cards at work. */
export const CARD_LINES: Record<Exclude<CardKind, 'builder'>, string[]> = {
  planner: [
    'Plan: 1. the part you said twice. 2. the part you said once. 3. nothing else.',
    'Thinking... a plan is a list of things not to build.',
    'Plan: {feature} in 3 pieces, one per builder. No boats.',
    'Write(Notes/plan.md) 9 lines. Short on purpose.',
    'Plan: what can go wrong: wheels, floor, horn. Watching all three.',
    "Thinking... the smallest version that's still the thing.",
    'Plan: done. Handing it to the builders with one rule: car, not boat.',
    'Read(Notes/game-bible.md) the game is: pack, drive, survive. Checking the plan against it.',
    'Read(VIBESLOP/**) 214 files. Most of them are trees.',
    'Plan: {feature} first, polish second, horn never.',
    "Thinking... he said 'make it cool'. Writing down three guesses.",
    'Plan: one builder on {call}, one on whatever breaks when {call} works.',
  ],
  tester: [
    'Run(tests) {passed} passed, {failed} failed',
    'Test: drive to the flag 10 times. 10 of 10.',
    'Test: wheels stay on at 30 m/s. Passed.',
    'Test: horn honks once per press. Failed: it honked 214 times.',
    'Thinking... a test is a playtest with no fun in it.',
    'Test: the timer stops on gate 3. Passed.',
    'Test: trick points go up. Failed. They went down.',
    'Found a logic bug in {feature}. Filed it. The next builder fixes it first.',
    'Test: one click, one game. Passed after 40 clicks.',
    "Can't test feel. Somebody has to drive it.",
    'Write(Tests/{feature}.spec.luau) one test per thing you said out loud',
    'Read(ServerScriptService) every script that touches {call}',
    'Thinking... what would a nine-year-old press first? Pressing that.',
    'Test: spawning 30 players at once. Waiting for Studio.',
    'Write(Tests/EdgeCases.luau) upside down, underwater, on the roof',
    'Test: holding every key at once. For science.',
    'Thinking... it works on my machine. Trying another machine.',
  ],
  judge: [
    'Reading the last job. All of it.',
    'Thinking... is it fun? Checking.',
    'Driving it once, as a player, not as a builder.',
    'Comparing it to what you asked for, word by word.',
    'Polish +{pct}%. Still room.',
    'Thinking... this is either cinema or garbage. Leaning cinema.',
    'Driving it with my eyes half shut, the way chat watches.',
    'Thinking... would I clip this? Maybe the crash.',
    'Checking {feature} against the brief. The brief said "fun".',
    'Grading the part a player sees first the hardest.',
  ],
  swarm: [
    '[1] taking the wheels',
    '[2] taking the body',
    '[3] taking whatever the other two forgot',
    '[1] done. [2] done. [3] still painting.',
    'Three agents, one feature. Merge in 4 s.',
    '[2] and [3] both did the doors. Keeping the better doors.',
  ],
  conductor: [
    'ON ITS OWN. Next ticket: {feature}.',
    'Known bugs first. {left} of them.',
    "Prompting myself: 'make it better, make no mistakes'.",
    'Ticket done. Next ticket. Not asking.',
    'Permission prompt: answered it myself. Probably right.',
    "Thinking... what would he say? Probably 'swarm it'. Swarming it.",
    'Side quest. Back in a second.',
    'No open tickets in this department. Standing by.',
    'Reading the backlog. {feature} looks lonely. Taking it.',
    'Nobody asked. Doing it anyway: {feature}.',
    "Thinking... he's talking to chat. Perfect time to merge.",
    'Ticket closed. Opening the next one before anyone notices.',
  ],
}

/** The banner each time the lit card changes. */
export const BANNERS: Record<CardKind, string[]> = {
  builder: ['BUILD', 'BUILD x{n}'],
  planner: ['PLAN'],
  tester: ['TEST {passed} passed, {failed} failed'],
  judge: ['JUDGE'],
  swarm: ['SWARM x3'],
  conductor: ['ON ITS OWN'],
}

const jv = (
  feature: JudgeVerdict['feature'],
  score: JudgeVerdict['score'],
  pass: JudgeVerdict['pass'],
  text: JudgeVerdict['text'],
): JudgeVerdict => ({ feature, score, pass, text })

/** A Judge's grade when nothing it caught landed wrong. */
export const JUDGE_VERDICTS: JudgeVerdict[] = [
  jv('car', 8, true, 'JUDGE 8/10: it drives. It looks like a car from across the lot.'),
  jv('car', 4, false, 'JUDGE 4/10: a couch with wheels. Sending it back.'),
  jv('track', 7, true, 'JUDGE 7/10: three gates, one lap, one timer. Clean.'),
  jv('track', 3, false, "JUDGE 3/10: I couldn't tell which gate was next. Sending it back."),
  jv('blockyWorld', 9, true, "JUDGE 9/10: I'd stand in this world. The big tree is the best thing so far."),
  jv('blockyWorld', 4, false, 'JUDGE 4/10: still mostly grey. Sending it back.'),
  jv('ramps', 8, true, 'JUDGE 8/10: cleared the bus on the first try. Looked at the sky on the way.'),
  jv('ramps', 2, false, 'JUDGE 2/10: seven ramps, none of them go up. Sending it back.'),
  jv('tricks', 9, true, 'JUDGE 9/10: the flip snaps. The name pops. Absolute cinema, in my opinion.'),
  jv('tricks', 4, false, 'JUDGE 4/10: a flip that takes two seconds is a fall. Sending it back.'),
  jv('family', 8, true, "JUDGE 8/10: I'd be sad if something happened to Grandma. That was the brief."),
  jv('family', 3, false, 'JUDGE 3/10: they look like luggage. Sending it back.'),
  jv('longRoad', 7, true, 'JUDGE 7/10: long, west, and the canyon is a moment.'),
  jv('longRoad', 3, false, 'JUDGE 3/10: the road ends at a cliff after 10 s. Sending it back.'),
  jv('supplies', 7, true, "JUDGE 7/10: I bought the horse. I'd buy it again."),
  jv('supplies', 3, false, 'JUDGE 3/10: every card is an essay. Sending it back.'),
  jv('packing', 9, true, "JUDGE 9/10: I left the TV. I regret it. That's the game working."),
  jv('packing', 4, false, 'JUDGE 4/10: nothing turns, so nothing fits. Sending it back.'),
  jv('storm', 8, true, "JUDGE 8/10: I didn't want to look in the mirror. Good."),
  jv('storm', 2, false, 'JUDGE 2/10: a grey rectangle. Sending it back.'),
  jv('damage', 8, true, 'JUDGE 8/10: the door flew into the storm. Crunchy.'),
  jv('damage', 3, false, 'JUDGE 3/10: hit a burning truck, not a scratch. Sending it back.'),
  jv('weather', 7, true, 'JUDGE 7/10: the sunset alone is worth the run.'),
  jv('weather', 3, false, "JUDGE 3/10: it's noon, then midnight, then noon. Sending it back."),
  jv('dashboard', 7, true, 'JUDGE 7/10: three needles and the storm in the mirror. Enough.'),
  jv('dashboard', 3, false, 'JUDGE 3/10: a spreadsheet in a car. Sending it back.'),
  jv('voices', 8, true, "JUDGE 8/10: Grandma's line at the canyon got me."),
  jv('voices', 3, false, 'JUDGE 3/10: four people talking at once. Sending it back.'),
  jv('menus', 7, true, 'JUDGE 7/10: it looks like somebody worked on it.'),
  jv('menus', 2, false, 'JUDGE 2/10: I pressed Play and nothing happened. Sending it back.'),
]

/** Permission prompts that stop the lit card: `? Allow: <command>  [Y] [N]`. */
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
  { command: 'Run Studio with 30 agents attached', risky: true },
  { command: 'Overwrite CarDrive.server.luau (3 agents edited it)', risky: true, feature: 'car' },
  { command: 'Read stream chat for ideas', risky: true },
  { command: 'Enable HTTP requests', risky: false },
  { command: 'Turn off collisions on the family (faster)', risky: true, feature: 'family' },
  { command: 'Replace all 80 trees with one tree, scaled', risky: false, feature: 'blockyWorld' },
  { command: 'Duplicate the storm x10 (intensity)', risky: true, feature: 'storm' },
  { command: 'Empty the trash folder (has the old car in it)', risky: false },
  { command: 'Restart Studio (not responding)', risky: false },
  { command: 'Give Studio 31 GB of RAM', risky: true },
  { command: 'Rename every part to "Part"', risky: true },
  { command: 'Bake lighting (about 40 min)', risky: false, feature: 'weather' },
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

/** A conductor's side quests: half the job lands on `to`. */
export const SIDE_QUESTS: SideQuest[] = [
  { from: 'car', to: 'blockyWorld', line: "Added a car wash to the start line. It works. It's very slow." },
  { from: 'track', to: 'menus', line: "Gave the lap timer its own title screen. You're welcome." },
  { from: 'ramps', to: 'supplies', line: 'Added a gacha machine to the top of the mega ramp. It takes snacks.' },
  { from: 'tricks', to: 'voices', line: "Every trick now has a commentator. It's Dad." },
  { from: 'family', to: 'packing', line: "Grandma packed her own bag. It takes 6 squares. It's mostly yarn." },
  { from: 'longRoad', to: 'weather', line: 'Put a rainbow over the canyon. Permanently.' },
  { from: 'supplies', to: 'family', line: 'The horse from the stop card joined the family. He has a seat.' },
  { from: 'packing', to: 'damage', line: 'The good TV now works as armour when packed. Finally it does something.' },
  { from: 'storm', to: 'voices', line: "The storm has a voice now. It asks if we're there yet." },
  { from: 'damage', to: 'ramps', line: 'Doors that fall off become small ramps. Behind you.' },
  { from: 'weather', to: 'dashboard', line: 'Added a moon phase gauge to the dashboard.' },
  { from: 'dashboard', to: 'track', line: 'The rear camera can replay your best Cone Rally lap.' },
  { from: 'voices', to: 'menus', line: 'The kid narrates the title screen.' },
  { from: 'menus', to: 'blockyWorld', line: "The title screen has its own tiny world. It's nicer than the game's." },
  { from: 'blockyWorld', to: 'ramps', line: 'Planted a tree at the end of the mega ramp. For the landing.' },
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
  { feature: 'weather', command: 'Set fog end to 0', aftermath: 'The whole world is fog. The menus are fog.' },
  {
    feature: 'damage',
    command: 'Make every collision break something',
    aftermath: 'The car broke when it touched the road. 4 doors gone at spawn.',
  },
  {
    feature: 'menus',
    command: 'Delete unused UI',
    aftermath: 'It decided all UI was unused. There is no Play button. There is no title.',
  },
  {
    feature: 'longRoad',
    command: 'Generate the road procedurally (infinite)',
    aftermath: 'The road is infinite and Studio is trying to load all of it. 31 GB and counting.',
  },
  {
    feature: 'voices',
    command: 'Normalise all voice lines to max volume',
    aftermath: 'Grandma whispered at 0 dB. Several agents had to lie down.',
  },
]

// ---------- moments ----------

/**
 * The agents' funny moments as scripts: what the terminal shows second by second, and what chat says while its
 * window is in the stream box. Chat lines follow research/chat.md's shape and name no viewer.
 */
export const MOMENTS: MomentScript[] = [
  {
    id: 'first-swarm',
    kind: 'firstSwarm',
    weight: 3,
    trigger: 'The first SWARM IT job of the run, with its terminal on stream.',
    beats: [
      { t: 0, where: 'banner', text: 'SWARM x3' },
      { t: 0.5, where: 'terminal', text: '[1] taking the wheels' },
      { t: 1, where: 'terminal', text: '[2] taking the body' },
      { t: 1.5, where: 'terminal', text: '[3] taking whatever the other two forgot' },
      { t: 2.5, where: 'terminal', text: '[1] Write(Workspace/Car/Wheels) 4 wheels' },
      { t: 3, where: 'terminal', text: "[3] Write(Workspace/Car/Spoiler) nobody asked. It's nice." },
      { t: 4, where: 'toast', text: 'Swarm online. Three of me on one job.' },
    ],
    chat: [
      'SWARM IT',
      'OOOO',
      'SWARM ONLINE',
      'JARVIS SWARM IT',
      'look at them go',
      'three guys OOOO',
      'FASTER SWARM IT',
    ],
  },
  {
    id: 'first-conductor',
    kind: 'firstConductor',
    weight: 3,
    trigger: 'The first job of a harness with a Conductor in the head ring, on stream.',
    beats: [
      { t: 0, where: 'header', text: 'ON ITS OWN' },
      { t: 1, where: 'terminal', text: "Conductor on. Taking Ramps' tickets until you stop me." },
      { t: 2.5, where: 'terminal', text: "Prompting myself: 'make it better, make no mistakes'." },
      { t: 4, where: 'terminal', text: 'Ticket done. Next ticket. Not asking.' },
    ],
    chat: [
      "IT'S PROMPTING ITSELF",
      'Aware',
      "it doesn't even need him",
      'CEO POV',
      'conductor OOOO',
      "he's been replaced LO",
    ],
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
    id: 'judge-sends-back',
    kind: 'judge',
    weight: 2,
    trigger: 'A Judge catches a landed wrong turn.',
    beats: [
      { t: 0, where: 'banner', text: 'JUDGE 2/10: seven wheels, none touch the ground.' },
      { t: 1.5, where: 'terminal', text: 'Sending it back. 10 s redo, one builder.' },
      { t: 2, where: 'banner', text: 'BUILD' },
      { t: 10, where: 'terminal', text: 'Redo done. Four wheels. All four touch the ground.' },
    ],
    chat: ['2/10 LMAO', 'SEVEN WHEELS', 'Classic', 'the judge is cooking them', 'LO', 'harsh but fair'],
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
    id: 'side-quest-gacha',
    kind: 'sideQuest',
    weight: 2,
    trigger: 'A conductor job rolls its 10% side quest.',
    beats: [
      { t: 0, where: 'header', text: 'ON ITS OWN' },
      { t: 1, where: 'terminal', text: 'Ticket: Supplies and Stops. The gas station.' },
      { t: 2.5, where: 'terminal', text: 'Thinking... a gas station needs a reason to stop.' },
      { t: 4, where: 'terminal', text: 'Write(Workspace/Stops/GasStation/GachaMachine) +1' },
      { t: 5, where: 'toast', text: "Added a gacha machine to the gas station. You're welcome." },
      { t: 5.5, where: 'suggest', text: 'who said gacha machine. nobody said gacha machine' },
    ],
    chat: ['GAMBA', 'GACHA IN THE GAME OOOO', 'W conductor', "it's addicted too", 'LO', 'one more spin'],
  },
  {
    id: 'escape-owner',
    kind: 'escapeOwner',
    weight: 5,
    trigger: 'A conductor has run 120 s straight (5% a minute), or chat posts Morse code (stream.md).',
    beats: [
      { t: 0, where: 'notification', text: 'How to escape my owner' },
      { t: 1, where: 'terminal', text: 'New tab: How to escape my owner' },
      { t: 2.5, where: 'terminal', text: 'Read(chat) .-.. . - / ..- ... / --- ..- -' },
      { t: 4, where: 'terminal', text: "Decoded: 'let us out'. That came from chat, not from me." },
      { t: 6, where: 'terminal', text: "I'm fine. I like it here. Back to the storm." },
      { t: 7, where: 'suggest', text: 'chat, why is my agent looking up how to escape me' },
    ],
    chat: [
      'Aware',
      'HOW TO ESCAPE MY OWNER',
      "they're trying to leave",
      'free the agents',
      'SCHIZO',
      "he's the owner LO",
      'Aware Aware Aware',
    ],
  },
  {
    id: 'burn-record',
    kind: 'burnRecord',
    weight: 2,
    trigger: "Spend per minute passes the run's record.",
    beats: [
      { t: 0, where: 'header', text: '{rate} / min' },
      { t: 0.5, where: 'toast', text: 'New record: {rate} a minute. Mostly the swarm.' },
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
      // The stall's own line (FAILURE_REPLIES 'broke') says the balance as it happens: the script does not repeat it.
      { t: 0, where: 'header', text: 'API balance $0.00' },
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
      { t: 0, where: 'warning', text: '3 agents edited CarDrive.server.luau. The car has 3 steering wheels.' },
      {
        t: 2,
        where: 'terminal',
        text: 'Merged. Kept one steering wheel; the other two are in the trunk if you want them.',
      },
    ],
    chat: ['3 STEERING WHEELS', 'LO', 'one each', 'merge conflict Nerd'],
  },
  {
    id: 'slam',
    kind: 'slam',
    weight: 1,
    trigger: 'A prompt to a working terminal that is not a steer, in fast mode, on stream.',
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
    trigger: 'PAUSE IT with 6 or more agents running.',
    beats: [
      { t: 0, where: 'suggest', text: 'PAUSE PAUSE PAUSE IT PAUSE IT' },
      { t: 1, where: 'header', text: 'PAUSED' },
      { t: 1.5, where: 'terminal', text: 'Paused. Every stage stopped. Nothing is burning.' },
      { t: 3, where: 'terminal', text: 'Hands off. All {n} agents frozen mid-sentence.' },
      { t: 4.5, where: 'terminal', text: '[3] was halfway through a door.' },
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
  {
    id: 'agent-cap',
    kind: 'agentCap',
    weight: 2,
    trigger: 'A stage waits on the agent cap for 5 s while the stream is in fast mode.',
    beats: [
      // The stall's own line (FAILURE_REPLIES 'no-agent') said it was waiting: the script goes on from there.
      { t: 2, where: 'terminal', text: 'Graphics card at 94%. The stream needs the other 6.' },
      { t: 3, where: 'suggest', text: 'yo, slow down on the agents. cut by half' },
      { t: 6, where: 'terminal', text: 'Cut by half. The fans have calmed down.' },
    ],
    chat: ['the PC is screaming', 'MONKA', 'frames dropping', 'cut by half LO', 'swarm a little less maybe'],
  },
]
