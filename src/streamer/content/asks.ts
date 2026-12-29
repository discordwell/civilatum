// What viewers ask him, and what he can say to it. A question is about what is on the stream; a demand names what chat
// would rather see, and what he says to one is an excuse.
//
// How it is written (2026-12-28, after the testers: "The funniest answer to a question is the wrong one, and it costs me"):
// - Three answers to each: the honest one, a bluff, and the misheard one, which is why this file is here. It pays like the
//   others, T gives it while a game has his hands, and chat quotes it for the rest of the minute.
// - A misheard answer is funny to somebody who reads only that line. He is sure of himself, he helps, and he is in another
//   conversation: 'when? 1945, history was my best subject'. One small fact too many does more than a pun.
// - The word he heard stands first, in small letters. Capitals are only for what he really shouts, since the voice does.
// - `back` is the asker's, who is one tired person with a keyboard. `quote` is what everybody else repeats, in small letters.
// - Short: an honest answer or a bluff fits one row of the card (about 38 letters), a misheard one two.
// - A line is true whenever it can come: `on` names the builds it speaks of, `needs` the rest.
// - Nobody real is talked about, no company and no product. Claude is the one in the terminal, and he is doing his best.
import { ENGINE } from '../builds/ladder'
import type { BuildId } from '../builds/types'
import type { AskAbout, LineNeed } from './chat'

/** How he answered: what is so, what he wishes were so, or something else entirely. */
export type AnswerHow = 'honest' | 'bluff' | 'misheard'

type Answer = readonly [say: string, back: string]

export interface AskDef {
  /** Its text is also its name: no two are the same. */
  readonly text: string
  /** Said or typed, any of these words answers it. */
  readonly keys: string
  readonly honest: Answer
  readonly bluff: Answer
  readonly misheard: readonly [say: string, back: string, quote: string]
  readonly on?: readonly BuildId[]
  readonly needs?: LineNeed | readonly LineNeed[]
}

/** What a demand wants: a source on half the stream, his face filling it, a bigger bet, or anything at all. */
export type Want = 'gacha' | 'deadwatch' | 'roblox' | 'terminal' | 'cam' | 'bet' | 'anything'

const CARS: readonly BuildId[] = ['carGame', 'coneRally', 'flipLot', 'lastExit']
const MICE: readonly BuildId[] = ['mouseGame', 'bigCheeseBeta', 'bigCheese']
/** The builds one sees him in: the car games too, once they are on the open world's engine. */
const HIM: readonly BuildId[] = (Object.keys(ENGINE) as BuildId[]).filter((b) => MICE.includes(b) || ENGINE[b] === 'world')
/** The builds with the Heap in them. */
const HEAP: readonly BuildId[] = ['bigCheeseBeta', 'bigCheese']

