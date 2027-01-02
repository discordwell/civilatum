# Streamer Mode: game design and build contract

Streamer Mode is a game of its own, on its own page at `discordwell.com/streamer/`. Civilatum shares its repository and
is a page of its own too, at `discordwell.com/civilatum/`. You are the streamer xQc, live. You vibe code a Roblox game
called VIBESLOP with Claude, and you keep chat entertained while it works. Chat's interest brings viewers, viewers
bring money, and money pays for Claude. **Score: the stream day and the clock time you publish VIBESLOP. Lower
is better.** After that the stream goes on, with nothing left to build and the finished game on it ("After Publish").

This page has two parts. "Playing" is for a player: how a run goes, what each window does, the keys, and what the
game does with your microphone and camera. "Inside the code" is for a maintainer: where each part lives, the rules the
code keeps, the dev pages, the scripts, the tests, and where the numbers and the owner's decisions are. How the two
games are kept apart, and Civilatum, are in `docs/DESIGN.md`. The bot's results for both games are in `docs/BALANCE.md`.

The player is xQc, drawn as an original cartoon, on a channel named on the login (see "The channel's name"). The guests are four real people: three under their own handles, and
Lauren as `Potoooooooo` (see "Guest events"). Simulated chat uses made-up handles. Real brand names appear as text only:
Claude, Fable, Opus, Codex, Astra, Roblox, OpenAI and Gmail (`src/streamer/content/mail.ts` keeps the list). The
game draws no real logo (user, 2026-12-15): "Real brand names are fine in text. Don't need logos. We can make our own
fake logos."

## Playing

### Feel

A crowded, clean desk on one big screen, and a stream that never stops asking for you. (user, 2026-12-14) "This should
look like you're a successful streamer and you have a high-technology setup. You have the best gear. It kind of reflects
that in your visuals: your visuals are clean and you can freely organize them." The verbs are talking, typing prompts,
spinning, shooting and moving windows. (user, 2026-12-14) "this is a game that you play by switching between tabs and
yelling at your computer". A strong player can snowball: (user, 2026-12-14) "if you are incredibly good, you can get
yourself on this super virtuous cycle and just absolutely take off and finish it very quickly."

### The channel's name

(user, 2026-12-21) "I'd like you to choose your channel name at the beginning (you are shown a login screen for
Streamr.tv which looks remarkably like Twitch :) Your fans will mostly refer to you by that name; we make a single small
haiku API call to get some likely nicknames in case somebody types in some random shit."

Every new run opens on the login of Streamr.tv, a made-up streaming site, before anything else. The channel name field
has the keys, with the last name used in this browser in it, selected: Enter or **Log In** keeps it, and typing replaces
it. An empty field is Claudeus Maximus. (user, 2026-12-21) "No password. Empty name should be Claudeus Maximus. Name
being the run's is fine; it should simply suggest the last name you used on a new run." A name is 1 to 25 characters a person sees; control characters, line breaks and characters that cannot be
drawn are dropped, and braces are refused, with the reason beside the field.

A reload of a run in progress does not ask again, and **Log out of** the name on the pause card brings the login
back to choose another, with the run waiting behind it. Chat calls the channel
by its name, and on about a quarter of its lines by a nickname (the same line the same way every time). Mail greets it by
name, and the inbox is its address. Played as xQc, every line reads as it always did.
At login the game sends the name once to its own server, which asks a small model for likelier nicknames; until they
come, and whenever the server cannot answer, the game uses nicknames it makes itself, and says nothing.

### A run

A run is VIBESLOP built and published, a stream day at a time, and the day you publish is the score: **Early** by day 8,
**On time** by day 17, **Fashionably late** after that, and no day is too late. No day is the last and nothing fails the run.
(user, 2026-12-21) "The deadlines Be generous enough that even when you're figuring it out the first time, and if you're
not great at video games, you can do it." `docs/BALANCE.md` has the days the scripted players publish on.
(user, 2026-12-19) "let's not have a time limit or fail state. if you suck as a player or didn't realize the uprade menu
existed you can still brute-force it." Each day has three phases.

1. **Before the stream.** On day 1 you set up how viewers see and hear you, and nobody mentions code all day (user,
   2026-12-22: "for the first day you aren't vibecoding at all"). Day 2 opens with the cutscene about the new model, and
   from then on there is a terminal. From day 3 the night's **Go live** goes straight into the next stream.
2. **The stream.** It runs from 12 PM to 12 AM on the top bar's clock: six real minutes, at two clock minutes a second.
   Midnight waits up to ten seconds for a wave being fought in Deadwatch or a big scene under a light, and for a line you are
   typing until you have said it and chat has answered, or have not touched it for a minute. And it waits for a game of your
   own that you have your hands on: you play it to its end, 90 seconds at most, and the clock says "Finish it."
   (`overtime()` in `sim/systems/clock`). While it waits for a line or a ride nothing is earned or built and
   nobody comes. From 11 PM on the clock says that the stream ends, and runs empty.
   Reaching a new build gives no extra time (user, 2026-12-14: "completing your game does not grant you time bonuses").
   Esc pauses. The pause card can end the stream early, which only costs you the rest of the day, set how prompts are
   typed, start a new run, or log out.
