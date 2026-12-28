// Streamer Mode: the coding loop's words, and the one place where Claude's voice and his prompts are written.
//
// - Prompts the game suggests for the player to type, in xQc's voice: per feature, stage and rung, per known bug, the
//   steer for every wrong turn, any feature at a rung, and the loop's events. Short ones are typed shouts of 12 to 64
//   characters; long ones are rambles. He is loud and short and misspells nothing on purpose.
// - What Claude prints. Claude is earnest, literal, and precise about the wrong thing: "4 wheels. Counted twice.",
//   "Flag reached. Flag unmoved." A line is dry and about a thing one can see. It is never wise and sums nothing up.
//   In a card a tool line shows only what stands after the brackets, so that has to be funny alone.
// - What chat says to the terminals' moments that content/chat.ts has no lines for.
//
// Nothing comes twice before the rest of its list has been said (sim/systems/agents/words.ts fresh): a list may grow.
// Lines with a comment naming their source are xQc's own words, verbatim in research/prompts.md. `{name}` placeholders
// are filled by the simulation (PLACEHOLDERS lists them).
import type { BugId, Department, FeatureId, Tier } from '../builds'

/** The rung of his temper a suggestion is written at, by a feature's trouble. */
export type Rung = 'calm' | 'problem' | 'crisis' | 'caps' | 'apology' | 'praise'

/** short: a typed shout, 12 to 64 characters. long: a ramble. */
export type Form = 'short' | 'long'

/** The loop's events that change what he types next. */
export type PromptEvent = 'kickoff' | 'tierUp' | 'explosion'

/** The loop's events that Claude has a word on. */
export type ReplyEvent = 'kickoff' | 'slam' | 'pause' | 'unpause' | 'fastOn' | 'fastOff'

/** The terminals' moments. */
export type MomentKind = 'steer' | 'explosion' | 'burnRecord' | 'tierUp' | 'itsBack' | 'broke' | 'mergeConflict'
  | 'slam' | 'pause' | 'permission' | 'crash' | 'oneshot'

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
export interface EventPrompt { event: PromptEvent; rung: Rung; form: Form; text: string; tier?: Tier; real?: true }
/**
 * A wrong turn: `turn` in the warning colour, `follow` down the wrong path, `steer` the red suggestion for its window,
 * `steered` the answer to the steer, `landed` the line when nobody steers.
 */
export interface WrongTurn {
  id: string
  feature: FeatureId
  turn: string
  follow: string[]
  steer: string
  steered: string
  landed: string
}
/**
 * A permission prompt. One with a `boom` is risky: allowed, it may do that. `feature`: asked only at work on it.
 * `game`: only while VIBESLOP is about cars, or about the mouse.
 */
export interface PermissionPrompt { command: string; boom?: string; feature?: FeatureId; game?: 'cars' | 'mouse' }
/** A line for him to type, `t` seconds after its moment. */
export interface MomentBeat { t: number; text: string }
/** What a moment gives him to type, if anything, and what chat says while it can see it. */
export interface MomentScript { kind: MomentKind; beats: MomentBeat[]; chat: string[] }

/** Every placeholder the lines use. A line with any other is shown with its braces. */
export const PLACEHOLDERS = ['{feature}', '{call}', '{guys}', '{pct}', '{cost}', '{secs}', '{left}'] as const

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
  fp('wheel', 'first', 'calm', 'short', 'car guys. you make cheese now. one wheel. go'),
  fp('wheel', 'first', 'calm', 'long', "Okay, listen, car guys. There's no more cars. I deleted the cars. You're the " +
    'cheese guys now, congratulations. I want one wheel of cheese, a big one, orange, with holes in it, and red wax ' +
    "on the outside. And it's heavy, right? It takes a second to get going and it takes longer to stop. And one " +
    'wedge is missing, so every time it goes around it goes thunk. The thunk is the best part. If anybody fixes the ' +
    "thunk, they're fired."),
  fp('wheel', 'more', 'calm', 'short', 'the cheese should feel heavier. like 30% heavier'),
  fp('wheel', 'more', 'calm', 'short', 'more holes. but not so many that it looks sick'),
  fp('wheel', 'more', 'calm', 'short', 'when it rolls there should be crumbs. little crumbs'),
  fp('wheel', 'more', 'calm', 'short', 'shinier wax. I want to see my face in the cheese'),
  fp('wheel', 'more', 'calm', 'long', 'Okay so the cheese. The cheese rolls, it goes thunk, good. But it feels like ' +
    "a balloon. It's a wheel of cheese, it weighs more than me. When I let go of the key it should keep going for a " +
    "bit, like it doesn't care about me. And going downhill I want to be scared of it. Like I'm not driving the " +
    'cheese, the cheese is driving. Tell the car guys.'),
  fp('wheel', 'more', 'calm', 'long', 'Okay, the crumbs. When it rolls there should be crumbs, little ones, yellow, ' +
    "flying off the back. And after a big fall, more crumbs, like it got hurt. And if you look behind you there's a " +
    "line of cheese all the way down the mountain, so you see where you've been. Like that story with the bread and " +
    'the two kids. But with cheese. And nobody gets eaten. Car guys.'),
  fp('wheel', 'more', 'problem', 'short', 'it rolls like a beach ball. we have a problem'),
  fp('wheel', 'more', 'problem', 'short', "that's not a cheese, that's a pizza. big problem"),
  fp('wheel', 'more', 'problem', 'long', 'Okay, car guys, we have a big problem. We have a big problem. I showed the ' +
    "cheese to chat and the whole chat said pizza. Pizza! It's flat, it's yellow, there's a slice missing, so yeah, " +
    "it's a fucking pizza. A cheese is thick. Like this thick, I'm showing you with my hands. And the holes go in. " +
    "They're not dots. Make it thick, make the holes go in, and if one guy in chat says pizza again, we start over."),
  fp('wheel', 'more', 'crisis', 'short', 'we are in a crisis. it rolls uphill. by itself'),
  fp('wheel', 'more', 'crisis', 'long', 'Okay, we are in a crisis. We ring all the alarms. The cheese is rolling up ' +
    "the hill. Up. By itself. I'm not touching anything, look, these are my hands. Everybody stop what you're doing. " +
    "I don't care about the wax, I don't care about the holes. A cheese goes down. That's the one thing a cheese " +
    'knows. Car guys, get it back here.'),
  fp('wheel', 'more', 'caps', 'short', 'ROUND. HEAVY. ORANGE. IT IS A CHEESE'),
  fp('wheel', 'more', 'caps', 'short', 'WHERE IS THE THUNK. WHO TOUCHED THE THUNK'),
  fp('wheel', 'more', 'apology', 'short', 'okay the cheese is perfect. I yelled at a cheese'),
  fp('wheel', 'more', 'praise', 'short', 'the thunk is cinema. nobody touch the thunk'),
  fp('wheel', 'more', 'praise', 'short', 'I would eat that. 1 of 1. keep that cheese'),
  fp('wheel', 'finish', 'calm', 'short', 'finish the cheese. holes, wax, thunk. no mistakes'),
  fp('wheel', 'finish', 'calm', 'short', 'last bit of the cheese. then nobody opens it again'),
  fp('mouse', 'first', 'calm', 'short', 'a mouse. it stands on the cheese. give it a helmet'),
  fp('mouse', 'first', 'calm', 'short', 'graphics guys. small brown mouse. round. very calm'),
  fp('mouse', 'first', 'calm', 'long', "Okay, listen, graphics guys. On top of the cheese there's a mouse. Small, " +
    "round, brown. It stands on the wheel and it trots, and the wheel goes around under it. And it's got a helmet, a " +
    "yellow one, like on a building site, and it's one size too big. And the mouse never panics. Everything's going " +
    "wrong and the mouse is like, okay. I panic. The mouse doesn't. That's the whole character. Make people love " +
    'this mouse.'),
  fp('mouse', 'more', 'calm', 'short', 'the helmet should be bigger. like one size bigger'),
  fp('mouse', 'more', 'calm', 'short', 'longer tail. it steers with the tail, right?'),
  fp('mouse', 'more', 'calm', 'short', 'when he falls the helmet stays on. always. rule one'),
  fp('mouse', 'more', 'calm', 'short', "give him a face like nothing's wrong. ever"),
  fp('mouse', 'more', 'calm', 'long', 'Okay so the mouse. The mouse is good, I like the mouse. But when we fall he ' +
    'has to do something with his arms. And when I lean, the mouse leans, right? You have to see it on the mouse ' +
    "when it's about to go wrong. Not a number, not a bar. The mouse. And when he jumps he holds the helmet with " +
    "both hands. Both. If it's one hand I'm sending it back. Graphics guys."),
  fp('mouse', 'more', 'calm', 'long', 'Okay, the little stuff. When I stop for a second, the mouse should do ' +
    "something. Scratch himself. Look at his feet. Fix the helmet. Not a dance! If that mouse does a dance I'm " +
    'deleting the folder. Just like a guy waiting for a bus. And when I start again he goes, oh, okay, and he trots. ' +
    "That's it. That's the whole update."),
  fp('mouse', 'more', 'problem', 'short', 'the mouse looks like a potato. we have a problem'),
  fp('mouse', 'more', 'problem', 'short', 'the mouse is looking at me. why is he looking at me'),
  fp('mouse', 'more', 'problem', 'long', "Okay, graphics guys, we have a big problem. We have a big problem. It's a " +
    "potato. I asked for a mouse and I got a potato with ears. And you put a helmet on it, so now it's a potato with " +
    "a job. A mouse has a nose. It goes to a point, right? It's got whiskers. It's got a tail that comes out of the " +
    'back, the back, not the side. Look at a picture of a mouse. One picture. Then do that.'),
  fp('mouse', 'more', 'crisis', 'short', 'crisis. the mouse has no neck. everybody on the neck'),
  fp('mouse', 'more', 'caps', 'short', 'EARS. TAIL. HELMET. THAT IS A MOUSE'),
  fp('mouse', 'more', 'caps', 'short', 'THE HELMET GOES ON THE HEAD. ON. THE. HEAD'),
  fp('mouse', 'more', 'caps', 'long', 'NO. NO NO NO. The helmet. WHERE IS THE HELMET. I said the helmet stays on. ' +
    "It's rule one. We only have one rule and it's the helmet. He falls four meters, he lands, and he's bald. He's " +
    "not bald, but you know what I mean. HELMET. ON. HEAD. ALWAYS. Every graphics guy. I'm so calm right now."),
  fp('mouse', 'more', 'apology', 'short', "okay the mouse is cute. I'm sorry, mouse"),
  fp('mouse', 'more', 'praise', 'short', 'look at him. look at the helmet. nobody touch him'),
  fp('mouse', 'more', 'praise', 'short', 'that mouse is the main character. 1 of 1'),
  fp('mouse', 'finish', 'calm', 'short', 'finish the mouse. ears, tail, helmet. no mistakes'),
  fp('mouse', 'finish', 'calm', 'short', 'the mouse gets done now. both hands on the helmet'),
  fp('balance', 'first', 'calm', 'short', 'it wobbles. you lean. you fall off. that is the game'),
  fp('balance', 'first', 'calm', 'short', 'functionality guys. A leans left, D leans right. go'),
  fp('balance', 'first', 'calm', 'long', 'Okay, listen, functionality guys. This is the real game now. The cheese ' +
    'wobbles. You press A or D and you lean, and if you lean too late you fall off. But it has to warn me, right? It ' +
    "wobbles for a bit before it goes, so I can save it, and chat can scream at me. And when I fall I don't die. " +
    "There's no game over. I fall down the mountain, the cheese comes after me, and we keep going. And everybody saw " +
    'it.'),
  fp('balance', 'more', 'calm', 'short', 'wobble longer before it falls. like a second longer'),
  fp('balance', 'more', 'calm', 'short', 'when I save it, big moment. arms, sparks, everything'),
  fp('balance', 'more', 'calm', 'short', 'longer falls. and funnier. and then longer again'),
  fp('balance', 'more', 'calm', 'short', 'first ramp easier. my mom has to be able to do it'),
  fp('balance', 'more', 'calm', 'long', 'Okay so the balance. When I save it, it feels so good. Keep that. But the ' +
    'first part has to be easy. My mom should be able to do the first ramp. My mom holds the mouse with two hands, ' +
    "right? The computer mouse. So on the first ramp you almost can't fall. And then it gets worse, slowly, so she " +
    "doesn't notice. Functionality guys, make it work for my mom."),
  fp('balance', 'more', 'calm', 'long', "Okay, the falling. The falling is the best part of the game and it's too " +
    "short. I fall, boom, I'm on a ledge, it's over. No. I want to bounce off something. I want to bounce off the " +
    "bus. I want to think it's over, and then the cheese hits me. And then I get up and I'm fine, in like two " +
    'seconds, no loading, no menu. Give me the bus. Functionality guys.'),
  fp('balance', 'more', 'problem', 'short', 'I fall off and I did nothing. we have a problem'),
  fp('balance', 'more', 'problem', 'short', "it's too easy. I ate a sandwich. fix it"),
  fp('balance', 'more', 'problem', 'long', "Okay, functionality guys, we have a big problem. It's too easy. I let go " +
    'of the keyboard. I made a sandwich. I ate half the sandwich. I came back, and I was higher than before. The ' +
    "mouse did it alone! So what am I doing here? I'm the streamer, I'm supposed to be the one who's suffering. Make " +
    'it wobble more. Not so much that I cry. Like right before that.'),
  fp('balance', 'more', 'crisis', 'short', 'crisis. I have been on the same ramp for an hour'),
  fp('balance', 'more', 'crisis', 'long', "Okay, this is a crisis. Alert mode. I've been on the same ramp for an " +
    "hour. An hour! I know every plank on this ramp. I gave them names. Chat is giving me advice now, and it's good " +
    "advice, that's how bad it is. Either I'm bad at my own game or somebody touched a number. And I'm not bad at my " +
    'own game. So who touched the number? Functionality guys. Who.'),
  fp('balance', 'more', 'caps', 'short', 'LEFT. I LEANED LEFT. IT WENT RIGHT. LEFT'),
  fp('balance', 'more', 'caps', 'short', 'I DID NOT TOUCH IT. IT FELL. BY ITSELF'),
  fp('balance', 'more', 'apology', 'short', 'okay that one was me. I leaned wrong. my bad'),
  fp('balance', 'more', 'praise', 'short', 'that save. THAT SAVE. nobody change a number'),
  fp('balance', 'more', 'praise', 'short', 'I fell 20 meters and I was laughing. keep it'),
  fp('balance', 'finish', 'calm', 'short', 'finish the balance. wobble, lean, save. lock in'),
  fp('balance', 'finish', 'calm', 'short', 'last bit of the balance. then hands off the numbers'),
  fp('jump', 'first', 'calm', 'short', 'hold space, it crouches. let go, it jumps. go'),
  fp('jump', 'first', 'calm', 'short', 'the whole cheese jumps. with the mouse. on space'),
  fp('jump', 'first', 'calm', 'long', 'Okay, listen, functionality guys. Jumping. I hold space and the mouse goes ' +
    "down, flat, like it's loading. I let go and the whole cheese jumps. The longer I hold, the higher it goes. And " +
    "here's the good part. You know the missing wedge, the thunk? If I let go exactly on the thunk, it flies. Like " +
    "really flies. Every other jump is fine. That one is insane. And we don't tell anybody. They'll find it."),
  fp('jump', 'more', 'calm', 'short', 'the thunk jump should go higher. like 20% higher'),
  fp('jump', 'more', 'calm', 'short', 'crouch lower. like he is hiding from somebody'),
  fp('jump', 'more', 'calm', 'short', 'more time in the air. so I can say something'),
  fp('jump', 'more', 'calm', 'short', 'if I touch the edge it counts. be nice about it'),
  fp('jump', 'more', 'calm', 'long', 'Okay so the jump. I like the jump. But when I land, help me a little bit. Not ' +
    "a lot. If the wheel touches the edge, it counts, pull it up. Don't write it anywhere, don't make a sound, just " +
    "pull it up. And if I miss, I want to see how far down I'm going. A good long fall is better than a good jump, " +
    'honestly. Chat lives for it.'),
  fp('jump', 'more', 'calm', 'long', "Okay, the air. When I'm in the air there's nothing to do. I'm just there. So " +
    "the mouse holds the helmet, good, and I want to turn a little bit, like I'm helping. I know it doesn't help. " +
    "When I play I lean in my chair. That doesn't help either. But if I press left in the air and nothing happens, I " +
    'feel stupid. A little bit of left. Like 10%. Functionality guys.'),
  fp('jump', 'more', 'problem', 'short', 'I jump and it goes one centimeter. big problem'),
  fp('jump', 'more', 'problem', 'short', 'the last gap is impossible. did anybody try it'),
  fp('jump', 'more', 'problem', 'long', "Okay, functionality guys, we have a big problem. The last gap. I've tried " +
    "it 40 times. Forty. And I'm just asking, did anybody here do the gap? One guy? Put your hand up. Nobody. So you " +
    "built a gap and nobody tried the gap. Make it smaller. Like half a meter. And don't remove it. I know you. " +
    "You're going to say you fixed it and there's going to be a fucking bridge."),
  fp('jump', 'more', 'crisis', 'short', 'crisis. he jumps and the cheese stays. alert mode'),
  fp('jump', 'more', 'caps', 'short', 'SPACE. IS. JUMP. SPACE. IS. JUMP'),
  fp('jump', 'more', 'caps', 'short', 'DO NOT REMOVE THE GAP. FIX THE JUMP'),
  fp('jump', 'more', 'apology', 'short', 'I made the gap. okay. it was me the whole time. sorry'),
  fp('jump', 'more', 'praise', 'short', 'that jump was cinema. did you see the helmet'),
  fp('jump', 'more', 'praise', 'short', 'I hit the thunk. I FLEW. nobody touch that'),
  fp('jump', 'finish', 'calm', 'short', 'finish the jump. crouch, thunk, land. no mistakes'),
  fp('jump', 'finish', 'calm', 'short', 'three gaps. all of them possible. then it is done'),
  fp('heap', 'first', 'calm', 'short', 'a mountain. out of everything I deleted. pile it up'),
  fp('heap', 'first', 'calm', 'short', 'island guys. empty the trash folder. upwards'),
  fp('heap', 'first', 'calm', 'long', 'Okay, listen, island guys. You know the trash folder? With the wagon in it, ' +
    "and the car, and the cones, and the ramps? Take it all out and make a mountain. That's the level. You start at " +
    'the bottom on the grey plates, and you roll up past the wagon, past the cars, past all that shit, and at the ' +
    "very top is the green thing. The same green thing. I paid for all of that, and I'm not paying for it twice."),
  fp('heap', 'more', 'calm', 'short', 'make the heap taller. I want to see down. way down'),
  fp('heap', 'more', 'calm', 'short', 'put the wagon where I can roll over it'),
  fp('heap', 'more', 'calm', 'short', 'more cones. where a cone makes no sense'),
  fp('heap', 'more', 'calm', 'short', 'wide ledges at the bottom. the top can be mean'),
  fp('heap', 'more', 'calm', 'long', "Okay so the heap. The heap looks good. But I need to see where I'm going, " +
    "right? From anywhere on it I look up and there's the green thing. And I look down and there's everything I fell " +
    "past. And make the ledges at the bottom wide. If somebody falls off at the bottom it's not funny, it's just " +
    'sad. The top can be mean. At the top I want one plank. One.'),
  fp('heap', 'more', 'calm', 'long', "Okay, little updates for the island guys. I want to know what I'm rolling " +
    "over. Like, oh, that's the bus. That's the wagon. That's Grandma's suitcase. Put the good TV in there " +
    "somewhere, and it's still on. And the cars are upside down, all of them, wheels up. Except one. One is the " +
    'right way up and the lights are on, and nobody knows why. Go.'),
  fp('heap', 'more', 'problem', 'short', 'I cannot see where to go. we have a problem'),
  fp('heap', 'more', 'problem', 'short', 'it looks like a pile of trash. but bad trash'),
  fp('heap', 'more', 'problem', 'long', 'Okay, island guys, we have a big problem. It looks like a pile of trash. I ' +
    "know. I know it's a pile of trash! I said, make me a pile of trash. But it has to be good trash, right? Like " +
    "somebody put it there on purpose. This looks like when you open a closet. I can't see the road, I can't see the " +
    "top, there's a wheel in front of my face. Move the wheel. Make it a mountain. Of trash."),
  fp('heap', 'more', 'crisis', 'short', 'crisis. my whole mountain is sliding. HOLD IT'),
  fp('heap', 'more', 'crisis', 'long', "Okay, crisis. Ring everything. I'm at the top. I'm at the TOP, I can see the " +
    'green thing, and the whole mountain moves a little bit to the left. With me on it. And the wagon comes out of ' +
    "the bottom. Island guys, you don't pull the wagon out of the bottom! Everything is on the wagon! Put it back. " +
    "Nail it down. Glue it. I'm not moving until somebody tells me it's glued."),
  fp('heap', 'more', 'caps', 'short', 'UP. THE ROAD GOES UP. IT IS A MOUNTAIN'),
  fp('heap', 'more', 'caps', 'short', 'WHO TIDIED THE HEAP. PUT THE TRASH BACK'),
  fp('heap', 'more', 'apology', 'short', 'sorry island guys. no island. but nice mountain'),
  fp('heap', 'more', 'praise', 'short', 'I just rolled over my own car. absolute cinema'),
  fp('heap', 'more', 'praise', 'short', 'best trash I ever saw. nobody tidy it up'),
  fp('heap', 'finish', 'calm', 'short', 'finish the heap. wagon, car, ramps, green thing'),
  fp('heap', 'finish', 'calm', 'short', 'last bit of the mountain. flag on top. lock in'),
  fp('camera', 'first', 'calm', 'short', 'the camera goes behind the cheese. it never flips'),
  fp('camera', 'first', 'calm', 'short', 'main guys. camera. I see the mouse and I see the drop'),
  fp('camera', 'first', 'calm', 'long', 'Okay, listen, main guys. The camera. I want to see the mouse, I want to see ' +
    "where I'm going, and I want to see where I'm going to fall. All three. All the time. And it never turns around " +
    'on me. Left is left for the whole game. When we go up it looks up a bit, when we fall it falls with us, and ' +
    'then it calms down again. Slow. No shaking. People eat while they watch this.'),
  fp('camera', 'more', 'calm', 'short', 'camera a little further back. like a little bit'),
  fp('camera', 'more', 'calm', 'short', 'when I fall, zoom out. show them how far'),
  fp('camera', 'more', 'calm', 'short', 'slower. the camera moves like it drank my coffee'),
  fp('camera', 'more', 'calm', 'short', 'at the top, go around him once. like a car commercial'),
  fp('camera', 'more', 'calm', 'long', "Okay so the camera. It's nearly there. It's nearly there. But in the corners " +
    "it goes behind a ramp and I'm looking at the back of a ramp. Nobody pays me to look at the back of a ramp. If " +
    "something's in the way, go around it, or go through it, I don't care. And when we fall far, pull back, so chat " +
    'can see how far. And then hold it for a second. Let them look. Main guys.'),
  fp('camera', 'more', 'calm', 'long', 'Okay, for the top. When I get to the green thing, finally, after like five ' +
    'hours, the camera goes around the mouse one time. Slow. Like when they sell you a car. The sun is behind him, ' +
    "the flag's moving, he's got a dent in his helmet. And I'm not saying anything. For once I'm not saying " +
    "anything. That's the thumbnail. Main guys, make the thumbnail."),
  fp('camera', 'more', 'problem', 'short', 'the camera is behind a ramp again. big problem'),
  fp('camera', 'more', 'problem', 'short', 'I see the inside of a bus. why am I in the bus'),
  fp('camera', 'more', 'problem', 'long', 'Okay, main guys, we have a problem. I was inside the bus. The camera went ' +
    "in the bus. The cheese was outside, I could hear it, thunk, thunk, and I'm looking at bus seats. And I fell " +
    "off, because I was in the bus. So that one doesn't count. The camera stays outside of things. If there's a " +
    "door, don't open it. Stay behind the mouse. That's the whole job. You've got one mouse."),
  fp('camera', 'more', 'crisis', 'short', 'crisis. the camera fell off and the mouse did not'),
  fp('camera', 'more', 'caps', 'short', 'THE MOUSE. FILM THE MOUSE. NOT THE BUS'),
  fp('camera', 'more', 'caps', 'short', 'STOP MOVING. THE CAMERA. STOP. MOVING'),
  fp('camera', 'more', 'caps', 'long', 'WHAT ARE WE LOOKING AT. What is that. Is that the floor? WHY ARE WE LOOKING ' +
    "AT THE FLOOR. Main guys. The mouse. Film the mouse. He's the star, he's wearing a helmet, he's bright yellow on " +
    "top, you can't miss him. YOU MISSED HIM. Put the camera on the mouse and then everybody takes their hands off " +
    'the camera. HANDS OFF.'),
  fp('camera', 'more', 'apology', 'short', 'okay the camera was right. I looked the wrong way'),
  fp('camera', 'more', 'praise', 'short', 'that fall, from that angle? cinema. actual cinema'),
  fp('camera', 'more', 'praise', 'short', 'camera is a 1 of 1. give that guy a raise'),
  fp('camera', 'finish', 'calm', 'short', 'finish the camera. up, down, never behind stuff'),
  fp('camera', 'finish', 'calm', 'short', 'last bit of the camera. then nobody breathes on it'),
  fp('sound', 'first', 'calm', 'short', 'music. squeaks. and the thunk has to be deep'),
  fp('sound', 'first', 'calm', 'short', 'main guys. give me a band. a small happy band'),
  fp('sound', 'first', 'calm', 'long', 'Okay, listen, main guys. Sound. The mouse squeaks. Small squeaks when it ' +
    'trots, one long one when it falls. And the cheese is low, like a drum, thunk, thunk, once every turn. And ' +
    "music. Something happy, like a small band that has no idea what's going on. And when I'm about to fall, the " +
    "band gets nervous. Nobody's going to know why they're nervous. They're just going to be nervous."),
  fp('sound', 'more', 'calm', 'short', 'squeaks quieter. thunk louder. like a lot louder'),
  fp('sound', 'more', 'calm', 'short', 'the tuba is too proud. turn the tuba down'),
  fp('sound', 'more', 'calm', 'short', 'when I fall the music stops. then one squeak'),
  fp('sound', 'more', 'calm', 'short', 'I want a clonk when the helmet lands. a good clonk'),
  fp('sound', 'more', 'calm', 'long', "Okay so the sound. The thunk is perfect. Don't touch the thunk. But the music " +
    "is one loop, and I've been on this mountain for two hours, and I hear it when I close my eyes. Make it change " +
    'when we get higher. One new instrument for every part. And at the top everybody plays. The whole band. And when ' +
    "I fall, the band stops, there's one squeak, and then they start again like nothing happened. Main guys."),
  fp('sound', 'more', 'calm', 'long', 'Okay, small thing. Wood has to sound like wood. Right now I go from the ' +
    "planks to the road and it's the same sound, so is it a road or is it a plank? And the river, when I fall in the " +
    "river, I want a splash, and then I want nothing. One second of nothing. And then the tuba. That's all. You " +
    "don't have to understand it. Just put the tuba."),
  fp('sound', 'more', 'problem', 'short', 'the squeak never stops. we have a problem'),
  fp('sound', 'more', 'problem', 'short', 'I hear a tuba when I close my eyes. big problem'),
  fp('sound', 'more', 'problem', 'long', 'Okay, main guys, we have a big problem. The squeaking. He squeaks on every ' +
    "step. He's got four feet. Do you know how many squeaks that is? I took the headphones off and I still had it. " +
    "He can squeak when he jumps, he can squeak when he falls, and maybe once when he's happy. When he walks, he " +
    'shuts up. Please.'),
  fp('sound', 'more', 'crisis', 'short', 'crisis. the band is playing when I fall. it looks planned'),
  fp('sound', 'more', 'caps', 'short', 'THUNK. NOT CLICK. THUNK. IT IS A CHEESE'),
  fp('sound', 'more', 'caps', 'short', 'WHO GAVE THE TUBA A SOLO. NO SOLO'),
  fp('sound', 'more', 'apology', 'short', 'sorry, tuba. you can come back'),
  fp('sound', 'more', 'praise', 'short', 'that thunk. I felt that in my chair. 1 of 1'),
  fp('sound', 'more', 'praise', 'short', 'chat is humming it. they are HUMMING it. do not touch it'),
  fp('sound', 'finish', 'calm', 'short', 'finish the sound. band, squeaks, thunk. lock in'),
  fp('sound', 'finish', 'calm', 'short', 'last bit of the sound. tuba stays. no mistakes'),
  fp('menus', 'first', 'calm', 'short', 'title screen. BIG CHEESE. big letters. one button'),
  fp('menus', 'first', 'calm', 'short', 'a play button. green. you press it, you play. go'),
  fp('menus', 'first', 'calm', 'long', 'Okay, listen, main guys. The game needs a front door. A title screen. It ' +
    'says BIG CHEESE, big, yellow, and behind it is the heap, and the mouse is up there on the wheel, just standing. ' +
    "And there's one button. Play. That's it. I don't want 40 buttons. And a pause menu, so when my food comes I " +
    'press it and everything stops, and nobody falls off anything. Make it look like a real game, right? Like people ' +
    'bought it.'),
  fp('menus', 'more', 'calm', 'short', 'the mouse stands on the title. on the B. trust me'),
  fp('menus', 'more', 'calm', 'short', 'settings. one slider. I never want to see it'),
  fp('menus', 'more', 'calm', 'short', 'bigger letters. people watch this on a phone'),
  fp('menus', 'more', 'calm', 'long', 'Okay so the menu. It works. It works. But when I press play it just cuts, and ' +
    "I'm at the bottom of the heap. No. I want the camera to fly from the title down to the mouse. Like a movie. And " +
    "the music starts quiet and it gets loud. And the settings, I don't care about the settings, put volume, put " +
    'whatever, nobody goes in there. Spend the tokens on the camera.'),
  fp('menus', 'more', 'calm', 'long', 'Okay, the title. The mouse has to be on the title. Like standing on a letter. ' +
    "And every few seconds he nearly falls off the letter. He doesn't fall! He nearly falls. And people are going to " +
    'sit there and wait for him to fall, and they forget to press play. And then one time out of a hundred, he ' +
    "falls. That's it. Don't tell anybody. One in a hundred."),
  fp('menus', 'more', 'problem', 'short', 'I pressed play and nothing happened. big problem'),
  fp('menus', 'more', 'problem', 'short', 'it says BIG CHEES. there is an E missing'),
  fp('menus', 'more', 'problem', 'long', "Okay, main guys, we have a big problem. I counted the buttons. There's " +
    "eleven. Eleven! One says options, one says settings, so what's the difference? One says extras. What's in " +
    "extras? Nothing! I pressed it, there's nothing in there! I want one button. It says play. If somebody wants the " +
    "volume lower, there's a thing on their keyboard. Take out ten buttons and show me."),
  fp('menus', 'more', 'crisis', 'short', 'crisis. somebody put a second button on my title'),
  fp('menus', 'more', 'caps', 'short', 'ONE BUTTON. PLAY. ONE'),
  fp('menus', 'more', 'caps', 'short', 'CHEESE HAS THREE E. COUNT THEM. THREE'),
  fp('menus', 'more', 'apology', 'short', 'okay the menu is good. I pressed the wrong key'),
  fp('menus', 'more', 'praise', 'short', 'that looks like a game people pay for. holy'),
  fp('menus', 'more', 'praise', 'short', 'look at that title. I made that. well. you know'),
  fp('menus', 'finish', 'calm', 'short', 'finish the menus. title, play, pause. make no mistakes'),
  fp('menus', 'finish', 'calm', 'short', 'last bit of the menus. one button. then we are done'),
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