export const QUESTIONS: Readonly<Record<AskAbout, readonly AskDef[]>> = {
  empty: [
    {
      text: 'what are we doing today', keys: 'game gacha deadwatch code today',
      honest: ['the game. or the other game', 'or the slot machine. just say it'],
      bluff: ['something big', 'how big. show with hands'],
      misheard: ['how am I doing today? finally somebody asks', 'what are WE doing', 'finally somebody asks'],
    },
    {
      text: 'did it start', keys: 'start started yes no soon',
      honest: ['I started. the stream is thinking', 'about what'],
      bluff: ['this is the intro', 'its my favorite part so far'],
      misheard: ['did it fart? that was the chair', 'START. but thank u for the honesty', 'that was the chair'],
    },
  ],

  gacha: [
    {
      text: '@{ch} odds on legendary??', keys: 'odds percent hundred legendary one',
      honest: ['one in a hundred', 'so ninety nine more. ok ill wait'],
      bluff: ['very high. I have a feeling', 'he had one 90 balls ago too'],
      misheard: ["laundry? it's been in the machine since tuesday", 'LEGENDARY. also go get it', 'in the machine since tuesday'],
    },
    {
      text: 'what does the jackpot pay', keys: 'jackpot hundred middle times',
      honest: ['a hundred times the ball', 'and what has it paid so far'],
      bluff: ['enough for all of us', 'i have a witness. i have thousands'],
      misheard: ['jack pays nothing. jack still owes me money', 'who is jack', 'jack owes him money'],
    },
    {
      text: '@{ch} how much are u down today', keys: 'down up lost money grand',
      honest: ['a few grand. give or take', 'take. definitely take'],
      bluff: ['we are up. emotionally', 'my bank does not do emotionally'],
      misheard: ["downtown? I haven't been outside since march", 'DOWN. as in money', 'not outside since march'],
    },
    {
      text: 'is this machine rigged', keys: 'rigged fair luck unlucky',
      honest: ["no. that's the sad part", 'oh no'],
      bluff: ["it wouldn't do that to me", 'it did it 4 times while u typed that'],
      misheard: ["a fridge? so that's where the yogurt went", 'WHAT yogurt', 'thats where the yogurt went'],
    },
    {
      text: 'why not bet bigger', keys: 'bet bigger money steady', needs: 'biggerBet',
      honest: ["because I've met me", 'fair'],
      bluff: ["this is the big one. it's just far away", 'thats not how balls work'],
      misheard: ["a bigger bed? it won't fit. I measured with my arms", 'why would i ask about ur bed', 'i measured with my arms'],
    },
    {
      text: 'why gacha and not the game', keys: 'claude waiting working game',
      honest: ['Claude types. I wait. this is waiting', 'most expensive waiting room on earth'],
      bluff: ['this is research', 'what did we learn'],
      misheard: ["guac? it's extra, but today we're rich", 'he is thinking about lunch', 'its extra but today were rich'],
    },
    {
      text: 'what is this place', keys: 'gacha gamblor stream game',
      honest: ['balls go down, money goes away', 'thank u. scary'],
      bluff: ['a game of skill', 'point at the skill'],
      misheard: ['this place? this is my house. who let you in', 'i just clicked the thumbnail', 'who let you in'],
    },
    {
      text: 'do u have a lucky ball', keys: 'ball lucky yes no',
      honest: ['they all look the same from up here', 'dont let them hear that'],
      bluff: ["number nine. you'll see", 'we saw. it went left'],
      misheard: ["a lucky doll? don't say that, she's listening", 'WHAT doll', 'shes listening'],
    },
    {
      text: 'who is the guy on top', keys: 'gamblor face guy',
      honest: ["that's Gamblor. he eats my money", 'and spits out balls. nice guy'],
      bluff: ['my accountant', 'that explains so much'],
      misheard: ["the tie on top? it's a clip-on. please don't zoom in", 'there is no tie', 'its a clip on'],
    },
    {
      text: 'how many balls have u dropped', keys: 'balls many hundred thousand',
      honest: ['I stopped counting when it got sad', 'so before noon'],
      bluff: ['like ten', 'ten WHAT. ten boxes'],
      misheard: ['dropped calls? all of them. I hear hello and I panic', 'so thats why u never picked up', 'i hear hello and i panic'],
    },
    {
      text: 'can u show the odds again', keys: 'odds show again no',
      honest: ["no. they're mean to me", 'thats the odds'],
      bluff: ["fifty fifty. it happens or it doesn't", 'my math teacher just left the stream'],
      misheard: ["the dogs again? ok, but he's tired of being famous", 'odds. ...show him anyway', 'hes tired of being famous'],
    },
    {
      text: 'is the jackpot even real', keys: 'jackpot real yes middle',
      honest: ["it's the thin one. nobody goes there", 'like my gym'],
      bluff: ["it's mine. I'm letting it rest", 'shhh it sleeps'],
      misheard: ['is the jacket real? yes. the leather is not', 'JACKPOT', 'the leather is not'],
    },
    {
      text: 'whats the most u ever won', keys: 'won most jackpot hundred',
      honest: ['I say it, then you say what I lost', 'correct. what did u lose'],
      bluff: ["I can't say it on stream", 'because its 4 dollars'],
      misheard: ['the most I ever weighed? with or without the headset', 'ok now i want both', 'with or without the headset'],
    },
    {
      text: 'does hitting the glass help', keys: 'glass hitting yes no helps',
      honest: ['no. it helps me', 'valid'],
      bluff: ['it knows who hit it', 'now its mad'],
      misheard: ["the grass? I went once. it's wet", 'GLASS. but maybe go again', 'i went once. its wet'],
    },
    {
      text: 'hows ur space bar still alive', keys: 'space bar key third',
      honest: ["it's my third one", 'rip the first two'],
      bluff: ['it likes it', 'it blinked twice'],
      misheard: ['a bar in space? I would go. who drives', 'the KEY. the long one', 'a bar in space. who drives'],
    },
    {
      text: 'whats ur strategy', keys: 'strategy ball drop wait',
      honest: ['drop ball. look at ball. be sad', 'ive been doing it wrong. i was sad first'],
      bluff: ["you wouldn't get it", 'we have watched for an hour. we get it'],
      misheard: ['my tragedy? ok. I was born, it was raining', 'STRATEGY. ...go on tho', 'i was born. it was raining'],
    },
    {
      text: 'can a ball get stuck in there', keys: 'stuck ball yes once',
      honest: ['one did. we just looked at each other', 'im crying'],
      bluff: ['never. gravity works for me', 'it works for everybody sir'],
      misheard: ["am I stuck in here? a little. it's the chair", 'do we call somebody', 'its the chair'],
    },
    {
      text: 'why does it have a face', keys: 'face gamblor yell',
      honest: ['so I know who to yell at', 'healthy'],
      bluff: ["it didn't yesterday", 'WHAT'],
      misheard: ['a phase? we all had one. mine had bangs', 'pics', 'mine had bangs'],
    },
    {
      text: 'how long have u been spinning', keys: 'spinning long hours minutes',
      honest: ['what day is it', 'oh no'],
      bluff: ['five minutes', 'i have grown a beard'],
      misheard: ['how long have I been singing? I thought I was muted', 'spinning. but we have the clip', 'he thought he was muted'],
    },
    {
      text: 'left side or right side', keys: 'left right side middle',
      honest: ["whichever one it isn't", 'finally somebody explains physics'],
      bluff: ['left. I can feel the left', 'it went right'],
      misheard: ['which side do I sleep on? the floor', 'of the MACHINE', 'the floor'],
    },
    {
      text: 'can i have a spin', keys: 'spin no yes one',
      honest: ['then I owe {crowd} people a spin', 'ok. we line up'],
      bluff: ['this next one is yours', 'mine went 0.2x??'],
      misheard: ['a spoon? second drawer. put it back this time', 'why would i need a spoon', 'put it back this time'],
    },
    {
      text: 'what happens if u win', keys: 'win back spin again',
      honest: ['I put it back in', 'so it never happened'],
      bluff: ['I retire, on the spot', 'he would be back by lunch'],
      misheard: ['if I swim? mostly I go down', 'WIN', 'mostly he goes down'],
    },
  ],

  deadwatch: [
    {
      text: 'what rank are u in this', keys: 'rank top bronze diamond',
      honest: ['there are no ranks. I looked twice', 'so bronze'],
      bluff: ['they had to make a new one', 'under the others'],
      misheard: ["what I drank? water. it was yesterday's", 'RANK. drink something new', 'it was yesterdays water'],
    },
    {
      text: '@{ch} whats ur sens', keys: 'sens sensitivity dpi low',
      honest: ["low. I move my whole arm, it's my cardio", 'its ur only cardio'],
      bluff: ['zero. I move the desk', 'W desk'],
      misheard: ['my senses? all five. smell is the weak one', 'MOUSE sens', 'smell is the weak one'],
    },
    {
      text: 'do u ever reload', keys: 'reload ten ammo click',
      honest: ['when it goes click', 'they also heard the click'],
      bluff: ["me and bullet ten have a deal", 'bullet ten just left'],
      misheard: ['railroad? no, I drive myself', 'RELOAD', 'he drives himself'],
    },
    {
      text: 'is this game scary', keys: 'scary no yes scared',
      honest: ['only the part where they touch me', 'so all of it'],
      bluff: ['I yell for fitness', 'ur abs must be insane'],
      misheard: ['hairy? some of them. the big one is bald', 'why did u CHECK', 'the big one is bald'],
    },
    {
      text: 'who are these guys', keys: 'dead zombies passengers guys',
      honest: ['passengers', 'where do they want to go'],
      bluff: ["friends. we're working through something", 'with a GUN'],
      misheard: ['fries? yes. large. and a drink', 'GUYS. the dead ones', 'large. and a drink'],
    },
    {
      text: 'how many bullets left', keys: 'bullets ammo ten enough',
      honest: ["it says there. I'm scared to look", 'its two'],
      bluff: ['enough', 'thats what the last guy said'],
      misheard: ['ballets? just one. I was a tree', 'bullets. ...WHICH tree', 'i was a tree'],
    },
    {
      text: 'is that ur real aim', keys: 'aim real yes hand',
      honest: ['yes. be nice', 'ok. good job buddy'],
      bluff: ["I'm letting them feel close", 'they are VERY close'],
      misheard: ['my real name? nice try, my mom watches this', 'AIM. hi mom', 'nice try. my mom watches this'],
    },
    {
      text: 'shotgun or pistol', keys: 'shotgun pistol both',
      honest: ['whichever one has bullets', 'so neither'],
      bluff: ["I'm faster with my hands", 'they EAT hands'],
      misheard: ['shotgun. I called it. I get sick in the back', 'thats a seat sir', 'he gets sick in the back'],
    },
    {
      text: 'where is ur team', keys: 'team alone me nobody',
      honest: ["it's just me. it was always just me", 'im here bro'],
      bluff: ['ahead of me. very far ahead', 'i can hear them leaving'],
      misheard: ['my dream? I am on a bus, and the bus is my aunt', 'TEAM. are u ok', 'the bus is my aunt'],
    },
    {
      text: 'why dont u crouch', keys: 'crouch knees legs down',
      honest: ['my knees are my own business', 'respect'],
      bluff: ["I am crouching. I'm just tall", 'like a giraffe in a car'],
      misheard: ['a couch? in here? they would just sleep on it', 'crouch. with the legs', 'they would just sleep on it'],
    },
    {
      text: 'what round is it', keys: 'round one two three last',
      honest: ["the one where I'm losing", 'so all of them'],
      bluff: ['the final one', 'it says 1'],
      misheard: ['whose round is it? yours. I got the last one', 'this is not a bar', 'he got the last one'],
    },
    {
      text: 'can u pet them', keys: 'pet yes no once',
      honest: ['you can. once', 'worth it'],
      bluff: ['the big one likes it behind the ear', 'which ear. he has one'],
      misheard: ["can I bet on them? don't give me ideas", 'PET. oh no what have i done', 'dont give me ideas'],
    },
    {
      text: 'does the tram still run', keys: 'tram run no seven', needs: 'depot',
      honest: ['look at it', 'ok rude'],
      bluff: ['every ten minutes. this is minute nine', 'its been minute nine all year'],
      misheard: ["my gran? she doesn't run. she power walks", 'TRAM. but go gran', 'she power walks'],
    },
    {
      text: 'why do u scream when u shoot', keys: 'scream faster loud',
      honest: ['it makes the bullet go faster', 'science'],
      bluff: ['that was the zombie', 'the zombie said ur name'],
      misheard: ['ice cream when I shoot? no. after', 'SCREAM', 'ice cream is for after'],
    },
    {
      text: 'what happens if they get u', keys: 'down dead three seconds',
      honest: ["I lie down for three seconds. it's nice", 'tell them im next'],
      bluff: ["we'll never know", 'sir we have been here the whole time'],
      misheard: ['they get a u? keep it till you have the q', 'YOU. with the TEETH', 'keep it till you have the q'],
    },
    {
      text: 'what do zombies want', keys: 'want legs brains me',
      honest: ['my legs, mostly', 'they ARE good legs'],
      bluff: ['an autograph', 'sign the big one'],
      misheard: ['what do ants want? sugar. easy. next', 'ZOMBIES', 'sugar. easy. next'],
    },
    {
      text: 'is the gun heavy', keys: 'heavy gun mouse light',
      honest: ["it's a mouse. it weighs nothing", 'the magic is gone'],
      bluff: ['not for these arms', 'we can see the arms'],
      misheard: ["is my son heavy? I don't have a son. do I", 'GUN. but ask around', 'i dont have a son. do i'],
    },
    {
      text: 'are u any good at this', keys: 'good no yes loud',
      honest: ["no, but I'm loud", 'whole channel in four words'],
      bluff: ["I'm holding back", 'stop holding'],
      misheard: ['any food at this? they told me there would be snacks', 'GOOD', 'they told me there would be snacks'],
    },
    {
      text: 'why is it so dark in there', keys: 'dark lights night depot', needs: 'depot',
      honest: ['they wait for the last tram. so did I', 'ok now im sad'],
      bluff: ["it's daytime. they're blocking it", 'all of them??'],
      misheard: ['a shark? in there? why did nobody say anything', 'DARK', 'why did nobody say anything'],
    },
    {
      text: 'why do they have numbers', keys: 'numbers laps lengths left', needs: 'baths',
      honest: ['that is how many lengths they have left', 'so polite of them'],
      bluff: ['so I know who to be scared of', 'the ones. be scared of the ones'],
      misheard: ["why do they have lumber? it's a big pool, they're building", 'NUMBERS', 'its a big pool'],
    },
    {
      text: 'can u swim', keys: 'swim no yes float', needs: 'baths',
      honest: ['I can float. mostly at the bottom', 'that is called sinking'],
      bluff: ['I used to be a dolphin', 'when'],
      misheard: ['do I slim? I had a salad in june', 'SWIM. good for u though', 'he had a salad in june'],
    },
    {
      text: 'whose duck is that', keys: 'duck mine nobody his', needs: 'baths',
      honest: ["nobody's. he works here", 'employee of the month'],
      bluff: ['mine. he is my backup', 'he has not helped once'],
      misheard: ['whose truck? if it is a blue one, I am so sorry', 'DUCK. what did u do', 'if its a blue one im so sorry'],
    },
    {
      text: 'where is the lifeguard', keys: 'lifeguard chair duty lunch', needs: 'baths',
      honest: ['the sign says nobody. the whistle says somebody', 'i dont like that'],
      bluff: ['I am the lifeguard', 'u are bad at it'],
      misheard: ['the life card? I lost mine at the library', 'GUARD. on the chair', 'he lost his life card'],
    },
    {
      text: 'what are they all waiting for', keys: 'turn wait number stamp', needs: 'office',
      honest: ['their turn. then I shoot them', 'that is how it feels yes'],
      bluff: ['me. I am very good at this job', 'they brought NUMBERS'],
      misheard: ["what do I weigh? with the chair, two hundred", 'WAITING. get off the chair', 'with the chair, two hundred'],
    },
    {
      text: 'what does window 3 even do', keys: 'window three stamps nothing', needs: 'office',
      honest: ["I don't know. nobody told me either", 'most honest clerk ever'],
      bluff: ['everything the other windows are too scared to do', 'they are at LUNCH'],
      misheard: ['a widow with three? good for her. she has been through enough', 'WINDOW', 'good for her'],
    },
    {
      text: 'do they need an appointment', keys: 'appointment ticket number no', needs: 'office',
      honest: ['they have a ticket. I have a gun. it works out', 'thats the system'],
      bluff: ['I only see people by letter', 'they sent letters'],
      misheard: ["disappointment? yes, my dad, every sunday", 'APPOINTMENT. call ur dad', 'my dad every sunday'],
    },
    {
      text: 'why dont they use the staff door', keys: 'staff door sign rules', needs: 'office',
      honest: ['it says staff only. they can read', 'better than my roommate'],
      bluff: ['I locked it with my mind', 'its open. i can see it'],
      misheard: ["the giraffe door? it's the tall one", 'STAFF', 'its the tall one'],
    },
    {
      text: 'when is ur lunch break', keys: 'lunch break noon never', needs: 'office',
      honest: ["the clock says noon. it's always said noon", 'so NOW'],
      bluff: ["I don't eat. I'm a professional", 'there is soup on ur shirt'],
      misheard: ['when did my truck break? march. I still wave at it', 'LUNCH', 'he still waves at it'],
    },
  ],

  code: [
    {
      text: '@{ch} what are you building', keys: 'game wheels roblox vibeslop',
      honest: ['a game. with wheels. mostly wheels', 'im in'],
      bluff: ['the best game ever made', 'it says TODO on it'],
      misheard: ['what building? this one? three floors, no elevator', 'the GAME', 'three floors no elevator'],
    },
    {
      text: 'how many terminals is that', keys: 'terminals one two four many',
      honest: ['as many as I can yell at', 'so a lot'],
      bluff: ["I don't count them. they have names", 'they are all called claude'],
      misheard: ['terminals? two. take the second, the line is shorter', 'we are not flying anywhere', 'the line is shorter at the second'],
    },
    {
      text: 'what model is that', keys: 'claude model him',
      honest: ["that's Claude", 'hi claude'],
      bluff: ["I can't say. he's right there", 'he can HEAR us'],
      misheard: ['model? no, this is just how I sit', 'the AI. sit normal', 'this is just how he sits'],
    },
    {
      text: 'do u know what git is', keys: 'git no yes thing',
      honest: ['no', 'respect for saying it'],
      // "do the git thing" is his, verbatim on screen (research/prompts.md section 1, item 7).
      bluff: ['yes. you do the git thing', 'he does not know what git is'],
      misheard: ["a gift? for me? you shouldn't have", 'i didnt', 'you shouldnt have'],
    },
    {
      text: '@{ch} how many prompts deep are we', keys: 'prompts deep many hundred',
      honest: ["I can't see the first one anymore", 'next time leave bread'],
      bluff: ['two', 'the bill disagrees'],
      misheard: ['proms? one. my mom drove', 'PROMPTS. who did u take', 'my mom drove'],
    },
    {
      text: 'is claude on break', keys: 'break working thinking work',
      honest: ["he's thinking. it looks the same", 'same at my job'],
      bluff: ['nobody is on break. NOBODY', 'yes boss'],
      misheard: ['broken? what is. who touched it', 'BREAK. on BREAK', 'who touched it'],
    },
    {
      text: 'are u a dev now', keys: 'dev prompter prompt owner',
      // "I'm not a dev" is his, verbatim on screen (research/prompts.md section 1, item 10).
      honest: ["I'm not a dev. I'm a prompter", 'ok. prompt me a sandwich'],
      bluff: ["I'm the owner", 'of WHAT'],
      misheard: ['dead? why, what did you read', 'DEV. ur fine. i think', 'what did you read'],
    },
    {
      text: 'did u write any of this', keys: 'write wrote claude yelling',
      honest: ['I wrote the yelling', 'best part'],
      bluff: ['the hard parts', 'which ones. name one'],
      misheard: ['am I right? always. about what', 'WRITE', 'always. about what'],
    },
    {
      text: 'how do u know when its done', keys: 'done says finished play',
      honest: ['he says so. then we laugh', 'then what'],
      bluff: ['I feel it in my hands', 'thats the caffeine'],
      misheard: ['numb? yes. left leg. since lunch', 'DONE. also stand up', 'left leg. since lunch'],
    },
    {
      text: 'can i have the source code', keys: 'source code no folder',
      honest: ["it's four folders called FINAL", 'which one is final'],
      bluff: ["it's all in my head", 'plenty of room i bet'],
      misheard: ["the sauce? two parts mayo. I've said too much", 'SOURCE', 'ive said too much'],
    },
    {
      text: 'whats the plan', keys: 'plan step yell no',
      honest: ['step one, yell. there is no step two', 'solid'],
      bluff: ["it's on the whiteboard", 'thats a wall'],
      misheard: ["the plant? it's plastic. who keeps watering it", 'that was me. sorry', 'who keeps watering it'],
    },
    {
      text: 'does he ever get tired', keys: 'tired no never sleep',
      honest: ['I do. his answers just get longer', 'same as my dad'],
      bluff: ['he naps when I blink', 'then blink more'],
      misheard: ['a flat tire? I can change one. I saw a video', 'TIRED', 'i saw a video'],
    },
    {
      text: 'is that a bug or a feature', keys: 'bug feature both',
      honest: ['depends who saw it', 'all of us'],
      bluff: ['a feature. that one costs extra', 'i want my money back'],
      misheard: ['a bug? WHERE. is it on me', 'in the GAME', 'is it on me'],
    },
    {
      text: 'how long does this take', keys: 'long minutes minute two',
      honest: ["two minutes. it's been two for a while", 'time is a suggestion'],
      bluff: ['it was done yesterday', 'then why is it typing'],
      misheard: ["how long does cake take? forty minutes. don't open the oven", 'THIS. how long does THIS take', 'dont open the oven'],
    },
    {
      text: 'can claude hear us', keys: 'hear read yes no',
      honest: ['he can read. so be nice', 'ur doing great claude'],
      bluff: ["only when it's about him", 'CLAUDE. CLAUDE CLAUDE'],
      misheard: ["my hair? it's called volume", 'HEAR', 'its called volume'],
    },
    {
      text: 'whos in charge here', keys: 'me claude boss charge',
      honest: ['whoever types last', 'so chat'],
      bluff: ["me. look how I'm sitting", 'ur sliding off'],
      misheard: ["who's charging? me. the cable is short so I sit like this", 'is that why ur leaning', 'the cable is short'],
    },
    {
      text: 'what did he just change', keys: 'change changed everything wheels',
      honest: ["I'll know when I hit it", 'with the face'],
      bluff: ['only the bad parts', 'there was more bad than i thought'],
      misheard: ["did he change clothes? he doesn't own clothes. SHOULD HE", 'the CODE. ...a small vest maybe', 'should he'],
    },
  ],

  money: [
    {
      text: 'how much has this cost so far', keys: 'cost grand money thousand',
      honest: ["I don't look at it. it looks at me", 'what does it see'],
      bluff: ["it's a write-off", 'a write off of WHAT'], // "it's a write-off" is his (research/prompts.md section 13)
      misheard: ['this coat? forty bucks. the hole was free', 'COST. nice coat', 'the hole was free'],
    },
    {
      text: 'why fast mode', keys: 'fast speed money time', needs: 'fast',
      honest: ["because I can't sit still", 'we noticed'],
      bluff: ['slow mode makes me older', 'show the study'],
      misheard: ["breakfast mode? it's always on", 'honestly same', 'breakfast mode is always on'],
    },
    {
      text: 'is this sponsored', keys: 'sponsored sponsor paid ad',
      honest: ['not this part', 'WHICH part'],
      bluff: ['everything is, if you believe', 'this message was sponsored by me'],
      misheard: ["is this sponge dirty? that's its whole job", 'SPONSORED', 'thats its whole job'],
    },
    {
      text: 'where does all the money go', keys: 'money tokens claude gacha',
      honest: ["down there, then it's gone", 'o7 money'],
      bluff: ["it's resting", 'in peace'],
      misheard: ["the honey? top shelf. don't tell the bear", 'WHAT BEAR', 'dont tell the bear'],
    },
    {
      text: 'are u rich', keys: 'rich no yes poor',
      honest: ['before lunch I was', 'what WAS lunch'],
      bluff: ['I own a boat. on paper', 'a drawing of a boat'],
      misheard: ["itchy? a little. is it that obvious", 'stop scratching', 'is it that obvious'],
    },
    {
      text: 'can i borrow 5 dollars', keys: 'dollars five no sent',
      honest: ['ask me before the next prompt', 'thats in 2 seconds'],
      bluff: ['I sent it. check your pockets', 'theres a hole in this pocket'],
      misheard: ["five collars? I have one. it's the cat's", 'does the cat have 5 dollars', 'its the cats'],
    },
    {
      text: 'who pays for all this', keys: 'pays pay me you',
      honest: ['you do. thank you', 'wait'],
      bluff: ['future me. great guy', 'he just unfollowed'],
      misheard: ['who prays for all this? me. every time I hit enter', 'amen', 'every time he hits enter'],
    },
    {
      text: 'do u have a budget', keys: 'budget had no yes',
      honest: ['I had one. you can still see it back there', 'its waving'],
      bluff: ['yes. more', 'thats not a number'],
      misheard: ['a budgie? yes. his name is Kevin', 'hi kevin', 'his name is kevin'],
    },
  ],

  game: [
    // Whatever the build.
    {
      text: '@{ch} release date??', keys: 'release date soon friday publish', needs: 'unready',
      honest: ['when it opens twice in a row', 'so never'],
      bluff: ['friday', 'WHICH friday'],
      misheard: ['a date? with who. I have nothing to wear', 'RELEASE date', 'i have nothing to wear'],
    },
    {
      text: '@{ch} can we play it', keys: 'play soon done beta', needs: 'unready',
      honest: ['when it stops eating people', 'im built different'],
      bluff: ["it's already on your computer", 'WHAT'],
      misheard: ['can you pay for it? yes. please. somebody', 'PLAY', 'yes. please. somebody'],
    },
    {
      text: 'whats the game called', keys: 'called name vibeslop',
      honest: ["VIBESLOP. it's growing on me", 'like mold'],
      bluff: ["it's a working title", 'its not working'],
      misheard: ['who called? did they leave a message', 'nobody called. nobody ever calls', 'did they leave a message'],
    },
    {
      text: '@{ch} is it on roblox yet', keys: 'roblox yet publish live', needs: 'unready',
      honest: ['not yet. it has to stop exploding', 'counterpoint: no it doesnt'],
      bluff: ["it's on there. look harder", 'my eyes hurt'],
      misheard: ['on the rocks? no ice for me', 'ROBLOX', 'no ice for me'],
    },
    {
      text: 'how do u report bugs', keys: 'bugs bug report yell press',
      honest: ['I yell and somebody feels bad', 'beautiful system'],
      bluff: ['there are none', 'one is waving at me'],
      misheard: ['how do I support bugs? emotionally', 'REPORT', 'emotionally'],
    },
    {
      text: 'can u add a dog', keys: 'dog yes pet no',
      honest: ['a dog is two days of work', 'WORTH IT'],
      bluff: ["there is one. he's shy", 'DOG CONFIRMED'],
      misheard: ['a bog? great idea. somebody write down bog', 'D. O. G.', 'somebody write down bog'],
    },
    {
      text: 'is it multiplayer', keys: 'multiplayer friends online solo',
      honest: ['it can barely handle one', 'one what'],
      bluff: ['millions', 'of bugs'],
      misheard: ['multi layer? yes. sponge, cream, sponge', 'can i play it with FRIENDS', 'sponge, cream, sponge'],
    },
    {
      text: 'whats ur favorite part of the game', keys: 'favorite part fun loading',
      honest: ['when it ends and nothing is on fire', 'so u havent seen it yet'],
      bluff: ['the loading screen. very clean', 'the bar goes backwards'],
      misheard: ['my favorite cart? the one with the good wheel', 'PART. ...we all know that cart', 'the one with the good wheel'],
    },
    {
      text: 'how do i get in the beta', keys: 'beta in soon list', needs: 'unready',
      honest: ["you don't want to be in there", 'is it dark'],
      bluff: ['say please', 'please'],
      misheard: ['in the bathtub? one leg at a time', 'BETA', 'one leg at a time'],
    },
    {
      text: 'is it supposed to do that', keys: 'supposed no yes feature',
      honest: ['no', 'thank u for ur honesty'],
      bluff: ['we planned that for weeks', 'it started a minute ago'],
      misheard: ['is that soap? put it down', 'SUPPOSED', 'put it down'],
    },

    // Finished and tested, and still not out.
    {
      text: 'what are u waiting for', keys: 'waiting button publish scared', needs: 'publish',
      honest: ['I like the button. I want to keep it', 'its a button not a dog'],
      bluff: ['the right moment', 'u missed four of those'],
      misheard: ["wading? no. it's not deep. I checked with a stick", 'WAITING', 'i checked with a stick'],
    },
    {
      text: '@{ch} is it done done', keys: 'done yes tested finished', needs: 'publish',
      honest: ['done done. I looked at every inch', 'then let GO of it'],
      bluff: ['it was done on day one', 'on day one it was a floor'],
      misheard: ["dun dun? that's shark music. everybody out", 'DONE. ...is there a shark', 'thats shark music'],
    },
    {
      text: 'so is it out or', keys: 'out press button publish', needs: 'publish',
      honest: ['one button. I keep looking at it', 'look at it with ur FINGER'],
      bluff: ["it's out. of bugs", 'thats not what i asked'],
      misheard: ['a trout? wrong stream. this is a mouse', 'OUT', 'wrong stream. this is a mouse'],
    },

    // Nothing but a floor.
    {
      text: 'where is the game', keys: 'floor game here coming', on: ['baseplate'],
      honest: ["that's it. that's the floor", 'nice floor'],
      bluff: ["it's invisible for now", 'so is my refund'],
      misheard: ['the jam? behind the milk. who finished the bread', 'the GAME. ...it was me', 'who finished the bread'],
    },
    {
      text: 'is it just a floor', keys: 'floor yes big', on: ['baseplate'],
      honest: ["it's a very big floor", 'room for a second floor'],
      bluff: ["it's open world", 'its open nothing'],
      misheard: ["a flaw? I know. I'm working on myself", 'FLOOR. proud of u tho', 'im working on myself'],
    },

    // The wagon.
    {
      text: 'why does it look like 1985', keys: 'old pixels colors retro', on: ['trailWest'],
      honest: ['we found sixteen colors. we used sixteen', 'where is the seventeenth'],
      bluff: ["it's a style", 'its a cry for help'],
      misheard: ['1985? good year for shoulders', 'the GAME looks like it', 'good year for shoulders'],
    },
    {
      text: 'are the oxen ok', keys: 'oxen fine yes ok', on: ['trailWest'],
      honest: ["they're eleven pixels each", 'strong pixels'],
      bluff: ['they love it', 'one is crying'],
      misheard: ["the oven? off. I think. I'M GOING TO CHECK", 'OXEN', 'im going to check'],
    },
    {
      text: 'can the wagon swim', keys: 'swim float sink river', on: ['trailWest'],
      honest: ['it can float. sometimes upside down', 'a submarine'],
      bluff: ['it was built for that', 'it was built this morning'],
      misheard: ['can a dragon swim? why would he. he flies', 'WAGON', 'why would he. he flies'],
    },
    {
      text: 'whats out west', keys: 'west gold more nothing', on: ['trailWest'],
      honest: ['nothing yet', 'NOTHING??'],
      bluff: ['gold', 'thats a cactus'],
      misheard: ['my vest? look. pockets. on the inside', 'thats a hoodie', 'pockets. on the inside'],
    },
    {
      text: 'how far is it', keys: 'far miles stops close', on: ['trailWest'],
      honest: ['five hundred and seventy two west', 'west is not a NUMBER'],
      bluff: ["we're basically there", 'we have not moved'],
      misheard: ["to the fridge? eleven steps. nine if I'm hungry", 'to the WEST', 'nine if im hungry'],
    },

    // The cars.
    {
      text: 'U didnt even test car', keys: 'test tested drive playtest', on: CARS, // verbatim: research/chat.md, log 12-10 04:06:49
      honest: ['I press Play and drive it. watch', 'im watching thats the problem'],
      bluff: ['it passed', 'it passed away'],
      misheard: ['the car test? four times. then they just gave me the card', 'ill take the bus', 'they just gave me the card'],
    },
    {
      text: '@{ch} can u read chat', keys: 'read reading yes hi', on: CARS,
      honest: ["I'm reading you right now. hi", 'HI'],
      bluff: ['I read everything', 'whats my name then'],
      misheard: ['red? I can do any colour. it costs $72 a second', 'READ', 'then no. it stays like this'],
    },
    {
      text: 'why is the car a box', keys: 'box car corners', on: ['carGame'],
      honest: ['we had a box', 'resourceful'],
      bluff: ['aerodynamics', 'of a fridge'],
      misheard: ['a fox? no. foxes have a tail. count again', 'B. O. X.', 'foxes have a tail'],
    },
    {
      text: 'what is the green thing', keys: 'green goal thing', on: ['carGame'],
      honest: ['the goal. nobody knows more than that', 'i need it'],
      bluff: ["I can't tell you yet", 'he doesnt know'],
      misheard: ["what is the queen thinking? we'll never know", 'GREEN THING', 'well never know'],
    },
    {
      text: 'can it turn left', keys: 'left turn right yes', on: ['carGame'],
      honest: ['it wants to', 'same'],
      bluff: ['left comes later', 'dlc'],
      misheard: ['anything left? two fries. mine', 'the CAR', 'two fries. mine'],
    },
    {
      text: 'does it have doors', keys: 'doors sides no', on: ['carGame'],
      honest: ['it has sides', 'generous'],
      bluff: ["they're just very closed", 'LET THEM OUT'],
      misheard: ['do I have chores? yes. why do you think I stream', 'DOORS. go do them', 'why do you think i stream'],
    },
    {
      text: 'are the cones ok', keys: 'cones cone fine', on: ['coneRally'],
      honest: ['some of them', 'say their names'],
      bluff: ["they're stunt cones", 'that one was somebodys dad'],
      misheard: ['my bones? fine. all six of them', 'how many should u HAVE', 'all six of them'],
    },
    {
      text: 'whats the lap record', keys: 'lap record time best', on: ['coneRally'],
      honest: ['I have to finish one first', 'oh'],
      bluff: ['mine', 'out of one person'],
      misheard: ["what's in my lap? a plate. why", 'RECORD', 'a plate. why'],
    },
    {
      text: 'why so many cones', keys: 'cones many free orange', on: ['coneRally'],
      honest: ['cones are free', 'finally an economy i get'],
      bluff: ['every one has a job', 'that one is lying down'],
      misheard: ['so many phones? one for me, one for the pizza', 'CONES. the orange ones', 'one for the pizza'],
    },
    {
      text: 'is it just the one track', keys: 'track one loop', on: ['coneRally'],
      honest: ['one track, many times', 'a circle. classic'],
      bluff: ['wait till you see it backwards', 'that counts as two'],
      misheard: ['just the one snack? who said one', 'TRACK', 'who said one'],
    },
    {
      text: 'can u do a backflip', keys: 'flip backflip car yes', on: ['flipLot'],
      honest: ['the car can. by accident', 'the only good way'],
      bluff: ['me personally? yes', 'desk cam NOW'],
      misheard: ['a bag of chips? ok. hold the game', 'BACKFLIP. ...what flavor', 'ok. hold the game'],
    },
    {
      text: 'who puts a ramp in a parking lot', keys: 'ramp claude lot', on: ['flipLot'],
      honest: ['Claude. he was very proud', 'leave him alone hes trying'],
      bluff: ['the city', 'WHAT city'],
      misheard: ['a lamp in a parking lot? so you can see', 'RAMP. but ok true', 'so you can see'],
    },
    {
      text: 'how many points for landing on the roof', keys: 'points roof zero', on: ['flipLot'],
      honest: ['zero. but you feel it', 'in the neck'],
      bluff: ['a million', 'it says zero'],
      misheard: ["how many goats on the roof? two. it's under control", 'POINTS', 'two. its under control'],
    },
    {
      text: 'do the tricks have names', keys: 'tricks names flip', on: ['flipLot'],
      honest: ["the one I land, and the ones I don't", 'mostly the second one'],
      bluff: ['I named them all after me', 'the {ch} is when it lands on its head'],
      misheard: ['do the bricks have names? just the loose one. Trevor', 'hi trevor', 'just the loose one. trevor'],
    },
    {
      text: 'where are they going', keys: 'going storm away family', on: ['lastExit'],
      honest: ['away from that cloud', 'smart'],
      bluff: ['vacation', 'with the TV??'],
      misheard: ["where's it growing? behind the ear. I'm getting it looked at", 'GOING', 'behind the ear'],
    },
    {
      text: 'is grandma ok', keys: 'grandma fine roof ok', on: ['lastExit'],
      honest: ["she's strapped in. somewhere", 'SOMEWHERE'],
      bluff: ["she's driving", 'so no'],
      misheard: ['is gravity ok? it comes and goes', 'GRANDMA. GRANDMA', 'it comes and goes'],
    },
    {
      text: 'why are they bringing the tv', keys: 'tv dad packing', on: ['lastExit'],
      honest: ['dad wanted it', 'dad won'],
      bluff: ["it's load bearing", 'for WHO'],
      misheard: ["bringing the bee? he doesn't need a seat", 'TV', 'he doesnt need a seat'],
    },
    {
      text: 'did u pack snacks', keys: 'snacks pack yes under', on: ['lastExit'],
      honest: ['under everything else', 'how far under'],
      bluff: ['we eat when we get there', 'we do not get there'],
      misheard: ['did I pack socks? yes. one', 'snacks. also WHAT', 'yes. one'],
    },
    {
      text: 'whats in the trunk', keys: 'trunk tent boxes', on: ['lastExit'],
      honest: ['I stopped looking after the tent', 'is it MOVING'],
      bluff: ['nothing', 'nothing is honking'],
      misheard: ["what's in the drink? umbrella mostly", 'TRUNK', 'umbrella mostly'],
    },

    // The mouse.
    {
      text: 'why is it a mouse', keys: 'mouse hand idea', on: HIM,
      honest: ['I had a mouse in my hand', 'so that was the meeting'],
      bluff: ['months of research', 'u googled cheese'],
      misheard: ['a house? look again. it has whiskers', 'MOUSE', 'look again. it has whiskers'],
    },
    {
      text: 'what cheese is it', keys: 'cheese yellow gouda kind', on: MICE,
      honest: ['yellow', 'my favorite kind'],
      bluff: ['aged', 'like since tuesday'],
      misheard: ['what keys? OH NO. MY KEYS', 'CHEESE. ...check ur other pants', 'oh no my keys'],
    },
    {
      text: 'can the mouse eat the cheese', keys: 'eat cheese no mouse', on: MICE,
      honest: ['then what does it stand on', 'oh'],
      bluff: ["it's on a diet", 'its on a CHEESE'],
      misheard: ["can the moose meet the geese? I'll ask. no promises", 'the MOUSE. but keep me posted', 'ill ask. no promises'],
    },
    {
      text: 'whats his name', keys: 'name mouse dennis', on: HIM,
      honest: ['mouse', 'beautiful'],
      bluff: ["he hasn't told me", 'ASK him'],
      misheard: ["what's his game? I don't trust him either", 'who dont u trust. the MOUSE?', 'i dont trust him either'],
    },
    {
      text: 'where is the missing slice', keys: 'slice missing wedge gap', on: MICE,
      honest: ["I don't know. it bothers me", 'it bothers ME'],
      bluff: ["it's coming in an update", 'take my money'],
      misheard: ['missing mice? how many did we HAVE', 'SLICE. SLICE', 'how many did we have'],
    },
    {
      text: 'why does he have a helmet', keys: 'helmet head falls safe', on: MICE,
      honest: ['have you seen me play', 'get him a second one'],
      bluff: ['he came with it', 'i want one too'],
      misheard: ['hamlet? I know that one. he dies', 'THE MOUSE DIES??', 'i know that one. he dies'],
    },
    {
      text: 'is the mouse happy', keys: 'happy yes mouse no', on: MICE,
      honest: ['look at him. he has no idea', 'goals'],
      bluff: ["he's a professional", 'so no'],
      misheard: ["is my spouse happy? I'd have to meet them", 'MOUSE', 'id have to meet them'],
    },
    {
      text: 'why does it keep rolling', keys: 'rolling round wheel', on: MICE,
      honest: ["it's round", 'ok professor'],
      bluff: ['momentum. look it up', 'HE looked it up'],
      misheard: ["why do I keep trolling? I'm not. this is me trying", 'ROLLING', 'this is me trying'],
    },
    {
      text: 'did he just fall again', keys: 'fall fell again down', on: MICE, needs: 'fell',
      honest: ["we're calling it a descent", 'im calling it an ambulance'],
      bluff: ['he wanted to check something', 'the floor?'],
      misheard: ["did he call again? don't pick up", 'FALL. who keeps calling u', 'dont pick up'],
    },
    {
      text: 'can he jump higher', keys: 'jump higher thunk', on: MICE,
      honest: ['only when it goes thunk', 'then thunk MORE'],
      bluff: ["he's saving it", 'for WHAT'],
      misheard: ['cut the wire? which one. WHICH ONE', 'HIGHER', 'which one. which one'],
    },
    {
      text: 'does the cheese go bad', keys: 'cheese bad old floor', on: MICE,
      honest: ["it's been on the ground all day", 'five second rule'],
      bluff: ['not on my watch', 'its getting darker'],
      misheard: ['my knees? the left one is bad. it knows when it rains', 'CHEESE. is it raining tho', 'it knows when it rains'],
    },
    {
      text: 'is this harder than the car', keys: 'harder car wheels yes', on: MICE,
      honest: ['the car had four wheels', 'and u crashed all of them'],
      bluff: ['I was born for this', 'u fell off twice'],
      misheard: ['harder than a spa? much. nobody brings me a towel', 'the CAR', 'nobody brings me a towel'],
    },
    {
      text: 'why does it go thunk', keys: 'thunk gap wedge slice', on: MICE,
      honest: ["there's a slice missing. that's the slice", 'i miss the slice'],
      bluff: ["that's the beat", 'ok it does slap'],
      misheard: ['a hunk? stop. ...go on', 'THUNK. THUNK', 'stop. go on'],
    },
    {
      text: 'is it a hamster', keys: 'mouse hamster no', on: HIM,
      honest: ['mouse', 'hamster. ok'],
      bluff: ["it's whatever you believe", 'horse'],
      misheard: ["a gangster? he's two inches tall", 'HAMSTER', 'hes two inches tall'],
    },
    {
      text: 'why did u delete the car game', keys: 'delete car idea cheese', on: ['mouseGame'],
      honest: ['I had an idea. it was cheese', 'cant argue with cheese'],
      bluff: ['I know exactly what I am doing', 'then why is it smoking'],
      misheard: ['I deleted the car keys? that would explain it', 'the GAME', 'that would explain it'],
    },
    {
      text: 'why is the floor grey', keys: 'grey floor color paint', on: ['mouseGame'],
      honest: ['color comes later', 'how much later'],
      bluff: ["it's a mood", 'its a parking lot'],
      misheard: ["the flour is grey? don't bake with that", 'the FLOOR. ...too late', 'dont bake with that'],
    },
    {
      text: 'whats at the top', keys: 'top green button goal', on: HEAP, needs: 'unready',
      honest: ["something green. I can't press it yet", 'PRESS IT'],
      bluff: ['closure', 'and snacks?'],
      misheard: ["what's at the shop? bread, eggs. write it down", 'TOP. ...ok bread eggs', 'bread. eggs. write it down'],
    },
    {
      text: 'how high is it', keys: 'high up meters top', on: HEAP,
      honest: ['high enough to think on the way down', 'about what'],
      bluff: ['I can see my house', 'thats the wagon'],
      misheard: ["my eye? it's fine. it just does that", 'HIGH. blink tho', 'it just does that'],
    },
    {
      text: 'what is all this trash', keys: 'trash games old heap', on: HEAP,
      honest: ['my old games', 'oh. oh no'],
      bluff: ["it's art", 'its a wagon in a tree'],
      misheard: ['all this cash? gone by dinner', 'TRASH', 'gone by dinner'],
    },
    {
      text: 'is that the old car', keys: 'car old yes', on: HEAP,
      honest: ["we don't talk about the car", 'rip car'],
      bluff: ['what car', 'the one ur standing on'],
      misheard: ['the old guitar? I only know the one song', 'CAR. ...play it', 'i only know the one song'],
    },
  ],

  any: [
    {
      text: 'how are u {ch}', keys: 'good great fine tired',
      honest: ['tired. the good kind', 'whats the good kind'],
      bluff: ['never better', 'ur eye is twitching'],
      misheard: ["who am I? let's not start that again", 'AGAIN??', 'lets not start that again'],
    },
    {
      text: 'whats for dinner', keys: 'dinner food eat bag',
      honest: ['whatever comes in a bag', 'a feast'],
      bluff: ['I cook', 'the smoke alarm cooks'],
      misheard: ["who's the winner? me? FINALLY. what did I win", 'DINNER. DINNER', 'finally. what did i win'],
    },
    {
      text: '@{ch} did u sleep', keys: 'sleep slept hours four',
      honest: ["four hours. I'm fine", 'thats a nap sir'],
      bluff: ['sleep is for people without a deadline', 'u dont have a deadline'],
      misheard: ['a sheep? I know nine of them. two are called Kevin', 'SLEEP. with the eyes', 'two are called kevin'],
    },
    {
      text: 'do u even read chat', keys: 'read reading chat yes',
      honest: ["I'm reading this one. hi", 'MOM I GOT IN'],
      bluff: ['every word', 'whats the last word then'],
      misheard: ["do I even need chat? don't make me answer that", 'READ. and WOW', 'dont make me answer that'],
    },
    {
      text: 'first time here, what is this stream', keys: 'welcome game yell stream',
      honest: ['welcome. I yell and a robot builds a game', 'im staying'],
      bluff: ["it's educational", 'i learned 2 things. both bad'],
      misheard: ['what is this scream? that was me. sorry', 'STREAM. but good to know', 'that was me. sorry'],
    },
    {
      text: 'do u have a cat', keys: 'cat no yes pet',
      honest: ["no. I'm the one who knocks things over", 'aw'],
      bluff: ["he's my producer", 'give the cat a raise'],
      misheard: ['a hat? nine. one head. bad planning', 'CAT', 'nine hats. one head'],
    },
    {
      text: 'whats that noise', keys: 'noise chair fan nothing',
      honest: ["my chair. it's dying", 'let it go'],
      bluff: ['what noise', 'THAT noise'],
      misheard: ["that boy? never seen him. keep walking", 'NOISE. what boy', 'never seen him. keep walking'],
    },
    {
      text: 'is ur mic ok', keys: 'mic ok fine yes',
      honest: ['it was four dollars', 'it sounds like three'],
      bluff: ['studio quality', 'theres a dog in the studio'],
      misheard: ['is my bike ok? no. thank you for asking', 'im so sorry for ur loss', 'thank you for asking'],
    },
    {
      text: 'can u say my name', keys: 'name hi hello',
      honest: ['{name}. hi', 'MOM. MOM HE SAID IT'],
      bluff: ["I'm saving it for a special day", 'its my birthday'],
      misheard: ['say shame? ok. shame. shame. like that?', 'why did that hurt', 'shame. shame'],
    },
    {
      text: 'whats ur favorite color', keys: 'color blue green red',
      honest: ['whatever this light is', 'its called monitor'],
      bluff: ['money', 'thats green'],
      misheard: ['my favorite caller? the one who hangs up', 'COLOR', 'the one who hangs up'],
    },
    {
      text: 'do u ever go outside', keys: 'outside door no yes',
      honest: ['I opened the door once. it was bright', 'that was the fridge'],
      bluff: ['I just came back', 'ur wearing one sock'],
      misheard: ["inside? yes. I'm inside right now. easy one", 'he got it wrong AND right', 'im inside right now'],
    },
    {
      text: 'whats ur high score', keys: 'score high points',
      honest: ['in what', 'in anything'],
      bluff: ['they took the board down', 'because of the crying'],
      misheard: ["my high school? it's a parking lot now", 'SCORE. im sorry', 'its a parking lot now'],
    },
    {
      text: 'how tall are u', keys: 'tall feet six short',
      honest: ['sitting down? very', 'then stand up'],
      bluff: ['six foot', 'in months?'],
      misheard: ["how's Paul? good. he got a dog", 'who is paul', 'paul got a dog'],
    },
    {
      text: 'u look tired', keys: 'tired fine no yes',
      honest: ['I look like this', 'since when'],
      bluff: ["it's makeup", 'for what ROLE'],
      misheard: ['I look fired? who told you', 'TIRED. ...wait are u', 'who told you'],
    },
    {
      text: 'what time is it there', keys: 'time late dark noon',
      honest: ['dark', 'its the middle of the day'],
      bluff: ['stream time', 'my alarm disagrees'],
      misheard: ["what crime? there was no crime. who's asking", 'TIME. TIME', 'there was no crime. whos asking'],
    },
    {
      text: 'can u wave at me', keys: 'wave hi waving hello',
      honest: ["I'm waving. look close", 'I SAW IT'],
      bluff: ['I waved yesterday', 'that was a stretch'],
      misheard: ["can I save? I've never saved in my life", 'WAVE. also call ur bank', 'never saved in his life'],
    },
    {
      text: 'whos ur best friend', keys: 'friend best you chat',
      honest: ['the delivery guy. we never speak', 'thats the best kind'],
      bluff: ['you. all {crowd} of you', 'im crying and im number nine thousand'],
      misheard: ['my best blend? half coffee, half coffee', 'FRIEND. breathe', 'half coffee half coffee'],
    },
    {
      text: 'do u play an instrument', keys: 'instrument triangle guitar play',
      honest: ['triangle. in school. I had one hit', 'a professional'],
      bluff: ['the crowd', 'we are out of tune'],
      misheard: ['do I pay the instruments? no. they volunteer', 'PLAY', 'they volunteer'],
    },
    {
      text: 'can u sing something', keys: 'sing no song la',
      honest: ['no. I like having viewers', 'one song. we will be brave'],
      bluff: ['I only sing sold out shows', 'we are sold out'],
      misheard: ['can you bring something? chips. come at eight', 'I WAS INVITED??', 'come at eight. bring chips'],
    },
    {
      text: 'what are u drinking', keys: 'water coffee drinking',
      honest: ['water. from somewhere', 'from WHERE'],
      bluff: ['success', 'its flat'],
      misheard: ["what am I thinking? nothing. it's great in here", 'im so jealous', 'nothing. its great in here'],
    },
    {
      text: 'do u believe in ghosts', keys: 'ghosts ghost no yes',
      honest: ['only the ones who follow me', 'boo'],
      bluff: ['I met one. boring guy', 'hes standing right there'],
      misheard: ["goats? yes. I've seen one", 'GHOSTS', 'he has seen one'],
    },
    {
      text: 'whats behind u', keys: 'wall behind nothing poster',
      honest: ["a wall. don't look at it", 'now im looking at it'],
      bluff: ['my whole career', 'its a wall'],
      misheard: ['behind me? what is behind me. IS IT STILL THERE', 'the POSTER', 'is it still there'],
    },
    {
      text: 'can u turn the music down', keys: 'music down no lower',
      honest: ['there is no music', 'uh oh'],
      bluff: ["that's my heart", 'skip this one'],
      misheard: ["turn the moose down? I'm not touching the moose", 'MUSIC', 'im not touching the moose'],
    },
    {
      text: 'whats ur wifi password', keys: 'wifi password no',
      honest: ['no', 'worth a try'],
      bluff: ["it's on the router", 'turn the router a little'],
      misheard: ['my passport? expired. great photo though', 'ill take that too', 'great photo though'],
    },
    {
      text: 'cats or dogs', keys: 'cats dogs dog cat',
      honest: ['dogs. a cat would judge me', 'WE judge u'],
      bluff: ["I'm the animal here", 'sit'],
      misheard: ['cats or logs? logs. they stay where you put them', 'im not even mad', 'they stay where you put them'],
    },
    {
      text: 'can u hear me', keys: 'hear yes read no',
      honest: ["I can read you. it's close", 'is it'],
      bluff: ['I can hear your fridge', 'HOW'],
      misheard: ['a bear? in here? NOBODY MOVE', 'HEAR ME', 'nobody move'],
    },
    {
      text: 'how long is the stream today', keys: 'long stream midnight hours',
      honest: ['midnight, or till I cry', 'so 4 pm'],
      bluff: ['forever', 'i have school'],
      misheard: ["how long is a stream? if it's long it's a river", 'geography was not his subject', 'if its long its a river'],
    },
    {
      text: 'what did u eat today', keys: 'eat ate sandwich food',
      honest: ['something in the shape of a sandwich', 'SHAPE??'],
      bluff: ['greens', 'the gum was green'],
      misheard: ['who did I meet today? the mailman. nice guy. big hands', 'EAT', 'nice guy. big hands'],
    },
    {
      text: 'any advice for new streamers', keys: 'advice charge headset yell',
      honest: ['charge the headset', 'im writing this down'],
      bluff: ['be me', 'position filled'],
      misheard: ['any vice? yeah. bread', 'honestly good advice', 'yeah. bread'],
    },
    {
      text: 'is it raining there', keys: 'raining rain sun no',
      honest: ["I'd have to stand up", 'dont strain anything'],
      bluff: ['only inside', 'blink if u need a plumber'],
      misheard: ["is it training? yes. it's leg day. the left one", 'RAINING', 'leg day. the left one'],
    },
    {
      text: 'whats ur biggest fear', keys: 'fear scared nothing updates',
      honest: ['the word updating', 'i have bad news'],
      bluff: ['nothing', 'BOO'],
      misheard: ['my biggest ear? the left. thank you for noticing', 'FEAR. ...it IS big', 'thank you for noticing'],
    },
    {
      text: 'what shoes are those', keys: 'shoes none socks',
      honest: ["none. I'm at home", 'king'],
      bluff: ['running shoes. in case', 'in case of WHAT'],
      misheard: ['what chews? me. same gum since monday', 'throw it OUT', 'same gum since monday'],
    },
    {
      text: 'do u miss school', keys: 'school no lunch yes',
      honest: ['the lunch', 'only the lunch'],
      bluff: ['school misses me', 'they framed the chair'],
      misheard: ['I missed school? WHAT TIME IS IT', 'u are an ADULT', 'what time is it'],
    },
    {
      text: 'whens the game out', keys: 'soon game out done', needs: ['game', 'unready'],
      honest: ['when it stops doing that', 'doing WHAT'],
      bluff: ['soon', 'one soon or two'],
      misheard: ["the game? sunday. we're losing", 'YOUR game', 'sunday. were losing'],
    },
    {
      text: 'is it a mobile game', keys: 'mobile phone no pc', needs: 'game',
      honest: ['it can barely stand on a desk', 'ill take that as a soon'],
      bluff: ['it runs on a toaster', 'it runs LIKE a toaster'],
      misheard: ['a noble game? yes. it has manners', 'MOBILE', 'it has manners'],
    },
    {
      text: 'who does ur graphics', keys: 'graphics claude art', needs: 'game',
      honest: ['Claude. blindfolded', 'it adds up'],
      bluff: ['a guy in Paris', 'the guy in paris says no'],
      misheard: ['my giraffes? they do their own hair', 'GRAPHICS', 'they do their own hair'],
    },
  ],
}

