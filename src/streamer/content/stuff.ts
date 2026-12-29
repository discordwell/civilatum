// What he can buy for the stream: a thing comes by itself, on trial, does what it does, and he keeps it or he does not. Its
// name on the till slip and its price, and what chat says of it. The drawings are senses/stuff, the rules sim/systems/stuff.
//
// {said} and {SAID} in a line are the bird's words, which only the page knows (sim/systems/stuff/bird.ts).

/** Of two horses the second walks this long behind the first, and so on (senses/stuff/walk.ts). */
export const HORSE_GAP_SEC = 1.15

/** In the order they are first offered. The horse comes early: it is what one saves for. */
export const STUFF_IDS = ['parrot', 'hat', 'violin', 'gong', 'fish', 'horse', 'sign', 'lamp', 'cardboard', 'fog'] as const
export type StuffId = (typeof STUFF_IDS)[number]

export interface Good {
  /** As a till prints it. */
  name: string
  price: number
  /** Chat when it comes, when he keeps it, and when he lets it go. */
  came: readonly string[]
  kept: readonly string[]
  gone: readonly string[]
}

export const GOODS: Record<StuffId, Good> = {
  parrot: {
    name: 'PARROT',
    price: 3_500,
    came: ['BIRD', 'is that a bird', 'THERES A BIRD ON HIM', 'nobody move', 'whose bird is that', 'why is it looking at him like that', 'it lives there now'],
    kept: ['HE KEPT THE BIRD', 'W BIRD', 'the bird is staying', 'he will never finish a sentence again', 'best money he ever spent', 'BIRD BIRD BIRD', 'does the bird take questions'],
    gone: ['the bird called him cheap', 'LMAO CHEAP', 'he lost the bird', 'even the bird left', 'come back bird', 'the bird has standards'],
  },
  hat: {
    name: 'PROPELLER HAT',
    price: 5_000,
    came: ['the hat', 'does it spin', 'IT SPINS', 'who let him have a hat', 'he looks 8', 'nice hat grandpa', 'propeller OOOO', 'it goes faster when we type'],
    kept: ['HAT', 'W HAT', 'type faster make it spin', 'the hat stays ON', 'he is one of us now', 'ok who is holding him down'],
    gone: ['the hat flew off', 'he had one good thing', 'bald', 'the hat didnt like the stream', 'bye hat'],
  },
  violin: {
    name: 'VERY SMALL VIOLIN',
    price: 6_500,
    came: ['is that a cricket', 'why is he in a suit', 'there is a cricket in a suit', 'whats the cricket for', 'he brought an instrument', 'the smallest violin LMAO'],
    kept: ['HE HIRED THE CRICKET', 'full time cricket', 'does the cricket get paid', 'W CRICKET', 'now lose something', 'play freebird'],
    gone: ['the cricket has other gigs', 'he took the violin with him', 'its so quiet now', 'cricket noises. no wait', 'he left in the middle of a song'],
  },
  fish: {
    name: 'GOLDFISH',
    price: 8_000,
    came: ['FISH', 'thats a fish', 'its looking at the game', 'HE IS WATCHING THE STREAM', 'hi fish', 'he looks worried', 'the fish saw that'],
    kept: ['FISH FISH FISH', 'W FISH', 'he has a viewer who never leaves', 'whats his name', 'name him steve', 'the fish is a mod now'],
    gone: ['he took his castle and left', 'the fish forgot why he came', 'he will not remember this', 'rip fish (alive)', 'bye steve'],
  },
  gong: {
    name: 'GONG',
    price: 10_000,
    came: ['is that a gong', 'why is it so small', 'dont hit it', 'HIT IT', 'who is the little hammer', 'this is a terrible idea', 'oh no'],
    kept: ['HE BOUGHT A GONG', 'my neighbors are going to love this', 'W GONG', 'ok who has a thousand dollars', 'volume warning', 'donate. donate now'],
    gone: ['finally', 'my ears say thank you', 'the hammer looks sad', 'coward', 'it was just getting good'],
  },
  sign: {
    name: 'NEON SIGN',
    price: 12_000,
    came: ['OH he has a SIGN', 'big time streamer', 'neon OOOO', 'wow it says his name', 'it buzzes', 'is it used', 'one letter is flickering'],
    kept: ['W SIGN', 'he can read his own name', 'real streamer now', 'that letter is not going to make it', 'no refunds on that sign'],
    gone: ['they took his name back', 'who is he now', 'lights out', 'the sign got a better offer'],
  },
  fog: {
    name: 'FOG MACHINE',
    price: 14_000,
    came: ['what is that box', 'is it smoking', 'FOG MACHINE', 'the drama', 'is this a concert', 'its looking at me', 'who gave him a fog machine'],
    kept: ['HE KEPT THE FOG', 'open the inbox. do it', 'every email is an event now', 'W FOG', 'i cant breathe and im at home'],
    gone: ['the fog has left the building', 'no more drama', 'who opened a window', 'it left without any fog. rude'],
  },
  cardboard: {
    name: 'CARDBOARD YOU',
    price: 17_000,
    came: ['theres two of him', 'which one is he', 'the left one', 'why does he look better', 'hes so quiet today', 'finally some acting', 'he hasnt blinked'],
    kept: ['so what did he buy', 'he bought something? i didnt see it', 'he looks well rested', 'did he get a haircut'],
    gone: ['did something change', 'he looks thicker', 'wait there were two??', 'i liked the calm one'],
  },
  lamp: {
    name: 'LAVA LAMP',
    price: 20_000,
    came: ['lamp', 'ooooh', 'look at it go', 'i forgot what we were doing', 'move ur head we cant see the lamp', 'the purple one is my favorite', 'LAMP'],
    kept: ['W LAMP', 'keep the lamp on tonight', 'i will stay for the lamp', 'lamp stream when', 'dont turn it off when u sleep'],
    gone: ['what were we watching', 'the LAMP', 'bring it back', 'i was watching that', 'ok i have to go to work i guess'],
  },
  horse: {
    name: 'VERY SMALL HORSE',
    price: 60_000,
    came: ['horse', 'HORSE', 'horse.', 'its a horse', 'very small horse'],
    kept: ['horse', 'HORSE', 'horse horse horse', 'he bought the horse', 'the best sixty thousand dollars i have ever seen'],
    gone: ['horse', 'come back horse', 'the horse left. the horse', 'horse...'],
  },
}

