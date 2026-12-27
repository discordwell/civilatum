# Civilatum: game design and build contract

This repository holds two browser parody games, Civilatum and Streamer Mode. Each is a game of its own, on its own page
at its own address: Civilatum at `discordwell.com/civilatum/`, Streamer Mode at `discordwell.com/streamer/`. This page
has how the two are kept apart, and Civilatum's design. Streamer Mode's design, its controls and what it does with the
player's microphone and camera are in `docs/STREAMER.md`.

## Two games, two pages

(user, 2026-12-20) "I had originally wanted civilatum and Streamer Mode to be under a single brand, because they're in
the same repo and share a lot of DNA, but in retrospect I think each should be its own thing!" This replaced the front
screen that offered both games; it is gone, and neither game links to the other.

- Each game has its own page at the repository's root, with its own title, description, link preview and loading
  screen: Civilatum's is `index.html`, which starts `src/main.tsx`; Streamer Mode's is `streamer.html`, which starts
  `src/streamer/main.tsx`. Each game's static files are in its own folder: `public/civilatum/` (the preview image) and
  `public/streamer/` (the preview image, and the face tracker's model under `streamer/face/`).
- A build is one game (`vite.config.ts`). `pnpm build` and `pnpm build:civilatum` build Civilatum, and
  `pnpm build:streamer` builds Streamer Mode. A build starts from its game's page alone, so the other game's code is
  not in it; it writes that page out as `dist/index.html` and copies only that game's `public/` folder. Nothing in a
  built page reads `?game=`. `pnpm build` stays Civilatum's because `scripts/deploy.sh` on `main` runs it.
  `scripts/smoke-page.mjs` serves a build under its subpath, opens it in headless Chrome and fails on any failed
  request or error.
- The dev server holds both: `?game=streamer` serves Streamer Mode's page, and any other address Civilatum's. Each
  game reads its own parameters from there (`?seed=`, `?fixture=`, `?only=`).
- The games share only modules that start nothing when imported: the 1440x900 Stage (`src/ui/kit/`), the typing rules
  (`src/ui/typing/model.ts`), parts of `src/ui/audio/` (the synth, the sounds and the music), and the dice
  (`src/sim/rng.ts`). Civilatum's `src/ui/store.ts`, `src/ui/audio/index.ts`, `src/ui/shell/` and `src/ui/screens/`
  start Civilatum when imported, so Streamer Mode never imports them. `src/streamer/ui/imports.test.ts` follows every
  import from `src/streamer` and fails on a chain that reaches one.
- Each game keeps its saves and settings in the visitor's `localStorage` under its own prefix: `civilatum/` and
  `streamer/`.

## Civilatum

Civilatum is a browser parody game. You play an unnamed, fictional Treasury CIO working from home. A Treasury bureau is
being hacked. You are vibe-coding a hex strategy game called Civilatum with a fleet of Claude agents. **Score: how few
in-game days it takes to ship Civilatum 1.0 without getting fired.**

### Who you are

(user, 2026-12-22) "So I actually think for Civilatum the player is more just like a bureaucrat. Like even if their title is
CIO The vibe is like corporate experience. ... this is a game kind of feeling like Office Space, rather than, say, Succession."
So your boss is a middle manager with a boss of her own, HR fires you on a call with slides, and Congress and the press are
things that happen to the bureau. The game never explains any of it.

Everything in the game is fiction. No real person is named or depicted. Product names that may appear: Claude, Claude
Code, GitHub, AWS. No logos, no Treasury seal.

### Feel

Hype, not horror. Halfway between the frenzy of a Five Nights game and a pure incremental. Two laptops, one pair
of eyes. Every second you spend on one screen, the other is getting worse. Numbers go up, popups celebrate, the
internet gets snarkier. The player should be laughing and slightly panicking.

The verb of the game is **typing**: you mash the keyboard to write prompts on the home laptop and replies on the
work laptop (each keystroke fills several characters of a canned text). Everything else is one click or one key.
Or you type the words themselves, and the whole game runs slower to match (see "Type mode").

### The loop

- A day runs in real time: 2 in-game minutes per real second. It starts at 9:00 AM. Work hours end at 5:00 PM.
  Bedtime starts at 6:00 PM and moves later with every tier of Civilatum you reach (inspiration) and some upgrades.
  A day is about 4.5 real minutes at tier 0 and about 7 at tier 5 (bedtime 11:00 PM). docs/BALANCE.md has the
  numbers the balance bot settled on and what each kind of player does with them. In type mode all of it runs 1.66
  times slower: 0.83 real seconds an in-game minute, about 7.5 real minutes a tier-0 day (see "Type mode").
- Phases: `brief` (morning: today's meetings, yesterday's grade) -> `day` -> `summary` (report card, money,
  headlines, the fridge) -> next `brief`. The run ends `won` or `lost`. You can go to bed early (`clock/sleep`, at
  the bed) from 5:00 PM; in work hours it is refused with a toast. Away from the bed it walks you there first, and
  the day ends when you arrive; any move on the way calls it off, and with your hands busy (eating, a favour, the
  door) it only says to finish up first. Bedtime ends the day wherever you are. Nothing runs overnight: the agents, the hackers and the inbox all
  pick up at 9:00 AM, with you sitting at the work laptop.
- **Every move is a walk** (user, 2026-11-28): "I did want it to be a little bit less convenient to switch laptops.
  Maybe you have to walk between your computers or something." You walk through a small world (see "The world"):
  your apartment, with the `work` laptop on the desk at its left end and the `home` laptop on the bed at its right
  end, the hallway, the rest of the building and the street out front. Distance is the cost. Flipping the home
  laptop between the feed and the terminals stays instant.
- From either laptop you see only a **peripheral glow** from the other one: its strength is that side's urgency,
  with no detail. Sound is panned: work on the left, home on the right. Research later turns the glow into
  labelled alerts.
- **The work laptop locks when you show Away** (see "Presence"): from then on it tells you nothing from anywhere
  else, and sitting back down at it asks for a code from your phone. A player who alternates every 10 to 20
  seconds never sees it.

#### The world

(user, 2026-11-28) "You're like an actual avatar and you walk around your apartment. Ultimately when you go to buy
Claude accounts from other people, you walk outside your apartment and you can walk to... I don't know. There's a
little world for you to explore, not a big world." And: "a lot of it is just him being in his apartment complex."

The map is data in `sim/world.ts`: the places, their widths, the spots in them and what Up does at each, the doors
and the stairwell between places, and the route finder. Positions are in paces from a place's left end.

| Place | Width | Spots (x: what Up does) |
|---|---|---|
| `room`, apartment 4E | 100 | `desk` 12: sit at the work laptop; `fridge` 36: open it; `door` 56: to the hallway at 4E; `bed` 88: sit at the home laptop |
| `hallway` | 234 | doors 20 paces apart, from the neighbour content in unit order: 1A 20, 2C 40, 3B 60, 4D 80, 4E (yours) 100, 5C 120, 5E 140, 6B 160, 7B 180, 8C 200: knock; `stairs` 228 |
| `roof` | 140 | `stairs` 20; `chess` 80: Mina; `planters` 115 |
| `lobby` | 146 | `stairs` 20; `mail` 55: the mailboxes; `couch` 95: Pax; `front` 140: out to the street |
| `laundry`, the basement | 120 | `stairs` 20; `vending` 60: the vending machine; `washers` 95 |
| `street` | 200 | `entrance` 50: back into the lobby; `bodega` 140: the shop's window, where Gus is |

- **Where you are** is `player.view` plus `player.x`. `view` is `work` or `home` while you sit at that laptop, else
  the place you stand in. Nothing else stores the place.
- **Walking.** You walk `WALK_SPEED`, 50 paces a second. `player/walk { dir }` is the held arrow: while you stand
  with your hands free, each tick moves you `dir * WALK_SPEED * dt`, kept inside the place, and you can stop and
  turn anywhere. Walking from a laptop stands you up first, in no time. Walking into the desk (left) or the bed
  (right) sits you down at its laptop: `SIT_SEC`, 0.3 s. Desk to bed is 76 paces, 1.52 s, and the sit.
- **Using a spot.** `player/use` (Up) uses the nearest spot within reach (6 paces): sit, go through a door
  (`DOOR_SEC`, 0.6 s), climb one flight of the stairwell (`STAIRS_SEC`, 1.2 s; roof, hallway, lobby, laundry, top
  to bottom; the lift is out of order), knock or talk, or open what is there (the sim raises `spotUsed` and the UI
  opens the fridge or a shop). An errand you owe at a spot comes first: Up there does it. At your own door with
  someone knocking, Up opens it to them; passing through on a trip does not. At the stairs, `player/use { way: -1 }`
  (Down) descends. Doors, stairs and the sit
  keep your hands busy, and an arrow pressed while you sit down does nothing. Each spot names who is found there
  (`who`): the tenant behind a door, or a regular. At a shop Up is always the shop's, even where its keeper is a
  regular (Gus at the bodega): you talk to him there with `neighbors/knock`, so buying dinner never starts a visit,
  or walks off on one and shuts his window for the day.
- **Going somewhere.** `player/goTo { spot }` walks you there by the shortest route, through doors and stairs, and
  uses the spot when you arrive (`use: false` only walks). A held arrow cancels it. A click on a spot sends it, and
  the bot moves with it. While it is under way your hands are on nothing: you can only redirect, and no laptop
  action lands until you sit. `player/look { view }` stays as a shorthand: `work` and `home` go to that seat, `room`
  stands you up (from outside the apartment it walks you back in through your door), `hallway` walks you to just
  outside your door, from inside the hallway too (any place's look goes to its entry). A trip can be redirected;
  only hands busy eating, at the door or on a favour, or sitting down, refuse it (the keys buzz).
- **What needs you there.** Eating from the fridge: at the fridge. Knocking and the whole visit: at that door, or
  at the regular's spot; a visit ends when you walk out of its reach. Sleeping: at the bed (sitting at the home
  laptop is on it); `clock/sleep` from anywhere else walks you there. A delivery: at your door, from either side. A shop: at its spot. The phone (Hungr, your
  boss's texts) works anywhere you stand. A knock on your own door is answered at your door, from either side, opened.
- **Laptops from a distance.** In your apartment you see both laptops' lights, as the bedroom drawing shows them,
  and a locked work laptop is dark. Outside it you see neither: no light, no toast, no flash, no dot on the HUD.
  Cross-laptop alerts reach you anywhere, like a phone.
- How far things are from the desk: a neighbour's door 1.9 to 3.5 s; the roof's chess table 6.4 s; the lobby
  couch 6.7 s; the vending machine 7.2 s; the bodega 10 s, and 10.3 s back to the desk with the sit. A bodega run
  there and back is under the 45 s Away grace, with time to choose at the window.

#### The world as drawn

(user, 2026-11-28) "You're like an actual avatar and you walk around your apartment." One view (`ui/world/WorldView`)
draws whichever place you stand in, with you in it: a side-on figure in a bathrobe (`Avatar`), running in step with
the floor (`gait.ts`, the cycle matched to the place's px a second), drawn between the sim's ticks a tick behind
(`body.ts`), so the run is steady and never passes a stop. The camera follows you where the place is wider than the
screen. At a laptop that laptop's screen is the view and the world is not drawn at all.

| Place | Drawing | Scale | You |
|---|---|---|---|
| apartment | the bedroom (`shell/RoomScene`), one screen, laid out to the map | 14.4 px a pace | 360 px tall |
| hallway | `world/HallwayScene`: the ten doors and the stairwell at the building's scale | 10 px a pace | 230 px |
| roof, lobby, laundry room | `RoofScene`, `LobbyScene`, `LaundryScene` (`building.tsx`) | 10 px a pace | 230 px |
| street | `StreetScene` | 8 px a pace | 184 px |

- The positions are the sim's (`sim/world.ts`): the drawings put their spots where the map has them (a test
  checks), and `world/places.ts` turns a pace into each place's px and keeps the camera inside the drawing.
- **The prompt** at the spot you can use is a key glyph and at most two words, at the spot (`places.ts promptFor`):
  "↑ Hallway", "↑ Roof ↓ Lobby", "↑ Knock", "↑ Talk", "↑ Fridge", "↑ Shop T Talk", "↑ Open"
  with someone knocking, "↑ Food" with your delivery at the door, and an errand's own words where you owe it. A seat
  has none: you sit by walking into it. No other text explains the world.
- **Going through** a door fades you into it as it opens; a flight of stairs is climbed on the drawn treads over the
  sim's STAIRS_SEC. Each has a sound; footsteps fall with the run.
- **Sitting down** zooms the room into that laptop's screen over the sit, and the screen takes over; standing up
  opens the room back out of it, with you by the desk or the bed (`shell/Viewport`).
- **The regulars** sit or lean at their spots: Mina at the roof's chess table, Pax on the lobby couch, Gus in the
  bodega's window (`world/Regular`). A visit anywhere draws the conversation panel under the world, which lifts so
  both of you stand clear of it.
- **Your doorway**: opened to a knock, the neighbour stands in it and asks in a speech bubble, with your answers
  under it (`WorldPanels Doorway`). The band across the top (`hallway/DemandPopup`) is only for a knock on a shut
  door.
- **What opens where you stand**: the fridge (Up at it; its room shows, "3 of 4"), a shop's counter (Up at the
  vending machine or the bodega; digits buy; the bodega's shows the fridge's room; walking off closes it), the phone
  (P, anywhere: Hungr), going to bed (Z). Your hands busy (eating, an errand, a favour) show their seconds on you. The
  errand you owe is a note pinned top left, its words and its place; a click on it walks you there and does it. Your
  hunger is the HUD's, in every view (2026-12-06; it sat bottom left of the world, where a laptop never showed it):
  "Hunger", a word (Full, Fine, Peckish) and a meter marked at 25; a delivery on its way, "Coming" with a scooter by
  the label, then "At door"; hangry, a red button, "Hangry" over "Hungr", that opens the phone (`shell/Hud HungerCell`,
  `world/phone.ts`). The cell is narrow: the HUD's columns are named for their cells, and the room they leave the
  heat and tier cells must hold the boss's text (Hud.css), so the money and meter cells pad tighter, money's pop
  falls below the HUD like the meters', the laptops' dots sit on their buttons' corners, and the tier cell says "Tier
  N of 6" over the era, with the tier's name on a line of its own under it. `scripts/fit.mjs` checks that it all
  fits. Public heat has no HUD cell until the internet notices you (user, 2026-12-06), and until then the tier cell
  spans its column too. The heat cell drops in with a red flash at that moment, beside the toast that says so; on
  later days it is simply there.
- **Friendship**, before the reveal, is in nothing drawn: no number, bar or mark, only faces and lines. From the
  reveal every door and regular wears a small row of pips for where you stand with them.
- **Finding your way**: a cutaway of the building in the HUD (`world/Cutaway`): the roof, your floor, the lobby, the
  basement and the street, a dot for you along your level, a diamond where your errand is and a ring at your door
  when someone knocks. No words. A click on a level walks you there, on the diamond to the errand, on the ring to
  your door.

#### Controls

- (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment." Left and Right walk while
  held (`player/walk`) and stop when let go; with both held, letting one go walks on toward the other. A tap let go
  before the sim's next tick still takes that tick's step, and an arrow still held when your hands come free (eating,
  a favour) walks on. They stand
  you up from a laptop; the arrow into the laptop you sit at does nothing, quietly. Walking into the desk or the bed
  sits you down. Up uses the spot you stand at (`player/use`): a door, the stairs up, a knock or a talk, the fridge,
  a shop, an errand. Down takes the stairs down (`player/use { way: -1 }`). At the home laptop (and the work laptop's
  lock screen) Up and Down stand you up; at the unlocked work laptop they are its list's (below). On
  a trip a click started, any arrow stops it. Away from any spot, with someone knocking (and you on no visit), Up
  walks you to your door and opens it. A key that can do nothing buzzes. At the locked work laptop's lock screen the
  digits 0-9 type the code your phone shows; an arrow walks you away from it.
- A click on anything in the world walks you there by the shortest route and uses it (`player/goTo`); so does a
  click on the HUD's cutaway, and on the errand's note. The HUD's Work, Room and Home and the laptops' edge tabs go to that laptop or stand
  you up (`player/look`).
- **The work laptop's keys** (user, 2026-11-30: "Respond or archive", "I should be able to organize my work", "a second
  tab, 'Slacker' ... that you have to switch to"), `ui/work/model.ts routeWorkKey`:
  - Tab (or Shift+Tab) switches between the mail app and Slacker.
  - Up and Down move through the inbox, or Slacker's conversations; held, they keep moving. They never stand you up
    at the unlocked work laptop (Right walks you off it); at its lock screen they do, as at the home laptop.
    Shift+Up and Shift+Down check like selecting text, from the email you leave to the one you land on; a Shift
    move back against the run unchecks what that run checked (Shift+Up takes back a Shift+Down too far) and never
    checks anything, so an email that arrives inside the run is not checked by stepping onto it.
  - In the mail app: letters and space type the selected email's reply; Enter sends a finished reply (Respond), else
    joins a ringing meeting, else calls in to HR if she is waiting and no reply is started, else sends the unfinished
    reply so the sim says "Finish typing the reply first.";
    Backspace or Delete archives the checked emails, else the selected one, once no letter has been typed for 600 ms.
    An email that comes up by itself (the one before ran out, was taken or archived) takes Backspace and Enter only
    after 600 ms on screen (`work/model SHOWN_ARM_MS`), as a card at home does: one that came up while Slacker was in
    front counts from when you Tab back, and the Respond and Archive caps light when the keys work. When those include
    the email whose reply you have started, it archives nothing and says "Backspace keeps a reply you started.
    Shift+Backspace archives."; Shift+Backspace (or Shift+Delete) archives them anyway. Checked emails other than the
    one you are writing go by plain Backspace. A digit with chat waiting says "Chat is in Slacker. Tab switches."
  - In Slacker: 1-5 answer the conversation in front. It stays in front until answered or run out, so a new message
    waits in the list; one that comes up by itself takes digits after 600 ms, and its reply caps light then. Enter
    joins a ringing meeting, or calls in to a waiting HR (else it says the replies are on the digits); a letter says the same while a conversation
    is in front, else buzzes, and Backspace says archiving is in mail. The work laptop's one-line replies (a refused
    key, a desktop joke) show there as a Slackerbot note "Only visible to you", where the mail app has its status bar.
    Each line stays in the app it was said in: Tab leaves it behind.
  - Either app: Space unmutes you when you are called on in a meeting; with nothing to send while you are called
    on, Enter says "Nothing to send. You were called on, though: Space unmutes."
- On a call from HR or your boss (`ui/call/useCall.ts`) the keys are the call's: Space or Enter finishes a line and goes to
  the next, 1 to 3 put a question in the chat, Esc skips to the plan's terms. They act once you have stopped typing for a
  moment, and for 300 ms after you hang up they do nothing in the day.
- Letters and space are typing: mashing, or in type mode the next letter of the text (see "Type mode" below). Enter
  sends the prompt at home. Tab cycles focus between the terminals at
  home (Shift+Tab goes back). With a decision card up, Tab puts it off ("decide later") and moves on; Enter on that
  pane brings it back.
- Digits choose an option: Slacker replies (three to five), decision cards, neighbour pitches, the knock band's door (wherever you
  stand; on a laptop you click it: 1 walks you to your door and opens it), your answer in the doorway, food in the
  open fridge, phone or shop. 0 on a decision card is "you decide".
