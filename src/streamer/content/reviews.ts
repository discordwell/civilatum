// What people write on the shop's page of his game (sim/systems/shop), once it is out and he goes on.
//
// How it is written (2026-12-31):
// - Nobody is wise, nobody is touched, and nobody says why it is good. Everybody is in the middle of something else: a soup, a bus, a dentist.
// - Lower case, as it is typed. Under about 75 letters: it is read from the corner of an eye while the mouse rolls above it.
// - Half of them have seen what he has just done. Such a one is true at the moment its cue comes, whatever else is going on, and says no more than that.
// - Nothing in it is about how games are made. The names are made up; nobody real is named or quoted.
// - None comes twice on a day, so there have to be more of them than a day has room for (some seventy); what is about him rests on the next day too (SHOP.restDays).
// - The cutscene before this has its own (content/chat.ts, launch/steam): none of those is here again.
// - Pure data: no imports, so the sim may read it (sim/purity.test.ts).

/** What of the stream a review can be about. sim/systems/shop says when each holds. */
export type ReviewCue =
  | 'begins' // he has pressed Play
  | 'leaves' // and stopped
  | 'fall'
  | 'bigFall'
  | 'often' // one fall after another
  | 'save' // it wobbled, and he did not fall
  | 'thunk' // the great jump
  | 'trick'
  | 'hat'
  | 'hats' // five and more of them on his head: {n}
  | 'bell'
  | 'place' // he has come somewhere
  | 'goal' // to the top of all of it
  | 'still' // his hands are off it, and the mouse has ideas
  | 'auto' // it drives itself on the stream
  | 'gacha'
  | 'bigWin'
  | 'wrong' // he called left and it was right
  | 'deadwatch'
  | 'death'
  | 'victory'
  | 'grin'
  | 'rage'
  | 'silent'
  | 'page' // this page is on the stream
  | 'read' // he has read one of them out loud
  | 'mail' // his mail is
  | 'face' // his face fills it
  | 'chair' // he has said something to Claude
  | 'guest'
  | 'raid'
  | 'restart'
  | 'door'
  | 'meeting'
  | 'bought' // he has bought himself something
  | 'shout' // he has said a viewer's name
  | 'morning'
  | 'night' // the last half minute before midnight

export interface ReviewDef {
  readonly text: string
  readonly cue?: ReviewCue
  /** Only of this place of the map (world/alp/places, world/places). */
  readonly where?: string
  /** Hours on record; left out, the dice say. */
  readonly h?: number
  readonly from?: string
  readonly down?: true
  /** Somebody has written that one today: this answers it. */
  readonly then?: string
}

const some = (cue: ReviewCue, ...texts: readonly (string | Omit<ReviewDef, 'cue'>)[]): ReviewDef[] =>
  texts.map((x) => (typeof x === 'string' ? { text: x, cue } : { ...x, cue }))
const at = (cue: 'fall' | 'place', where: string, ...texts: readonly string[]): ReviewDef[] => texts.map((text) => ({ text, cue, where }))

