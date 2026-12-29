// What they say. Everybody talks; nobody is ever afraid for his life, they are afraid for the lamp. Nobody is ever surprised at Dad.
// At most 44 letters a line. Each cause has a few ways it may go; none comes twice in a round while there is another.
import type { Who } from './folk'

export type Speaker = Who | 'all' | 'radio'
export interface Line { who: Speaker; text: string; /** Seconds of peace before it, where it is not the usual. */ after?: number }
type Scene = readonly Line[]
const mom = (text: string, after?: number): Line => ({ who: 'mom', text, after })
const kid = (text: string, after?: number): Line => ({ who: 'kid', text, after })
const gran = (text: string, after?: number): Line => ({ who: 'grandma', text, after })
const all = (text: string): Line => ({ who: 'all', text })
const radio = (text: string): Line => ({ who: 'radio', text })
const dog = (text: string, after?: number): Line => ({ who: 'dog', text, after })

export const SCENES = {
  // ---- the drive of the house
  before: [[mom('Did everybody go before we left?'), kid('Yes.', 0.4)]],
  'roof.tv': [[gran('The good TV.', 0.3)]],
  'roof.lamp': [[kid('Where is it plugged in?', 0.3)]],
  late: [[mom('We could also leave now.')]],
  leave: [[all('AAAAAAH!')]],
  // ---- the road
  oven: [[mom('Did I turn the oven off?')]],
  'oven.off': [[gran("It's off now.", 0.3)]],
  yet: [[kid('Are we there yet?'), mom('No.', 0.3)], [kid('Are we there yet?'), mom('Ask your father.', 0.3)], [kid('Is THAT there?'), mom('No.', 0.3)], [kid('Are we'), mom('No.', 0)], [kid('How about now?'), gran('Nearly, dear.', 0.3)]],
  hobbs: [[mom('Wave to Mr. Hobbs, everybody.')]],
  'hobbs.gone': [[kid("He's still mowing.", 0.4)]],
  free: [[kid('It said FREE.', 0.3), mom('Not like that.', 0.3)]],
  gantry: [[gran('Last exit, it says.'), mom("We'll take the next one.", 0.4)]],
  hop: [[kid('AGAIN.', 0.2)], [gran('Both hips, dear.', 0.2)]],
  church: [[mom("There's a church on the left.")]],
  'church.gone': [[mom('There was a church on the left.', 0.4)]],
  hendersons: [[mom('Oh no. The Hendersons.')], [mom("It's the Hendersons.", 0.2), kid("Didn't they just"), mom("Don't stare.", 0)], [gran('Oh look. The Hendersons.')]],
  'hendersons.wave': [[mom('Wave.', 0.1)], [gran('They look well.', 0.2)], [kid('They waved back.', 0.2)]],
  'hendersons.gone': [[kid('It ate the Hendersons.', 0.3)], [mom('They did say they were stopping.', 0.3)], [gran('Early to bed, the Hendersons.', 0.3)]],
  need: [[kid('I need to go.'), mom('Now?', 0.2), kid('NOW.', 0.1)]],
  'need.dog': [[kid('The dog needs to go.'), dog('Wuff.', 0.2)]],
  'need.storm': [[mom('Why is it hopping?'), gran('It needs to go.', 0.4)]],
  'need.late': [[kid('I need to go. NOW.', 0)]],
  again: [[kid('I need to go again.', 0)], [kid('Again.', 0)], [kid('It was only half.', 0)], [mom('Again?', 0), kid('Again.', 0.1)], [kid('This is the last time.', 0)], [kid('No it was not.', 0)]],
  hears: [[kid('I CAN HEAR YOU.', 0)], [kid('I SAID I CAN HEAR YOU.', 0)], [kid('...', 0)]],
  back: [[kid('There was no paper.', 0.5)], [kid('It says out of order. It works.', 0.5)]],
  'back.dog': [[dog('Wuff.', 0.5)]],
  'back.storm': [[kid('It did not wash its hands.', 0.5)]],
  scenic: [[mom("It's the scenic route.")]],
  wire: [[kid('It eats the phone line.'), gran("It's hungry, the poor thing.", 0.4)]],
  pole: [[kid('That one is glowing.', 0)], [mom('Not under the pole.', 0)], [gran('Lights! How nice.', 0)]],
  // ---- the tower
  'tip.right': [[all('RIGHT! RIGHT!')], [all('RIGHT!')], [all('OTHER RIGHT!')], [all('RIIIGHT!')]],
  'tip.left': [[all('LEFT! LEFT!')], [all('LEFT!')], [all('OTHER LEFT!')], [all('LEEEFT!')]],
  save: [[gran('Well caught.', 0.3)], [mom('Both hands, please.', 0.3)], [kid('Do it again.', 0.3)], [mom('Nobody move.', 0.3)], [gran('That was the lamp.', 0.3), mom('That was all of it.', 0.3)]],
  'lost.lamp': [[gran('That was a nice lamp.', 0.4)]],
  'lost.tv': [[gran("I'll say it. It was the good one.", 3.4)]],
  'lost.gascan': [[kid('We have another one.', 0.3)], [kid("We don't have another one.", 0.3)]],
  'lost.mattress': [[mom("I'll take the floor.", 0.4)]],
  'lost.tent': [[kid('Where do we sleep?', 0.3), mom('Outside.', 0.4)]],
  'lost.toolbox': [[gran('Nobody ever used it.', 0.4)]],
  'lost.tape': [[mom('Who fixes the tape?', 0.4)]],
  'lost.water': [[mom('It will rain anyway.', 0.4)]],
  'lost.snacks': [[kid('NO.', 0.2), gran('Not the egg salad.', 0.4)]],
  'lost.suitcase': [[mom('Whose was that?', 0.3), gran('Not mine.', 0.4)]],
  'lost.dogcrate': [[dog('Wuff.')]],
  'lost.piano': [[gran('It was out of tune.', 0.5)]],
  'lost.clock': [[kid('What time is it?', 0.3), gran('Now? None.', 0.4)]],
  'lost.armchair': [[gran('I was going to sit in that.', 0.4)]],
  'lost.cake': [[mom('Nobody will notice.', 0.3)], [gran('It had raisins.', 0.3)], [kid('There goes the aunts.', 0.3)], [mom('Six is a good number.', 0.3)], [gran('They only wanted a small one.', 0.3)], [kid('Is it still a cake?', 0.3)]],
  // ---- the storm
  near: [[gran("It's right behind us, dear.", 0.1)], [kid('I can see its teeth.', 0.1), gran('Those are houses.', 0.4)], [mom('A little faster, dear.', 0.1)]],
  stands: [[kid('Why are we stopping?')], [mom('It has not stopped.')]],
  bites: [[gran('Put that back!', 0)], [kid("It's eating the car.", 0)], [mom('Not again.', 0)]],
  handbag: [[gran('Shame on you!', 0)], [gran('And one for the lamp!', 0)], [gran('Do you want it again?', 0)]],
  nudge: [[kid("It's pushing us."), mom('Let it.', 0.3)], [gran('How kind.', 0.3)]],
  shoved: [[gran('Thank you!', 0)], [mom('It is helping.', 0.2)], [kid('Dad, do it like that.', 0.3)], [mom('Say thank you.', 0.1), all('THANK YOU.')], [gran('Strong, for a cloud.', 0.3)]],
  kerb: [[mom('That was the pavement.', 0.2)]],
  field: [[mom('The road is over there.')], [gran('We never went on the grass.')]],
  heave: [[mom('Everybody push.', 0)], [gran('And lift.', 0)]],
  sneeze: [[kid('Bless you.', 0.4)]],
  jump: [[all('AAAAAAAAAH!')]],
  landed: [[kid('AGAIN.', 0.5)]],
  over: [[kid('AGAIN! AGAIN!', 0.4), mom('We do not do that.', 0.4)]],
  // ---- when nothing happens
  cheese: [[mom('When we get there.', 0.6)], [mom('When we get there.', 0.6)], [mom('When we get there.', 0.6)]],
  cat: [[kid('Dad, can we get a cat?'), mom('No.', 2.5)]],
  ears: [[gran("You have your father's ears, dear."), kid('...', 2.5)]],
  quiet: [
    [kid('I spy something purple.'), gran("It's the storm, dear.", 0.5)], [mom('This is page two of two.'), kid('Where is page one?', 0.3), mom('Behind us.', 0.4)], [kid('Can I open a window?'), mom('They are open.', 0.4)],
    [gran('I made egg salad.')], [radio('...sunny, all week, with a chance of kkkrrr')], [kid('The dog wants to drive.'), mom('Not today.', 0.3)], [gran('Who packed the lamp?'), kid('Nobody.', 0.5)],
    [mom('Nobody lean on the left.')], [kid('How many storms are there?'), mom("One. It's always the same one.", 0.4)], [gran('Is that man following us?')], [radio('...and now the traffic. There is none.')],
    [mom('We should have called ahead.')], [kid('What do we do when we get there?'), mom('Unpack.', 0.5)], [gran('Lovely light.')], [kid("I'm not touching him. He's touching me.")],
  ],
  // ---- there
  it: [[kid('Is this it?', 0.05), mom('This is it.', 0.6), gran("It's lovely.", 0.8)]],
  // ---- what is broken
  horn: [[all('WE HEAR YOU, DEAR.')]],
  yeet: [[mom('Everything is fine.', 0.6)]],
  spat: [[kid('We were in it.', 0.4)], [gran('It is bigger inside.', 0.4)], [mom('That is enough now.', 0.3)]],
  'gran.off': [[kid("Where's Grandma?", 0.5), mom('On the roof, dear.', 0.4)]],
  'fog.left': [[mom('Left in three. Two.', 0)], [mom('And left again.', 0)], [mom('Left. The other one.', 0)], [mom('Gently left.', 0)],
    [mom('Left, where the coffee stain is.', 0)], [mom('Left. Unless that is a fold.', 0)], [mom('Left at the tree. What tree.', 0)], [mom('Left. Somebody drew a cat here.', 0)], [mom('A lot of left.', 0)]],
  'fog.right': [[mom('Right in three. Two.', 0)], [mom('Right again.', 0)], [mom('Now right.', 0)], [mom('A little right.', 0)],
    [mom('Right, along the crumbs.', 0)], [mom('Right. I had it upside down.', 0)], [mom('Right. It says here be cows.', 0)], [mom('Right, says the thumb.', 0)], [mom('Right. Do not ask me why.', 0)]],
  'fog.gone': [[kid("It's gone.", 0.1), mom('Do not look for it.', 0.3)], [gran('There was a road in there.', 0.2)], [kid('I can see my hand.', 0.2)]],
  'fog.back': [[kid("It's back.", 0.1)], [mom('It forgot something.', 0.2)], [gran('Hello again.', 0.2)]],
  // ---- the other rounds
  piano: [[gran('It plays better on the left.')], [mom('Who is playing?'), gran('The road, dear.', 0.4)]],
  night: [[kid('I can only see lamp.')], [mom('Follow the lamp.')]],
  wedding: [[mom('They said two o’clock.')], [gran('I never liked the sugar man.')]],
  home: [[gran('I want a word with it.')]],
  runs: [[gran('Come here, you.')], [kid("It's looking back.")], [gran('I only want to talk!')]],
  bonk: [[gran('That was the lamp!', 0)], [gran('That was the oven!', 0)], [gran('The Hendersons!', 0)], [gran('My good TV!', 0)], [gran('And that is for nothing!', 0)], [gran('Now sit.', 0)]],
  fine: [[gran("I'm fine, dear.", 0.2)]],
  keep: [[kid('Can we keep it?', 1), mom('Ask your father.', 0.6)]],
} as const satisfies Record<string, readonly Scene[]>
export type Cause = keyof typeof SCENES
/** How much it matters. 3: danger, which cuts in on anybody; whoever was talking says the rest later. 2: it has its moment, and only danger
 * is more important. 1.5: what the others wait for, and nobody is cut short. 1: everything else. 0.5: at any time will do. 0: one says it
 * when nobody has anything better. */