/** The bird has said his last two words. */
export const BIRD_CHAT: readonly string[] = [
  '{SAID}', '{SAID} LMAO', 'the bird said {said}', '{said}. thank u bird', 'LET THE BIRD TALK', 'bird gets it', 'clip the bird',
  'who taught it that', 'you taught it that', 'the bird does him better than him', 'bird for mod', 'ok now both of you',
  'he has a bird that agrees with him', 'the bird has better comedic timing', '{SAID} {SAID} {SAID}', 'its catching up',
  'i only listen to the bird', 'bird tts when', 'the bird is in his ear', 'say it again bird',
  '{said} indeed', '{said}. noted', 'the bird agrees', 'he said it so the bird said it', 'stereo', 'nobody asked the bird', 'i asked the bird',
  'bird has a point', '{SAID} is a good name for a band', 'my cat just looked at the speakers', 'my own parrot answered it', 'it even has his voice',
  'it does the voice better', 'the bird is fluent in him', 'put that on a shirt. {said}', '{said}, the bird explained',
  'this is the only podcast i need', 'it heard {said} and went with it', 'two streamers for the price of none', 'how is it louder than him',
  'the bird is paraphrasing', 'ok bird calm down', '{said}? BIRD PLEASE', 'why does it sound more convinced than he does', 'translation: {said}',
  'the bird said the important part', 'he cant even finish a', 'i cant tell which one said it', 'now i have {said} in my head',
  'it only does the last two words like my ex', 'every sentence has a sequel', 'wait let the bird finish', 'he talks for the bird now',
  'the bird needs its own channel', '{SAID}. ok we heard him the first time', 'that bird would survive in politics',
  'honest question does it get paid per word', 'it nodded after', 'what a team', 'the bird closed that sentence for him', 'it leaned in for that one',
  'bird caption of the day: {said}', 'at least somebody listens to him', 'tell the bird good job', 'i would follow the bird',
]
/** Something went wrong, and the bird remembered what he had said about that. */
export const BIRD_OLD_CHAT: readonly string[] = [
  'NOT NOW BIRD', 'THE BIRD REMEMBERS', 'he did say that', '{SAID} LMAOOO', 'THE TIMING', 'bird 1 streamer 0', 'it waited for this',
  'it has been holding that all day', 'the bird keeps receipts', 'who needs a clip channel', 'betrayed by a bird', '{said} huh',
  'that bird is a witness', 'he trained his own hater', 'LMAO the bird was there',
  'it kept that one warm', 'IT WAITED', 'perfect bird no notes', 'he taught it everything it needs', 'exhibit a: {said}',
  'who said {said}. who said that', 'the bird brought receipts', 'that aged like milk and the bird knows it', 'somebody clip the bird not him',
  'his face when the bird said it', 'i forgot he said that. the bird didnt', 'BIRD WHY', 'BIRD YES', 'it could have said anything',
  'of all the things to remember', 'cant fire a bird', 'the bird is the villain of this stream', '{SAID}. said the bird. smiling',
  'and that is why you dont talk near a bird', 'it practiced that', 'the bird has a list', 'never say anything near that bird', 'that was personal',
  'quoted by poultry', 'it looked right at him', 'he paid money for this', 'he bought that. with money', 'it was quiet for ten minutes just for that',
  'remember when he said {said}. the bird does', 'its not even gloating. ok it is', 'the silence after that was beautiful',
  'the bird woke up and chose that', 'HE DID SAY {SAID}', 'that bird will write a book', '10 out of 10 delivery', 'somebody check on him',
  'he cant even be mad at a bird', 'its a very good impression',
]

