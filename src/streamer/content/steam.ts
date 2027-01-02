// What is written in the shop where he puts his game: the slop the check finds, what people write about it, and what else sells there. The shop is Steam and says so in
// words; its mark, its colours and how it is laid out are our own (the owner, 2026-12-15: "We can make our own fake logos."). Nobody in it is real.

/** One of them: whether the thumb is up, for how many hours, and what is written. No wisdom, nobody is touched, nobody explains why the game is good. */
export interface Review { who: string; hours: number; says: string; down?: true }

/** The first is from the player's mom, and has the page to itself. (the lead, 2026-12-31) "my kid made this. i press W and he goes": anybody may be the player, and nobody here calls the player a he or a son. The mouse is a he. */
export const MOM: Review = { who: 'mom', hours: 0.1, says: 'my kid made this. i press W and he goes' }

/** In the order in which they come: the first ones can be read, and of the last ones one sees that there are many. */
export const REVIEWS: readonly Review[] = [
  { who: 'plain_tuesday', hours: 412, says: 'it’s ok' },
  { who: 'half_a_sofa', hours: 0.3, says: 'refunded it. bought it again. i don’t want to talk about it' },
  { who: 'KnudsenJr', hours: 61.7, says: 'there is an ox' },
  { who: 'gary', hours: 3.4, says: 'my boss told me to try it. he is standing behind me' },
  { who: 'pointer_only', hours: 0.4, says: 'it says mouse game. my mouse does nothing', down: true },
  { who: 'dr_wessel', hours: 301.2, says: 'as a vet: no. as a person: yes' },
  { who: 'soup_at_night', hours: 19.2, says: 'i fell off and a hen saw it' },
  { who: 'ninety9', hours: 99.9, says: 'at 100 hours i have to tell my wife' },
  { who: 'Tomaszek', hours: 0.2, says: 'runs on my fridge' },
  { who: 'overnight_bus', hours: 83, says: 'played it on a train. missed belgium' },
  { who: 'mrs_pallas', hours: 133.5, says: 'my cat watches it. my cat has notes' },
  { who: 'busy_right_now', hours: 5.1, says: 'my wife asked what i’m doing. i said work' },
  { who: 'okaybutwhy', hours: 0.4, says: 'why is this good' },
  { who: 'wheyland', hours: 7.7, says: 'lactose intolerant. worth it' },
  { who: 'LootLarry', hours: 2.2, says: 'looked for the battle pass for an hour. there isn’t one', down: true },
  { who: 'slowlane', hours: 380, says: 'still at the first bend. it’s a good bend' },
  { who: 'trap_salesman', hours: 88.8, says: 'i have a mouse in my kitchen. he is not this good' },
  { who: 'hello_its_ute', hours: 24, says: 'first review i ever wrote. hi' },
  { who: 'flat_3b', hours: 11.1, says: 'landlord came about the noise. he is on the couch now. it’s his turn' },
  { who: 'eyecontact', hours: 40, says: 'he looked at me when i stopped. i’m not stopping again' },
  { who: 'pillowtalk', hours: 1, says: 'i was going to go to sleep' },
  { who: 'room_104', hours: 1.2, says: 'installed it on the school printer' },
  { who: 'tape_measure', hours: 31, says: 'it’s called big cheese. i measured it. it isn’t' },
  { who: 'kitkatkarin', hours: 71.2, says: 'i named him kevin. he doesn’t know' },
  { who: 'hedgetrimmer', hours: 58.8, says: 'the grass is nicer than mine. i have told mine' },
  { who: 'stairs_guy', hours: 150.3, says: 'i can’t do stairs any more without leaning' },
  { who: 'plant_two', hours: 47.5, says: 'i work in a cheese factory. we don’t talk about it there' },
  { who: 'dad_of_ben', hours: 26, says: 'bought it for my kids. they can have it when i’m done' },
  { who: 'agendapoint4', hours: 14.6, says: 'writing this in a meeting. i am the one presenting' },
  { who: 'bathtime', hours: 8, says: 'dropped it in the bath. still going' },
  { who: 'upright', hours: 3, says: 'he has better posture than me' },
  { who: 'first_bend', hours: 1.5, says: 'the tutorial is one key. i failed it' },
  { who: 'justchecking', hours: 4.2, says: 'opened it to see if it works. it’s dark outside now' },
  { who: 'bigfeather', hours: 9.9, says: 'raced a hen. the hen won' },
  { who: 'wrongcart', hours: 0.1, says: 'wrong game. keeping it' },
  { who: 'scoutbadge', hours: 2, says: 'finally a mouse with a helmet. safety first' },
  { who: 'deli_counter', hours: 19, says: 'asked for cheese at the shop. the woman just nodded' },
  { who: 'dragonfan88', hours: 0.6, says: 'no dragon', down: true },
  { who: 'oxwatch', hours: 2.9, says: 'the ox looked at me first' },
  { who: 'mute_me', hours: 22.2, says: 'muted it for a call. the call was worse' },
  { who: 'gary’s boss', hours: 3.4, says: 'gary is slow' },
]

/** The last one, who takes his time; and what he makes of it. */
export const BORED: Review & { edited: string } = { who: 'mr_nothing', hours: 2114.6, says: 'it gets boring', edited: 'it doesn’t', down: true }

/** The very last one, when it is all over: he has looked at it too. */
export const GREG: Review = { who: 'greg (ox)', hours: 0.1, says: 'there is a mouse' }

/** What the check calls what it finds: each a file. The last one is no slop (greg). `more`: what the list runs through afterwards, too fast to read. */
export const SLOP = {
  first: ['flamingo', 'flamingo', 'cone', 'cube_final', 'cube_final_2', 'sign_about_signs', 'ramp (vape)', 'duck', 'duck', 'duck'],
  more: ['flamingo', 'flamingo', 'flamingo', 'rock', 'rock_with_face', 'cone', 'cone', 'cone', 'cone (big)', 'cone (sad)', 'cloud_v3', 'New Folder', 'New Folder (2)', 'loop', 'loop_old', 'bathtub', 'untitled', 'untitled', 'untitled_2', 'arrow', 'arrow_to_arrow', 'shark', 'tree', 'tree', 'TREE'],
  greg: 'greg (ox)',
  /** What stands under him when it stops. */
  after: ['flamingo', 'untitled_3', 'duck'],
  /** Every one of them (the sheet, 2026-12-31). */
  found: 14212,
} as const

/** What its bar says while it stands at 97, every other second something else: one knows that. */
export const LEFT = ['1 second left', '4 minutes left', '1 second left', '2 days left', '1 second left', '1 second left'] as const
/** The builds before this one, and how long ago he was sure of each. */
export const OLD_BUILDS = [
  ['big_cheese_final_FINAL_v6.zip', '2 min ago'], ['big_cheese_final_FINAL_v5.zip', '4 min ago'], ['big_cheese_final_final_v4.zip', '7 min ago'], ['big_cheese_final_v3.zip', '11 min ago'], ['big_cheese_final.zip', '16 min ago'], ['big_cheese.zip', '23 min ago'],
] as const
export const NEW_BUILD = 'big_cheese_final_FINAL_v7.zip'

/** What sells best, once his is out. Two of them he knows. */
export const BEST_SELLERS = ['Big Cheese', 'Deadwatch', 'Gacha Gamblor', 'Lawn 4', 'Pallet Jack Simulator', 'Deadwatch: The Hat', 'Tax Knight', 'Lawn 3', 'Goblin Notary', 'Two Boats'] as const