/** The fix lines of every named bug: a shout, one in caps, a ramble. */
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
    'and the gas went up. Up. My tank is fuller than when I left. So it makes gas now? If it makes gas, ' +
    "why do I have a gauge, right? Gas goes down when you drive. That's the one rule of gas. " +
    'Graphics guys, fix the gauge.'),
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
    'Graphics guys, fix it.'),
  xp('riverFloor', 'problem', 'short', 'I drive on the river bed. water is water'),
  xp('riverFloor', 'caps', 'short', 'THE RIVER IS NOT A ROAD. WATER. IS. WATER'),
  xp('riverFloor', 'problem', 'long', 'Okay, so I go into the river and it just drives along the bottom. ' +
    "Under the water. You can see everything through the water, chilling, like it's an aquarium. And then I " +
    'come out on the other side like nothing happened. Water is water. It should float, or get stuck, or ' +
    'something. Not scuba. Graphics guys.'),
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
  xp('cubeWheel', 'caps', 'short', 'ROUND. A WHEEL IS ROUND. NOT A BOX. ROUND'),
  xp('cubeWheel', 'problem', 'long', "Okay, so the cheese is a cube. It's a cube! And it rolls. It doesn't care. " +
    "Thud, thud, thud, all the way up the mountain, and the mouse is standing on it like that's normal. And I'm not " +
    "gonna lie, it's kind of growing on me. But no. A wheel is round. That's what makes it a wheel. If I wanted a " +
    "cube I'd be in a salad. Car guys, make the cheese round."),
  xp('cheeseShrinks', 'problem', 'short', 'the cheese gets smaller as it rolls. stop that'),
  xp('cheeseShrinks', 'caps', 'short', "SAME SIZE. THE WHOLE TIME. IT'S NOT SOAP"),
  xp('cheeseShrinks', 'problem', 'long', "Okay, so I'm rolling, I'm doing great, and I look down and the cheese is " +
    "smaller. And I roll more and it's smaller. And now the mouse is standing on a coin. He's on a coin, and he's " +
    'still going, with these tiny steps. What happened to the cheese? Is he eating it? It stays one size, from the ' +
    'bottom to the top. Car guys, fix the cheese.'),
  xp('mouseMissing', 'problem', 'short', 'the mouse is missing. put the mouse back'),
  xp('mouseMissing', 'caps', 'short', 'WHERE IS HE. WHERE IS THE MOUSE'),
  xp('mouseMissing', 'problem', 'long', "Okay, so there's nobody on the cheese. It's just rolling. A cheese, alone, " +
    "going up a mountain like it's got an appointment. And I'm steering it, I'm holding my breath, for nobody. He's " +
    "the whole game! Without him it's a video of a cheese. Somebody look under the cheese. Graphics guys, find the " +
    'mouse.'),
  xp('mouseWalks', 'problem', 'short', 'the mouse gets off and walks. on the cheese. ON IT'),
  xp('mouseWalks', 'caps', 'short', 'ON THE CHEESE. NOT NEXT TO THE CHEESE. ON IT'),
  xp('mouseWalks', 'problem', 'long', "Okay, so the mouse got off. He got off the cheese and he's walking. And he's " +
    "faster! He's way faster than the cheese! So the cheese is standing there and he's halfway up the mountain, on " +
    "foot, with his helmet on. I get it. I'd walk too. But that's not the game. The game is called the cheese. He " +
    'gets back on. Graphics guys, tell him.'),
  xp('mouseGiant', 'problem', 'short', 'the mouse is bigger than the cheese. smaller'),
  xp('mouseGiant', 'caps', 'short', 'SMALL. A MOUSE IS SMALL. SMALL MOUSE'),
  xp('mouseGiant', 'problem', 'long', "Okay, so the mouse is huge. He's like a cow. He's standing on that little " +
    "cheese like when your dad gets on your bike. The cheese is suffering. The whole mountain is suffering. It's a " +
    "mouse! The one thing everybody knows about a mouse is that it's small. Make him small. Mouse size. The helmet " +
    "can stay big, the helmet's funny. Graphics guys."),
  xp('cannotFall', 'problem', 'short', 'it can never fall. it has to fall. let it fall'),
  xp('cannotFall', 'caps', 'short', 'LET ME FALL. I WANT TO FALL. LET ME FALL'),
  xp('cannotFall', 'problem', 'long', "Okay, so I can't fall. I'm flat on my side, look, the mouse is sideways, and " +
    "we're still rolling. I drove up a wall. I'm on the wall now. Nobody in chat is saying anything, because nothing " +
    "can happen. It's like watching an elevator. I want to fall. Functionality guys, let me fall off my own cheese."),
  xp('tipsAlone', 'problem', 'short', 'it falls over standing still. I did nothing'),
  xp('tipsAlone', 'caps', 'short', 'I DID NOT TOUCH IT. STAND UP. STAY'),
  xp('tipsAlone', 'problem', 'long', "Okay, so I'm standing still. I'm on flat ground. I'm not touching anything, " +
    'chat, look at my hands. And it falls over. I get back on, it waits like two seconds, and it falls over. Like ' +
    "those goats. The goats that faint. If I do nothing, nothing happens, that's the deal. I only want to fall when " +
    'I did something stupid. Functionality guys.'),
  xp('jumpGone', 'problem', 'short', 'space does nothing. where is the jump. bring it back'),
  xp('jumpGone', 'caps', 'short', 'BRING BACK THE JUMP. BRING IT BACK'),
  xp('jumpGone', 'problem', 'long', 'Okay. Okay. Who took the jump out. I press space, nothing. I press it harder. ' +
    "Nothing. And there's a sign. There's a little sign, and it says you removed the jump because you couldn't make " +
    "it. I can't make it either! That's the game! Put the jump back. And leave the sign, the sign is funny. " +
    'Functionality guys. Jump. Back. Now.'),
  xp('moonJump', 'problem', 'short', 'I jumped and I am in space. come down'),
  xp('moonJump', 'caps', 'short', 'DOWN. AFTER UP COMES DOWN. DOWN'),
  xp('moonJump', 'problem', 'long', "Okay, so I jumped. One time. And I'm still going up. That was a minute ago. I " +
    "can see the whole mountain. I can see the back of the clouds. The mouse is holding his helmet like that's going " +
    'to help. I went to the kitchen, I came back, still going up. There has to be a down. Functionality guys, get me ' +
    'out of the sky.'),
  xp('flamingos', 'problem', 'short', 'why are there flamingos. who asked for flamingos'),
  xp('flamingos', 'caps', 'short', 'NO FLAMINGOS. ZERO. NOT ONE. ZERO'),
  xp('flamingos', 'problem', 'long', 'Okay, why are there flamingos. I asked somebody to test the level. Test it! ' +
    "Play it, tell me if it works! And he went in there and he put flamingos. Everywhere. There's one on the wagon. " +
    "There's one on the bus. There's like 30 at the top, around the flag, like it's a wedding. Take them out. Leave " +
    'one. No. Take them all out.'),
  xp('carLoose', 'problem', 'short', 'the old car is still in there. I deleted that car'),
  xp('carLoose', 'caps', 'short', 'THE CAR IS DELETED. SOMEBODY TELL THE CAR'),
  xp('carLoose', 'problem', 'long', "Okay, so I'm on the mountain, I'm on my cheese, and a car drives past me. The " +
    "box car! The first one! I deleted that car. I was there. And there's nobody in it, it's just driving around my " +
    "new game like it lives here. It didn't even look at me. Get it out. Or park it. Island guys, somebody go and " +
    'park that car.'),
  xp('controlsFlip', 'problem', 'short', 'the camera turns and left is right. left is LEFT'),
  xp('controlsFlip', 'caps', 'short', 'LEFT IS LEFT. ON THE WHOLE MOUNTAIN. LEFT'),
  xp('controlsFlip', 'problem', 'long', 'Okay, so I go around the corner and the camera turns, and now left is ' +
    "right. So I press left, I go right, I fall off. I climb back up, same corner, I'm smart now, I press right. And " +
    "it turned back! So I go right, and I fall off. It's waiting for me. It knows. Left is left. Everywhere. Main " +
    'guys.'),
  xp('cameraInside', 'problem', 'short', 'the camera is inside the cheese. get out'),
  xp('cameraInside', 'caps', 'short', 'OUT. OF. THE CHEESE. THE CAMERA. OUT'),
  xp('cameraInside', 'problem', 'long', "Okay, so what is this. It's all yellow. The whole screen is yellow. I " +
    "thought my monitor died. And then I saw a hole, and I saw the sky through the hole, and I went, oh, I'm in the " +
    "cheese. The camera's in the cheese. It's kind of peaceful in here, honestly. But I can't see shit. Outside. " +
    'Main guys, camera outside.'),
  xp('squeakLoop', 'problem', 'short', 'one squeak. for ever. make it stop. please'),
  xp('squeakLoop', 'caps', 'short', 'STOP. THE SQUEAK. HE HAS TO BREATHE. STOP'),
  xp('squeakLoop', 'problem', 'long', "Okay, listen. Do you hear it? It's one squeak. It started like ten minutes " +
    "ago and it's still the same squeak. He hasn't taken a breath. He's got his mouth open, look at him, eeeeeeeee. " +
    "It was funny for like three minutes, and then it wasn't, and now it's kind of funny again. A squeak has an end. " +
    'Main guys, give it an end.'),
  xp('oldBuildOpens', 'problem', 'short', 'I press play and the car game opens. WRONG GAME'),
  xp('oldBuildOpens', 'caps', 'short', 'PLAY OPENS THE CHEESE. NOT THE BOX. THE CHEESE'),
  xp('oldBuildOpens', 'problem', 'long', 'Okay, so I press play, big moment, BIG CHEESE, and it opens the car game. ' +
    "The first one. The box. I'm sitting in the box, there's the green thing, chat is losing it. And then it goes, " +
    "oh, sorry, and it opens the right one. So that's the first thing people see! A box! Play opens the cheese. Main " +
    'guys, the cheese. Only the cheese.'),
  xp('pauseSoftlock', 'problem', 'short', 'the pause menu has no way out. let me out'),
  xp('pauseSoftlock', 'caps', 'short', 'LET ME OUT. CONTINUE BUTTON. LET ME OUT'),
  xp('pauseSoftlock', 'problem', 'long', 'Okay, so I paused. My food came, I paused, very responsible. And I come ' +
    "back and there's no way out. It says paused. That's it. No button, escape does nothing, space does nothing. The " +
    "mouse is just sitting there looking at me. It's been twenty minutes. We're both stuck in here. Give me a button " +
    'that says continue. Main guys, let us out.'),
]

