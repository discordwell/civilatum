# Streamer Mode: game design and build contract

Streamer Mode is a game of its own, on its own page at `discordwell.com/streamer/`. Civilatum shares its repository and
is a page of its own too, at `discordwell.com/civilatum/`. You are the streamer xQc, live. You vibe code a Roblox game
called VIBESLOP with Claude agents, and you keep chat entertained while they work. Chat's interest brings viewers,
viewers bring money, and money buys agent time. **Score: the stream day and the clock time you publish VIBESLOP. Lower
is better.**

Streamer Mode is on the branch `streamer/main`.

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

A reload of a run in progress does not ask again, and **Log out of** the name in the bench's menu (⋯) brings the login
back to choose another, with the run waiting behind it. Chat calls the channel
by its name, and on about a quarter of its lines by a nickname (the same line the same way every time). Mail greets it by
name, the inbox is its address, and the top bar shows it under LIVE. Played as xQc, every line reads as it always did.
At login the game sends the name once to its own server, which asks a small model for likelier nicknames; until they
come, and whenever the server cannot answer, the game uses nicknames it makes itself, and says nothing.

### A run

A run is VIBESLOP built and published, a stream day at a time, and the day you publish is the score: **Early** by day 7,
**On time** by day 16, **Fashionably late** after that, and no day is too late. No day is the last and nothing fails the run.
(user, 2026-12-21) "The deadlines Be generous enough that even when you're figuring it out the first time, and if you're
not great at video games, you can do it." On time is set by a scripted beginner who learns, Early by the best a scripted
person with one pair of hands does (`docs/BALANCE.md`, "Money as the limit, and the score's lines").
(user, 2026-12-19) "let's not have a time limit or fail state. if you suck as a player or didn't realize the uprade menu
existed you can still brute-force it." Each day has three phases.

1. **The bench.** It comes before each stream and has no clock. (user, 2026-12-14) "Before each streaming day you get
   time to think and you get to build your harness and then you can tell your agency to use that harness." Here you
   build harnesses, buy from the shop, read yesterday's receipts, run the gear check, set how many terminals you start
   with, and pick the layout to go live with. The header switches **Type** or **Mash** (M) and **Fast** or **Regular**
   (F), and + and − open and close a terminal; each key's cap sits at its control.
   The left column runs the bench's whole height beside the binder of cards: today's goal note, on day 1 the run's
   goal (what VIBESLOP is, publish it, scored by the day and hour you publish), from day 2 where the run is heading
   (see "The pace" below), and yesterday's peak, receipt and playtests. The rail on the right holds the
   layout to go live with, the terminals, the gear check and the shop, and the bar at its foot jumps to each:
   **Terminals** (the layout and the terminals), **Gear check** and **Shop**. **Go live** (Enter) starts the stream.
   Going live keeps the desk as it is, so "Go live with" lights the layout the desk is in. A desk rearranged during the
   last stream is in none: none is lit, a line says the stream opens with the desk as you left it, and 1 to 4 pick one.
2. **The stream.** It runs from 12 PM to 12 AM on the top bar's clock: six real minutes, at two clock minutes a second.
   Reaching a new build gives no extra time (user, 2026-12-14: "completing your game does not grant you time bonuses").
   Esc pauses. The pause card can end the stream early, which only costs you the rest of the day, or start a new run.
3. **The summary.** It says how the stream ended, with one line about the day. Its panels show the viewers and fans you
   won or lost, what happened (with the clip of the day), and the day's receipt. Under them are the build's progress,
   the pace, and the meter that brings the next guest. Enter goes to the next bench.

Nothing runs overnight. Mail sent overnight waits for you at dawn, and gifted token credit is gone at midnight.

