// Owner: neighbors. The nine doors of your building, curated from the writers' draft neighbors.final.json, and the
// three regulars at the end (REGULARS), from the writers' draft street.final.json.
// All fiction. Each neighbour has six pitches worth 3, 2, 1, 0, -1 and -2 friendship; the bio hints at which is which.
// A 'money' answer to a demand costs a flat NEIGHBOR_TUNING.demandMoney ($40), so dollar figures in demands say $40.
import type { NeighborDef, RegularDef } from './types'

export const BUILDING_NAME = 'The Halcyon at Fogbottom'
/** Your own door. The neighbours call you 'the humming one'. */
export const PLAYER_UNIT = '4E'

/** Blurbs for the accounts you open yourself (main, alt, burner), for the compute panel. */
export const SELF_ACCOUNT_BLURBS: string[] = [
  "MAIN: real name, real card, real billing address. 4,112 chats titled 'quick question.'",
  'ALT: your college email. Profile pic is you holding a fish. The agents respect the fish.',
  "BURNER: you+claude3@, in the cat's name. Per internal guidance, the cat is a distinct individual.",
]

export const NEIGHBORS: NeighborDef[] = [
  {
    id: 'marjorie',
    name: 'Marjorie Whitlock-Hale',
    unit: '1A',
    archetype: "Tenants' Association President",
    bio: "Tenants' Association president, unopposed for 19 years. Treats every doorbell as a meeting. Owns a gavel. Has used it on a raccoon.",
    doorKnock: [
      'This is irregular. Visitors sign the clipboard.',
      "Is this a quorum? It's one person. That is not a quorum.",
      'The chair recognizes... 4E. The humming one. Go.',
    ],
    difficulty: 3,
    pitches: [
      { id: 'marjorie-motion', text: 'Madam President, I move that this household open one (1) Claude account.', response: "Is there a second? ...I'll second it myself. Irregular. But I am moved.", friendship: 3 },
      { id: 'marjorie-treasurer', text: "I'll serve as association treasurer. Nobody else will.", response: 'Our last treasurer fled to Delaware. You start Monday.', friendship: 2 },
      { id: 'marjorie-agenda', text: 'Could we add this under new business at the next meeting?', response: 'Item 7(c). Between the dumpster fence and the dumpster fence, part two.', friendship: 1 },
      { id: 'marjorie-modern', text: "It'd make the board look very modern.", response: 'The board looks fine. The board is me.', friendship: 0 },
      { id: 'marjorie-minutes', text: 'It can take the meeting minutes for you!', response: 'No one takes my minutes. I take the minutes. In cursive.', friendship: -1 },
      { id: 'marjorie-skip', text: 'Can we skip the formalities, just this once?', response: 'Out of order. Strike that from the record. Strike you from the record.', friendship: -2 },
    ],
    favor: { ask: "Sit through the emergency tenants' meeting about 'the humming from 4E.'", seconds: 25, doneLine: 'Two hours. You voted to investigate yourself. Motion carried.' },
    agreeLine: 'The motion carries, one to nothing. The account is so ordered.',
    refuseLine: 'Motion fails for lack of a second. You may appeal at the quarterly meeting. In March.',
    laterDemands: [
      {
        text: 'I filed a noise complaint about 4E. Your AI closed it, citing our Code of Conduct. We have no Code of Conduct.',
        options: [
          { text: 'Join the new Code of Conduct committee', effect: 'time' },
          { text: 'Let the closure stand', effect: 'friendship' },
          { text: 'Deny everything', effect: 'loseAccount' },
        ],
      },
      {
        text: "The board has questions about a charge labeled 'tokens.' Special session, Thursday, 7 PM. Bring receipts.",
        options: [
          { text: 'Attend the special session', effect: 'time' },
          { text: "Pay the 'review fee' she just invented", effect: 'money' },
          { text: 'Send regrets', effect: 'friendship' },
        ],
      },
      {
        text: "Annual dues for 'AI members' are $40. I created the category this morning.",
        options: [
          { text: 'Pay the dues', effect: 'money' },
          { text: 'Move to table it', effect: 'friendship' },
        ],
      },
    ],
  },
  {
    id: 'walter',
    name: 'Walter Ambrose',
    unit: '2C',
    archetype: 'Retired Freight Dispatcher, Lonely',
    bio: 'Retired freight dispatcher, 41 years. An HO-scale railroad fills his living room. Last visitor: the census taker. He talks.',
    doorKnock: [
      'Oh! A visitor! Come in. Mind the 4:15 to Hollins Junction.',
      "You're not the census. Shame. She was very thorough.",
      'Is it Tuesday already? Nobody comes Tuesday. Come in, come in.',
    ],
    difficulty: 2,
    pitches: [
      { id: 'walter-signal', text: 'Is that a working signal tower on your layout?', response: "WORKING? Sit. Sit down. We'll be here a while. Account? Sure. After.", friendship: 3 },
      { id: 'walter-tea', text: "I'll stay for tea. I have no meetings today. Allegedly.", response: "Tea! The kettle runs on a timetable. You'll see.", friendship: 2 },
      { id: 'walter-railroads', text: 'My game has railroads. Era-appropriate ones.', response: "What gauge? ...You don't know the gauge. That's all right. We'll get you there.", friendship: 1 },
      { id: 'walter-form', text: "There's a quick online form. Estimated burden: five minutes.", response: 'Five minutes online is forty with me. Pull up a chair.', friendship: 0 },
      { id: 'walter-digitize', text: 'Claude could digitize your whole timetable collection.', response: "Digitize? They're paper. Paper is how you know it's a timetable.", friendship: -1 },
      { id: 'walter-rush', text: "I'll be quick. I've got a lot going on right now.", response: "Everyone does. That's what my son says. Monthly. On the phone.", friendship: -2 },
    ],
    favor: { ask: 'Help carry a six-foot papier-mache mountain up from his storage unit. Mind the paint.', seconds: 25, doneLine: 'Mountain installed. The 4:15 now has a tunnel. He thanked you twice.' },
    agreeLine: 'Of course. Write it down slowly for me. And come back Tuesday. The 4:15 runs.',
    refuseLine: "Oh, I don't do computers. But stay for the 4:15. It's nearly time.",
    laterDemands: [
      {
        text: 'The computer keeps asking if it should proceed. Proceed where? Come look.',
        options: [
          { text: 'Go downstairs and look', effect: 'time' },
          { text: "Tell him to type 'no'", effect: 'friendship' },
        ],
      },
      {
        text: "A man named Claude charged my card $40. I don't know any Claudes. Explain it over tea. Long tea.",
        options: [
          { text: 'Explain it over long tea', effect: 'time' },
          { text: 'Mail him a check', effect: 'money' },
        ],
      },
      {
        text: "My son visited. Saw the account. Says I'm being scammed. Am I being scammed?",
        options: [
          { text: 'Meet the son', effect: 'time' },
          { text: 'Close the account', effect: 'loseAccount' },
          { text: "Say 'no,' nervously", effect: 'friendship' },
        ],
      },
    ],
  },
  {
    id: 'bea',
    name: 'Bea Halvorsen',
    unit: '3B',
    archetype: 'Dog Parent (Dog Decides)',
    bio: 'Freelance illustrator. Shares 3B with a corgi named Scope Creep, who makes all household decisions. Do not ignore the dog.',
    doorKnock: [
      "Scope Creep, who is it? Is it a friend? Oh. It's the humming one.",
      'Two barks means come in. One means leave. That was one and a half.',
      "Sorry, she's in a mood. Ask her, not me.",
    ],
    difficulty: 1,
    pitches: [
      { id: 'bea-dog', text: "(to the dog) Ma'am. I'd like to present a proposal.", response: 'Scope Creep sits. She has never sat for anyone. Bea gasps.', friendship: 3 },
      { id: 'bea-biscuit', text: "I brought a peanut butter biscuit. It's not for you.", response: 'Scope Creep has joined your side. Bea is outvoted.', friendship: 2 },
      { id: 'bea-invoices', text: "It can chase the clients who haven't paid your invoices.", response: "Oh, that's real. Three clients owe me $4,000. But it's her call.", friendship: 1 },
      { id: 'bea-knight', text: 'It can make 800 pictures of your dog as a knight.', response: 'As an illustrator: ew. As a dog mom: what kind of knight?', friendship: 0 },
      { id: 'bea-walks', text: "I'll walk her every morning for a month!", response: "She hates walks. She's a corgi. She prefers to be carried.", friendship: -1 },
      { id: 'bea-art', text: 'It can do all your drawing for you. No more work!', response: "I'm going to let Scope Creep handle this one. She bites.", friendship: -2 },
    ],
    favor: { ask: "Carry Scope Creep down four flights for her 'walk.' She weighs 31 pounds.", seconds: 18, doneLine: 'She sniffed one tree, then demanded to go home. Mission accomplished.' },
    agreeLine: "Two barks! That's a yes. She's management. I just sign things.",
    refuseLine: 'She growled. Sorry. Her decision is final.',
    laterDemands: [
      {
        text: "Your bot called Scope Creep a Pembroke. She's a Cardigan. She's not eating.",
        options: [
          { text: 'Bring an apology biscuit', effect: 'money' },
          { text: 'Hand-correct its memory file', effect: 'time' },
        ],
      },
      {
        text: "Someone used my account at 3 AM to ask 'can my boss see my commit timestamps.' Was it you?",
        options: [
          { text: 'Confess, buy her a coffee', effect: 'money' },
          { text: 'Deny it, badly', effect: 'friendship' },
        ],
      },
      {
        text: "Scope Creep ate the card the account is on. You're paying the reissue fee.",
        options: [
          { text: 'Pay the fee', effect: 'money' },
          { text: 'Let the account lapse', effect: 'loseAccount' },
        ],
      },
    ],
  },
  {
    id: 'renata',
    name: 'Renata Oyelaran',
    unit: '4D',
    archetype: 'Night-Shift ICU Nurse',
    bio: 'ICU nurse, nights. Sleeps 9 to 4 behind blackout foil. Shares a wall with your agents. Rewards brevity. Penalizes everything else.',
    doorKnock: [
      'Is someone dying? No? Then why are you knocking.',
      "(through door) It's 2 PM. That's my 3 AM.",
      'You have twelve seconds. Eleven.',
    ],
    difficulty: 2,
    pitches: [
      { id: 'renata-short', text: "Account. One minute. Coffee's on your mat.", response: '...That was efficient. Fine. Hand me the phone.', friendship: 3 },
      { id: 'renata-earplugs', text: 'I brought you the good earplugs. The foam ones. A case.', response: 'The 33-decibel ones. You understand me. Continue.', friendship: 2 },
      { id: 'renata-later', text: 'Should I come back at a better time?', response: 'Yes. 7:15 PM, ambulance bay, with a coffee. Or now. Briefly.', friendship: 1 },
      { id: 'renata-rack', text: "I'll stop running the server rack against our shared wall.", response: "THAT's the humming? Do that first. Then we'll talk.", friendship: 0 },
      { id: 'renata-urgent', text: "It's urgent! My work is literally getting hacked right now!", response: 'Urgent is a pulse ox of 82. You are a pulse ox of 99. Goodbye.', friendship: -1 },
      { id: 'renata-backstory', text: "So, some background: I'm building a strategy game, and the agents...", response: '(The door closes. Deadbolt. Snoring within four seconds.)', friendship: -2 },
    ],
    favor: { ask: 'Pick up her dry-cleaned scrubs before 6 PM. Ticket #0447. Do not wake her to ask.', seconds: 14, doneLine: "Scrubs hung on her doorknob. She texted 'k'. Highest honor available." },
    agreeLine: "Fine. It's open. If it pings me before 4, I will find your router.",
    refuseLine: "No. Knock again and I'm charting you as 'non-compliant.'",
    laterDemands: [
      {
        text: "Your agent emailed my charge nurse a 'proactive retro' at 4 AM. Unprompted. Explain.",
        options: [
          { text: 'Bake an apology tray for night shift', effect: 'money' },
          { text: 'Write the explanation yourself', effect: 'time' },
        ],
      },
      {
        text: "Card got charged twice while I slept. I don't have time to fight a bank. You do.",
        options: [
          { text: 'Spend your lunch on hold with the bank', effect: 'time' },
          { text: 'Just pay her back', effect: 'money' },
          { text: 'Let her cancel it', effect: 'loseAccount' },
        ],
      },
      {
        text: "The rack is humming again. In my dreams it says 'Should I proceed?'",
        options: [
          { text: 'Throttle to two agents tonight', effect: 'time' },
          { text: 'Buy her a white-noise machine', effect: 'money' },
          { text: "Tell her it's the fridge", effect: 'friendship' },
        ],
      },
    ],
  },
  {
    id: 'tanner',
    name: 'Tanner Brisbee',
    unit: '5C',
    archetype: 'Crypto Day Trader',
    bio: "Day-trades from a gaming chair under a ring light. Owns 40% of a coin named after a frog. Allergic to anything stable. Says 'ser.'",
    doorKnock: [
      "Make it quick, ser, I'm in a position.",
      "Bro, I'm down 60% today. This better be bullish.",
      'Is that a hoodie or a vest? Either way, respect.',
    ],
    difficulty: 1,
    pitches: [
      { id: 'tanner-tokens', text: 'It literally runs on tokens.', response: 'You had me at tokens. Where do I sign, ser.', friendship: 3 },
      { id: 'tanner-airdrop', text: 'Get in early. Every account now is a future airdrop. Probably.', response: "'Probably' is my favorite word. Say less.", friendship: 2 },
      { id: 'tanner-frog', text: "Diversify. You're very overexposed to frog.", response: "...Okay, that's fair. Frog's been rough.", friendship: 1 },
      { id: 'tanner-charts', text: 'Your agent can watch the charts while you sleep.', response: 'Bro. The charts ARE my sleep.', friendship: 0 },
      { id: 'tanner-zero', text: 'It could explain why the frog coin went to zero.', response: "It didn't go to zero. It's consolidating. Bye.", friendship: -1 },
      { id: 'tanner-stable', text: "It's a stable, predictable monthly subscription.", response: 'Stable? Predictable? Get out of my house.', friendship: -2 },
    ],
    favor: { ask: 'Hold his phone and yell if the frog coin moves while he showers.', seconds: 15, doneLine: 'It dipped 3%. You screamed. He screamed. Nothing happened. Bonding.' },
    agreeLine: "Aping in. If this moons, I'm naming a coin after you, ser.",
    refuseLine: "Nah, ser. I don't do subscriptions. I do conviction.",
    laterDemands: [
      {
        text: 'Ser, my agent wrote a 40-page whitepaper for the frog. Unprompted. Is that a feature?',
        options: [
          { text: "Cover his 'printing costs'", effect: 'money' },
          { text: 'Read all 40 pages with him', effect: 'time' },
        ],
      },
      {
        text: "I asked for a trading bot. It said 'not financial advice' 90 times. Refund?",
        options: [
          { text: 'Refund him the month', effect: 'money' },
          { text: 'Let him rage-cancel', effect: 'loseAccount' },
        ],
      },
      {
        text: 'Bro, come be my chat on stream. I have four viewers. Three are bots.',
        options: [
          { text: "Spam 'LFG' for an hour", effect: 'time' },
          { text: 'Leave him on read', effect: 'friendship' },
        ],
      },
    ],
  },
  {
    id: 'dana',
    name: 'Dana Whitcombe',
    unit: '5E',
    archetype: 'Parent of Twin Three-Year-Olds',
    bio: 'Parent of twin three-year-olds, Juniper and Moose. Last slept through the night under a previous administration. Will trade for one hour.',
    doorKnock: [
      '(screaming in background) Hi! Sorry! Hi! Moose, NO. Hi!',
      'Are you here to help, or to want something? Be honest.',
      "Shh. They're asleep. Both. At once. Use sign language.",
    ],
    difficulty: 1,
    pitches: [
      { id: 'dana-babysit', text: "I'll watch the twins for one hour. You go do literally anything.", response: "One hour. I'm going to sit in my car. In silence. Yes. Yes.", friendship: 3 },
      { id: 'dana-stories', text: 'Claude can write a brand-new bedtime story every single night.', response: "About a moose who goes to bed? On the first try? I'd sign a mortgage.", friendship: 2 },
      { id: 'dana-pouches', text: 'I brought fruit pouches. The good flavor.', response: "Mango-carrot. You've done recon. Okay. I'm listening.", friendship: 1 },
      { id: 'dana-naptime', text: 'I can come back after naptime.', response: "There is no 'after naptime.' There is only 'during.'", friendship: 0 },
      { id: 'dana-overview', text: 'May I come in and give a brief overview? Slides are optional.', response: 'Inside is a crime scene made of yogurt. No slides. No you.', friendship: -1 },
      { id: 'dana-noise', text: 'Also, could you keep it down? I take a lot of calls.', response: 'Could I. Keep it. DOWN. Moose, go hug the neighbor.', friendship: -2 },
    ],
    favor: { ask: "Take Moose to the lobby to 'look at the mailboxes' for 15 minutes. He will try to eat one.", seconds: 15, doneLine: 'Moose returned, mostly. He ate no mailboxes. He licked several.' },
    agreeLine: "Fine. Whatever. Here's my phone. Moose already did the CAPTCHA.",
    refuseLine: 'I cannot take on one more thing. You are one more thing.',
    laterDemands: [
      {
        text: 'The twins found the account. They prompted it 4,000 times. It made them a moose game.',
        options: [
          { text: 'Pay the overage', effect: 'money' },
          { text: 'Play the moose game with them', effect: 'time' },
          { text: 'Close the account', effect: 'loseAccount' },
        ],
      },
      {
        text: 'You owe me two more hours of babysitting. I have it in writing. Moose wrote it.',
        options: [
          { text: 'Babysit', effect: 'time' },
          { text: 'Pay for an actual sitter', effect: 'money' },
        ],
      },
      {
        text: "Why am I paying for a plan called 'Max'? I'm not max anything. I'm minimum.",
        options: [
          { text: 'Cover it', effect: 'money' },
          { text: 'Explain plan tiers while being climbed', effect: 'time' },
          { text: 'Downgrade her without asking', effect: 'friendship' },
        ],
      },
    ],
  },
  {
    id: 'redacted',
    name: '[REDACTED]',
    unit: '6B',
    archetype: 'Privacy Maximalist, Name Withheld',
    bio: "Calls himself 'the occupant.' Pays rent by money order. Mail slot lined with foil. Will not open the door. Will talk.",
    doorKnock: [
      '(through door) I see you on three cameras. Two are mine.',
      "(through door) Speak. Don't say my name. You don't know my name.",
      '(through door) Leave the package. Oh. You ARE the package.',
    ],
    difficulty: 3,
    pitches: [
      { id: 'redacted-alias', text: 'Use any name you want. Alias, burner email, whatever.', response: "Name: 'Account Holder.' First name Account. Acceptable.", friendship: 3 },
      { id: 'redacted-cash', text: "I'll pay the bill in cash. Monthly. Unmarked envelope. Under your mat.", response: 'Unmarked? ...Unmarked. Okay. Keep talking.', friendship: 2 },
      { id: 'redacted-private', text: 'My repo is private. Nobody can see the commit timestamps.', response: 'Private is a start. One commit account? Amateur. But keep talking.', friendship: 1 },
      { id: 'redacted-neighbor', text: "It's just me, your neighbor from 4E.", response: 'That is exactly what a neighbor from 4E would say.', friendship: 0 },
      { id: 'redacted-policy', text: "It's totally safe. They have a privacy policy.", response: 'A privacy policy is a confession in advance.', friendship: -1 },
      { id: 'redacted-treasury', text: "I'm a senior official at the Department of the Treasury.", response: '(A second deadbolt. Then a third. There were only two.)', friendship: -2 },
    ],
    favor: { ask: "Mail his letter from a post office three ZIP codes away. Pay cash. Don't read it.", seconds: 24, doneLine: "Mailed, three ZIPs over. The clerk asked your name. You said 'Account.'" },
    agreeLine: "Account created. Holder: 'Account Holder.' If anyone asks, this was a dream.",
    refuseLine: "Negative. You have the face of someone who cc's people.",
    laterDemands: [
      {
        text: "Your agent put my alias in a public commit message. I'm moving. Or you are.",
        options: [
          { text: 'Scrub the git history all night', effect: 'time' },
          { text: "Pay his 'relocation consult'", effect: 'money' },
          { text: 'Let him go dark', effect: 'loseAccount' },
        ],
      },
      {
        text: 'Envelope was light. $40 light. I counted twice. In the dark.',
        options: [
          { text: 'Top up the envelope', effect: 'money' },
          { text: 'Argue through the door', effect: 'friendship' },
        ],
      },
      {
        text: "Prove you're not a fed. Three questions. Through the door.",
        options: [
          { text: 'Answer carefully', effect: 'time' },
          { text: 'Lie, unconvincingly', effect: 'friendship' },
          { text: 'Admit it', effect: 'loseAccount' },
        ],
      },
    ],
  },
  {
    id: 'dale',
    name: 'Dale Forsythe',
    unit: '7B',
    archetype: 'Fellow Fed (Different Agency)',
    bio: "Mid-level at the Office of Form Harmonization. Fourteen years of perfect ethics training. Has seen you on the news. Pretending he hasn't.",
    doorKnock: [
      "Oh. Hi. I didn't see anything. I don't watch the news. What news.",
      'Am I allowed to open this door? Is there a form for this?',
      "Is this a work thing? Should I be recording? I'm not recording.",
    ],
    difficulty: 3,
    pitches: [
      { id: 'dale-memo', text: 'I drafted a one-page memo saying this is personal use. Signed.', response: 'Signed? Dated? Initialed? ...I trust you completely.', friendship: 3 },
      { id: 'dale-form', text: 'It can fill out your quarterly Form 88-Q. All 31 pages.', response: 'The 88-Q? I would give you my car.', friendship: 2 },
      { id: 'dale-afterhours', text: "It's 6:01 PM. We're both off the clock.", response: "6:01. Not 5:59. That's... defensible.", friendship: 1 },
      { id: 'dale-procurement', text: 'Your agency should be using this anyway.', response: 'Procurement says 2031. Optimistically.', friendship: 0 },
      { id: 'dale-secret', text: 'Nobody will ever know.', response: "Everybody always knows. That's the whole government.", friendship: -1 },
      { id: 'dale-natsec', text: 'Technically, this helps national security? Kind of?', response: 'Do not say that sentence near my door.', friendship: -2 },
    ],
    favor: { ask: 'Help Dale carry 11 boxes of printed emails to storage. He prints his emails.', seconds: 16, doneLine: "Box 7 said 'REPLY-ALL INCIDENT, 2019.' You didn't ask. He didn't tell." },
    agreeLine: "Okay. But I'm noting this in my personal log. I have a personal log.",
    refuseLine: "I can't. I'd have to disclose it. Then disclose the disclosure.",
    laterDemands: [
      {
        text: "A reporter asked if I 'know the CIO.' I said 'which one.' Was that good?",
        options: [
          { text: 'Coach him for next time', effect: 'time' },
          { text: 'Have him close it, to be safe', effect: 'loseAccount' },
        ],
      },
      {
        text: "My card says 'CLAUDE.AI'. Our ethics office flags 'AI' as a keyword. Help.",
        options: [
          { text: 'Write him a three-page memo', effect: 'time' },
          { text: "Tell him 'AI' means 'Accrued Interest'", effect: 'friendship' },
        ],
      },
      {
        text: "Annual disclosure. Is your account a 'gift'? A 'liability'? A 'friendship'?",
        options: [
          { text: 'Pay for his tax guy', effect: 'money' },
          { text: 'Sit with him through all 19 pages', effect: 'time' },
        ],
      },
    ],
  },
  {
    id: 'kip',
    name: 'Kip Andersen-Ruiz',
    unit: '8C',
    archetype: 'Rival Vibe-Coder',
    bio: "Vibe-coding 'Conquestly,' a rival 4X game, with 14 agents. 2,000 GitHub stars; brings it up. His agents ask permission for everything.",
    doorKnock: [
      "Oh. You. How's your little empire game? Mine has naval combat.",
      "Let me guess. Rate-limited. Welcome to the club. I'm the club.",
      "Can't talk. One of my agents is writing a manifesto.",
    ],
    difficulty: 2,
    pitches: [
      { id: 'kip-claudemd', text: "I'll trade you my CLAUDE.md. It stops them asking 'Should I proceed?'", response: 'No way. Send it. Wait, account first. No. Send it.', friendship: 3 },
      { id: 'kip-issue', text: "I'll star Conquestly and open a NICE issue.", response: 'A nice issue? Do you know what I get in issues?', friendship: 2 },
      { id: 'kip-flatter', text: 'Conquestly is why I started vibe-coding.', response: "Obviously. It's why everyone started. Go on.", friendship: 1 },
      { id: 'kip-desperate', text: "Please. I'm desperate. I'm on my last account.", response: "We're all on our last account. That's what a building is.", friendship: 0 },
      { id: 'kip-share', text: "Let's share one account. Joint custody.", response: "I don't share tokens. Not since the incident.", friendship: -1 },
      { id: 'kip-ambitious', text: 'Honestly, Civilatum is just more ambitious than Conquestly.', response: "'Ambitious' is what they say about games that don't ship. Off my mat.", friendship: -2 },
    ],
    favor: { ask: "Babysit Kip's terminal while he gets a matcha. Type 'yes' if it asks.", seconds: 14, doneLine: "It asked 'Should I proceed?' 31 times. You are now a co-author." },
    agreeLine: 'Fine. But your commit graph better not get greener than mine.',
    refuseLine: "Hard pass. I'm not funding my competitor's token budget.",
    laterDemands: [
      {
        text: "Your agent opened a PR on Conquestly titled 'fix: everything.' It's good. I hate it.",
        options: [
          { text: 'Review it with him for an hour', effect: 'time' },
          { text: 'Close it without comment', effect: 'friendship' },
        ],
      },
      {
        text: "I need that account back. I'm rate-limited and I have a demo for nine people.",
        options: [
          { text: 'Give it back', effect: 'loseAccount' },
          { text: 'Rent him an hour of your cloud', effect: 'money' },
        ],
      },
      {
        text: 'Conquestly launches Friday. Post about it from your main. Yes, the one reporters read.',
        options: [
          { text: 'Post it from a burner instead', effect: 'time' },
          { text: 'Pay for a promoted post', effect: 'money' },
          { text: 'Decline', effect: 'friendship' },
        ],
      },
    ],
  },
]