/** What chat says when each does what it is for. */
export const STUFF_CHAT = {
  /** Interest over eighty: the hat takes him with it. And down again. */
  liftOff: ['HE IS TAKING OFF', 'hold his feet', 'WHOS HOLDING THE DESK', 'his chair is still there', 'KEEP TYPING', 'higher', 'do not stop typing he will fall', 'NASA', 'mom he is flying', 'air traffic control',
    'his feet left the pedals', 'is he touching the floor', 'THE HAT IS WINNING', 'hat 1 gravity 0', 'somebody tie him to the chair',
    'we did this. with typing', 'he is a balloon now', 'the ceiling the CEILING', 'wave to us from up there', 'is this in the terms of service',
    'he can see his house from there', 'i didnt know we could do that', 'KEEP HIM UP THERE', 'his headset cable is the only thing holding him',
    'new record i think', 'he gets taller when we like him', 'the propeller is not decorative', 'the desk looks so small from there',
    'hes going to need a bigger ceiling', 'helicopter parent', 'hover streamer', 'his landlord is going to ask about the ceiling',
    'how is he so calm up there', 'one of you is typing too fast', 'type slower his mom is watching',
  ],
  landed: ['and hes down', 'we stopped typing', 'soft landing. no', 'the desk caught him', 'gravity diff',
    'back to work', 'who stopped typing', 'it was nice while it lasted', 'his knees', 'the chair said hello', 'that was one of you. stop slacking',
    'he came down so sad', 'the hat is out of breath', 'ok now back up', '10 for the landing', 'we have to do better chat',
    'he left his stomach up there', 'i heard that landing', 'stream is 5 cm shorter now', 'return to sender',
  ],
  violin: ['play it again', 'sad cricket noises', 'the cricket saw everything', 'its for you {ch}', 'im crying (from laughing)', 'he even closed his eyes', 'the cricket works harder than him', 'who is cutting onions', 'smallest concert in the world', 'he is good tho',
    'tiny man big feelings', 'he plays that every time and im still sad', 'the cricket is on salary for this', 'how did he know',
    'he was ready before it happened', 'sir this is a stream', 'he only knows the one song', 'its giving titanic', 'i feel worse and better',
    'he wiped a tear. the CRICKET', 'someone hold my hand', 'he never plays when it goes well', 'that bow is one hair',
    'the acoustics on his shoulder are great', 'it is very small but it is live music', 'i want this at my funeral',
    'he looked at him first and then played', 'at least one of them is a professional', 'sound on for this', 'now i miss somebody i never met',
    'he rehearses when the camera is off', 'you can tell he studied', 'even the ants are crying', 'world class. knee high', 'the suit makes it worse',
    'he has no idea what happened he just felt it', 'violin sponsored by his decisions', 'that solo was longer than the round',
    'my therapist plays the same song',
  ],
  violinLong: ['HE IS STILL PLAYING', 'the FULL VERSION', 'theres a second verse', 'everyone take ur hat off', 'he prepared this', 'standing ovation for the cricket', 'let him finish',
    'he is on his knees now', 'he brought sheet music', 'there are movements to this', 'he turned the page', 'it has a chorus',
    'this is a whole funeral', 'the bow is smoking', 'he is taking requests', 'i went to make tea and he is still playing',
    'he hired himself an encore', 'nobody clap between the movements', 'he did not blink once', 'somebody lost something big in there',
    'is there an intermission',
  ],
  fishHides: ['the fish knows', 'even the fish is hiding', 'THE FISH LEFT', 'fish is smarter than him', 'he left the fish alone with them', 'all i see is two eyes',
    'he went in without a word', 'fish.exe has left', 'door closed. lights off', 'he has a castle for a reason', 'the fish read the script',
    'every man for himself huh', 'he didnt even say good luck', 'the fish pays rent in that castle', 'smartest one in the room is in a bowl',
    'he saw one zombie and moved out', 'someone draw him a tiny blanket', 'he is watching through the window', 'brave little guy. no',
    'ten bucks he doesnt come back out', 'he does that with my mother in law too', 'the fish has seen this episode', 'even the bubbles stopped',
  ],
  fishOut: ['its over the fish came out', 'the fish checked first', 'fish says its safe', 'welcome back fish',
    'one eye first. smart', 'he checked twice', 'all clear says the fish', 'he acts like he was never in there', 'did we win he asks',
    'the fish forgot what it was about', 'good morning coward', 'he is doing a lap for it', 'he came out for the money', 'who opened the castle',
  ],
  fishJumps: ['THE FISH JUMPED', 'FISH POG', 'he has never been this happy', 'catch him', 'did u see the fish', 'the fish wants half',
    'WATER EVERYWHERE', 'he left the bowl for a second', 'olympic fish', 'that fish has a better vertical than me', 'he did a flip',
    'good thing the bowl was still there', 'the keyboard is wet now', 'the biggest fan in the building', 'he cant even clap so he does that',
    'again. again fish', 'somebody lower the net', 'he jumps for you and you never jump for him', 'he believed in him the whole time',
    'splash damage', 'tiny splash huge heart',
  ],
  gong: ['my ears', 'i have a headache. again', 'who did that', 'my dog left', 'that hammer lives for this', 'worth every dollar', 'the neighbors',
    'there goes the baby', 'my fillings', 'i was wearing headphones', 'i am wearing headphones', 'the whole street knows now',
    'the hammer has been waiting all day', 'look at his little arm', 'he hits it like it owes him money', 'that is one way to say thank you',
    'somebody downstairs is knocking', 'dinner is ready i guess', 'the desk moved', 'even the machine looked over', 'money has a sound and its this',
    'i felt that in my chair', 'that was for the back row', 'the coffee has rings in it', 'a thousand dollars for one note', 'best note in music',
    'i can see the sound', 'my upstairs neighbor started dancing', 'do not wake the claude', 'the claudes flinched', 'i donated so you can hear me',
    'its still going', 'the ringing is free', 'one of these days the window goes', 'he almost fell off his own gong', 'tiny hammer big feelings',
    'thats what being rich sounds like', 'my grandpa stood up and saluted', 'that echo has an echo', 'now i cant hear chat',
    'whoever paid for that i know where you live', 'i put it as my ringtone', 'somewhere a monk is confused', 'fight starts now apparently',
    'he rang it like a champion', 'the donation was silent the thank you was not', 'it hits different at midnight', 'worth the noise complaint',
    'round two', 'i dropped my sandwich',
  ],
  /** Somebody pays to hear it. The {n} is a sum. */
  signOut: ['another one', 'ur sign', '{SAID}??', 'it says {said} now', 'who is {said}', 'hi {said}', 'good morning {said}', '{said} is live', 'the {said} era', 'welcome to the {said} channel', 'he should fix that', 'dont fix it',
    'there goes another letter', '{said}. sounds about right', 'is {said} your real name', 'i subscribed to {said}', 'somebody call an electrician',
    'i like {said} more', 'it was a long name anyway', 'the sign is editing him', '{SAID} LIVE. ok', 'my favorite streamer {said}',
    'it buzzed and then it said {said}', 'does {said} do birthdays', 'who let {said} have a sign', 'from the makers of {said}',
    'that letter had enough', 'the sign is telling the truth now', 'one day it will just be a stick', 'typing {said} in the search bar now',
    '{said} fans rise up',
  ],
  fog: ['WHAT AN ENTRANCE', 'the DRAMA', 'i cant see anything', 'who is it', 'its so foggy in here', 'cough', 'LADIES AND GENTLEMEN',
    'where did the stream go', 'is something on fire', 'i can hear him but i cant see him', 'he paid for this weather', 'london',
    'it smells like a school dance', 'somebody is making an entrance', 'all of that and its the same guy', 'the budget', 'wind machine next please',
    'ok now walk out of it', 'i thought my screen was dirty', 'he hits that button himself i swear', 'who ordered soup',
    'my dad ran in to check the toaster', 'this is how wrestlers do taxes', 'im coughing at home', 'there is somebody in there', 'drum roll please',
    'and it is. the same as yesterday', 'is this the final boss', 'the smoke is unionized',
  ],
  fogMail: ['ALL THAT FOR AN EMAIL', 'ladies and gentlemen. his inbox', 'the email has entrance music', 'is the mail wearing a cape',
    'spam with stage effects', 'the most dramatic inbox on the internet', 'presenting. an invoice', 'all rise for the newsletter',
    'one new message. EVERYBODY DOWN', 'his emails come out of a volcano', 'the subject line better be good',
    'that is a lot of fog for one attachment', 'he opens mail like a magician', 'and in this corner. unread',
  ],
  fogCough: ['the fog machine is not impressed', 'pfft', 'even the fog is over this game', 'it coughed at him', 'the machine said meh',
    'not worth the fog', 'it saved its breath', 'the machine has standards', 'two puffs. thats a no', 'it did half a sigh', 'budget entrance',
    'it looked at the game and said nah', 'that was a cough of disappointment', 'sad little cloud', 'even machines get bored',
  ],
  /** The one of cardboard holds his place. Nobody notices. */
  cardboard: ['he is so focused today', 'finally some calm gameplay', 'great listener', 'he looks good today', 'no notes', 'he never interrupts', 'best stream in weeks', 'i love when he looks at the camera like that', 'he gets it', 'very professional', 'he hasnt yelled in a minute im worried and happy', 'eye contact king', 'he is really thinking about it',
    'he hasnt sworn once today', 'such a good posture', 'that is a man at peace', 'he found his inner calm', 'he is letting the game speak',
    'finally somebody who doesnt interrupt chat', 'the smile never leaves. inspiring', 'he is a little flat today', 'his skin looks amazing',
    'no bathroom break in minutes. legend', 'i asked him something and he just smiled. so kind', 'you can tell he slept', 'he is so present',
    'i feel seen', 'its the lighting', 'he listened to my whole story', 'this is my favorite version of him', 'he does look a bit pale from the side',
    '10 minutes no complaints. growth', 'has he always been this handsome', 'he isnt even reading chat. so mysterious', 'what a pro. not one blink',
  ],
  cardboardFalls: ['wait', 'WAIT', 'HE FELL OVER', 'is he flat', 'THAT WAS CARDBOARD??', 'how long', 'HOW LONG WAS THAT', 'i told him about my divorce', 'i donated to that', 'put the other one back',
    'i thought he fainted', 'WE TALKED TO A BOX', 'i told it my secrets', 'he had better takes though', 'THE BACK OF HIS HEAD SAYS THIS SIDE UP',
    'i gave it five dollars', 'i knew it. i did not know it', 'the box had more charisma', 'so who was moderating', 'i was in love with that one',
    'no wonder he was so polite', 'it agreed with everything i said', 'i am embarrassed for all of us', 'nobody say anything to the others',
    'somebody catch him. oh', 'my best conversation this week was with a box', 'bring back the quiet one', 'it was the best he ever played',
  ],
  lampNight: ['i watched the lamp all night', 'the lamp did 9 hours straight', 'the lamp raided somebody', 'lamp stream was better', 'you missed it at 4am the blobs touched', 'the lamp has better hours than him', 'morning. did the lamp eat', 'i subbed for the lamp',
    'the lamp was live all night and nobody swore', 'i fell asleep to the lamp and woke up to the lamp', '3am lamp chat hits different',
    'the lamp has regulars now', 'we named all the blobs', 'the big blob is called gerald', 'at 5am it was just me and the lamp',
    'the lamp never asked for a sub and got 40', 'why is he here is the lamp ok', 'lamp mods did great last night',
    'it had more viewers than my whole channel', 'somebody proposed in lamp chat', 'the lamp doesnt do ads. just saying',
    '9 hours and it never got stuck on a boss', 'i have not moved since midnight',
  ],
  lamp: ['ooh', 'the lamp', 'look', 'shh', 'its doing it', 'i forgot what stream this is', 'he is looking at it too',
    'its hypnotizing him', 'one blob went up. one came down', 'that is a good blob', 'he is gone. the lamp has him', 'we lost him', 'there it goes',
    'quiet the lamp is on', 'i could watch this for an hour', 'i have watched this for an hour', 'the blobs are kissing', 'what was the question',
    'everyone look left', 'breathe in. blob. breathe out', 'he forgot he is live', 'do not wake him',
  ],
  /** He has everything, and another horse comes. */
  herdCame: ['another horse', 'ANOTHER ONE', 'horses', 'he has a guy for horses', 'they walk in a line', 'is this one smaller', 'theres a second one behind it', 'how many of them are there', 'it brought a friend', 'the first one looks proud', 'who is breeding these'],
  herdKept: ['HORSES', 'horse horse', 'its a herd now', 'he bought the SAME HORSE again', 'one more and its a parade', 'they match', 'financial advice: horse', 'this is where the sub money goes', 'every horse costs twice as much and he KEEPS GOING', 'legally that is a farm', 'the horses are unionizing'],
} as const satisfies Record<string, readonly string[]>