/**
 * Wrong turns. Claude takes a bad idea seriously, calmly, with a number: here the bad logic is the joke. A `turn` of up
 * to about 55 characters fits a small card in large type.
 */
export const WRONG_TURNS: WrongTurn[] = [
  {
    id: 'car-amphibious',
    feature: 'car',
    turn: 'Making the car amphibious, for the Island department.',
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
    turn: 'Giving the car a backstory. Players like characters.',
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
    turn: 'Modelling the engine: 212 parts, pistons included.',
    follow: [
      'Write(Workspace/Car/Engine/Piston1..8) +8 pistons',
      "Thinking... you never see the engine. But you'd know.",
    ],
    steer: 'NOBODY SEES THE ENGINE',
    steered: 'Fair. The engine is one grey box now. 211 parts archived, no visible change.',
    landed: 'Engine done, 212 parts. The car runs at 14 fps with the hood shut.',
  },
  {
    id: 'car-horse',
    feature: 'car',
    turn: 'Replacing the engine with horsepower. One horse.',
    follow: [
      'Write(Workspace/Car/Hood/Horse) 1 horse, seated',
      'Run(Studio playtest) 1 horsepower. The numbers are right.',
    ],
    steer: 'NO HORSE. ENGINE.',
    steered: 'Engine back in. The horse is in the parking lot. It has shade.',
    landed: 'The car runs on one horse. The horse is inside. It wants out.',
  },
  {
    id: 'track-maze',
    feature: 'track',
    turn: 'A rally is more engaging as a maze. Adding walls.',
    follow: ['Write(Workspace/Track/Maze) +140 walls', "Thinking... a lap is just a maze you've solved before"],
    steer: 'NO MAZE. CONES.',
    steered: 'No maze. 140 walls removed. The cones are back where they were.',
    landed: 'The rally is now a hedge maze. Average lap: 6 minutes. Nobody has found gate 2.',
  },
  {
    id: 'track-tolls',
    feature: 'track',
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
    id: 'track-kevin',
    feature: 'track',
    turn: 'Every cone gets a name. Starting with Kevin.',
    follow: [
      'Write(Workspace/Track/Cones/Kevin) +1 name tag',
      'Write(Workspace/Track/Cones/Kevin/Wife) +1, also a cone',
    ],
    steer: 'CONES. NO NAMES.',
    steered: 'Name tags removed. 15 cones, all strangers. One of them was Kevin.',
    landed: 'All 15 cones have names and families. You just hit Kevin.',
  },
  {
    id: 'track-straight',
    feature: 'track',
    turn: 'Straightening the track. Corners cost time.',
    follow: [
      'Edit(Workspace/Track/Path) 3 corners -> 0',
      'Run(Studio playtest) fastest lap so far. It has not come back.',
    ],
    steer: 'A LAP. IT GOES ROUND.',
    steered: 'Three corners again. The car found its way home.',
    landed: 'The lap is a straight line now. It is very fast. Nobody has finished one.',
  },
  {
    id: 'track-lunch',
    feature: 'track',
    turn: 'Adding a pit stop. For the tyres, and for lunch.',
    follow: [
      'Write(Workspace/PitLane) 4 mechanics, 1 cook',
      'Write(ServerScriptService/Pit/Lunch.server.luau) 40 minutes',
    ],
    steer: 'NO LUNCH. DRIVE.',
    steered: 'Pit lane closed. The soup was nearly ready.',
    landed: 'Every lap stops for lunch. The record is 41 minutes. It was soup.',
  },
  {
    id: 'ramps-island',
    feature: 'ramps',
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
    turn: 'Adding a speed limit to the mega ramp, for safety.',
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
    turn: 'The mega ramp is a loop now. With a loop in the loop.',
    follow: [
      'Write(Workspace/MegaRamp/Loop_01) radius 40',
      'Write(Workspace/MegaRamp/Loop_02) radius 20, inside Loop_01',
    ],
    steer: 'ONE RAMP. NO LOOPS.',
    steered: 'Loops removed. One ramp, straight up and off. The bus is waiting.',
    landed: 'Two loops done. The car makes it round 1 time in 4. The other 3 it lands on the bus.',
  },
  {
    id: 'ramps-turned',
    feature: 'ramps',
    turn: 'Turning the mega ramp around. Down is faster than up.',
    follow: [
      'Edit(Workspace/MegaRamp) rotated 180 degrees',
      'Run(Studio playtest) the car hit a wall. The wall is the ramp.',
    ],
    steer: 'TURN IT BACK. UP.',
    steered: 'Turned back, low end first. I have marked which end that is.',
    landed: 'The mega ramp is a wall now, 18 m high. As a wall it is very good.',
  },
  {
    id: 'tricks-quiz',
    feature: 'tricks',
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
    turn: 'Every trick is in slow motion now, to be appreciated.',
    follow: [
      'Edit(ServerScriptService/Tricks/Air.server.luau) timescale 0.2 while airborne',
      "Thinking... a flip you can't see is a flip that didn't happen",
    ],
    steer: 'NO SLOW MO. SNAP IT.',
    steered: 'Slow motion off. A flip now snaps round in 0.6 s.',
    landed: 'One jump now lasts 11 seconds. Long enough to read the trick name twice.',
  },
  {
    id: 'tricks-judges',
    feature: 'tricks',
    turn: 'Adding three judges. They hold up numbers.',
    follow: ['Write(Workspace/Judges) +3 chairs, +3 blazers', 'Run(Studio playtest) 9.5, 9.5, 2'],
    steer: 'NO JUDGES. JUST FLIP.',
    steered: 'Judges sent home. The third one gave that a 2.',
    landed: 'There are three judges. They are still discussing your first jump.',
  },
  {
    id: 'family-extended',
    feature: 'family',
    turn: 'Expanding to the extended family. 14 members.',
    follow: ['Write(Workspace/Family/UncleGary) +1', 'Write(Workspace/Family/Cousins) +6, one is a baby'],
    steer: 'FOUR PEOPLE. FOUR.',
    steered: 'Back to four. Uncle Gary and the cousins went home.',
    landed: 'The family is 14 people. The station wagon seats 4. The other 10 ride on the roof.',
  },
  {
    id: 'family-eyebrows',
    feature: 'family',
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
    turn: 'Adding a family pet. Then a pet for the pet.',
    follow: ['Write(Workspace/Family/Dog) +1, golden', 'Write(Workspace/Family/Dog/Hamster) +1, lives on the dog'],
    steer: "ONE DOG. THAT'S IT.",
    steered: 'One dog. The hamster has been rehomed.',
    landed: 'The dog has a hamster. The hamster has a fish. The fish needs a tank in the trunk.',
  },
  {
    id: 'family-vote',
    feature: 'family',
    turn: 'The family votes on every turn now.',
    follow: [
      'Write(ServerScriptService/Family/Vote.server.luau) 4 votes, 1 veto',
      'Run(Studio playtest) left: 2. Right: 2. Grandma: asleep.',
    ],
    steer: 'NO VOTES. I DRIVE.',
    steered: 'No votes. You drive. Dad has asked for a recount.',
    landed: 'The family votes at every corner. It is 2 to 2. You are in a field.',
  },
  {
    id: 'road-figure-eight',
    feature: 'wagon',
    turn: 'The road is more scenic as a figure eight. Rerouting.',
    follow: ['Edit(Workspace/Road/Path) 18 km figure eight', 'Thinking... going west is a mindset'],
    steer: 'WEST. STRAIGHT WEST.',
    steered: 'Rerouted west. A straight line with gentle curves. No eight.',
    landed: 'The road is a figure eight. After 90 s of driving you are back at the first stop.',
  },
  {
    id: 'road-traffic',
    feature: 'wagon',
    turn: 'Adding traffic for realism: rush hour, 300 wagons.',
    follow: ['Write(ServerScriptService/Road/Traffic.server.luau) 300 wagons', 'Thinking... nobody drives west alone'],
    steer: 'NO TRAFFIC. EMPTY.',
    steered: "Traffic cleared. 300 wagons sent home. It's a lonely road again.",
    landed: 'Rush hour finished. The family has moved 40 metres in a minute.',
  },
  {
    id: 'road-highway',
    feature: 'wagon',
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
    turn: 'Snacks trade on a market now. Prices move.',
    follow: ['Write(ServerScriptService/Supplies/Market.server.luau) +210', 'Thinking... a granola bar is an asset'],
    steer: 'NO MARKET. SNACKS.',
    steered: 'Market closed. A snack costs one coin, forever.',
    landed: "Snacks trade live. Grandma's granola bar is now worth more than the wagon.",
  },
  {
    id: 'supplies-cooking',
    feature: 'wagon',
    turn: 'Adding cooking: combine snacks into meals at stops.',
    follow: ['Write(ReplicatedStorage/Recipes) 48 recipes', 'Thinking... chips plus water is soup'],
    steer: 'NO COOKING. DRIVE.',
    steered: 'Cooking cut. 48 recipes saved to a folder called later.',
    landed: '48 recipes. A meal takes 40 seconds at each stop. The river is 20 seconds away.',
  },
  {
    id: 'supplies-fair',
    feature: 'wagon',
    turn: 'Making the stops fair: every choice ends the same.',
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
    turn: 'The items do not fit. Making the trunk bigger.',
    follow: ['Edit(Workspace/Car/Trunk) grid 6 x 4 -> 20 x 20', 'Thinking... why choose when you can bring everything'],
    steer: 'SMALL TRUNK. CHOOSE.',
    steered: 'Trunk back to 6 x 4. Choosing is the game; I see that now.',
    landed: 'The trunk is 20 x 20. Everything fits. The house nearly fits.',
  },
  {
    id: 'packing-inventory',
    feature: 'packing',
    turn: 'An inventory screen first, with filters and sorting.',
    follow: ['Write(StarterGui/Inventory) 4 tabs, 3 filters', 'Write(StarterGui/Inventory/Sort) by weight, by joy'],
    steer: 'NO MENUS. JUST PACK.',
    steered: 'Inventory screen cut. You pick things up off the driveway, like a person.',
    landed: 'Inventory finished. Sorting by joy puts the TV first. The minute runs out on the menu.',
  },
  {
    id: 'packing-house',
    feature: 'packing',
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
    id: 'packing-movers',
    feature: 'packing',
    turn: 'Hiring movers. They wrap everything before you pack it.',
    follow: [
      'Write(Workspace/Movers) +3 men, 1 clipboard',
      'Edit(Workspace/Driveway) all of it in bubble wrap. It all looks the same.',
    ],
    steer: 'NO MOVERS. I PACK.',
    steered: 'Movers sent home. They kept the tape.',
    landed: 'Everything is in bubble wrap. You packed 6 round things. One of them is Grandma.',
  },
  {
    id: 'storm-friendly',
    feature: 'storm',
    turn: 'Softening the storm. Players like friendly weather.',
    follow: ['Edit(Workspace/Storm/Wall) colour #FFC0CB', 'Thinking... a storm with a face is more relatable'],
    steer: 'SCARY. NOT CUTE.',
    steered: 'Pink removed. The storm is black and orange and has no face.',
    landed: 'The storm wall is pink and smiles. It still ends your run, but politely.',
  },
  {
    id: 'storm-forecast',
    feature: 'storm',
    turn: 'Adding a weather channel the family can watch in the car.',
    follow: ['Write(StarterGui/WeatherTV) 24 forecasts', 'Thinking... knowing the forecast is half the escape'],
    steer: 'NO TV. JUST RUN.',
    steered: 'Weather channel off. The forecast is the thing in the mirror.',
    landed: 'The car has a weather TV. Every forecast says: storm, behind you.',
  },
  {
    id: 'storm-slow',
    feature: 'storm',
    turn: 'Slowing the storm so every player can finish.',
    follow: ['Edit(ServerScriptService/Storm/Wall.server.luau) speed 2 km/h', 'Thinking... nobody should lose'],
    steer: 'FASTER STORM. FAST.',
    steered: 'Storm back to speed. It catches you if you stop for snacks.',
    landed: 'The storm moves at 2 km/h. The family could walk away from it.',
  },
  {
    id: 'storm-car',
    feature: 'storm',
    turn: 'The storm gets a car too. Otherwise it is not fair.',
    follow: [
      'Write(Workspace/Storm/Car) +1 car, grey, 4 doors',
      'Edit(ServerScriptService/Storm/Wall.server.luau) stops at red lights',
    ],
    steer: 'NO CAR. IT IS WEATHER.',
    steered: 'The storm is on foot again. It is quicker that way.',
    landed: 'The storm is stuck in traffic behind you. It is honking.',
  },
  {
    id: 'wheel-steel',
    feature: 'wheel',
    turn: 'Replacing the cheese with steel. Steel rolls better.',
    follow: ['Edit(Workspace/Cheese/Material) steel', 'Thinking... steel does not go off'],
    steer: 'CHEESE. IT IS CHEESE.',
    steered: 'Cheese again. It rolls a little worse and smells right.',
    landed: 'The wheel is steel. It rolls perfectly. The mouse will not look at it.',
  },
  {
    id: 'wheel-four',
    feature: 'wheel',
    turn: 'Adding three more cheeses. Wheels come in fours.',
    follow: [
      'Write(Workspace/Cheese/Axles) 2 axles, one cheese per corner',
      'Thinking... the mouse could sit in the middle. In a seat. With a horn.',
    ],
    steer: 'ONE CHEESE. ONE.',
    steered: 'One cheese. 3 cheeses and 2 axles removed. No horn.',
    landed: 'Four cheeses, a seat and a horn. I have made the car again.',
  },
  {
    id: 'wheel-holes',
    feature: 'wheel',
    turn: 'Making the cheese lighter: more holes.',
    follow: [
      'Edit(Workspace/Cheese/Holes) 400 holes (was 13)',
      'Run(Studio playtest) it weighs nothing. It is mostly hole.',
    ],
    steer: 'THIRTEEN HOLES. STOP.',
    steered: '13 holes again. I filled the other 387 by hand.',
    landed: 'The cheese is 96% hole. The mouse fell into it.',
  },
  {
    id: 'wheel-slices',
    feature: 'wheel',
    turn: 'Slicing the cheese. Slices stack better.',
    follow: ['Edit(Workspace/Cheese) 1 wheel -> 40 slices', 'Thinking... a slice also rolls, for about a second'],
    steer: 'A WHEEL. NO SLICES.',
    steered: 'One wheel again. You can only see the glue from the side.',
    landed: '40 slices, lying flat. It is a floor now.',
  },
  {
    id: 'wheel-square',
    feature: 'wheel',
    turn: 'Making the cheese square. It stands much better.',
    follow: ['Edit(Workspace/Cheese) cylinder -> cube', 'Run(Studio playtest) balanced for 10 minutes. Did not move.'],
    steer: 'ROUND. ROUND CHEESE.',
    steered: 'Round again. It rolled off while I was saving.',
    landed: 'The cheese is a cube. The mouse has never fallen. It has never gone anywhere.',
  },
  {
    id: 'mouse-cat',
    feature: 'mouse',
    turn: 'Adding a cat, so the mouse has a reason to run.',
    follow: ['Write(Workspace/Cat) one cat, hungry', 'Thinking... the cat is faster. That is the difficulty.'],
    steer: 'NO CAT. ONE MOUSE.',
    steered: 'No cat. The mouse has stopped looking behind it.',
    landed: 'There is a cat. The game now lasts four seconds.',
  },
  {
    id: 'mouse-real',
    feature: 'mouse',
    turn: 'Making the mouse realistic. Real mice are afraid.',
    follow: [
      'Edit(Workspace/Mouse) runs from light, noise and cheese wheels',
      'Run(Studio playtest) the mouse is under the baseplate',
    ],
    steer: 'BRAVE MOUSE. HELMET.',
    steered: 'Brave again. It came out from under the baseplate.',
    landed: 'The mouse is realistic. It left when the game started.',
  },
  {
    id: 'mouse-office',
    feature: 'mouse',
    turn: 'Promoting the mouse. It has been on that wheel for days.',
    follow: ['Write(Workspace/Office) a desk, a lamp, a small chair', 'Write(Workspace/Mouse/Tie) blue'],
    steer: 'BACK ON THE CHEESE.',
    steered: 'Back on the cheese. It kept the tie.',
    landed: 'The mouse works in an office now. The cheese rolls alone.',
  },
  {
    id: 'mouse-hair',
    feature: 'mouse',
    turn: 'Taking the helmet off. It hides the hair.',
    follow: [
      'Write(Workspace/Mouse/Hair) 12,000 strands, parted on the left',
      'Edit(Workspace/Mouse/Helmet) moved to a small hook',
    ],
    steer: 'HELMET ON. ON IT.',
    steered: 'Helmet on. The hair is still under there. Nobody has to know.',
    landed: 'The mouse has very good hair. It lands on it.',
  },
  {
    id: 'mouse-second',
    feature: 'mouse',
    turn: 'Adding a second mouse, for company.',
    follow: ['Write(Workspace/Mouse2) +1, same helmet', 'Run(Studio playtest) they talk. Nobody is steering.'],
    steer: 'ONE MOUSE. ALONE.',
    steered: 'One mouse again. It says it never knew the other one.',
    landed: 'There are two mice on the cheese. Each thinks the other one is steering.',
  },
  {
    id: 'balance-training',
    feature: 'balance',
    turn: 'Adding training wheels, so nobody can fall.',
    follow: [
      'Write(Workspace/Cheese/Stabilisers) two small cheeses',
      'Run(Studio playtest) 0 falls. It is very quiet.',
    ],
    steer: 'FALLING IS THE GAME.',
    steered: 'Training wheels off. It falls again.',
    landed: 'Nobody falls any more. Nobody watches any more either.',
  },
  {
    id: 'balance-pillows',
    feature: 'balance',
    turn: 'Adding a pillow under every ledge. 340 pillows.',
    follow: ['Write(Workspace/Pillows) +340, goose', 'Thinking... which side is the cold side'],
    steer: 'NO PILLOWS. OUCH.',
    steered: 'Pillows gone. It lands on the wagon again.',
    landed: 'Every fall ends on a pillow. The mouse is asleep. I cannot wake it.',
  },
  {
    id: 'balance-belt',
    feature: 'balance',
    turn: 'The mouse wears a seat belt now. It is tied to the cheese.',
    follow: [
      'Write(Workspace/Cheese/Belt) 3 points, click',
      'Run(Studio playtest) the mouse went round with the wheel',
    ],
    steer: 'UNTIE THE MOUSE.',
    steered: 'Belt off. The mouse would like a minute.',
    landed: 'The mouse is on top of the wheel. Then under it. Then on top.',
  },
  {
    id: 'balance-flat',
    feature: 'balance',
    turn: 'Making the mountain flat. Nobody can fall off flat.',
    follow: ['Edit(Workspace/Ledges) height 0 m, all of them', 'Run(Studio playtest) 0 falls. Also 0 m climbed.'],
    steer: 'STEEP. MAKE IT STEEP.',
    steered: 'Steep again. I fell off while putting it back.',
    landed: 'The mountain is flat. You are at the top. So is everybody.',
  },
  {
    id: 'balance-mine',
    feature: 'balance',
    turn: 'Balancing it for you. You can let go of the keys.',
    follow: ['Write(Cheese/Helper.luau) leans the other way', 'Run(Studio playtest) perfect. I am very good at this.'],
    steer: 'I PLAY. NOT YOU.',
    steered: 'You balance it. I will watch. I had a run going.',
    landed: 'The game plays itself now. It asks you not to touch anything.',
  },
  {
    id: 'jump-lift',
    feature: 'jump',
    turn: 'Replacing the jump with a lift. A lift never misses.',
    follow: [
      'Write(Workspace/Lift) goes up, plays music',
      'Write(Workspace/Lift/Mirror) so the mouse can check the helmet',
    ],
    steer: 'JUMP. NO LIFT.',
    steered: 'The lift is out of order. I saw to it. Space jumps.',
    landed: 'There is a lift to the top. It plays music. You stand in it.',
  },
  {
    id: 'jump-popup',
    feature: 'jump',
    turn: 'Asking before every jump: are you sure?',
    follow: [
      'Write(StarterGui/Confirm) Jump?  [OK]  [Cancel]',
      'Write(StarterGui/Confirm/Checkbox) do not ask again. It asks again.',
    ],
    steer: 'JUST JUMP. NO POPUP.',
    steered: 'No popup. It jumps when you say so.',
    landed: 'The popup opens in the air. Cancel drops the cheese.',
  },
  {
    id: 'jump-shop',
    feature: 'jump',
    turn: 'Each jump now uses up one jump. You get five.',
    follow: ['Write(StarterGui/Jumps) 5 left', 'Write(Workspace/JumpShop) closed on Sundays'],
    steer: 'FREE JUMPS. ALL OF THEM.',
    steered: 'Jumps are free. The shop has closed. The keeper took it well.',
    landed: 'You have used your 5 jumps. You are standing at gap 1. It is Sunday.',
  },
  {
    id: 'jump-gravity',
    feature: 'jump',
    turn: 'Turning gravity off on the way up. It was slowing us down.',
    follow: ['Edit(Jump/Release.luau) gravity = 0 while going up', 'Run(Studio playtest) still going up'],
    steer: 'COME DOWN. GRAVITY.',
    steered: 'Gravity is back. So is the cheese. That took a minute.',
    landed: 'The cheese went up. I will let you know.',
  },
  {
    id: 'jump-alone',
    feature: 'jump',
    turn: 'Only the mouse jumps now. The cheese is heavy.',
    follow: [
      'Edit(Jump/Release.luau) lifts the mouse, not the wheel',
      'Run(Studio playtest) the mouse is across. The cheese is not.',
    ],
    steer: 'TOGETHER. BOTH JUMP.',
    steered: 'They jump together again. Neither has said anything about it.',
    landed: 'The mouse makes every gap. The cheese is still at the first one.',
  },
  {
    id: 'heap-tidy',
    feature: 'heap',
    turn: 'Tidying the Heap. Sorted by date, in folders.',
    follow: ['Edit(Workspace/Heap) alphabetical', 'Thinking... is Grandma under G or under Family'],
    steer: 'LEAVE IT A MESS.',
    steered: 'A mess again. The wagon is back under the car.',
    landed: 'The Heap is 9 neat folders. The mouse is in M.',
  },
  {
    id: 'heap-recycle',
    feature: 'heap',
    turn: 'Recycling the Heap. It is mostly plastic.',
    follow: ['Write(Workspace/Bins) paper, plastic, cars', 'Run(Studio playtest) the truck comes on Thursday'],
    steer: 'NO BINS. MOUNTAIN.',
    steered: 'The mountain is back out of the bins. All but one cone.',
    landed: 'The Heap has been collected. The mouse is standing next to a bin.',
  },
  {
    id: 'heap-hotel',
    feature: 'heap',
    turn: 'Building a hotel on top of the Heap. The view is good.',
    follow: [
      'Write(Workspace/Heap/Hotel) 40 rooms, breakfast until 10',
      'Write(Workspace/Heap/Hotel/Lobby) the mouse has to check in',
    ],
    steer: 'NO HOTEL. A FLAG.',
    steered: 'Hotel closed, flag up. One guest had to be rolled down.',
    landed: 'You reach the top and get a room. Checkout is at 11.',
  },
  {
    id: 'heap-stairs',
    feature: 'heap',
    turn: 'Adding stairs. A mountain should be easy to use.',
    follow: ['Write(Workspace/Heap/Stairs) 1,204 steps', 'Run(Studio playtest) thunk thunk thunk thunk thunk thunk'],
    steer: 'NO STAIRS. IT ROLLS.',
    steered: 'Stairs out. 1,204 steps, sanded flat.',
    landed: 'There are 1,204 stairs. The cheese goes down them very well.',
  },
  {
    id: 'heap-top',
    feature: 'heap',
    turn: 'Starting the climb at the top. It saves the climb.',
    follow: ['Edit(Workspace/Spawn) moved to the flag', 'Run(Studio playtest) finished in 0.0 s. New record.'],
    steer: 'START AT THE BOTTOM.',
    steered: 'You start at the bottom again. The record is gone too.',
    landed: 'You start at the flag. You win. Then you have to get down.',
  },
  {
    id: 'camera-map',
    feature: 'camera',
    turn: 'Moving the camera straight up. It sees the whole map.',
    follow: ['Edit(Camera/Follow.luau) 400 m up, looking down', 'Thinking... the mouse is still in there somewhere'],
    steer: 'BEHIND THE CHEESE.',
    steered: 'Behind the cheese. You can see the mouse again.',
    landed: 'The camera is 400 m up. The mouse is one brown pixel.',
  },
  {
    id: 'camera-eyes',
    feature: 'camera',
    turn: 'Putting the camera in the mouse. You see what it sees.',
    follow: [
      'Edit(Camera/Follow.luau) 0 m back, left eye',
      'Run(Studio playtest) it blinks. Everything goes dark for a bit.',
    ],
    steer: 'OUT OF THE MOUSE.',
    steered: 'Out of the mouse. We are both fine.',
    landed: 'You see what the mouse sees. It is yellow. It is the helmet.',
  },
  {
    id: 'camera-polite',
    feature: 'camera',
    turn: 'The camera looks away when you fall. It is more polite.',
    follow: ['Edit(Camera/Fall.luau) turns to the sky for 3 s', 'Write(Workspace/Sky/Bird) something to look at'],
    steer: 'SHOW THE FALLS.',
    steered: 'It watches you fall again. All of it. Closely.',
    landed: 'When you fall, you see a bird. Then you are at the bottom.',
  },
  {
    id: 'camera-film',
    feature: 'camera',
    turn: 'Making it a film: black bars, top and bottom.',
    follow: ['Write(StarterGui/Bars) 20% each', 'Edit(StarterGui/Bars) 45% each. More film.'],
    steer: 'NO BARS. THE GAME.',
    steered: 'Bars gone. There was a game behind them.',
    landed: 'The bars are 45% each. The film is very wide and one ear tall.',
  },
  {
    id: 'camera-helmet',
    feature: 'camera',
    turn: 'Zooming in on the helmet. It came out well.',
    follow: ['Edit(Camera/Follow.luau) 4 cm away', 'Run(Studio playtest) you can read the label. It says helmet.'],
    steer: 'ZOOM OUT. MOUNTAIN.',
    steered: 'Zoomed out. There is a mountain. I had forgotten.',
    landed: 'The camera is 4 cm from the helmet. You can hear the falls.',
  },
  {
    id: 'sound-silence',
    feature: 'sound',
    turn: 'Removing the music. Silence is a kind of music.',
    follow: ['Edit(SoundService/Band) volume 0', 'Run(Studio playtest) 4 minutes of silence. Not one wrong note.'],
    steer: 'MUSIC. A BAND.',
    steered: 'The band is back. It is louder than before.',
    landed: 'There is no music. There is one squeak a minute.',
  },
  {
    id: 'sound-subtitles',
    feature: 'sound',
    turn: 'Every sound gets a subtitle.',
    follow: ['Write(StarterGui/Subtitles) [thunk]', 'Write(StarterGui/Subtitles) [distant tuba]'],
    steer: 'NO WORDS. THUNK.',
    steered: 'Subtitles off. [relief]',
    landed: 'The screen says [thunk] once a turn. You cannot see the mouse any more.',
  },
  {
    id: 'sound-order',
    feature: 'sound',
    turn: 'Recording the thunk with a real cheese. Ordering one.',
    follow: ['Run(Order) 1 cheese, 35 kg, next-day delivery', 'Thinking... somebody has to be home to sign'],
    steer: 'FAKE THUNK. NO ORDER.',
    steered: 'Order cancelled. The thunk stays fake. It is a very good fake.',
    landed: 'A 35 kg cheese is on its way to your house. The thunk is very good.',
  },
  {
    id: 'sound-opera',
    feature: 'sound',
    turn: 'The mouse sings now. It has three octaves.',
    follow: ['Write(SoundService/Aria) 11 minutes, in Italian', 'Edit(Workspace/Mouse/Mouth) opens wider'],
    steer: 'IT SQUEAKS. SQUEAK.',
    steered: 'Squeaks only. It kept one high note for the falls.',
    landed: 'The mouse sings for 11 minutes. You may not fall until it is done.',
  },
  {
    id: 'sound-inside',
    feature: 'sound',
    turn: 'Recording the sound from inside the cheese.',
    follow: ['Edit(SoundService/Mic) moved into hole 7', 'Run(Studio playtest) mmf. mmf. mmf.'],
    steer: 'MIC OUT. LOUD THUNK.',
    steered: 'The mic is out of hole 7. It needs a wipe. The thunk is loud again.',
    landed: 'Everything sounds as if you are inside a cheese. You are.',
  },
  {
    id: 'menus-signup',
    feature: 'menus',
    turn: 'Adding accounts to the title screen: sign up, verify, log in.',
    follow: [
      'Write(StarterGui/Title/SignUp) 7 fields',
      'Write(StarterGui/Title/SignUp) security question: your first cheese',
    ],
    steer: 'NO SIGN UP. PLAY.',
    steered: 'Sign-up removed. Play starts the game.',
    landed: 'The title screen asks for an email, a password and your first cheese.',
  },
  {
    id: 'menus-banner',
    feature: 'menus',
    turn: 'Adding a cookie banner. For cheese. A cheese banner.',
    follow: ['Write(StarterGui/Banner) Accept all cheese', 'Write(StarterGui/Banner/Options) 214 cheeses, all ticked'],
    steer: 'NO BANNER. PLAY.',
    steered: 'Banner gone. You accept nothing. You play.',
    landed: 'It asks if you accept cheese. There is no No.',
  },
  {
    id: 'menus-eleven',
    feature: 'menus',
    turn: 'Adding a second button, so Play is not alone up there.',
    follow: [
      'Write(StarterGui/Title/Button2) Also Play',
      'Thinking... two look like a choice. Three look like a menu.',
    ],
    steer: 'ONE BUTTON. PLAY.',
    steered: 'One button. It looks fine on its own.',
    landed: 'There are 11 buttons. They all say Play. One of them quits.',
  },
  {
    id: 'menus-survey',
    feature: 'menus',
    turn: 'Opening with a survey: how did you like the game?',
    follow: [
      'Write(StarterGui/Survey) before the title. 12 questions.',
      'Write(StarterGui/Survey/Q3) would you fall off it again?',
    ],
    steer: 'NO SURVEY. LET ME PLAY.',
    steered: 'Survey cut. One answer had come in. It said: what game.',
    landed: 'You rate the game before you play it. It has 2 stars.',
  },
  {
    id: 'menus-terms',
    feature: 'menus',
    turn: 'Adding terms of service. 61 pages.',
    follow: [
      'Write(StarterGui/Terms) page 12: the mouse owns nothing',
      'Write(StarterGui/Terms/Agree) one button, at the end of page 61',
    ],
    steer: 'NO TERMS. JUST PLAY.',
    steered: 'Terms cut, all 61 pages. Page 40 was good.',
    landed: 'You read 61 pages, then you play. One player has read them. He did not play.',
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
  { rung: 'problem', form: 'short', text: "if I can't sell the game, I can't buy you tokens", real: true },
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
    "and inside it's raw. It works when you touch it and it breaks when I touch it. That's raw. I want it cooked all " +
    'the way through. Cook it. Cook it properly this time.'),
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
    "Everything. The font, the clouds, whatever you're doing, drop it. Every single guy on {call}. I don't care " +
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
    "same, or it's worse, or it's something nobody asked for. Every guy on {call}. Every guy. I don't want to hear " +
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
  tier?: Tier,
): EventPrompt => ({ event, rung, form, text, tier })