export const DEMANDS: Readonly<Record<Want, readonly AskDef[]>> = {
  gacha: [
    {
      text: 'SPIN', keys: 'spin gacha soon later', needs: 'ball',
      honest: ['after this one thing', 'he said that one thing ago'],
      bluff: ["I'm spinning on the inside", 'spin on the OUTSIDE'],
      misheard: ["thin? thank you. it's the lighting", 'ok hes blushing. SPIN', 'its the lighting'],
    },
    {
      text: 'PUT THE GACHA UP', keys: 'gacha up later soon', // look.md section 13's chat line
      honest: ['one more minute of being good', 'nobody asked for good'],
      bluff: ["it's up. you just can't see it", 'refreshing'],
      misheard: ["the ketchup? it's in the door. where else", 'GACHA UP', 'its in the door'],
    },
    {
      text: 'GAMBA', keys: 'gamba gacha soon later', needs: 'ball',
      honest: ['soon. I can hear him calling', 'ANSWER HIM'],
      bluff: ['I quit. this morning', 'proud of u. three whole hours'],
      misheard: ["grandma? she's good. she says hi", 'hi grandma. GAMBA', 'grandma says hi'],
    },
    {
      text: '@{ch} spin one for me', keys: 'spin one later', needs: 'ball',
      honest: ["if it loses it's your ball", 'its always my ball'],
      bluff: ['I did. you lost', 'wait what'],
      misheard: ['sing one for you? ok. LAAAAAAAA', 'i take it back', 'laaaaaaaa'],
    },
    {
      text: 'one ball. ONE.', keys: 'one ball later no', needs: 'ball',
      honest: ["it's never one", 'growth'],
      bluff: ["one, and then I'm a changed man", 'he changed his bet'],
      misheard: ["one wall? we have four. it's a room", 'ok count the BALLS then', 'we have four. its a room'],
    },
    {
      text: 'the machine misses u', keys: 'machine miss soon later',
      honest: ["I know. I can't look at it", 'LOOK AT IT'],
      bluff: ["it's seeing other people", 'we saw'],
      misheard: ['my cousin misses me? which one. the loud one?', 'im the loud one', 'which one. the loud one'],
    },
    {
      text: 'bet time', keys: 'time bet soon later',
      honest: ["I'm working. look at me, working", 'i dont like it. stop'],
      bluff: ["I don't know that word", 'its on ur search history'],
      misheard: ["bedtime? already? I haven't brushed", 'BET. TIME.', 'i havent brushed'],
    },
  ],

  bet: [
    {
      text: 'BIG BET', keys: 'bet big steady no', needs: 'biggerBet',
      honest: ['Claude has to eat too', 'feed him LATER'],
      bluff: ['big is a feeling', 'feel BIGGER'],
      misheard: ["big debt? yes. I'm working on it", 'close enough', 'big debt. working on it'],
    },
    {
      text: 'MAX BET', keys: 'max bet no later', needs: 'biggerBet',
      honest: ['I looked at my balance. it looked away', 'it knows'],
      bluff: ['max bet is for cowards', 'then BE one'],
      misheard: ['max? hey Max. welcome in', 'im not max', 'hey max. welcome in'],
    },
    {
      text: 'raise the bet', keys: 'raise bet no higher', needs: 'biggerBet',
      honest: ['raise my income first', 'we ARE ur income'],
      bluff: ['it goes up when nobody looks', 'ok nobody look'],
      misheard: ['raise the pet? I did my best. he bites', 'BET. what bites', 'i did my best. he bites'],
    },
    {
      text: 'bigger ball or im leaving', keys: 'bigger ball bet stay', needs: 'biggerBet',
      honest: ['the door is free', 'fine im staying but im mad'],
      bluff: ['the next one. you never saw one like it', '*sits back down*'],
      misheard: ["you're leaving? drive safe. text me when you're home", 'why is he NICE', 'text me when youre home'],
    },
    {
      text: 'thats a baby bet', keys: 'baby bet small', needs: 'biggerBet',
      honest: ["it's my baby and I'm proud", 'it just went 0.2x. say bye'],
      bluff: ["it's a big ball, far away", 'he keeps saying that'],
      misheard: ['a baby vet? too young. who lets him operate', 'BET. BABY BET', 'who lets him operate'],
    },
    {
      text: 'add a zero', keys: 'zero add no more', needs: 'biggerBet',
      honest: ["I'm out of zeros", 'use an o'],
      bluff: ['I did. in front', 'thats 0100'],
      misheard: ['a zero? I have some left over from school', 'at the END of the BET', 'left over from school'],
    },
  ],

  deadwatch: [
    {
      text: '@{Ch} PLAY DEADWATCH', keys: 'deadwatch later soon shoot',
      honest: ['after this prompt. I mean it', 'we have that in writing'],
      bluff: ["I'm saving myself for the finals", 'WHAT finals'],
      misheard: ['play dead? ok. ............ how was that', '10/10. now play deadWATCH', 'how was that'],
    },
    {
      text: 'shoot something', keys: 'shoot minute later soon',
      honest: ['give me one minute', 'one. im counting'],
      bluff: ['I shot my shot years ago', 'and missed'],
      misheard: ['shoot. something? what did you forget', 'no i mean with a GUN', 'what did you forget'],
    },
    {
      text: '@{ch} when Deadwatch', keys: 'deadwatch tonight later soon',
      honest: ['tonight. I promise', 'he pinky promised'],
      bluff: ["it's more of a feeling than a time", 'my watch says NOW'],
      misheard: ['when? 1945, history was my best subject', 'the GAME. not the war', 'history was his best subject'],
    },
    {
      text: 'one match. thats all we ask.', keys: 'match deadwatch one later',
      honest: ['one match, and then I work', 'nobody believes either half'],
      bluff: ["I'd win too fast. bad content", 'try us'],
      misheard: ['a match? what are you burning. ...can I watch', 'this stream if u dont play', 'can i watch'],
    },
    {
      text: 'get the gun out', keys: 'gun soon later out',
      honest: ['I just sat down', 'five hours ago'],
      bluff: ['the gun knows what it did', 'LET IT OUT'],
      misheard: ["get the gum out? of my hair? I've BEEN trying", 'GUN. also how', 'ive been trying'],
    },
    {
      text: 'the zombies miss u', keys: 'zombies miss soon later',
      honest: ['I miss them too. the tall one', 'go to him'],
      bluff: ['they can write', 'with what hands'],
      misheard: ['they missed me? yeah. terrible aim', 'they dont have GUNS', 'terrible aim'],
    },
    {
      text: 'depot. now.', keys: 'depot minutes soon later', needs: 'depot',
      honest: ["two minutes. I'm in the middle of this", 'this is a loading bar'],
      bluff: ["I'm there already. in spirit", 'spirit has no bullets'],
      misheard: ["a teapot? it's on. who wants one", 'DEPOT. ...two sugars', 'its on. who wants one'],
    },
    {
      text: 'less typing more shooting', keys: 'typing shooting later soon',
      honest: ['the typing is the job', 'worst job'],
      bluff: ['I type WITH the trigger finger', 'explains the typos'],
      misheard: ['more shouting? OK. IS THIS GOOD', 'my HEADPHONES', 'is this good'],
    },
    {
      text: 'we want blood @{ch}', keys: 'blood later soon second',
      honest: ["one second. they'll wait", 'true theyre dead'],
      bluff: ["it's ketchup. it was always ketchup", 'MY CHILDHOOD'],
      misheard: ["bread? me too. who's going", 'BLOOD. ...sourdough', 'bread. whos going'],
    },
  ],

  terminal: [
    {
      text: 'show the code', keys: 'code later soon claude', // look.md section 13's chat line
      honest: ["after this. it's not pretty", 'neither are we'],
      bluff: ["it's too powerful", 'it says TODO 40 times'],
      misheard: ["the toad? he's under the desk. he's shy", 'CODE. ...what toad', 'hes shy'],
    },
    {
      text: 'SHOW CLAUDE', keys: 'claude later soon working',
      honest: ["he's working. I'll go get him", 'tell him hi'],
      bluff: ["he's not wearing his hat", 'HE HAS A HAT'],
      misheard: ['show clouds? you have a window, chat', 'we do not', 'you have a window chat'],
    },
    {
      text: 'we want the terminal', keys: 'terminal later soon code',
      honest: ["it's a wall of text", 'i can read. try me'],
      bluff: ["it's resting", 'POKE it'],
      misheard: ["is it terminal? no no. it's just a cough", 'THE terminal. get well tho', 'its just a cough'],
    },
    {
      text: 'back to work {ch}', keys: 'work going later soon',
      honest: ["I'm going, I'm going", 'he is not going'],
      bluff: ['this IS work', 'tell my boss that pls'],
      misheard: ["my back? it doesn't work. it's from sitting", 'same. now go to WORK', 'it doesnt work. its from sitting'],
    },
    {
      text: 'let us see him cook', keys: 'cook claude later soon',
      honest: ['he cooks better when nobody looks', 'we wont look. show it'],
      bluff: ['the kitchen is closed', 'i can smell it'],
      misheard: ["see a book? I have one. it's under the monitor", 'COOK', 'its under the monitor'],
    },
    {
      text: 'code or riot', keys: 'code riot later soon',
      honest: ['in a minute. riot quietly', '*riots quietly*'],
      bluff: ["you wouldn't", 'i have nothing on today'],
      misheard: ['cold? you? then close the window', 'CODE. ...ok it was open', 'then close the window'],
    },
  ],

  roblox: [
    {
      text: 'SHOW THE GAME', keys: 'game later soon ready', needs: 'unready',
      honest: ["it's not ready. neither am I", 'we have seen worse. yesterday'],
      bluff: ["your screens can't handle it", 'im on a fridge'],
      misheard: ['show some shame? look at me. this is it', 'the GAME', 'look at me. this is it'],
    },
    {
      text: 'PLAY UR GAME', keys: 'play game later soon', needs: 'toTest',
      honest: ['after this prompt', 'theres always a prompt'],
      bluff: ['I finished it', 'claude didnt'],
      misheard: ['stay lame? every day', 'PLAY. UR. GAME.', 'stay lame. every day'],
    },
    {
      text: 'we want to see it crash', keys: 'crash soon later play', needs: 'unready',
      honest: ['me too, honestly', 'then press it'],
      bluff: ["it doesn't crash anymore", 'is that a promise or a threat'],
      misheard: ['you want to see cash? so do I', 'CRASH', 'so do i'],
    },
    {
      text: 'test it or i will', keys: 'test testing soon later', needs: 'toTest',
      honest: ["you'd find too much", 'i already did'],
      bluff: ['it passed', 'away?'],
      misheard: ['taste it? mm. needs salt', 'TEST', 'needs salt'],
    },
    {
      text: 'SHOW THE CARS', keys: 'cars car later minute', on: CARS, // stream.md section 15's chat line
      honest: ['cars in a minute', 'WHOSE minute'],
      bluff: ["they're asleep", 'honk'],
      misheard: ['show the scars? ok. this one is from a printer', 'CARS. ...are u ok', 'this one is from a printer'],
    },
    {
      text: 'put the wagon on', keys: 'wagon later soon game', on: ['trailWest'],
      honest: ["it's stuck in the river again", 'thats what we want to see'],
      bluff: ['the oxen are on break', 'they have a union??'],
      misheard: ["put the bacon on? it's ON. can't you smell it", 'WAGON. ...yes', 'its on. cant you smell it'],
    },
    {
      text: 'SHOW THE MOUSE', keys: 'mouse later soon cheese', on: MICE,
      honest: ["he's climbing. soon", 'hes not. u left him there'],
      bluff: ['he wants privacy', 'he has a helmet not a lawyer'],
      misheard: ['show you the house? shoes off. this is the kitchen', 'MOUSE. nice kitchen', 'shoes off'],
    },
    {
      text: 'cheese time @{ch}', keys: 'cheese time later soon', on: MICE,
      honest: ['five minutes. let him rest', 'the mouse or the cheese'],
      bluff: ["I'm on a break from cheese", 'nobody is'],
      misheard: ["she's fine? WHO. WHAT HAPPENED", 'CHEESE. TIME.', 'who. what happened'],
    },
    {
      text: 'roll the cheese', keys: 'roll cheese later soon', on: MICE,
      honest: ['let me finish this sentence', 'u type like a wagon'],
      bluff: ['it rolls better when nobody looks', 'thats how u lose a cheese'],
      misheard: ['roll the knees? ok. ow. OW', 'CHEESE', 'ow. ow'],
    },
  ],

  cam: [
    {
      text: 'TALK TO CHAT', keys: 'talking chat hi hello',
      honest: ["I'm talking. hi. this is it", 'MORE'],
      bluff: ["I've been whispering", 'we heard. it was weird'],
      misheard: ['talk to the cat? he started it', 'CHAT. us', 'he started it'],
    },
    {
      text: 'FACECAM', keys: 'face cam here corner',
      honest: ["it's right there. in the corner", 'BIGGER'],
      bluff: ['your screens are too small', 'im on a projector'],
      misheard: ["face cream? no, that's natural. that's sweat", 'CAM. ...drink water', 'thats natural. thats sweat'],
    },
    {
      text: 'just chatting pls', keys: 'chatting talk later soon',
      honest: ["in five. I'll tell you about my day", 'sitting. it was sitting'],
      bluff: ["we're chatting right now", 'one of us is'],
      misheard: ["shedding? a little. it's that time of year", 'CHATTING', 'its that time of year'],
    },
    {
      text: 'storytime', keys: 'story bus later soon',
      honest: ['I have one and it has a bus in it', 'TELL IT'],
      bluff: ["legally I can't", 'now u HAVE to'],
      misheard: ["storage? third door on the left. don't open it", 'STORY. ...whats in there', 'dont open it'],
    },
    {
      text: 'look at us @{ch}', keys: 'look looking hi see',
      honest: ["I'm looking. you're all letters", 'beautiful letters'],
      bluff: ['I never stopped', 'eye contact is at zero'],
      misheard: ['cook for you? I burnt water once', 'LOOK', 'i burnt water once'],
    },
    {
      text: 'we miss ur face', keys: 'face here miss',
      honest: ["it's down here. it was always here", 'its the size of a stamp'],
      bluff: ["it's in the shop", 'when do u get it back'],
      misheard: ['you missed my vase? WHO BROKE MY VASE', 'FACE. ...it was dave', 'who broke my vase'],
    },
  ],

  anything: [
    {
      text: 'black screen??', keys: 'screen second setting sec',
      honest: ['one sec, setting up', 'he said that 3 secs ago'],
      bluff: ["it's a mood", 'my mood is refund'],
      misheard: ['black? no. milk, two sugars. thank you', 'the SCREEN. ...same tho', 'milk. two sugars. thank you'],
    },
    {
      text: '@{ch} screen', keys: 'screen coming second',
      honest: ["it's coming, it's coming", 'so is christmas'],
      bluff: ['use your imagination', 'mine is also black'],
      misheard: ['scream? okay AAAAAA', 'SCREEEEEN', 'okay aaaaaa'],
    },
    {
      text: 'is it just me or is there nothing', keys: 'nothing second coming you',
      honest: ["it's not you", 'ok good. ok bad'],
      bluff: ["it's very subtle", 'oh i see it. no i dont'],
      misheard: ['there are nuts in it? WHO PUT NUTS IN IT', 'NOTHING. there is NOTHING', 'who put nuts in it'],
    },
    {
      text: 'put something on', keys: 'something second coming choosing',
      honest: ["I'm choosing", 'choose LOUDER'],
      bluff: ["I'm building suspense", 'its built'],
      misheard: ["put something on? I'm wearing a shirt", 'on the STREAM', 'im wearing a shirt'],
    },
    {
      text: 'hello?? anything??', keys: 'hello hi seconds here',
      honest: ['two seconds', 'one. two.'],
      bluff: ['this is the trailer', 'skip'],
      misheard: ["any ring? I'm not ready for that", 'ANYTHING', 'im not ready for that'],
    },
  ],
}