- Y / N answer the focused agent's permission prompt, else the only agent asking. With several asking and the
  focused one not, or with a decision card up (it hides the other panes' prompts), they do nothing. While any
  agent asks, Y and N never type. In type mode 1 (allow) and 2 (deny) do all of this instead, and Y and N are
  letters like any other (`ANSWER_KEYS`, `ui/home/agents/homeKeys.ts`; see "Type mode").
- **Answer keys arm** (`ARM_MS`, 600 ms, `ui/home/agents/juice.ts`): a decision card takes digits and 0, and a
  permission prompt its answer keys, only once it has been on screen 600 ms with no letter typed for 600 ms. An
  answer key pressed too soon is never typed and holds the keys off 300 ms more (`REPRESS_MS`): mashing never
  answers, and pressing again because nothing happened does. The wait starts again when the answer keys move to
  another prompt. The card's option numbers and the answer keys' caps light up when armed. Clicks always count.
- In the apartment F walks you to the fridge and opens it. Anywhere you stand P opens the phone (Hungr: its digits
  order while you are hangry, and buzz before) and Z the bed (Enter walks you to the bed and the day ends when you get
  there; before 5 PM the sim says no). (user, 2026-12-06) While you are hangry the HUD's hunger readout is a click
  that opens Hungr, from anywhere: at a laptop it stands you up first. It is the way the hangry toast names, since at a
  laptop in type mode P is a letter. T talks to Gus at the
  bodega's window, where Up is the shop's. On a visit, 1-3 pitch, L walks off, Enter does the favor or says goodbye
  once they answer.
- On the home laptop `[` and `]` step through the tabs and Backspace closes the open tab. (At work Backspace archives.)
- Esc shuts a panel open over the world (the fridge, the phone, the bed, a shop); otherwise it pauses and lists
  these keys. Standing, Tab does nothing, so the focus never walks into the HUD. A hidden tab pauses a running day
  and lets go of the arrows: you come back to the pause screen.
  Everything is also clickable. A hold-to-type button exists for mouse-only play (mash mode only: it mashes).
- The pause screen's CONTROLS list says the run's input mode: "Type (mash)", or in type mode "Type the words. Case
  and punctuation are free", "Finish an underlined word" on Space, "Clear a typo" on Backspace, 1 and 2 on "Allow,
  deny a command", and under the list "Typing the words: the day runs 1.7 times slower." (`shell/Overlays.tsx
  controls`).

#### Type mode

(user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing--slow the
game progression down proportionately." An input mode the player picks on the title beside the realism mode: **Mash**
(as ever) or **Type**. The run keeps it (`store.ts inputMode`, outside `GameState`, so the sim and its saves' shape
never know); the save keeps it beside the state. The rules of a key are `ui/typing/model.ts`, the little state they
leave `ui/typing/hands.ts`, the drawing `ui/typing/TypeAhead.tsx`.

- **The text to type.** Every prompt, steer and email response shows its text after what is typed: a prompt's from
  its first letter (the draft, then `agents promptAhead`: the rest of its prompt and the prompts typing would append,
  up to full quality, as mashing reveals them), a reply's whole canned text. The next letter is boxed and is the
  cursor. It is the same corpus mashing reveals, so the game reads the same.
- **One key, one character.** Only the right next character advances the text, and the screen sends the sim exactly
  what it typed (`agents/typeText`, `work/typeReplyText`: characters one for one, no dice).
- **Forgiving** (`keyedChars`): a key is needed for each letter, in either case and with or without its accent, and
  for one space between two words. Everything else fills itself in as the cursor reaches it: punctuation, digits
  (digits choose options and never type: chat replies, shop, sign-in code and decisions keep them), symbols, a second
  space. A punctuation key, or a space at the start of a word, is harmless: nothing goes in and nothing is marked.
- **Permission prompts take 1 and 2.** Typing the words, every letter is the text's: Y and N that also answered
  would answer when a typist meant to type them, or type when they meant to answer (the first build did both: N
  pressed to deny typed an "n", and an N slipped after a pause denied a safe command). So 1 allows and 2 denies, as
  digits choose; they arm like any answer key, and a decision card that is up keeps the digits. The prompt's box,
  the tab bar, the pause screen and the terminal (its `[y/n]` and the answer echoed after it,
  `home/agents/TermLines termText`) name 1 and 2. The text's own digits fill themselves in, and a digit pressed in
  the flow of typing is held off by the arming.
- **A wrong key** buzzes small (the `typo` sound, not the refusal's `deny`), and is drawn struck through in red at
  the cursor, the letter it missed red, until a right key or Backspace takes it away. Backspace with a typo marked
  only clears the mark: it closes no tab and archives no email. A reply you have pressed a key on, right or wrong,
  counts as started (`work/model keepsReply`, `typing/hands keyedOn`), so a second Backspace after clearing a typo
  on its first letter keeps it too, where it used to archive the email as a wrong call. Nothing typed is ever lost.
- **A right key always types** (user, 2026-12-01: "I hit keys and they weren't being registered"). Nothing the game
  does takes a key a typist meant: a typist types the words, not letter by letter on the screen's word, so one key
  that went nowhere leaves the cursor a letter behind their fingers and every key after it is a typo. The first build
  had hungry keys **fumble** (two right keys in five typed nothing); typing a prompt straight through, hangry, got 3
  keys of 44 in. A punctuation key after the last word (its letter filled the full stop in) goes by unmarked. On the
  work laptop the Space that unmutes you on a callout also types the space your reply's cursor waits on, if it waits
  on one.
- **Typing speed** (what research and coffee do to a masher's keys they do to a typist's): each right key earns
  `promptCharsPerKey / charsPerKey` (home) or `replyPerKey / replyCharsPerKey` (work) characters against the base,
  banked between keys. Above 1 (Prompt Snippets, Voice Prompting, coffee) the bank fills, and once it covers the rest
  of a word you have started, that rest is underlined with a ␣: Space finishes it and its space. A typist who ignores
  it loses nothing. At the base speed or below nothing banks and Space never finishes a word.
- **Hangry, the text ahead is fog** (`typing/model clearTo`): past the word you are on (or the next one, waiting on a
  space) the text blurs, so you type a word at a time and cannot read ahead, until you eat. It slows a typist the way
  hunger slows a masher's keys and never takes a key.
- **The pace** (`ui/typing/pace.ts`): the store steps the sim `TICK_SEC` as ever, fewer times a real second, so the
  clock, every timer, the agents and the walk all run slower together. It slows the game by the time typing adds and
  no more (coordinator, 2026-12-01: the owner's "proportionately"), so a typed day leaves the same real time as a
  mashed one for everything else:
  - Typing is about 9 times slower (`typedOverMashed`, 0.111): a typist at 40 words a minute (200 keystrokes a minute)
    presses 0.947 keys a character (punctuation fills in), 3.52 characters a second; a masher at 9 keys a second (the
    balance bot's average player) gets 3 characters a key in prompts and 4 in replies, with 48% of the keys going
    into prompts over a whole game: 31.6 characters a second.
  - Mashing is 8.3% of an average player's real time (`MASH_TIME_SHARE`: 148.7 of 1791.7 minutes over 20 whole
    games). Typed, that 8.3% takes 75%, so a day takes 1 - 0.083 + 0.083 / 0.111 = 1.66 times as long: scale 0.601.
  - A typed run of the average player is about 2.5 real hours (90 minutes mashed).
  - The first build slowed by the typing ratio itself (0.111): an average run took about 13 hours, and reading,
    walking and reacting got 9 times the real time, so a typed day was easier at everything but typing.
  - `scripts/balance/typing-pace.ts` measures the inputs and prints both numbers again.
  - The drawn walk, doors and stairs follow the slower tick (`world/body.ts tickMs`, `WorldView`).
  - On-screen durations ("locks after 45 s away", a timer's seconds) are in-game seconds, each 1.66 real ones typed.
- **Setting off on the press** (`ui/ticks.ts`, store `quicken`): the sim moves you only at its ticks, 0.17 real s
  apart typing the words (0.1 mashing). A walk or a trip you set off (an arrow, a click on a spot, a laptop's edge
  tab) takes the next tick at once when it is further off than a mashing tick, which mashing it never is; the sim
  then runs at 75% of the scale (`REPAY_SHARE`) until that time is paid back, and never more than 3 ticks
  (`MAX_OWED`) ahead, so the clock keeps its pace. Each step is drawn over the tick it was taken at, so the slower
  ticks show as a slower start, never a stall; the room coming on screen as you get up draws your step out of the
  chair. It was built at the first build's scale (0.111), where an arrow waited up to 0.93 s for the next tick.
- Saves remember the mode and Continue plays on in it, whatever the title has picked. When the pick and the save
  differ, Continue and New run each name their mode ("Continue mashed", "New typed run on Standard"), so
  Enter after picking the other mode is no surprise; with Type picked, Vibes reads "Just type". Score is still days,
  and the records are kept per input mode (below).

#### Toasts

- Each side (work, home, room) keeps at most 4 toasts (`TOAST` in `sim/util.ts`) and drops its oldest one that is
  not bad news first; the newest always shows. The same text again brings the old toast back to the front. Info,
  good and hype last 5 s, bad 10 s, counted only while you can see them (`toastSeen`). A new day starts with none.
- Seeing them: a view's own toasts count down while you look at it with your hands free (not on the way somewhere,
  behind the lock screen, at the door or out on a favour), and the room's anywhere you stand. At a laptop, the
  room's toasts and, with `mods.crossAlerts`, the other laptop's show in a slot at the edge that holds the newest
  one (`TOAST.slot` 1); only that one counts down, so a burst shows one at a time, newest first. On your feet in
  your apartment both laptops' show (a locked one's do not); out of it neither's, unless `mods.crossAlerts`
  (`shell/model shellToastSides`).
- Where they sit: the work laptop's take the Agency Notice's corner, and when four do not fit, the oldest fold to
  their title bar with the headline in it. The home laptop draws its own at the top right on every tab; over a
  decision card they fill the space above it and never move it (with no room the oldest is cut off), and on the
  full-screen feed they sit in the rail's free space under Keyword alerts, with the other sides' slots at the foot
  of the account rail. Out of your apartment the room's sit under the HUD, one line each, clear of the errand's
  note.

#### Screens outside the day, and saves

- The title, brief, summary and ending take no key until `minMs` after they open and no key has gone down for
  `quietMs` (`KEY_GATES`, `ui/screens/hooks.ts`): title 600/700 ms, brief 1200/800, summary 1500/800, ending
  3000/1200. Their key caps stay dark until then. Clicks are never gated. Enter is the screen's main action (Sleep
  on the summary) unless Tab has focused a control: then Enter and Space press it. The summary sells nothing
  (user, 2026-12-06): its digits do nothing.
- The run saves at the morning brief and when the night summary opens (`ui/screens/save.ts`). The title's Continue
  says what it opens ("Continue night N": "Opens the day N night report. Saved ..."); a summary save reopens that night, its note says the realism mode and how
  it was played ("Standard, typed, Ancient Era, $300"). `?realism=` in a link preselects that mode on the title over
  the browser's last pick, and `?input=mash|type` the input mode; other values are ignored.
- The save's info block carries the run's input mode (`SaveInfo.input`); a save from before there were input modes
  reads as mash. Loading continues in the save's mode.
- **Records per input mode**: the best win on each realism mode is kept for each input mode, mash at
  `civilatum/best` (the key it always had, so older records stand) and type at `civilatum/best/type`. The title
  shows the picked input mode's records; the ending and the share line name a typed run's mode "Standard (typed)".
- A save carries `SAVE_VERSION` (4) and a hash of the shape of this build's reference states: a fresh game, the
  summary fixture with every list and nullable field filled in, and the hallway fixture. Any `GameState` change
  retires old saves without a bump: "Your save is from another version of the game and can't be continued." The one
  exception is the page live from 2026-12-06 to the improvement plan: `UPGRADES` in `save.ts` fills in what its saves lack. A
  save that matches must pass its info block, keep in every object each key all the references have (list items
  included; optional fields and the fridge's contents may be missing), and play 5 s on a copy. One that fails, or a
  Continue whose screens crash before its first day frame draws, is discarded: "Your save could not be read, so
  this is a fresh start." Any other crash while drawing a screen returns to the title with the save kept.
- Endings: a win, a firing and going broke all pick their text the same way (`pickEnding`): one whose `when`
  holds, else one with none. `when: cloud` means cloud boxes on tonight's bill. A firing records `Ending.cause`,
  shown on the ending: the nightly review and its grade, a congressional letter, or the time job security ran out,
  whether you were away from the work laptop, and the last hit. The record line says only what is true: a tie
  "Ties your fastest on <mode>: N days. The record stands.", a slower win "Your fastest on <mode> is still N days.
  This run took M days.", and when storage refuses the write "This browser keeps no records."; with no record on
  the mode there is no line.
- **Few words before play** (user, 2026-11-28): "Too many words. Having words at the beginning makes it hard.
  Having a cluttered screen isn't inherently bad especially for the job." The screens before a day carry a word
  budget, on everything a player can read: the title at most 45 words for a
  first-time visitor (the logo aside), the morning brief at most 45 outside the calendar window on any morning. The
  laptops have none: the job's clutter is the job.
  - The title: the logo, the tagline, the three modes (picked with 1-3: a name, a label of at most four words, and ten
    marks lit for how many of ten typed prompts end in a decision card, from `REALISM_RULES.cardChance`), beside them
    the two input modes stacked (picked with M and T: a word each, "Mash" and "Type", Type with a snail for the slower
    day; remembered like the realism mode, `civilatum/input`), Start or Continue, the best time on a mode once there is
    one, a strip of keys with a word or three each (the work key wears a padlock: it locks; the strip has no typing
    keys, the input modes name them), and "A parody. Everyone in it is fictional." No pitch, no how-to. The map behind
    the title and the ending is the bare preview (`hud={false}`): no HUD, no city names, no diplomacy bubble.
  - The brief: the day, tonight's bedtime, the saved notice (an icon and a word), the calendar, the meters the
    player has met so far, money and how fed you are ("Fed 80%": "Hunger 80" read as nearly starving), yesterday's
    grade as a stamp on a card labelled "Grade" (a dashed "?" before the first review), one tip of at most nine
    words, and Clock in. Day 1's tip is the lock; a hangry morning's tip says typing is slow. (user, 2026-12-22) "I do
    think the game should provide you tips" until you start doing well: after a C or worse, or with job security under 60,
    the tip is about what cost the most yesterday, before anything else. On an improvement plan the plan has its place.
  - The brief's meters grow with the run (user, 2026-12-06: "We want to grow the UI as the player encounters
    components; we don't need to show public heat and breach initially. Just job security & Civilatum."). Day 1 has
    job security and Civilatum. Public heat joins once the internet has noticed you (heat stage 1, `job.heatKnown`,
    which stays set when the heat cools), and the breach once the hackers are in (`incident.active`). Each meter is a
    name, a status word, a number and a bar. The breach's word is "Hackers in" at stage 0, then "Stage N", and adds
    "public" once the press has it, with the SOC grid of sixteen systems under it. The meters stack from the top and
    the wallet stays at the bottom.
  - The night summary and the ending keep their data (the grade, the remarks, the ledger, the headlines, the
    progress, the score, the run's numbers, the cause of a firing) and drop the captions that explained it. The
    summary's Groceries panel (user, 2026-12-06) sells nothing: how fed you are ("Fed 72%"), how full the fridge is
    ("Fridge 3 of 4") and each thing in it with a count; empty, "Empty. Food is at the bodega, out front."
  - Play teaches the rest. The work laptop's edge tab toward the home laptop pulses its arrow until this browser
    has looked at the home laptop once (`civilatum/looked`).
- A portrait window, or one where the stage scale would be below 0.6, gets one notice at window size: "Two laptops
  do not fit on this screen." It pauses a running day it covers. A portrait window that would fit sideways is told
  "Turn the screen sideways or widen the window, or open it on a computer with a keyboard."; one too small either
  way up "Make the window bigger, or open it on a computer with a keyboard." Play anyway (or Enter) hides it for
  the browser session. There is no phone layout.
- Until React mounts, `index.html` shows the wordmark and "Booting two laptops. The government one is installing
  updates." The "Game Signs" font uses `font-display: swap`.

### Systems

Numbers are starting values. The balance bot tunes them. Durations are real seconds unless they say minutes.

#### Agents (home laptop)

Each agent is a terminal pane. Status: `idle | working | drifting | blocked | deciding | limited | offline`.

- **Prompting like real programming** (user, 2026-11-30): "If you're slamming more prompts into the agent, it
  doesn't always help. I would like it to be more like real-life programming. If you're carefully watching the CoT
  and prompting a lot you're going to get some increase in efficiency but there's a lot of waiting. Like, if I give a
  prompt to my agent mid-stream, I'm going to get more bang for my buck than if I had written twice as much in my
  initial prompt."
- **The first prompt.** Focus a pane and mash (or type the words: "Type mode"). Each keystroke adds `charsPerKey *
  typingMult` characters of the next prompt from the corpus. Enter sends once the draft has `minPromptChars` (24). Each
  character is worth less than the last: quality = (1 - e^(-3x)) / (1 - e^(-3)) with x = length / `fullPromptChars`
  (90), capped at 1 (`AGENT_TUNING.promptCurve`). Writing twice as much buys little: 45 characters give 0.89 of a full
  prompt's momentum, 24 characters 0.75. Sending to an agent that is not working sets momentum = `promptBoost * (0.4 +
  0.6 * quality)` and starts a run of `runLengthSec` (22).
- **Momentum.** Over the run it falls linearly from its start to 45% of it (`momentumEndShare`; 30% while a
  re-prompt still restarted a run). Output per second = `agentBaseRate * modelMult * momentum * share`, where the
  nth agent producing on the same target this tick (the game, refactoring, or one research), in list order, has
  share `multiAgentFalloff^(n-1)` (0.6: the second agent on the game is worth 60%, the third about a third; an agent
  alone on a research or on refactoring keeps all of its output). Git Worktrees adds 0.1, the Orchestrator 0.2 and
  Swarm Orchestration 0.1, up to 0.95, for every agent alike, steered or long-running (`agents/roster
  sameTargetShare`; the Cloud tab draws the same shares). Before a fix round it was long-running agents only, and a
  workflow sharing a target made more per token than the same agents steered.
- **Wrong turns.** A working agent takes a wrong turn about once every 25 working seconds
  (`AGENT_TUNING.turnPerSec`, times `mods.wrongTurnRate`), at most once a run: a bad assumption, a wrong file, a test
  it is about to fake (`WRONG_TURNS`, written in `writing/work/agent-chatter.final.json`). From Closed Beta it takes
  them twice as often (`TierDef.turnMult`; balance rule): the codebase that burns 5x the usage has more wrong ways to
  go, almost every run takes one, and there are more streams to watch than one person can, which is where the
  orchestrator earns its usage (see "Workflows"). Its stream says so at
  agent visibility 0, the way a stop says so: the turn line, and then its way down the wrong path, in the warning
  colour among the ordinary lines. The Status Line (visibility 1) adds an "off course" chip and counts it in the
  menu bar and the fleet strip; at visibility 2 it chimes like drift. Off course, only 15% of its output counts
  (`offCourseShare`). After 8 s (`turnLandSec`) the wrong turn lands: the agent finds out the hard way, keeps 65%
  of its momentum (`turnLandMomentum`), re-reads 4 s of usage at once (`turnLandUsageSec`), and a faked test leaves 3
  slop (`turnLandSlop`).
- **A prompt mid-run** never restarts the run. To an agent off course it is a **steer**: the agent answers in its
  stream ("Right, hexes. Six neighbors."), its momentum goes to `promptBoost * 1.15` (`steerBoost`), more than any
  first prompt gives, and falls over the rest of the run. A short steer is worth more than a first prompt twice as
  long (`scripts/balance/prompting.ts`: 45 characters and a 24-character steer 1.5 s after a wrong turn make 102% of
  a full prompt's output per usage; 90 characters and the wrong turn missed make 49%). To an agent on course it is a
  **nudge**: momentum + `promptBoost * 0.06` (`nudgeBoost`), only when no message came in the last while. Every
  message **interrupts**: the agent re-reads its context for `rereadSec * interrupts` (1 s each, at most 6), burning
  usage and making nothing, and interrupts fade at one per 20 s (`interruptFadeSec`), so a message on a timer that
  never slams comes at most every 20 s and catches at most 2 wrong turns in 5: prompting blind never pays like
  reading the stream (at 10 s it caught 4 in 5, for 70% of a reader's gain). A message on top of the last
  one is a **slam**: it gains nothing and re-reads longer, and its last line is the re-read ("Another message.
  Starting from the top."), never an acknowledgement. A prompt every
  2 s keeps an agent at about a fifth of its output. So watching closely pays, with a lot of waiting, and slamming
  costs. The bot's `slammer` probe re-prompts every working agent as fast as it can.
- **Efficiency** is output per usage unit (user, 2026-11-30: "there should be an 'agent efficiency' metric (I can do
  research to see it)"). Every agent keeps its recent output and usage, fading over about 20 s (`effWindowSec`), and
  so does the fleet, and both count the day (`AgentsState.outToday`, `usedToday`). Usage is counted without the
  tier's factor, so the number says how you run your agents, not how big the codebase is. 100% is a lone agent's
  full prompt run on course on the base model (`agents/roster efficiency`): a fresh run reads above it and a run near
  its end below, and a new pane reads 0% while it reads the codebase. Steering, few agents on one target, and
  no workflows raise it; missed wrong turns, slams, crowding one target and workflows lower it. Research shows it:
  Token Meter (tier 0) puts each agent's efficiency in its pane header and the fleet's in the menu bar, and the night
  summary says the day's. Before it, the terminal is all you get.
- **When the run ends.** A normal agent stops: status `idle`, last line "Should I proceed?" (or a decision card,
  see below). An **autonomous** agent (long-running mode, researched) never stops. With the orchestrator it gets its
  next task (see "Workflows"); without it, its momentum keeps falling by
  `0.03 * driftRate` per second through zero down to `driftFloor` (-0.8; the reviewer agent lifts it to +0.3,
  so a mitigated autonomous agent coasts on at 30% momentum instead of making slop). Negative momentum is negative output:
  slop. `drift` (0..1) is how far below zero it is. While drifting it rolls **off-the-rails incidents** at
  `0.02 * drift * offRailsRate` per second: slop, lost progress, heat, money, usage or job security, scaled by the
  incident's severity (see `OffRailsDef`). `agents/reset` (`git reset --hard`) returns a drifting agent to idle.
- **Workflows** (user, 2026-11-30): "When you get workflows, those are less efficient per token. Similarly for
  multiple agents working on the same task--there's a penalty, but you can mitigate it, and ultimately to complete
  quickly you need to [use them]." Long-running agents are the workflows. They burn `mods.workflowUsageMult` (1.4)
  times a steered agent's usage. The Orchestrator Agent (tier 2, needs Long-Running Mode and Git Worktrees) hands
  one past its run a new ticket, a run as strong as a full prompt (`ticketShare`), instead of letting it drift, and
  catches its wrong turns after 4 s (`orchestratorCatchSec`), later than an attentive player. **A ticket is the
  orchestrator's to its end** (balance rule, `Agent.runFrom`, `agents/roster inWorkflow`): it burns the workflow's
  usage and gets the catch even if you turn long-running mode off on it ("Long-running mode off after this
  ticket."). Without the rule, turning the mode on for a run's last moment and off once the ticket started got every
  ticket at a steered agent's usage. Swarm Orchestration cuts the usage to 1.3x, Prompt Caching (tier 3) by 0.2x
  more: research softens the cost, never below a steered agent's, and a workflow never keeps more of a shared target
  than a steered agent. They run without you, and they stand in for watching. From Closed Beta, where wrong turns
  come twice as often, a fast finish needs them: the bot's expert without workflows ships later in 11 games of 30
  and earlier in none, 4.7 real minutes later in the median, on the same median day 9 (docs/BALANCE.md, "Against
  the targets"; on the agents branch, before the work laptop's round 3 merged, later in 20 and on day 10). In staff
  mode a player who reads its cards well keeps its agents off workflows, since a long-running agent punts every card
  unread.
  Long-running mode turned on for an agent that has stopped takes the orchestrator's next ticket at once; with no
  orchestrator the agent says it needs a task first ("Long-running mode on. Give me a task and I will not stop to
  ask."), since it has nothing to go on.
- **Permission prompts.** A working agent raises one about every 45 s (`permissionRate`), status `blocked`, run
  paused. Allow a safe one: carry on. Deny a safe one: lose 30% of the remaining run, and the agent hacks around
  it: slop +4 (balance rule: the shorter run alone was wiped by the next prompt, so pressing N on every prompt
  unread beat reading them). Deny a risky one: carry on with a small momentum bonus. Allow a risky one: 50% chance
  of an off-the-rails incident. The skip-permissions upgrade removes the prompts and raises `offRailsRate`.
- **An agent waiting on you keeps its pane** (balance rule): `agents/kill` is refused while it holds a permission
  prompt or a decision card, whatever its status (`canClose` / `closeRefusal`, `agents/roster.ts`), so the rule
  holds while it is offline (a cloud box returned) or out of usage. A waiting agent taken offline cannot be
  answered or closed until it gets a slot back. Closing it and opening a fresh agent dodged the prompt or the card
  for free: a coin-flip card player who did that on staff shipped in 55 real minutes instead of 84.
- **Decision cards (realism).** A card is a few paragraphs of real coding-agent output ending in a fork, with one
  correct engineering call (see `DecisionCard`; its topic is a lowercase label, `scripts/build-cards.mjs`
  `topicCase`, with a name or code at the start keeping its case). When a run ends, the agent may raise a card
  instead of going idle: status `deciding`. Mode `vibes`: never. `standard`: 30% of stops from day 2, difficulty 1-2
  (balance rule, user 2026-11-28: a card is paragraphs to read and Standard is the default mode, so a new player's
  first day has none; `REALISM_RULES.firstCardDay`).
  `staff`: every stop, any difficulty; wrong answers cost more and right ones pay more. Cards are drawn fresh, at
  or below the current tier where possible.
  - **A card never follows a card** (balance rule): a run a card started ends in a plain stop that asks for a
    prompt. Without it a run of right calls in staff mode chained cards forever and the player stopped typing
    (the bot's card-sharp sent 4 prompts in a whole game); with it, about one prompt per card.
  - Correct: no typing needed. Momentum = `promptBoost * bonus`, run = `runLengthSec * bonus`, where bonus =
    1 + `decisionBonus` (0.75; decision records +0.25) + the realism's `rightBonus` (staff +0.25).
  - Wrong: slop +8 (staff +30), then a half-length run at momentum 0.4. The card's `outcome` line shows either way.
  - `agents/punt` ("you decide"): the agent picks; right with probability `puntAccuracy` (0.4).
  - An autonomous agent punts its own cards silently. That is the cost of autonomy until research raises
    `puntAccuracy`.
- **Targets.** `game` (output becomes progress), `refactor` (output removes slop, 1 unit per unit), or
  `upgrade:<id>` (output becomes that research's agent work).
- **Usage.** Each second an agent works or drifts it burns `usagePerOutput` usage units from its account, times the
  tier's `usageMult` (`compute/usagePerSec`): 1 through tier 3, 5 from Closed Beta (tier 4) on, where the codebase is
  big enough that every run reads a lot of it (a long-running agent burns `workflowUsageMult` times that, 1.4 at
  first: workflows are less efficient per token). A re-read after a message mid-run burns usage and makes nothing.
  When the
  account is spent the agent is `limited` until you click switch account (or `autoSwitchAccounts`), or until the
  morning reset. With overage on, a spent agent keeps going at $0.25 per usage unit, charged a whole dollar at a
  time as it runs.
- **Slots.** `agentSlots = localSlots (2) + cloudBoxes`. `agents/spawn` adds a pane while there is a free slot.
  Agents beyond the slots are `offline`.
- **A new pane is a new session** (balance rule): its first prompt starts with "New session: reading the codebase
  first." and 3 s of reading (`coldReadSec`), burning usage and making nothing, as a re-read does; a message never
  cuts a read short. The first pane of the game is the session you left last night and needs no read. Without the
  rule, closing a working pane and opening a fresh one restarted the run at full momentum: every 10 s, 13% more than
  reading the stream and steering. With it, the same habit makes 21% less.
- **Visibility is researched.** `mods.agentVisibility`: 0 = raw terminals only, you read the last line to know
  what an agent is doing (the sim always makes the last line say it, and a wrong turn shows in the stream); 1 = a
  status light per pane ("off course" and "re-reading" among them); 2 = momentum bar, run timer, a chime when one
  stops, a drift warning (and a wrong turn), what a prompt bought popping off the header ("+18% output"; nothing
  pops below 2, so Token Meter's number stands alone); 3 = a fleet strip visible
  from every home tab. `mods.effMeter` (Token Meter) shows efficiency, per pane and for the fleet.
  `mods.crossAlerts` shows labelled home alerts on the work laptop and the reverse.
- From visibility 1 the menu bar counts agents working, waiting on you and out of usage; at 0 it shows only the
  pane count. At any level it counts the agents offline for want of a slot and, when no account can pay, says
  the agents are stopped and why. A long-running agent past its run reads "on its own" while its output is
  positive. It reads "off the rails" (red, tilted chip) and counts as needing you only once its output is below 0
  (`offRails`); before that the menu bar counts it as working and the fleet strip as busy.

#### Compute and accounts

- Accounts hold usage. Plans: Pro 150 units/day at $5, Max 5x 400 at $18, Max 20x 800 at $24 (the cheapest usage
  you can buy). Usage resets each morning. Subscriptions are billed at day end.
- You start with one Pro account. `compute/addAccount` adds one of your own up to `maxSelfAccounts` (1; research
  raises it to 3). Past three, **the only way to get accounts is other people**: the hallway's doors and the
  building's regulars.
- **You outgrow your own accounts** (economy pass, user 2026-11-28: "you're limited and the only way is to get other
  people"). Through tier 3 three accounts of your own feed any fleet you can keep busy. From Closed Beta every
  agent-second burns five times the usage, so a quick player's two or three busy agents need about 6,000 a day
  against the 2,400 that your three Max 20x accounts hold. They run dry around day 4 or 5. That is the reveal. A
  neighbour's account is one more plan you pay for, up to 800 more a day. Five of them carry a quick player's
  fleet through the last two tiers, two do not, and with none the last two tiers take about twice as long.
  Overage ($0.25 a unit, eight times a Max 20x's price per unit) and bigger plans soften it but cannot replace
  them. The tier-up says so once: "The codebase is big now: every agent burns 5x the usage and takes wrong turns 2x
  as often." (project system, whenever a tier's `usageMult` or `turnMult` is higher than the last). The Research
  tab's "Usage per second" line still shows `usagePerOutput` without the tier's factor (a UI fix, outside the
  economy pass).
- Cloud boxes: `compute/rentCloud` sets how many you rent today, `cloudBoxCost` ($30) each per day, billed at day
  end for the peak count of the day. Each is one more agent slot.
- The Cloud tab's "Tonight's bill" is what leaves the account at bedtime. Overage already charged during the day
  stays on its line, marked paid, and is not counted again in the total.

#### The project (your main tower)

- Tiers 0 to 6 in `content/tiers.ts`: 35, 90, 230, 560, 1000 and 1400 units (about 2.1-2.6x the last through
  tier 3; the later tiers lean on a fleet that grows with research, and tiers 4 and 5 need fewer units because each
  one costs five times the usage: see "Compute and accounts"; their agents also take wrong turns twice as often,
  `turnMult`, see "Agents"). Positive output becomes progress after
  the slop tax: kept = units * (1 - `slopTax` * slop/100). Reaching a tier emits `tierUp`, extends tonight's
  bedtime at once, unlocks research, and from tier 4 can earn money. Reaching tier 6 wins.
- Slop (0..100) comes from drifting agents and wrong decisions. `refactor` agents remove it; `slopDecay` from
  research removes it slowly.
- Every unit of output made during work hours is a **public commit** unless opsec hides it:
  `visible = units * commitVisibility`. Emit `output` events about once a second with the visible share.
- `feed/postScreenshot` (once per tier reached): wishlists and hype, plus heat.

#### Research

- An upgrade costs money up front, then needs **Claude attention**: `agentWork` output units from an agent targeted
  at it. Done when that is full: `owned`, `recomputeMods`, emit `upgradeDone`. (user, 2026-11-30) "requiring manual
  clicks on research options doesn't add much. It's also somewhat confusing.": your clicks (`humanSteps`) went, and
  the Research tab shows a research in progress as its agent work and the agent on it. Gated by tier and
  `requires`. Up to 3 in research at once. Costs run $30-80 at tier 0 to $450-830 at tier 5; `agentWork` is about
  11% of the tier's need through tier 3 (13-15% at tier 4 and 11-20% at tier 5, whose needs fell), so research slows
  the tower without stalling it.
- About 40 upgrades. Required lines: prompt quality (CLAUDE.md, snippets, voice dictation), run length, multi-agent
  efficiency (git worktrees, the orchestrator and swarm, for every agent),
  long-running mode and its mitigations (test suite, hooks, reviewer agent), workflows' usage (prompt caching,
  swarm), skip-permissions, bigger models (more output, more usage), **visibility** (status line, notification
  hooks, fleet dashboard, token meter, cross-laptop alerts, feed keyword alerts), compute (RAM, cheaper cloud, account router),
  accounts (second email, LLC), **opsec** (private GitHub repo, multiple commit accounts, commit-timestamp
  laundering, issue templates), work automation (mouse jiggler, auto-reply, AI notetaker, delegate to deputy,
  phish filter), life (coffee, standing desk, meal prep), revenue (early-access page, wishlists). The feed's tags
  come from Keyword Alerts (tier 0, `feedRadar` +0.5) and Social Listening Suite (tier 2, +0.5 more). The early-access
  page (tier 4) earns $200 a night and each wishlist $0.15 a night.
- **The Patreon** (user, 2026-12-27): "when your game reaches the stage where you'll need money to run more parallel
  accounts, you can set up a Patreon (Claude research). as a kinda throwaway joke you don't get a lot of interest!" Two
  researches at Closed Beta, where every agent starts to burn five times the usage. Patreon Page pays $12 a night. Boost My
  Patreon has Claude rewrite it: a window over the home laptop shows two drafts, Claire Loh and Odin's Eye Studios, or the
  truth if you ask for it, which it puts up at once and then apologizes for (words in `content/patreon.ts`, window in
  `ui/home/patreon/`, state `project.patreon`, action `project/patreon`). Any page Claude wrote pays $100 a night, your old one
  still $12, and nothing else follows from the choice. The day stands still while the window is up, and it waits if you
  leave the laptop. A player sees it once: it is finished, and nothing more belongs in it.

#### The job (work laptop)

- **The pace** (user, 2026-12-22): "it needs to be at a pace where you *can* get away with sneaking off to vibecode or for
  lunch. so, like, when you come back to your desk it *absolutely* should feel like everything is on fire but that's because
  it's been building up for a long time. with normal play if you're sitting at your work desk the whole day it shouldn't be
  *that* hard to get to 100 work performance." And: "I would like the pressure in civilatum to stay primarily from the
  office. If you are being dilligent and checking in every hour then, yes, your performance should be near 100!" "given that
  the point of the game is to sneak off during work hours we don't want to punish players *too* aggressively in a way they
  can't control." So little comes in, its clocks are long, and what you leave stacks up in front of you. `scripts/balance/pace.ts` plays the days he names with a slow reader's hands. At the desk all day they have
  something to do half the time and end day 1 at about 93 and day 2 at about 98; two trips of an hour and a half cost
  nothing; two of two and a half hours hold them near 80; five hours in one go bring them back to about fourteen things
  waiting, and doing that every day gets them fired within the week; never coming to work gets anybody fired on day 2.
  Looking in every hour, until nothing waits, keeps slow hands and average ones between 95 and 100 for two weeks on end, and
  takes no more of the day than looking in twice: from nine to five the average player is in the office 26% of day 1 and 30 to
  40% after, and on Claude 67% and then 50 to 60%; the beginner is in either for about half of it.
- **Email** (user, 2026-11-30): "email has a few too many options. Approve/deny/reply/archive/phish = confusing. Respond
  or archive. Responding to something you should have archived costs little but time." Arrives every 28-46 s in work
  hours (rarely after), and 2.5 times as fast while you show Away: whoever got no answer writes again. Each email has a kind (`ask`, `fyi`, `phish`) and one of two actions: **Respond** (mash-type the
  canned reply, or type it in type mode, then Enter) or **Archive**. An ask (what the writers drafted as reply, approve
  or deny mail) wants a response; an FYI and a phish want Archive. Every email has a reply text to type, its own for an
  ask (an approval's reply makes the drafts' call: "Approved. Renew it as is.") and a decoy from
  `content/work-decoys.ts` for the others, so typing never tells you the kind. A decoy never ends in a question or hands
  over a secret, and a phish's reads as a busy person's ordinary reply. Respond needs the whole text typed.
  - Right (Respond to an ask, Archive an FYI or a phish): security +1 to +3 by the share of its clock left.
  - A response to an FYI costs nothing and earns nothing: only the time it took to type (the stamp says "Sent",
    in grey).
  - A response to a phish is engaging with it: a wrong call (-1.5) that emits `phishClicked`, which feeds the breach
    (from day 2: day 1 stays quiet, so there it only costs job security), and the toast names the phish's tell.
  - Archiving an ask is a wrong call: -1.5, and the toast and stamp say "It wanted a response."
  - Time limit by urgency: 120 / 160 / 200 s (four to nearly seven in-game hours), so mail can collect and
    be dealt with in a sitting (user, 2026-11-30: "Emails should have a longer timer and can be batched"). Missed:
    -1.25 x urgency (was -0.5: few emails run out now, so each costs more).
  - **Your deputy** answers `mods.delegationsPerDay` emails a day on its own (1, 3 with Delegate to Deputy): in work
    hours, each email whose clock runs out that the auto-reply did not catch. It answers right, for the reward at the
    buzzer, except a phish, which it cannot spot: it clicks it, with every phish consequence ("Your deputy clicked the
    phish"). Its answers do not end your streak of misses. Mail you deal with before its clock ends never reaches it,
    so letting mail collect for a sitting costs nothing (until 2026-12-01 it stepped in at half an email's clock, and
    so clicked a batcher's phish on about a third of days). The Delegate and Report phish buttons are gone.
  - Press and Congress mail (`heatMin`) waits until the heat stage reaches it. The phish filter (`mods.phishFilter`)
    is the chance an arriving phish is quarantined before it reaches the inbox.
- **Organize your work** (user, 2026-11-30): "I should be able to organize my work." The inbox is a list worked in
  any order: Up and Down (or a click) move the selection; it sorts by when each email is due (the default; a click on
  the sort shows newest first) with the due time on each row ("Due 2:40 PM") and the time left under it. Check
  several (a click on their boxes, Shift+click on a row, or Shift with Up and Down) and archive them in one action:
  Backspace or Delete, or the Archive N button over the list (`work/archive { emailIds }`). Backspace archives only
  once no letter has been typed for 600 ms (`ARCHIVE_ARM_MS`), so a mash never archives by a stray key, and never
  throws away a reply you have started (`keepsReply`): the field looks like a text box, where Backspace fixes a
  typo, so when what it would archive includes that email it says "Backspace keeps a reply you started.
  Shift+Backspace archives." and that Archive button loses its key cap. Shift+Backspace, or a click, archives it.
  Other checked emails still go by Backspace while you write (until 2026-12-01 any started reply refused it, and the
  hint's "Click Archive" led to the button by the reply, a wrong call on the ask). Responding stays one email at a
  time. The MailTip line says only "Not every email wants a reply."
- **Slacker** (user, 2026-11-30): "Office messages should be more noticeable. Maybe like a second tab, 'Slacker'
  (slack reference) that you have to switch to." Chat is a second app on the work laptop, beside the mail app: one of
  them fills the big window at a time (`work.app`, `work/app`). Tab (or the taskbar's Correspondence and Slacker
  buttons) switches. Mail is worked only in the mail app and chat answered only in Slacker; the call bar and the SOC
  stay on the desktop in both. Each morning starts in the mail app.
  - Its arrivals are hard to miss from anywhere on the work laptop: a sound of its own (a double knock on wood), a
    red unread badge on its taskbar button, which flashes mustard while messages wait behind the mail, and Slacker's
    corner of the desktop, which previews each new message for 5 s of play (and again when you sit back down to
    unread chat), then lists who is waiting with their clocks. A click there opens that conversation. In Slacker the
    same corner shows the mail app's: how many emails are open and when the next is due.
  - In Slacker each waiting ping is a direct message with its own clock; Up and Down step through them, the one in
    front takes 1-5. From the mail app a digit says "Chat is in Slacker. Tab switches."
  - Its look nods to a well-known team chat app (a dark sidebar of channels and direct messages, a white message
    pane, a composer) without its logo, colours or name: the sidebar is agency green and the mark a hammock.
- **Pings.** Every 58-96 s, the first of the day after 45 s, and 60-100 s (two hours or more) to answer with one of three
  to five quick replies. (user, 2026-12-22) "sometimes there are 4 or 5 options and it isn't always everything but one is
  wrong. Like there are currently ones that are obviously wrong and you should absolutely take a big hit for just slopping out a
  response, but if it's something reasonable either make it correct or neutral." So a reply is right (+1 to +2.5 by the clock
  left), fine (0: reasonable, or only funny; they react with a shrug) or wrong (-6); missed -2. A wrong reply that gives away
  your agent habit (`leaks`) also adds heat +2. Writing one: who is asking decides. A joke is fine with the intern or your
  deputy, and gets you nothing with counsel or in a crisis. Wrong is refusing, confessing, destroying evidence or insulting
  them, and has to be plain to anybody who reads it. A few have no wrong answer at all.
- **The pile** (user, 2026-12-22): "if you're checking in hourly then you *should* be coming back to some backlog. If you check in
  less frequently you get more backlog! So when you go online it should feel a bit frenetic; you do have to deal with things that
  have come up during your time away." Mail and pings come at 0.4 of their pace while you look at the work laptop and at 1.8 of it
  while you do not (`WORK.pile`), in work hours; once you show Away, faster still. After 40 in-game minutes or more away, what came
  lands in the inbox one row after another with a ding each, the most pressing first, and a pink "While you were out" slip lies on
  the Agency Notice for 4.5 s: how long, who emailed, messaged, hacked and met without you (`ui/work/WhileOut.tsx`).
- **Presence.** After `awayGraceSec` (45, an hour and a half) without looking at the work laptop in work hours you show Away: pings
  come three times as fast, some are "you there?", and security drains 0.2/s. The mouse jiggler keeps you showing Active,
  which stops all three, but it answers nothing (see below).
- **The lock** (user, 2026-11-27): "The alerts that you get on your work computer are better: they're easier and
  you don't have to parse anything. But [the feed] has the advantage that you don't have to get up and get back
  in. You don't have to change positions." So getting back in costs something:
  - Showing Away locks the work laptop. Locked is the Away status itself (`work/presence.ts` `workLocked`), not a
    timer of its own: the mouse jiggler keeps it unlocked, and it lifts when work hours end, as the status does.
  - While it is locked it tells you nothing from anywhere else: its light is dark and steady (no level, colour or
    pulse) from the home laptop and the room (outside the apartment you see neither laptop), and the edge tab shows a padlock and "locked". Its
    sounds (mail, pings, the ring, misses, the SOC), its toasts and flashes, and its share of the music's urgency
    are gone too (`workSilent`). Cross-laptop alerts still come through, like notifications on a phone (the light
    stays dark), and so does a meeting you already joined: you hear your name called, and the lock click itself.
  - **The code** (user, 2026-11-28): "I do like the thing where it locks and you have to sit down and unlock it or
    at least it could be until you get a code." Sitting down at the locked laptop (from a walk, the door or a
    favor) shows its lock screen and texts a code to your phone: it arrives `WORK.presence.codeSec` (1.0 s) after
    you sit, the phone buzzes and shows its 4 digits large beside the lock screen, and you type them; you are in
    on the fourth. A wrong digit clears what you typed, buzzes and flashes the boxes red for a moment (until the
    next digit, at most `WRONG_MS`); the code stays the same, and every digit before it arrives is wrong. Walking
    away drops the code: next time a new one is sent. Until the fourth digit you still show Away (the drain runs
    on), the lock screen stands in for the desktop, and no work action lands.
    It is sign-in state owned by the work system (`work.signin`, `work/presence.ts`, action `work/codeDigit`,
    the code drawn from the state's RNG), not a timed busy, because a busy cannot be left. For 300 ms after it
    unlocks the work laptop's digit keys do nothing (`UNLOCK_HOLD_MS`, `ui/shell/keys.ts`), so a fifth
    press cannot answer a ping unread. The lock screen says what to do with almost no words: a padlock, four
    boxes, the phone. Its clock sits bottom left, clear of the toasts that land top left. Inside the grace, coming back costs only the walk.
  - Everything else about Away is unchanged: the drain, the compounding misses, the faster pings.
- **Meetings.** 2-3 per day, shown at the brief. Ten minutes before one, your phone says so if you are not at
  the work laptop. A meeting rings for 20 s: join or it is skipped (-8, but -2.5 on your first day). (user, 2026-12-22) "I trust
  that 'being in office for meetings' is still a thing?" While
  joined, each callout gives you 12 s to be on the work laptop and click the bluff (+1 to +2.5 by the clock
  left; missed: -4). You are free to look away between callouts. Incident meetings are booked only once the
  hackers are in, heat meetings once the internet has noticed you (heat stage 1).
- Work load grows 5% per day **up to 1.5 times day 1's** (balance rule: late days are busier, but the growth
  stops where a full-time job is still doable; uncapped, even the dutiful player was fired by day 22).
  `mods.workLoad` 0 means no work arrives at all (no mail, pings or
  meetings); scripts and tests use it to hold the work laptop still.
- **Response time is the grade** (user, 2026-11-27): when something is going on you have a certain amount of
  time to respond, and faster is better. Away for 5 in-game minutes: nothing happens. Away for an hour: a
  problem (you show Away, items start timing out). Away for a whole day while something is happening: you are
  probably fired. So rewards scale with how much of the timer was left (right answer: security +1 to +3),
  and neglect compounds: each item missed in a row while Away costs 35% more than the last (25% until the longer
  mail clocks of 2026-11-30, which leave fewer misses in a day away).
- How the sim does it: a right answer counts in the grade from half an item (at the buzzer) to a whole one (at
  once), and so does a probe blocked on the SOC. Handling anything (or joining a meeting) ends a streak of misses;
  a miss while you are at the work laptop, or off it for less than the grace, costs its base price. With the 45 s
  Away grace and the clocks above, lunch costs nothing, an afternoon away costs what it takes a day to win back (the
  Away drain plus whatever times out), and a whole day away gets you fired. The compounding is uncapped. Away means off the work laptop
  past the grace, whatever the status dot shows: the mouse jiggler keeps the dot green and stops the Away drain,
  but it hides a day away, it does not make one safe (playtest fix: with the compounding keyed on the dot, a whole
  work day away under the breach cost the jiggler's owner about 20 security of 100). A player who never looks at
  the work laptop ends day 1 on HR's improvement plan and is fired on day 2, once her call is over, jiggler or
  not (see "Job security, heat and snark").

#### The breach (work laptop, SOC panel)

- Sixteen systems. Day 1 is quiet. The breach starts on day 2 around 10:00.
- The SOC console is on the work laptop from day 1, all clear at 0%, though the brief shows the breach only once
  the hackers are in (user, 2026-12-07: "Security console can stay live. That is fine.").
- Every 48-78 s (faster by stage, and 6% faster for every day after day 2 up to 30%: (user,
  2026-12-22) "and I do like the infrequent office emergencies!", so they stay at about five a workday) an `ok` system becomes `probed` with 60 s on the clock, then `compromised`.
  `incident/contain` on a probed system takes 1.5 s, on a compromised one 4 s, and you must stay on the work
  laptop for it. A contained compromised system is `isolated` (offline) and can be restored after 40 s. Each
  isolated system costs 0.01 job security per second in work hours (`securityPerIsolatedSec`), as its tile, the
  restore button and the SOC's status bar say.
- Breach meter: +0.1/s per compromised system, -0.1/s while none are. Stage = breach / 20. Stage 2 makes it
  public (heat +10), and it goes public anyway at 11:00 two days after the hackers arrive (day 4): someone always
  talks, so even a player who contains everything meets the breach commentary. Each compromised system drains security 0.012/s. **Breach 100 ends the run.** A whole day
  of ignoring the SOC takes the meter past 50; the next morning ends the run.
- After work hours the hackers slow to half speed until bedtime. They do not stop then, but like everything else
  they wait overnight. `mods.probeRate` 0 freezes them entirely (they never arrive); scripts and tests use it to hold
  the breach still.
- `incident.warning` (0..1) rises over the last 15 s before each probe: the SOC's pre-glow. `incidentUrgency`
  feeds the work laptop's glow: a probe climbs from 0.45 to 1 as its clock runs out, and a compromised system is 1,
  never less urgent than the probe it fell from.

#### Job security, heat and snark

- Security 0..100, starts at 80. **Zero = fired**, from day 2.
- **Day 1 cannot fire you** (user, 2026-11-29): "I think a bit of a grace period on the first day is fine but if
  you're not doing your job, you get fired. ... maybe just for the first day". On day 1 nothing takes security below
  `JOB_TUNING.firstDayFloor`, 20 (`job/index.ts securityFloor`): not the Away drain, misses, phishing, the breach, a
  letter or the nightly review. The losses still happen and the HUD's meter shows them down to 20. From day 2 every
  rule fires you as before. A wasted day 1 ends on HR's improvement plan (below), with day 2 starting on her call.
- **Every loss has a cause.** `adjustSecurity` takes one (`JobCause`), so nothing can take the job without going on HR's
  record: the compiler asks. `job.record` keeps, for today and the two days before it (`JOB_TUNING.plan.lookBackDays`),
  the points each cause really took, after any floor, and how many things took them: mails and messages missed, meetings
  skipped or silent, wrong calls, systems fallen, and for being Away the in-game minutes; and beside that the share of
  each thing HR can ask about that went right (`job/record.ts`). The night names the biggest ("Showing as Away cost you 16") on any day that lost ground, and the next morning's tip is about it.
- **Your boss texts you** (user, 2026-11-29): "so let's make the threats less of an unmistakeable thing. When I got
  fired it was a fucking surprise, ..., so it gets to be a bit of a surprise for the player as well. They get a text
  message from their boss at every threshold, with the final one being a notification that they've been put on a
  performance improvement plan."
  - Four rungs (`JOB_TUNING.boss.rungs`): 60, 45, 30, and the plan at 20, day 1's floor, so a wasted day 1 ends on it.
    Falling to or through a rung texts once, from Harriet Tolliver, Associate Deputy Director (`content/boss.ts`); a fall past
    several texts each, in order down, 8 s apart (`spacingSec`) so each shows on its own. The plan's does not wait: the
    ones still owed come with it, and it is the one that shows. A rung texts again only once security has climbed 10 back
    above it (`rearm`), so hovering never repeats it.
  - After a plan, her texts use their `again` lines, which know. The words are picked with the run's dice without moving
    them (`rng pickQuiet`), so a text changes nothing else in the game.
  - She reads security each tick of the day (`job/boss.ts bossReads`), and once more at night after the review, unless it
    fired you. Her texts that night come together and the summary quotes them ("Harriet Tolliver texted: ...").
  - Drawn (`ui/shell/BossText`): your phone's notification drops into the HUD's band over the heat and Civilatum
    cells (inside the HUD's grid, from the heat column's line to the buttons', so no column change moves it onto job
    security), wherever you are (either laptop, anywhere in the building, mid-walk, in a shop or a conversation), with
    a pocket buzz (`bossText` sound), and slides back up after 6 s of play. It sits outside the view, so it covers no
    prompt, doorway bubble, shop, knock band or laptop work, and it takes no click. Paused, it hides with the
    laptops. The phone (P) keeps her last three texts and HR's, each with its day and time, under Hungr.
- **She rings when it falls fast** (user, 2026-12-22): "If you're on a rapidly decreasing trajectory, I even think it
  would be fine to have a call from your manager or from somebody where they're like, 'Hey what's going on?'" A fall of
  `JOB_TUNING.bossCall.drop` within `inSec` seconds of play that goes through a rung above the plan's brings her call in
  place of the texts: today's worst cause, what she wants, and she hangs up. Once a day and three times a run at most,
  never on a plan, and not while your name is up in a meeting.
- **The improvement plan** (user, 2026-12-22): "With the performance improvement plan, that can be a cutscene. It's a video
  conference and you have to call in and then when you click, this is just like somebody talking to you. ... It absolutely
  should force a restart and this is also, I think, good gameplay matching reality." (`job/plan.ts`; numbers in
  `JOB_TUNING.plan`.) Job security runs from 80 down to 20, and 20 is where people get touchy: "It feels like it reflects
  real life. People get touchy when you do the bare minimum or look like you're trying to game the system."
  - **Called.** The fall that reaches 20 stops at 20, however big the hit, and HR waits on Conferral. "You can pause further
    declines until that starts." You call in from the work laptop's call bar in work hours, or from the next morning's brief,
    where the big button is Call in; the day cannot start without it.
  - **Her first meeting: slides.** "Forcing the player to see some PowerPoint presentation about how much they suck is
    genuinely kind of hilarious." Patrice Ommundsen never says a number of the game's: "You don't say the numbers, 80 and
    20. This is not like some games like roguelikes: you want to expose mechanics because crunching the numbers is part of
    the gameplay." The game shows its own numbers (below); she has a chart, a pie and percentages of ordinary things.
    1. A bar chart with no numbers on it. "'If I had to draw a chart, your performance X time ago, when you started ... was
       roughly like this.' It shows a bar that's filled up to 80. ... I want to say, 'You were here' and then it's green and
       then it says, 'Now you're here.' Then when you get here you get fired but we're actually going to ... we need you to
       get here & points to a yellow bar that's at 2/5 high."
    2. A pie: "the major factors so the pie chart is showing their relative importance ... three main things and then
       other." What took the most over the last three days (`JOB_TUNING.plan.lookBackDays`); a cause under `sliceShare` of
       it is Other. "The pie chart is when they can get to be a little bit more specific. So the pie chart does need to be
       dynamically generated. But it can be simple": each slice gets a line or two about what people saw, how many and since
       when from her record, and the one thing to know. No language model writes any of it: the words are in `content/hr.ts`
       and `ui/call/script.ts` picks them.
    3. The goals, with the percentage you get and the one she needs: "be on time to 75% of your meetings. respond to 75% of
       your emails within 3 business hours. Be available at least 75% of the workday". Three of them, the costliest first,
       out of availability, email, meetings and right calls: "achievable goals where you don't have to be on your work
       computer constantly". Chat and security alarms want somebody there, so she asks for those only when they are the
       biggest slice.
    4. When you meet next, and that your performance has to be up at the yellow bar by then. (user, 2026-12-27) "We don't need
       to over-explain the 'we will do this every day at 5' ... The 'we'll fire you if you look really bad at 5pm any given day'
       doesn't need to be said! People don't necessarily say this outright but nobody on earth would be surprised by a real
       HR department pushing up the timeline". The rules below are the game's: its sheet, note and top bar show them, and
       nobody in it recites them.
  - **On track** (`PlanGoal`). "The three goals are simply a means to boost your score." Each is a share, counted from her
    call. "You only get the benefit once you've done a couple of meetings. After your first day it assesses if you're on
    track or off track": until five on the day of her call, or with too little of it to say (`enough`), it is neither. From
    then on, at 75% or better it holds `hold` points of job security, and "you immediately lose them again when you're off
    track. The idea is that you can't complete it early." Two of the three are the twenty points from 20 to 40.
  - **What the plan spares you** (`covers`). Up to her second meeting what you leave undone takes nothing by itself, asked
    for or not, for as long as you keep looking in at work: three in four really is enough, and nobody has to sit there all
    day. Whoever does not look in for three hours of the workday (`goneSec`) pays what it always cost, all the way down.
    Wrong calls cost as ever. "It should be easy enough that if you're just sitting on your work
    computer and not vibe coding, you get kind of bored."
  - **0 is a firing, on the spot, at any time.** "If you do drop to zero before the second meeting, you're immediately
    fired. If you drop to zero at any point in time, in fact, you're just fired right there on the spot." On the way there,
    at `lowAt`, HR texts.
  - **Her second meeting.** "They schedule a meeting exactly 3 days from the unskippable one." To the minute, wherever you
    are; at nine it is the brief's button. "At the meeting it literally is just: Are you at that 40% mark?" (39.6 reads 40,
    and is.) She says something about the goals, all, some or none of them met, and none and 40 is "sufficiently impressed by
    your overall performance". "But whether or not you do, the question of whether you're fired is entirely dependent on
    whether you're at 40%."
  - **Probation.** "So once you pass, by the way, you are on probation for another week. If you get down to 20 again at the
    end of any day, they will fire you." Seven nights. "The three goals end once the pip is over. ... Once you pass the 3
    days Whatever your score is on the goal, that's just what you keep." Everything costs again, but for a bad night, and at
    the line HR texts you to go and answer somebody. After the seventh night the file is closed.
  - **Again.** "After that you can go on another pip. Which is exactly the same thing. They will say 7 days again. If somehow
    you get on a third one, they just fire you. Maybe there's even an achievement for it." On the second she says that if it
    happens again they just do it again: "they also slightly lie to you about the third pip". The third time the deck has one
    slide. Each firing says which it was, and the third earns "Third Time's the Charm".
  - **Seen**: the goals and their percentages hang in the work laptop's corner and on the brief in the tip's place. The
    HUD's job security has a mark at 40, or on probation at 20, and says when she looks; the goals are three lights in it,
    in place of its word (lit: on track, and it counts; a green or red outline: how it goes so far), and being available
    flickers for its last hour before it goes off, since that happens at the home laptop. Her second meeting stands on the
    brief's calendar and on Conferral's. With the tip's place taken, the morning's tip comes from Patrice on your phone, and
    so does a word the first time a goal comes on track or falls off it, and a warning when nobody has seen you for three
    hours or job security nears 0. Texts wait for each other (`spacingSec`).
- **The meter moves in front of you** (user, 2026-12-22): "The game can show you your score moving in real time, like if you
  screw something up or get it right. It's more just a little bit of aesthetics that the HR person isn't using in-game
  terms." Every change of job security shows at the meter as it happens, with its size and what it was for
  (`ui/shell/SecurityCell`, `changes.ts`): a tag drops out of the bar's lower edge for 2.6 seconds, over the frame of either
  laptop and never over what you work on. The same change again adds up on its tag ("Email handled ×3"), and past two tags
  the rest fold into one. Showing as Away is one running total under the meter that climbs for as long as you are gone, so an
  hour of it sits beside what a good reply earns; other costs by the second show each time they have taken a point. The meter
  is the one place that says how much: over an item you dealt with the work laptop says how well ("Fast", "Wrong call").
- Heat 0..100 is the public noticing. **It takes no job security, ever** (the compiler has no such cause). (user, 2026-12-22)
  "balancing their game and their work is the entire point! If the public notices them working on their game during work hours
  (after all, this is a game that takes place during work hours) and you get dinged simply because you're working on your game
  that feels like punishing the player". "'public noticing during office hours' as a threat needs to be something the player
  can handle." It rises with visible commits in work hours (+0.05 per unit, x1.6 while the breach is active), with a public
  breach, with some off-the-rails incidents, with closing a callout issue by citing the Code of Conduct (+2) and with
  screenshots. It decays by `heatDecay` per second and 8 overnight.
- The player meets heat at stage 1. Until then neither the HUD nor the brief shows it (`job.heatKnown`, set once a
  run at the first stage up).
- Heat stages at 20 / 40 / 60 / 80 drive the feed's snark tier and "heat" pings from the boss, and each names the next research
  that would hide you, if it can be had (`upgrades pushStealth`): "you should be pushed to research the stealth commit tech".
- **The letter from Congress, the boss of emails** (`work/letter.ts`, `ui/work/Letter.tsx`, `content/letter.ts`). At heat 100 it
  is written to the top of the department and rolls down to your inbox; heat falls back to 70, and your boss texts you
  wherever you are. (user, 2026-12-22) "A funny letter from congress is honestly totally fine, but the player needs to be able
  to respond to it". "the letter should cost you a *lot* if you fail to respond properly, and the response needs to be much
  more effortful. Maybe, like, instead of mashing you have to make several choices in a row. You are allowed to be late; it
  doesn't expire after the same timeframe as other emails, but it'll penalize you until you do. letters from congress are kind
  of like the boss of emails lol".
  - It opens with one of the feed's `CONGRESS_LETTERS` and asks four of sixteen questions, one at a time, under a bar that
    shortens. Three answers each, 1 to 3. The proper one says nothing, politely; the slips confess, joke or promise.
  - A slip costs 8, is struck out, and the question stands. The last proper answer earns 4, or 10 without a slip, and 25 less
    heat. It cannot be archived, typed at or left to the deputy.
  - It is due in five hours, and at least two hours into the next morning if it stays the night. After that it costs 0.15 a
    second of work hours until it is answered, and your boss asks after it once a day. One letter at a time.
- Day end: a grade A-F from handled vs fumbled vs missed work. The breach counts once, through the SOC: a probe
  blocked or a system isolated is handled, a system that falls is missed; the meter itself does not move the
  grade. Salary $280 (x `salaryMult`) plus a bonus for A ($140) or B ($70). D costs 3 security, F costs 6 (on day
  1 no further than the floor; the night prints what the review took). The salary lands before the broke check,
  and every money movement at bedtime has one line in the summary (a long one wraps onto a hanging second line).
- The report card prints work items as whole numbers; the grade keeps the fractions. Its heat and job security
  marks follow the rounded change they print, so "0 today" is never marked bad. Up to three headlines: one of the
  era of a tier reached today, the breach, the heat.

#### The feed (home laptop tab) and GitHub issues

- Posts arrive every 4-10 s (3-7 s while the breach is on), and 7-11 overnight posts are waiting each morning.
  Most are noise: unrelated posts and decoys (`content/feed-noise.ts`) are 68-88% of the mix by heat stage; the
  rest is snark matching the heat stage, hype matching the tier, and breach news once the press has the story.
  `[` and `]` step through the home laptop's tabs; Backspace returns to the terminals.
- **The feed is noise with signal in it, not an early alert** (user, 2026-11-27). When something is going on
  at work (a system probed or compromised, a boss ping waiting, a meeting ringing, the press picking up the
  story), posts about it appear as it happens, mixed in with the random stuff and looking like any other post.
  Tracking the feed costs your own reading time: that is the point. `mods.feedRadar` (0 at the start, raised by
  research such as keyword alerts) is the chance a signal post is tagged so it stands out.
- How the sim does it: each emergency gets one post, the moment it starts: a system's probe (none again when it
  falls, a new one once it is back to ok), a ping from the front office (the Chief of Staff, or one about your heat
  or absence), a meeting ringing (naming it), the breach going public, each congressional letter. Posts are
  category `radar` with an `about`; the UI shows a tag only when `tagged` is true, and nothing else it shows sets
  them apart: every signal author also writes at least three always-available noise posts under the same name,
  and a signal post rolls a noise post's likes (playtest fixes: signal authors who posted nothing else, or only
  behind heat and tier gates, gave the signal away by handle; snark-sized likes gave it away among noise).
  Decoys are noise posts shaped like signal posts about someone else's outage, boss or meeting.
- Nobody outside the bureau talks about the breach until the press has the story (`incident.publicKnown`): no
  breach news, breach snark or breach issues before that (content gate `public`). Before it, the signal posts
  are the only posts about the breach. A posted screenshot is the project's own devlog post, from the game's
  account; the feed adds no reaction to it.
- **The feed takes over the home laptop's screen** (user, 2026-11-27). It is a full-screen window: while it is
  open you cannot see your terminals, and you flip between the two (instant, no walk). The trade against the
  work laptop: work alerts are clear and need no parsing, but reaching them costs a walk across the room each way; the feed
  costs no change of position, but you have to read it and you are blind to your agents while you do.
- How the sim does it: past the Away grace the work laptop locks and goes dark and silent (see "The lock"), so
  from then on the feed is the only news of work you get without getting back in, until the mouse jiggler or
  cross-laptop alerts are researched.
- Issues arrive every 60-120 s. Open issues distract agents (-2.5% output each, up to -20%). `feed/closeIssue`
  cites the Code of Conduct: instant, and callouts add heat. `feed/fixIssue` on a real bug costs 15 output units
  from the progress pool and gives a small hype post.

#### Money and food

(user, 2026-12-02) "Help me figure out the hunger mechanic because right now I'm not sure what it adds besides a
little bit of realism. Ideally it's an incentive to explore the world. If you can just buy frozen pizzas at the end of
the day, it's just an inconvenience. When you get that hungry you should have an option to order food from [a delivery
app]. It arrives in 30 minutes to an hour at your door. That gives you one meal but it's more expensive." The owner
approved four parts (user, 2026-12-06): groceries only at the bodega, a small fridge, delivery as the hangry option,
and the building feeding people who go out. Hunger is the reason to leave the apartment early, before the game says
why the building matters: a player who walks to the store passes Pax and the mailboxes in the lobby and meets Gus at
the bodega's window; one who lives on delivery meets nobody.

- Start with $300. Rent and utilities $75 per day at day end. Money below zero suspends paid accounts; three
  broke day-ends in a row end the run.
- Hunger falls about 75 points a day. Below 25 you are hangry (`isHangry`): typing is slower (mashing, 40% less a key;
  typing the words, the text ahead fogs over). The moment you turn hangry the toast says so and how to order:
  "Hangry: typing is slower until you eat. Click Hungr up top." (`HANGRY_LINE`: the word on the HUD's button, in a
  line short enough for the one-line toasts out in the building; a click is true at either laptop and standing, in
  both input modes). Body news (hangry, the caffeine wearing off, the doorbell) shows where you look, and at the work
  laptop's lock screen, which holds back the laptop's own toasts until the code is in, in the room's slot.
- **The fridge** (`room/fridge`; F in the apartment, or Up at it): eat what is in it, taking its eating time (ramen 5
  s, 30 points; 5 s from both laptops). It holds 4 things, every item counted (`ECONOMY.fridgeSize`; user,
  2026-12-06). It starts with 2 ramen and a cold pizza, which carry a player through day 1: the balance bot's first
  trip to the bodega falls on day 2 in every game. Opened empty, it says "Empty. Food is at the bodega, out front.",
  with a button that walks you there (and Hungr's, while you are hangry).
- **Groceries only at the bodega** (user, 2026-12-06). Fogbottom Provisions, out front (`street/bodega`, 10 s from the
  desk through the lobby), sells the fridge foods at grocery prices into your fridge (`economy/shop`), the only way
  to stock it: the night summary and the phone sell none. The fridge takes only what fits. A purchase that does not
  fit is cut to what does and the toast says "Only 2 fit: the fridge is full."; with no room it is refused, charging
  nothing ("The fridge is full. No room for the Microwave Lasagna."). The counter shows the fridge's room ("Fridge 2 of
  4", "Fridge full"). The bodega also sells the burrito ($11) and the oat latte ($4), 40% under delivered
  (`BODEGA_DISCOUNT`), eaten at the window. The laundry room's vending machine sells the energy drink and the protein
  bar, eaten on the spot. Ready food takes its eating time where you bought it.
- **Delivery is the hangry option**: the phone's delivery app, Hungr (a made-up name: no real brand appears in the
  game). (user, 2026-12-02) "When you get that hungry": it takes an order only while you are hangry; before that its
  menu is greyed with one line, "Hungr only delivers to the hangry. You are not there yet.", and `economy/order` is
  refused with that toast. (user, 2026-12-02) "It arrives in 30 minutes to an hour at your door": the order comes a
  random 30 to 60 in-game minutes later (`ECONOMY.deliverySec`, 15 to 30 s), drawn with the state's dice; the phone
  and the order's toast show that window ("Hungr: Delivery Burrito, at your door 2:30 PM to 3:00 PM."), never the
  minute, and the HUD "Coming". (user, 2026-12-02) "That gives you one meal but it's more expensive": one order at a time,
  one meal, dearer than the same food at the bodega (the burrito, $19 against $11). It waits at your door until you
  take it there (Up at your door, from either side, or on your way through it: `ECONOMY.doorSec`, 2 s); one not taken
  by bedtime is eaten cold.
- **The building feeds people who go out** (user, 2026-12-06): an errand's thanks and the regulars' food, eaten there
  and then (no time, no money, hunger up to 100 at most). The rules are in "Neighbours".

#### Neighbours (the hallway, the roof, the lobby, the bodega)

(user, 2026-11-28) "it's not stated that he has to care about his neighbors at the beginning but eventually he does
in order to get more Claude accounts because you're limited and the only way is to get other people. He has to
befriend his neighbors and they'll knock on his door and do stuff. It's basically just kind of a nuisance at the
beginning unless you're thinking of it in advance. Later on you're like, 'Oh no, I needed to make friends with all
these people.'"

- Nine doors along the hallway and three regulars (`REGULARS` in `content/neighbors.ts`): Mina at the roof's chess
  table, Pax on the lobby couch, Gus in the bodega's window. A regular is a neighbour in every rule, found at a spot
  instead of behind a door; the map takes each one's spot from the content (`RegularDef.at`).
- **One number per person**, `friendship`, from 0, kept between -3 and 6 for the whole run. It is the account
  conversation's number: there is no second one. Every number below is in `NEIGHBOR_TUNING`.
- **Drop-ins.** From day 1, three a day (`dropInsPerDay`, times `mods.dropInRate`), somebody knocks on your door
  with an ask (`content/asks.ts`: three asks each, made in turn). The day is cut into three stretches between its
  first minute and its last 45 s, one knock at a random moment in each, drawn with the state's dice. (world.md said
  about two. At two, by the reveal three of the twelve had never knocked, so a player who ignored every knock still
  had open doors to pitch at and lost nothing by it; at three, everyone has knocked by then. Fix pass, 2026-11-29.) They take turns:
  everyone drops in once before anyone twice, and someone who lent you an account counts a turn ahead, so comes
  half as often. Nobody knocks while your hands are busy or while you are on a visit at someone's door (greeting,
  pitches, their favour; `visiting`), and there is one knock at a time: the next waits for the door to be free.
  - The knock rings 30 s (`knockSec`). Go to your door and open it (Up there, from either side): they stand in the
    doorway and ask, and the clock stops while you stay within reach. Walk off and the door shuts; they knock on
    from where the clock stopped. A knock already ringing when you start a visit elsewhere waits too: its clock
    stands still until the visit is over. `neighbors/answer` in the open doorway: 0 Sure, 1 Not now.
  - Sure: an errand (`neighbors/errand`, or Up at its spot): the mailboxes, the roof's planters, the laundry
    room's washers, the vending machine, the bodega's window, their own door or spot, or right here in your
    doorway (at once). A note names it and its place, and its spot prompts it. The ask's seconds with your hands busy there. Done: +4 and their thanks (`errandDone`; one errand
    brings the easiest-going, difficulty 1, to the mark where they say yes at once, and two bring anyone). One at a time: a
    Sure while you owe one is refused in their voice (`ERRAND_BUSY`). Agreed and not done by bedtime: -2. One
    under way at bedtime counts as done.
  - **Errands that feed you** (user, 2026-12-06): a third of the asks, one of each person's three and always one out
    in the building (never "right here in your doorway"), end in food with the thanks (`AskDef.fed`, +25 to +40),
    eaten there and then, capped at 100; the thanks line says what it was ("They slept. Here, a fruit pouch.
    Mango-carrot. Bliss.").
  - Not now: no change. Never answered: -2 (`askIgnored`; the design brief said -1, but then the knocks a player
    ignored were not yet shut doors when accounts ran short; the economy pass measured it again and kept -2: with
    -1 an ignored door is still open and a player who ignored every knock reaches the reveal with no door shut) and
    a note under your door (`neighbors.notes`, swept up each morning).
- **The regulars share** (user, 2026-12-06). Once a day each, with friendship at least 2
  (`NEIGHBOR_TUNING.sharesAt`) and the food fitting (hunger plus the food at most 100), walking up to or past a
  regular's spot gets you their food (`RegularDef.shares`), eaten there and then, with one line in their voice: Mina,
  tomatoes from the roof's planters (+15); Pax, a slice of his pizza (+25); Gus, a day-old burrito (+40). It never
  starts a visit, never moves friendship and never touches the account rules; before the reveal it is only that line,
  no number and no mark. `neighbors.sharedToday` remembers who has shared today.
- **Asking for an account** at their door or spot (`neighbors/knock` there; `player/goTo` there knocks on arrival,
  except at Gus's bodega, where arriving opens the shop) starts from friendship:
  - at 3 + difficulty (`agreeBase`) they open a Pro account for you at once, no pitches and no favor;
  - at -2 or lower (`shutAt`) their door stays shut, whatever the day ("won't open the door");
  - in between, the conversation: three of their six pitches on offer, up to four a visit. Each pitch moves
    friendship for good. Reaching 3 + difficulty earns the favor ask (`neighbors/favor`: busy for its seconds),
    then they agree. Falling to -3 (`refuseAt`, the old per-visit no) or running out of pitches is a no.
  - Any visit that does not end in a yes shuts that door until the next morning, so a visit cannot be re-rolled for
    better pitches; walking off on a favor they asked for leaves it owed (friendship drops back under the ask).
    Pitches, the favor and leaving need you there; walking out of reach ends the visit. Each bio hints at what
    lands.
- Recruited neighbours come back with **demands**, knocking at your door the same way, answered at your door. The
  first comes 120 s after your first recruit. Then each recruit asks about once per `demandEverySec` (250 s) for each
  point of friendship, counting at least one: about every two days of late game from a friend at the mark where they
  said yes, every three or four at 6, every four minutes from someone at 1. They share one clock: each gap is one
  over the sum of their paces (up to 25% either way, `demandJitter`), and the one at the door is drawn by pace. Five
  close friends ask less often than two people you barely know. The answers: money ($40), time (18 s at the door), a
  grudge (-2 friendship, so they ask more often; at 0 or below they pull the account), or giving the account back. Ignored, they pull it. A pull
  makes them a stranger again (friendship 0 at most) and shuts their door for three mornings.
- **Nothing says it matters.** No screen, tip or tutorial mentions friendship, and the UI shows no number, until the
  **reveal**: the first time you hold all three accounts you can open yourself and every one is spent for the day
  (`ownAccountsSpent`). Then the game says once, "Every account in your name is spent, but each of your neighbours
  has one." (`REVEAL_LINE`), raises `friendsRevealed` and sets `neighbors.revealed`, from which the UI may mark each
  door and regular. Before it you read them only in their faces and lines: the hallway says nothing of their
  accounts (until one of them lends you one), a door shut against you has no tag, only a wary face and "won't open
  the door", and a demand's last straw reads "They look fed up".
- The knock band is a strip across the top of every view, which steps back to 0.85 toward its bottom centre to make
  room. Until the door is open it offers one thing, to go to the door (1, or a click, or Up in the room or out in
  the building away from any spot), which walks you there and opens it. Open, the band steps aside: they stand in
  your doorway and ask in a speech bubble, with the answers under it: 1 Sure and 2 Not now for an ask, nothing more
  (their words say what and where); 1-3 for a demand, each with what it costs. The band says who knocks, the
  seconds left and "Door", and no word on which key to press (user, 2026-11-28: "Too many words."); it adds a line
  only when it changes the answer: on a visit the digits are the visit's, the band is a click that says it walks
  off the visit, and "They wait while you talk to …". A knock names a regular by place: "Gus from the bodega".

### Architecture

- `src/sim` is pure and deterministic. `types.ts` is the contract: `GameState`, `Action`, `GameEvent`, `Mods`,
  `System`. `core.ts` owns the clock and the day cycle; `world.ts` is the map and the route finder, `player.ts`
  moves the player's body on it. Each system lives in
  `src/sim/systems/<name>/` and exports its `System` plus the functions other systems call.
- Rules for systems: write only your own slice; change other slices through their owner's exported functions;
  read `state.mods`, never the upgrade list; use `rng.ts` for all randomness; gate player actions with
  `canUse(state, view)`; report what happened with `emit` and `toast`. Never use `Math.random`, `Date` or timers.
- Static text lives in `src/content/*.ts`, typed by `content/types.ts`. Three files are generated from the
  writers' sources in `writing/`: `cards.ts` (`scripts/build-cards.mjs`, from `writing/cards/`), `chatter.ts` and
  `work.ts` (`scripts/build-chatter.mjs`, `scripts/build-work-content.mjs`, from `writing/work/`). Edit the source
  and rerun the script. The rest of `src/content/` is edited by hand.
- A test is kept only where one part of the code relies on another and an edit could break it unseen; a unit's own
  rules, wording and balance have none (user, 2026-12-21: "tests should not assert what the code already makes
  clear"). `src/whole-run.test.tsx` has the bot play one whole run, drawn and saved as it goes, and plays it again
  from its actions. `src/content/content.test.ts` and `src/ui/agree.test.tsx` hold what the writers' tables and the
  screens rely on the rest for.
- `src/ui/world/` is the walkable world: `WorldView` (the one view of every place), `places.ts` (pure: each place's
  scale and camera, the prompt, the pose, the cutaway's dots), `body.ts` (the body drawn between ticks, footsteps,
  door and stairs sounds), the panels (`WorldPanels`), the cutaway, and the art (`Avatar`, `gait.ts`, `Regular`,
  `Stairwell`, the scenes, `building.tsx`). `shell/keys.ts` turns the arrows into `player/walk` and `player/use`,
  reading the prompt for what Up, Down and T do at your spot.
- `src/ui` is React. `store.ts` is the only bridge: `useGame()` to read, `act(action)` to dispatch,
  `onEvents(cb)` for sound and juice. `?fixture=busy` opens `sim/fixtures.ts`, a mid-game state with every panel
  populated. `?fixture=` and `?only=` pages never write or clear the save, the best scores, the mode pick or the
  laptops looked at. The UI holds no game rules: if a rule is missing, it belongs in the sim.

#### Ownership

| Unit | Owns |
|---|---|
| agents | `sim/systems/agents/`, `content/chatter.ts`, `content/cards.ts`, `scripts/build-cards.mjs` |
| compute-economy | `sim/systems/compute/`, `sim/systems/economy/`, `content/food.ts`, plans in `content/tiers.ts` |
| project-upgrades | `sim/systems/project/`, `sim/systems/upgrades/`, `content/upgrades.ts`, tiers in `content/tiers.ts` |
| job-feed | `sim/systems/job/`, `sim/systems/feed/`, `content/feed.ts`, `content/boss.ts` |
| work | `sim/systems/work/`, `content/work.ts` |
| incident | `sim/systems/incident/`, `content/incident.ts` |
| neighbors | `sim/systems/neighbors/`, `content/neighbors.ts` |
| ui-shell | `ui/App.tsx`, `ui/shell/`, `ui/theme/`, `ui/kit/` |
| ui-work | `ui/work/` |
| ui-home | `ui/home/` |
| ui-hallway | `ui/hallway/` |
| ui-world | `ui/world/` |
| ui-screens | `ui/screens/` |
| typing | `ui/typing/` (type mode: its keys, hands, text to type and pace) |
| ui-audio | `ui/audio/` |
| ui-preview | `ui/preview/` |

`sim/types.ts`, `sim/core.ts`, `sim/util.ts`, `sim/rng.ts`, `sim/fixtures.ts`, `content/types.ts` and
`ui/store.ts` (with `ui/ticks.ts`, when it steps the sim) are shared by every system. If a system needs a field, an action or an event that they lack, add
it with the smallest additive edit and keep every existing name.