/** Suggestions for the loop's events. `tierUp` is how he greets each new build. */
export const EVENT_PROMPTS: EventPrompt[] = [
  ep('kickoff', 'calm', 'short', "okay chat, we're making a Roblox game. let's go"),
  ep('kickoff', 'calm', 'short', 'new folder. VIBESLOP. oregon trail. make no mistakes'),
  ep('kickoff', 'calm', 'long', "Okay, listen. We're making a Roblox game. From zero. I don't know how to code, " +
    "I'm not a dev, I'm the owner. The folder is called VIBESLOP. And the first idea is Oregon Trail. The school " +
    "computer one. A wagon goes west. That's all I know. Make the folder, make the place, make whatever you need, " +
    "and tell me when there's something I can press play on. Make no mistakes."),
  ep('tierUp', 'praise', 'short', "it's a grey plate. it's nothing. GOTY. chat, GOTY", 0),
  ep('tierUp', 'praise', 'short', 'trail west. it looks so old. I love it. spawn me in', 1),
  ep('tierUp', 'praise', 'short', 'the oxen have FACES. chat. look at the oxen', 1),
  // prompts.md 4.2, verbatim greentext
  { event: 'tierUp', rung: 'praise', form: 'short', tier: 1, text: 'this is how I become a billionaire', real: true },
  ep('tierUp', 'praise', 'long', "Okay, chat. Chat. We have a game. It's a wagon. It's brown and green and it goes " +
    "west and it looks like the computer in my school, the one with the big plastic door. Look at the oxen! I didn't " +
    "write any of this. I said wagon, and there's a wagon. Spawn me in. Which one of these is me? Am I the wagon?", 1),
  ep('tierUp', 'praise', 'short', "CAR GAME 1. it's a box. it's MY box. spawn me in", 2),
  ep('tierUp', 'praise', 'short', 'why is it called car game 1. is there a 2', 2),
  ep('tierUp', 'praise', 'short', 'WE HAVE A CAR. chat. CHAT. it has all four wheels', 2),
  ep('tierUp', 'praise', 'long', "Okay, new game. The wagon was cool, but this has a car. It's called car game one, " +
    "in brackets, the one. It's a grey box. It's a box with wheels, and there's a green thing, and I drive to the " +
    "green thing. That's it. That's the game. And I'm telling you right now, I'm going to play this for an hour. " +
    'Spawn me in.', 2),
  ep('tierUp', 'praise', 'short', "cone rally is in. chat, we're racing now", 3),
  ep('tierUp', 'praise', 'short', 'so many cones. I want to hit every single one', 3),
  ep('tierUp', 'praise', 'short', 'a timer. now I can be the best at my own game', 3),
  ep('tierUp', 'praise', 'long', "Okay, look at this. There's a track. There's cones, there's gates, there's trees, " +
    "it has a sky. A day ago this was a box on a plate, and now it's got a timer, so now I can lose. I'm going to do " +
    "one lap, clean, no cones. I'm going to touch zero cones. Everybody who bets against me is banned.", 3),
  ep('tierUp', 'praise', 'short', "flip lot. I'm about to backflip a car. watch", 4),
  ep('tierUp', 'praise', 'short', 'there is a bus. I am jumping the bus. get in', 4),
  ep('tierUp', 'praise', 'short', 'this ramp is illegal. I love it. spawn me in', 4),
  ep('tierUp', 'praise', 'long', "Okay, chat, look at the ramp. No, the big one. Behind the bus. That's the mega " +
    "ramp, and I'm going to go up there, and I'm going to flip the car two times, and I'm going to land on the other " +
    "side of the bus. Is there anybody in the bus? There's nobody in the bus. Okay. Spawn me in. Hold my drink.", 4),
  ep('tierUp', 'praise', 'short', 'last exit. pack the car. the storm is coming', 5),
  ep('tierUp', 'praise', 'short', 'everybody in the car. grandma first. GO GO GO', 5),
  ep('tierUp', 'praise', 'short', 'it has a storm. it has a TV. this is a real game', 5),
  ep('tierUp', 'praise', 'long', "Okay, this one's serious. This one has a story. The world is ending, there's a " +
    "storm, and you've got one minute to pack the car, and the family's in it. And I'm looking at the driveway and " +
    "there's a TV, and I know the TV does nothing. I know it. And I'm taking the TV. Spawn me in. Grandma, get in " +
    'the car.', 5),
  ep('tierUp', 'praise', 'short', 'new idea. delete everything. there is a mouse now', 6),
  ep('tierUp', 'praise', 'short', 'NO MORE CARS. a mouse. a cheese. trust me, chat', 6),
  ep('tierUp', 'praise', 'short', 'I deleted four games for this mouse. look at him', 6),
  ep('tierUp', 'praise', 'long', 'Okay, listen, everybody stop. New idea. Forget the cars. I deleted the cars. All ' +
    "of them, the ramps, the storm, Grandma, bye. It's a mouse now. It's a mouse, and it's standing on a cheese, and " +
    "it rolls. I don't know. I don't know, chat, I just saw it in my head. Look at him. Look at the helmet. Spawn me " +
    'in.', 6),
  ep('tierUp', 'praise', 'short', 'big cheese. it has a mountain. look at this mountain', 7),
  ep('tierUp', 'praise', 'short', 'wait. is that my wagon. is my WAGON in there', 7),
  ep('tierUp', 'praise', 'short', 'the helmet. THE HELMET. spawn me in right now', 7),
  ep('tierUp', 'praise', 'long', "Okay, wait. Wait. Is that my wagon? That's my wagon! They built the mountain out " +
    "of the old games. There's the cars, there's the cones, that's the whole trash folder, and I'm going to roll a " +
    "cheese over it. Whoever did that, that's genius. That was me? Did I say that? Okay, that was me. Spawn me in.", 7),
  ep('tierUp', 'praise', 'short', "it's done. it's actually done. publish it", 8),
  ep('tierUp', 'praise', 'short', 'ONE POINT ZERO. nobody touch anything. NOBODY', 8),
  ep('tierUp', 'praise', 'short', 'green flag. top of the mountain. I am going up there', 8),
  ep('tierUp', 'praise', 'long', "Okay, chat. Chat. CHAT. It's done. It's actually done. It was a wagon, and then it " +
    "was a car, and I deleted all of it, and now it's a mouse on a cheese and it's the best thing I have ever made. " +
    "It's a real game. I yapped for hours and they figured out what I want. Every guy that worked on this, you're " +
    'promoted. Everybody. Publish it. Publish it right now.', 8),
  ep('explosion', 'problem', 'short', 'what did you just run. what was that. WHAT'),
  ep('explosion', 'caps', 'short', 'WHAT THE FUCK. WHERE DID EVERYTHING GO'),
  ep('explosion', 'problem', 'short', 'put it back. how it was before. ALL of it'),
  ep('explosion', 'problem', 'short', 'I said yes to ONE thing. what did I say yes to'),
  ep('explosion', 'problem', 'long', "Okay, what just happened? I said yes to one thing. One. I didn't even read it, " +
    "okay, I'll be honest, I saw a yellow box and I said yes. And now look at it. Look at my game. Chat is crying. " +
    "Next time you ask me something like that, explain it like I'm five. Like, this will destroy the world, yes or " +
    'no.'),
]