3. **The night**, on the same grid: the clip of the day where the stream was (your bored face on a day with none), one line about the day, how far the game and
   the next guest have come, and the day's receipt where chat was, with what you talked, faced, answered and missed under
   the money (day 1's has the money only). The clip is the biggest moment viewers saw, with the face you had: a big win, a
   match's end, a crash and ONESHOT play again. **Go live** (Enter) starts the next day.

**Day 1** is Streaming 101 (user, 2026-12-22: "play a game, make exaggerated facial expressions, call out superchats /
key subscribers"), and it never works against you. While you set up, early viewers already talk in chat, and what you
type into the Say box is said by your VTuber in the voice you picked. Live, a white line under the stream teaches one
thing at a time: play a game, be thrilled and be furious, and say two names. You play first, and again before each of the
other three: they come when a wave of the dead is over and you have seen its scoreboard, or at the machine after eight
balls and a quarter of a minute, once they are down; after 40 seconds for somebody who hits nothing, after a minute for anybody, and never while
you type or a light is on. The first half second a lesson takes no key. For the faces, yours fills the stream and chat
says what it thinks of each. For the names the game stands still, and with no microphone any key writes the line the Say
box offers and Enter says it. Then the game comes back with its keys, full health and a count-in of two seconds, after
the faces from where a match begins. No wave comes while a lesson is due, however long he types before it: the next is counted in
on the scoreboard after it, from three. Until all is learned the match is an easy one: waves of four, five and six, nobody goes
down, nobody comes from behind, and with nobody in sight the next of the dead climbs in where you look. All day no fan leaves for a silence, nobody
mentions code or the game to come, and nobody calls you AFK in the first twelve seconds of a match you have just been
handed. Five seconds after "That's streaming." the game takes the line's room, the clock comes, and the day has 30 seconds
left (`sim/systems/intro`).

Nothing runs overnight. Mail sent overnight waits for you at dawn, and gifted token credit is gone at midnight.

No screen says when the game will come out: the day is named once, on the ending. (user, 2026-12-21) "my vision is that,
fundamentally, it's sort of a more relaxed experience. You're role-playing as a millionaire, highly successful streamer.
It's going to be kind of fun. It's going to be kind of chill."

A stream also ends when chat leaves: interest that stays at 0 for 15 seconds ends it, and the rest of that day's stream
with it, though never within five seconds of a hit in Deadwatch (`AUDIENCE.hitHoldSec`). That is a dead stream. Day 1
cannot die: its interest never falls under 40. Day 2 holds its opening value while a new player reads the
desk, and after that it falls slowly at first; every other stream holds it for ten seconds (`AUDIENCE.openHoldSec`). A
later day opens near the middle, pulled part of the way toward where yesterday closed. A dead stream costs fans and nothing else, and no number of them
ends the run. (user, 2026-12-19) "If you really run dead streams and burn yourself into poverty you just lose audience
each time and you do have to play deadwatch to build up a critical audience again. but you can do that" Its night says
when chat left, how many fans left that day, that nothing else was lost, and the way back: Deadwatch is free, and Alt+3
puts it on stream. A night that closes with too few fans for a stream to pay for code says the same, and how far the climb
has come (`ui/screens/wayBack.tsx`). Live, with the money gone or interest under 20, the line in the top bar
says so and names Deadwatch ("Chat is nearly gone [Alt 3] Deadwatch is free"; `ui/live/WhyLine.tsx`). Day 1, whose floor keeps chat from leaving, keeps the reason's own fix
under 20. With your hands already on Deadwatch and the money gone, the line sends you to nothing that costs money: "You
burned it all [T] talks". It never sends them to code that is on hold for money either, whatever the interest: "Code
waits for money".

The game saves itself. A reload or a closed tab brings the stream back paused at the second it left, with the playtest
that was running. Your microphone and camera stay off until you turn them on again.

**Starting over.** **New run**, on the pause card, asks once, "Lose day N?": **Start over** (Enter) discards the run and
opens the login, then day 1, and **Keep it** (Esc) closes the question.

What a run is about ends when you press **Publish** in the Roblox window, and only then. That press is the score, whatever the clock
does after it, and the stream stays live for the better part of a minute more: he puts it on Steam (user, 2026-12-31: "there's a
cutscene where it shows you uploading it to steam and the reviews and wishlists start rolling in for 'overwhelmingly positive'"). The mouse, with all
the hats he found, comes down on the button on top of the Heap. A sober page, `big_cheese_final_FINAL_v7.zip`, a bar that stops at 97 % (and hangs there for whoever pressed before all of the show was ready, 16 seconds at the most). A check for slop goes over the
island and finds 14,212 pieces of it; Greg, the ox of the first game, is on the list, and the arrow takes his tick away. **Take it out**: a cone, two flamingos, and then all of it goes, the mountain
sinks like a cake, and there are a green hill, a mouse and an ox. Up through a cloud, and there is the finished game, in three pictures and one day: his wheel comes by among the flowers at sunrise, he rides along the hay over the sea of clouds, and in the evening he stands on Greg and looks at you. **Release**: the page turns over, and nothing happens. One cricket. Then a wishlist,
and the first review, from mom; then all of them, over the edge of the window and over your face, each wishlist a note until they are his tune, up to *Very Positive*, 94 %. Somebody with 2,114.6 hours writes that it gets boring,
and thinks better of it. OVERWHELMINGLY POSITIVE. Then the set switches off.

The two buttons are yours (Enter, P, Space or a click); the show stands still for each, and after four seconds it goes by itself. Whoever has seen it once in this browser may leave it with Esc, which else pauses it as
always. How many wishlists and reviews there are in the end comes from the viewers (`comesOf`, `launch/timing.ts`), and the days after go on from there. Chat goes along with every beat and types nothing in the two silences; the light wants THRILLED at the end; your
face looks at what everybody looks at. The pictures are of whole worlds and are got ready from the moment everything is tested (`launch/ready.ts`): where there is no WebGL 2, or one of them is not there in time, the same beats are drawn (`launch/steam/Drawn.tsx`), and with less motion they are stills.
The shop is called Steam and is ours to look at: a kettle for its mark, dark where one sells and paper where one buys. Then Streamr.tv, where every channel of the first screen plays your
game, the finished one, each in another place and at another hour of the alp (clips of sixteen pictures taken from the game, `launch/strips/`; the AI's own is no better for it), and yours is OFFLINE, until a key. Then the picture to post: the finished game, he on the ox in the last sun (`builds/titles/Alp.tsx`), with its
title, your channel's name and your face on it, a line about something this run did, and the run's receipt (its longest
fall, the bugs found, how often chat typed FASTER, the best score so far). Both fill a window of any shape
(`launch/unit.ts`). W there begins to play it, in the same picture, and Esc leaves it. **Keep playing** (Enter) is the next day; **New run**, the second button, asks once. A reload in the show comes back paused at its second, also while it waits for a button, and after it to
Streamr.tv, until you have pressed one of the two (`launch/`, `ui/screens/EndingScreen.tsx`).

Nothing else ends a run (user, 2026-12-19: "let's not have a time limit or fail state"): no day is the last, and dead
streams in a row end nothing. Each dead stream costs a fifth of the channel's fans at once (`AUDIENCE.deadStreamFans`),
down to a floor of 2,000 (`AUDIENCE.fanFloor`), and money is not fined. The way back is Deadwatch, which is free. Under
the 40,000 fans a channel starts with, the people who left come back to a stream chat likes well enough
(`AUDIENCE.comebackFrom`), and the better it likes it, the faster (`comeback()` in `sim/systems/audience`): nearly all
of them for Deadwatch, half as many for anything else, and hardly any for a slot machine. It takes the play and the talk
together: Deadwatch left idle or on autopilot wins none back, a silent stream few, and talking alone none.
That climb leads to the critical audience, about 34,500 fans, where an ordinary stream's income pays for one terminal
again.

The best score is kept for each class of senses you played with: keys only, microphone, or microphone and camera.

### After Publish

(user, 2026-12-31) "when you "beat" streamer mode you get a version of the mouse game that is super polished and people like watching [...]
Anyhow, you can continue playing; there aren't any more claude upgrades". **Keep playing** leads into the next day, noon, live: the same channel, chat,
fans, money and things. The score and the best were taken at Publish and nothing touches them again. These days have no goal and no last one; New run is on the pause card as always.

- **The game's window has the finished game in it**, with its name, **Play** (Enter), and what you have got to in it. Playing it is no test: there is nothing to
  report, no stamp and no Publish. It ends when you leave it (Esc), midnight waits for it as for any ride, and the next time you go on where you stood, with your
  hats and your bells. Which game that is one word says, `FINISHED` in `builds/ladder.ts`: the alp (`world/alp/`). While nobody plays it rides by itself, its name over it for the first seconds.
  From Release on nothing shows the island any more: wherever the finished game stands still, until its first live picture is there, without WebGL 2, on a tile, on the shop's page or in the night's clip, it is that one picture of itself (`builds/titles/Alp.tsx`).
- **People like watching it.** With your hands on it interest goes over 95 and stays there, on every day; silence and a bored face still cost. On autopilot it
  is worth a good deal less. Everything else is worth what it was. The channel may grow to a million fans now.
- **Claude has nothing left to do.** He lies in a deck chair where the first terminal was, once. You can still type to him (Alt+4): he answers in a line and does nothing
  (`content/chair.ts`). No prompts, no costs, no Fast, and Claude Auto-Spin is no longer for sale; whoever has it keeps it.
- **Where the other terminals were is the shop's page of your game** (Alt+5): wishlists, reviews, who plays it now, and the reviews as they come in, one
  every few seconds, faster while you play. Half of them have seen what you have just done: a fall and from where, a hat, a bell, a wobble, the slot machine, your
  face, somebody at the door. On the stream it is worth more than your face alone; Up and Down go through the reviews there and Enter reads one out loud, which is talk
  and which they notice. None comes twice on a day, nor one about you on the day after it. A round number of copies or of reviews is a moment for chat.
- **It sells by itself**, most while you play it on the stream, half as much on autopilot, a third while something else is on. The night's receipt says how
  many copies.
- **Everybody else goes on:** Gacha Gamblor, Deadwatch, mail, guests, rainbow names, the lights, what a day has of its own (once all of it has been it comes round
  again). What speaks of making the game, or of when it comes out, is silent: in chat, in the mail, with guests and visitors, in every label. In its place chat is
  proud, spoiled and still rude, ten letters come (a publisher who always believed in you, your mom, Gary's boss), and guests ask about what they see.

### Three stages

The owner described three stages: chat likes vibe coding at first, then wants to be entertained, then likes it again
once the game is nearly done and progress depends on playtesting. (user, 2026-12-14) "They will be interested at first
because it's novel but that novelty will wear off. You can switch fully to streaming your vibe coding when you're near
the end, when your game is nearly complete and a lot of the progress is dependent on playtesting." No script makes the
stages. They come out of how each source is worth more or less to chat:

1. **Early.** Code on stream is new to chat, so a terminal on it entertains. Code's freshness wears while it is
   on stream, and over the whole run. Off stream it comes back only to where that day began.
2. **The long middle.** Code bores chat. You carry the stream with Gacha Gamblor, Deadwatch, your voice and your face,
   while Claude works in windows off stream.
3. **The end.** The build in the Roblox window is worth more the further VIBESLOP is built, more when you play it than
   when it drives itself, and fresh again at each new build. Publishing needs clean playtests, so the end of a run is
   playtesting on stream.

Each new build is also a first look. Chat has not seen it played, so its first playtest on stream is worth watching
however early the build is, about as much as fresh code. The first look holds through the build's first lap and a
half of playtesting on stream, then wears off over about a minute, and an early build's next playtests are worth
little. Its title is a first look too. A playtest just over goes on holding chat for half a minute, so there is time to
type the fix. A late build is worth more than its first look, so
late builds stay the best thing you can show. The bugs a playtest shows are moments chat reacts to.

A guest event is the exception: while a guest is on call, code on stream is the best thing you can show.

### Chat's interest

Interest runs from 0 to 100 on the top bar. It follows the stream's entertainment, a few seconds behind. Under 50 it falls
slowly whatever is on: a minute from there to 0 (`AUDIENCE.fallMost`), time to stop and think, read a letter, or see why and
do something about it. The entertainment is what the stream shows times how you engage, five factors multiplied together:

- **Content.** Each source's share of the stream times what it is worth now. Gacha Gamblor is worth what a ball costs,
  for the channel that watches it: $20 is a show to two thousand fans and pocket change to a hundred thousand, and a
  show needs a crowd ("The two games" below). A still machine is worth less than nothing. Deadwatch is worth your skill
  and chat's excitement to see it back, and idle or autopilot play is worse than an empty stream. Just chatting, your face alone, is worth
  a little, the inbox less, and an empty stream nothing. Every game wears while it stays on stream and comes back off it.
- **Talk.** The share of the last few seconds you talked, up to a cap. A prompt being typed is half a talk: chat reads
  along. Silence holds this factor at its floor and never takes it to zero.
- **Face.** Looking happy most of the time scores best, and swings to frustrated and back add more. (user, 2026-12-14)
  "the most entertaining is if you cycle between happy and frustrated a lot. But being happy most of the time". A
  neutral face held for a while before the camera reads bored, which costs, and so does long frustration. On keys the face
  reads bored once nothing has been touched for 30 seconds.
- **Chat.** Whether you have answered anybody in the last minute. A question you leave costs nothing.
- **Two tracks.** Talking while you type prompts fills a combo. A full combo is a moment: chat spams "HOW". Reading your
  prompt aloud is one track, not two.

While interest falls, sits on day 1's floor, or is stuck under 25, one line in the top bar says what holds it back
most and what to press: a game idle on stream ("Gacha Gamblor idle while you type", Alt+Enter puts the code there),
Deadwatch played but read as autopilot ("Deadwatch looks like autopilot", then "aim at them" for spraying, "move your
aim" for a frozen aim, "shoot at them" for no shots), nothing on stream, a build that drives itself while there is
something in it to play ("Flip Lot plays itself"), nobody talking (while you type with no
microphone, Alt+1 and a Say line), a bored face, somebody who waits for an answer, balls the machine itself calls small ("Chat wants a bigger ball": the next
bet is `]` away and the money can stand it), Deadwatch that chat misses, another source that would hold chat better
than what is on played by hand, counting the talk the move costs (keys moved into a terminal cannot call out), the duller
of two things that share the stream ("Old code takes half the stream", Alt+Backspace takes it off), or a guest who has
gone. It sends nobody to what breaks a sponsor's deal, unless the money is gone, and then it says the deal goes.
Falling faster than half a point a second it always has a reason, the largest there is however small: a face that says
nothing, something chat has seen enough of, or only that chat calms down. Under a light the sign says it instead. While you
drive a playtest, a line whose key would take your hands to another window names no key and says "after the test"; T
and the face keys stay. In a stream's first seconds, while interest is held, it says nothing. A line shows once its reason has lasted 1.5 seconds, holds at least 4 seconds, and changes only to a
reason that lasts; while it is up, falling stays a reason until interest rises. With no such reason, the same place says
why the stream does well while you play Deadwatch to an excited chat: "Deadwatch excitement", a bar of what is left of
it, and how many stream hours of play that is; never while interest falls. `sim/systems/audience/why.ts` reads the reason off the factors above;
`ui/live/WhyLine.tsx` words it. What lifts interest stands beside the number itself: the points of what he has just done ("+2 you answered"), or, while it climbs, what has
grown most in the last seconds ("▲ you talk"; `ui/live/lift.ts`).

Moments are things viewers see happen: a Jackpot, a death in Deadwatch, a donation, a crash in a playtest, the first
look at a new build. Each stays open for a reaction for 2.5 seconds (`AUDIENCE.reactSec`). A face change, a yell, an
exclamation ("let's go", "no", "what") or a face key (= or -) reacts. A big moment nobody reacts to costs interest, and
chat writes "no reaction??". The night summary counts the moments you reacted to and says how, by the senses you have
on: "like a jackpot or a kill: = or - within 2.5 s".

Viewers follow interest and your fans. They leave faster than they come back. When viewers outnumber your fans, some
follow the channel, and when they fall under, some fans unfollow. Fans carry over between days and open bigger bets at
Gacha Gamblor.

### Money

(user, 2026-12-14) "For streamer mode you have a lot of money, like you are making a lot more money. ... But your money
only lasts as long as you keep your audience's attention ..." A run starts with a balance, and it moves like this:

- **In.** Subs and bits, a steady trickle that grows with viewers and, more slowly, with interest. Donations, which
  grow faster than interest, so a hyped chat is rich; with a guest on call chat tips half as much, for it watches the
  guest. What a shout-out draws: gift subs, a donation, a raid, a hype
  train. Mail: Streamr payouts, sales, sponsor deals, each paid in proportion to the viewers it comes to. Gacha
  Gamblor's payouts. The lava lamp's night.
- **Out.** Claude costs money for every second a terminal works. There are no tokens to buy ahead: xQc pays by the API.
  Fast is about twice as quick for more than twice the money. Gacha Gamblor's bets, Claude Auto-Spin once, what you wear, and the link
  in a scam mail.
- **Credit.** Gifted token credit, from mail and guests, pays for Claude before money does. It is gone at midnight.
- **The morning after.** Whoever wakes up with less than $15,000 finds a letter from Streamr with the rest
  (`INBOX.advance`: "We can see your balance"), once in three days at most (`advanceDays`). It does not come after a dead
  stream, nor to a channel under the critical audience: there Deadwatch is the way back.

Money is what limits a player who plays well (user, 2026-12-14: "money is your primary limit"; 2026-12-21, on making it
so by a bigger job per prompt and dearer agent time together: "Yeah I think that seems fine"). One terminal at work costs
$72 a second and a prompt keeps it at work for two minutes, so a stream of a few prompts burns tens of thousands of
dollars, and a second terminal or Fast always burns more. Being out of money is the edge of what you can burn tonight and
never more than that.

Money never goes below $0. A job starts only if the balance covers its first 10 s (`AGENTS.startGuardSec`), and a
running job waits when the money runs out. Jobs on hold go back to work one at a time, each once the
balance carries it and what already runs for 30 s (`AGENTS.resumeSec`): the money that comes in till then stays yours, and
PAUSE IT keeps it all. A new prompt can start a job on its 10 s while held jobs wait for their 30 s. While jobs are on hold for money the top bar counts no "Burned in": the money already ran
out for them, and they spend nothing till it is back. A start the balance turns down says what it needs, what you have, and whether
Regular would start it now; when it would not, it says that Deadwatch is free,
as a job put on hold for money does. Going broke never ends the run, because Deadwatch is free. The day's receipt bills the whole token use under TOKENS and gives back what credit paid
under PAID BY CREDIT, so its lines add up to NET.

No mail says you used Fast: any mail that can come to anyone is true for anyone.

### Silence

(user, 2026-12-15) "Silence doesn't end a stream but people do ask, 'Are you okay?' People react to silence. You don't
have to be talking all the time but people will start wondering what's going on. You'll start losing followers and
they'll say stuff in chat."

- A short pause is free. After a few seconds of quiet, a "..." bubble shows over your face.
- After a longer quiet, chat starts asking, harder each time: "are you ok?", "mic muted?", "is he afk", "hello??". When
  you talk again, chat sends one relieved wave ("HE LIVES").
- After a longer silence still, fans start to leave, a few each second, and stop the moment you talk. The top bar shows
  the loss as it happens, and the receipt has a line for it. A pause for breath costs nothing, and minutes of silence
  cost a share of your fans.

### The desk

The live screen is one desk at the size of the browser window, right from 1000x600 up. Nothing on it overlaps or floats.

- **The stream**, 16:9, by far the biggest thing. One thing fills it, or two share it side by side, half and half or two
  thirds and a third; it never has a hole. Your face is cut out over its bottom corner, and what is under it makes room:
  a log writes round it and round what you say over it, a slot machine stands beside it, Deadwatch moves its health and its gun's readout, a build its
  buttons, and the mouse rolls beside it. A game with a third of the stream has no room to give, so the face is on the other
  side then. With nobody in front of the camera, words and readouts take the corner back; the mouse stays where he rolls.
  What chat gets from a source goes by its share of the stream, your face aside. Before anything is on it, it says "This is streaming." (user,
  2026-12-14): "there's a box that takes up the left-hand side of your screen and that just says, 'This is streaming.'"
- **Chat** beside it, always whole. What waits on you and private notices take their place in it.
- **The work row** under the stream has three places for what is off it, always in the same order (after Publish: Claude, the shop's page in the middle and widest, and the rest). A terminal is a card, a
  game a still picture, the mail a closed envelope. Your own game's says how far the next build is, and once it is all built
  what is left to test; a new build has a place of its own, with its title on it, until you open it. With more things the
  games and the mail share a place, and with three terminals they fold into small squares. The mail opens there as a
  letter; a terminal that asks or crashes beside it is a whole card, and a crash
  with only a square is a red ":(". A tall window has room for more lines of places. On day 1 the
  line that teaches has it, and after the lessons the stream, or the games while none is on it.
- **The top bar:** LIVE, chat's interest, viewers, money and its rate (or "Burned in 0:40" when it would run out within a
  minute), then one line with what to do about interest, and small at the right the four layouts, the microphone, the
  camera, the sound and the clock.

**Arranging.** Drag a tile onto the stream: its left, its right, or its middle to fill it. Drag what is on the stream to its
other side, out of it, or onto a tile, which takes its place; a pill at its top carries it, a terminal's own name does. Drag
the seam between two. Your face can be dragged onto a half too. Nothing is refused, and the outline shows what a drop does.
A click on a game's picture puts it on the stream.

**One thing at a time is loud**, solid amber with its key: a wrong turn, a guest at the door, a permission prompt, a new
build. The rest wait as outlines, each with its time. At rest nothing else wears a key; hold Alt and everything does, with what else it
does to the thing in hand.

**The state of the stream is in the stream.** The wall behind it all glows in the colours of what is on. Over 80 interest it
warms; under 20 the colour drains out of everything; at 0 the seconds left stand on the stream a third of its height, with
the one key that saves it. A light floods the wall, the top bar's line is quiet, and your face grows for it, over whatever
nobody needs then: never over what has the keys, a question, a big win, a match's end or a crash. With one of those on both
halves, or a guest over your head, it stays small.

The four layouts:

1. One thing fills the stream: what has the keys, else what is on.
2. Half code, half Gacha. (user, 2026-12-14) "you could do half Vibe Code, half Gacha". With another game on the stream it is that game's half.
3. A game big, the code beside it.
4. Your face fills it.

In a smaller browser window the screen says **Too small** and a live stream pauses, until it is bigger or you press **Play
anyway**.

### The windows

**Terminals** (`claude 1` to `claude 4`). Each terminal is a Claude Code session on VIBESLOP. On the stream it shows a bar of
the prompt's three passes, the feature it is on with the seconds left, the log, and the line you type; as a card in the work
row, the same without the log.

The little Claude of ONESHOT lives there. He works his way along the bar and plants a flag at the end of each pass, sits
down with a coffee when you PAUSE IT, turns his pockets out when the money is gone, and drops off the bar in a crash. With
nothing to do he sleeps; on the stream he does it large, under the last thing he said. When a feature is finished he lifts it
over his head for everybody to see.

The prompt line holds a suggested prompt in xQc's voice, which stays while its feature needs work. You type it letter by
letter, or, set so on the pause card, any keys fill it; the run's first prompt takes any key either way. It goes from white
to gold as the prompt gets stronger, and Enter's cap lands on it when it can be sent. Why Enter did nothing stands right
over the line. The switches (**Fast**, **PAUSE IT**, another terminal, with what one costs a second) stand under it while it
has the keys, on a third of the stream at its foot beside your face, and come with the pointer otherwise; the line does not
move for them. On a card they come only once the pointer has come to it as it is: what an answer leaves under the hand that gave it is
nothing to press, and its second click is none (`ui/desk/hand.ts`). Things that want you take the terminal in big type, at the log's foot; with no room for that beside your face
they take the terminal whole, over your head:

- **A wrong turn.** Claude marches off the other way. The prompt line becomes the steer. Send it in time, or the wrong turn
  lands, costs points and may bring a bug. The prompt comes back when it lands; the steer's last keys, still coming,
  and its Enter are dropped until you pause typing, and the line over it says "Too late".
- **A permission prompt.** Claude stops and holds the question up until you answer, over midnight too: 1 allows, 2 denies, and with nothing typed Enter allows, as the dark button says. Allowing a risky
  command can blow up the pass, and denying a safe one can bring a bug.
  From day 3 on, or after twelve times Yes, a third button stands under the two, on 3: **Yes, and don't ask again** (see
  "Claude"), and each Claude asks something in his first seconds of work that day. Which buttons a question has is settled as it comes up, and in its first 0.4 seconds it takes no answer: that
  press was meant for what stood there before. In a low row, as in a laptop's browser, the question has the place of "Allow?" and of Claude, so that it
  stands whole.
- **PAUSE IT** stops every terminal, and nothing bills while it holds.

A prompt sent while he works waits in line (`Terminal.next`): his card wears a +1, and he begins it 1.8 s after he is done, when the money is there. One more on top of
that, unless he gave himself the work ("Claude"), slams him: Claude re-reads for a while, billing and making nothing, and the prompt you
typed is spent. The work already done stays. Each slam in the last 20 seconds or so adds a second, up to six. Once what you
typed over a job is long enough to send, the terminal says "↵ he does it next", or, with one in line already, "↵ interrupts Claude". You start with one terminal and can open up
to four, for nothing.

**The Roblox window.** It joins the work row with the first work that lands, titled with VIBESLOP's current build. With no
playtest it drives the build on autopilot, in full colour, under a small **AUTOPILOT** and with none of the build's HUD.
At its foot stands one big **Play**, with how far the next build is, or what is left to test. W, A, S, D or an arrow
pressed there makes Play jump. When a playtest would test nothing, Play is small and grey and says why: all tested, bugs to
fix first, or what is still being built.

**A new build is an event.** Its title, drawn in its own style (`builds/titles/`), takes the whole stream for five seconds,
over whatever is on it, with your face in front and the wall in its colours, and chat sees it for the first time. It waits
for a breather: never in a Deadwatch wave you are fighting, a playtest, under a light or a wrong turn, nor while you type.
Until then the desk shows the build before; Play pressed meanwhile brings the title at once. A title still waiting at
midnight opens the next stream. A Deadwatch match stands still behind it.

**Play** (Enter) starts a playtest: the current build with exactly the
unfixed bugs switched on, driven by you while the window has focus. Press B, click the game, or press **Report a bug**
within a few seconds of seeing a bug: a red chip beside the button counts them, the button itself says when there is
nothing broken, and nothing covers the game. On the cheese the height stands over the
picture, the keys stand where you need them, and the clock for the test's last 15 seconds. What happens is written close to where it happens, in the logo's
letters, clear of him and of all else that is written there, and gone in half a second: THUNK, BOING, HONK, BONK, SPLASH; and
how deep he falls counts beside him while he does. A fall that costs him a whole game says AGAIN as he sits. Words report one
too: say what broke, or "bug", in the line over your face as well, and while chat has your keys the Say box offers a line that names the bug on screen. Words
you say are timed from when you said them, not from when the recognizer, about a second behind, passes them on
(`SENSES.heardLateSec`). Esc stops, and so does **Stop**, which comes with the pointer at that corner. While another window
has its place on the stream a playtest stands still, and its card in the work row says **Paused**: it goes on from there.

**What a bug is, the game says itself.** Until you have reported two in a run, chat calls the first ones by their name ("is that
on purpose??", "B IS FOR BUG"), and Report a bug turns yellow and jumps while one is on the screen.

**It ends in stamps.** The playtest's last picture stays, and every feature that came through is stamped on it, WORKS and
its name, crooked, half a second apart, each with a thud that shakes the stream, while the count goes up: 3 of 8. A bug you
reported gets a red one, IT'S BACK if its fix did not hold. Then one line for five seconds, "2 working, 1 bug found", or how
the playtest ended, and the autopilot is back; Enter plays again at any time. The first time you finish a build the green
light comes on with them. So it does when nothing is left to test in all of VIBESLOP, and a gold one lands over the others:
SHIP IT. From then on the window is one thing, **Publish** (P), gold and as wide as your face lets it be, with the mouse on
top of it. While it stands on the stream nothing on the desk is loud, interest holds, nobody leaves, and chat has one wish.
Play is there with the pointer or Alt. Publishing ends the run, so the first press only asks, and a second while the question
stands does it. Before all is tested P says how many features are missing.
The button on top of the Heap is lit green while this climb can finish the game. Rolling onto it asks by itself after SHIP IT,
so that one P publishes.

The builds get better with the build points, and each is a playable game (user, 2026-12-14: "you are going to have to
make the partial games because one of the steps is to playtest them"). One game after another is being made again on the
engine of the open world (`src/streamer/world/`), where the mouse drives from the first one on; `ENGINE` in
`builds/ladder.ts` says which are. In those:

- **There is no time limit.** A playtest ends at the goal, with Esc, or never; only the autopilot has a cap. The day goes on
  meanwhile: Claude finishes what he is on and then sleeps and costs nothing, unless he may do as he likes ("Claude"). Chat has seen enough of one long round of an early game after
  two minutes or so, which lowers the income and ends no stream; a round won makes the next one a first look again.
- **The next round is another one.** The game is told how often its goal has been reached before (`build.reached`).
- **Midnight takes nothing away.** The playtest files what it had earned, as Esc would, and on the island the next one goes
  on where he last arrived (`build.stood`), until a goal or a new build. The hats he found are his for the run (`build.hats`).
- **The island gets its colours by testing.** MOUSE GAME (1) is grey; each feature of the cheese games tested paints one place more,
  in the order of `ISLAND`, and 1.0 has them all.
- A new build that is ready while he plays waits for him, and says so beside Esc.

The first five are prototypes. Then he has a new idea, deletes them, and the rest of the run is one game: (user, 2026-12-27) "let's make the final game like that; we can
keep the car games as a prototype just like how the oregon trail-esque version is the first prototype".

| Build | What it is |
|---|---|
| Baseplate | An empty place. |
| Trail West | Take the wagon west and as many oxen as will stay on it down a river. It looks like 1985. |
| CAR GAME (1) | Drive to the green thing, three times. Everything is cardboard with its name on it, he believes what it says, and he makes every sound with his mouth. |
| Cone Rally | Two laps, in later rounds three, against five ducks who take it seriously. Whatever was not made in time is a cone. |
| Flip Lot | Land flips for points. |
| Last Exit | Pack the family into the car, what does not fit goes on the roof, and drive the tower 1,500 m away from a storm that eats the world. Everybody talks. |
| MOUSE GAME (1) | A mouse on a wheel of cheese, once round a grey test course to a green cube that is afraid of him. From the second round on there are several, and a mouse's own arrow points to the next. |
| Big Cheese (beta) | Roll the cheese up the Heap, everything he ever deleted, to the flag half way: seven short acts, and in each something else wants to tip him over. |
| Big Cheese 1.0 | The whole Heap, to the button on top; the first time a last window stands before that, and an arrow. |

Drive with W, A, S and D or the arrows. In the air, let go of up and press it again to flip, and left and right spin; a
car with its keys let go turns back onto its wheels. H is the horn. 1 and 2 answer a stop's card.

In Last Exit the same keys pack first: Space shoves the thing into the boot, or over the roof when there is no room, A, D, W and S
move it (W past the top row puts it on the roof on purpose), E or Q turns it. On the road the tower leans out of every bend, and
the family hang out of the windows on the side to steer to and scream it. The storm never ends a round: it takes a few things, and
Grandma has a handbag. P is the pause. Rounds: evening, with a piano at night, with a cake, and home again after the storm.

Big Cheese opens on its title, in letters as tall as a house, until you press anything; then you roll through it, and the whole island
lies there. That is each build's first playtest. Every later one begins in the sky, over a place that has its colour and that you have not been
to: six seconds of falling, and the keys steer. If it got the colour since you last played, it is still grey, and the bucket comes as you land.
1.0's rounds have their sticker there. When you have seen them all, or left with Esc before the goal, you begin at the title or where you were.
**The first minutes** of somebody new in 1.0 are a little play, on this plate and on Big Cheese's own page: he goes through his title, a letter comes down beside him and shoves him over to just past the edge (time slows, he looks at you, and whatever you
press or do not press, he comes back and is thrown on), then the dummy gets on, his arms out: he stands where the singing road ends, or comes sliding to wherever the mouse is, and is up there within the first twenty seconds. What he wants is large in the picture for a moment and then becomes the tag: his carton, which
stands open in sight, eight to twenty seconds away, and comes on small feet if nobody comes to it. Clack, he fits; and the box with eyes that sat on it is the first hat. While he still stands there Grandma sails down under her parasol and wants to the sea. The window comes before or after that, for three seconds, a rubber duck overtakes him and is bitten, and the arrow does something. One thing at a time; whoever goes somewhere else has the same
there. And whenever nothing has answered him for five seconds something comes to him: a ball of paper with a note in it, a duckling, a toy car that wants to race, a coin, a kite made of a newspaper. Who rolls into the sea without steering
is set back on the road by the scruff, by the arrow; down the mountain it takes nobody. After five minutes they come more rarely (`world/isle/first/`).

Nobody has to do anything on the island:

- **Whoever points roughly at a toy and rolls on is in it.** The last twenty-five metres before the loop, the cannon, the pins, the trampoline, the seesaws, a plank, the pier, the foot of the rainbow draw him in, as a funnel does a ball; a key to the other side, and he goes his own way (`world/isle/mouth.ts`).
  With nothing but W he comes from the gate of the stunt lot over the seesaws into the pins. The cannon turns its door to him, says where to, and counts from three. Whatever he does in the air there is a trick: a sheet of cardboard snaps up with its name and how many he knows now.
- **The race on the race track begins by itself.** Whoever rolls up to the gate the right way round has five ducks beside him, three cones fall off the beam, and it is one lap; the first one gets the golden cone. A balloon over him says which place he is in, a duck with an arrow on its flag brings back whoever leaves the track or turns round, and comes with a chequered one as he is over the line; behind that a board shows the winner's face and the order of all six, also to whoever comes in last. With nothing but W one is led there; into the pit goes only who steers into it, and he is a third faster for half a minute, with
  melted cheese behind him. A duck that overtakes him at another time looks round and waits: caught up, it drops what it had on board into his cheese. The bridge that is CLOSED carries whoever dares, and closes behind him; up the plank and on a ski tow one gets to the blue slide; under the missing bridge a coat hook takes his topmost hat, and flings it after him.
- **One road is only there to be ridden.** Behind the singing road the belt of a till takes you up a hill, and down you go on an old rug, round in tractor tyres, over two crests and out over the sea, half a minute, with a rubber duck on a soap dish always a little ahead. At its end your time hangs on a washing line, on socks. On the island's own page L (a button for fingers and pads) copies it as a link: whoever opens that rides against you, cut out of cardboard, and at the end sees who was faster (`world/places/runner/rival/`).
  Let go of Space where a hollow rises and it pushes you on. Holding only W gets you down; leaning with it is a good deal faster. At its end you are on the ring again, or to the right of it on the belt once more. Whoever steers past it, or carries somebody, stays on the ring.
- **Every ride ends with something happening to you.** A sock of your own time off the washing line lands over your eyes, the rainbow comes off its road and stands on you from ear to ear, a parachute opens when you are down, a duck has not let
  go of the hose. It takes a second and a half, you keep your keys, and nothing of it changes where you go. Whoever does the ride again within ten minutes gets another one.
- **The old west lies on its back until somebody comes.** Roll in through its folder and a bell rings: the houses of the main street are fronts and nothing else, and they swing up one after the other before you, those who slept on them fly
  out into the street, the lights between the houses come on, and last the mountains, cut out of cardboard, stand up out of the sea. When you are gone it all lies down again. It is always sundown there. Come
  near the mountains and they lie down before you: there is nothing there yet.
- **Hats**, thirty of them, four in each place, and one that only the arrow has. They stay on your head for the run, and at the end each one is weight: the button on
  the Heap goes down 2.5 m for every hat, and throws you back out.
- **The hat on top works**, and the others are only high: whatever sits uppermost does what it looks like. Nobody says so; he tries a new one himself. Propeller: hold Space in the air and he sinks slowly, and goes where he leans. Goldfish bowl: he rolls along
  the bottom of the sea, among paper weeds, sponges and lost buttons, and other fish come to look at the one in the bowl. Lamp: a squeak pulls its cord, and it is night on the whole island. Traffic light: a squeak, and whatever drives brakes, stands for five seconds and complains. Cowboy hat: every squeak brings an ox, up to five, who go exactly where he goes. Before water they stop, look at the sign that says oxen do not swim, and jump in after him all the same. Storm cloud: squeak on and
  the road freezes behind you, and an ox, a toy car or a row of ducklings who were in a hurry go by you spinning. Party hat: one squeak, and nothing stands before you any more for 24 m. Anvil: no wind and no duck moves him, and where he comes down things jump. Jack in the box: a landing throws him up once more. Windsock: the wind is always behind him, and takes along whatever lies loose.
  Duck: he swims fast and upright. Goggles: the next thunks are marked on the ground. Disco ball: dusk, coloured light on everything round him, and things hop on every thunk. Cardboard box: it takes a fall for him, once in 14 s. A click on a hat in the pause puts it on top. A fall changes the top one too, but
  not within 100 s of finding or choosing it.
- **The gap in the cheese is a pocket.** Six things lie about, each in three or four places; the first, a rubber duck, comes to you by itself in the first minute. Roll at one and the gap comes round and bites it; from then on it comes round once a turn, and each is another way to balance. A spring makes the jump on the thunk half
  as high again and bounces you off a landing. A bundle of five rockets pushes once a turn, and with the fifth goes off over you. A balloon lets you down slowly and the wind take you; one lies before a diving board over the bay of flamingos, and with one no edge can hold you or hurt you. A marker draws one line for a kilometre and a half, over lawns, bricks and the rainbow; all of it stays until ten minutes after the last stroke, one sees it from the sky, and the
  pause shows it on the map. A rubber duck calls ducklings, up to twelve. A toy brick goes through walls of boxes and whoever drives (the racing ducks fly like pins), and pulls to the right when you are slow. A hard fall or a long squeak has it out; once the pointer is yours, only the fall.
- **Lifts.** Whoever wants to go somewhere waves from the side of the road, and what he wants is on a piece of paper that he holds up on a stick: one at a time does, the nearest. Pass him closer than 5 m and he sits on top of your hats, and of whoever sits there already: Grandma on a cake on an ox on a cardboard box. Look at him and go by a little
  farther off and he runs after you with his arms up. The very first one jumps on from anywhere near. Six are enough, and the seventh shakes his head. What he wants comes up beside your ear when he is up there, large for a moment, and flies into the tag. That shows where one of them wants to go until he is there, or until somebody else's place is right before them, and how far that is; the number grows only while you really go wrong. He points there too, and leans over before a crossing, and at a fork a mouse nobody steers takes that arm; the wrong way he
  sits backwards. Over the place hangs what he has in his bubble, as large as a house, on a string. Nearly there, the mouse pulls up alongside by himself, he hops right into his place, those above him come down one, and for four seconds the two of them are one picture, on an upright phone too: light behind them, paper, a fanfare, and two or three words over them, each his own ("like new", "hardly dropped"). Grandma has been knitting all the way: something for his tail, with a bobble, and he keeps it. Before he rolls on somebody else waits within sixty metres and wants something else: the picture goes over his shoulder to that one, and from then on he is yours again. Ducklings and the pigeon wait on top of the bus stop's sign. Whoever falls off runs after the wheel and climbs back over it; whoever has had enough of that calls after you once, from where he stands, and waves at the next corner; whoever was passed by stands by the road ahead of you some minutes
  later, at a bus stop that says no. The ducklings never stay behind. The first ox of the cowboy hat stays with you as long as the hat is on your head at all, and finds you again wherever you fall to. (`world/isle/lift.ts`, `pile.ts`, `halt.ts`, `pair.ts`, `welcome.ts`, `next.ts`, `stops.ts`, `beacons.ts`, `feasts.ts`)
- **On the island** a key moves him in the next picture: he throws himself to that side, then the cheese leans, then the eye. He goes where the hand points: a thumb counts from three pixels on, twice as far is twice as much, and no road, hat or toy turns him the other way meanwhile; let go he keeps the way he was given, until a road runs along it. Swinging from bend to bend makes him faster than he can trot, a save in the last moment slows time and then throws him on,
  a landing on a slope down carries him on and a flat one costs a little. While he crouches a bright strip on the ground shows where the thunk will be, and before a hole crumbs in the air show somebody new how far he would get. Space once more in the air kicks the cheese all the way round under his feet: back on it he is faster, too late it lands across. In Big Cheese time all but stands in his first big jumps, the cheese itches and the key is there, until he has done it once, at most three times.
  If he goes over an edge slowly, or tips beside one, then sometimes (the first time surely, later about one time in three, never twice in half a minute) the cheese stays lying across it and he hangs from it by his paws. Any key you press pulls him up,
  and nothing is lost; press none for a second and a half and one paw slips, then finger after finger. His cheese weighs something: it goes flat when he comes down with it, and when he falls off it skids on with a dark streak behind it, rocks like a coin and lies there like a stone until he heaves it up. How high he fell from is seen in how he lands: a puff, the shape of a mouse in the sand, flat as paper on what is hard, through cardboard with all
  his hats. From very high he meets somebody on the way down, one of six. And a gull has seen it.
  One good move after another makes it roll better, up to four of them, and nobody says so; from 11 m/s on the cheese runs and leaves a smear of itself. After whatever goes well he looks at you, and so he does for a good third of the time when nothing happens: eyes first, then his head. Until your first five saves it goes over more slowly and walls forgive more, except up the Heap; the second fall in twenty seconds is over sooner. A fall ends on his face: he sits there turned to you, his helmet comes down over his eyes, he pushes it up and looks at you before he fetches his wheel; whoever has seen enough presses a key.
  Let go of everything and he has ideas, three seconds each, and each goes a little wrong (`world/hero/bored.ts`): on one leg with his eyes shut until he tips, a bite of what he stands on until he sees you looking, round after his own tail until everything goes round, the helmet thrown up and caught over his eyes, a spot polished until there is somebody in it and he slips. Every stop begins with another one. Over the gap in his wheel he hops, once a turn.
  The eye is close and low, so that he stands against the sky; it opens with speed, stays on the ground when he jumps, comes round to his face when he is about to fall, and backs off when he rolls backwards. Crumbs, dust, grass and smears answer whatever he does, and every road and path is a slab with a broken edge, sand blown over it and what broke off lying beside it (`world/ride/{body,flow,twirl}.ts`, `world/fx/`, `world/draw/{verge,hem,frays}.ts`).
- **Whoever is home has changed something, for good** (`world/isle/home/`), and nobody says so. Grandma has flamingos in rows behind her chair, and a double line of them that bows into a slide down the hill. The oxen lie
  side by side from the daisies to the railway, one back more with each, and at night in a heap. The ducklings give him a cardboard 2 for his free place on the grid and run behind him all the way round. The dummy stands at
  every crossing of the ring road before he gets there, and his two boards are right. The pigeon walks ahead of him to the nearest hat he has not found. The green thing's light on the Heap answers each squeak. Number 1 sits
  beside the jury and always gives a 1. It comes back with the next playtest.
- **The beach** (`world/places/coast/`) has its own hour, a clear morning with the sun low over the sea, and a sea that comes in: every eight seconds a wave stands up, lets the sun through, breaks and runs up the sand. One of them is twice as high as he is and
  has flamingos standing in it, their heads out; it leaves them on the sand, and all of them look at him. Whoever comes sees one as he arrives and one beside him on the water. They come from the ship out there, `FLAMINGO 40,000 PC`, which loses a carton before each. It pushes no harder than the others.
- **The long table** under the tree on the ring road has a place for each of them, with his own chair, his plate, and by day what he has left there. At night, and for five minutes after somebody new is home, they sit there
  themselves; until there is a cake eleven cones wait for one, and then they are the band. The small chair on the four books is his: beside it, without a key for a second and a half, he gets down and sits on it, the eye goes round
  the table once, and he stays until something is pressed.
- **The Heap is paper that missed the basket,** and on every sheet is something the streamer once wanted: `make me a car game`, `the ducks drive`, `not that many`, `ok good. now delete it`. It opens as he rides by, one sheet after the other, and crumples up again behind him.
  When he goes down on the till receipt all of the mountain opens at once, from the last game back to the first. Nobody has pulled a plug in there either: the screens run, the keyboard glows, and the old mouse on its back beside the pad answers a squeak.
- **Where it goes up** the cartons say: on the wrong sides `NOT THIS SIDE`, with an arrow drawn over it, and over the foot of the way one as tall as a house, `THIS SIDE UP`, with a chain of lights hanging from it along the first bend.
- **The way up the Heap** is seven balancing acts, one a layer of the trash, about a minute in all: a crooked plate with marbles rolling off it, three planks on barrels, tyres that
  a duck throws over his shoulder and that lean on him as they roll by, gusts (watch the flamingos: they lean before it blows), four canvases with nothing in between, hung crooked,
  so that each throws him over to the side on which it hangs low, a small storm that is glad to see you, rains the road to ice and sneezes, and a plank without an edge, with wind from
  both sides and boards that ring up a scale. Each of them wants an answer: whoever lets go is over the edge. A push tips him; the other key swings him back, for most of a second even when he hangs level, and whoever has caught
  himself beside the road rolls back onto it. The first slope is a joy ride for everybody: a kerb of toy bricks along its outside, each a note, and nobody falls there; then a duck goes over the
  first plank before you and shows what it does, and your two keys stand in the picture before anything has pushed you, and again in each act you have not been through yet, a moment before it pushes. **What you have reached stays yours:** whoever goes over an edge falls into something soft and is thrown back, within 3.5 s, a few
  metres before that, onto the same plank or canvas, with his face up the road, and for two and a half seconds nothing hits him; a tyre that comes just then leaps over him. At a spot where you fall again it pushes less, the third time the keys are
  there, and the fifth time the arrow lifts you over it and whistles. Whoever holds only W sees five acts, and then hangs from the arrow until he presses A or D: nobody is carried to the top. Whoever is back at the doormat and stands still there, or squeaks, is put back where he had got
  to: `Put Back` stands over it. Whoever wants off keeps the key down that led him over the edge, or turns to the valley and rides over it: what catches him throws him on down, into the meadow. Hats and Grandma make it
  push harder; in 1.0 everything pushes a quarter harder than in the beta and comes sooner. The way and all that pushes him have their colour while the mountain is still a grey
  plan. The other ways up, the pad, the tape and the cannon, are as they were.
  The beetle pushes his ball of paper up the outer side of it, and the middle is free. Where the road is gone he takes his hat off to whoever wants past, waits until nobody is on there or being thrown back,
  kicks the ball over the whole hole and runs after it (`beetle.ts`, `way/over.ts`). Whoever comes up behind him pushes too: then he gets on top of the ball, stays there as long as that one is close behind,
  and after 20 m of it gives him his hat. Tyres bounce off the ball.
  Coming down it rolls the mouse flat and takes him along once round; where the road is gone, or narrow, it leaves him where he was (`way/bed.ts`).
  At its gate his hats stay on the sticky tape, and whoever rode along sits on it and waves. Inside A and D no longer steer but keep him upright: the first plate hangs down under a battery, and nobody can fall there. Where he has to jump a space bar lies on the way: down with Space as long as he is on it, and up where it ends in green.
  A tag over the way says how far it is to the start of it, and then to the goal, in 1.0 with the climb (`games/bigCheese/Goal.tsx`): to whoever steers for the mountain, for some seconds after the window "Trash", and on the way up. It shows the button on the top, and until he has been there once it says `do not press`. The next playtest goes on where the act you had got to begins,
  after midnight too.
- **Do not touch the ground**, two so far (`isle/lines/`). A strip of red rind lies on the fallen billboard of `last exit` and on the platform over the wagon train of `trail_west_OLD`, and nothing says more. Roll onto it, and the band of
  the island stops and one instrument begins a tune; each thing you get to from there is a bar and an instrument more, and the next strip unrolls. The wheel on the land or in the water pulls the plug, and nothing else does. It goes on from any piece but the last one
  you had, and right before each hard one something throws you back up. The first: billboard, filling station, the mattress on the family's roof (they come for you), the kid's tree house (Dad has been waiting there, and nobody in the car looks up), a telephone wire across which the storm breathes, the ridge of
  the house. The second: three wagon roofs under way, hay, the backs of eight oxen of whom the last one gets up, a raft, three logs, the water tower. Where somebody drives you there is something to hop over, ropes with flags or a suitcase that has come loose. On the last piece
  everybody plays the last bar and turns to him, the storm with its whole face; he bows to them, and is glad with you. For good: a string of bulbs over the first, the wind wheel of the second turns under a long red rag. Your best run rolls along, pale, and the window called Trash shows how far you have come.
- **Small things** lie about beside the roads and on the plate, at the size they have for a mouse, and each does something when he runs into it, and something else the third time: a die shows a number and as many crumbs jump, a can has an echo in it and then three bees, a match
  burns, a key says its letter, a clip is a note, a pencil rolls under him like a log, a rubber band shoots him on. The key Z sets up again what lies about. A mug rings, spectacles burn a hole into a note, headphones are still playing, and there is one computer mouse, on its back:
  he stops, looks at it and looks at you. Nothing is counted (`world/isle/bits/`).
- **The ring road** has a tune in its planks, a car wash (CARS ONLY: whoever stops before it reads that, looks at you and shrugs), ROAD CLOSED, ten pins, an ox, a tower with a bell, and FLOOR, which holds
  once. In it is a hole for a hand, with a green light under it that breathes.
  At the foot of the mountain, between the bottle and the box, lie seven mousetraps that cannot wait for you.
- **Under the map** (`New Folder`) all is black but him. One sees what the cheese touches, in green wire, and what a squeak runs over, for three seconds. When he lands he squeaks by himself, and that shows something that sleeps there, and the name it has: `no cat`. The next one wakes it.
  From then on its eyes follow him, it purrs, and each squeak finds it somewhere else, stock still, looking at something quite different: nobody ever sees it move. It does nothing to him, until he stands on the last square with his hat, or for eleven seconds at any edge.
  Then it pushes him off with one paw, as cats do with a glass. Whoever falls, pushed or not, is looked after. The way out was down before, too.
- **eek!** Whoever plays with the sound off sees that he squeaks: his eyes shut tight, his mouth as wide as it goes, and what he says beside it (`signs/cry.ts`). And when he is fast he leaves a ribbon of cheese behind him, with holes in it.
- **Somebody holds the camera** (`world/ride/{eye,frame,guest,show}.ts`): he with his wheel is about half as high as the picture, the foot of it always in it; in a wide view only he is sharp. When he falls or somebody gets on, it stays close until one has seen his face, and at home both faces are in it.
- **One thing to look at.** Every sign can be read, in the shade and at night too, and one at a time has a little more light than the others; what stands between you and the mouse is gone as a whole; nothing near him is redder or brighter than he is; and what he can pick up
  turns in a golden light that rises from it, with a few stars of gold foil round it, and catches the sun once as you come near. While you fly your shadow lies where you will come down.
- **The stunt lot** is the only place where it is the blue hour: the last of the sun is stuck in the loop, and the masts lay three white pools of light on the floor. It has a car that has never come down. It lands every five and a half seconds, first of all just after you come in at the gate, and then the whole lot is one drum: a wave runs out, and popcorn, pins, letters, bucket, the crowd on the rim and you hop as it
  comes by, and last the sun, off the sea. It is a sight and changes nothing about the ride. The dial of BOUNCE makes it higher. The crowd of clothes pegs follows the car with their heads, and looks at you when you do something.
  Round its outside wall somebody has drawn you in chalk, and the drawing rides along beside you, a third of a second behind: over a loop, under a piano, through a shark. When you stop, it gets bored and pulls the thread out of its own wheel. At the gate its wall ends, and it waves you in.
- **The meadow** between the places watches him: its flowers are taller than he is and turn their faces after him. A sprinkler has been left on in it, and a note says that the rainbow is no longer solid. It is: he rolls over it, a note
  a stripe, Space hops on it, and behind him it falls as drops. On the hill by the bell stands somebody's bonsai, with a kite in it and a swing.
- **The deleted games** stand in their places as arcade machines. The cheese is the coin: roll into the slot and you play it, and its
  goal or Esc brings you back. It counts for nothing on the stream, but the round is saved with the playtest.
- **"mouse" is still in use** (1.0). In the first half minute, a breath after the first passenger got on or got home, a white arrow opens the Heap's menu and chooses `Empty Trash`, and over it a window opens as wide as the mountain: "The trash cannot be emptied. "mouse" is still in use." The arrow
  turns round and looks at you. Every hat and everybody you bring home comes on that list, what is new by its name, and the window comes back every two to four minutes, with an arrow that has less patience each time. With nine hats and some of them home it names every one, far out of the
  window. It hangs over everything but him, as a window does.
- **The hour goes with what you have done** (1.0, until the button is pressed for the first time): early sun at the start, noon at the first place, afternoon at the second, a red evening while the
  arrow hunts you, then night, with lamps in the windows and everybody asleep beside a lantern; up the Heap you climb into the next morning, and whoever falls down it has his afternoon back. The stunt lot and the storm keep their own light.
  Whoever looks at him sees where the sun is: he, his cheese and all he carries have an edge of light on its side when it stands behind him, his ears glow, and his other side lies in the shade. Over each place hangs a sky of its own, one great cloud and half of it empty.
- **The arrow.** From his second hat on a white arrow as big as a house comes by where he is, every two or three minutes, does one thing, looks at him and goes; never in his first minute (but for its place in the play above), on the plate, on the mountain, at a machine or while somebody gets off, and never the same twice in a
  row. It clicks (a wave runs through the ground: jump it, or be carried), selects a piece of the road and deletes it down to the checks of nothing (whoever is on it falls through and out of the sky), drags one with him on it to where he was going, lets a tree, a piano or an ox fall in his way,
  opens a menu that falls down as six steps, each of which does what it says, or takes hold of the scroll bar at the edge of the picture: arrows light up on the road, and with each notch the ground runs away under him. Squeak at it and it starts; give it three things to think of and it is an hourglass that can be pushed over. All of it is back within half a minute.
  With five hats on the ring road it is after him: seventy to a hundred seconds, half way round, the road goes behind him, and a folder saves him: its flap falls, and the arrow's head comes through that, barbs and all, right behind his back, and is stuck there. When it is out again its hand comes out of its point, as with every pointer over something one can click, and that flies over to him. Whoever leaves the road is looked for, and once he is picked up and set back on it; the second time it shrugs and sulks as an hourglass. Prize: that hand, a white glove. After that it bows. The scroll bar of the world stands in the sea and shows how high he is; whoever squeaks at its foot, or has
  brought six passengers home, is chased again. In 1.0 the last planks of the way up go behind him; that makes it no harder, and after a fall out there they stay.
- **The end of it** (1.0, the first time you come out at the top; `isle/finale/`, a minute or two). The arrow is there before you and opens a window as high as a church over the island, and all behind it goes grey: "Empty the trash? This cannot be undone." You roll
  along its sill, the handle of its scroll bar takes you up, and you go back along its top, over three round knobs, while the arrow clicks and deletes pieces of the frame. Whoever falls slides down the glass and is at the scroll bar again in some seconds; after three times there are ropes along the top. Then it comes at you
  from outside, sticks in the end of the frame, and is a plank: roll onto it. It bolts, fifteen seconds round the island, and you lean against whatever it does; doing nothing throws you off, back onto the window, and each time after that it is shorter and gentler. It gives up.
  He rolls one turn to the left, and the arrow goes to the left. From then on it goes where he rolls. Cancel folds the window, and the colours run back over the island; Empty says what it has said all the time. The button lies on the mountain: two clicks, and the ending is as it was. Whoever does nothing or holds the wrong key down is shown a key, never a word, and gets as far as the turn all the same.
  Whoever leaves in the middle of it begins at the top again.
- **The pointer is yours after that**, in every later round too: a long squeak, and it comes and lies down before you. Roll on; W and S, A and D as on the ground, and it flies the higher the faster it goes. A tap of Space clicks. Held, Space draws a box, and let go, all that is in it comes along;
  the next tap sets it down, in the sea too, and the last three stay there. It points at what its tip covers in the picture. In the sea in the south-west stands a folder: what falls into that is gone for a minute. Whoever leans too long falls off it, from fifty metres. A long squeak sets you down. The first time it comes by itself. In those rounds the climb ends on the button, as before.
- **P is a window called Trash**, with what is still in use in its bar: the island, its folders, the hats that are missing. A click picks a folder, been there or not, and the next one drops you out
  of the sky over it, Esc shuts it. The stream goes on meanwhile; the test's clock does not.
- **C is a clip:** the last forty seconds as a short film with other eyes, wide or upright, to save as an MP4, and a photograph to save or to copy (`world/film/`); on a phone "Send" hands either to the phone's own sheet. After something rare a ribbon asks "clip that?", of somebody new not in his first forty seconds, and first about a fall or a near one, and the clapper keeps its red light on for as long as that film can still be had; pressed in the middle of a fall it says "wait for it." and comes when he is down. The films to post are directed by hand (`world/film/reels/`, `node scripts/reel.mjs`).
  It works in every game of the open world; the test stands still meanwhile, and chat likes it. The climb and the arcade machines cannot be told: then it is what came before.
- **The button won**, the game gets an update: `now with ducks`, `now at night`, `now with snow`, and then two of them at once.

While you code the autopilot rolls round the island. It shows the hats it passes and takes none. A feature tested drops it out of the
sky over the place that gets its colour, and the arrow comes with a bucket.

On the cheese, W and S (or Up and Down) trot forward and back, A and D (Left and Right) lean, and Space held and let go
jumps, much further as the missing wedge comes round: on that thunk over any gap, however short he crouched, and at the
road's up onto the red rail. Somebody new is told in the picture, and never in a word: the key that saves him stands beside his face on the side to which he has to lean, half a second before he is in danger, and he
looks and reaches that way himself; before a gap Space goes down under him when his finger should, a bright strip on the way is where to let go, and crumbs in the air show how far that takes him. Each is gone once he has done it well
twice, and comes back after a fall over it (`roll/tells.ts`). Crouched as deep as he can he clicks, and his helmet glints. It wobbles before it falls, so you can save it, and with no key held it rolls out and stands. The way winds up past the deleted games: grey plates, a trail with a wagon in its river
whose canvas throws you over, a road with a parked car, stunt ramps, the family's luggage and their station wagon, a
storm, and a tower of boards. A fall is no end: he looks at you, goes, and something silly throws him back up (the ox, a
stack of tyres, a spring, a mattress, an umbrella, Grandma in her deck chair; inwards it is the junk), and his cheese
rolls in and takes him along. Most falls cost a few metres, short at the ramps a whole turn or a trip down the well and
up again off the canvas, and one off the end of the tower, where Grandma misses, half the Heap. With reduced motion a
fall is a few still pictures. A or D still held from the fall cannot tip him again. Stand still and the picture draws
back until you see all of it, and comes in again as he knocks on the rind and eats of it. On a part of the stream he
rolls over your face, so that the way ahead stays in sight (`roll/aside.ts`). Chat loves a fall, the more the longer,
and it feels a save and a great jump too.

You hear the mouse while you play it: the thunk once a turn, a creak that rises as he leans, from the side he leans to, two notes
for a save. With Music and Squeaks, in 1.0, it has a tune, and the wheel cranks it: a turn is a bar. Each deleted game adds its
instrument, a jump holds one note, a fall runs it down, and it ends on the button. The stream's own music waits meanwhile, and
the game is quieter while you talk.

**Gacha Gamblor.** Balls drop out of Gamblor's mouth, through pegs into prize cups, and each ball costs the bet. His
face says how it goes (`gacha/host.ts`): he winces at 0.2×, beams at 3×, has his tongue out at 10×, holds his breath over
the Jackpot, looks at you after ten poor balls in a row, and with nothing to do he yawns, knocks on the glass and
sleeps. ← and →, or a press on that half of the board, call the next ball's side and drop it (below). Space spins one ball,
X spins ten, and [ and ] step the bet; while the window has focus, its buttons show their
keys where there is room. A press on the board counts only when the window already has focus, so a click to focus never
spends. The board pays back less than it takes, on average. Its odds are dealt from a shuffled deck of tickets, so each
deck's worth of drops holds every bin's exact share. Bigger bets open as your fans grow and stay open; a new channel can
already bet $500 a ball, and its machine starts at $100. The bet says what it is to this chat ("too small for this
crowd", "fine", "BIG", "overkill"), and the edge under it lights up with it. (user, 2026-12-14) "everyone just kind of
loves [Gacha Gamblor] so [Gacha Gamblor] is fine." **Claude Auto-Spin** (user, 2026-12-14: "There actually is an upgrade
that makes Claude auto-spin for you.") is a button on the machine once you can afford it: a click buys it, or A pressed
twice, and then A switches it on and off. Claude climbs up out of it, takes the lever and tips his hat (`gacha/lever.ts`;
a big win goes first), and drops balls for you, worth less to chat than your own hand. When the money gets short he
takes a
smaller ball, says so ("Claude's pick") and goes back to your bet when there is enough again; [ and ] overrule him, and a
sponsor's bet he keeps. With hardly any money he stops.

**Left or right.** Gamblor knows which side the next ball goes to and is bad at hiding it. While he waits his eyes go there; with
his teeth out he is lying, one ball in three, and it is the other side. Either is true six times in seven, and when his own
face was wrong he gapes before he laughs. His first three faces of a run are plain, the fourth lies, and until the tenth call his face is always right. So hands that only
press are right in half of the calls, and whoever reads him well in 85 of 100. The side is dealt before the call
(`gacha/engine.ts` `deal`, `reads`) and what the ball pays as every other's: a call is worth chat and no money. The Jackpot in the
middle is right whatever was called. The half he called lights up, and how many were right in a row stands in the glass in neon; a
wrong one brings the number down through the pegs. The more in a row, the more he hides (`gacha/duel/tell.ts`): from three on
sunglasses, and the glass that flashes is the side; from five his back, where a hand points and crossed fingers lie; from seven he
sweats and his eyes dart, and the last look counts. At ten he closes the shop: the shutter comes down, CLOSED, GO HOME, the light is
green, and seven seconds later he stands there under new management, with a moustache, after the next time with a wig, then with a
paper bag over his head, for the rest of the day, in a big win and on his card in the work row too. No sentence of the game says any of this. Chat does (`content/duel.ts`,
`chat/calls.ts`): it shouts both sides before each ball, has theories, and somebody notices what he does, once a day, right after it
has cost a ball, until the player plainly knows. At eight in a row chat holds its breath. With a microphone LEFT or RIGHT said aloud
calls too. A call just before the last ball is down is kept till it is. Nothing but a wrong call ends a run: it waits through ten balls dropped at once, a light, a question, a reload. A lesson
of day 1 and whatever else the day has in store wait for its end, and three seconds more; from three in a row on nothing of that is on the stream, and chat is not bored. While somebody calls, Claude holds the lever still, till five seconds after the last ball. The two arrows
stand beside his brows for the first ten calls, then with Alt held.

**The big win.** (user, 2026-12-22) "Gamblor is easy; there's a ~15-second long big win animation, you can look up how
casino games do it." A Legendary or a Jackpot stops the machine for 15 seconds, and the green light comes on with it. It
goes dark, the ball climbs out of its bin with a face on, and a counter rolls up from nothing, faster and faster, through
BIG WIN, STUPID WIN and ILLEGAL WIN (the Jackpot also through CALL YOUR MOM). It sticks just short, and the true amount
slams in with the slot's name while coins fill the window; the Jackpot's is bigger all through. Casinos let a second
press skip the count. Here nothing skips it, because the light runs as long; as at pachinko, the balls go on: you can
spin, and Auto does, and what lands under it pays. The machine reads to chat as busy meanwhile, so hands off it is fine.
A Legendary gets its show only if viewers saw it and no other light is on, and not within two minutes of the last one:
then it gets a short banner and no light. The Jackpot always gets its show. The times are in `gacha/bigwin.ts`.
`?game=streamer&fixture=bigWin` and `&fixture=jackpot` start one at once; `?game=streamer&only=gacha&win=jackpot&at=9`
holds that second of it still.

**The two games.** (user, 2026-12-21) "it works if you have money; if you play cheap balls your audience is less
interested. So Gacha is good when you have money and an audience, because spending a lot playing Gacha for a
decently-sized audience works as a loop." A ball's size is its price against the channel's fans (`stakeHeat()` in
`sim/systems/audience`, `AUDIENCE.gachaStake`). Small balls hold chat under fresh code and under Deadwatch in ordinary
hands; big ones before a decent crowd, talked over, are among the best things on stream and bring in about what they
burn. What lands goes with it: a small ball's near miss or Epic passes without a moment, a big one's is a size bigger,
and a big chat groans at what each ball lost. Deadwatch is free, and "*especially* if you're playing for the first time
in a while" chat is thrilled: **the Deadwatch excitement**. It is whole when a run starts, playing Deadwatch on stream
wears it to nothing in about a stream day, and it builds again only once Deadwatch has been off the stream for four
stream hours, slowly at first and whole after a day and a half, so popping in and out earns next to none. (user,
2026-12-21) "when they stop saying them after about a day that's when the "Deadwatch excitement" buff wears off": chat's
lines about it (`DEADWATCH_BACK_CHAT`) come as thick as there is excitement left, and only while you really play. Off
the stream, chat asks for Deadwatch.

**Deadwatch.** A basic first-person shooter, and free. (user, 2026-12-21) "It should behave more like an actual
first-person shooter"; "maybe it looks kind of like Call of Duty Zombies. But really I was thinking just like a basic
first-person shooter." You hold a shut tram depot against waves of the dead, who climb in through the holes in its walls
and find their way to you. A round is a number of them, not a clock, and each round brings more, faster.

A match is three rounds (`MATCH` in `deadwatch/engine.ts`). Clear the third and you win it; go down five times in one round
and you lose it. Either way the match ends in fifteen seconds of its own: (user, 2026-12-22) "Deadwatch it's winning a
Victory Royale or some key match; the game shows fireworks and your character dancing. Normally games don't have big "you
lose" animations but we'll make an exception here." Won, you see who you have been all along, Dot, the night conductor,
dancing, and the light behind the game is green; lost, the dead rub it in, and it is red. Then the next match starts by
itself. The HUD keeps the lives left in the round and the **streak**, the matches won in a row: each win starts the next
match two rounds further on, so a streak ends where the rounds are too much for your hands, and a loss puts you back in the
easy ones. A match goes on from one day to the next, and the streak from a saved run. Nobody starts from nothing on day 8: `deadwatch/days.ts`
says for each day where the matches are played, with which round they begin, and with which gun; on a day that differs from the one before a new match
begins, and the streak goes on. The last ones of a wave get an arrow round the crosshair once you have not had them before your gun for a while. Nothing in the match moves while an
ending plays, and chat watches it: a win is worth the best play there is and a loss half marks (`DEADWATCH.endingPerf`),
and your face under the light comes on top. The scene plays in the left 60% of the stream, beside your face, and the
laughing one points at it. The scenes and their music are in `deadwatch/ending/`, drawn on a canvas of their own whichever look is on.

**The citizens' office.** From day 4 on Dot's tram stops somewhere else on some days, at night, and the place has rules, and the dead keep to them
(`deadwatch/office.ts` is the room, `queue.ts` its rules). Forty of them sit on benches, each with a ticket. You are window 3. A board
rattles, rings and shows a number; they all look up, then at their tickets, and *that one* gets up, holds his ticket over his head and comes
to the window. So you read the board, look for who gets up, and shoot before he is over the counter.

- Nobody does anything before his number is up. Whoever is shot while he sits points at the board ("NOT YET"), it goes into his file ("NOTED"), and when
  his number comes he gets up and falls over.
- NO RUNNING: the quick ones walk, very fast. STAFF ONLY: the door beside window 5 is open and none of them ever uses it; you may.
- A match's first round calls one number at a time, from day 8 on two. In the second somebody jumps the queue on tiptoe: shoot him in time and they all clap, their tickets between their teeth; if he
  gets to the front they have all seen it, and some get up as well. Then the board calls Z01, and nobody gets up, and the plant in the corner
  hops. It is dead as well, and has a shotgun in its pot. The third calls everybody with a letter, and then the lunch break is over: all
  five shutters go up, and the colleagues come back from the canteen behind you, with their mugs.
- Between two rounds the front doors open and the next ones take the free seats.
- A loss there is theirs: they dance before window 3, a ticket lies in your glove, and the board says that your number is up.

**The baths.** From day 6 on it stops there as well (`deadwatch/baths.ts`, `swim.ts`). They have come to swim their lengths, in caps, up and down
five lanes, and take no notice of you. On a spring over each head stands how many he still has to do, and with the last one it is orange. So the
number and the way he swims say who gets out next, and at which end; and one can shoot him before: one hit is enough for most of them there, he goes under, and then his legs come up. What misses makes a splash, and a big one's
shotgun drifts to the edge. In a
match's last round the pool fills until as many swim as the lanes hold and one of them is past the middle. Then there is a whistle, every number is
0, and everybody climbs out at once over the edge that is nearest. NO RUNNING is for you too: hold Shift for a second and you slip. There is a duck. It is made of rubber.
A loss there is danced on the edge of the pool in bathing suits, and in it upside down. After a win in the office or the baths Dot's tram
stands at that stop, with everybody from there in its windows: she takes them home.

In the office, what each of them does with himself, where forty heads turn and what their hands do, is worked out in `deadwatch/manner.ts` and only drawn by the look.

A click takes the mouse, and Esc gives it back. Until you do, the match takes it again whenever your keys come back to it:

| Key | In Deadwatch |
|---|---|
| W, A, S, D | Walk. Shift runs. |
| Mouse, left button | Turn the view, and shoot: a pull is a shot. |
| Left, Right, Up, Down, Space | Turn the view and shoot with no mouse. |
| R | Reload. |
| Q | Swap guns, once you carry the shotgun a big one drops. |
| [ and ] | The mouse's speed, remembered in this browser. |
| T, `=`, `-`, Tab, Alt and a key | The desk's own, as everywhere, running too: a Shift held to run is no part of Shift+Tab or Alt+Shift+1 until you let it go. Only Alt+Shift+M still mutes. |

A shot to the head drops a walker, and three to the body do. They swing before they hurt, and a step back in time costs
nothing. Out of health you are down for three seconds, then up again with the near ones thrown back and the nearest dead;
only the shotgun is lost. A cleared round shows its scoreboard: kills, headshots, hits, kills a minute, times down, score. The match runs on
when it loses focus, and it reads idle then. (user, 2026-12-14) "if you're just sitting around in Overlock or if you're
just playing on autopilot, people are just going to be so annoyed." Six seconds in which your hands change nothing are
idle, and a key held into a wall or a weight on the button changes nothing. A frozen aim, shot after shot at nobody, and
never firing at the dead in front of you read as autopilot. Shots are counted, not timed, so a click a second while the
view spins or waves about reads as autopilot like a fast one: each shot at nobody while there is somebody to shoot counts
one, a near miss takes off a quarter, a hit three and a hit in the head all of it, and at eight you are spraying until you
hit somebody. Whoever hit in the last five seconds is playing, however he aims. Every day starts at nothing. Shots at the wall of an empty hall count for nothing. Turning, walking, shooting and calling out with T are all play, and neither the floor nor the
breather between rounds counts as sitting still.

Keys off the match for under a second are a glance: it reads as if you sat at it touching nothing. Left longer for a short
trip of the hands (a prompt typed, an ask, a mail) it reads as paused, for 20 s at most; left longer than that, or for no
trip, it reads idle. What chat sees of your play is measured on the seconds the keys were on the match: back from a trip,
the match waits up to 2 s of its play for your first touch (worth nothing yet, never idle), and while you shoot, reload,
swap guns or put the crosshair on someone you come back to the reading you left, never worth less than the trip paid,
and it moves only with what you do then. Come back and touch nothing, or only wave the mouse for a second with someone to
shoot, and it reads the match's every second. A death in the trip is the match's doing: while down you are read on the
match. The line over your face (T) is a trip like any other, only that the match stands still for it. So it does while you read a letter or
write to a Claude, for the same 20 s (`deadWait()` in `sim/systems/deadwatch`): the dead stand there and look at you. Gacha Gamblor's drop rate keeps through a trip the same way: it waits 2 s for your first ball, and keeps while you
drop balls at the rate it read, never worth less than the trip paid.

The depot is drawn twice from one art brief, and `?look=codex` (the one players get) or `?look=opus` on any page picks one; the other places only in the first.

**Chat.** The stream title is at the top and the feed scrolls under it. Chat names what it sees: the bug on the screen, the
meters of a fall, the sum of a win. A guest's arrival, a big win, a match's end, a crash, ONESHOT, a name that day 1 waits for
and your game coming out have chat to themselves while they last, and a win after its show, a fall, and a playtest from its
goal on, for ten seconds (`sim/systems/chat/stage.ts`); whoever wants something of you waits, and nobody asks you anything
while a guest does. Talk, or type, and two to four
viewers answer, one with your oddest word ("PIGEON??"). Nobody says a sentence somebody said in the last minute and a half. Its
mood follows the show: while interest climbs, nobody is bored. A day opens with what happened the day before.

Chat's emotes are sixteen little faces drawn from the VTubers (`ui/windows/chat/emotes.tsx`), small in a sentence and twice
that alone, with the word as the tooltip. A word shouted to be read, such as FASTER or GOTY, stays, with its face beside it.
However big the crowd, a sentence stays on the screen for two seconds or more: faces that would push it out do not come
(`feed.ts` `hasRoom`). A loud moment breathes, a wall of faces, then what people say about it, then the wall again.

A donation is told every seven to eleven seconds, the biggest of those that came, with a message nobody has sent that day; the
small ones between are money and no card. It is a line, from $200 a card, and from $1,000 a card twice as high with the sum
large, which stops at the top of the feed for six seconds while the lines run on behind it (`ui/windows/chat/donations.ts`).
Below the feed is the tray of what waits on you:

- **Somebody asks**, one viewer at a time: a question, or a demand for something else on the stream, your face filling it or a
  bigger bet, which is also met by doing it. The card has three answers, in any order: an honest one, a bluff, and one to
  something you misheard ("when? 1945, history was my best subject"). All three pay the same. Click one (the press answers),
  press 1, 2 or 3, or T while a game has the keys, which gives the one with the T on it, another kind each time, or select the card and
  talk; typing or saying a word of it answers too. The next comes four to eight seconds later, and none comes back while there
  is another that fits. An unanswered one pales and is gone, for nothing. For 30 seconds after the stream shows something new,
  nobody demands something else. The words are in `content/asks.ts`, and know which build is up.
- **A guest's line,** while one is on call, with three answers of the same three kinds.
- **A rainbow name.** Now and then a viewer with a rainbow name arrives. Shout them out before they leave: say their
  name, type it, or point at it and talk. T in a game, Alt+S from anywhere and **Shout out** on the card say it at once, and no
  game waits or gives up its keys for it. Whatever you type while a name waits is said to them, with the name before it. Once the name
  has left, Alt+S says so. A shout-out draws viewers,
  money and a burst of chat. (user, 2026-12-14) "if you shout out to that audience member, generally good things
  happen."

**Your answer is heard.** You say it over your head, in the voice you picked, under the question it answers, and it counts as
talk; a microphone that is on does not take that voice for yours. Then the asker has the last word, there and in chat, and what you misheard goes round chat for a while.

**Nothing runs out while a game has both your hands**: a wave of Deadwatch or a playtest (`handsFull()` in
`sim/systems/senses`). The clock of an ask, a name, a wrong turn, a guest's line and a letter stands still, Claude waits where
he took the wrong turn, and what needs other keys (a name, a wrong turn, an **Allow?**) comes only once your hands are free:
between two rounds, while you are down, after the match or the drive, one at a time and three seconds apart. A question still
comes, over your head with "T answers" beside it; one that has waited through a wave does not stay for the next. At the slot machine and in a terminal everything goes on at once.

The **Say box** is chat's bottom row and your mouth without a microphone. While chat has focus you type your own words in
it, and Enter has them said out loud by the voice you picked while setting up. (user, 2026-12-22) "you can type and it'll
read your 'responses' live to you". Words in capitals are shouted. The game takes the words as it takes recognized speech:
a name called out, a question answered, "let's go". Where a line is worth saying the box offers it in grey: a shout-out's
greeting, the reply to a guest, the sponsor's slogan during an ad read. Each character buys a moment of talk. With a game under
your hands the same line opens over your face: T ("Playing with keys alone").

**The inbox** (`Inbox`, the channel's address: `xqc@gmail.com` for xQc). In the work row it is an envelope with the stamp
of who wrote the letter on top, and the sum in it if there is one. On top lies a guest's letter, then what brings money, a
payout or an offer, then the rest, the newest first of each. Alt+9 opens it there: the letter comes out, whole at any size,
and the next ones stick out behind it with their stamps. With the last one answered a game that lent its keys has them back. Everybody who writes has a stamp of their own, and what a letter is
written on says what it is: a card, a cheque, a page from a notebook, printer paper, a prize, hate cut out of a newspaper. On
the stream the inbox is an open envelope: chat reads the letter that stands in it, and what you write back is on the
envelope. Up and Down go through the letters and Backspace archives. Enter does what the dark button says and is never
turned down: on a letter that wants a reply it writes the reply out, and again, it sends it. Letters write the reply too, and
once it is begun Backspace takes letters of it back. A trap's link is a click and no key; the address may be all that gives
it away. Whoever you answer turns up in chat by name within half a minute and has something to say about it, beside their
stamp, and that holds the top of the feed for six seconds as a big donation does. Some bring viewers. The letter closes when something else has the keys. Mail brings money (Streamr payouts,
sales), token credit, sponsor deals, a little noise and scams. (user, 2026-12-21) "Yes, Streamr should be paying you!" (user,
2026-12-19) "also offers do scale based on stream size. nonlinearly, but they do scale." What a mail pays grows faster
than the stream: the sum it names is its written sum times the stream's viewers over 60,000 to the power 1.5, counting
those watching when it came, or yesterday's average for the morning's mail (`INBOX.payViewers`, `INBOX.payPower`). A
stream of 12,000 viewers is paid an eleventh of the written sum, one of 50,000 about three quarters, and one of
370,000 fifteen times it. A scam takes what it says. A sponsor's deal attaches a string. Some deals want an ad
read: the sponsor's line said on stream once. One press says all of it, under the sign "#ad": T while a game has your keys,
once nobody asks you anything, Enter in the empty Say box, or a click on the deal, which names the key. Typed into the
Say box as shown, the line is the read too, and with a microphone on, a click begins it and you say it. One deal wants it
read smiling: the read waits for the smile (=, or your own), T is ordinary talk till then, and only a smile that goes out in
the middle of it costs the pay. Others want a game kept on the stream for a stretch, or kept off it until midnight. The deal has a line at the foot of chat, with the game's share of the stream, and while that is short, the
keys that meet it. A missed deal makes that sponsor quiet for a few days.

Every mail is due within a day. (user, 2026-12-15) "All emails have to be responded to within a day." A mail is due by
the end of the stream day it arrives in. One that arrives in the stream's last minute, or overnight, is due by the end
of the next stream day. A mail with its own shorter clock keeps it. Any choice answers a mail, archive included. A
mail not answered in time lapses as if you had turned it down. The letter counts down its last minute, and the night's
receipt counts the mail that lapsed.

**Guest events.** (user, 2026-12-15) "This is just an event where somebody well known goes onto your chat and everyone
is very interested in vibe coding while that event is active." The guest meter fills while you are live, faster the
further VIBESLOP is behind a pace that builds it in 20 days, faster the longer code has been off stream,
and faster while a job waits for money. Every player meets the first guest by day 3, and a player on pace one about
every third day after that. A player who is not coding meets them more often, about every second day. (user, 2026-12-15)
"It's basically if you're playing the game and you're just dicking around and not finishing your game because you feel
like you're being punished for it. It's sort of an incentive to take some time and just take advantage of it: go and
make your own game." The meter shows at the foot of chat once it is a quarter full, and chat talks about it as it fills. When it is full, the next guest emails you, but only early in a stream: by 4 PM on the clock, so that the email's
answer and the visit fit before midnight. The meter's tooltip gives that time. A meter that fills later says the guest
calls in tomorrow, or in how many days at this pace (`daysToNext`), and the email comes the moment that stream starts.

The email takes the mail's place in the work row, loud, with the guest's face looking in. Accept with Alt+Y and turn it
down with Alt+N, from any window, or answer it in the inbox. It has its own short clock, and turning it down or letting it
run out drops the meter to half. Accepting starts the event at once. For half a stream day (user, 2026-12-14: "It lasts for
like half a day.") the guest is on a call: they have a column of the stream with your face, and the rest of it makes room.
Code on stream beats anything else and stops wearing, token credit arrives, Claude works at Fast's speed for the Regular
price, every prompt lands at more than full strength (`AGENTS.guestPower`), and interest jumps. Their lines want
answers: say their name or a
word of the line, send the Say box's reply to them, press T while a game has your keys or 1, 2 or 3 while chat has them, or
click a reply on their card in chat's tray; a viewer's question stands back meanwhile. The reply the keys send wears its key. A misheard one pays as the others do, and gets a look from them. A line
left on read cuts the call short. When they go, what they
lifted goes down over 20 seconds (`AUDIENCE.guestsGlideSec`). Events never overlap,
and the guests take turns, so nobody comes twice before everyone has come.

On the stream each is a cut-out stand-in, never a likeness: a racehorse in a headset, a therapist's armchair, a rune stone, a
toolbox. They fall into the column and land on a ledge over your head, and the wall takes their colour for two seconds. They
talk, wait for you, say it again, fall asleep, and take a right answer, a wrong one and none each with a face. Chat types
about what they said a second later. They wave and sink.

| Guest | Who | The owner's words |
|---|---|---|
| `Potoooooooo` | Lauren, as "Pot" and eight o's | (user, 2026-12-15) "You could actually go call Poteto Potoooooooo instead (after the famous horse)" |
| `trq212` | Thariq, of OpenAI | (user, 2026-12-14) "look up the actual OpenAI guy's name or his Twitter handle" |
| `roon` | roon, of OpenAI | (user, 2026-12-15) "instead of Tibo let's do roon, another OpenAI Employee and well-known Twitter poster" |
| `bcherny` | Boris Cherny, who made Claude Code | (user, 2026-12-15) "we could get somebody from Claude too" (the pick is the coordinator's) |

A guest says only a line the research shows that person said to xQc on his call, or neutral talk about the game and the
prompts. `roon` and `bcherny` were not on that call, so theirs are all neutral.

**The facecam** (`You`). The cartoon xQc wearing your expression. (user, 2026-12-14) "You want to be able to see
yourself because some of it is like funny XQC moments." It is cut out over the stream's bottom right corner (the left
one where only the thing at the left can make room), 47% of the stream's height and 78% under a light, whose word
hangs at the top of the stream, or lies on your chest where a terminal is under you. It takes no keys: a click on it
leaves them where they are. Alt+0 makes it fill the stream and brings it back. With the camera on, your head's pose
moves the cartoon and your mood sets its face. With the camera off, the face keys drive it, and
between them it lives by itself: eyes on what has your keys, a flinch at a hit, a small smile at a kill, all of which chat
takes for a neutral face. Your video is never drawn.

**What you wear.** From day 3 on, up to three times a day, a thing comes by itself and sits down on you with a paper tag: **Free
trial**, its price, Alt+B. It comes only when you have at least half its price, waits for a quiet moment, and after 40 seconds without one comes while you play. Within seconds it does
what it is for. One press, or a click on the tag, keeps it for the run; after 40 seconds it goes, in a wave or a playtest after 100 if you could pay for it. The tag hangs
beside the thing, and says so when the money is not there or would leave Claude next to nothing. The order is the same in every run, and what you
let go comes back on another day, once you have the money. It is on you wherever your face is: over any game, in the clip of the day, in the show and on the last
picture, and the receipts name it. Each listens to one thing only:

| Thing | What it does |
|---|---|
| Parrot | Says your last two words again, three seconds later, higher; three or four where two say nothing (SURE OF IT). What you type to a Claude it hears too, and once it is yours says that again when it has been quiet for 45 seconds. When something goes wrong it says something bold you said a while ago, to the end of the thought (MAKE NO MISTAKES). |
| Propeller hat | Turns with chat's interest. Over 80 it takes you with it, but not under a light, whose word is right over you. |
| Very small violin | A cricket plays it for whatever goes wrong, longer for what is worse. |
| Gong | Sounds when somebody gives $1,000 or more, harder for more. Now and then somebody pays to hear it again. |
| Goldfish | Watches the stream: follows the ball, hides in his castle while the dead are in, jumps for what goes right. |
| Very small horse | Walks up one side of you and down the other every two minutes. Chat has one word for it. Whoever has all ten things is offered another horse, for twice the price of the last, and they walk in a row. |
| Neon sign | Your name, and more of its letters go out each day for four days, until it says something else. Chat calls you that. |
| Lava lamp | Streams all night, and the people who watched it paid by morning. Leave your hands still and you look at it too. |
| Cardboard you | Takes your place when you have said nothing for 15 seconds. Chat does not notice, asks nothing, and no fan leaves, for over a minute, or until you talk, make a face or a light wants one: then it falls over. |
| Fog machine | Makes an entrance when you put something on the stream: the duller the thing, the deeper you sit in fog, for Deadwatch a cough and for the mail up to your hat. It stays on your side, covers nothing of a game, and falls off you at once under a light. |

With your face in the left corner all of it stands the other way round, so that the parrot's words go out over the stream.

**An ordinary day has something of its own.** Once on every day from day 3 on that has no guest, between 4 PM and 10 PM, in the first free
breath (after 50 s without one in a playtest too, in a wave only from 9:40 PM on), something happens that happens only then: never twice in a run, never beside a guest (while it looks as if one writes today it waits, and a day that has had it gets none;
a guest you leave waiting for 20 s with your hands free writes again the next morning). It has
chat to itself for half a minute or so, stands still and is off the stream while something bigger has it, is worth a few points and no money, and chat comes back to it an hour
later and the next morning. There is one thing to say to it, from the first second on: T in a game, a click or 1, 2, 3 on its card in chat's tray, Alt+Y from anywhere else, or words of your
own, typed or spoken, and they make something of the oddest of them, of a short line, or of what you wish for. Saying nothing is an answer too.

- **A raid.** One of the seven channels of the first screen ends its stream and sends everybody over. They walk in along the foot of the stream and write in chat
  as they do there, with that channel's face before their names. Sir Lagsalot's are knights, half a minute behind, until Mother calls them to dinner; Telly's are static;
  BigSpinDave's whisper, because he is asleep, and capitals wake him; Gary has three viewers, and one of them, Boss, asks you whether you have seen him; one_more_prompt's prompt
  you to smile (`=`); Chum's are people, with a regular amount of teeth; Big Tony's know a guy. Some stay: more if you spoke to them, and if they like what is on.
- **"Your computer will restart to install updates."** It counts down over the game, but beside Gamblor's face. LATER works three times, each time for less long. Then it is Later: ten seconds of a circle,
  the games stand still, and chat has never liked anything so much.
- **The door.** The camera of the doorbell comes up over your head. What you shout decides who it was: a courier, a parcel for Nobody, or Mrs. Olsen, who hears you through the wall, four
  seconds before chat does. If you let it ring, a card. She has a word to say about the gong, and somebody lost a parrot.
- **The clip.** Something you said yesterday is on everybody's phone: a line you typed, or else the last thing you misheard.
- **The wrong meeting.** Four people take you for Martin, your game for the slide, and what you say for a plan, once you are not on mute any more.

### Claude

(user, 2026-12-22) "yeah just drop the socketable harness thing. This game has enough going on with just the streaming and
Claude mechanics". So this is all of it.

You type a prompt, or mash it, and press Enter. Claude builds for about two minutes in three passes, and each pass moves
the game on. Now and then it takes a wrong turn you steer back, or asks permission. It costs money by the second. A feature
that is finished before the prompt is up hands the rest of it to the next one.

**Claude says nothing twice.** Each feature has some thirty lines for the log, said in their order and once a run, spread
over all of its building; between them stands a plain edit that counts up ("Edit(3 files) +118 -43"). What comes from a list
(a wrong turn, an **Allow?**, an answer, that the money is gone, a prompt in xQc's voice) comes again only after all the
others that fit. The words are in `content/coding.ts` and `content/allowed.ts`: Claude is earnest, literal and precise about the wrong thing, and
never wise.

**Yes, and don't ask again** is for the Claude who asked, until midnight. He puts on a white hard hat and a tie, stamps his answer, asks nothing
any more (a wrong turn still needs you), and every minute or so of work allows himself something: he stamps it OK, and a slip
of paper on his card says what. "Deleted the tests. They were red." It wants nothing, has no key and is not amber, and each
comes once a run (`content/allowed.ts`, about a hundred of them; `sim/systems/agents/own.ts`).

**And he does not lie down while you play.** With his job done he begins the next by himself 2.5 seconds later and says so on a slip:
"I kept going. Nobody said stop." What he gives himself is worth half of a prompt typed to the end, and a prompt sent on top of
it takes its place at once, with what he had made kept. With your keys in his terminal he leaves you 15 seconds to say it yourself. He
only begins what the money in hand pays to its end, so nobody comes back to a bank he has emptied, and lies down with a word about it
otherwise.

Of what he allows himself one sees on the desk:

- **The title** of the stream: he types another over it, with his name on the cursor, and chat reads it.
- **Chat**: he comes in with a badge he made himself (it says BADGE), has a scene of ten seconds with somebody, and until it is over
  nobody else says a word and no donation is told.
- **A label** out of his label maker on something of the desk, for two hours of the stream: PATIENCE over Interest, PAY on Spin.
- **Money**: a small bill, a refund, a donation to you out of your own pocket. The night's receipt has CLAUDE, UNASKED.
- **A letter** that was waiting, answered for you and gone; whoever wrote it turns up in chat about the answer. And your mom.
- **The game**: he stands in it himself, at the start under its title, and waves; next time there are three of him, then five.
  Run into, he flies and lands on his feet. He is no wall and changes nothing in how it is played (`world/unasked.ts`).

What he does alone is a little rougher: a pass brings a few more bugs, and something risky he does without asking may blow
up, as it does after a Yes. When a bug of those shows, chat knows whose it is. The next morning his letter lies on top of the
mail, "Things I allowed myself yesterday", up to four of them and what each came to. **Same again today** gives the same Claudes the
same for that day, whoever has asked something by then included; else the button is there again at the next question.

- **Fast** is one switch for every terminal, among each terminal's switches: about twice the speed for more than twice the money. (user,
  2026-12-14) "You can switch between fast mode and regular mode."
- **More terminals** cost nothing to open: more to type, more that gets built, more it burns. Two terminals on the same
  feature get in each other's way.
- **Claude gets quicker** by itself with every playable build of VIBESLOP you reach, so a run speeds up as it goes.
- While a guest is on call, Claude works at Fast's speed for the Regular price.

### Bugs, playtests and publishing

VIBESLOP is sixteen features in five departments, built across nine builds. Build points fill the features a few at a
time. A new project builds fast: until the first playable build, Trail West, the work counts several times
over. The work brings bugs, each a named way the build breaks, and a playtest finds them. Two of which one would hide the
other never come together. A found bug waits for a fix, and
the next prompt on that feature fixes it first. Now and then a fix does not
hold, and the bug comes back in a later playtest ("IT'S BACK").

A playtest tests a feature when you reach the build's goal with nothing of that feature broken on the screen, the feature
fully built, and no known bug on it. A bug found on it later undoes that. (In the code a tested feature is `stamped`.)

**The car games are deleted when the cheese arrives** (MOUSE GAME (1), 4,700 points), and every open bug in them with
them: the cleanest code is deleted code. That game's title throws them in the bin ("Deleted the car games. 7 bugs fixed."),
and the night says so. If you are driving one of them at that moment the playtest is over and the title comes at once.
What was still to build of them counts as built, a terminal still on them goes on with the mouse, and their
tests no longer count. From then on a build has only the mouse's features, of its tier and below. To publish, VIBESLOP
must be fully built and all eight of those tested.

### Playing with keys alone

The game is whole with no microphone and no camera: you are a VTuber, picked while setting up or in the gear check.
The Say box is your mouth, and the face keys are your face. The gear check says what the keys do in place of each sense
that is off.

Alt is Option on a Mac. Window keys use the key's place on the keyboard, so the layout does not matter.

| Key | What it does, live |
|---|---|
| Alt+1 | Focus chat, and with it the Say box. |
| Alt, held | A number on everything it reaches, and what else it does to the thing in hand. |
| Alt+2, Alt+3, Alt+8 | Put Gacha Gamblor, Deadwatch or the Roblox window on stream, in place of the game there or of your face's half, else filling it. |
| Alt+4 to Alt+7 | Focus terminal 1 to 4. After Publish Alt+4 is Claude in his deck chair, and Alt+5 the shop's page: Alt+Enter puts it on the stream, Up and Down go through its reviews, Enter reads one out loud. |
| Alt+9 | Open the mail on its top letter. Again: put it away. |
| Alt+0 | Your face fills the stream. Again: back to its corner. |
| Alt+Enter | What has the keys fills the stream. |
| Alt+Left, Right | It takes that half of the stream; what filled it takes the other. |
| Alt+Up, Down | It gets more or less of the stream it shares: a third, a half, two thirds. |
| Alt+Backspace, Alt+M | It goes off the stream. Alt+M closes the letter too. |
| Alt+Shift+1 to 4 | Apply a layout. |
| Alt+F, Alt+P | Fast, and PAUSE IT, for every terminal. |
| Alt+T, Alt+C | Type or mash the prompts; another terminal. |
| Tab, Shift+Tab | The next or the previous thing that takes keys. |
| `=`, `-` | Grin or rage. One press holds the face for 10 seconds, from any window. Then it lives by itself, and falls asleep only when you touch nothing for 30 seconds. |
| T | While Gacha Gamblor, Deadwatch or a playtest has your keys: a line over your face for words of your own. Enter says it, Esc drops it, and T again says the ready one that stands there in grey. While somebody waits, a guest or a viewer for an answer, a sponsor for his line, a rainbow name for its shout-out, T says that at once, and opens nothing. To a raid, the door or the wrong meeting the ready line is for them, and so is any other. |
| P | In a playtest of either Big Cheese: its pause, the window called Trash. In the Roblox window, once VIBESLOP is fully built: Publish. With every feature tested it asks first; P again publishes. In the show after it P, Enter and Space press the button that stands there. |
| Alt+G | The gear check: the microphone, the camera, your voice and your look. The stream waits for it, and goes on when Esc or Alt+G closes it. The pause card opens it too. |
| 1, 2, 3 | In a game, while somebody asks: that answer. |
| Alt+S | Shout out the rainbow name in chat, at once. |
| Alt+Y, Alt+N | Accept or turn down a guest's email. On a day without one Alt+Y says what stands ready to be said to a raid, the door, whoever has come. |
| Alt+B | Keep what sits on you on trial. |
| Backspace, Alt+Backspace | While you type: take back a key, or a word. |
| Esc | Pause or resume. While Deadwatch has the mouse, the first Esc gives the mouse back. It leaves the show after Publish, for whoever has seen that once in this browser. |
| Alt+Shift+M | Mute every sound, on every screen. |

A game that has your keys takes every letter, so the Say box is out of reach. T is your mouth there: the Say box's line
opens over your face (`ui/line.ts`), what you type goes there and not into the game, and Enter says it. Whatever comes in
between, a click on the game too, what you have typed is still there, and the row under chat shows it with the key that goes on
with it. **The game waits for you while you type, and one sees it:** in Deadwatch the dead
stop where they are, fold their hands and look at you, mouth open, in a playtest the mouse looks round, and chat has things to say
about it. It wins you nothing but the time to type: for chat it is a paused game, for 20 seconds at most. The machine does not
wait. T twice says the ready line, a short one about the game, about as long as a shout, which never banks. A sentence may begin
with a T all the same, at any pace: the next letter goes on with it, even when the ready line is out already, and a W, A, S or D
held down is no letter, and in an empty line it shuts it: you are walking. A key that is down when the line shuts walks on. A T that comes just after a
question has gone was meant for the question: you call something out, and no line opens. The bubble over your
face says what T will do, **T talk**, **T answers** or **T shout out**, and with a microphone it does not ask for T. (user, 2026-12-14)
"if you're playing and you're engaging and you're responding, you still have to talk and respond to people in the chat".

The hard way to play is two streams at once. (user, 2026-12-14) "if you're really an expert, the challenge is in talking
to the audience about [Gacha Gamblor] while typing prompts suggested in the same style into Claude. This is really
hard." The two-track combo rewards it.

### Playing with voice and camera

Each sense is separate, and each is optional. Turn them on as you set up on day 1, or in the **Gear check**, from the top bar's
microphone and camera icons, Alt+G or the pause card. The stream waits while it is open. Before any device opens, the game says: "Your microphone and camera are
processed in this browser. Nothing is recorded or sent anywhere."

- **Microphone.** A voice meter: talking, yelling and silence. It tells a voice from key clatter by pitch, and its talk
  counts once a stretch of it has held. Calibrate it to your normal voice, and a yell is judged against that. Talking at
  a selected ask answers it, and pointing at a rainbow name while you talk shouts it out.
- **Names by voice.** The browser's speech recognition, on the device only. It needs the microphone. It hears the
  rainbow names, the guests' names, the words of chat's asks, exclamations, and in a playtest what broke. The game
  says which browsers can: "Chrome 139 or later, or Firefox 160 or later, on a desktop computer can." If the browser
  lacks its English model, it downloads the model once, from a click, and then works offline.
- **Camera.** It reads your expression and your head's pose. It reads your resting face when it starts, and the gear
  check can read it again. The gear check then asks you to show chat excited and show chat angry, big, past its line. It
  says "Ready" once it has seen both.

The owner's three rules for the senses (2026-12-14):

- (user) "It should force you to have visibly angry or visibly excited expressions. I'm fine with it making you look a
  little bit ridiculous while you're playing the damn thing." Only a big expression, held for a moment, counts as happy
  or frustrated. A polite smile reads neutral.
- (user) "shoutouts should be fairly generous about name recognition." Any reasonable try fires a shout-out: the whole
  name, a close hearing of it, either of its words, or pointing at it while you talk. No cue word is needed, and a wrong
  shout-out costs nothing.
- (user) "make sure that the users with special names should sound like real Twitch usernames but they should also be
  something you can say and the model can pick up." A rainbow name is two or three common English words run together,
  with digits or underscores that are never spoken, such as `quietwaffle`. Every name was said by three synthetic voices
  into Chrome's on-device recognizer, and a name heard by fewer than two of them was replaced.

A refused, missing or failed device switches its sense off, says so once in plain words, and the stream goes on with
keys. Speech that is not available falls back to the voice meter with point-and-talk.

### Privacy

What the microphone and camera capture is processed in your browser, and nothing captured leaves it.

- **Microphone.** A small audio worklet hands the page short blocks of samples, and the meter runs on the page. It keeps
  no audio past the few milliseconds its pitch search reads, and it makes no request.
- **Speech.** Recognition runs with `processLocally` set, on the device. If the browser cannot recognize English on the
  device, the sense refuses to start and says why. The game never uses a cloud speech engine.
- **Camera.** Frames go to MediaPipe's Face Landmarker in a worker of the page, and are dropped there. The model and its
  wasm come from the site's own files, never a CDN. The worker's network is shut except for reading the site's own
  files, so the usage metrics MediaPipe sends to Google are refused before they leave. The game passes on moods and
  poses only, and draws the cartoon, never your video. The camera's dev page, `?game=streamer&only=senses-camera`, is
  the one screen that shows your video.
- **The parrot.** The last eighty lines you said are in the page's memory for it, and in no save; after a reload it has forgotten them. Then it knows only what the terminals still show that you told a Claude, which a save holds as part of them: lines of the game's own.
- **Typed lines.** They are read out by a voice that runs on the device (`voice.localService`), never a cloud voice; on a
  device with none, the words only show. The page remembers one line a day until the next evening, for the clip; no save holds
  it, and after a reload the clip is of something you misheard.
- **What leaves the browser.** Only the channel name typed on the login, sent once to the game's own server to pick
  nicknames (`nickname-server/`); the login says so. Nothing from the microphone or camera ever leaves.
- **What is kept.** Everything kept stays in this browser's `localStorage`. Your resting face is
  kept as twenty numbers. The run's save (see "Saves and storage") keeps what the game made of your microphone and
  camera, never sound, a picture or a word you said. Its `senses` part holds every reading:
  - From the microphone: its last level, whether it heard talk or a yell, the stretch of talk under way, your talk in
    the last ten seconds, how long you have been quiet, the two-track combo, the day's seconds of talk, of dead air
    and of two-track talk with its longest silence, and the run's best day of two-track talk.
  - From speech: when it last heard words and an exclamation. The words recognized stay in the page for a few
    seconds while the stream runs, for the shout-outs and the guests to match, and go when it ends or pauses. Words
    heard while it is paused are not taken at all. No save holds them.
  - From the camera: its latest mood, how big it was and when, whether and since when that mood has been big, the
    face shown now and in the last half minute, how long the face has been neutral, and whether the gear check has
    seen your big excited and angry faces since the camera last calibrated.

  The rest of the save keeps only results made from those readings, such as the face you wore in the day's clip, the
  seconds you talked at an ask or a rainbow name, which moments you reacted to, and the fans that left in a silence.
  The camera's latest mood stays until it reads another. The save is cleared when a new run starts. Your preferences
  live there too.

## Inside the code

Paths in this part are under `src/streamer/` unless they start with `src/`, `scripts/` or `docs/`.

### Code layout

Streamer Mode is its own page, `streamer.html` at the repository's root, which starts `main.tsx` and through it
`index.tsx`, the entry. `pnpm build:streamer` builds that page alone, with `public/streamer/` (the link preview and the
face tracker's model), and `scripts/smoke-page.mjs` opens the build under `/streamer/` in headless Chrome (see
`docs/DESIGN.md`, "Two games, two pages"). The dev server serves it at `?game=streamer`. Each side game has a pure,
seeded engine with no DOM, plus a view. Each sense has a pure core, the browser code around it, and a fake. The
game's one server, `nickname-server/` at the repository's root, answers the login's ask for nicknames; its README says
how to run it, and `deploy/` has its systemd unit and Caddy route. The page plays whole without it.

| Folder | What is there |
|---|---|
| `sim/` | The game as a pure, deterministic simulation: one `GameState`, actions in, events out. `core.ts` runs the day. `afterwards.ts` is the one flag of the days after Publish: whoever builds, tests, bills, asks for a prompt or speaks of any of that asks `afterwards(s)`. Each system is `sim/systems/<name>/` with its `types.ts`, `index.ts` and `tuning.ts`. Also `fixtures.ts`, `bot.ts` and `testkit.ts`. |
| `ui/` | React. `store.ts` is the only bridge to the sim. `App.tsx` picks the screen by phase. `desk/` draws the stream, the work row, chat's column and the wall, by the measures of `desk/grid.ts` (the one place sizes are set); `windows/<kind>/body.tsx` is each window on the stream, `live/` the top bar and what is loud, `opening/` and `cutscene/` the first two days, `screens/` the summary, endings and pause, `senses/` the bridge to the devices, `stuff/` what he wears on the page (the parrot's words and voice, the sign's letters, the tag, the cardboard, the sounds), `audio/` the sound. `keys.ts` routes the live keys. |
| `builds/` | VIBESLOP's builds: the ladder (`ladder.ts`), the named bugs (`bugs.ts`), and one door to its games (`playtest.ts`, and `BuildView.tsx` on screen). `ENGINE` in the ladder says of each build whether it runs on the open world's engine or still on its old one. **The world:** `worldGame.ts` makes a playtest of any `Game` of `world/types.ts`, `worldLoad.ts` fetches it by `import()` and builds its map in slices, `WorldGameView.tsx` puts it on the stream (a browser without WebGL 2 sees the drawn title and what to do about it, `world/Cannot.tsx`), `takeUp` goes on with one an older version saved, and `likely.ts` says what a playtest of it is likely to be, for the bots. **The old ones:** the car prototypes are configurations of one driving engine (`engine.ts`, `run.ts`) with a WebGL renderer and a bot. The mouse is `mouse.ts`: a thin layer over `roll/` that starts it, steps it, names what shows, and tells the stream of its falls. A bug of the mouse's is switched on only once its line in `roll/bugs.ts` says that it works, and that line says when the picture shows it. |
| `roll/` | Big Cheese, the mouse on its wheel. `types.ts` holds all that its parts tell each other and says which files belong together: the rules (`engine.ts`, `things.ts`, `fall.ts`, and `course.ts`, the three courses as data), the Heap (`heap/`, a file a section), the mouse and the eye (`pose.ts` says how he holds himself, `mouse.ts` draws it, `arcs.ts` and `tumble.ts` have him fall, `catch.ts` what catches him, `camera.ts` plans the picture flat and `lens.ts` makes a lens of that), the day that goes by on the way up, backwards in a long fall, and ends with the sun in his face on the button (`hours.ts`), the bugs (`faults.ts` for the rules, `glitches.ts`, `litter.ts` and `glitcheye.ts` for him, the way and the eye), and what stands round the game: the title and the pause (`menu.ts` has their rules), the words (`over.tsx` lays them over the picture), the tune (`music.ts`) and every sound (`sound.ts`). It has no painter and no canvas: it stands in the wastebasket on the top of the island, `scene.ts` hands over who moves in it, and `world/places/heap/inside.ts` lends the island's painter its eye, its light and him. `view.tsx` is that island with nothing but the climb. It knows nothing of the stream. |
| `launch/` | He publishes: the show on the stream (`LaunchShow.tsx`: when what happens, `timing.ts`; its pages, `steam/`; the island that empties itself, `steam/slop/`; the finished game, `steam/Reveal.tsx`; its sound, `sound.ts`), Streamr.tv after it (`AllPlaying.tsx`) and the picture he posts (`EndingCard.tsx`), drawn from their props and the second it is; `timing.ts` says what happens when, for the picture, the music (`sound.ts`) and the simulation; `unit.ts` is what both pages are measured in. |
| `cheese/` | Big Cheese on a page of its own, for whoever comes by a link, released at discordwell.com/streamer/cheese/ (`pnpm build:cheese`). Two games have such a page, and what each has of its own is an `Edition` (`edition.ts`): **the finished one, the alp** (`cheese.html`, `main.tsx`, `alp/`), is what one gets at the link since 2027-01-01; **the version before, the island** (`island.html`, `isle.main.tsx`, `isle.tsx`), lies in the folder `island/` of the same build, and `?island`, a ride somebody has sent (`#...`) or the tin bin before the hut (`alp/bin.ts`: whoever goes on at it after the first knock falls in) leads there. What is the same for both: `Page.tsx` loads, keeps and plays, `clock.ts` ticks, `hands.ts` is keys, gamepad and fingers, `fingers.ts` clicks for a second finger what a browser clicks only for the first, `save.ts` what the browser keeps (`saves(name)`, one for each), `clip.ts` the seam to `world/film/`, `sorry.html` what both pages say when their own script does not come, and how an old page that asks for what a newer version has taken away is fetched anew, once (`anew`), and `parts.ts` a world in two parts: whoever comes by a link gets the ground of all of it and what stands where he begins, and the rest while he plays. **The alp's:** `game.ts` begins and steps it, and has him wait behind the cellar door until there is something outside; `places.ts` says what its first part is, `rest.ts` what comes with the other one, `never.ts` what of the island's nobody needs here, `Over.tsx` and `alp.css` what one presses, burnt into slices of a branch, and the pause of four boards. **The island's:** `run.ts` begins and steps the run, `game.ts` puts another first minute before the game (`film.ts`: he rolls by himself, and the first key has him), `letters.ts` and `Post.tsx` a ride that is sent or comes by a link, `island.ts` its two parts, with the rules of the game (`big.ts`, `bigLater.ts`) and what of him one does not see yet (`himLater.ts`) in the second; whoever pauses before that has come has the window at once and the island in it as soon as it is built (`Pause.tsx`). What it needed of the world is there for everybody: `world/hands.tsx` (`<Cap>`: a key, or what the hands he is in do instead) and `world/wishes.ts` (loudness and picture). What one sees while the island loads is drawn into `island.html` by `scripts/boot-cheese.ts`; the alp's cellar stands in `cheese.html` itself. What the world sounds like comes after the first picture (`vite.config.ts`, `earsLater`). The build lays each file there a second time, packed as brotli (`packed`): 452 kB until the first picture of the alp and not 539, from a server that hands those out (Caddy: `file_server { precompressed br }`). How the alp's first part is made so small without anybody who builds a place knowing of it: `world/README.md`, "In two parts". |
| `gacha/` | Gacha Gamblor: the machine (`engine.ts`), the board and its ball paths (`board.ts`), his face (`host.ts`), and the view. `duel/` is left or right: what he lets slip (`tell.ts`), the moving parts (`scene.ts`, `dress.ts`, `glass.ts`, `closing.ts`) and what he hides behind (`draw/`). |
| `deadwatch/` | Deadwatch: the places as data (`depot.ts`, `office.ts`, `baths.ts`, `places.ts`, and what reads them, `map.ts`), which of them is played on which day (`days.ts`), the rules of the office (`queue.ts`) and of the baths (`swim.ts`), the dead (`bodies.ts`), the match engine, the report it sends the sim (`report.ts`), the hands' input (`controls.ts`), what the HUD says (`hud.ts`), the endings of a match and their music (`ending/`), the two looks that draw it (`looks/`, behind `look.ts`; a place gives the painter its `Site`), the ways of not playing (`bot.ts`), and the view. |
| `senses/` | `voice/` (the meter), `speech/` (on-device recognition and the name matcher), `camera/` (the face tracker and the expression reader), `avatar/` (the cartoon face), `vtuber/` (the VTubers), `stuff/` (what they wear: a file a thing, drawn about its own foot and moved by what `types.ts` calls a moment; `seats.ts` says where on whom, `Wearing.tsx` puts it into either drawing). Each has a fake for scripts. |
| `identity/` | The channel: the login (`Login.tsx`), the name kept in this browser and the one ask for nicknames (`record.ts`), and the nicknames and tokens (`channel.ts`). The game's texts carry `{ch}`, `{Ch}`, `{CH}`, `{chtag}` and `{chemote}` where the channel's name goes; the sim keeps them as text and a view fills them. |
| `content/` | Written content as data: `chat.ts`, `coding.ts` (prompts, Claude's lines, wrong turns), `mail.ts` (mail and the guest roster), `screens.ts` (summary and endings), `titles.ts`, `rainbowHeard.ts` (what the recognizer heard of each rainbow name), `after.ts`, `reviews.ts` and `chair.ts` (what is said once the game is out: chat, questions, nights; the shop's reviews; Claude in his chair), and `happenings/`, a script each for what an ordinary day has of its own (`script.ts` says how they are written). |

Streamer Mode shares a few store-free modules with Civilatum: the typing
rules (`src/ui/typing/model.ts`), the synth and music of `src/ui/audio/`, and the dice (`src/sim/rng.ts`). It never
imports `src/ui/store.ts`, `src/ui/audio/index.ts`, `src/ui/shell/*` or `src/ui/screens/*`, because they start Civilatum
when loaded. `ui/imports.test.ts` follows every import from `src/streamer` and fails with the chain that reaches one of
them.

### The simulation

- `sim/types.ts` composes the state from the systems' own declarations. Each system declares its slice, its actions and
  its events in `systems/<name>/types.ts`. Every action and event type starts with the system's prefix (`desk/`,
  `gacha/`, `stream/` for the senses), and a declaration that breaks the rule does not compile.
- `sim/core.ts` owns the day's transitions (`clock/goLive`, `clock/endStream`, `clock/nextDay`) and event delivery.
  `step()` runs one fixed tick of `TICK_SEC` while live and unpaused. The systems run in the order of `SYSTEMS`, and the
  comment above it says why each comes where it does.
- A system writes only its own slice and reaches the others through the functions their `index.ts` exports, such as
  `charge()` and `giftCredit()` in money, `feedAudience()`, `openMoment()` and `bump()` in the audience.
- No `Math.random`, `Date`, timers or browser objects. All dice come from the run's seed, and the inbox, the terminals'
  words, chat's and the Gacha machine keep dice of their own, so text and mail never move the game's dice. `sim/purity.test.ts`
  checks every sim file, and the side-game engines and content the sim imports, for these rules.
- Chat's words are `content/chat.ts`, and `sim/systems/chat/` picks them: `feed.ts` the lines, `words.ts` what was said
  lately, `stage.ts` which moment owns chat, `moments.ts` the answer to each thing viewers see, `heard.ts` the answer to
  what you say, `asks.ts` who wants something of you and what comes of your answer (`content/asks.ts`). A kind of moment nobody wrote lines for does not compile. A word of yours that chat throws back is a number
  in its line, and the page fills it from memory (`ui/windows/chat/heard.ts`), so it is in no save.
- What an ordinary day has of its own is `sim/systems/happening/`: `index.ts` says when it comes and what an answer does, `play.ts` plays its script line by line into chat, which
  adds nothing of its own meanwhile (`stage.ts` `written`), and `ui/windows/happening/` draws what of it is on the stream and its card. Whatever else needs chat or the stream to itself asks
  `happeningOn()`; `computerOff()` is the ten seconds in which no game goes on.
- **After Publish.** `clock/goOn` leads from the card into the next day (`goOn` in `core.ts`). `build.launch` is the show and the card alone and is null again from then on; what
  the show said (`Launch`: `playing`, and `wishlists` and `reviews` when it says them) the shop goes on from (`sim/systems/shop/`, `openShop`). The shop also keeps where he stands in the finished
  game (`stood`, by the drive's moment `stands`). What may not be said any more is one rule, `ofMaking` in `sim/systems/chat/needs.ts`: chat (`canSay`), questions, the mail (`ofTheseDays` in
  `inbox/index.ts`) and visitors ask it, and what is in `content/after.ts` always passes. `ui/after.test.tsx` plays five such days on the desk and reads all of it.
  A review can be about anything with a cue (`content/reviews.ts`); `seenInGame` and `hears` in `shop/index.ts` say what raises one, and `LASTS` there which are true only while something lasts: such a one is written while it does. A world's Moment of the kind `bell` is a bell to chat and to the shop;
  what `Game.goal` counts with a `unit` is what he has got to.
- The fast games run at frame rate in their views and report to the sim through actions. Deadwatch sends
  `deadwatch/report` about once a second. A playtest's drive runs in the Roblox window and sends `build/moment`,
  `build/report` and `stream/played`. Gacha Gamblor is the other way round: `gacha/spin` charges the bet and the pure
  engine decides every ball at once, and the view replays the falls on the sim's clock.

### Everything is an action

Everything a player can do is an `Action` sent through `act()`, and a view holds no rule the simulation needs. A key, a
click, a script and the bot send the same actions, so a script can play every mode and the bot can play whole runs
with no browser. The senses are actions too: `stream/senses` turns them on, and the bridge turns devices into
`stream/voice`, `stream/heard` and `stream/face`. The keys send `stream/say`, `stream/emote` and `stream/callout`, and
`stream/line` and `stream/typing` say that he types, never what, so that the game under his hands, a lesson and midnight can
wait for him (`gameWaits` and `midLine` in `sim/systems/senses`).

In the browser, `window.streamer` drives the running game:

| Call | What it does |
|---|---|
| `streamer.getState()` | The live `GameState`. It is mutated in place. |
| `streamer.act(action)` | Dispatch one action, then save, play the events' sounds and re-render. |
| `streamer.refresh()` | Re-render after a script changed the state by hand. |
| `streamer.toast({ title, tone, detail })` | Show a private toast. |
| `streamer.senses.say(text)` | With `?speech=fake`, the fake recognizer hears `text`. |
| `streamer.senses.status()` | Each sense's phase and the sentence it shows. |
| `streamer.channel.get()` | The channel: its name, its nicknames, where they came from, and whether one is chosen. |
| `streamer.channel.set(name)` | Log in as `name` by the login's rule; a refused name returns `{ why }`. `streamer.channel.logOut()` logs out. |

For scripts, `window.streamerAudio` plays a cue, mutes and reads the sound's levels. On the sound bench
(`?game=streamer&only=ui-audio`), `window.streamerAudioCheck()` runs the offline level check.

### Extension points

These let a new part arrive without edits to the shell:

- A window's body is `ui/windows/<kind>/body.tsx`, default-exporting a component. `ui/windows/registry.tsx` finds it.
- A part page is any `part.tsx` under `src/streamer/`, default-exporting a component (see "Dev pages").
- A new system is one line in `sim/types.ts` and one in `SYSTEMS` in `sim/core.ts`. It stands still while the game comes out,
  unless it is in `IN_SHOW` there too.
- Publishing has one way in, `pressPublish()` in `ui/windows/roblox/publishing.ts`: the first call asks, a second while the
  question stands publishes. P and a click call it, and anything else that can be pressed may.

### Saves and storage

Streamer Mode keeps everything in the visitor's `localStorage`, under the `streamer/` prefix. Civilatum keeps its own
under `civilatum/`.

| Key | What is there |
|---|---|
| `streamer/save` | The whole `GameState`, dice and clocks included, and a running playtest's drive (of the open world's, with its numbers cut to a millimetre). That includes the `senses` slice with the camera's last read (`camera`), and without the words recognized (`heard` is saved empty): "Privacy" lists all it holds. Written every couple of seconds while it changes and when the page is hidden or closed. Cleared when a new run starts. |
| `streamer/best` | The best score for each senses class (`keys`, `mic`, `micCamera`), kept the moment Publish is pressed. |
| `streamer/channel` | The channel's name (none while logged out) and the server's nicknames for each name asked for. Apart from the run: a new run keeps it. |
| `streamer/you` | How viewers see and hear you: webcam or VTuber and which one, microphone or typing and which voice. |
| `streamer/typing` | Prompts typed letter by letter, or mashed. |
| `streamer/muted` | The mute switch. |
| `streamer/hint/onStream` | Day 1's keys hint has been done. |
| `streamer/camera/resting-face` | The camera's resting face, twenty numbers. |
| `big-cheese/alp`, `big-cheese/run`, `big-cheese/set` | On Big Cheese's own page: the run as it stands, of the finished game and of the island, each for itself; for the island also how often the button was reached before it (after "Start again" only the round and his hats, until he is touched), and what was chosen in its pause. Two tabs have one run between them: the one in which he is played keeps it, until somebody looks away, and one that is looked at again goes on with it as it is by then; each page signs what it writes (`cheese/save.ts`). |
| `big-cheese/aside`, `big-cheese/alp-aside` | The last run of each with which nobody could go on, damaged (`sound` in `world/saved.ts`) or broken for good, for whoever wants to know why. Nothing reads it. |

(user, 2026-12-19) "you can pretty much always recover your run, at least for now". A save another build wrote goes
on: `ui/save.ts` fingerprints the state's shape, and a save of another shape has each field it lacks filled in as a new
run of its seed has it. A save from before the mouse (`SAVE_VERSION` 2) goes on in the new order at the same points
(`sim/oldSaves.ts`), a playtest that was running starts over on the build those points give, and the pause card or a toast
says which game that is now. A save holds some of `content/` by id (a wrong turn, a mail, a guest's line, a rainbow
name); what the words of this version no longer have is let go as the save is read, so words can be deleted freely. A
save of any other `SAVE_VERSION` this build does not know (a change of meaning bumps it), or one that cannot be read or
played, is refused: a new run starts, and a toast says so. A dev page reads the save and never writes or clears it.

### Dev pages

Run `pnpm dev` and open these on `http://localhost:5173/`:

| Query | What it does |
|---|---|
| `?game=streamer` | Streamer Mode's page; without it the dev server serves Civilatum's. A built Streamer Mode is this page alone, so there the rest follow the address directly, as `?only=deadwatch`. |
| `&seed=<n>` | Pins the run's dice. |
| `&fixture=<name>` | Opens a named state from `sim/fixtures.ts`: `fresh`, `morning`, `midRun`, `lateRun`, `summary`, `ready`, `won`, `after`, `floored`, `agents`, `playtest`, `crash`, `oneshot`, `bigWin`, `jackpot`, `victory`, `defeat`. The bot plays each from a new game, so the rules can reach it. `ready` has everything tested and Publish on the stream: P and P again start the show. `after` is the next day, live, with the finished game on the stream. `floored` is a channel dead streams took to the floor of fans, broke, before its next stream. |
| `&happening=<name>` | Beside a fixture: that one begins at once. `lagsalot`, `telly`, `slots`, `gary`, `code`, `chum`, `bigTony`, `restart`, `door`, `clip`, `meeting`. |
| `&only=<part>` | Draws one part alone (below). |
| `&typing=type\|mash` | Picks the typing mode for this page. |
| `&channel=<name>` | Logs in as `name` with no login screen. A dev page plays as Claudeus Maximus without it. |
| `&voice=fake`, `&speech=fake`, `&camera=fake` | Puts each sense's scripted fake behind the bridge, so a script plays through the same path as a device. A variant after a colon picks what the fake browser does, such as `&camera=fake:refused`, `&voice=fake:denied` or `&speech=fake:no-api`. `ui/senses/fakes.ts` lists them all. |

`?fixture=` and `?only=` make a dev page. A dev page never writes the save, the best scores, the preferences or the
channel, shows no login and never asks the nickname server. It can
open your real microphone and camera without a click, though. Every fixture but `fresh` and `floored` has both switched
on.
The game on a dev page opens only the fakes as it loads, but whenever the switches are sent again (`stream/configured`),
it opens every device they have on. The `playtest` fixture sends them as it loads. A fake that fails sends them too, so
`&fixture=morning&voice=fake:denied` opens the real camera. Add `&voice=fake&camera=fake` to keep the real devices closed.

A part is named by its folder with `/` written as `-`: `src/streamer/gacha/part.tsx` is `?game=streamer&only=gacha`. An
unknown name lists every part. The parts today are `builds`, `gacha`, `gacha-duel` (his faces and disguises, large), `deadwatch`, `launch`, `newmodel` (the cutscene that opens
day 2), `senses-avatar`, `senses-camera`,
`senses-speech`, `senses-stuff` (everything he can wear, on everybody, in every act), `senses-voice`, `senses-vtuber`, `roll` (Big Cheese), `ui-audio`, `ui-live`,
`ui-screens`, `ui-senses-bench`, `ui-windows-call`, `ui-windows-chat`, `ui-windows-facecam`, `ui-windows-happening` (who walks in, large), `ui-windows-inbox`,
`ui-windows-roblox` and `ui-windows-terminal`. Each part reads parameters of its own, listed in the comment at the top
of its `part.tsx`. List them again with `find src/streamer -name part.tsx`. One part shows your video: `senses-camera`
draws the live camera beside its readings, to tune the tracker by. The game never does.

### Scripts and tests

Run the tests:

```
pnpm typecheck
pnpm test                    # both games
pnpm test src/streamer       # Streamer Mode alone
```

A test is here only where one part of the code relies on another, an edit could break that without its author seeing it,
and a player, a saved run or a script would be worse off. A unit's own rules, wording and balance have none (user,
2026-12-21: "tests should not assert what the code already makes clear"). So most changes need no test, and a test that
fails because you meant the change is a test to delete.

`sim/wrecked.test.ts` plays a whole run by script from the worst place; `ui/save.test.ts` saves a run and plays it on;
`ui/imports.test.ts` and `sim/purity.test.ts` follow the imports; `ui/keys.test.ts` compares each window's keys with the
desk's (a new window goes in its table); `ui/line.test.ts` types into the line over your face and looks who has the keys after it; `ui/draws.test.tsx` draws every state a run passes through. The balance is
played with the scripts below after a large change. A view is checked through its part page in Chrome.

`scripts/balance/streamer-season.ts` plays every bot profile through whole runs, up to the days it is given, and
prints how each run went, then a row a day:

```
npx tsx scripts/balance/streamer-season.ts [seeds] [profiles] [days] [detail]
npx tsx scripts/balance/streamer-season.ts 3 best,expert,keys,weak,nocode,silent,absent 20 all
```

`scripts/balance/streamer-money.ts` answers what a price, a job's size, the pay or a line of the score does to every kind
of player, in one table: the day each publishes, what held its build back, what it has left. A number is turned on the
command line, for that run only:

```
npx tsx scripts/balance/streamer-money.ts 4201-4208 beginner,person,personBest,best AGENTS.costPerSec=80
```

`scripts/balance/streamer-middle.ts` measures the middle of a run: what an ordinary day leaves for tomorrow, what a
guest's
visit brings against the same stretch without them, what Claude Auto-Spin loses, and how long chat is nearly gone.

`scripts/balance/streamer-after.ts` plays a run until it is published and then days after it, prints what interest, fans, money and the shop do, and lists every line written on them that
speaks of making something.

`scripts/balance/streamer-hold.ts` leaves a stream alone: what a thing on it holds by itself, with a key at each question, or with
a line now and then, and how far the Claudes who need not ask get meanwhile.

`docs/BALANCE.md`, section "Streamer Mode", says how money and interest work, and has the runs' results.

These run the real page in headless Chrome, and the comment at the top of each has its exact usage. The checks print
their problems and exit 1 if there is one. Two are screenshot tools: `scripts/shoot-mail.mjs`
exits 1 only when the page reports an error, `builds/shots.mjs` never. `ui/senses/bench/stream.mjs` prints what reached the game and leaves the
judging to you, so its exit code says nothing.

| Script | What it checks |
|---|---|
| `identity/login.check.mjs` | The first visit by real keys: the login first, a refused name, a name and Enter, chat, the top bar and the inbox using it, a reload, Log out. |
| `scripts/fit-streamer.mjs` | On the desks a run passes through, at eight window sizes: no text under 12 pixels or cut, nothing over chat or out of the window, your answer over no other words, no hole on the stream, no strip in the work row; and no game goes blank while it changes size. |
| `scripts/drive-events.mjs` | The guest events and the mail clocks, played by keys and clicks. |
| `scripts/drive-mail.mjs` | A day of mail: arrival, the inbox keys, a sponsor's reply, a deal, a guest's email, the summary. |
| `scripts/shoot-mail.mjs` | Screenshots of the inbox, the call layer, the summary and the endings. |
| `ui/windows/gacha/desk.check.mjs` | Gacha Gamblor and Deadwatch on the real desk, with a real mouse and keyboard. |
| `ui/windows/deadwatch/mouse.check.mjs` | Whoever aims with the mouse in Deadwatch has it again after day 1's lesson about the face and whenever the match is back on the stream. |
| `ui/windows/roblox/pack.check.mjs` | The packing panel by real clicks and keys. |
| `launch/show.check.ts` | The show after Publish on the built page, from a saved run: both buttons by a real click, a reload while it waits, Streamr.tv after it. |
| `ui/windows/chat/reply.check.mjs` | A chat ask's reply pressed and held 90 ms while another window has the keys answers it, in each layout at 1440x900 and 1280x720. |
| `builds/layout.check.mjs` | On the builds' part page: no word or key of a game stands behind the window's own buttons, under your face or past the edge, with no key pressed, with W alone, and to the game's end. |
| `builds/keys.check.mjs` | The keys of the car prototypes' old engine. |
| `builds/shots.mjs` | Takes the still pictures of your games for the work row and the night's clip (`ui/desk/stills/`) again. Run it when a game looks different. |
| `launch/strips/shoot.mjs` | Takes the clips of Streamr.tv after the show, and the picture of the finished game, from the games again (`launch/strips/scenes.ts`, `alp.ts` say what is in them). Run it when the alp or the mouse looks different. |
| `roll/listen.check.mjs` | What Big Cheese sounds like, in numbers: levels beside the desk's, the thunk on the beat, every note in its key, the creak by the lean. Writes the tune, a climb, each sound and the title as `.wav` files to listen to. |
| `world/noise/noise.check.mjs` | The same for the open world: five minutes of everything, a minute on the island, more of it with all keys at once, each game played by its bot, every sound that has a name. The board for ears is `?game=streamer&only=world-noise`. |
| `ui/senses/bench/stream.mjs` | A stream played through the senses bridge, with the fakes or with recorded audio. |

A new game of the open world gets onto the stream like this: its line in `GAMES` (`world/games/index.ts`), under the build's name; a look at it alone,
`?game=streamer&only=builds&tier=3&level=1`, once `ENGINE` says `'world'`; then
`npx tsx src/streamer/builds/likely.check.ts coneRally`, which plays it on autopilot, clean and with each bug, and prints its
row for `builds/likely.ts` (again after a large change). On the island it plays somebody who goes straight up to the goal, because the autopilot there
only shows the place. A bug the game does not show there is one nobody will find.

Two checks run in Node, at a size too big for the suite. `builds/agree.check.ts` checks that a bug the picture shows is
the bug the count counts, on every car prototype. `builds/keyboard.check.ts` plays the same with a person-like driver on
keys and fails when a clean build misses its goal. `roll/roll.check.ts` plays the mouse's three courses as a beginner
who answers late and fights on while he falls (`roll/signs.check.ts [climbs]`: as somebody who does only what the picture tells him, by the signs of before 2026-12-31 and by today's), and as an average player, each also looking away, and as the bot, and prints
how they fared; and it lets go of the keys at every place, where nobody may fall. With `bugs`, `pairs` or `feel` behind the
course and the seeds it plays them with each bug on, with any two, or with the owner's sliders at both ends. The voice meter's bench (`senses/voice/bench/`), the camera's check
(`senses/camera/check/`) and the face line's reel (`ui/senses/bench/face-reel.mjs`) measure the senses against recorded
clips. Their measurements are in the comments of the tuning they set.

Every script here starts Playwright's own browser, or the one `CHROME_BIN` names, and never the Chrome you use yourself. Only on-device speech
(`senses/speech/bench`, `ui/senses/bench`) needs Google Chrome itself: name it in `CHROME_BIN` for those.
A Chrome you launch yourself for these must carry `--mute-audio`. Chrome can fake a microphone and a camera from files:

```
--use-fake-device-for-media-stream --use-fake-ui-for-media-stream
--use-file-for-fake-audio-capture=<file.wav> --use-file-for-fake-video-capture=<file.y4m or file.mjpeg>
```

### Where the numbers live

Every number the rules run on sits in a tuning table beside the system that reads it. This page names the table and not
the value, because the balance work retunes them. The player part gives the few values a player plans by or should know,
and changes with them: the stream's length, the early and late days, dead chat and what a dead stream costs (`CLOCK`,
`AUDIENCE.deadSec`, `AUDIENCE.deadStreamFans`), the guest email's last time (`GUESTS_TUNING.inviteFits`, which the
meter's tooltip reads), and how long the save keeps the senses' readings (`SENSES.heardKeepSec`, `talkWindowSec` and
`faceWindowSec`). The comment on each value says why it is what it is and which measurement set it.

| Table | File | What it holds |
|---|---|---|
| `CLOCK` | `sim/systems/clock/tuning.ts` | The stream's length, how long midnight waits, and the early and late days that read the score. No day is the last. |
| `AUDIENCE` | `sim/systems/audience/tuning.ts` | Interest's lag, every source's value and wear, the talk, face, chat and two-track factors, moments, viewers and fans, dead chat, a dead stream's cost and the fans' floor, the comeback under the starting fans, the day 1 floor, grace and slow first fall, silence's fan loss. |
| `MONEY` | `sim/systems/money/tuning.ts` | The starting balance, subs and donations. |
| `CHAT` | `sim/systems/chat/tuning.ts` | The feed's speed, how many sentences are in it and how long each rests, bursts, what owns chat and for how long, answers to what you say, asks, rainbow names and what a shout-out draws, the silence lines' timing. |
| `SENSES` | `sim/systems/senses/tuning.ts` | Talk and the Say box's air, the call-out, the big-face line, the face keys, two tracks, how late recognized words come. |
| `GACHA` | `sim/systems/gacha/tuning.ts` | The bet ladder and the fans that open it, Claude Auto-Spin and its price. |
| `SLOT_TABLE`, `DECK`, `TELL` | `gacha/engine.ts` | The prize bins' odds and payouts, the deck of tickets, how often Gamblor lies and how often his face is right. |
| `DUEL`, `CLOSING` | `sim/systems/gacha/duel.ts`, `gacha/duel/times.ts` | What calling left or right is worth to chat and when he closes the shop; what happens when while it is shut. |
| `AGENTS` | `sim/systems/agents/tuning.ts` | A prompt's length and its passes, what they build by the build reached, bugs, wrong turns, permission prompts, how often a Claude who need not ask allows himself something and what it costs, prompt power, the new project's fast start, what a second costs, Fast, what a job on hold for money waits for. |
| `BUILD` | `sim/systems/build/tuning.ts` | Feature opening, fixes that hold, the risk word, first looks. |
| `T`, `FEEL` | `roll/tuning.ts` | How the cheese rolls, leans, jumps and falls. `FEEL` is the part only hands can judge: `?game=streamer&only=roll` has a slider for each and a button that copies what was set. A top speed under the planned one (`PACE`) is the same climb in slow motion, and easier. |
| `TIERS`, `FEATURES`, `BUILDS` | `builds/ladder.ts` | The build points of each build, the features, each build's goal. |
| `INBOX` | `sim/systems/inbox/tuning.ts` | Mail's arrival rate and mix, what it pays a channel, the late-mail window, ad reads, sponsors that go quiet. |
| `GUESTS_TUNING` | `sim/systems/guests/tuning.ts` | The guest meter and the lines. |
| `GUEST_EVENT` | `content/mail.ts` | What accepting a guest gives. |
| `SHOP` | `sim/systems/shop/tuning.ts` | After Publish: what the game sells and to how many, how often a review comes, what of the stream one can be about. |
| `GOODS`, `STUFF`, `THINGS`, `BIRD` | `content/stuff.ts`, `sim/systems/stuff/tuning.ts` | What each thing costs, when trials come and how long they stay, and what sets each thing off. |
| `DEADWATCH` | `sim/systems/deadwatch/tuning.ts` | How long a match can go without a report before it reads idle, and how often Deadwatch can open a moment. How the match judges idle play, frozen aim and spraying is in `deadwatch/report.ts`. |

### The owner's decisions in the code

The owner's words are in `.drafts/streamer/brief.md`, and `.drafts/streamer/SPEC.md` section 12 has the decisions of
2026-12-15. Git ignores `.drafts/`, so a fresh clone has neither. Code that keeps one of the owner's details carries a
dated comment that quotes the owner, such as `// (user, 2026-12-14) "This is streaming."`. Keep the detail when you
change the code around it, and change it only when the owner asks. Find them all with:

```
grep -rnE '\((user|owner),? 2026-12-' src/streamer vite.config.ts
```

The decisions and where they are kept:

| Decision | Where |
|---|---|
| Each game is its own thing (2026-12-20): Streamer Mode is its own page at its own address, with no front screen and no link to Civilatum. | `streamer.html`, `vite.config.ts` |
| "This is streaming." on a stream with nothing on it. | `ui/desk/StreamView.tsx` |
| The project is VIBESLOP. | `ui/panes.ts` |
| Silence never ends a stream: chat asks, fans leave. | `sim/systems/audience/tuning.ts`, `sim/systems/chat/silence.ts` |
| Guest events, one guest at a time, as an incentive to build. | `content/mail.ts`, `sim/systems/guests/` |
| Every mail is due within a day. | `sim/systems/inbox/index.ts` |
| Streamr pays. | `content/mail.ts` |
| The final game is a mouse on a wheel of cheese, and the car games are its prototypes (2026-12-27). | `builds/ladder.ts` |
| Only a big expression counts. | `sim/systems/senses/tuning.ts`, `senses/camera/expression.ts` |
| Shout-outs are generous. | `sim/systems/chat/match.ts`, `sim/systems/chat/tuning.ts` |
| Rainbow names are sayable. | `content/chat.ts`, `content/rainbowHeard.ts`, `ui/senses/bench/names.ts` |
| No harness: a prompt is one Claude (2026-12-22). | `sim/systems/agents/` |
| No code on day 1 (2026-12-22). | `sim/systems/agents/tuning.ts` |
| Claude Auto-Spin is an upgrade. | `content/screens.ts`, `sim/systems/gacha/index.ts` |
| A lot of money. | `sim/systems/money/tuning.ts` |
| After Publish the stream goes on, people like watching the finished game, and there are no more Claude upgrades (2026-12-31). | `sim/afterwards.ts`, `sim/core.ts` (`goOn`), `launch/EndingCard.tsx` |

Code comments also cite the design drafts (`stream.md`, `economy.md`, `builds.md`, `look.md`) and the
builders' notes (`notes/<label>.md`, `play-w3d`). Those are in `.drafts/streamer/design/` and `.drafts/streamer/notes/`,
outside git. This page is the record in the repository.