/**
 * (user, 2026-11-28) "There's a little world for you to explore, not a big world." The three regulars: neighbours in
 * every rule (pitches, friendship, the favour, an account you pay for, later demands), found at their spot instead of
 * behind a door. `at` is that spot (sim/world.ts). Curated from the writers' draft street.final.json ("regulars"):
 * top of the building down.
 */
export const REGULARS: RegularDef[] = [
  {
    id: 'mina',
    name: 'Mina Kessler-Ashby',
    unit: 'Roof',
    at: 'roof/chess',
    shares: { what: 'tomatoes', hunger: 15, line: "(Two tomatoes from the planters.) Eat. You've been playing hungry." },
    archetype: 'Retired Cryptographer, Speed Chess',
    bio: 'Broke codes 38 years for an office with no name. Lives here; no door says where. Talks business only across the board, clock running.',
    doorKnock: [
      "Sit or step aside. You're in the pigeons' light.",
      'Five minutes a side. You look like a two-minute player.',
      "Ah. The bureau with the breach. Sit. I won't gloat. Much.",
    ],
    difficulty: 3,
    pitches: [
      { id: 'mina-clock', text: "(You hit the clock.) Your move. Let's talk accounts.", response: "(Her knight's out before you sit.) Finally. Talk fast.", friendship: 3 },
      { id: 'mina-cipher', text: 'I wrote my request in a cipher. Just for you.', response: '(Nine seconds.) Shift of three. Adorable. Go on.', friendship: 2 },
      { id: 'mina-seed', text: 'I brought birdseed for the pigeons.', response: 'That gray one carried messages before your bureau had wifi. Sit.', friendship: 1 },
      { id: 'mina-past', text: 'So what did you do before you retired?', response: '(She moves a bishop.) Paperwork. Next question.', friendship: 0 },
      { id: 'mina-military', text: "Don't worry. It uses military-grade encryption.", response: "I've met military-grade. I graded it. C-minus, generously.", friendship: -1 },
      { id: 'mina-easy', text: "Quick game first? I'll go easy on you.", response: 'Easy. (She stops the clock.) A man said that to me in 1974. He emigrated.', friendship: -2 },
    ],
    favor: { ask: "Carry 38 years of her 'crossword drafts' down to the shredding truck. Don't read them.", seconds: 25, doneLine: "Nine boxes shredded. One fell open. They really were crosswords. Somehow that's worse." },
    agreeLine: "Done. The password is forty characters. I'll say it once. Also, mate in two.",
    refuseLine: "No. I've seen your bureau's passwords. Everyone has.",
    laterDemands: [
      {
        text: 'Your agent explained public-key encryption to me. 900 words. A padlock emoji. To me.',
        options: [
          { text: 'Hear her rebuttal, with diagrams', effect: 'time' },
          { text: 'Tell her it meant well', effect: 'friendship' },
          { text: 'Let her delete it', effect: 'loseAccount' },
        ],
      },
      {
        text: "My account sent an alert: 'new login from your bureau.' Your bureau. Explain. Slowly.",
        options: [
          { text: 'Explain it over three games of blitz', effect: 'time' },
          { text: 'Buy her a hardware security key', effect: 'money' },
        ],
      },
      {
        text: "The pigeons won't eat the cheap seed anymore. Someone's been feeding them better. You.",
        options: [
          { text: 'Buy the good seed, $40 a sack', effect: 'money' },
          { text: "Deny it to the pigeons' faces", effect: 'friendship' },
        ],
      },
    ],
  },
  {
    id: 'pax',
    name: 'Pax Hollingsworth',
    unit: 'Lobby',
    at: 'lobby/couch',
    shares: { what: 'a slice of pizza', hunger: 25, line: 'Slice of pizza? Left over from a pitch. They passed. The pizza stayed.' },
    archetype: 'Stealth Founder, Year Four',
    bio: "Four years in stealth on the lobby couch. Not a tenant; the wifi's free. Eleven pivots, zero customers, one NDA nobody's asked to sign.",
    doorKnock: [
      "(half-closes the laptop) Coffee chat? No coffee. It's a lobby. Still counts.",
      "Can't say what I'm building. Ask me anyway. Please.",
      "You look like a design partner. Sit. Don't look at the screen.",
    ],
    difficulty: 2,
    pitches: [
      { id: 'pax-nda', text: 'Before you say anything: is there an NDA I should sign?', response: '(Out comes the NDA.) Four years. Initial every page.', friendship: 3 },
      { id: 'pax-customer', text: "I'll be your first customer. Of whatever it is.", response: "'Of whatever it is.' Our clearest positioning yet.", friendship: 2 },
      { id: 'pax-stickers', text: 'Respect the laptop. Every sticker looks like a story.', response: 'Every sticker is a pivot. That one was dog DNA. So was that one.', friendship: 1 },
      { id: 'pax-ainative', text: 'An account makes you AI-native. Investors love AI-native.', response: "AI-native was pivot six. We're post-AI now. Don't tell anyone.", friendship: 0 },
      { id: 'pax-launch', text: 'Have you thought about just... launching?', response: "Launching is how you find out. We'd rather not.", friendship: -1 },
      { id: 'pax-weekend', text: 'Claude could build your whole product in a weekend.', response: "Then what were the last four years? Don't answer. Leave.", friendship: -2 },
    ],
    favor: { ask: "Pose as 'the board' on his investor call. Camera on. Nod at the slides.", seconds: 20, doneLine: "Pivot twelve passed unanimously. You're on the board now. It meets on this couch, Fridays." },
    agreeLine: "Done. Company card. You're our first expense that isn't an extension cord.",
    refuseLine: "Can't. An account is a signal. Signals leak. Leaks end stealth.",
    laterDemands: [
      {
        text: "Your agent read my repo and explained what my company does. I didn't know. Now we pivot.",
        options: [
          { text: 'Workshop pivot thirteen on the couch', effect: 'time' },
          { text: 'Buy the new domain', effect: 'money' },
          { text: 'Let him burn the account', effect: 'loseAccount' },
        ],
      },
      {
        text: "Investors want traction. You're my only user. I need you to be more user. On camera.",
        options: [
          { text: 'Film a testimonial in the lobby', effect: 'time' },
          { text: "Prepay $40 for a product that doesn't exist", effect: 'money' },
          { text: "Say you're 'between products'", effect: 'friendship' },
        ],
      },
      {
        text: 'Due diligence found the account. Their lawyers want to know who you are. Honestly, so do I.',
        options: [
          { text: "Do the 'quick chat' with three lawyers", effect: 'time' },
          { text: 'Pay for six minutes of his lawyer', effect: 'money' },
          { text: 'Close it before the audit', effect: 'loseAccount' },
        ],
      },
    ],
  },
  {
    id: 'gus',
    name: 'Gus Ferraby',
    unit: 'Bodega',
    at: 'street/bodega',
    shares: { what: 'a day-old burrito', hunger: 40, line: "(A burrito through the window.) Yesterday's. Still beats delivered." },
    archetype: 'Bodega Owner, Seen Everything',
    bio: 'Thirty-one years behind this window. Runs every tab in pencil, in one book. Respects one thing: a regular who settles up.',
    doorKnock: [
      "What'll it be. Don't say 'just looking.' It's a window.",
      '4E. The 3 AM pizza. Everybody knows. Pickles knows.',
      "Saw you on the news. I've seen worse. Not much worse.",
    ],
    difficulty: 2,
    pitches: [
      { id: 'gus-tab', text: "First, I'm settling my tab. All of it. Cash.", response: '(He erases a whole page.) Now you can ask.', friendship: 3 },
      { id: 'gus-walked', text: 'One burrito, please. In person. I walked here.', response: 'In person. (To the cat.) Pickles, we got a live one.', friendship: 2 },
      { id: 'gus-pickles', text: 'Is that Mr. Pickles? There are posters about him in my building.', response: "He's not lost. He moved. Gave two weeks' notice. To me.", friendship: 1 },
      { id: 'gus-inventory', text: 'It could run your inventory. Orders, stock, everything.', response: "Inventory is me, a pencil and Pickles. We're fully staffed.", friendship: 0 },
      { id: 'gus-future', text: 'Get ahead of it. Every shop will have one soon.', response: 'The future comes in every day. Uses the bathroom. Never buys anything.', friendship: -1 },
      { id: 'gus-delivery', text: 'Honestly, I usually get your burritos delivered.', response: 'Ten dollars to skip one flight of stairs. (Window closes.)', friendship: -2 },
    ],
    favor: { ask: 'Mind the window while he checks the walk-in. Do not sell the cat.', seconds: 22, doneLine: 'Sold: one lime, two coffees, a charger. Offers for Pickles: three. Accepted: none.' },
    agreeLine: "Fine. I'll open it. Going in the book under 'favors.' It's a big book.",
    refuseLine: "No. I've seen how this ends. I've seen how everything ends.",
    laterDemands: [
      {
        text: 'I asked it to do inventory. It counted Pickles as stock. Now he wants equity.',
        options: [
          { text: 'Recount the stockroom with him', effect: 'time' },
          { text: 'Say the cat is technically merchandise', effect: 'friendship' },
        ],
      },
      {
        text: 'That account charged my card $40. I wrote it on your tab. In pen.',
        options: [
          { text: 'Settle the tab', effect: 'money' },
          { text: 'Ask to run a tab on the tab', effect: 'friendship' },
        ],
      },
      {
        text: "Your bot emailed a delivery app about a 'strategic partnership.' Their guy is here. In a lanyard.",
        options: [
          { text: 'Sit in on the partnership meeting', effect: 'time' },
          { text: 'Buy the guy a burrito and walk him out', effect: 'money' },
          { text: 'Let him pull the plug', effect: 'loseAccount' },
        ],
      },
    ],
  },
]

/** Everyone who can open an account for you: the nine doors, then the regulars. */
export const PEOPLE: NeighborDef[] = [...NEIGHBORS, ...REGULARS]