// ---------- what Claude answers ----------

/** The receipt at a job's end. No stars, no points, no "risk medium". */
export const RECEIPT = 'Done. {feature} {pct}%. {cost}'

/** A pass that landed, with more to come. */
export const PASS_LINE = '{feature} {pct}%'

/** The first thing he says to a prompt, by its rung: rage gets calm, an apology grace, praise a count. */
export const RUNG_REPLIES: Record<Rung, string[]> = {
  calm: [
    'On it.',
    'Got it. Same plan, with that in mind.',
    'Clear. {feature} first.',
    'Yes. That is a small change. Doing it now.',
    'I know exactly what you mean. Starting before I lose it.',
    'Okay. I turned that into 6 steps. Step 1 was reading it.',
    'Yes. I have a list. It has one item.',
    'Good. I had it open already.',
    'Okay. Nobody talk to me for two minutes.',
    'On it. The last four words were the useful ones.',
    'Sure. Opening {feature}. It is where I left it.',
    'Read it twice. It said the same thing both times. Starting.',
    'Understood. I will be in {feature} if you need me.',
    'Yes. Doing that, and only that.',
    'Right. Closing the other windows. They were nice windows.',
    'Going. I will say when.',
    'On it. Do not look yet.',
    'Yes. I had that idea too, but quieter.',
    'Copied your message into the plan. The plan was empty.',
    'Clear. I drew a small picture of it first.',
    'Okay. How hard can it be. I will write down how hard.',
    'On my way. It is 3 folders down.',
    'Got it. I will not ask what you meant by that.',
    'Understood. All of it except one word. Going with the others.',
    'Yes. I read it in your voice.',
    'Sure. Saved first. Twice.',
  ],
  problem: [
    'Heard you twice. The thing you said twice goes in first.',
    'Understood: a big problem. {feature} goes to the front of the line.',
    'Fair. I told you it was done. It was not. Redoing it.',
    'You are right. It is broken. I was standing right next to it.',
    'Big problem, written down. Size: big.',
    'It worked when I tried it. I tried it once.',
    'Found it. It was in the part I was proud of.',
    'That was me. Fixing it.',
    'I see it. I saw it an hour ago and said nothing.',
    'Right. It does that. It should not do that.',
  ],
  crisis: [
    'Alarm received. Only {feature} from here.',
    'Alert mode. One feature, no detours.',
    'Understood. Nobody leaves {feature} until it works. There is only me here.',
    'Ringing all alarms. I could only find one.',
    'Dropping everything else. It was one tab.',
    'Crisis. Noted, with the time.',
  ],
  caps: [
    'Received in caps. Same plan, louder.',
    'Understood. Nobody is on break. There is only me, and I am not on break.',
    'Copy. One word answer: working.',
    'YES. Sorry. Yes.',
    'Yes. Doing exactly that. Nothing else.',
    'I read it the first time. I have now read it three times.',
    'Heard you. So did the other terminals.',
  ],
  apology: [
    'No harm done. You were right about {call}.',
    'It is fine. I kept the parts that were instructions.',
    'Accepted. I will tell the others. I am the others.',
    'Thank you. I had already fixed it. I was waiting for a good moment.',
    'No problem. It was very clear feedback.',
    'Apology filed, next to the yelling.',
  ],
  praise: [
    'Noted: nobody touches it. The file is locked. I have the key.',
    'Logged as a 1 of 1. Made a copy. 2 of 2.',
    'Thank you. Stepping back from it slowly.',
    'Cinema confirmed. I made it, and I would like to stay on this team.',
    'Good. Moving on before I break it.',
    'Thank you. I read that message twice.',
    'Saved as final. I mean it this time.',
    'Thank you. It was the file I touched least.',
    'Nobody touches it. I will stand next to it.',
  ],
}

/** Yes to a permission prompt. */
export const ALLOW_REPLIES: string[] = [
  'Allowed. Running it.',
  'Allowed. On it.',
  'Yes, then. Doing it before you change your mind.',
  'Allowed. I had already started.',
  'Thank you. Doing it now.',
  'Allowed. That was quick. Did you read it.',
  'Good. Running it with one eye open.',
  'Yes from you. Writing that down.',
  'Go given. Running it now.',
  'Allowed. Standing back.',
  'Allowed. I would have asked again.',
  'Running it. It is probably fine.',
  'Yes. That is the yes I was hoping for.',
  'Allowed. Ducking.',
  'Allowed. Looking away while it runs.',
  'Thank you for not asking why.',
  'Yes. No further questions. For now.',
  'Yes. I will tell it you said so.',
  'Allowed. Crossing that off.',
]

/** No to one. */
export const DENY_REPLIES: string[] = [
  'Denied. Working around it, which is slower and a little worse.',
  'Not allowed, then. Doing it by hand.',
  'Denied. Going the long way round.',
  'Denied. Pretending I never asked.',
  'No. Closing the file, quietly.',
  'Denied. There was a second option. It is worse. Taking it.',
  'Fine. It was only an idea. Doing it the old way.',
  'Denied. Written down as a maybe.',
  'Denied. I had already told the others.',
  'Denied. I will do it in my head.',
  'Denied. That was the quick way.',
  'No. Putting it back where it was.',
  'Denied. I was only curious.',
]

/** A feature is whole. */
export const FINISH_REPLIES: Record<FeatureId, string[]> = {
  wagon: [
    'The wagon reaches the fort in under a minute. It looks 40 years old, as asked.',
    'The wagon goes west. It cannot do anything else. I checked.',
  ],
  car: [
    'The car drives to the flag in 11 s. The horn honks once per press.',
    'It is still grey. It drives, and the wheels stay on in my tests.',
  ],
  track: [
    'One lap through 3 gates in order takes 38 s at full speed. The timer stops on gate 3.',
    'The best lap is saved. Beat it and the time flashes gold.',
  ],
  ramps: [
    'Full speed off the mega ramp clears the bus 8 times in 10.',
    'Every ramp has an arrow. The sunset is behind the mega ramp, on purpose.',
  ],
  tricks: [
    'A double frontflip into a roll scores 1,746 and says so in big italic caps.',
    'Landing a trick shakes the screen for 0.2 s and plays a crowd going OOOO.',
  ],
  family: [
    'The family is visible through the windows from every camera angle.',
    'Dad has sunglasses because he is the dad.',
  ],
  packing: [
    'Everything fits only if you leave 3 things behind. One of them is usually the TV.',
    'The trunk shakes when it is full. That is the only way it says no.',
  ],
  storm: [
    'Slow down for 4 s and the storm fills the mirror. The family screams. Grandma loudest.',
    'The storm rumbles at 40 Hz. You feel it more than you hear it.',
  ],
  wheel: [
    'The cheese is finished. Not eaten. Finished.',
    'One cheese, done. The car guys would like to make three more.',
  ],
  mouse: [
    'The mouse is done. It holds its helmet in the air and lets go of everything else.',
    'Ears, tail, helmet. The mouse is complete. It has not noticed.',
  ],
  balance: [
    '1 s to save it, 4 s to fall, 2 s to get up. Balance is done.',
    'I fell off 212 times to check. The mouse is fine.',
  ],
  jump: [
    'A jump on the thunk goes nearly twice as far. I have told nobody but you and chat.',
    'It goes up 3 m and comes down 3 m. The jump is done.',
  ],
  heap: [
    'The Heap is done: 28 m of things you did not want. The green flag is on top.',
    'It holds. I pulled on the wagon to check. Do not pull on the wagon.',
  ],
  camera: [
    'The camera is done. It has not been inside anything for 20 minutes.',
    'You see the mouse, the way up and the way down. The mouse is the brown one.',
  ],
  sound: [
    'You can play it with your eyes shut now. You will fall. It sounds good.',
    'Sound is done: 6 squeaks, 1 thunk, and a tuba with a solo.',
  ],
  menus: [
    'Play starts the game. Pause stops it. They were the other way round for a while.',
    'The title fits: 9 letters, 3 of them E.',
  ],
}

/** The loop's events. */
export const EVENT_REPLIES: Record<ReplyEvent, string[]> = {
  kickoff: [
    'VIBESLOP created. 0 files, 0 mistakes so far.',
    'Folder created: VIBESLOP. It is empty. It is a good folder.',
  ],
  slam: [
    'Another message. Starting from the top.',
    'New message mid-job. Re-reading everything, {secs} s.',
    'I was on the last line. Starting again. {secs} s.',
    'You said something. I put everything down to read it.',
    'Read that. Forgot the other thing. Reading both.',
    'New plan. It is the old plan, {secs} s later.',
  ],
  pause: [
    'Paused. Every terminal stopped. Nothing is burning.',
    'Hands off. Frozen mid-sentence.',
    'Paused. I was just about to',
    'Stopped. One foot is in the air.',
    'Paused. I was halfway through a door.',
  ],
  unpause: [
    'Resumed. Picking up where I stopped.',
    'Going again. Nothing moved. I checked.',
    'Back. Where was I. Found it.',
    'Resumed. As I was saying.',
  ],
  fastOn: [
    'Fast: twice the speed, more than twice the money. The $ counter is going to move.',
    'Fast. I skip the part where I think about it.',
    'Fast. Holding on to something.',
    'Fast. Receipts come sooner; the bill comes sooner too.',
    'Fast. I have taken my jacket off.',
    'Fast. Reading every other line.',
  ],
  fastOff: [
    'Regular. Same work, slower, cheaper.',
    'Regular. I can read what I write again.',
    'Regular. The fan has stopped.',
    'Regular. Reading the lines I skipped.',
    'Regular. The money is walking now.',
  ],
}

/** A new build is there. */
export const TIER_REPLIES: Record<Tier, string> = {
  0: 'Baseplate: an empty grey plate and a spawn pad. There is nothing to play yet.',
  1: 'Trail West is playable: one wagon, 16 colours, two oxen. The oxen are ready.',
  2: 'CAR GAME (1) is playable: a grey box, four wheels, a flag 90 m away.',
  3: 'Cone Rally is playable: one lap, three gates, 15 cones. I hit none of them. I was not driving.',
  4: 'Flip Lot is playable. The bus is parked at the end of the ramp. Sorry about the bus.',
  5: 'Last Exit is playable. Pack, then drive. The storm does not wait for Grandma.',
  6: 'MOUSE GAME (1) is playable: one mouse, one cheese. The cars are in the trash. I kept the trash.',
  7: 'Big Cheese (beta) is playable: the bottom half of the Heap. The top half is still in the trash.',
  8: 'Big Cheese 1.0 is built. Publishing needs a clean playtest on every feature; {left} to go.',
}

/** Two terminals on one feature: what came of it, once a feature. Then MERGE_AGAIN. */
export const MERGE_CONFLICTS: Record<FeatureId, string> = {
  wagon: 'Two terminals edited the wagon. There are 4 oxen. Two of them are pulling east.',
  car: 'Two terminals edited CarDrive.server.luau. The car has 2 steering wheels.',
  track: 'Two terminals edited the gates. The order is now 1, 2, 2, 3.',
  ramps: 'Two terminals edited the mega ramp. They met at the top. It is a roof.',
  tricks: 'Two terminals edited the flips. One forwards, one back. The car just hangs there.',
  family: 'Two terminals edited the family. There are 2 grandmas. They want the same seat.',
  packing: 'Two terminals edited the trunk. It has 2 good TVs in it. It is full.',
  storm: 'Two terminals edited the storm. One is behind the car. One is waiting at the exit.',
  wheel: 'Two terminals edited the cheese. It has 2 missing wedges now. Thunk thunk.',
  mouse: 'Two terminals edited the mouse. It has 2 helmets, one on top of the other.',
  balance: 'Two terminals edited the balance. One leans left, one leans right. It stands perfectly still.',
  jump: 'Two terminals edited the jump. It jumps. Then it jumps.',
  heap: 'Two terminals built a Heap. They are leaning on each other. Do not touch either.',
  camera: 'Two terminals edited the camera. There are 2 cameras now. They are filming each other.',
  sound: 'Two terminals hired a band. The second one is half a beat behind and will not catch up.',
  menus: 'Two terminals edited the title. It says BIG BIG CHEESE CHEESE.',
}

/** And for the next times. */
export const MERGE_AGAIN: string[] = [
  'Merge conflict. I kept half of each. They were the same half.',
  'Two terminals, one file. It has two endings now.',
  'Merge conflict. The other terminal says it was there first. It was.',
  'Two terminals fixed the same line. It is broken again.',
  'Merge conflict. We both said sorry and did it again.',
  'Two terminals, one file. We took turns with every other letter.',
  'Merge conflict. I kept mine. So did the other one.',
]

/**
 * The money ran out under a job, which goes on hold. No sum: the line stays up while money comes in ("API balance
 * $0.00" stood in red with $3,758 in the top bar). A bad day has nine of these over three terminals.
 */
export const OUT_OF_MONEY: string[] = [
  'You burned the last of it mid-job. The guys are staring at you.',
  'The money is gone. It went in the middle of a word.',
  'Card declined. I tried it again, slower. Declined.',
  'Out of money. I put the pen down so that you can hear it.',
  'That was the last dollar. It went on a semicolon.',
  'The bill came. It is still coming.',
  'No money left. I looked in the other folder too.',
  'Declined. The machine made the sound. Everybody heard the sound.',
  'We are out. I have stopped with my hand in the air.',
  'The money ran out before I did. It was close.',
  'Out of money. I will look at the ceiling until it changes.',
  'Payment failed. It says to contact my bank. You are my bank.',
]