**The pace.** The bench, the summary and the top bar say where the run is heading if the next days go at the run's pace:
"At this pace: published on day 31.", with the day's word when it is **Early** or **On time**, and the day alone
past that (the top bar's line reads "at this pace: day 12, On time", or "at this pace: day 31"; `CLOCK.earlyBy` and
`CLOCK.lateFrom`, as the ending reads them). No screen calls a run late while it is played (user, 2026-12-21): "my vision
is that, fundamentally, it's sort of a more relaxed experience. You're role-playing as a millionaire, highly successful
streamer. It's going to be kind of fun. It's going to be kind of chill."  With nothing built yet the line says so: "No pace yet: nothing is built." The pace is the run's own average
a stream day, or the last stream day's when that is faster: one slow day does not move the forecast below the run's
average, and a player who has sped up is paced at the new speed. A day a guest came counts the visit's share of it at
the run's average and the rest as it went, since the guest's tokens and agents are a gift while the rest of the day is
your own pace (counted all at the average, it hid a terminal you opened that morning). The last stream day is yesterday on the bench, today on the summary, and live
it is today so far plus the rest of the day at the bench's pace times today's changes to the desk (a terminal opened,
Fast turned on, a part bought, on the bench or live), so the top bar starts the stream at the bench's "With today's
changes" day, and the summary and the next bench name the same day. A day that ended early counts as a whole day. A new
project's boosted points count as the work the agents did for them, so a fast day 1 does not promise a fast day 2. Day
1's stream has no forecast: its own minutes swing it by tens, so the top bar says how many points the next build needs
instead ("246 points to CAR GAME (1)"). Day 1's night gives the day at today's pace with no word for it ("At today's pace it comes out on day 35. Day 1 is
for finding the buttons."), and on the line under it the lever the next bench names, as it names it
("Before tomorrow's stream, to publish sooner: Open a second terminal: about day 17, 8 days sooner, a point costs about
the same. It adds prompts to type, and chat pays less while you type."); a player who cannot pay for one hears the one
to save for, what it needs and what earns it ("The next thing to burn money on: ..."). With every
point in, the line counts the features still to stamp instead. `ui/bench/pace.ts` holds the
forecast.

A stream also ends when chat leaves: interest that stays at 0 for 15 seconds ends it, and the rest of that day's stream
with it. That is a dead stream. Day 1 cannot die: its interest has a floor, and it holds its opening value for its first
seconds while a new player reads the screen. After that it falls slowly at first. A later day opens near the middle,
pulled part of the way toward where yesterday closed. A dead stream costs fans and nothing else, and no number of them
ends the run. (user, 2026-12-19) "If you really run dead streams and burn yourself into poverty you just lose audience
each time and you do have to play deadwatch to build up a critical audience again. but you can do that" Its night says
when chat left, how many fans left that day, that nothing else was lost, and the way back: Deadwatch is free, and Alt+3
puts it on stream. Its line about the day says the agents kept working through it only on a day one ran ("Nobody was
watching. No agent was working either." on one none did). The next bench says it again in one line under the pace, and
so does the bench of a channel whose money is gone (after a dead stream as well, the line says both) or whose fans are
under half of where the run began. Live, with the money gone or interest under 20, the line under the interest needle
says so and names Deadwatch ("Chat is nearly gone [Alt 3] Deadwatch is free"; `ui/bench/wayBack.ts`,
`ui/live/WhyLine.tsx`). Day 1, whose floor keeps chat from leaving, keeps the reason's own fix
under 20. With your hands already on Deadwatch and the money gone, the line sends you to nothing that costs money: "You
burned it all [T] talks". It never sends them to code that is on hold for money either, whatever the interest: "Code
waits for money".

The game saves itself. A reload or a closed tab brings the stream back paused at the second it left, with the playtest
that was running. Your microphone and camera stay off until you turn them on again.

**Starting over.** **New run**, on the pause card and in the bench's menu (⋯ beside the day; Esc or a click outside
closes it), asks once, "Lose day N?", in the same words in both: **Start over** (Enter) discards the run and opens the
login, then day 1's bench, and **Keep it** (Esc) closes the question.

A run ends when you press **Publish** in the Roblox window, and only then. The ending screen reads the day as Early, On
time or Fashionably late, however late, with a rank for the day; a few feats of the run have endings of their own. It shows the
score and the run's numbers, and Enter starts a new run.

Nothing else ends a run (user, 2026-12-19: "let's not have a time limit or fail state"): no day is the last, and dead
streams in a row end nothing. Each dead stream costs a fifth of the channel's fans at once (`AUDIENCE.deadStreamFans`),
down to a floor of 2,000 (`AUDIENCE.fanFloor`), and money is not fined. The way back is Deadwatch, which is free. Under
the 40,000 fans a channel starts with, the people who left come back to a stream chat likes well enough
(`AUDIENCE.comebackFrom`), and the better it likes it, the faster (`comeback()` in `sim/systems/audience`): nearly all
of them for Deadwatch, half as many for anything else, and hardly any for a slot machine. It takes the play and the talk
together: Deadwatch left idle or on autopilot, or a silent stream, wins none back, and talking alone does not either.
That climb leads to the critical audience, about 32,000 fans, where an ordinary stream's income pays one agent again;
`docs/BALANCE.md`, "The way back", has it as measured.

The best score is kept for each class of senses you played with: keys only, microphone, or microphone and camera.

### Three stages

The owner described three stages: chat likes vibe coding at first, then wants to be entertained, then likes it again
once the game is nearly done and progress depends on playtesting. (user, 2026-12-14) "They will be interested at first
because it's novel but that novelty will wear off. You can switch fully to streaming your vibe coding when you're near
the end, when your game is nearly complete and a lot of the progress is dependent on playtesting." No script makes the
stages. They come out of how each source is worth more or less to chat:

1. **Early.** Code on stream is new to chat, so a terminal in the frame entertains. Code's freshness wears while it is
   on stream, and over the whole run. Off stream it comes back only to where that day began.
2. **The long middle.** Code bores chat. You carry the stream with Gacha Gamblor, Deadwatch, your voice and your face,
   while the agents work in windows off stream.
3. **The end.** The build in the Roblox window is worth more the further VIBESLOP is built, more when you play it than
   when it drives itself, and fresh again at each new build. Publishing needs clean playtests, so the end of a run is
   playtesting on stream.

Each new build is also a first look. Chat has not seen it played, so its first playtest on stream is worth watching
however early the build is, about as much as fresh code. The first look holds through the build's first lap and a
half of playtesting on stream, then wears off over about a minute, and an early build's next playtests are worth
little. A late build is worth more than its first look, so
late builds stay the best thing you can show. The bugs a playtest shows are moments chat reacts to.

A guest event is the exception: while a guest is on call, code on stream is the best thing you can show.

### Chat's interest

Interest runs from 0 to 100 on the top bar. It follows the stream's entertainment, a few seconds behind. The
entertainment is what the frame shows times how you engage, five factors multiplied together:

- **Content.** Each source's share of the frame times what it is worth now. Gacha Gamblor is worth what a ball costs,
  for the channel that watches it: $20 is a show to two thousand fans and pocket change to a hundred thousand, and a
  show needs a crowd ("The two games" below). A still machine is worth less than nothing. Deadwatch is worth your skill
  and chat's excitement to see it back, and idle or autopilot play is worse than an empty frame. Chat on stream is worth
  a little, the inbox less, and an empty frame nothing. A window too small to watch counts as clutter. Every game wears
  while it stays on stream and comes back off it.
- **Talk.** The share of the last few seconds you talked, up to a cap. Silence holds this factor at its floor and never
  takes it to zero.
- **Face.** Looking happy most of the time scores best, and swings to frustrated and back add more. (user, 2026-12-14)
  "the most entertaining is if you cycle between happy and frustrated a lot. But being happy most of the time". A
  neutral face held for a while reads bored, which costs, and so does long frustration. A face kept off stream earns no
  more than a neutral one.
- **Chat.** The share of chat's asks you answered lately.
- **Two tracks.** Talking while you type prompts fills a combo. A full combo is a moment: chat spams "HOW". Reading your
  prompt aloud is one track, not two.

While interest falls, sits on day 1's floor, or is stuck under 25, one line under the needle says what holds it back
most and what to press: a game idle on stream ("Gacha Gamblor idle while you type", Alt+Enter puts the code there; over
a 12-second prompt that loses 3 to 8 interest where the idle machine loses 15, and taking the machine off loses 18),
Deadwatch played but read as autopilot ("Deadwatch looks like autopilot", then "aim at them" for spraying, "move your
aim" for a frozen aim, "shoot at them" for no shots), nothing on stream, nobody talking (while you type with no
microphone, Alt+1 and a Say line), a bored face, unanswered questions, balls that are small for the channel (the next
bet is `]` away and the money can stand it), Deadwatch that chat misses, or another source that would hold chat better
than what is on played by hand, counting the talk the move costs (keys moved into a terminal cannot call out). While you
drive a playtest, a line whose key would take your hands to another window names no key and says "after the drive"; T
and the face keys stay. Day 1's first 30 seconds, while interest is held, it says nothing. On day 1's floor the rate
reads "floor 10". A line shows once its reason has lasted 1.5 seconds, holds at least 4 seconds, and changes only to a
reason that lasts; while it is up, falling stays a reason until interest rises. With no such reason, the same place says
why the stream does well while you play Deadwatch to an excited chat: "Deadwatch excitement", a bar of what is left of
it, and how many stream hours of play that is. `sim/systems/audience/why.ts` reads the reason off the factors above;
`ui/live/WhyLine.tsx` words it.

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
  grow faster than interest, so a hyped chat is rich. What a shout-out draws: gift subs, a donation, a raid, a hype
  train. Mail: Streamr payouts, sales, sponsor deals, each paid in proportion to the viewers it comes to. Gacha
  Gamblor's payouts.
- **Out.** Agents bill money for every worker-second they run. There are no tokens to buy ahead: xQc pays by the API.
  Fast mode works faster, costs more a second, and costs a little more a point. Gacha Gamblor's bets, the shop, and the
  link in a scam mail.
- **Credit.** Gifted token credit, from mail and guests, pays for agent time before money does. It is gone at midnight.

Money is what limits a player who plays well (user, 2026-12-14: "money is your primary limit"; 2026-12-21, on making it
so by a bigger job per prompt and dearer agent time together: "Yeah I think that seems fine"). An agent costs $72 a second
and one prompt keeps a terminal at work for minutes, so a stream of a few prompts burns tens of thousands of dollars, and
there is always more to burn it on: the bench names the next thing with what it takes ("The next thing to burn money
on: ..."), and once the last points are a stream away or in, a bigger bet at Gacha Gamblor and how long the money lasts at
it. Being out of money is the edge of what you can burn tonight and never more than that.

Money never goes below $0. A job starts only if the balance covers its first 10 s (`AGENTS.startGuardSec`), and a
running job waits when the money runs out. Jobs on hold go back to work one at a time, the cheapest first, each once the
balance carries it and what already runs for 30 s (`AGENTS.resumeSec`): the money that comes in till then stays yours, and
PAUSE IT keeps it all. A new prompt can start a job on its 10 s while held jobs wait for their 30 s. A bench that opens
without the money to get a terminal, or all the jobs on hold, going again names no purchase: it says how many jobs stopped, at
what sum one goes on and all of them, that chat pays once you are live, and that Deadwatch is free. While jobs are on hold for money the top bar counts no "Burned in": the money already ran
out for them, and they spend nothing till it is back. A start the balance turns down says what it needs, what you have, and the
cheapest change that would start it now (Regular mode, one agent); when nothing would, it says that Deadwatch is free,
as a job put on hold for money does. Going broke never ends the run, because Deadwatch is free. The day's receipt bills the whole token use under TOKENS and gives back what credit paid
under PAID BY CREDIT, so its lines add up to NET. When the layout the bench will go live with
puts Gacha Gamblor on stream and the money cannot drop a ball (or Claude Auto-Spin, owned and on, needs more than you
have), "Go live with" says so, with the sums, and that Deadwatch is free.

No mail says you used fast mode or a swarm: any mail that can come to anyone is true for anyone.

### Silence

(user, 2026-12-15) "Silence doesn't end a stream but people do ask, 'Are you okay?' People react to silence. You don't
have to be talking all the time but people will start wondering what's going on. You'll start losing followers and
they'll say stuff in chat."

- A short pause is free. After a few seconds of quiet, a "..." bubble shows over your face.
- After a longer quiet, chat starts asking, harder each time: "are you ok?", "mic muted?", "is he afk", "hello??". When
  you talk again, chat sends one relieved wave ("HE LIVES").
- After a longer silence still, fans start to leave, a few each second, and stop the moment you talk. The top bar shows
  the loss as it happens, and the summary has a line for it. A pause for breath costs nothing, and minutes of silence
  cost a share of your fans.

### The desk

The live screen is one desk under a top bar. The top bar shows, left to right: LIVE and the uptime over the channel's name, viewers, interest
and where it is heading (with why, while it falls), money and its rate (or "Burned in 0:40" when the money would run out
within a minute, never while jobs are on hold for money), the **Fast** switch, the build meter with the
pace's day under it (on day 1, the points to the next build), a terminal waiting on you (an Allow?, a wrong turn or an
idle terminal's question) with its key while it waits, the most urgent first and the rest counted (on a fuller bar,
its key and one word, Allow?, Steer or Asks, then nothing, never its key alone: it gives way before the build's name
is cut; the terminal's window still says what it waits for),
minimized windows, the four layouts, the microphone and camera icons, and the clock.

The desk is a grid of 12 by 8 cells. Windows snap to whole cells. Drag a window by its title bar to move it, drag an
edge or a corner to resize it, and drop it on another window's title bar to make it a tab there.

The stream frame is a region of those cells with a red outline. Whatever is on top inside it is what viewers see,
and the facecam lies over it as a streamer's camera does: a window under the face keeps the cells it covers, so a game
in half the frame counts as half. It starts as the left half of the desk, and while nothing but the facecam is in it,
it says "This is streaming." (user, 2026-12-14): "there's a box that takes up the left-hand side of your screen and
that just says, 'This is streaming.'"
Drag its tag to move it and its grip to resize it. A window dropped on the frame snaps to the whole frame, a half or a
quarter. A window on air wears an **On air** pill, whose ring empties as chat tires of it. Putting a window on air
flashes the frame with a shutter click.

The four layouts sit on the top bar:

1. The start: the frame on the left half and empty, with the terminal, Gacha Gamblor and chat beside it. On day 1 the
   empty frame shows the two keys that put a game on stream and code beside it.
2. Half code, half Gacha: a terminal in the frame's left half and Gacha Gamblor in its right half. (user, 2026-12-14)
   "you could do half Vibe Code, half Gacha".
3. Show and build: the Roblox window over most of a wider frame, with Gacha Gamblor and a terminal under it and the
   other terminals beside it.
4. Wide: a wide frame that one game fills.

Hold or right-click a layout to save the desk into it. Alt+Shift+1 to 4 applies one live, and 1 to 4 picks one on the
bench.

If the browser window is too small to read the desk in, the screen says **Too small** and a live stream pauses. Make the
browser window bigger, or press **Play anyway**.

### The windows

**Terminals** (`claude 1` to `claude 4`). Each terminal is a Claude Code session on VIBESLOP. It shows its ticket, the
harness as a row of pips with the lit card's seconds, the job's cost, and a log. The prompt line holds a suggested
prompt in xQc's voice. In **Type** you type it letter by letter. In **Mash** any keys fill it. Enter sends it. A short
prompt is a shout and a long one a ramble, and \ swaps between them. A longer prompt is a stronger brief, and a ramble
also makes fewer wrong turns. The chip before the prompt picks the raw prompt ("just do it": one Builder) or one of your
harnesses, with [ and ]. Click the backlog to pick a ticket, or let the terminal take the next one. Things that want you
take the log's space in big type:

- **A wrong turn.** An agent heads the wrong way. The prompt line becomes the steer. Send it in time, or the wrong turn
  lands, costs points and may bring a bug. The prompt comes back when it lands; the steer's last keys, still coming,
  and its Enter are dropped until you pause typing, and the foot says "Too late".
- **A permission prompt.** The lit card stops until you answer: 1 allows, 2 denies. Allowing a risky command can blow up
  the pass, and denying a safe one can bring a bug.
- **PAUSE IT** stops every stage, and nothing bills while it holds.

Sending into a busy terminal slams it: the agent re-reads for a while, billing and making nothing, and the prompt you
typed is spent. The work already done stays. While you type into a busy terminal, a band on its own row over the prompt
says so before you press Enter: how long the job still has, and the seconds the next slam re-reads (one more for each
slam in the last 20 seconds or so, up to six). Under the shortest prompt Enter sends, Enter is refused and slams
nothing, so the band says how many keys are left before it would. The band never covers the log's foot, where a
permission prompt's answers sit, and while the job waits for your answer or for PAUSE IT it says so: waiting alone does
nothing then. In a two-row terminal that asks, the permission card says it in short under its answers instead. Wait for
the job, then send. You start with one terminal and can open more on the bench, up to four. One you open on the bench
joins claude 1's window as its front tab when the layout has no room for it, so the stream never starts with it hidden.

**The Roblox window.** It joins the desk with the first work that lands, titled with VIBESLOP's current build. With no
playtest it drives the build on autopilot, drained of colour under an **AUTOPILOT** tag and with none of the build's
HUD, so it never passes for a playtest; a line over the Play button says Enter starts a playtest (on the Baseplate,
that the plate is empty and has no car yet), and flashes when W, A, S, D or an arrow is pressed there. A playtest that
ends leaves its report there, headed "Playtest over".
**Play** (Enter) starts a playtest: the current build with exactly the
unfixed bugs switched on, driven by you while the window has focus. Press B, click the game, or press **Report a bug**
within a few seconds of seeing a bug. Words report one too: say what broke, or "bug", and while chat has your keys the
Say box offers a line that names the bug on screen. Words you say are timed from when you said them, not from when the
recognizer, about a second behind, passes them on (`SENSES.heardLateSec`). Esc stops. When VIBESLOP is fully built,
**Publish** (P) waits beside **Play**. Publishing ends the run, so with every feature stamped P asks once, in a card just
above the Publish button, and a second P while it shows publishes. With a feature still to stamp, P says which are
missing.

The builds get better with the build points, and each is a playable game (user, 2026-12-14: "you are going to have to
make the partial games because one of the steps is to playtest them"):

| Build | What it is |
|---|---|
| Baseplate | An empty place. |
| CAR GAME (1) | Drive to the green thing. |
| Cone Rally | One lap through the gates in order. |
| Flip Lot | Land flips for points. |
| Trail West | Drive the family west, three stops. |
| Last Exit (beta) | Pack the car, then get your family as far as you can. |
| Last Exit 1.0 | Pack the car, then outrun the storm. |

Drive with W, A, S and D or the arrows. In the air, up flips and left and right spin. H is the horn. 1 and 2 answer a
stop's card. On the packing screen, the arrows or W, A, S and D move the item, Space places it, Q rotates it, Tab skips
it, and Enter is done.

**Gacha Gamblor.** Balls drop through pegs into prize bins, and each ball costs the bet. Space spins one ball, X spins
ten, and [ and ] step the bet; while the window has focus, Spin, ×10 and Auto show their keys. A click on the board
spins only when the window already has focus, so a click to focus never spends. The board pays back less than it takes,
on average. Its odds are dealt from a shuffled deck of tickets, so each deck's worth of drops holds every bin's exact
share. Bigger bets open as your fans grow and stay open; a new channel can already bet $500 a ball, and its machine
starts at $100. The bet says what it is to this chat ("bores chat", "chat wants more", "chat loves it"), and the edge
under it lights up with it. (user, 2026-12-14) "everyone just kind of loves [Gacha Gamblor]
so [Gacha Gamblor] is fine." **Claude Auto-Spin** is in the shop: Claude drops balls for you, worth less to chat than
your own hand, and it stops when money runs low. A toggles it.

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
easy ones. A match goes on from one day to the next, and the streak from a saved run. Nothing in the match moves while an
ending plays, and what chat was told of your play stays as it was. The scenes and their music are in `deadwatch/ending/`,
drawn on a canvas of their own whichever look is on.

A click takes the mouse, and Esc gives it back:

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
idle, and a key held into a wall or a weight on the button changes nothing. A frozen aim, shots at nobody or next to none
of them hits, shooting while spinning on the spot, and never firing at the dead in front of you read as autopilot. Turning,
walking, shooting and calling out with T are all play, and neither the floor nor the breather between rounds counts as
sitting still.

Keys off the match for under a second are a glance: it reads as if you sat at it touching nothing. Left longer for a short
trip of the hands (a prompt typed, an ask, a mail) it reads as paused, for 20 s at most; left longer than that, or for no
trip, it reads idle. What chat sees of your play is measured on the seconds the keys were on the match: back from a trip,
the match waits up to 2 s of its play for your first touch (worth nothing yet, never idle), and while you shoot, reload,
swap guns or put the crosshair on someone you come back to the reading you left, never worth less than the trip paid,
and it moves only with what you do then. Come back and touch nothing, or only wave the mouse for a second with someone to
shoot, and it reads the match's every second. A death in the trip is the match's doing: while down you are read on the
match. Gacha Gamblor's drop rate keeps through a trip the same way: it waits 2 s for your first ball, and keeps while you
drop balls at the rate it read, never worth less than the trip paid.

It is drawn twice from one art brief, and `?look=codex` (the one players get) or `?look=opus` on any page picks one.

**Chat.** The stream title is pinned at the top and the feed scrolls under it. Below the feed is the tray of what waits
on you:

- **Asks.** A question wants an answer: click a reply (the press answers, so a slow click while another window has the
  keys answers too), press 1, 2 or 3 while chat has the keys (the card shows Alt+1 while it does not), or select it and talk. Down selects the card below and Up the card above. A demand wants
  something done, such as a game on half the frame, your face filling it, or a bigger bet. Each ask has a clock, and a
  reply can misread it. A new ask or rainbow name joins the tray above the cards already there, so they do not move
  under the pointer.
- **A rainbow name.** Now and then a viewer with a rainbow name arrives. Shout them out before they leave: say their
  name, type it, or point at it and talk. Alt+S starts a typed shout-out from any window; once the name has left, it
  says so instead, and a shout-out line still in the Say box says the name left. A shout-out draws viewers,
  money and a burst of chat. (user, 2026-12-14) "if you shout out to that audience member, generally good things
  happen."

The **Say box** is chat's bottom row and your mouth without a microphone. While chat has focus you type your own words in
it, and Enter has them said out loud by the voice you picked while setting up. (user, 2026-12-22) "you can type and it'll
read your 'responses' live to you". Words in capitals are shouted. The game takes the words as it takes recognized speech:
a name called out, a question answered, "let's go". Where a line is worth saying the box offers it in grey: a shout-out's
greeting, the reply to a guest, the sponsor's slogan during an ad read. Each character buys a moment of talk.

**The inbox** (`Inbox`, the channel's address: `xqc@gmail.com` for xQc). Light webmail inside the dark desk, read as Gmail without Gmail's logo. Up and
Down move through the list, letters type a reply, Enter answers, and Backspace archives. Enter never follows a link. On
a mail whose one answer is Archive, or a scam whose only other choice is its trap, Enter archives; a mail with a link
worth clicking, such as the Morse code one, waits for the click or Backspace, and Enter there says so. An Enter the
mail turns down, such as a sponsor's before its reply is typed, shakes the reply and says why in the mail ("Type the
reply first: 23 letters to go."). Once a reply is begun, Backspace edits it. With no mail open the list takes most of
the window. The inbox opens off air over chat; once another window has the keys, it minimizes itself rather than hide
chat, unless chat lies over it or it is on air, and Alt+9 brings it back where it was. Mail brings money (Streamr
payouts, sales), token credit, sponsor deals, noise and scams. (user, 2026-12-21) "Yes, Streamr should be paying
you!" (user,
2026-12-19) "also offers do scale based on stream size. nonlinearly, but they do scale." What a mail pays grows faster
than the stream: the sum it names is its written sum times the stream's viewers over 95,000 to the power 1.5, counting
those watching when it came, or yesterday's average for the morning's mail (`INBOX.payViewers`, `INBOX.payPower`). A
stream of 12,000 viewers is paid a twenty-second of the written sum, one of 50,000 about two fifths, and one of 370,000
nearly eight times it. A scam takes what it says. A sponsor's deal attaches a string. Some deals want an ad read: a
click anywhere on the deal line starts it, and you say the sponsor's line on stream once, smiling if the deal says so;
the line names the key that talks it from where your keys are (Alt+1 and type, Enter in the Say box, or T in a game).
Typed into the Say box as shown, the line is the read; spoken, it takes as long of talking as the line takes to show,
never more than 5 s. Others want a game kept on the frame for a stretch, or kept off it until midnight. The deal's tag
sits just inside the frame's bottom edge and shows the game's share, and while it is short, the keys that meet it. A
missed deal makes that sponsor quiet for a few days.

Every mail is due within a day. (user, 2026-12-15) "All emails have to be responded to within a day." A mail is due by
the end of the stream day it arrives in. One that arrives in the stream's last minute, or overnight, is due by the end
of the next stream day. A mail with its own shorter clock keeps it. Any choice answers a mail, archive included. A mail
not answered in time lapses as if you had turned it down. The toast of a mail arriving live names Alt+9, and for mail
with money in it (a payout, a sale, a sponsor's offer, a refund) says when it is due. Only the newest mail's toast
names the key, and none does once the inbox has the keys: the phrase goes the moment you press Alt+9. The list says
"due today" and counts down the last minute, and the summary counts the mail that lapsed.

**Guest events.** (user, 2026-12-15) "This is just an event where somebody well known goes onto your chat and everyone
is very interested in vibe coding while that event is active." The guest meter fills while you are live, faster the
further VIBESLOP is behind a pace that builds it in 20 days, faster the longer code has been off stream,
and faster while a job waits for money. Every player meets the first guest by day 3, and a player on pace one about
every third day after that. A player who is not coding meets them more often, about every second day. (user, 2026-12-15)
"It's basically if you're playing the game and you're just dicking around and not finishing your game because you feel
like you're being punished for it. It's sort of an incentive to take some time and just take advantage of it: go and
make your own game." The meter shows on the frame's bottom edge once it is a quarter full, and chat talks about it as it
fills. When it is full, the next guest emails you, but only early in a stream: by 4 PM on the clock, so that the email's
answer and the visit fit before midnight. The meter's tooltip gives that time. A meter that fills later says the guest
"writes next stream", and the email comes the moment the next stream starts.

The email shows as a card over the window that has your keys. Accept with Alt+Y and turn it down with Alt+N, from any
window, or answer it in the inbox. It has its own short clock, and turning it down or letting it run out drops the meter
to half. Accepting starts the event at once. For half a stream day (user, 2026-12-14: "It lasts for like half a day.")
the guest is on a call tile in the frame and in chat. The tile docks down the side of the frame away from the code.
When code reaches both sides, it docks along the frame's bottom edge and the windows there end above it, so the call
never covers a terminal. There the line folds to the guest's words and one row, and the pointer anywhere on it opens the
replies above it, across its width. Code on stream beats anything else and stops wearing, token credit
arrives, every agent runs at fast mode's speed for the Regular price, every prompt lands as a full ramble's brief,
more agents may run, and interest jumps. Their
lines want answers: say their name or a word of the line, send the Say box's reply to them, press T while a game has
your keys, or click a reply on the call tile. The reply the keys send wears their key on the tile: T in a game, ↵ in
chat. A line left on read cuts the call short. Events never overlap, and the guests take turns, so nobody comes twice
before everyone has come.

| Guest | Who | The owner's words |
|---|---|---|
| `Potoooooooo` | Lauren, as "Pot" and eight o's | (user, 2026-12-15) "You could actually go call Poteto Potoooooooo instead (after the famous horse)" |
| `trq212` | Thariq, of OpenAI | (user, 2026-12-14) "look up the actual OpenAI guy's name or his Twitter handle" |
| `roon` | roon, of OpenAI | (user, 2026-12-15) "instead of Tibo let's do roon, another OpenAI Employee and well-known Twitter poster" |
| `bcherny` | Boris Cherny, who made Claude Code | (user, 2026-12-15) "we could get somebody from Claude too" (the pick is the coordinator's) |

A guest says only a line the research shows that person said to xQc on his call, or neutral talk about the game and the
prompts. `roon` and `bcherny` were not on that call, so theirs are all neutral.

**The facecam** (`You`). The cartoon xQc wearing your expression. (user, 2026-12-14) "You want to be able to see
yourself because some of it is like funny XQC moments." It sits in the frame's top-right corner, drawn over every
window but the title bars under it, and below a terminal's header row. It takes no keys: a click on it leaves them
where they are, with the window under it (Deadwatch's top-right corner) or wherever they were. Gacha Gamblor's logo and its big-win banner
keep clear of it: the banner moves beside it, a little smaller if it must, or under it. Alt+0 makes it fill the frame
and brings it back. With the camera on, your head's pose moves the cartoon and your mood sets its face. With the
camera off, the face keys and an idle motion drive it. Your video is never drawn.

### Harnesses and the shop

(user, 2026-12-14) "All the harnesses look kind of like physical harnesses with card slots so it's like a loose
interpretation of reality. ... You actually get to set up your harnesses. That's part of the game." A harness is a strap
of sleeves on the bench's felt. Cards sit in the sleeves and run left to right. Its tag carries a spell word such as
COOK IT, SWARM IT or FIX IT, and picking a spell fills its preset with the cards you own. You start with one harness and
can buy two more.

| Card | What it does |
|---|---|
| Builder | Builds. Fixes known bugs first. A Builder straight after a Builder is tired. |
| Planner | Every Builder after it makes fewer bugs and wrong turns. |
| Tester | Runs tests. Finds logic bugs. |
| Judge | Grades the work and sends wrong turns that landed back. |
| Swarm | The next card runs as three. Two in a row make nine. |
| Conductor | Clips into the head ring. The terminal takes the next ticket by itself, forever. |

Every harness needs a Builder. A new run's strap is COOK IT's recipe with the one card it owns: a Builder and a tired
Builder after it, worse than one Builder on Speed, Cost and Bugs and better on Hands, since one prompt runs both. For one
pair of hands that is the better strap: over the first three days on one terminal it made more income than one Builder
on 23 of 24 runs and more points on 21 of 24 (the person and the person with a microphone, seeds 4651-4654 and
4751-4758). The bench says when a card does nothing where it sits, its gauges show what the
arrangement will do, and **Dry run** (D) plays it through. On the bench, Left and Right pick a sleeve, Up, Down and
Space cycle the cards that fit it, Backspace empties it, and Tab goes to the next harness.

A job's seconds are one figure: its stages' work at the current speed. The bench's "A job 240 s" and the terminal's
start line ("On the stove: one builder, one builder. 240 s") both read it (`workSec` in `sim/systems/agents/cards.ts`).
The dry run lists the stages, which add up to it, then what a job averages waiting on your answer to a permission
prompt, on a Judge's redos and on the Conductor's next ticket, and the total with those waits.

A Builder works for two minutes in three passes of 40 seconds (`AGENTS.stageSec`, `AGENTS.passSec`). Each pass fixes the
known bugs first, may take a wrong turn or stop at a permission prompt, and lands its points as it ends, so one Enter
moves the build again and again while you are back on the stream.

**The levers.** Each control that sets the pace says, in one line under it, what it does to speed and to money, with the
numbers the simulation runs on: **Fast** or **Regular** (its speed and its money a second), **Type** or **Mash** (any key
types in Mash; typed keys while you talk fill the two-track combo, chat's HOW, twice as fast as mashed ones), the
terminal count (what one more makes for one pair of hands and the prompts it adds, "A second makes about 1.6× the
points for one pair of hands, and 1.6× the prompts to type", or how much the worker cap lets it add), the worker cap, and each card on the strap (its seconds
and money a second, and what it does to the cards after it; the money is what its stage bills on that strap, the 10% to
coordinate included when the strap has more than one stage or a swarm, and a Swarm's is a multiple of the next card's).

Every pace figure on the bench comes from one model of a desk for one pair of hands (`ui/bench/hands.ts`), fitted from
the scripted person (`sim/person.ts`), who types every prompt, talks, spins and answers chat with one pair of hands. It
reads three of the strap's gauges, Speed, Cost and Hands, and the terminals and the worker cap: the agents make no more
than every terminal's jobs at the Speed gauge and no more than the cap's agents can, the hands feed no more than a share
set by the Hands gauge and the seconds a point they give the build whatever the strap (a terminal's first prompt, the
playtests), and the two limits meet softly. A Conductor takes the typing (its Hands gauge reads 0), not those seconds.
After a retune `scripts/balance/bench-fit.ts` fits it again in one command. It rises with Speed and falls with Cost and Hands, so a change
that makes every gauge better never makes the forecast later; when a change makes it later, the line says which gauge
did it ("Later: more prompts to type for the same points (Hands).", or Speed, or under the worker cap Cost). Speed
prints two decimals; when a change of the strap alone makes the day sooner and no gauge, as printed, reads better, the
line names the gauge that did it ("Sooner: each job builds a little faster (Speed)."). The same model says how many seconds a day the
hands type, and each second typed costs the stream: Gacha Gamblor sits idle and nobody talks while you type, so for the
person 33 more seconds a day cost about a quarter of the day's income.

Under the forecast, whatever its word, the pace panel names the lever, or set of levers pulled together, that brings the
publish day soonest by the model and that the money carries, or, when none moves it by a whole day, lands the last point
most hours of stream sooner (an hour at the least: "about day 7, 4 hours sooner"): another terminal, or two or three at once, fast mode, the
Swarm, the Planner, each strap in the shop, the one a strap needs bought with it (a card or strap bought, then put to work
by the harness's own recipe), the rungs of the worker cap, the recipe filled from the cards you own, and the Conductor on the head ring (COOK IT's recipe
leaves the ring empty, so a fill keeps a Conductor that is on it). Prompt Caching builds no faster and is named, after
those, while it takes more off the rest of the build's bill than it costs ("and the rest of the build costs about $89,000
less"): where money is the limit, a cheaper point is more points. Of two on the same day, the one that leaves the
stream as it is goes first, then the cheaper in the shop, the cheaper point and the faster. A lever that leaves more to
type than the desk as it stands says what it costs in its line ("Buy the Swarm, then open a second terminal, turn on
Fast and fill harness 1 from its COOK IT recipe: about day 11, 24 days sooner, $10,000 in the shop, a point costs 1.48×.
It adds prompts to type, and chat pays less while you type."). The score is the day you publish, and measured to
publishing (`scripts/balance/lever-publish.ts`; the table is `.drafts/streamer/notes/lever-to-publishing.md`) a terminal
or Fast brought the scripted person's day sooner on nearly every bench, 10 to 15 days sooner on day 2, while chat paid
less each day on the way; until 2026-12-21 the bench named only a lever that adds no typing, and on the first night and
day 2 it named none. On unseen seeds one named lever of 42 was followed by a dead stream (personMic seed 5206's day 2:
the second, third and fourth terminals, then $28,000 spent in the shop on the same bench). The income lost is said, not
a veto, unless the run would go broke for it: a lever that adds typing is named only when the money in hand and the
income it leaves carry a day of its desk in its own mode (Fast when it turns Fast on). With the Conductor
on, the hands no longer type each prompt, so another terminal or Fast keeps the stream too.  It never names the
second harness, the Climbing Harness on day 2, or a strap whose new sleeves no card you own would fill. With
every terminal open, Fast on and nothing on sale that builds faster it says so ("This is what full burn looks like."), and
with the last points a few hours away, that they land before midnight. The Judge and the Tester are not weighed: they make
better work, not more points. A set never carries a lever that adds no speed and saves no typing on top of the rest.

The line says the steps in the order they are taken: what to buy, then what its button does ("Buy the Chest Rig and the
Conductor, then open a fourth terminal, fill harness 1 from its COOK IT recipe and put the Conductor on its head ring:
about day 9, 3 days sooner, $28,000 in the shop, a point costs 1.2×."). While a part is left to buy, the button pulls
nothing and opens that part's shop row; once everything is bought, the button does the rest at once. A lever is weighed
by the desk it leads to against the desk the day's bench opened with, so what is left of it once a part is bought makes
the same day for the same money, and following the button and the shop rows ends on the desk the first line described,
with "With today's changes" at the day it said. The money it needs is the screens unit's
rule: a day of a lever's tokens (the run's pace, sped up by what the lever does to each job, not by the jobs another
terminal adds) within your balance and a day's income, its price on top; at the start of the day an eighth of a day of
its tokens in hand for a free lever and half a day beside the price for one you buy (what the shop has already taken on
this bench counts as a price paid); and your balance and a day's income carry a day of the lever's desk in Regular, as
the model's hands run it (`MONEY_RULE` in `ui/bench/levers.ts`), and never more than the points still to build cost. Where they cannot, money is the limit, and a channel whose money cannot pay its own
pace (broke after a dead stream) is offered no lever. If nothing you can afford brings the day sooner, the panel names,
whatever the word, the one that needs the least money ("The next thing to burn money on:"), what it needs,
how much is missing, and what the last stream made, and with Fast on a desk the money does not carry, the cheaper point
in Regular. That one pulls nothing: with a
part to buy, its button opens the part's shop row, and with none it is a line, not a button. When no lever is left at
all, or under the worker cap, it says what one day sooner needs, against this pace ("Day 9 needs about 1.3× this pace.",
or "a little more than this pace"). For the person and the person with a microphone the lever named, taken alone, made
more points over the next three days on at least three benches in four, and its line says the typing it adds whenever
the model says its desk types more than the desk as it stands: not of the Chest Rig
once Fast is on, which then takes typing off the hands. A change made on the bench shows as
"With today's changes: about day N", measured against the desk the day's bench opened with, which a reload keeps
(`ui/bench/levers.ts`, `ui/bench/opening.ts`). When a terminal opened or Fast turned on at the bench, with what the
shop has taken since, leaves a desk the money in hand and a day's income no longer carry all day (the
end-of-day part of the rule a lever is named by), where the desk the bench opened with was carried, the panel says so
("This desk can burn more than you have tonight: $22,572 in hand lasts it to midnight, $5,097 more than there is.").

The bench also names what holds the build that the pace does not say: a terminal held on an Allow card ("claude 1 waits
on an Allow card: it builds nothing until you answer."), a guest whose invite lapsed yesterday, the empty sleeves of a
strap you bought, with nothing built yet, that a prompt starts the build, and with every point in and money left, the
biggest bet at Gacha Gamblor that money can lose in a stream (`ui/bench/notes.ts`). On a broke bench on
a guest's day it says the guest brings token credit, not that tokens wait for chat.

More workers make results faster and cost more for each point. (user, 2026-12-14) "if you use more like large agent
workflows then you can get more results at the cost of less efficiency: faster results, less efficiency." A cap limits
the workers running across all terminals, and a job that would pass it waits. A guest raises it while on call.

The shop sells, for money and on the bench only:

- **Harness tech:** the cards past the Builder, bigger straps (more sleeves, and a head ring from the Chest Rig up), and
  the second and third harness. Each opens at a build of VIBESLOP, and some need another item first.
- **Upgrades:** Claude Auto-Spin, the rungs of the worker cap, and prompt caching, which makes agent time cheaper.
- Gacha Gamblor's bigger bets are listed too. They open free with fans.

Fast mode is one switch for every terminal, on the bench header and on the top bar. (user, 2026-12-14) "You can switch
between fast mode and regular mode."

### Bugs, playtests and publishing

VIBESLOP is fifteen features in five departments, built across seven builds. Build points fill the features a few at a
time. A new project builds fast: until the first playable build, CAR GAME (1), the agents' points count several times
over. The bench's Cost gauge says so ("3× boost"), and on the first bench after it ends, that it is over. The work
brings bugs, each a named way the build breaks. Logic bugs can be found by a Tester. Feel bugs show only
in a playtest. A found bug waits for a fix, and a Builder on that feature fixes it first. Now and then a fix does not
hold, and the bug comes back in a later playtest ("IT'S BACK").

A playtest stamps a feature clean when you reach the build's goal with nothing of that feature showing, the feature
fully built, and no known bug on it. A bug found on it later takes the stamp away. To publish, VIBESLOP must be fully
built and every feature stamped. The Roblox window says how many still need a clean playtest.

### Playing with keys alone

The game is whole with no microphone and no camera: you are a VTuber, picked while setting up or under the camera icon.
The Say box is your mouth, and the face keys are your face. The gear check says what the keys do in place of each sense
that is off.

Alt is Option on a Mac. Window keys use the key's place on the keyboard, so the layout does not matter.

| Key | What it does, live |
|---|---|
| Alt+1 | Focus chat, and with it the Say box. |
| Alt+2, Alt+3, Alt+8 | Put Gacha Gamblor, Deadwatch or the Roblox window on stream, in the free part of the frame or in place of the game there. |
| Alt+4 to Alt+7 | Focus terminal 1 to 4. |
| Alt+9 | Open the inbox on the first mail still waiting, the newest. Again: minimize it. |
| Alt+0 | The facecam fills the frame. Again: back to its corner. |
| Alt+Enter | The focused window fills the frame. |
| Alt+Left, Right, Up, Down | The focused window takes that half of the frame. |
| Alt+Backspace | The focused window goes off stream. |
| Alt+M | Minimize the focused window. |
| Alt+Shift+1 to 4 | Apply a layout. |
| Tab, Shift+Tab | The next or the previous window. |
| `=`, `-` | Grin or rage. One press holds the face for 10 seconds, from any window. Then it rests neutral, and turns bored only ten seconds later, as a camera face does. |
| T | One call-out line, while Gacha Gamblor, Deadwatch or a playtest has your keys and you are playing it. While a guest's line is open there, T answers it instead, playing or not. |
| P | In the Roblox window, once VIBESLOP is fully built: Publish. With every feature stamped it asks first; P again publishes. |
| Alt+S | Start a typed shout-out to the rainbow name in chat: the Say box offers its line and chat takes your keys. Type the name in any words, and Enter shouts them out. |
| Alt+Y, Alt+N | Accept or turn down a guest's email. |
| Backspace, Alt+Backspace | While you type: take back a key, or a word. |
| Esc | Pause or resume. While Deadwatch has the mouse, the first Esc gives the mouse back. |
| Alt+Shift+M | Mute every sound, on every screen. |

A game that has your keys takes every letter, so the Say box is out of reach. T is your mouth there. One press says one
short line about the game, about as long as a shout, and it never banks. It counts only while your hands play: a ball
dropped by hand lately, active play in Deadwatch, or input to the playtest. (user, 2026-12-14) "if you're playing and
you're engaging and you're responding, you still have to talk and respond to people in the chat". With a guest's line
open, T is your reply to them: it answers the line and goes on the air whether or not your hands play.

The hard way to play is two streams at once. (user, 2026-12-14) "if you're really an expert, the challenge is in talking
to the audience about [Gacha Gamblor] while typing prompts suggested in the same style into Claude. This is really
hard." The two-track combo rewards it.

### Playing with voice and camera

Each sense is separate, and each is optional. Turn them on in the bench's **Gear check**, or from the top bar's
microphone and camera icons while live. Before any device opens, the game says: "Your microphone and camera are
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
- **Typed lines.** They are read out by a voice that runs on the device (`voice.localService`), never a cloud voice; on a
  device with none, the words only show. They are kept nowhere.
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
  The camera's latest mood stays until it reads another. The save is cleared when the run ends. Your preferences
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
| `sim/` | The game as a pure, deterministic simulation: one `GameState`, actions in, events out. `core.ts` runs the day. Each system is `sim/systems/<name>/` with its `types.ts`, `index.ts` and `tuning.ts`. Also `fixtures.ts`, `bot.ts` and `testkit.ts`. |
| `ui/` | React. `store.ts` is the only bridge to the sim. `App.tsx` picks the screen by phase. `desk/` draws the grid, frame and windows, `windows/<kind>/body.tsx` each window's body, `live/` the top bar, `bench/` the bench and its sections, `screens/` the summary, endings and pause, `senses/` the bridge to the devices, `audio/` the sound. `keys.ts` routes the live keys. |
| `builds/` | The driving engine of VIBESLOP's builds, its WebGL renderer, the build ladder (`ladder.ts`), the named bugs (`bugs.ts`) and the bots that drive it. |
| `gacha/` | Gacha Gamblor: the machine (`engine.ts`), the board and its ball paths (`board.ts`), and the view. |
| `deadwatch/` | Deadwatch: the place (`map.ts`), the dead (`bodies.ts`), the match engine, the report it sends the sim (`report.ts`), the hands' input (`controls.ts`), what the HUD says (`hud.ts`), the endings of a match and their music (`ending/`), the two looks that draw it (`looks/`, behind `look.ts`), the ways of not playing (`bot.ts`), and the view. |
| `senses/` | `voice/` (the meter), `speech/` (on-device recognition and the name matcher), `camera/` (the face tracker and the expression reader), `avatar/` (the cartoon face). Each has a fake for scripts. |
| `identity/` | The channel: the login (`Login.tsx`), the name kept in this browser and the one ask for nicknames (`record.ts`), and the nicknames and tokens (`channel.ts`). The game's texts carry `{ch}`, `{Ch}`, `{CH}`, `{chtag}` and `{chemote}` where the channel's name goes; the sim keeps them as text and a view fills them. |
| `content/` | Written content as data: `chat.ts`, `coding.ts` (prompts, agent lines, wrong turns, spells), `mail.ts` (mail and the guest roster), `screens.ts` (shop, summary and endings), `titles.ts`, and `rainbowHeard.ts` (what the recognizer heard of each rainbow name). |

Streamer Mode shares a few store-free modules with Civilatum: the 1440x900 `Stage` (`src/ui/kit/Stage.tsx`), the typing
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
- No `Math.random`, `Date`, timers or browser objects. All dice come from the run's seed, and the inbox, the agents'
  words and the Gacha machine keep dice of their own, so text and mail never move the game's dice. `sim/purity.test.ts`
  checks every sim file, and the side-game engines and content the sim imports, for these rules.
- The fast games run at frame rate in their views and report to the sim through actions. Deadwatch sends
  `deadwatch/report` about once a second. A playtest's drive runs in the Roblox window and sends `build/moment`,
  `build/report` and `stream/played`. Gacha Gamblor is the other way round: `gacha/spin` charges the bet and the pure
  engine decides every ball at once, and the view replays the falls on the sim's clock.

### Everything is an action

Everything a player can do is an `Action` sent through `act()`, and a view holds no rule the simulation needs. A key, a
click, a script and the bot send the same actions, so a script can play every mode and the bot can play whole runs
with no browser. The senses are actions too: `stream/senses` turns them on, and the bridge turns devices into
`stream/voice`, `stream/heard` and `stream/face`. The keys send `stream/say`, `stream/emote` and `stream/callout`.

In the browser, `window.streamer` drives the running game:

| Call | What it does |
|---|---|
| `streamer.getState()` | The live `GameState`. It is mutated in place. |
| `streamer.act(action)` | Dispatch one action, then save, play the events' sounds and re-render. |
| `streamer.refresh()` | Re-render after a script changed the state by hand. |
| `streamer.toast({ title, tone, detail, near })` | Show a private toast; `near`, a selector, draws it just above that element while it is drawn. |
| `streamer.senses.say(text)` | With `?speech=fake`, the fake recognizer hears `text`. |
| `streamer.senses.status()` | Each sense's phase and the sentence it shows. |
| `streamer.channel.get()` | The channel: its name, its nicknames, where they came from, and whether one is chosen. |
| `streamer.channel.set(name)` | Log in as `name` by the login's rule; a refused name returns `{ why }`. `streamer.channel.logOut()` logs out. |

For scripts, `window.streamerAudio` plays a cue, mutes and reads the sound's levels. On the sound bench
(`?game=streamer&only=ui-audio`), `window.streamerAudioCheck()` runs the offline level check.

### Extension points

These let a new part arrive without edits to the shell:

- A window's body is `ui/windows/<kind>/body.tsx`, default-exporting a component. `ui/windows/registry.tsx` finds it.
- A bench section is `ui/bench/sections/<name>/section.tsx`, default-exporting a component, with `title` and `order`
  exported beside it, and `badge` if it wants one. The gear check and the shop are the two today.
- A part page is any `part.tsx` under `src/streamer/`, default-exporting a component (see "Dev pages").
- A new system is one line in `sim/types.ts` and one in `SYSTEMS` in `sim/core.ts`.

### Saves and storage

Streamer Mode keeps everything in the visitor's `localStorage`, under the `streamer/` prefix. Civilatum keeps its own
under `civilatum/`.

| Key | What is there |
|---|---|
| `streamer/save` | The whole `GameState`, dice and clocks included, and a running playtest's drive. That includes the `senses` slice with the camera's last read (`camera`), and without the words recognized (`heard` is saved empty): "Privacy" lists all it holds. Written every couple of seconds while it changes and when the page is hidden or closed. Cleared when a run ends. |
| `streamer/best` | The best score for each senses class (`keys`, `mic`, `micCamera`). |
| `streamer/channel` | The channel's name (none while logged out) and the server's nicknames for each name asked for. Apart from the run: a new run keeps it. |
| `streamer/you` | How viewers see and hear you: webcam or VTuber and which one, microphone or typing and which voice. |
| `streamer/typing` | **Type** or **Mash**. |
| `streamer/muted` | The mute switch. |
| `streamer/hint/onStream` | Day 1's keys hint has been done. |
| `streamer/camera/resting-face` | The camera's resting face, twenty numbers. |

(user, 2026-12-19) "you can pretty much always recover your run, at least for now". A save another build wrote goes
on: `ui/save.ts` fingerprints the state's shape, and a save of another shape has each field it lacks filled in as a new
run of its seed has it (`ui/old-saves/` keeps saves written by five earlier builds, the live one included, and
`save.test.ts` plays each on). The builds up to commit 471535b kept a field in the clock for how a run was lost, always
empty in them, and the loader drops it; a save of theirs left at one of the old endings would open as the next day's
bench with its money, fans, build and upgrades as they were. A save of a `SAVE_VERSION` this build does not know (a
change of meaning bumps it), or one that cannot be read or played, is refused and a new run starts, and the bench says
so. A dev page reads the save and never writes or clears it.

### Dev pages

Run `pnpm dev` and open these on `http://localhost:5173/`:

| Query | What it does |
|---|---|
| `?game=streamer` | Streamer Mode's page; without it the dev server serves Civilatum's. A built Streamer Mode is this page alone, so there the rest follow the address directly, as `?only=deadwatch`. |
| `&seed=<n>` | Pins the run's dice. |
| `&fixture=<name>` | Opens a named state from `sim/fixtures.ts`: `fresh`, `bench`, `midRun`, `lateRun`, `summary`, `won`, `floored`, `agents`, `playtest`, `victory`, `defeat`. The bot plays each from a new game, so the rules can reach it. `floored` is a channel dead streams took to the floor of fans, broke, on its next bench. `victory` and `defeat` are live with Deadwatch on stream, and its match is won or lost two seconds after the page opens. |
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
`&fixture=bench&voice=fake:denied` opens the real camera. Add `&voice=fake&camera=fake` to keep the real devices closed.

A part is named by its folder with `/` written as `-`: `src/streamer/gacha/part.tsx` is `?game=streamer&only=gacha`. An
unknown name lists every part. The parts today are `builds`, `gacha`, `deadwatch`, `newmodel` (the cutscene that opens
day 2), `senses-avatar`, `senses-camera`, `senses-speech`, `senses-voice`, `ui-audio`, `ui-bench`,
`ui-bench-sections-gear`, `ui-bench-sections-shop`, `ui-live`, `ui-screens`, `ui-senses-bench`, `ui-windows-call`,
`ui-windows-chat`, `ui-windows-facecam`, `ui-windows-inbox`, `ui-windows-roblox` and `ui-windows-terminal`. Each part
reads parameters of its own, listed in the comment at the top of its `part.tsx`. List them again with `find src/streamer
-name part.tsx`. One part shows your video: `senses-camera` draws the live camera beside its readings, to tune the
tracker by. The game never does.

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

`sim/wrecked.test.ts` plays a whole run by script from the worst place; `ui/save.test.ts` loads runs saved by earlier builds (`ui/old-saves/`);
`ui/imports.test.ts` and `sim/purity.test.ts` follow the imports; `ui/keys.test.ts` compares each window's keys with the
desk's (a new window goes in its table); `ui/draws.test.tsx` draws every state a run passes through. The balance is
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
npx tsx scripts/balance/streamer-money.ts 4201-4208 beginner,follower,personBest,best AGENTS.workerSec=80
```

`scripts/balance/streamer-options.ts` prices each way of running the agents over a stream: the points a second and the
dollars a point of every harness, in Regular and in fast mode. `docs/BALANCE.md`, section "Streamer Mode", has the
runs' results, the profiles and how to run both scripts.

These run the real page in headless Chrome, and the comment at the top of each has its exact usage. The checks print
their problems and exit 1 if there is one. Two are screenshot tools: `scripts/shoot-mail.mjs` and `builds/shots.mjs`
exit 1 only when the page reports an error. `ui/senses/bench/stream.mjs` prints what reached the game and leaves the
judging to you, so its exit code says nothing.

| Script | What it checks |
|---|---|
| `identity/login.check.mjs` | The first visit by real keys: the login first, a refused name, a name and Enter, chat, the top bar and the inbox using it, a reload, Log out. |
| `scripts/fit-streamer.mjs` | Everything on the live screen fits where it is drawn, at 1280x720, 1440x900 and 1920x1080: the layouts, every pane at every size, the top bar at its longest, the toasts, the hint, and drags. |
| `scripts/drive-events.mjs` | The guest events and the mail clocks, played by keys and clicks. |
| `scripts/drive-mail.mjs` | A day of mail: arrival, the inbox keys, a sponsor's reply, a deal, a guest's email, the summary. |
| `scripts/shoot-mail.mjs` | Screenshots of the inbox, the call layer, the shop, the summary and the endings. |
| `ui/windows/gacha/desk.check.mjs` | Gacha Gamblor and Deadwatch on the real desk, with a real mouse and keyboard. |
| `ui/windows/roblox/pack.check.mjs` | The packing panel by real clicks and keys. |
| `ui/windows/call/strip.check.mjs` | The call docked along the frame's bottom edge: a real mouse moving step by step from its folded row reaches each reply, and a click answers. |
| `ui/windows/chat/reply.check.mjs` | A chat ask's reply pressed and held 90 ms while another window has the keys answers it, in each layout at 1440x900 and 1280x720. |
| `ui/desk/face.check.mjs` | A click on the facecam over Deadwatch's corner, and a press on its title bar, leave Deadwatch the keyboard; its title bar still carries it. |
| `ui/live/waits.check.mjs` | The top bar's waiting chip on a bar of every width, a pixel at a time: it settles at each and the page never throws, at 1440x900 and 1280x720. |
| `builds/keys.check.mjs`, `builds/layout.check.mjs`, `builds/shots.mjs` | The builds' part page: its keys, its HUD's layout, and screenshots of every build and bug. |
| `ui/senses/bench/stream.mjs` | A stream played through the senses bridge, with the fakes or with recorded audio. |

Two checks run in Node, at a size too big for the suite. `builds/agree.check.ts` checks that a bug the picture shows is
the bug the count counts. `builds/keyboard.check.ts` plays every build with a person-like driver on keys and fails when
a clean build misses its goal. The voice meter's bench (`senses/voice/bench/`), the camera's check
(`senses/camera/check/`) and the face line's reel (`ui/senses/bench/face-reel.mjs`) measure the senses against recorded
clips. Their measurements are in the comments of the tuning they set.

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
| `CLOCK` | `sim/systems/clock/tuning.ts` | The stream's length, and the early and late days that read the score. No day is the last. |
| `AUDIENCE` | `sim/systems/audience/tuning.ts` | Interest's lag, every source's value and wear, the talk, face, chat and two-track factors, moments, viewers and fans, dead chat, a dead stream's cost and the fans' floor, the comeback under the starting fans, the day 1 floor, grace and slow first fall, silence's fan loss. |
| `MONEY` | `sim/systems/money/tuning.ts` | The starting balance, subs and donations. |
| `CHAT` | `sim/systems/chat/tuning.ts` | The feed's speed, bursts, asks, rainbow names and what a shout-out draws, the silence lines' timing. |
| `SENSES` | `sim/systems/senses/tuning.ts` | Talk and the Say box's air, the call-out, the big-face line, the face keys, two tracks, how late recognized words come. |
| `GACHA` | `sim/systems/gacha/tuning.ts` | The bet ladder and the fans that open it, Auto-Spin. |
| `SLOT_TABLE`, `DECK` | `gacha/engine.ts` | The prize bins' odds and payouts, the deck of tickets. |
| `AGENTS`, `STRAPS` | `sim/systems/agents/tuning.ts` | Stage times, the cards' effects, swarm efficiency, bugs, wrong turns, permission prompts, the Conductor, prompt power, the new project's fast start, worker-second prices, fast mode, what a job held for money waits for. |
| `UNLOCKS` | `sim/systems/agents/shop.ts` | Harness tech: price, the build it opens at, what it needs. |
| `UPGRADES`, `MODS` | `sim/systems/upgrades/tuning.ts` | Auto-Spin, the worker cap's rungs, prompt caching. |
| `BUILD` | `sim/systems/build/tuning.ts` | Feature opening, fixes that hold, the risk word, first looks. |
| `TIERS`, `FEATURES`, `BUILDS` | `builds/ladder.ts` | The build points of each build, the features, each build's goal. |
| `MONEY_RULE` | `ui/bench/levers.ts` | What the bench asks in hand before it names a lever. |
| `HANDS_MODEL` | `ui/bench/hands.ts` | The bench's model of one pair of hands (`scripts/balance/bench-fit.ts` fits it). |
| `INBOX` | `sim/systems/inbox/tuning.ts` | Mail's arrival rate and mix, what it pays a channel, the late-mail window, ad reads, sponsors that go quiet. |
| `GUESTS_TUNING` | `sim/systems/guests/tuning.ts` | The guest meter, the lines, the call's lift. |
| `GUEST_EVENT` | `content/mail.ts` | What accepting a guest gives. |
| `KINDS`, `PRESETS`, `DEFAULT_FRAME` | `sim/systems/desk/tuning.ts` | Each pane's smallest size and the cells it needs on air, the four layouts, the start frame. |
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
| "This is streaming." in the empty frame, which starts as the left half. | `sim/systems/desk/tuning.ts`, `ui/desk/Frame.tsx` |
| The project is VIBESLOP. | `ui/panes.ts` |
| Silence never ends a stream: chat asks, fans leave. | `sim/systems/audience/tuning.ts`, `sim/systems/chat/silence.ts` |
| Guest events, one guest at a time, as an incentive to build. | `content/mail.ts`, `sim/systems/guests/` |
| Every mail is due within a day. | `sim/systems/inbox/index.ts` |
| Streamr pays. | `content/mail.ts` |
| Only a big expression counts. | `sim/systems/senses/tuning.ts`, `senses/camera/expression.ts` |
| Shout-outs are generous. | `sim/systems/chat/match.ts`, `sim/systems/chat/tuning.ts` |
| Rainbow names are sayable. | `content/chat.ts`, `content/rainbowHeard.ts`, `ui/senses/bench/names.ts` |
| Claude Auto-Spin is an upgrade. | `content/screens.ts`, `sim/systems/gacha/index.ts` |
| Bigger agent workflows: faster results, less efficiency. | `sim/systems/agents/tuning.ts` |
| A lot of money. | `sim/systems/money/tuning.ts` |

Code comments also cite the design drafts (`stream.md`, `economy.md`, `harness.md`, `builds.md`, `look.md`) and the
agents' notes (`notes/<label>.md`, `play-w3d`). Those are in `.drafts/streamer/design/` and `.drafts/streamer/notes/`,
outside git. This page is the record in the repository.