// ---------- what chat makes of an answer ----------

/** Beside the asker, who has a line of their own. */
export const ANSWER_CHAT: Readonly<Record<Exclude<AnswerHow, 'misheard'>, readonly string[]>> = {
  honest: [
    'W', 'hesRight', 'mhm',
    'he answered OOOO', 'ok good answer', 'he sees us', 'my question was better', 'answer mine', 'next question', 'he reads',
    'he picked mine before mine', 'quick one', 'i asked that yesterday', 'good question whoever that was',
    'ok ask him something harder', 'now me', 'im next', 'wow customer service', 'he is so nice today',
    'thats just true', 'cant argue with that', 'an honest man', 'he said it so calmly', 'big if true',
  ],
  bluff: [
    'Copege', 'Clueless', 'excuses', 'mhm sure', 'ok buddy', 'sez u', 'write down that he said that', 'liar',
    'smooth', 'he talked his way out', 'politician answer', 'ok lawyer', 'sure sure sure', 'he almost believes it',
    'say it again slower', 'his nose grew', 'source: him', 'with that face he said it', 'i nearly believed him',
    'the confidence', 'he practiced that one', 'nobody is buying it', 'i am buying it',
  ],
}

/** The misheard one, thrown back at him: {QUOTE} is it, shouted. The first is said every time. */
export const QUOTE_CHAT: readonly string[] = [
  '{QUOTE}',
  '"{quote}" LMAO',
  '"{quote}"',
  '"{quote}" ok',
  'put "{quote}" on a shirt',
  'clip it. "{quote}"',
  'make "{quote}" the title',
  'did he say "{quote}"',
  '"{quote}" live. on the internet',
  'my ringtone: "{quote}"',
  '"{quote}" is my password now',
  'the tts just told my whole family "{quote}"',
  '"{quote}" new emote pls',
  'subbing for "{quote}"',
  'im putting "{quote}" on my cv',
  '"{quote}" and nobody helped him',
  '"{quote}" with his whole chest',
  'tattoo. "{quote}". lower back',
  'today i learned "{quote}"',
  'someone explain "{quote}" to me',
  '"{quote}" LOL he is so sure',
  '"{quote}" my mom liked that one',
  'group chat name: "{quote}"',
  'wrong. but "{quote}" LOL',
  '"{quote}" he said. to {crowd} people',
  '"{quote}" HUH',
  'i choked on my soup. "{quote}"',
  'ok but "{quote}" is art',
  'first sentence of my novel: "{quote}"',
  'mods pin "{quote}"',
  '"{quote}" what did they ASK him',
  'that goes on the fridge. "{quote}"',
  'i wrote down "{quote}" for later',
  'my dog looked up at "{quote}"',
  '"{quote}" end the stream. it wont get better than that',
  'im getting "{quote}" in neon',
  '"{quote}" and chat just accepted it',
  'replay "{quote}" at half speed',
  '"{quote}" he didnt even blink',
  'translate "{quote}" for my grandpa',
  'he heard a question. nobody knows which. "{quote}"',
  '"{quote}" 10 out of 10 no notes',
  'i paused the stream on "{quote}"',
  'my whole class just said "{quote}"',
  '"{quote}" is the kind of thing my uncle says',
  'who had "{quote}" on their bingo card',
  '"{quote}" cut. print it',
  'the guy who asked is reading "{quote}" right now',
]