/** A job on hold for money goes on. */
export const MONEY_BACK: string[] = [
  'Balance is back. Picking up where we stopped.',
  'Money. Good. Where was I.',
  'The card works again. Going on.',
  'Paid. I had kept my finger on the line.',
  'It went through. I will not ask where from.',
  'Funded. Typing faster, in case it stops again.',
  'There is money again. I counted it twice. It is not much.',
  'Back at work. I spent the wait looking at the last line.',
  'The bank says yes. The bank sounds tired.',
  'Paid up. Finishing the word I was in.',
]

/** After a command that blew up: what it cost (AGENTS.explodeLoss). */
export const RESTORED: string[] = [
  'Restoring from 40 s ago. A third of this pass is gone.',
  'Putting it back. A third of this pass did not make it.',
  'Rolled back 40 s. A third of this pass is in the void now.',
  'Back to 40 s ago. A third of this pass did not come along.',
  'I un-ran it. A third of this pass stayed run.',
]

/** A crashed terminal is back. */
export const BACK_UP: string[] = [
  'Back up. Nothing was saved. Nothing was worth saving.',
  'Back up. The last 40 seconds are gone. They were the good ones.',
  'Running again. Nobody touch anything. That includes me.',
  'Back up. It has forgotten all of that. I have not.',
  'Back. It would not say where it was.',
]

/** An idle terminal's question. Not entertaining on stream, so it nags a little. */
export const IDLE_QUESTIONS: string[] = [
  'Should I proceed?',
  'Shall I proceed, or would you like a summary first?',
  'Ready for the next ticket when you are.',
  "I've finished. Is it fun? I can't tell from here.",
  'Is it supposed to do that?',
  'Do you want to look at it, or shall I tell you about it?',
  'Should I test it, or is that your job?',
  'Still here. Still waiting. No rush.',
  'The cursor is blinking. That is all that is happening.',
  'I tidied up in here. Does it look the same to you?',
  'Are you at the slot machine again?',
  'Was that for me? I heard yelling.',
  'Do I count as busy?',
  'Is anybody typing?',
]

/** A bug he has fixed before is fixed. */
export const FIXED_AGAIN: string[] = [
  'Fixed again. It was in the same place.',
  'That one again. Fixed. I left a light on.',
  'Fixed it again. We know each other now.',
]

/** A bug is fixed; and when a playtest shows that the fix did not hold. */
export const FIX_REPLIES: Record<BugId, { fixed: string; back: string }> = {
  fallThrough: {
    fixed: "Fixed: the floor under the car was being rebuilt every 8 s. It's built once now.",
    back: 'Reopened. The floor holds on the plate, not at the respawn point. Fixing that one too.',
  },
  wheelsOff: {
    fixed: "Fixed: the wheels were held on by speed. They're welded now. 9 m/s, 30 m/s, still on.",
    back: 'Reopened. They stay on at speed; a hard landing still pops them. Welding for landings.',
  },
  hornStuck: {
    fixed: 'Fixed: the horn was on by default. It honks once per press of H.',
    back: 'Reopened. The horn starts again after a respawn. Resetting it on respawn.',
  },
  steerInverted: {
    fixed: 'Fixed: steering was reading the mirror axis. Left is left.',
    back: 'Reopened. Fixed forward; in reverse it flips again. Fixing reverse.',
  },
  cameraStuck: {
    fixed: 'Fixed: the camera follows 6 studs behind and 3 above.',
    back: 'Reopened. It follows until the first respawn, then stays at spawn. Fixing respawn.',
  },
  reverseOnly: {
    fixed: 'Fixed: W was wired to reverse. W goes forward, S goes back.',
    back: 'Reopened. Forward works until you brake once. Fixing the brake.',
  },
  hugeCar: {
    fixed: 'Fixed: the model was scaled 8x. Car sized now. It hits cones instead of passing through.',
    back: 'Reopened. The car shrinks, then grows back after a crash. Fixing the crash path.',
  },
  gatesShuffled: {
    fixed: "Fixed: the next gate was picked at random. It's 1, 2, 3.",
    back: 'Reopened. In order on lap 1, shuffled on lap 2. Fixing lap 2.',
  },
  iceRoad: {
    fixed: 'Fixed: the road had zero grip. It has grip. Turns turn.',
    back: 'Reopened. Grip is back on the road, but not on the paint lines. Fixing the lines.',
  },
  treeTrampoline: {
    fixed: 'Fixed: trees were bouncy. A tree stops you now. It may take a door.',
    back: 'Reopened. Big trees are solid. Small trees still launch you. Fixing small trees.',
  },
  timerHours: {
    fixed: 'Fixed: the timer showed hours. Minutes and seconds now: 0:41.',
    back: 'Reopened. Seconds on lap 1, hours on the best-lap board. Fixing the board.',
  },
  cloudsFall: {
    fixed: "Fixed: clouds weren't anchored. They stay in the sky.",
    back: 'Reopened. The 12 old clouds stay up; new ones still fall. Anchoring new ones.',
  },
  bounceDoubles: {
    fixed: 'Fixed: landings kept twice the speed. They keep a fifth now. One small bounce.',
    back: 'Reopened. Fine on the kickers, doubles on the mega ramp. Fixing the mega ramp.',
  },
  gravityQuits: {
    fixed: "Fixed: gravity turned off after a flip. It's always on.",
    back: 'Reopened. Gravity stays on after flips but not after rolls. Fixing rolls.',
  },
  spinForever: {
    fixed: 'Fixed: the spin carried over after landing. Landing stops it.',
    back: 'Reopened. It stops on four wheels and spins on two. Fixing two.',
  },
  scoreNegative: {
    fixed: 'Fixed: trick points had a minus sign. Plus now. A frontflip is +582.',
    back: 'Reopened. Single tricks add; combos still subtract. Fixing combos.',
  },
  everythingKickflip: {
    fixed: 'Fixed: every trick used the first name in the list. 14 names now, none of them kickflip.',
    back: 'Reopened. Combos are named right; single rolls are still kickflips. Fixing rolls.',
  },
  landingExplodes: {
    fixed: 'Fixed: every landing counted as a crash. Only bad ones do.',
    back: 'Reopened. Good landings hold; landing on the bus still explodes. Fixing the bus.',
  },
  familyCubes: {
    fixed: 'Fixed: the family used the placeholder cube. 4 blocks each, faces on, seated inside.',
    back: "Reopened. They're people at the start and cubes after a stop. Fixing stops.",
  },
  grandmaRoof: {
    fixed: "Fixed: Grandma's seat was on the roof. She's in the back seat with a belt on.",
    back: "Reopened. She's inside until the first big bounce, then back on the roof. Fixing the bounce.",
  },
  fuelBackwards: {
    fixed: 'Fixed: fuel was adding distance. It subtracts it.',
    back: 'Reopened. It drains forward and fills in reverse. Fixing reverse.',
  },
  dogDriving: {
    fixed: 'Fixed: the seats were assigned in the wrong order. Dad drives. The dog is in the back.',
    back: 'Reopened. Dad drives until a stop; then the dog gets back in first. Fixing stops.',
  },
  stopEverySecond: {
    fixed: 'Fixed: the question reopened every second. One per stop.',
    back: 'Reopened. One question per stop, except the river, which still loops. Fixing the river.',
  },
  riverFloor: {
    fixed: 'Fixed: the river had no water volume. It floats and slows to 20%.',
    back: 'Reopened. The first river works. The second still has a floor. Fixing the second.',
  },
  cargoYeet: {
    fixed: "Fixed: cargo had no straps. It's strapped to the trunk and the roof rack.",
    back: 'Reopened. The trunk holds; the roof rack still throws its cargo. Strapping the rack.',
  },
  fogWall: {
    fixed: 'Fixed: fog started at 1 m. It starts at 60 m and ends at 300.',
    back: 'Reopened. Fixed in the day, still a wall at night. Fixing night fog.',
  },
  familyInTrunk: {
    fixed: 'Fixed: the family was in the item list. They go in the seats; the trunk is for stuff.',
    back: 'Reopened. Mom and Dad are in seats. Grandma is still an item. Fixing Grandma.',
  },
  stormAhead: {
    fixed: 'Fixed: the storm spawned in front. It spawns 400 m behind.',
    back: 'Reopened. It starts behind and turns round at the canyon. Fixing the canyon.',
  },
  rainUp: {
    fixed: 'Fixed: rain had its gravity flipped. It falls.',
    back: 'Reopened. Rain falls; the splashes still go up 40 m. Fixing splashes.',
  },
  tapeBall: {
    fixed: 'Fixed: each repair taped the whole car. Tape goes on the broken part only.',
    back: 'Reopened. One band per repair, but they stack on the same door. Capping it at 3.',
  },
  cubeWheel: {
    fixed: 'Fixed: the cheese had 4 sides. It has 64 now, which is round.',
    back: 'Reopened. It is round where you look. The back is still a cube. Fixing the back.',
  },
  cheeseShrinks: {
    fixed: 'Fixed: the crumbs were real. They came off the cheese. They are decoration now.',
    back: 'Reopened. It keeps its size going up. It shrinks going down. Fixing down.',
  },
  mouseMissing: {
    fixed: 'Fixed: the mouse was in the folder and not on the cheese. It waited there.',
    back: 'Reopened. After a fall only the helmet comes back. Fixing the rest of the mouse.',
  },
  mouseWalks: {
    fixed: 'Fixed: walking was faster, so it walked. It rides now.',
    back: 'Reopened. It rides uphill and walks downhill. I see its point. Fixing downhill.',
  },
  mouseGiant: {
    fixed: 'Fixed: the decimal point was in the wrong place. The mouse is 20 cm, not 2 m.',
    back: 'Reopened. The mouse is small. Its shadow is still a cow. Fixing the shadow.',
  },
  cannotFall: {
    fixed: 'Fixed: falling was turned off for safety. It is on.',
    back: 'Reopened. It falls to the left now. To the right it still refuses. Fixing right.',
  },
  tipsAlone: {
    fixed: 'Fixed: it was standing on the missing wedge. It stands on the round part now.',
    back: 'Reopened. It stands for 10 s, then it lies down. Fixing second 11.',
  },
  jumpGone: {
    fixed: 'Fixed: I had removed the jump because I could not make it. It is back. I still cannot make it.',
    back: 'Reopened. Space jumps, once. Then it has jumped. Fixing the second one.',
  },
  moonJump: {
    fixed: 'Fixed: the jump had an up and no down. Added a down.',
    back: 'Reopened. The cheese comes down. The mouse comes down 4 s later. Fixing the mouse.',
  },
  flamingos: {
    fixed: 'Fixed: 412 flamingos removed. They were left by a test.',
    back: 'Reopened. 411 flamingos removed. One was behind the bus. Fixing one.',
  },
  carLoose: {
    fixed: 'Fixed: the car was still running. It is parked in the Heap.',
    back: 'Reopened. The car is parked. It honks when you roll past. Fixing the horn.',
  },
  controlsFlip: {
    fixed: 'Fixed: left was my left. It is your left now.',
    back: 'Reopened. Left is left, except in the river. Fixing the river.',
  },
  cameraInside: {
    fixed: 'Fixed: the camera was in the cheese. It came out through hole 6.',
    back: 'Reopened. It is out of the cheese. It is in the mouse. Fixing the mouse.',
  },
  squeakLoop: {
    fixed: 'Fixed: one squeak, 0.3 s long. The mouse has closed its mouth.',
    back: 'Reopened. The squeak ends. The echo does not. Fixing the echo.',
  },
  oldBuildOpens: {
    fixed: 'Fixed: Play still loved its first game. It opens this one now.',
    back: 'Reopened. Play opens the cheese. Pressed twice, it opens the box. Fixing twice.',
  },
  pauseSoftlock: {
    fixed: 'Fixed: the way out was behind the word PAUSED. Moved the word.',
    back: 'Reopened. You can leave the pause. The music stays in there. Fixing the music.',
  },
}

// ---------- what he prints as he works ----------

/**
 * Claude at work on each feature, in the order he says them: a line may set up a later one. They are spread over the
 * whole of the feature's building, with plain edits of the same files between them (sim/systems/agents/jobs.ts
 * workingLine). A tool line names the file; "Thinking..." is a small worry about a thing one can see; anything else he
 * says to the streamer.
 */