export const REVIEWS: readonly ReviewDef[] = [
  // ---------- they have seen what he has just done ----------
  ...some(
    'begins',
    'the developer is playing it right now. nobody tell him how it goes',
    'he is on. he knows where everything is. that is cheating',
    'he pressed Play. i pressed Play. we are basically friends',
    'the man who made this is playing this. i can see it. i am also playing this',
    'he started it again. he owns it. he could just look at it',
    'oh good he is on. i was about to do the dishes',
    'he is playing. be quiet. he can not hear us but be quiet',
  ),
  ...some(
    'leaves',
    'he stopped. i did not know you could stop',
    'he is off. somebody has to feed the mouse',
    'the developer went to do something else. i can not relate',
    'he left. i will hold the cheese',
    'he got off. it is just standing there now. somebody get on',
  ),
  ...some(
    'fall',
    'the developer fell off. it is not just me',
    'he made it and he can not do it either',
    'saw him fall off his own game. took back my refund',
    'he fell. i laughed. then i fell',
    'live on stream the man who made this fell off it',
    'he has checked the floor for us. the floor is fine',
    'that is exactly how i do it',
    'my whole family heard him fall',
    'the way he goes "oh". i bought a second one for the way he goes "oh"',
    'he falls like somebody who has a lot of money',
    '{n} meters. i counted. he did not',
    'the developer fell {n} meters. my record is more. i win',
    'down {n} meters in one go. saves time',
    'he fell and looked around. we all saw it',
    'down he goes. i have saved this',
    'he fell. i clapped. my bus driver looked',
    'that fall was better than mine. he has practiced',
    'he went one way and the cheese went the other',
    'he let go of it in the air. same',
    'fell. got up. fine. i would have called somebody',
    'he is down. nobody touch the cheese',
    'i know that spot. i have been on it with my face',
  ),
  ...some(
    'bigFall',
    'he fell for so long that i wrote this while he was falling',
    '{n} meters. his cheese got there first',
    '{n} meters down. we have a church like that',
    'he fell past everything i did this week',
    'he said a whole sentence on the way down',
  ),
  ...some(
    'often',
    'he fell off again. i think he lives there now',
    'same spot. same mouse. i feel seen',
    'he keeps falling off the thing he made. i keep watching',
    'somebody hold his hand',
    'i have a list of where he falls. i need more paper',
  ),
  ...some(
    'save',
    'he nearly fell and then he did not. i had to sit down. i was sitting',
    'that wobble was the best part of my week',
    'i stood up for that wobble. my bus left',
    'HE CAUGHT IT. sorry. library',
    'he wobbled and i grabbed my desk',
    'my heart. it is fine. keep the money',
    'he leaned so far that i leaned in my kitchen',
    'how is he still on it. HOW',
    'he was gone. he was gone and then he was there',
    'i said no no no out loud. on a train',
    'that was a fall that changed its mind',
    'he nearly dropped the mouse. i dropped my sandwich',
    'i closed my eyes. is he still on',
  ),
  ...some(
    'thunk',
    'he did the big jump. i can not do the big jump. how',
    'the jump!! i have to go and lie down',
    'he flew. my cat looked at me. i do not know either',
    'he was in the air for so long that i made tea',
    'what a jump. i put my hands up. i was holding tea',
    'he landed it. i have never landed anything',
    'he jumped and it got quiet in my house',
    'i did that jump once. into a wall',
    'the cheese landed first. then he did. then i sat down',
  ),
  ...some(
    'trick',
    'he did a trick. he does not know that he did a trick',
    'that trick has a name and he has not noticed',
    'he spun. was that on purpose. do not tell us',
    'a trick! i told my dog',
    'he turned all the way round up there. i get sick on a bus',
    'ten points. nobody asked me. ten points',
    'he did a flip with a cheese. i can not do one without',
  ),
  ...some(
    'hat',
    { text: 'he found a hat. i have ridden past that hat for 40 hours', h: 40.3 },
    'new hat. everybody stop',
    'where was that hat. WHERE WAS THAT HAT',
    'he is acting surprised. he PUT that hat there',
    'he has a hat i do not have. i am calling my brother',
    'new hat. he looks like somebody now',
    'another hat. mine is from a petrol station',
    'the hat suits him. him as in the mouse',
  ),
  ...some(
    'hats',
    'he is wearing {n} hats. i have one. i am starting over',
    '{n} hats on one mouse. ask the neck how it is',
    '{n} hats. he is taller lying down',
    'my mother wants to know why he needs {n} hats. mother please',
  ),
  ...some(
    'bell',
    'he rang a bell. my dog went to the door',
    'THE BELL. i have been standing under that bell since friday',
    'he got the bell. the mountain said something back. so did i. i am in an office',
    'one bell. i put down my fork',
    'not the bell i would have gone for. good bell though',
    'i have that bell as my ringtone now. nobody has called yet',
  ),
  ...some(
    'place',
    'he just went somewhere i have never been. i have been everywhere',
    'he is at my spot. that is MY spot. i will wait',
    'he is over there now. i am going over there',
  ),
  ...some('goal', 'he got to the top. he MADE the top', 'he did it. all of it. he can have a biscuit', 'the developer finished it. i have hidden this from my dad, who has not'),

  // on the alp
  ...at('fall', 'hut', 'he fell off the hut. so did i. 10/10', 'he was nearly on the roof. nearly is a long way down'),
  ...at('fall', 'yard', 'he fell off in the yard, where it is flat'),
  ...at('fall', 'garden', 'face first into the pumpkins. same', 'the scarecrow saw that. it is his whole job'),
  ...at('fall', 'hens', 'a hen has seen him fall. she will tell the others', 'he landed among the hens. they moved over'),
  ...at('fall', 'edge', 'he went over the edge. there are clouds. he is fine. i am not'),
  ...at('fall', 'brook', 'he is in the brook. the cheese floats. i did not know that and i sell cheese'),
  ...at('fall', 'tree', 'he fell out of the apple tree. so do the apples'),
  ...at('fall', 'wood', 'lost him in the wood. found him. he was lying down'),
  ...at('fall', 'meadow', 'he fell off in front of the ox. the ox went on chewing. class'),
  ...at('fall', 'rocks', 'he fell and a marmot whistled. i also whistled'),
  ...at('place', 'hut', 'he is going up the hut. on a cheese. ok'),
  ...at('place', 'garden', 'he is in the garden. do not touch the beans'),
  ...at('place', 'hens', 'he is with the hens. nobody make a sound'),
  ...at('place', 'edge', 'he is looking at the view. i am looking at him looking'),
  ...at('place', 'brook', 'he went to the water. now i need to go too'),
  ...at('place', 'tree', 'he is at the apple tree. my desktop is that tree now'),
  ...at('place', 'wood', 'it is dark in the wood. he went in. he is so small'),
  ...at('place', 'meadow', 'he went to say hello to the ox. the ox said nothing. good talk'),
  ...at('place', 'rocks', 'he is up with the marmots. there is still snow. i put on a sweater'),
  // on the island
  ...at('fall', 'heap', 'nearly at the top. nearly is also a place'),
  ...at('fall', 'coast', 'he fell in front of a hundred flamingos and all of them looked'),
  ...at('fall', 'rally', 'he fell off and got overtaken by a duck'),
  ...at('place', 'heap', 'he is going up the mountain. see you in a bit, mouse'),
  ...at('place', 'coast', 'he is at the beach. so many flamingos. somebody ordered those'),
  ...at('place', 'rally', 'he is racing ducks. i have money on the ducks'),
  ...at('place', 'trail', 'the whole town stood up when he came. nobody stands up when i come'),
  ...at('place', 'exit', 'he woke up the storm. i would have let it sleep'),
  ...at('place', 'flips', 'he is at the place with the cannon. i am covering my eyes'),
  ...at('place', 'under', 'he is under the map. there is a cat down there. WHY is there a cat down there'),

  ...some(
    'still',
    'nobody is steering. the mouse has hobbies',
    'he let go of the keyboard. the mouse is fine without him',
    'he is just sitting there with it. i do that too. i had a bath',
    'no hands. he is showing off or he is asleep',
    'he is not touching anything. the mouse waits. polite mouse',
    'hello. hello. i think he went for a snack',
  ),
  ...some(
    'auto',
    'it plays itself now. still better than me',
    'he is letting the mouse do it. the mouse knows the way',
    'nobody is playing it and i am still watching it',
    'it goes by itself. i do the same on mondays',
    'he is not even holding it and it is still up there. i hate this',
    'the mouse is driving. let him',
  ),
  ...some(
    'gacha',
    'the developer is playing slots. respect',
    'my money is in that machine. i bought one copy and i would like to see it win',
    'he has the best game there is and he is playing the other one',
    'he is at the slot machine. so THAT is where it goes',
    'he is putting my copy in the slot machine. i felt that',
    'i paid for a cheese and he bought balls',
    'slots again. somebody sit with the mouse',
    'he is feeding the yellow man. feed the mouse',
  ),
  ...some(
    'bigWin',
    'he just won money. he HAS money',
    'he won at slots. does the mouse get some',
    'he won. drinks are on the mouse',
  ),
  ...some('wrong', 'he called it wrong. the mouse goes where you tell it. mostly', 'he guessed wrong. i would have guessed wrong too but for free'),
  ...some(
    'deadwatch',
    'he is shooting zombies. the mouse would never',
    'he plays that one too. there is no mouse in it. i looked',
    'somebody tell him he has a mouse at home',
    'zombies now. no hats on them. sad',
    'less cheese in this one',
    'he is good at this one. do not tell the mouse',
  ),
  ...some('death', 'he got eaten in the other game. nobody eats you in this one', 'they ate him. the hens would never'),
  ...some('victory', 'he won the other one. good. now come home', 'he beat all the zombies. can we go back to the cheese'),
  ...some(
    'grin',
    'he is smiling at it. i paid for some of that',
    'the developer has very good teeth. recommended',
    'big smile. he must have found the cheese',
    'he looks happy. i have that face for the first three minutes',
    'he grinned and i grinned and my boss asked what is funny',
  ),
  ...some(
    'rage',
    'the developer is screaming. i turned it up',
    'he is yelling at it. it is a MOUSE',
    'he is angry at a wheel of cheese. so am i. it helps',
    'that is the face i make. it is in my passport',
    'loud. good. louder',
  ),
  ...some(
    'silent',
    'he has not said a word for a while. neither has the ox',
    'very quiet stream. you can hear the cheese',
    'he is thinking or it froze. i clicked on things',
    'say something. you are making the mouse nervous',
  ),
  ...some(
    'page',
    'he is reading these. hi',
    'he has the reviews on the stream. HELLO MOM',
    'if he reads this out loud i will buy a second one',
    'do not read mine',
    'he can see this. sit up straight everybody',
    'i can see my name. i should have picked another name',
    'he is scrolling. do not move',
    'ok he is reading. everybody act normal',
  ),
  ...some(
    'read',
    'HE READ ONE. was it mine',
    'he does voices',
    'he read that one very slowly',
    'that is not how i meant it. do it again',
    'he read it in a different voice than i wrote it in',
    'my mom heard that',
  ),
  ...some(
    'mail',
    'he is doing his mail. mine is in there. it is the one about the hat',
    'watching him do his mail. i have paid for worse',
    'he has more mail than me. i have one. it is about socks',
    'open the other one',
  ),
  ...some(
    'face',
    'it is only his face now. the mouse is better but ok',
    'that is a lot of face. where is the mouse',
    'he is looking at me. i have put on a shirt',
    'i can see up his nose. recommended',
  ),
  ...some(
    'chair',
    'he is talking to somebody in a deck chair. is that in the game',
    'who is the little one in the deck chair. i want his job',
    'the little one has a drink. who brings him the drinks',
    'he said something to the deck chair and it said something back. ok',
  ),
  ...some(
    'guest',
    'there is a guest on. ask them if they have it',
    'he has company. somebody bring the mouse a chair',
    'he has a guest. shoes off, everybody',
  ),
  ...some(
    'raid',
    'a lot of people just walked in. sit down. it is good',
    'full house. i have moved over',
    'they all came in at once. somebody stepped on my cheese',
  ),
  ...some('restart', 'his computer is doing updates. mine too. we are all waiting', 'the developer has turned himself off'),
  ...some('door', 'his doorbell rang. i went to MY door', 'somebody is at his door. it is not me. i am here'),
  ...some('meeting', 'he is in a meeting. none of them has it. sad', 'they are asking him about numbers. mouse. the answer is mouse'),
  ...some(
    'bought',
    'he bought himself a thing with my money. happy to help',
    'so that is what my copy went on. fair',
    'he has a new thing. i paid for a corner of it',
  ),
  ...some(
    'shout',
    'he said somebody\'s name on the stream. it was not mine. still recommended',
    'he knows people by name. i have put my name on my cheese',
    'he said a name and that person is unbearable now',
  ),
  ...some(
    'morning',
    'he is live. it is noon. i have called in sick',
    'he is back. so am i. i never left',
    'noon. he is on. i have eaten nothing',
    'good morning to him and to the mouse. nobody else',
  ),
  ...some(
    'night',
    'it is nearly midnight there. one more. ONE MORE',
    'he is going to bed soon. who watches the mouse at night',
    'it is late. one of us has to go to bed. not me',
    'he should be in bed. i should be in bed. good game',
  ),

  // ---------- in the middle of something else ----------
  { text: 'good' },
  { text: 'good mouse' },
  { text: 'mouse' },
  { text: 'yes', h: 0.1 },
  { text: 'it is fine', h: 903.4 },
  { text: 'ok one more', h: 211.6 },
  { text: 'i do not play games', h: 88.2 },
  { text: 'bought it for my son. he can have it in march' },
  { text: 'can not turn left. my A key is broken. 10/10' },
  { text: 'i work at a cheese factory. this is how we do it' },
  { text: 'i have a degree in physics. i fell off' },
  { text: 'called my grandma to tell her about the ox' },
  { text: 'your grandma called me. what ox', then: 'called my grandma to tell her about the ox' },
  { text: 'played it on a plane. the man next to me has it now too' },
  { text: 'it is 3 am. it was 9 pm' },
  { text: 'my doctor said less cheese' },
  { text: 'where do i put more money in' },
  { text: 'gave it to my boss. he has not come out of his office' },
  { text: 'the tutorial is too long. there is no tutorial' },
  { text: 'i gave the mouse a name. i am not telling you' },
  { text: 'i pressed E and he squeaked. that was tuesday' },
  { text: 'i lean when he leans. i need a new chair' },
  { text: 'not enough brie' },
  { text: 'works with one hand. i have soup' },
  { text: 'what soup', then: 'works with one hand. i have soup' },
  { text: 'my dog barks when he falls off. my dog barks a lot' },
  { text: 'i am stuck. i do not want help' },
  { text: 'there are no guns in it. i checked everywhere' },
  { text: 'my neighbor heard me yell at a mouse. we do not have mice' },
  { text: 'bought 4. i live alone' },
  { text: 'loads too fast. i had a sandwich planned' },
  { text: 'my phone rang. i let it' },
  { text: 'turned the sound off. turned it back on. sorry' },
  { text: 'the ox does not do anything. best character' },
  { text: 'is the mouse ok' },
  { text: 'he is ok', then: 'is the mouse ok' },
  { text: 'paid full price. would do it again, but cheaper' },
  { text: 'played for five minutes. my tea is cold. it was a hot tea' },
  { text: 'uninstalled it so that i could write this. installing it again' },
  { text: 'needs more hats. there are a lot of hats. more' },
  { text: 'i do not own a computer. i am at the library. they want me to leave' },
  { text: 'different library', then: 'i do not own a computer. i am at the library. they want me to leave' },
  { text: 'my kid is better at it than me. i have hidden the keyboard' },
  { text: 'he has little hands. i had not thought about that' },
  { text: 'my little brother plays along. his controller is not plugged in' },
  { text: 'bought it as a joke on monday. it is not monday' },
  { text: 'i was going to say something mean. he is wearing a helmet' },
  { text: 'cheese: good. mouse: good. me: falls off' },
  { text: 'wanted a mouse for my birthday. not what i meant. keeping it' },
  { text: 'my father does not understand it. he wants a turn' },
  { text: 'no multiplayer. good. go away' },
  { text: 'there is a day in my calendar that just says cheese' },
  { text: 'best game about this' },
  { text: 'second best game about this' },
  { text: 'what is the first', then: 'second best game about this' },
  { text: 'the cat sat on W. the cat is further than me' },
  { text: 'eight hours. i told my legs to stand up. they said no', h: 8.1 },
  { text: 'writing this at the dentist. he has it too' },
  { text: 'late for work', down: true },
  { text: 'late for work, but look at him', then: 'late for work' },
  { text: 'fell off. it was the cheese', down: true },
  { text: 'allergic', down: true, h: 77.7 },
  { text: 'first' },
  { text: 'second', then: 'first' },
  { text: '10/10 would squeak' },
  { text: 'the mouse has better posture than me' },
  { text: 'my watch says i am exercising' },
  { text: 'who made this. is he all right' },
  { text: 'i own it. i do not play it. i watch him play it. i am happy' },
  { text: 'missed my stop. twice. it is a small bus' },
  { text: 'my wedding is on saturday. i will be there' },
  { text: 'i will also be there', then: 'my wedding is on saturday. i will be there' },
  { text: 'asked for directions. got a hen' },
  { text: 'has a cheese in it, as advertised' },
  { text: 'my roommate moved out. i found out from him' },
  { text: 'i have a real mouse. he watched for a bit. then he left' },
  { text: 'first thing i ever finished. i have not finished it' },
  { text: 'do not start this with something in the oven' },
  { text: 'it was a lasagna', then: 'do not start this with something in the oven' },
  { text: 'my son says i breathe weird when i play. he is right' },
  { text: 'i know the ox is called greg. how do i know that' },
  { text: 'i came for the hats' },
  { text: 'took a day off for this. took another one' },
  { text: 'bought it twice. i forgot' },
  { text: 'played it with gloves on. my flat is cold' },
  { text: 'i showed it to a mouse. nothing' },
  { text: 'the cheese is round. good decision' },
  { text: 'my wife asked who greg is' },
  { text: 'hello. greg here. nobody told me', then: 'my wife asked who greg is' },
  { text: 'it runs on my laptop. nothing runs on my laptop' },
  { text: 'i waited a week to play it. i do not know why' },
  { text: 'reviewed it before i played it. i was right' },
  { text: 'i ate cheese while playing. he looked at me' },
  { text: 'no notes. one note. hens' },
  { text: 'my horse would like this. i do not have a horse' },
  { text: 'the one thing my sister and i agree on' },
  { text: 'closed it at 2. opened it at 2:01' },
  { text: 'i paid in coins. the man at the shop counted them' },
  { text: 'it says i have played for 40 hours. it is wrong. it is more', h: 40.2 },
  { text: 'downloaded it for the train. there is no train today' },
  { text: 'i do not like mice. i like this one' },
  { text: 'he heard you', then: 'i do not like mice. i like this one' },
  { text: 'does not work in the bath' },
  { text: 'it works in the bath', then: 'does not work in the bath' },
  { text: 'nobody told me about the ox' },
  { text: 'my flight is boarding. they can wait' },
  { text: 'they did not wait', then: 'my flight is boarding. they can wait' },
  { text: 'i had never ridden a cheese. now i have' },
  { text: 'my back still hurts. it never said that it would help' },
  { text: 'my screen is cracked. he rolls over the crack. very good' },
  { text: 'i play it standing up. i do not know when that began' },
  { text: 'gave it to my ex. we talk now. about the ox' },
  { text: 'the squeak is my ringtone. i have been asked to leave' },
  { text: 'i have a question about the cheese' },
  { text: 'do not ask about the cheese', then: 'i have a question about the cheese' },
  { text: 'my bird can do the squeak now' },
  { text: 'i was told there would be a dragon. there is not. i am fine' },
  { text: 'it is raining here. it is not raining there' },
  { text: 'left it on for the cat. the cat has 60 hours', h: 60.3 },
  { text: 'less than a pizza and it does not get cold' },
  { text: 'my therapist plays it. we are behind' },
  { text: 'he never complains. i have been at it for 200 hours and not a word', h: 200 },
  { text: 'i asked my dentist to hurry' },
  { text: 'i only came in to use the toilet' },
  { text: 'second door on the left', then: 'i only came in to use the toilet' },
  { text: 'he is smaller than i thought' },
  { text: 'no spoilers. cheese' },
  { text: 'my team won today. i was playing this' },
  { text: 'i dropped my phone in the soup. i was at the good part' },
  { text: 'better with a hat on. me, i mean' },
  { text: 'my landlord came about the squeaking' },
  { text: 'one chair, two people. we have a list' },
  { text: 'i have it on two screens. on the second one i fall off too' },
  { text: 'played it in the dark. same but dark' },
  { text: 'the wind goes in his ears. that is all. thank you' },
  { text: 'i put him in my will' },
  { text: 'grandpa says it was harder in his day' },
  { text: 'my shoes are still on. i came in four hours ago', h: 4.1 },
  { text: 'honestly i thought it was a cooking game' },
  { text: 'me too. i am staying', then: 'honestly i thought it was a cooking game' },
  { text: 'this is my first review. hello' },
  { text: 'typing this with my nose. the hands are busy' },
  { text: 'i was told to go outside. he is outside' },
  { text: 'the cheese is fine too' },
  { text: 'too round', down: true },
  { text: 'not a cat', down: true, h: 0.4 },
  { text: 'i was winning and then i was not', down: true },
  { text: 'my husband left it running. i fell off for him' },
  { text: 'bought the game. bought a cheese. one of them is gone' },
  { text: 'i have an exam in an hour. he does not' },
]