export const RANK: Partial<Record<Cause, number>> = Object.fromEntries(([
  [3, ['again', 'fog.left', 'fog.right', 'tip.right', 'tip.left', 'handbag', 'bites', 'jump', 'hears', 'leave', 'sneeze', 'bonk', 'heave']],
  [2, ['fog.gone', 'fog.back', 'shoved', 'need', 'need.dog', 'need.storm', 'need.late', 'hop', 'it', 'keep']],
  [1.5, ['oven', 'oven.off', 'hendersons', 'church', 'church.gone', 'back', 'back.dog', 'back.storm', 'wire', 'scenic']],
  [0.5, ['yet', 'cheese', 'cat']],
  [0, ['quiet', 'ears', 'piano', 'night', 'wedding', 'runs']],
] as const satisfies readonly (readonly [number, readonly Cause[]])[]).flatMap(([n, all]) => all.map((c) => [c, n])))
/** These are said fast. */
export const FAST: ReadonlySet<Cause> = new Set(['need', 'need.dog', 'need.storm', 'need.late'])
/** What one screams more than once in a round. */
export const AGAIN: ReadonlySet<Cause> = new Set(['again', 'fog.left', 'fog.right', 'tip.right', 'tip.left', 'jump', 'hears', 'leave', 'heave', 'bonk'])
/** So many seconds one can wait with it, where it is not the usual: then it has gone by. */
export const WAITS: Partial<Record<Cause, number>> = {
  need: 9, hendersons: 4.5, free: 2, 'need.dog': 9, 'need.storm': 9, hop: 1.5, save: 1.4, 'hendersons.wave': 1.6, landed: 2, near: 1.5, pole: 1.2, nudge: 2.5, shoved: 1.5, field: 1.5, kerb: 1.5, 'oven.off': 7, 'lost.tv': 6, 'lost.lamp': 6, back: 6, it: 60, keep: 60,
}