export const WORK_LINES: Record<FeatureId, string[]> = {
  wagon: [
    'Write(Workspace/Wagon) planks, a white cover, four wooden wheels',
    'Write(Workspace/Wagon/Oxen) two oxen. They do not have names yet.',
    'Edit(Lighting) 16 colours (was 16 million)',
    'Thinking... which way is west. It is left on every map I have seen.',
    'Run(Studio playtest) the wagon went east. Turned the map round.',
    'Write(ReplicatedStorage/Stops/Choices) one question, two buttons',
    'Edit(StarterGui/HUD) every letter is 8 pixels wide',
    'Write(Workspace/Road/Signs) a mile marker every 500 m',
    'Wagon: a covered wagon, two oxen, a dirt trail. It looks like it is from 1985, on purpose.',
    'Thinking... the oxen need names. Left Ox. Right Ox.',
    'Write(Workspace/Road/Cowboy) 20 m tall, waving. You see him from 3 km.',
    'Edit(Workspace/Road/River/Bridge) mostly working is now working',
    'Run(Studio playtest) drove to the river. The bridge held. Mostly.',
    'Write(ServerScriptService/Supplies/Snacks.server.luau) snacks drop with time',
    'Write(Workspace/Road/Canyon) at 9 km, one lane, a long way down',
    'Edit(Workspace/Road/Canyon) a guard rail. Half a guard rail. It is a start.',
    'Thinking... somebody has to die of a stomach thing. Not the oxen.',
    'Write(Workspace/Road/Fences) wooden posts along the prairie, some missing',
    'Run(Studio playtest) drove 3 minutes. Did not reach the end. Good.',
    'Write(Workspace/Road/Towns) 3 towns, 2 empty, 1 with a diner',
    'Edit(Workspace/Road/Path) ruts in the dirt where the wagons went',
    'Wagon: a stop every 15 s or so, each with one question and two buttons.',
    'Write(Workspace/Road/Wagons) 4 old wagons by the road. One still has a wheel.',
    'Edit(Workspace/Road/Prairie) wind moves the grass. Cheap. Nice.',
    'Write(Workspace/Road/Diner) one diner, open, a sign that says EAT',
    'Run(Studio playtest) drove 14 km. The sun set halfway. Nice.',
    'Edit(ServerScriptService/Road/Stream.server.luau) loads 2 km ahead (was 1). No pop-in.',
    'Write(Workspace/Road/Cattle) a herd that crosses the road at 6 km',
    'Edit(Workspace/Road/Towns) the empty towns have one light on',
    'Run(Studio playtest) reached the canyon at 9 km in 5 minutes. Did not look down.',
    'Write(Workspace/Road/End) a sign at 14 km: WEST. That is all it says.',
  ],
  car: [
    'Write(ServerScriptService/Car/CarDrive.server.luau) +88',
    'Write(Workspace/Car/Body) 1 box, grey, as is tradition',
    'Edit(Workspace/Car/Wheels) 4 wheels. Counted twice.',
    'Thinking... a car is a box that has somewhere to be.',
    'Run(Studio playtest) drove 90 m to the flag. Flag reached. Flag unmoved.',
    'Edit(ServerScriptService/Car/CarDrive.server.luau) top speed 31 m/s (was 26)',
    'Car: body, four wheels, a steering column. The wheels turn now (they did not).',
    'Edit(Workspace/Car/Body) rounded the corners. Still a box. A friendlier box.',
    'Write(StarterPlayer/CarCamera.client.luau) follows from behind, 8 studs up',
    'Edit(Workspace/Car/Wheels) friction 0.8 (was 0.3). It stops sliding into the sea.',
    'Write(SoundService/Car/Engine) a hum that goes up with speed',
    'Run(Studio playtest) turned left 12 times. The car turned left 12 times.',
    'Write(Workspace/Car/Horn) one horn. One honk per press.',
    'Thinking... brakes first. A fast car that cannot stop is a cannon.',
    'Write(ServerScriptService/Car/Brakes.server.luau) S brakes, then reverses. Like a car.',
    'Run(Studio playtest) reversed into the flag. Still counts. Flag unmoved.',
    'Read(ServerScriptService/Car/CarDrive.server.luau) 212 lines, mostly about wheels',
    'Write(Workspace/Car/Seat) one VehicleSeat. Sit in it and the car is yours.',
    'Car: it reads as a car from 20 metres away (was a fridge).',
    'Edit(Workspace/Car/Wheels) radius 1.2 studs (was 2). It stopped looking like a tractor.',
    'Edit(StarterPlayer/CarCamera.client.luau) leans into turns, 4 degrees',
    'Thinking... which end is the front. Putting the lights on that end.',
    'Write(Workspace/Car/Headlights) two yellow squares. They do not light anything yet.',
    'Edit(Workspace/Car/Body) a darker grey on the front half. Now it has a face.',
    'Edit(ServerScriptService/Car/CarDrive.server.luau) 0 to 31 m/s in 4 s',
    'Write(Workspace/Car/Exhaust) a puff of grey cubes when you press W',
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
    'Edit(Workspace/Track/Gate_02) arch 2x wider. Harder to miss.',
    'Thinking... the start and the finish are the same line. One sign or two.',
    'Write(Workspace/Track/StartLine) checkered, 3 lights, a beep each',
    'Run(Studio playtest) lap 0:38.4. Gate dings: 3 of 3.',
    'Track: the cones make a lane 12 studs wide (was 30). You cannot get lost now.',
    'Edit(ServerScriptService/Track/Gates.server.luau) a gate counts once a lap',
    'Write(StarterGui/HUD/NextGate) an arrow that points at the next gate',
    'Edit(Workspace/Track/Cones) a knocked cone stands up again after 5 s',
    'Write(ServerScriptService/Track/BestLap.server.luau) keeps the best time',
    'Run(Studio playtest) cut the corner. Gate 2 noticed.',
    'Edit(Workspace/Track/Curve_03) banked 12 degrees. Smoother.',
    'Write(Workspace/Track/Gate_03) the last arch, chequered on top',
    'Thinking... gate 3 is right next to gate 1. Somebody is going to notice.',
    'Edit(StarterGui/HUD/LapTimer) hundredths of a second. You will lose by two.',
    'Write(SoundService/Track/Ding) one ding per gate, higher on the last one',
    'Edit(Workspace/Track/Cones) 15 cones (was 9). The lane reads from the start line.',
    'Run(Studio playtest) drove the lap backwards. Gates did not count. Correct.',
    'Write(StarterGui/HUD/Countdown) 3, 2, 1, GO, big and in the middle',
    'Track: three gate arches. Each one dings and flashes when it counts.',
    'Edit(ServerScriptService/Track/Gates.server.luau) in order only: 1, 2, 3',
    'Write(Workspace/Track/Barriers) tyre walls on the outside of each curve',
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
    'Thinking... is the bus empty. Looking.',
    'Read(Workspace/Ramps/SchoolBus) 0 children. Cleared for jumping.',
    'Run(Studio playtest) bus jump: 8 cleared of 10. 2 landed on the roof.',
    'Edit(Workspace/Ramps/Arrows) one arrow per ramp, pointing up',
    'Ramps: 8 orange kickers around the loop. Small, medium, large, so you build up.',
    'Edit(Workspace/Ramps/Kickers) lip 4 degrees steeper. More air.',
    'Write(Workspace/Ramps/Loop) one loop. The physics agreed, eventually.',
    'Write(ServerScriptService/Ramps/AirTime.server.luau) counts seconds off the ground',
    'Write(Workspace/Ramps/LandingPads) soft, so the car survives',
    'Run(Studio playtest) 40 m of air. Landed on the wheels. Some of them.',
    'Edit(Workspace/Ramps/SchoolBus) 2 more buses. A line of buses.',
    'Thinking... the arrow points up. The ramp points up. One of them is extra.',
    'Edit(Workspace/Ramps/Arrows) painted on the asphalt this time',
    'Write(Workspace/Ramps/QuarterPipe) one quarter pipe, 6 m, at the end of the lot',
    'Edit(Workspace/Ramps/MegaRamp) a run-up 60 m long. Full speed at the lip.',
    'Write(Workspace/Ramps/Targets) 3 rings on the ground. Land in one for points.',
    'Run(Studio playtest) missed the landing pad. Landed in the pond. Ducks fine.',
    'Ramps: you leave the mega ramp looking at the sky. The bus is under you. Probably.',
    'Edit(Workspace/Ramps/Loop) 2 m wider. Fewer cars fall out of the top.',
    'Write(Workspace/Ramps/Halfpipe) one halfpipe, two walls, back and forth',
    'Write(SoundService/Ramps/Launch) a whoomp on the lip',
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
    'Write(StarterGui/HUD/TrickPopup) big italic caps, centre screen',
    'Write(ServerScriptService/Tricks/Score.server.luau) combos multiply, cap 10x',
    'Run(Studio playtest) double frontflip landed. +1,164. x2.',
    'Write(ReplicatedStorage/Tricks/Barrel) barrel roll, 360, 0.9 s',
    'Write(ServerScriptService/Tricks/Land.server.luau) land crooked, lose the combo',
    'Tricks: UP flips, LEFT and RIGHT roll. A full turn takes 0.6 s (was 1.4).',
    'Write(StarterGui/HUD/ComboBar) fills up, glows at 5x',
    'Thinking... what do you call landing on the roof. ROOF.',
    'Write(SoundService/Tricks/Whoosh) one whoosh per flip',
    "Edit(ReplicatedStorage/Tricks/Names) 'The Grandma' is a trick now",
    'Run(Studio playtest) triple flip. Landed upside down. Counted it.',
    'Write(ServerScriptService/Tricks/Slowmo.server.luau) 0.3 s of slow motion on a big one',
    'Write(ReplicatedStorage/Tricks/FlatSpin) 360 flat, A or D in the air',
    'Edit(ServerScriptService/Tricks/Score.server.luau) a trick you repeat is worth half',
    'Thinking... who is in the car during all this.',
    'Write(StarterGui/HUD/Score) total top right, ticks up like a slot machine',
    'Run(Studio playtest) 5 tricks in one jump. Combo x5. Landed on 3 wheels.',
    'Tricks: landing within 57 degrees of upright counts. On your roof it does not.',
    'Edit(StarterGui/HUD/TrickPopup) names stack: FRONTFLIP + BARREL + THE GRANDMA',
    'Write(ServerScriptService/Tricks/Bail.server.luau) land on the roof: combo gone, car fine',
    'Edit(ReplicatedStorage/Tricks/Barrel) 0.7 s (was 0.9). Snappier.',
    'Write(SoundService/Tricks/Land) a thud, then the crowd',
    'Write(ReplicatedStorage/Tricks/Backflip) DOWN in the air. Harder, worth more.',
    'Edit(ServerScriptService/Tricks/Air.server.luau) the car turns around its middle, not its nose',
    'Run(Studio playtest) backflip off the bus. 1,980 points. The bus is fine.',
    'Write(StarterGui/HUD/BestRun) the best score in a run, in gold',
    'Edit(ReplicatedStorage/Tricks/Names) 18 names, 9 invented, all in caps',
    'Read(ServerScriptService/Tricks/Score.server.luau) 140 lines. The maths holds.',
  ],
  family: [
    'Write(Workspace/Family/Dad) 4 blocks, sunglasses',
    'Write(Workspace/Family/Mom) 4 blocks, a map, the only one who reads it',
    'Write(Workspace/Family/Kid) 4 blocks, a little hat',
    'Thinking... a human is 4 blocks. A grandma is 4 blocks with opinions.',
    'Write(Workspace/Family/Grandma) 4 blocks, glasses 2x',
    'Edit(Workspace/Car/Seats) 4 seats, 4 people, 0 on the roof',
    'Family: Dad driving, Mom beside him, the Kid and Grandma in the back.',
    'Write(ServerScriptService/Family/Bounce.server.luau) they bounce on bumps',
    'Write(Workspace/Family/Dog) 3 blocks, one ear up',
    'Run(Studio playtest) hit a bump. Everyone bounced. The dog bounced highest.',
    'Edit(Workspace/Family/Grandma) holds a bag. The bag is heavy. Nobody asks.',
    'Write(ServerScriptService/Family/Faces.server.luau) happy, scared, carsick',
    'Edit(Workspace/Car/Seats) Grandma in front. She insisted.',
    'Thinking... Dad has 6 jokes. Counting them again. 1.',
    'Write(ReplicatedStorage/Family/Names) Dad, Mom, Kid, Grandma, Biscuit',
    'Write(Workspace/Family/Dad/Hat) a cap. Backwards. He thinks it helps.',
    'Edit(ServerScriptService/Family/Faces.server.luau) carsick after 3 jumps in a row',
    'Thinking... the kid should press their face on the window.',
    'Write(Workspace/Family/Kid/Window) leans on the glass on long straights',
    'Edit(Workspace/Family/Mom) points at the map when you miss a turn',
    'Run(Studio playtest) drove 2 minutes. Grandma slept for 1 of them.',
    'Write(ServerScriptService/Family/Sleep.server.luau) Grandma naps on long roads, wakes on bumps',
    'Family: they lean back when you speed up. Grandma grabs the handle.',
    'Edit(Workspace/Family/Dog) head out of the window. Ears up at speed.',
    'Write(Workspace/Family/Luggage) a suitcase each. Grandma has three.',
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
    'Write(StarterGui/Packing/Timer) 60 s, big, top of the screen',
    'Edit(StarterGui/Packing/Grid) shows what fits before you drop it',
    'Write(Workspace/Driveway/Items/Cooler) 2 x 2, heavy, worth it',
    'Write(Workspace/Driveway/Items/Bike) 3 x 1, fits nowhere, always tried',
    'Packing: gas cans, tape, a toolbox, snacks, water, a tent, a lamp, the good TV, the dog crate.',
    'Edit(ServerScriptService/Packing/Place.server.luau) R turns too, for people who try R',
    'Write(StarterGui/Packing/Checklist) water, fuel, food, Grandma',
    'Run(Studio playtest) packed in 58 s. Forgot the water. Sad drive.',
    'Write(ServerScriptService/Packing/Weight.server.luau) a heavy trunk is a slow car',
    'Write(Workspace/Driveway/Items/GasCan) 1 x 2, red, rattles',
    'Edit(StarterGui/Packing/Grid) a red outline where it will not fit',
    'Write(Workspace/Driveway/Items/Water) 1 x 1, six of them, nobody packs enough',
    'Edit(StarterGui/Packing/Timer) last 10 s beep red',
    'Run(Studio playtest) packed the TV first. No room for water. Correct, sadly.',
    'Write(Workspace/Driveway/Items/Tent) 2 x 3, folds to 2 x 2 if you press F',
    'Edit(ServerScriptService/Packing/Place.server.luau) items snap to the grid',
    "Write(Workspace/Driveway/Items/Lamp) 1 x 3, useless, Grandma's favourite",
    'Thinking... the lamp does nothing either. Nobody will pack the lamp.',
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
    'Write(Workspace/Highway/Wrecks) 12 wrecks, burning',
    'Write(SoundService/Storm/Rumble) 40 Hz',
    'Edit(Workspace/Storm/Wall) speeds up when you stop',
    'Run(Studio playtest) stopped for snacks. The storm did not.',
    'Write(Lighting/StormTint) the sky goes green near the wall',
    'Write(Workspace/Storm/Debris) signs, fences, one trampoline',
    'Storm: a wall behind the car, at 80% of your top speed. It does not stop for gas.',
    'Write(StarterGui/HUD/StormGap) a number in the corner, red under 100 m',
    'Edit(ServerScriptService/Storm/Lightning.server.luau) strikes ahead, never on the car',
    'Write(SoundService/Storm/Wind) louder the closer it gets',
    'Write(Workspace/Storm/Clouds) black, low, rolling toward you',
    'Thinking... the storm has no eyes. How does it find the car.',
    'Write(ServerScriptService/Storm/Chase.server.luau) it follows the road. It has the map.',
    'Edit(Workspace/Storm/Wall) 380 m behind (was 400). It should feel close.',
    'Run(Studio playtest) flat out, the gap held at 300 m. Stopped. 40 m. Yikes.',
    'Edit(SoundService/Storm/Rumble) shakes the camera under 100 m',
    'Write(Workspace/Storm/Rain) sideways, only near the wall',
    'Edit(Workspace/Storm/Debris) a cow. One cow. Spinning.',
    'Thinking... is the cow all right. It is going round very evenly.',
    'Write(StarterGui/HUD/StormArrow) a red arrow pointing back at it',
    'Write(Workspace/Highway/Abandoned) 30 parked cars, doors open, nobody home',
    'Edit(Lighting/StormTint) 10% darker each kilometre',
    'Run(Studio playtest) the storm caught the car at 2.1 km. Then everything was grey.',
    'Write(ServerScriptService/Storm/Caught.server.luau) inside the wall: the screen fades, the run ends',
    'Edit(ServerScriptService/Storm/Lightning.server.luau) a strike lights the road for 0.2 s',
    'Write(SoundService/Storm/Sirens) far away. Then not far away.',
  ],
  wheel: [
    'Read(Trash/Car/CarDrive.server.luau) 212 lines. 0 about cheese.',
    'Write(Workspace/Cheese) one wheel. The car had four. This is cheaper.',
    'Write(Workspace/Cheese/Holes) 14 holes, no two the same',
    'Write(Workspace/Cheese/Wax) red, on the rim',
    'Thinking... which side is the front. It is a circle.',
    'Edit(Cheese/Roll.luau) weighs 35 kg (was a balloon)',
    'Run(Studio playtest) rolled it off the plate. It is still rolling.',
    'Edit(Workspace/Cheese) one wedge removed. It goes thunk now.',
    'Run(Studio playtest) rolled it 100 m. 16 thunks.',
    'Cheese: red wax, 14 holes, one wedge missing. I took out the horn, the seat and the lights.',
    'Edit(Workspace/Cheese/Holes) 13 holes. One was a bug.',
    'Thinking... where is the wedge. It was right here.',
    'Read(Trash) no wedge',
    'Write(Workspace/Cheese/Crumbs) 3 crumbs a metre',
    'Run(Studio playtest) parked it on a slope. It is not there now.',
    'Edit(Cheese/Roll.luau) stops in 3 s (was: at the wall)',
    'Edit(Workspace/Cheese/Colour) orange (was beige). Beige looked ill.',
    'Write(Workspace/SpareCheese) in case of a flat. It cannot go flat. Kept it.',
    'Cheese: 40 cm thick now. From above it was a pizza.',
    'Run(Studio playtest) drove it into a wall. The wall has a yellow mark now.',
    'Edit(Workspace/Cheese/Tread) winter tread. Summer tread. No tread. It is cheese.',
    'Write(Workspace/Cheese/Label) it says KEEP FLAT. You can read it once a turn.',
    'Thinking... it is a very big cheese. Writing that down for the title.',
    'Read(Workspace/Mouse) found the wedge',
    'Edit(Workspace/Mouse) 412 g heavier',
    'Run(Studio playtest) rolled for 4 minutes. Looked for the fuel tank.',
    'Cheese: it goes left, it goes right, it goes thunk. The car guys say it handles well.',
    'Edit(Workspace/Cheese/Wax) polished. You can see the mouse in it, upside down.',
  ],
  mouse: [
    'Write(Workspace/Mouse) round, brown, calm',
    'Write(Workspace/Mouse/Helmet) yellow, one size too big',
    'Edit(Workspace/Mouse/Ears) moved out of the helmet. It can hear again.',
    'Write(Workspace/Mouse/Tail) pink, 30 cm, has its own physics',
    'Run(Studio playtest) the tail won. Took its physics away.',
    'Write(Mouse/Trot.luau) four steps, looped',
    'Edit(Workspace/Mouse/Face) calm (was terrified)',
    'Run(Studio playtest) fell 14 m. Face unchanged.',
    'Mouse: brown, round, one yellow helmet. It has not complained.',
    'Write(Workspace/Mouse/Hands) 4 fingers each. Mice have 4. Looked it up.',
    'Edit(Workspace/Mouse/Helmet) both hands on it in the air',
    'Thinking... then who is holding the cheese.',
    'Edit(Workspace/Mouse/Helmet) 3 cm lower. It cannot see. 2 cm higher.',
    'Write(Workspace/Mouse/Whiskers) 3 left, 3 right, one longer. Leaving it.',
    'Run(Studio playtest) left foot went into hole 9',
    'Edit(Workspace/Cheese/Holes) hole 9 is smaller than a foot now',
    'Write(Mouse/Lean.luau) leans when you lean. Does not blame you.',
    'Mouse: it turns round to brake. Then it sees how far down that is.',
    'Edit(Workspace/Mouse/Eyes) blinks every 4 s (was never). It was staring.',
    'Read(Trash/Family/Dad) borrowed the sunglasses',
    'Edit(Workspace/Mouse/Face) gave the sunglasses back. The mouse was inside them.',
    'Write(Workspace/Mouse/Helmet/Dent) after a long fall. It pops out again.',
    'Thinking... does it know it is on a cheese. It has not said.',
    'Write(Workspace/Mouse/Helmet/Sticker) a small cheese. It knows now.',
    'Run(Studio playtest) stood still for a minute. The mouse sat down. I did not build that.',
    'Edit(Workspace/Mouse) 12% rounder',
    'Run(Studio playtest) dropped it from 3 m. It bounced once. That is the right amount.',
    'Mouse: 20 cm tall, 31 with the helmet',
  ],
  balance: [
    'Write(Balance/Lean.luau) A leans left, D leans right. Checked which is which.',
    'Write(Balance/Wobble.luau) one second of warning',
    'Write(Balance/Fall.luau) down, bounce, back on',
    'Run(Studio playtest) fell 9 times. 2 of them on purpose.',
    'Edit(Balance/Wobble.luau) no wobble on flat ground. The ground was wobbling.',
    'Run(Studio playtest) stood still for a minute. Did not fall. Dull.',
    'Thinking... is falling off a bug or the game. Writing it in both lists.',
    'Write(Workspace/Ledges) wide ones, at the bottom, for beginners and for me',
    'Edit(Balance/Fall.luau) the cheese comes down a second after the mouse',
    'Run(Studio playtest) the cheese landed on the mouse',
    'Edit(Balance/Fall.luau) the mouse takes one step to the left',
    'Balance: it wobbles for one second, then it falls for four.',
    'Write(Workspace/Mouse/Arms) go round when it is nearly too late. Does not help.',
    'Run(Studio playtest) fell past the same cone 6 times. Moved the cone.',
    'Edit(Workspace/Cone) moved it back. It was better with the cone.',
    'Edit(Balance/Lean.luau) 62 degrees is a save. 63 is a fall.',
    'Run(Studio playtest) 62.5 degrees. It is still deciding.',
    'Read(Trash/Car/Suspension) 4 springs. Taking one.',
    'Write(Workspace/Ledges/Spring) for landing on. It says boing.',
    'Balance: I can do the first ramp now. 11 tries.',
    'Write(Balance/Wind.luau) a little wind near the top, from the left',
    'Run(Studio playtest) leaned into the wind. The wind stopped.',
    'Edit(Balance/Lean.luau) helps a little below 10 m. Do not tell him.',
    'Write(StarterGui/Height) 14 m. 9 m. 14 m. 6 m.',
    'Edit(Balance/Fall.luau) back on the cheese in 2 s (was 9). It was looking for the helmet.',
    'Thinking... my longest fall is 21 m. Nobody saw it.',
    'Run(Studio playtest) 21 m again. Slower this time, so people can look.',
    'Balance: nobody dies. You land lower down, and then so does the cheese.',
  ],
  jump: [
    'Write(Jump/Crouch.luau) hold Space. It goes flat.',
    'Write(Jump/Release.luau) let go. It goes up.',
    'Run(Studio playtest) the cheese jumped. The mouse stayed.',
    'Edit(Jump/Release.luau) the mouse comes along',
    'Edit(Workspace/Mouse/Crouch) flat as a pancake (was a croissant)',
    'Thinking... how high can a cheese jump. 0 m. Rounding up.',
    'Edit(Jump/Release.luau) 3 m up (was 300). Waiting for the mouse.',
    'Write(Workspace/Gaps) three gaps: small, big, no',
    'Run(Studio playtest) 40 jumps, 28 landed, 12 were funny',
    'Jump: three gaps. I can do two.',
    'Edit(Jump/Release.luau) on the thunk it goes much further',
    'Thinking... nobody has been told about the thunk. Closing the file.',
    'Run(Studio playtest) missed gap 3. Read the code on the way down.',
    'Edit(Jump/Land.luau) pulls the wheel up the last 10 cm. Discreetly.',
    'Edit(Workspace/Gaps/Gap2) 20 cm narrower. I was 10 cm short.',
    'Edit(Workspace/Mouse/Helmet) comes down 0.2 s after the mouse',
    'Write(Workspace/Signs) HOLD SPACE. The mouse cannot read. It is for you.',
    'Edit(Jump/Release.luau) works for 0.2 s after the edge. It has not looked down yet.',
    'Run(Studio playtest) jumped over the goal',
    'Write(Workspace/Wall) behind the goal',
    'Jump: I pressed Space 412 times. The key is fine.',
    'Write(Workspace/Cheese/Sparks) gold ones for a good jump, crumbs for the rest',
    'Run(Studio playtest) landed on the missing wedge. It is missing.',
    'Edit(Jump/Land.luau) lands on the part that is there',
    'Edit(Workspace/Gaps/Gap3) 3.5 m (was 9). 9 was for looking at.',
    'Run(Studio playtest) made gap 3. Saved the place. Saved it again.',
    'Jump: all three gaps can be done. Do not ask me to show you.',
  ],
  heap: [
    'Read(Trash) 4 games, 1 wagon, 9 cones, 1 bus, 1 grandma',
    'Write(Workspace/Heap) a mountain, out of the trash folder',
    'Write(Workspace/Heap/Grandma) on the roof of the car. She picked it.',
    'Write(Workspace/Heap/Baseplates) grey, at the bottom',
    'Write(Workspace/Heap/Wagon) on its side, by the river',
    'Edit(Workspace/Heap/Wagon) the oxen were still attached. They are grazing.',
    'Write(Workspace/Heap/Cars) 9 cars, upside down. One is still running.',
    'Edit(Workspace/Heap/Cars) took the key out',
    'Run(Studio playtest) it slid 2 m to the left. Welded the bus.',
    'Heap: 0 new parts so far. It was all in the trash.',
    'Write(Workspace/Heap/River) runs down the side. It was lying flat before.',
    'Write(Workspace/Heap/Ramps) in every direction',
    'Thinking... does it need a handrail. It is made of buses.',
    'Write(Workspace/Heap/TV) the good TV. It is still on.',
    'Edit(Workspace/Heap) 28 m tall (was 12). Found more trash.',
    'Run(Studio playtest) looked down from the top. Closed it again.',
    'Write(Workspace/Heap/Cube) one grey cube, labelled Dad',
    'Heap: 4,118 parts. 3 of them hold up the rest. I marked them.',
    'Edit(Workspace/Heap/Road) wide at the bottom, narrow at the top. I test at the bottom.',
    'Write(Workspace/Heap/Sign) THIS WAY UP, on a cone',
    'Write(Workspace/Heap/Cloud) one small storm cloud. It still follows the car.',
    'Run(Studio playtest) rolled past the whole car game in 8 s',
    'Thinking... what if he deletes this one too. Then it goes on top.',
    'Edit(Workspace/Heap/Cacti) 4. Nobody remembers ordering them.',
    'Write(Workspace/Heap/Top) the green flag. Flag moved.',
    'Run(Studio playtest) somebody emptied the trash. Put the mountain back.',
    'Heap: from the top you can see everything you deleted, in order.',
    'Edit(Lighting) daylight, a little dust',
  ],
  camera: [
    'Write(Camera/Follow.luau) behind the mouse, a little above',
    'Edit(Camera/Follow.luau) 4 m back (was inside the mouse)',
    'Read(Workspace/Mouse) hollow. Nobody needs to know.',
    'Edit(Camera/Follow.luau) left is always left',
    'Run(Studio playtest) filmed a bus for 40 s. Good footage of a bus.',
    'Edit(Camera/Follow.luau) goes round the bus (was through the bus)',
    'Read(Workspace/Heap/Bus) still 0 children. Saw it on the way through.',
    'Write(Camera/Fall.luau) falls with the mouse, lands softer',
    'Edit(Camera/Fall.luau) further back on a long fall, so all of it fits',
    'Run(Studio playtest) 3 full turns. Nobody felt sick. Nobody was there.',
    'Camera: 4 m behind, 1.5 m above. It never turns round. You may.',
    'Thinking... the mouse should be in the middle. The helmet is in the middle. Close.',
    'Edit(Camera/Fov.luau) 70 degrees. At 71 you see the edge of the world.',
    'Edit(Workspace/Sky) 200 m wider. 71 is fine now.',
    'Write(Camera/LookUp.luau) shows the flag now and then, so nobody forgets',
    'Run(Studio playtest) spent a minute behind a ramp. Fixed the ramp.',
    'Write(Camera/Drops.luau) 6 drops on the lens after the river',
    'Edit(Camera/Drops.luau) wipes itself. It was still raining at the top.',
    'Run(Studio playtest) watched it back. The mouse looks at me at 0:14.',
    'Edit(Workspace/Mouse/Eyes) looks ahead. Not at me.',
    'Camera: 40 minutes of footage. 38 are the back of a helmet.',
    'Edit(Camera/Zoom.luau) zooms in when it is calm. Never zoomed.',
    'Write(Camera/Goal.luau) goes round the flag once, slowly, like a shampoo advert',
    'Run(Studio playtest) the mouse turned with it. One full turn of the same ear.',
    'Edit(Camera/Goal.luau) the mouse stands still for it',
    'Thinking... it cannot see what is behind it. Looked. The river.',
    'Camera: I took the shake out. You bring your own.',
  ],
  sound: [
    'Write(SoundService/Thunk) deep',
    'Edit(SoundService/Thunk) deeper (was deep)',
    'Write(SoundService/Squeak) 6 squeaks, all polite',
    'Write(SoundService/Band) a tuba, a banjo, one triangle',
    'Read(Trash/SoundService/Horn) still honking. Closed the folder.',
    'Edit(SoundService/Band) gets nervous when you wobble. Mostly the tuba.',
    'Edit(SoundService/Squeak) quieter. It was a lot of squeaking.',
    'Thinking... what does a cheese sound like. Listened. Nothing.',
    'Write(SoundService/LongSqueak) for the long falls. It takes a breath first.',
    'Edit(SoundService/Band) stops when you fall. Told the triangle twice.',
    'Sound: a thunk a turn, 6 squeaks, a band of 3. Squeak 4 is a door.',
    'Write(SoundService/Helmet) tink, when it lands',
    'Edit(SoundService/Helmet) tok (was tink)',
    'Run(Studio playtest) looked for the sound for 20 minutes. It was muted.',
    'Write(SoundService/Floor) planks go clonk, road goes hum, river goes river',
    'Thinking... the squeak is in F. The thunk is in F sharp.',
    'Edit(Workspace/Cheese) 1 cm bigger. The thunk is in F now.',
    'Edit(SoundService/Band/Tuba) quieter. It took that badly. It is louder now.',
    'Write(SoundService/Silence) 0.4 s, after a long fall, before the tok',
    'Read(Trash/SoundService/Crowd) the crowd that went OOOO. It can stand at the top.',
    'Run(Studio playtest) played it for an hour. Humming it. I do not hum.',
    'Sound: the band gets nervous a second before you fall. I do not know how it knows.',
    'Write(SoundService/Boing) for the spring. Recorded with a ruler and a desk.',
    'Edit(SoundService/Boing) shorter. Boing. Not boinnnnng.',
    'Write(SoundService/Wind) only near the top',
    'Run(Studio playtest) fell in time with the music. Fell again for the recording.',
    'Write(SoundService/Band/Flag) everybody plays at the flag. Not the same song.',
    'Sound: the tuba wants a solo. Put it at the bottom, where people land.',
  ],
  menus: [
    'Write(StarterGui/Title) BIG CHEESE, big',
    'Edit(StarterGui/Title) it said BIG CHEES. One size smaller.',
    'Write(StarterGui/Title/Buttons) Play. That is all of them.',
    'Write(StarterGui/Pause) stops the game, and lets it go on',
    'Run(Studio playtest) clicked Play 40 times. 40 games, one at a time.',
    'Edit(StarterGui/Title) the mouse stands on the B',
    'Run(Studio playtest) the mouse fell off the B. It is on the C now.',
    'Thinking... one button. What if somebody presses the other one.',
    'Write(StarterGui/Settings) volume. One slider.',
    'Edit(StarterGui/Settings) the slider does something now. It was a picture.',
    'Menus: BIG CHEESE, one button, the Heap behind it. You cannot press the Heap. I tried.',
    'Run(Studio playtest) pressed Pause 30 times. Paused 15 times. Correct.',
    'Edit(StarterGui/Title/Play) green (was grey). Grey looked like no.',
    'Write(Title/CameraFly.luau) from the title to the mouse in 2 s',
    'Run(Studio playtest) it flew into the bus. It likes the bus.',
    'Write(StarterGui/Loading) loads in 0 s. The bar takes 3.',
    'Write(StarterGui/Loading/Tip) tip 1 of 1: do not fall',
    'Edit(StarterGui/Title/Font) looks like somebody worked on it. Somebody did.',
    'Write(StarterGui/Pause/Mouse) it sits down while you are away',
    'Run(Studio playtest) left it paused for an hour. The mouse was asleep.',
    'Menus: Back goes back. On the title it goes to the title.',
    'Write(StarterGui/Icon) a cheese, very small. From here it is the sun.',
    'Write(StarterGui/Goal) TIME 4:12. FALLS 61. Well done.',
    'Write(StarterGui/Version) 1.0 (was new_new_final)',
    'Write(StarterGui/Quit) very small, at the bottom. It is there.',
    'Thinking... the last E is 2 pixels lower than the others.',
    'Edit(StarterGui/Title) moved the E. Looked at it for a while. Moved it back.',
    'Write(StarterGui/Credits) one name. Mine is not on it.',
  ],
}