/** And once more, when he thinks it is over. */
export const STILL_CHAT: readonly string[] = [
  'still thinking about "{quote}"',
  'sorry. "{quote}"',
  'im back. did he really say "{quote}"',
  'told my dad "{quote}". he left the room',
  '"{quote}" just hit me',
  'nobody is talking about "{quote}"??',
  'cant sleep. "{quote}"',
  'anyway. "{quote}"',
  'my brain at 3 am: "{quote}"',
  'i said "{quote}" to the bus driver. he nodded',
  'my grandma says "{quote}" now',
  'my teacher wrote "{quote}" on the board',
  'i whispered "{quote}" to my cat. she left',
  'ok im over it. "{quote}". im not',
  'my boss just asked me what "{quote}" means',
  '"{quote}" came up at dinner',
  'i bought the domain. "{quote}" dot com',
  'somebody already sells the "{quote}" mug',
  'why is "{quote}" stuck in my head',
  'the neighbour shouts "{quote}" now. its spreading',
  'i showed "{quote}" to a friend. he had to sit down',
  'ok one more time. "{quote}"',
  'and then after "{quote}" he just kept going',
  'my sister does the voice. "{quote}"',
  'if i ever get a boat its called "{quote}"',
  'the pizza guy knew "{quote}". HOW',
  '"{quote}" on my birthday cake please',
  'i tried "{quote}" in a job interview',
  'two of us said "{quote}" at the same time at the bakery',
  'my phone finishes it now. "{quote}"',
]

/** Nobody answered, and the asker is fine. */
export const NEVERMIND_CHAT: readonly string[] = [
  'nvm', 'ok nvm', 'i googled it', 'my mom knew', 'it was a dumb question anyway', 'found it', 'ill ask tomorrow',
  'forget i asked', 'chat told me', 'no rush', 'i forgot what i asked', 'ok ill never know',
]

/** He answered in his own words. The asker first. */
export const OWN_WORDS_CHAT: readonly string[] = [
  'he read it',
  'he read my comment holy', // verbatim: research/chat.md, log 12-10 08:05:43
  'HE SAW IT', 'thats me. thats my question', 'he said it with his mouth', 'mom he answered me', 'thats all i wanted',
  'ok wow thank u', 'im never washing this keyboard', 'thats not an answer but ok', 'he talked to ME',
  'type something fast hes reading', 'screenshot that', 'HE READS CHAT', 'i can log off now', 'so he does read',
]

/** A demand met. */
export const DEMAND_MET_CHAT: readonly string[] = [
  'W', 'hesRight', 'OOOO', 'EZ', 'finally', 'he listened', 'chat runs this stream', 'we did that', 'that was me',
  'ask for something bigger', 'ok now a pony', 'HE DID IT', 'power', 'i felt that one', 'good boy',
]