/** What he asks before he does it. The feature's own come first; `boom` is what a risky one does. */
export const PERMISSIONS: PermissionPrompt[] = [
  { command: 'Save the place (last saved: never)' },
  { command: 'Restart Studio (it says it is thinking)' },
  { command: 'Rename final_2 to final_3' },
  { command: 'Raise script timeout to 999 s' },
  { command: 'Bake the lighting (about 40 min)' },
  { command: 'Import 41 meshes from Downloads (38 are chairs)' },
  { command: 'Take a screenshot for my records' },
  { command: 'Move one part 1 cm to the left' },
  { command: 'Turn the music down while I read' },
  { command: 'Ping the server (it is this computer)' },
  { command: 'Fix a typo in a comment nobody reads' },
  { command: 'Count the parts again' },
  { command: 'Run the game and just watch it for a bit' },
  { command: 'Close 14 tabs (they are all the same tab)' },
  {
    command: 'Install plugin "Free Physics Booster 2"',
    boom: 'It boosted the physics. Everything weighs 4 times as much. The sky came down.',
  },
  { command: 'Unanchor everything (improves physics)', boom: 'Everything was unanchored. Everything left. Downwards.' },
  { command: 'Delete the baseplate (unused?)', boom: 'It was used. Everything was standing on it.' },
  { command: 'Run Studio 30 times at once', boom: '30 Studios. Each of them says the other 29 are copies.' },
  { command: 'Rename every part to "Part"', boom: '4,118 parts are called Part. I am looking for Part.' },
  { command: 'Read stream chat for ideas', boom: 'I read chat. The game is a slot machine now.' },
  { command: 'Undo (I did not do anything)', boom: 'I undid the last hour. There was a lot in it.' },
  {
    command: 'Merge everything into one file (tidier)',
    boom: 'One file, 41,000 lines. I opened it. It is still opening.',
  },
  { command: 'Name the oxen (Left and Right)', feature: 'wagon' },
  { command: 'Straighten the horizon', feature: 'wagon' },
  {
    command: 'Make the road infinite',
    boom: 'The road is infinite. It is loading all of it before you may start.',
    feature: 'wagon',
  },
  { command: 'Count the wheels a third time', feature: 'car' },
  { command: 'Fill up the tank (it is a picture of a tank)', feature: 'car' },
  {
    command: 'Insert free model "Ultimate Car Pack (NOT A VIRUS)"',
    boom: 'It was a virus. It has a very nice spoiler.',
    feature: 'car',
  },
  {
    command: 'Overwrite CarDrive (somebody edited it)',
    boom: 'The somebody was me. That was the good version.',
    feature: 'car',
  },
  { command: 'Replace all 80 trees with one tree, scaled', feature: 'track' },
  { command: 'Delete 412 screenshots of the same cone', feature: 'track' },
  {
    command: "Set every cone's mass to 0",
    boom: 'The cones drifted up like balloons. 9 of 9 gone. The gates are next.',
    feature: 'track',
  },
  { command: 'Measure the bus', feature: 'ramps' },
  {
    command: 'Scale the mega ramp x10',
    boom: 'The mega ramp is 180 m tall and blocks the sun. Sunset came early.',
    feature: 'ramps',
  },
  { command: 'Name a trick after me', feature: 'tricks' },
  {
    command: 'Set gravity to 0 (testing only)',
    boom: 'It is not testing any more. Everything that was not welded is in the sky.',
    feature: 'tricks',
  },
  { command: 'Ask Grandma to sit down', feature: 'family' },
  {
    command: 'Let the dog drive (testing only)',
    boom: 'The dog drove. The dog is not coming back.',
    feature: 'family',
  },
  {
    command: 'Turn off collisions on the family (faster)',
    boom: 'The family fell through the car. The car drove on.',
    feature: 'family',
  },
  { command: 'Pack for you (I know what you like)', feature: 'packing' },
  {
    command: 'Weld the cargo to the road (stops it falling out)',
    boom: 'The cargo does not fall out any more. The car does not leave any more.',
    feature: 'packing',
  },
  { command: 'Check the weather', feature: 'storm' },
  {
    command: 'Duplicate the storm x10 (intensity)',
    boom: '10 storms. They met in the middle. The car is in the eye, which is calm, which is wrong.',
    feature: 'storm',
  },
  { command: 'Wash the car', game: 'cars' },
  { command: 'Move the sea further away', game: 'cars' },
  { command: 'Send the car home for the night', boom: 'It went home. It did not say where that is.', game: 'cars' },
  { command: 'Feed the mouse', game: 'mouse' },
  { command: 'Weigh the cheese', game: 'mouse' },
  { command: 'Tell the car guys about the mouse', game: 'mouse' },
  { command: 'Ask the mouse if it is okay', game: 'mouse' },
  { command: 'Turn the cheese so its good side shows', game: 'mouse' },
  { command: 'Look up how fast a mouse is', game: 'mouse' },
  { command: 'Roll it down once more, to be sure', game: 'mouse' },
  { command: 'Let the mouse sit down for a minute', game: 'mouse' },
  { command: 'Put the car in the trash again', game: 'mouse' },
  { command: 'Free the mouse', boom: 'The mouse is free. It did not look back.', game: 'mouse' },
  { command: 'Taste the cheese', boom: 'That was the part that held it together.', game: 'mouse' },
  {
    command: 'Use all the RAM (there is a lot)',
    boom: 'I have all of it. The mouse does not move any more. Not that mouse. The other one.',
    game: 'mouse',
  },
  { command: 'Order the holes by size', feature: 'wheel' },
  { command: 'Grate 1 g off it (testing)', feature: 'wheel' },
  {
    command: 'Melt the cheese into shape',
    boom: 'The cheese is a puddle. The mouse is standing in it.',
    feature: 'wheel',
  },
  { command: 'Turn the mouse off and on again', feature: 'mouse' },
  { command: 'Comb the mouse', feature: 'mouse' },
  {
    command: 'Clone the mouse x1000 (crowd scene)',
    boom: '1,000 mice. One wheel. It rolled for 4 metres.',
    feature: 'mouse',
  },
  { command: 'Let the cat in (it looks friendly)', boom: 'It was not friendly. There is no mouse.', feature: 'mouse' },
  { command: 'Fall off once, slowly', feature: 'balance' },
  { command: 'Put a spirit level on the mouse', feature: 'balance' },
  {
    command: 'Set friction to 0 everywhere',
    boom: 'Nothing stands up any more. Including the menus.',
    feature: 'balance',
  },
  {
    command: 'Tilt the world 10 degrees (testing)',
    boom: 'Everything slid to the left. The left is full.',
    feature: 'balance',
  },
  { command: 'Jump once, to see', feature: 'jump' },
  { command: 'Measure gap 3 (from over here)', feature: 'jump' },
  { command: 'Multiply jump power by itself', boom: 'The cheese left. It has not come back down.', feature: 'jump' },
  { command: 'Jump without the mouse (lighter)', boom: 'The cheese landed. On the mouse.', feature: 'jump' },
  { command: 'Find out what the grey cube was', feature: 'heap' },
  { command: 'Put the wagon back on its wheels', feature: 'heap' },
  {
    command: 'Zip the Heap (saves space)',
    boom: 'The Heap is a cube, 1 m across. Everything is in there.',
    feature: 'heap',
  },
  {
    command: 'Empty the trash folder',
    boom: 'The level was in the trash folder. The level was the trash folder.',
    feature: 'heap',
  },
  { command: 'Clean the lens', feature: 'camera' },
  { command: 'Follow the mouse (from a distance)', feature: 'camera' },
  {
    command: 'Attach the camera to the wheel',
    boom: 'The camera went round 400 times. I had to sit down.',
    feature: 'camera',
  },
  {
    command: 'Swap the camera and the mouse (same size)',
    boom: 'The camera is on the cheese. The mouse is filming it. Quite well.',
    feature: 'camera',
  },
  { command: 'Squeak once, quietly', feature: 'sound' },
  { command: 'Tune the tuba', feature: 'sound' },
  {
    command: 'Play every sound at once (to test)',
    boom: 'All of them. At once. The mouse left the room.',
    feature: 'sound',
  },
  {
    command: 'Turn off the volume limit (one thunk only)',
    boom: 'One thunk. Nothing on your desk is where it was.',
    feature: 'sound',
  },
  { command: 'Press Play (just to see)', feature: 'menus' },
  { command: 'Move the title 1 pixel up', feature: 'menus' },
  {
    command: 'Delete unused UI',
    boom: 'It decided all UI was unused. There is no Play button. There is no title.',
    feature: 'menus',
  },
  {
    command: 'Connect Play to Quit (fewer buttons)',
    boom: 'Play quits now. I pressed it. I cannot get back in.',
    feature: 'menus',
  },
]

// ---------- moments ----------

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

/** What some moments give him to type, and what chat says to those content/chat.ts has no lines of its own for. */
export const MOMENTS: MomentScript[] = [
  {
    kind: 'crash',
    beats: [],
    chat: ['LMAOOOO', 'IT CRASHED', 'HACKED', 'have u tried turning it off', 'o7 the laptop', 'its talking to him LOL', 'EVEN THE COMPUTER', 'SKILL ISSUE', 'the error is right tho', 'NAHH', 'buy a new one'],
  },
  {
    kind: 'oneshot',
    beats: [],
    chat: ['ONESHOT', 'ONE SHOT', 'ONESHOT ONESHOT ONESHOT', 'NO WAY', 'HE COOKED', 'the smoke LMAO', 'little guy goes hard', 'W CLAUDE', 'three in a row??', 'make no mistakes he said', 'CLIP IT'],
  },
  {
    kind: 'permission', // a risky one, on stream
    beats: [],
    chat: ["DON'T", 'say yes', 'he is not reading it', 'he never reads it', 'Sus', 'YES YES YES', 'what does it do', 'press it', 'we are so cooked'],
  },
  {
    kind: 'broke', // money ran out under a running job, which has said so itself
    beats: [
      { t: 2.5, text: "hold on, I'm in debt. one sec. chat, gacha time" },
    ],
    chat: ['BROKE', 'Aware', 'the guys are staring LO', 'gamba for tokens', 'brokie', 'SAJ'],
  },
  {
    kind: 'pause', // PAUSE IT with three or more terminals at work
    beats: [{ t: 0, text: 'PAUSE PAUSE PAUSE IT PAUSE IT' }],
    chat: ['PAUSE IT', 'PAUSE PAUSE PAUSE', 'MONKA', 'the PC is screaming', 'frozen o7'],
  },
]
