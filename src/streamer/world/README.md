# Building a place

`?game=streamer&only=world` is the island. `F` lets the eye fly (W A S D, Q, E, drag to look), `M` is the map with every spot's name, `R` begins again, and the button in the corner has maps, spots, styles, the autopilot and how finished each place is.

**Ten minutes to a place of your own.** Copy this to `places/<id>/index.ts`, add it to the list in `places/index.ts`, and look at it.

```ts
import { box, hex, WORLD } from '../../../deadwatch/ending/mesh'
import { STUFF, type Place, type Prop } from '../../types'

const crate: Prop = { id: 'crate', solid: true, floor: 'card', draw: (s) => box(s, { ...WORLD, o: [0, 1, 0] }, [1, 1, 1], hex(0xd89a55), STUFF.card) }
export const yard: Place = {
  id: 'yard', file: 'yard_final', x: -126, z: 228, rx: 24, rz: 20,
  land: (x, z, y) => y + 1,                                          // the island's height comes in, yours goes out
  paint: () => ({ floor: 'dirt' }),                                  // null leaves the island's
  roads: [{ id: 'yard.lane', wide: 5, points: [[-79, 157], [-104, 190], [-122, 216]] }],
  build(site) {
    for (let i = 0; i < 5; i++) site.put(crate, -134 + i * 3, 224, { yaw: i })
    site.spot('view', -126, 240, Math.PI / 2)
  },
}
```

- **Directions:** x east, z south, y up, metres. A thing faces +x; `yaw` 0 looks east, `Math.PI / 2` north. The sea is y = 0.
- **Ground:** your `land` runs into the island's over the last 14 m of the rectangle. Within 182 m of the middle the ring road rules, whatever a rectangle says. NaN is a hole: every 2 m square that touches such a point is open.
  Walls, kerbs and anything sharper than 2 m are shapes (`site.draw`, `solid: true`), not land. He gets under the land through a hole and in no other way (`ride/walls.ts` `keepOver`).
- **A sea with waves one stands before** (`Place.bay`, `Bay` in `types.ts`; the only one is `places/coast/breakers.ts`): the place hands the painter a net of points and a few lines of GLSL that say how high the water stands at each,
  and says the same once more in TypeScript (`lift`), for whoever swims there: change one and you change the other. `draw/bay.ts` draws it in place of the flat sea, after the sky, so that one sees through a wave with the sun behind it. The flat sea is left out in `box`, and along the edge of that the net has to lie level.
  Which wave is the great one is in the state of `coast.surf` (`surf.ts`: one as he comes, one as he rolls along the water, else every third); its push is that of every other.
- **Roads:** a line of points and a width; `[x, z]` takes the land's height, `[x, y, z]` its own. It is rounded, kept under `steep` degrees, dug in, painted, and is a `Way` of the same name. It joins an earlier road where it meets it, passes 3 m or more above one as a bridge, and
  becomes a bridge over water. `wides` and `banks` change it from point to point. A height of its own holds only up to the next point that has one: give the end that has to meet something two of them.
- **Whoever does not steer** is led along the road he is on. Where it forks he takes the one with `main: true`. A bridge or a ramp of your own does the same if its `Way` says `pull: 4`, its width.
- **He goes where one points him** (`ride/lure.ts`): with no key to the side, whoever has just been steered and points within 30 degrees of something he may want is brought to it from 26 m on: every hat, every gift, whoever waits for a lift, the beginning of every rail and both ends of a narrow way (`pull` under 6) by themselves; anything else says it: `site.lure({ id, at, way, far, hits })`, `lure(me, s, w)` in an actor that moves (null: not now). Only where there is ground all the way and nothing in between. Whoever steers away from a road is let go, unless there is an edge or the water beside it. Whoever has not steered for eight seconds gets only what lies in his way, and comes back to the road. `ride/lure.check.ts [road] [v]`: how often he gets there, and what he misses.
  It holds him in a bend of 30 m and more, at the ten metres a second he does downhill; in a tighter one he is out of it before it has turned him. A rope beside it is the body of an actor with `gives: true` (`places/trail/low.ts`).
- **The eye of a place:** `site.lens({ id, at, half, blend, eye(s) })` lends one inside a box; `null` means not now. It goes over and back by itself, in half a second at least, stays for a second at least, and gives him back when he has been out of its picture for a third of one (`ride/lent.ts`). With `clear: true` it is lent only while nothing stands
  between it and him: say so wherever something of yours is as tall as he is. Draw it up for a wide window: in a narrow one it opens up and turns to him by itself, unless your `eye` takes the `shape` as well.
  Its third argument is his own eye, for a place that only turns his head (`glance` in `places/exit/film.ts`).
- **Somebody as large as a house who drives:** `hides(me)` of his actor gives the boxes the eye makes way for before he is there (`places/exit/family.ts`). A hat on top of something: `find(..., { climb: true })` is only for whoever stands up there.
- **Whoever hears him squeak:** `heard(me, s, w)` is called within `hears` metres (25) of the nearest of its bodies, wherever that is by now. Without a body say `where(me, w)`, or it hears him only where it set out (`at`).
  Light over the ground, as headlights throw it: `shines(me, s)` (`places/exit/sleeper.ts`); with the game's own at most six at once.
- **A thing of another place:** `site.put(prop, x, z, { of: 'trail' })` and `Place.layer(x, z, y)` stay a grey plan as long as that place is one. The Heap is built of them.
- **How small he is:** `smalls.mug`, `.coin`, `.pencil` ... (`things/small/`): 47 things everybody has held in a hand, at their true size (a metre is six centimetres), each a `Prop` that rests on its foot. All of them: `only=world-small`, `&thing=mug`, `&scene=plate`. Put them down with
  `site.put(smalls.battery, ...lying(site, smalls.battery, x, z, yaw))`, and they lie along the land and touch it, also in grass, which keeps away from them by itself: never lift one, it floats. On the plate `...onStuds(smalls.battery, x, z, yaw)` finds the studs nearby
  that hold both its ends. String and the elastic band are limp, crayon, rubber, memoryStick and crumbs have small bits beside them: they belong on flat ground, a note there or across four studs. The longer a thing, the more even its land: on a sharp hump the ends stand off. A few near the road beat many. `computerMouse` is there once on the whole island. How to make one more: `things/small/form.ts`.
- **Trees:** the eye goes round their crowns (`ride/crowns.ts` finds them by the name of the prop: `tree`, `poplar`), and round him for the window over the mountain, `inLeaves`.
- **How small he is:** `smalls.mug`, `.coin`, `.pencil` ... (`things/small/`): 47 things everybody has held in a hand, at their true size (a metre is six centimetres), each a `Prop` that rests on its foot. All of them: `only=world-small`, `&thing=mug`, `&scene=plate`. On the plate a small one lies in the middle of a stud (x and z at .5), in high grass it
  needs `y: 0.1` to be seen. A few near the road beat many. `computerMouse` is there once on the whole island. How to make one more: `things/small/form.ts`.
- **How small he is:** `smalls.mug`, `.coin`, `.pencil` ... (`things/small/`): things everybody has held in a hand, at their true size (a metre is six centimetres), each a `Prop` that rests on its foot. All of them: `only=world-small`, `&thing=mug`, `&scene=plate`. Never give one a height
  of your own, it floats: `site.put(smalls.battery, ...rests(site, smalls.battery, x, z, yaw))` lays it along the land, where the grass keeps away from it by itself, and with the height of the toy plate as the last argument on the studs near there that hold it. Small answers (`bit`, `heap`, below)
  and `mug`, `spectacles`, `headphones` of `isle/bits/stands.ts` do that by themselves. On a sharp hump the ends of a long one stand off: give it even land, and all of them the sun, for in the shade nobody sees them. A few near the road beat many. `computerMouse` is there once on the whole island. How to make one more: `things/small/form.ts`.
- **Trees:** the eye goes round their crowns (`ride/crowns.ts` finds them by the name of the prop: `tree`, `poplar`), and the window over the mountain hangs before them.
- **Setting down:** `site.put(prop, x, z, { yaw, size, tint, y })` for what is there many times (give it `far`, a tenth of the triangles), `site.draw(sink => ..., { solid, floor })` for what is there once, in the axes of the map. `solid: true` is solid as drawn, a function gives
  plainer shapes, left out one goes through it. Something narrow he goes under (a footbridge) is a Prop without `solid`, which goes when it is before him, and its shape `{ solid: 'only', airy: true }`, which the eye looks through. `site.land(x, z)` is the height, `site.road(x, z)` the metres to the nearest road's edge, `site.dice()` the place's own dice. What moves is an `actor` (`roams: true` if it jumps from one place to another: whoever was out of sight is left out of the next few pictures), what is knocked about is `loose`.
- **Things to knock over:** `site.loose(CONE, x, z)` with `CONE CARTON PIN BARREL TYRE BALL` of `ride/things.ts`; they stack, and a wall of them stands for ever and bursts. `loosen(w, s, i, { at, v, w })` (`ride/loose.ts`) sets one anywhere, `home(s, i)` puts it back.
- **Somebody new, or somebody better:** he is sculpted, not put together: thirty to a hundred lines in `cast/figures/`, how is in `cast/craft/README.md`. In your actor's `draw` call him with `live: lives(s, me, i)`: then he sees him, blinks and breathes. He may be drawn as often as you like, for a whole ox takes a hundredth
  of a millisecond; hundreds of one are a herd (`Actor.herds`, how is there too).
- **A flamingo, a gull, a pigeon:** `flamingo`, `seagull`, `pigeon` of `cast/`; gulls on posts, who watch him and all but fall off when he comes by fast: `site.actor(gulls(id, seats))`, `isle/gulls.ts`. A flamingo of the beach is a `Bird` (`places/coast/flock.ts`): `mould` says whether it looks ahead, has lost something or is asleep, and with an `id` one can bend it down.
- **Somebody else in a car:** `rival({ id, way, model, skill, from, draw })`, `ride/rival.ts`: he follows a `Way`, is bumped off it and comes back. `addCar(name, spec)` (`ride/cars.ts`) makes a car of your own, `castPose(car)` (`ride/stance.ts`) stands a vehicle of `cast/` on its wheels.
- **Names:** `site.spot('view', ...)` is called `<id>.view`. Every place has `gate`, `view`, `land`, `duckling`, `machine`, and the way `tour`.

**Look at it.** `b serve`, then `tools/tour <you> yard.view look:yard.view map eye:-126,30,280,-126,5,228`: he rolls from the spot, a photograph from it, the map, an eye anywhere. On the page: `world.goto('yard')`, `world.run(600, 'wd')` (or `'bot'`), `world.look('yard.view')`,
`world.map()`, `world.state()`, `world.cost()`. **After any change to a shader `world.programs()`**: it makes every program there is, of every style and with the arrow about, and says what the card has against them (nothing, if all is well); in play each is made only when it is first needed, and a mistake in one breaks the picture minutes later. `scripts/smoke-page.mjs` asks it before every publish. In Node: `buildNow(MAPS.island)`; `land/land.check.ts` times the building, says what holds a frame up, and rolls along every way (`land/land.check.ts island 5` starts it five times and takes the best: this Mac is never quiet).

**What the paint does by itself** (`draw/`, page `only=world-draw`): the last number of a corner is a material of `STUFF`. `grass`, `dirt`, `sand`, `road`, `stone`, `wood` (planks), `card`, `paper`, `cloth`, `metal`, `studs`, `leaves` and `fur` have drawn
strokes over your colour, measured in metres on still shapes and in the prop's own frame on copies; on an `actor` they stay plain, or they would swim. `glow` shines through the haze, `flat` takes no light, ten more than one of the first five is pale scenery. Grass grows by
itself wherever the floor is `grass` and nothing lies on it, with flowers. On balls and cones of `leaves` in a `Prop` grow leaves (`crown.ts`), on `needles: true` needles: draw a tree
as roughly as you like, nobody sees its corners. Whatever would hide him goes as a whole (below, "One thing to look at"). The colours of a map's `weather` and a place's `light` are mixed as on a palette; what each
style makes of them, as a film would (a lower and warmer sun, how much dust, how much light), stands in `MOODS` (`draw/light.ts`). The sun that is drawn stands lower than `sun` says.

**How it is painted.** Light is counted as light: `lin` makes it of a colour, `packed` puts it into the picture, `film.ts` makes a picture of it at the end. A new kind of surface calls `sunbeam`, `about` (how open the sky is there, and what the ground and the neighbours throw back,
from `above.ts`: the world as it looks from above), `painted` and `hazy` (`shade.ts`). How a material answers the light is one line in `FEEL` (`surface.ts`). No ink; he alone has a thin line in a dark shade of his own colours, cream when the picture is as small as a tile.
Four qualities (`pace.ts`), found by itself in the first two seconds; `&quality=0` to `3` holds one: 0 all of it, 1 no soft distance, motes or soft shadows, 2 fewer points, things plain from nearer, 3 no shade of corners and no glow either.
Whoever moves is drawn anew only when he would be a pixel behind (`land/kept.ts`; on a weak machine two), and until then he stays where he lies on the graphics card (`draw/moving.ts`): only what is new is sent. So the sink of a picture holds him and what is new; who keeps his drawing is in its `kept`.
What is far away has no round edges and no nails: corners closer together than a pixel and a half are one there (`draw/lean.ts`; blocks of the map in `draw/still.ts`, figures in `draw/troupe.ts`), but a pole stays a pole. You need no `far` for that; give one where a thing is there many
times. Whatever can wait is made while the browser idles (`draw/spare.ts`), never in a picture: the finer nets of all figures had cost every picture two milliseconds for the first minute (2026-12-31). All blocks of a place are one call, however many there are. Whoever hands in `copies` and has not
moved them says `same`: then nothing of it is sent.
What other machines are strict about: nothing less than 0 under `pow`, `sqrt` and `log` (`slanted`), nothing normalized that can be zero (`halfway`), `smoothstep` with its lower edge first, and only he writes a small fourth number into the picture.

**The clouds** are cotton wool that a child has glued on. `draw/clouds.ts` has their shapes, seven lumps each, and the graphics card makes a tile of each while the page loads: which way the wool looks, how deep its folds are, where it ends. `draw/sky.ts` lights it by the sun of the
place and hangs it in two rows, 6 to 14 degrees over the horizon; above that the sky stays empty. Late in the day thin strands burn behind them, before the sun and as low. `NEARBY` says where each of the nearer ones hangs, how broad it is, and from how much `Weather.clouds` on it is there. They move a little as he rides, so no two places have the same ones in the same corner.
Two look like something, each only over the place it belongs to (`cloudAt`): a hand over the rally road, a bitten cheese where he begins. Wherever something white has to be seen against the sky, look once what hangs behind it. 1985, cardboard and the plan have the same outlines without the wool.
**One thing to look at.** Four rules that the painter keeps by itself:
- **One writing at a time can be read** (`draw/reading.ts`), the others are pale on their boards until it is their turn. It finds what is written in the corners themselves: `write` gives them a stuff of its own (`STUFF.written`, `chalked`). Whoever says a `stuff` there is always read: `flat` for
  whoever speaks and for a word that jumps out of something, a floor's own paint for what lies on a floor (keep that pale). A game with another style than `trash` has all its writings.
- **What is between the eye and him goes as a whole**, and so does what is nearer than he is and fills more than a twelfth of the picture (`draw/way.ts`): copies and figures by their own box, whoever is drawn by hand by the box round his drawing (`land/stage.ts`). Never a hole in a thing, never dots. Whoever lives goes only when he
  is before the mouse (the cow at the edge of the picture stays). What is larger than a house stays, and so does what stands there once (`site.draw`): the eye goes round those. So a thing that may stand before him is a `Prop`.
  In the pause a tree goes as well (`Eye.still`), and the eye looks for a place from which it sees his face (`isle/eyes.ts` `freeFrom`): it asks what is drawn and not only what is solid (`film/coarse.ts`), once, for nothing moves then.
- **Within eight metres of him nothing is redder or brighter than he is** (`yields` in `shade.ts`), and no floor but sand shines brighter than that (`soil.ts`).
- **Light from above** (`Actor.lights`, `draw/cones.ts`): a pool on the ground, on whatever stands in it and on him, and as much of it in the air as you say. At most six at once, the nearest to him; it throws no shadow.

**In two parts.** On Big Cheese's own page nobody waits for a place he cannot see yet. What the island is there before anything stands on it (`land`, `paint`, `roads`, `waters`, `light`) is in `places/<id>/bare.ts`, and may import only what that needs; all the rest is behind `index.ts` and comes
after the first picture (`places/first.ts`, `Place.later`, `grown` in `land/build.ts`), and so do whoever goes about all over the island (`Place.more` of `ring` and `plate`) the rules of the game (`cheese/bigLater.ts`), what he carries, the hats that work and how he sits in a car (`cheese/himLater.ts`). So in `ring/first.ts`, `plate/first.ts`, `isle/`, `ride/` and `draw/` do not import from inside another
place, or from the game, what draws or steps something there: it would come back into the first part. A type is fine, and a number from a small file. `pnpm build:cheese` says how large the first part is: `index-*.js`, the largest one, 420 kB zipped on 2026-12-30, and at most 435.
**The climb in the wastebasket** (`places/heap/inside.ts`) is what a place can ask of the picture at most. `Place.takes(w, s, own, look, wide, high)` gives another eye, another light, him and everybody round him for as long as he is somewhere in it; the last `own` is the eye he
would have had, to come from and go back to. `Eye.soft` opens the lens (1.7: soft behind him and close to the eye), `Eye.open` takes the wires (`STUFF.wire`) out of the way between him and the eye, but not their shadows. `Look.weather` with `turned` goes over to another hour,
`Look.lamp` is one lamp that throws light, `Look.well` a basket round (0, 0) in which it is dark below and the sun falls in shafts, `Still.there` says when a still shape is there, while somebody else draws it the rest of the time. Grandma, the jury and the ox in there are those of `cast/`, in the poses of the climb (`roll/heap/folk.ts`).
Where it hands him over nothing jumps: `State.lead` is a pose he goes over from into his own, `Gate.settles` the last half metre onto the button, and whoever moves in there stays awake as he has left them (`Gate.left`, `heap/awake.ts`) until he is far away. The button is one for the climb, the island and the show: whoever comes down on it presses it.
**After rain** (`Place.pools`, `draw/pools.ts`; example `places/exit/puddles.ts`): flat water at one height that mirrors whatever is over it, and as much more as you like: `still` is made once and `live` in every picture, and both are seen in the water and nowhere else.
`deep(x, z)` says where it lies (0.5 is its shore, below that the ground is only wet), `rings` what runs over it. It is a picture and no floor: nobody rolls differently for it, only `fx/` throws drops there. One place of a map may have it. The world is drawn once more for it, half as fine and only
where there is water in the picture: 60,000 to 100,000 triangles, and nothing where none is in sight. Whatever stands lower than 14 cm over the water is not in it. `light.wet` makes a whole place wet without rain falling.
`Look.lamp` is one lamp that throws light, `Look.well` a basket round (0, 0) in which it is dark below and the sun falls in shafts, `Look.gone` names still shapes (`Still.name`) that somebody else draws now. Grandma, the jury, the ox, the old car and the cross cloud in there are those of `cast/`, in the poses of the climb (`roll/heap/folk.ts`, `road.ts`, `storm.ts`); the car is pressed so flat that its roof is where he rolls (`FLAT`).

**In the black room** (`places/under/`, `Look.wires`, `draw/wire.ts`) nothing is seen but lines, and those only where something has just touched them (`touches`) or a sound runs over them (`waves`): which line is lit how brightly is worked out on the graphics card, so hand over all of
them once, in the same array, and only say what has touched what. `bodies` are black, hide what is behind them, and have lines at even steps along a number of their own (`Field` in `cat.ts`: across a leg, round a nose). Everything in there says `soft: 0` for its eye: nothing is out of the lens.
**The cat** (`mind.ts` what it does, `show.ts` how it looks at a tick, `cat.ts` how it is modelled): it sleeps by the street; he squeaks by himself when he lands, the next squeak wakes it, and it never moves while there is light on it, nor to where there is some: another seat for it is a line in `SEATS`. With the hat, or after eleven seconds at an edge, comes the paw
(`T`, in ticks). There is no way from one pose to the next, and none is needed. A new pose is an entry in `POSES`.

**What it may cost.** 90,000 triangles of a place in sight, 350,000 in a picture with the shadow. `world.cost()` says how many and what for (`parts`), but only after `world.run`: before the first tick nobody is awake. `land/cost.check.ts [spots] [rows]` lists
what they are, thing by thing. What moves is drawn three times. Small things (studs, letters) go into a `draw` of their own with a short `seen`. `build` is a generator: `yield` after each part, so that none of them takes more than about 5 ms. What you give to `site.draw` is drawn later, one shape
at a time: it must not read a variable that has moved on by then, nor leave anything behind that `build` reads. The whole island is built in under 1.5 s.

## What every place uses (`isle/`)

- **Somebody who wants a lift:** `site.actor(lift({ id, at: [x, z, yaw], to: 'coast.grandma', tall, weight, draw, want }))`, `isle/lift.ts`. He waits there, waves, is picked up by whoever passes nearer than 5 m and
  slower than 13 m/s, or runs after him from 9 m, sits on top of the hats and of whoever is there already (`isle/pile.ts`: `rides(s, id)`, `seatsOf`, six at most) and points along the roads to the spot `to` (by itself, from the net of roads). `draw(sink, pose)` draws him in the origin, looking along +x; `isle/pose.ts` says what is in `pose` and `isle/people/granny.ts`
  is an example. `tall` is where the next one sits on him. `want(sink)` is the picture in his bubble, and on the tag over the picture: what he wants, never who he is. Not yet: `ready(me, s)`. Here one could think he is there already: `almost(s, w)`, and he says once more what he means. A rule of his own for getting on: `boards(me, s, w, far)`. Something of his own while he waits: `step`; whoever has a place of his own is `rooted`, and only after he has once been on the way
  does he stand at a bus stop by the road when he is left behind (`isle/stops.ts`; what he sits on there: `waits`). `brought(s, 'grandma')` says whether she is there.
  When she gets off he stops for 4 s and the eye shows both of them (`HALT`, `isle/eyes.ts`): keep the ground round `to` level and in sight, and fill those four seconds (`pose.feast`, `isle/feasts.ts`). What hangs in the sky over `to` while she is on her way is an entry in `isle/beacons.ts`.
- **The duckling of your place:** `duckling(site, 'trail', x, z, yaw)`, with `{ y, step }` if it swims or sits on something. Its spot is called `<id>.duckling`.
- **A hat:** `find(site, 'pancakes', x, z)`, `{ y, abs }` for a height, `{ on: 'greg', at: [1.6, 1.9, 0] }` on the first body of an actor. `{ given }` is a prize: his in the tick in which that says from where, wherever he is. It turns to him, hops, has a paper edge, and gives him his second of glory.
- **A hat:** `find(site, 'pancakes', x, z)`, `{ y, abs }` for a height, `{ on: 'greg', at: [1.6, 1.9, 0] }` on the first body of an actor. It hangs in a small warm cone of light with a thin white edge round it (two strangers had understood by that edge what is to be had; without it a brown hat was lost in the golden town), turns once in six seconds, hops when he is near, and gives him his second of glory.
  Whatever else can be picked up hangs in the same light and has no line round it: `lights: (me) => [shown(at)]` (`finds.ts`).
  How one is made: `hat(id, height, weight, soft, plan, pose)` in `hats/millinery.ts`, a figure of the workshop (`cast/craft/README.md`) of its own stuff, its foot at y = 0 and the next one at `height`, both on the axis (`hats.test.ts`). `soft` is how much it gives when he lands, `plan.bends` between which heights
  it leans with the one above it, `plan.yaw` which way its face looks: whoever rides sees it from behind and from his right. All of them in the cast room: `only=world-cast&cast=lid`.
- **The machine of a deleted game:** `machine(site, 'trailWest', x, z, yaw)`, `yaw` the way its screen looks. It needs 7 m of level ground in front. `isle/Arcade.tsx` plays the game itself over the whole picture (`State.inside`: the keys and Esc are that game's); the moment `machine` says which. The round is saved in the island's state and goes by its clock and keys (`isle/round.ts`).
- **What is saved:** everything in `State`, and people are in the middle of a run when a new version comes. A field you add to what `begin` returns, of a game or an actor, is filled in from there (`saved.ts`); one inside a list, or one that `begin` leaves null, is not: read that with a `??`. What
  breaks all the same begins anew where he stood (`breaks.tsx`, `builds/worldGame.ts`).
- **The gate:** the ring sets the six folders up. A folder elsewhere: `gate(site, name, x, z, yaw, tint)`.
- **Out of the sky:** `fallIn(s, x, z)` from `isle/sky.ts`: 180 m above that point, six seconds, steered; he leaves a hole in his shape. For whoever falls out of the world.
- **Something narrow** he goes through (a gate, a tunnel, a door): `narrow({ x, z, yaw, wide, long, low })` in `isle/eyes.ts`, called in `build`: the eye comes round behind him before it, and stays lower than `low` in there.
- **A hole in the ground:** `Place.holes`, points of the land's grid (4 m apart) that are not there, with the height at which the ground would be.
- **Does everybody get there?** `isle/lift.check.ts [minutes] [seeds]`: three strangers ride about: who asks them, who gets on, who arrives, and who is lost for how long. `isle/lift.each.check.ts [who] [seed]`: somebody takes each passenger where he points; `near`: who gets on when one only rides at him. `isle/tour.check.ts [minutes] [seed]`: the autopilot's round, and where nothing happens for ten seconds.
- **The way:** `onTheWay(w, at, goal)` is the next point of the shortest road to a goal, `farTo(w, at, goal)` how far it is, `isle/route.ts`: it is never behind a wall, and a road somebody has built on is the last one it takes. `around(w, s, to)` (`isle/around.ts`) is a way on foot, a point every metre, round whatever stands or lies there now.
- **On top of his head:** `topOf(s)`, `towerOf(s)`, `crownOf(s)` in `isle/tower.ts`.
- **A crowd of viewers:** clothes pegs, `cast/figures/peg.ts` (`peg(sink, frame, { colour, hat, squash, suitcase, live })`), and `crowd.ts`: `newPeg`, `stepPeg` (hops to where he belongs), `bowl` (he rolls into one, and it flies like a pin), `drawPeg`. Names over them: `nameTag` in `west.ts`.
- **On arriving:** the card with your `file` on it comes by itself, once.
- **A game with its rules on this page:** put it into `games/index.ts`, then `?game=streamer&only=world&play=<name>&level=2`. `&hats=box,party` puts hats on him. `world.run(600, 'bot')` lets its bot play.

## Into a toy (`isle/mouth.ts`)

**Whoever points roughly at a toy and rolls on is in it, the first time.** `isle/toys.check.ts [place.toy] [tries] [v]` says whether that is so: for each toy of `isle/toys.list.ts` and each side one comes from, with W alone, with W alone twenty degrees off, and with a beginner's hands. A new toy gets a line there. A place takes half a minute to a minute.

- **`mouths(site, 'flips.pins.mouths', [{ at, yaw, seen, deep, run, most, least }])`**, in `build`: `at` and `yaw` where one goes in and which way (without a `yaw` it is open to all sides), `seen` what he looks at when he wants to be in it, `deep` from how far, `run` how many metres straight before it he has room for, `most` and `least` how fast he comes.
  A last argument says when not. Every toy has an id of its own. Outside of forty degrees before a mouth he goes the shortest way a wheel can go (Dubins), inside of them as down a funnel. A plank or a narrow way wants a second mouth further on, or he rolls off its other side.
- **Only one toy has him:** the one he looks at, and it keeps him (`Wheel.drawn`). A thing that moves asks every tick: `draws(s, id, [mouth])` (`cannon.ts`, `exit/devil.ts`).
- **On the road that W alone goes along** a mouth takes people away from where the road goes: `heap.test.ts` and `ring.test.ts` say so. Say with the last argument that he has to have turned off it (`rainbow.ts`).
- It does nothing for the autopilot, for whoever brakes, and in the air.

## Do not touch the ground (`isle/lines/`)

A line over things that stand there already, 45 to 90 seconds: on the first piece one instrument begins a tune, each piece is a bar and a voice more, the wheel on the ground pulls the plug, and it goes on from any piece but the last he had.
`places/exit/line.ts` and `places/trail/line.ts` are two. In a place's `build`, and `withLine({ ... })` round the place, so that one hears it:

```ts
line(site, { id: 'rally', voice: 'exit', at: [215, 4, 110], reach: 60, crowd: whereTheyAre, faces: whereOneLooksFrom, pieces: [
  { rooms: [{ f: standFrame, half: [6, 1, 3] }], rind: () => onTop(standFrame, [[-5, 0], [5, 0]], 0.02), on: () => coneTop },   // a box he stands in: his foot counts
  { who: 'race', of: (body) => body === 2, rind: (s) => ..., eye: (s, own, shape) => null },                                    // the top of somebody who moves (Actor.body)
  { rail: { id: 'rally.wire', from: 0, to: 12 } },                                                                              // a part of a rail
] })
```

- **Only the land and the water are ground.** What stands on it is not, piece or not: it neither counts nor kills, and the tune plays on wherever he goes up there (the old telephone wires of `exit`). Only whoever sits for 8 seconds on something lower than 3 m and gets nowhere has come off too.
- **W alone goes along the strip** of a piece that `leads` (so many m/s at most; `carpet.ts`), whoever steers goes where he likes. Where he has to wait for somebody the piece says when that one is there (`comes`) and how much of the strip is rolled up until then (`rest`): the roll stops him, and then it
  rolls out over the gap (`rind` gets how far, 0 to 1). Whoever carries him (`carries`) carries the pale one of his best run too.
- **While it plays nobody else wants anything from him** (`onALine`): no arrow, no window over the mountain, no ball of paper. Something new that comes to him by itself asks that too.
- **Where somebody else carries him, something comes his way** every three seconds: `meets(s, high)` (`hop.ts`) when it is where he is. Space, and he is over it; or it trips him up, and nothing is lost. Ropes over the train (`trail/ropes.ts`), suitcases on the car (`loses` in `exit/family.ts`).
- **`rind`** is where its strip of red rind lies, in the direction in which one goes. The first one's is always there, and it is the only sign; each other one unrolls when he is on the piece before. It is limp and bends along its length by itself; where what it lies on is round across it too, `over` puts a point of it onto that (the canvas of the wagons).
- **`on`**: hands off he turns to this point by himself, so that W alone goes on. Give it wherever one stands and waits.
- **`eye`** is lent like any lens, one for each piece: from one to the next it goes over softly. **`step`** pushes him (a gust over a wire). On the last piece he turns to `crowd` and bows, 2 s, and then to `faces` and cheers: have all of them in the picture (the storm brings its face round, `sleeper.ts`;
  the family drives up), and look past him at them first where they are behind the eye (`EYES.top` in `trail/line.ts`). **`won`** is called from the last chord on, **`after`** draws what is different for good, **`shines`** is its light. `lineOf(s, id)` and `playing(...)` tell an actor of yours to wait for him, to hurry, to breathe. **`time`** is where a piece of a carton hangs afterwards with how long it took him.
- **A way back up right before each hard piece**, from the ground, or one falls out of the game with it: something that throws him (`exit.spring`), a board. It has to lie at least one piece before the one he fell from, or that piece says
  `again: true` (the raft: nothing before it is near). A second after a fall the strips come out again wherever it goes on, and `back` leads him up a plank then (`plank`, `soft.ts`).
  Try every way back with beginner's hands, ten seeds each: averages hide a place from which nobody returns.
- **Something soft** he comes to lie in (`hollow`, `soft.ts`): a mattress, hay, for whatever drives with him on it.
- **His best run** is in `LineMe.best`, about 300 letters for 45 s (`track.ts`: `pack`, `unpack`, `seenAt`), and rolls along pale the next time: drawn after him and only where he is not (`pale` in `draw/skin.ts`), and gone where it would be close to him or between him and the eye. The window called Trash shows how far he has come.
- **How hard is it:** say in `goals.ts` where hands want to go on it, then `lines.check.ts exit 20`: three pairs of hands, how many tries, how long, where they come off. `trace.check.ts exit good 1 0 3000 60` is one run line by line. A new voice is a list of who joins, in `noise/line.ts`.
## How it feels (`ride/`, `fx/`)

- **What his body does** is in the ride, for whoever draws him: `Wheel.body` (`over` to the side a key throws him, `fore`, `squash`, `dent` of the cheese, `glee`, and `look`: how much he looks at you), springs that answer in the very next tick (`ride/body.ts`). Nothing in the rules reads them. Something of yours goes wonderfully well for him: `delight(r, 1)`, and he is glad and looks at you.
- **He knows that somebody is watching** (`ride/regard.ts`): rolling along he looks at you for 1.5 s of every 4, never like a clock, with something small to do in between (`hums` in `hero/bored.ts`) that ends in that look; and 0.8 s after a landing, a save, and any moment of weight 2 or more within 18 m that is not his own. His eyes go first, to
  what comes next and then to you, then his head. `regard(r)` after something of yours that he should look round for. Never while he is nearly over, crouched or in the air. `hero/face.check.ts forty` says in how many of the forty pictures one sees both his eyes, and how much of the time.
  Turned round he looks into the eye however he lies, with no paw and no tail before his face (`hero/wheel.ts` `meets`, `Pose.aside`): a pose of yours need not see to that.
- **What the cheese weighs** is for the eye alone, and no rule reads it. Landing (`press(r, hard, v)`) it is a quarter flatter for four ticks and swings back past round once: `Poise.dent`, 1 all the way; the eye dips by it, and so may anything of yours. Saved it snaps upright (`snap`): whoever draws
  something on it while he rides asks `leanOf(r)` and not `r.lean`.
- **In a fall there are two of it.** `Fall.thing` is that of the rules: where it lies, when he has it, when he rolls again. It stops in its tracks. `Fall.show` (`ride/skid.ts`) is the one you see: it goes on as fast as it went, on its side, `scrapes` over the ground, rocks like a coin from `rings` on, lies there like a stone, and is where the other
  one is before he stands on it. Never let it off the ground: whoever saw that said a balloon. Draw, cast shadows and make noise by `cheeseOf(s, f)`; work out by `thing`. If you move `thing` it goes along; as long as you have him yourself (`held`) only `thing` is seen. `ride.test.ts` holds the two together.
- **Slow time:** `blink(r, ticks, rate)`. Only he and his cheese are slower, by `dtOf(r)`: whatever you add to the wheel's own movement takes that and not `DT`; what carries him along takes `DT`.
- **His own jump** (`Wheel.leapt`) is quicker down than up (`jumpWeighs`). Whatever else throws him flies by `G` alone, as an arc you have worked out does.
- **One good move after another** (`flow(s, r)` in `ride/flow.ts`, `flowing(r)` 0 to 1): a bend stood up out of, a late save, a thunk jump, a slope landed on, a twirl. A place that has a move of its own that is worth it calls it too. Moment: `flow`, its power how many.
- **Space in the air** kicks the cheese round (`Wheel.twirl`, 0 to 1; `ride/twirl.ts`), if there is time for it. Moments: `twirl`, `twirled`, `across`. In Big Cheese his cheese itches in his first big jumps until he has found it (`games/bigCheese/whirl.ts`).
- **Somebody new** (`State.saves` under five, `gentle(s)`) is helped where he does not notice. What you measure with scripted hands begins like that: `s.saves = 99` for somebody who is not.
- **`skid`, `danger`, `brink`, `deep`** say how hard he slips, how near he is to going over, how near he was, how deep he lay in the bend. Moments: `brink`, `carve`, `swoop`, `now`.
- **What answers him** comes by itself, by the floor (`fx/floors.ts`) and by the moments the ride says (`fx/gives.ts`); solid bits go through the sink, soft ones through `draw/puffs.ts`. It lives beside the state like the eye and starts anew with a new run. It moves on only when a picture is drawn: after `world.run(60)` in one go there is no dust and no smear yet.
- **The ground rushes by** (`draw/rush.ts`): what stands still near the eye leaves a streak as long as the eye goes, what `hero` draws does not. It is his speed one sees: an eye that swings round him, stands or cuts does none of it.
- **By his paws** (`ride/hang.ts`): off an edge or tipped over beside one with at least 3.1 m of nothing under it, he may hang from his cheese (`State.hang`, and `held` is `'hang'`: nobody else touches him, his hats and whoever rides along stay). It takes the
  place of a fall, never of a safe landing (unless he brakes or steers away from the edge), and throws none of the run's dice. Only at edges with room for him, his cheese and the eye: `tried(w, ledge(w, [], at, 3.1))` says whether yours is one; a body of an actor that hardly moves is one too. A place that takes whoever goes over its edge asks `holdsOn(w, s)` first. Moments: `topples`, `hang`, `slip`, `haul`, `save` with `what` `hang`.
- **A plain fall ends on his face:** he sits turned to whoever looks, his helmet, which had gone straight up, comes down over his eyes (`capOn`), he pushes it up and looks at you for 0.6 s (`finds` in `hero/fall.ts`), from behind his wheel if that lies between; after a splat for half a second as well (`outOf`). The rules only know how long he sits (`sits`, `SEES`);
  a key let go and pressed again has him up at once (`hurries`), and a second fall within 20 s has none of it.
- **How a fall ends** (`ride/splat.ts`): `Fall.hit` says from how high he came and what became of it: `puff`, `shape`, `flat`, `hole`, by the floor. Moments: `imprint`, `pancake`, `through`. From high up he lies on his back, and the eye (`ride/show.ts`) dives after him.
- **Who is met on the way down**, and the gull that has seen it: `isle/meets/`. An actor on whom one can fall softly says where with `lap` (every `lift` of 1.2 m and more does).
- `ride/hang.check.ts <who> <minutes> <seed> [list]`: somebody rides about; how often there was an edge, how often he hung there, what became of it.
- **The eye behind him answers what happens to him** (`STANDS` in `ride/eye.ts`: a row for each way he can be, and how soon there is all of it): as a rule 6 m behind him, a hand under his eyes and looking up a little, so that his head stands against the sky; back and wide when he is fast;
  down on the ground, looking up after him, when he flies; round to his face, 4 m away, before he goes over, and never farther round than that left on the screen is still left; far off and high when he rolls backwards. Along the road it slowly comes nearer and falls back and he moves across the picture
  (`SWAYS`), by where he is, and without ever turning the world. With reduced motion there is only the first row, and the one for backwards. It keeps the picture free (`crowded`): what fills more than an eighth of it nearer than he is makes it go nearer to him or round; what has a foot of its own (`Copies`: a flower, a tree, a post)
  is simply gone while it stands right before the lens (`Eye.near`, `atLens` in `draw/shade.ts`), but what is painted into the ground of a place is not: give large things beside a road a prop of their own.
- **An eye made out of `own`** starts six metres behind him and two and a half up, with his foot at 0.95 of the picture: raise its `aim` by half a metre and you cut off his cheese.
- **After you change the eye:** `ride/eye.check.ts forty` says where he stands in the forty pictures nobody has chosen, `rides` whether one sees where he will be in two seconds and how the picture turns, `danger`, `air`, `back`, `falls` and `tower` what their names say, `before` what stands before the lens and for how long, `cuts` where it jumps.
- **After you change a number:** `ride/feel.check.ts` says what the hand and the eye get of it, `feel.check.ts hands 24` what three people make of it.
- **"mouse" is still in use** (`isle/story/`): when the window comes `story.ts`, what the arrow does then `script.ts`, the words `words.ts`: a new passenger and a new hat need their names there. Where in the picture it stands: `place.ts`, for every shape of a picture and any tower of hats;
  it keeps its side of him and hardly changes its size while he swings about, and the eye makes the room it needs beside him (`storyEye`). Whoever sits on his head counts by his `tall`.
  It lies over the finished picture, and only he is before it: **`Look.over`** (`draw/over.ts`) draws whatever shall be read, as sharp at the lowest quality as at the best, and nothing of the world ever hides it or has to be cut for it. Only one arrow is about at a time: while `storyOf(s)?.show` it is
  that one's. `world.tell('three')` opens it now, `story.check.ts [minutes] [seed]` is a table of when and why it comes.
- **A window of your own:** `window(sink, frame, { title, text, buttons, wide, high })`, `isle/story/window.ts`: the frame's middle is its middle, z to whoever reads. `pressed: 'OK'` pushes a button in, `partsOf(look)` says where they are, `bodiesOf(frame, look)` makes it solid.
  `STUFF.screen` is painted as it is, day and night, hardly pales and throws no shadow; `STUFF.pane` is the same as glass, laid over the finished picture at every quality; `STUFF.window` is a window of a house that is lit at night.
- **The hour of the day** (`isle/story/hour.ts`): one number, 0 to 1, in `Rules.day`; `Look.hour` brings it to the painter. It rests only at one of `HOURS`, and on the mountain it goes by how high he is, down again too. A place's `light` tints it, one that is `timeless` keeps its own. How dark it is, `s.night`, is settled in one place, `darkOf`, for the hour, the lamp (`s.gifts.dark`) and the switch on the cloud (its own `dark`): nobody else on the island writes it. At night it is 1: whoever waits for a lift sleeps (`LiftPose.asleep`) beside a lantern, unless he is `awake`.
- **Whoever is home** (`isle/home/`, its `index.ts` says which file is whose): he changes something where he lives, and sits at the long table at night. `Lift.lives(me, s, w)` is what he does from then on, each tick, once he is
  there; true: he moves himself. A new passenger needs his guest in `who.ts` (`guestOf`), a seat in `seats.ts`, a chair and a plate in `set.ts`, how he sits there in `guests.ts`, and his `lives`. `outNow(s, id)` says that he is at the table and not
  where he lives: whoever draws him himself asks it. Who has no goal (the stowaways) says in `again` where he stands in the next playtest.
- **All that stands on the table** is one `Prop` for each state of it, made the first time and handed to the painter as a copy (`setOf`): so it costs nothing of our own time. Whoever moves there is stamped out of ready parts (`bake`).
- **To try it:** `&kept={"beta":false,"brought":["grandma","ox6"],"day":{"now":0.84,"been":[]}}` begins with these home, at night; `world.goto('ring.table')`, and let go. `isle/home/home.check.ts ride 20|ways|cost`.
## He himself (`hero/`, `draw/{portrait,body,mien,fit,felt}.ts`)

- **A pose is a list of numbers** (`Pose`, `roll/pose.ts`): `standing()` is all of them at rest, `toward(p, u, { ... })` brings some of them so far to others. On his cheese `hero/wheel.ts` lays one over the other: `stride` (his feet stay on their marks), `balance`, `leaps`, `bored`; in an act
  `hero/act.ts` does, in a car `car.ts`, in a fall `fall.ts`. An act brings all that belongs to it: nobody asks for its name further down.
- **What he feels** is one word of `FACES` (`hero/faces.ts`): `...FACES.proud`. Each has all the numbers of a face, so that one goes over into the other. A new feeling is a new line there.
- **Where he looks:** `gaze`, a point over the ground he stands on, in his own measure ([0, 0, 0]: straight on), and `you`, 0 to 1, whoever looks at him. Both eyes go to one point, no further than an eye goes, and never so far that one does not see the whole iris (`gazes` in `draw/mien.ts`).
  Whoever stands before him he looks at by himself.
- **No arm before his face.** `holds(p, u, eye, { left, right, tilt })` (`hero/arms.ts`) holds both arms out, meant over the road; `clears` takes whatever would lie before eyes, nose or mouth out of the way, for any pose on the cheese; `trails` lets his hands come a moment later. After you change a pose:
  `node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/face.check.ts [seconds] [seed]` rides with four hands and counts, `LIST=1` says when. It has to say nought.
- **Nothing goes through anything:** last of all, in every pose there is, `outside` (`hero/arms.ts`) leads his arms round his head, his helmet and his ears, so a hand put up at the brim holds it from outside; the ears are pushed clear of the shell by the shader (`draw/fit.ts`, and the same in plain numbers in `places/runner/rival/skinned.ts`), and no whisker lies before an eye.
  After you change a pose: `hero/through.check.ts poses` (83 of them, 20 s) and `rides 40`.
- **His rest is three quarters of his face,** some 40 degrees off you with his eyes on the road, and from there it is another 20 to a look, eyes first. Turned less, strangers saw only one of his eyes; looking at you all the time he would be a doll. There is white in his eye in every mood, on the side he does not look to (`bead` in `draw/felt.ts`).
- **Nobody snaps round:** `slowly(out, s, name, to, most)` (`hero/springs.ts`) is a number that goes no faster than that a tick; chest, neck and tail go through it, so an eye that passes behind him, a key or a landing never turns him in one picture. What is pressed together (`up`, `coil`) does not.
- **When nothing happens** he hums, looks at clouds, sniffs (`hums`), after a fall he shakes it off (`recovers`), and alone he waits (`bored`), all in `hero/bored.ts`.
- **His head stays level** (`hero/level.ts`): `turn`, `nod` and `cock` on the cheese are meant over the road, whatever chest and cheese do. It nods about his neck (`headOn`, `frame.ts`).
- **His face is one function,** `moved` (`draw/mien.ts`): where a point of his skin is now. Skin, lips, tooth, tongue and whiskers go through it, so nothing comes apart. The mouth is a cut in the skin, and what is under it the jaw. A new number for it comes along with his first bone (`MIEN`, `hero/bones.ts`).
- **What he hears:** any moment that is not the ride's own, within 22 m: his ears go up and his eyes go there.
- **Seen through a thing** he is flat and whole (`ghost` in `felt.ts`): there every point is drawn once, by whatever comes first, so near ears and paws come first (`Sculpt.fronts`).
- **He is the brightest thing in the picture.** His fur is a light caramel, his muzzle, cheeks and belly are cream (`brown`, `cream` in `draw/felt.ts`), the cheese is a step darker (`draw/curd.ts`), and the pure yellow belongs to his helmet alone: nothing else near him has it. A lamp for him and his cheese, and for nothing else,
  goes along beside the camera (`lantern` in `draw/light.ts`, `besideHim` in `draw/shade.ts`): on the side of the sun, in the sun's colour, gone where the sun itself lights him. Under his cheese it is dark at every hour, and while he flies that dark stays on the ground below him, wider and weaker the higher he is (`touch`, `underHim`).
  `tsx scripts/bright.mjs <dist> <folder>` takes the forty pictures nobody has chosen and says for each how bright his face is, the wheel, and what stands behind his head. Whoever changes the light of a place or his paint asks it.
- On the test page `world.look(3)` is the eye one plays with, three times as near to him.

## The first minutes (`isle/first/`, `isle/bits/`)

- **A play with a fixed order** for somebody new: `BEATS` in `state.ts`. Whoever has a part in it asks `turnOf(s, 'window')` before he comes, and `waitsFor(s, 'window')` whether it is still to come; without a play it is everybody's turn. What he has found by himself counts (`had`).
  One at a time has the stage (`cues`); whoever finds no good moment for 14 s lets the next one go first. On the ring road nobody comes where something of its own is next: `clearAhead(s, seconds)`, `toys.ts`; a new toy on the road belongs into its list.
  Something new for the first minute gets a place in that list and not a clock of its own. `world.state().cast.first.had` says what he has had, and when.
- **Whoever comes to him** when nothing has answered him for a while is one file in `first/comers/`: `can` (is there room here?), `begin`, `step` (false: it is over), `draw`. `feet.ts` and `comers/move.ts` have what one needs to come up beside him. On the page: `world.comes('kite')`, now.
- **The arrow fetches him** (`comers/scruff.ts`, `State.held` is `scruff`): out of the sea and before it, if he has not steered. Your place has water where one is meant to roll in without steering? Say so in `lostAt`. On the mountain it only ever helps him up (`helps`): over a spot where he has fallen five times, and from the doormat to where he had got.
- **What counts as an answer** is `answers.ts`: any moment that is not the ride's own, near enough for its weight. A thing of yours that does something for him says so with `say(...)`, or he is taken for lonely.
- **How lonely is it?** `isle/quiet.check.ts [minutes] [beginners] [map.svg]`: beginners wander about from the plate and from the page; what each had after how many seconds, how long nothing answered, and where (red). Five minutes with ten beginners take a minute.
- **A small answer:** `bit(site, 'die', x, z)`, or a `heap` of a few with a story (on the plate `{ plate: TOP }`, and `TOP` as the last argument); what each does is one entry in `BITS` (`bits/kinds.ts`), `n` says how often it has been hit: the third time it does something else. They are loose things, so they fly and lie about by themselves. The plate's are in
  `places/plate/desk.ts`, everybody else's in `bits/where.ts`.
- **Painted onto the plate:** the studs belong to the floor's material. A shape in `STUFF.studs` a hair above it lies on the studs and between them: `patch`, `pen` and `tape` in `places/plate/floor.ts`. Whatever lies flat on the ground says `flat: true` to `site.draw`: then it is not drawn for a shadow.
- **The link's first minute on the test page:** `?game=streamer&only=world&play=cheese`.

## What he carries (`isle/pocket/`, `hats/works/`)

- **In the gap of the cheese** sticks one of six: spring, firework, balloon, pen, duck, brick; one file each (`Kind`, `kind.ts`: its rule and its shape, in the frame of the gap: the axle in the origin, y out of it). `gift(site, 'spring', x, z)`
  sets one down; where they lie is `gifts` in `home.ts`. He shoves it along until the gap comes round and bites; a hard fall or a long squeak has it out, and it is back after half a minute.
- **With something that lets him sink slowly** (`Carry.falls` up to 3: the balloon) no edge has him hang from it, and whoever hangs beside one floats down when his paws slip (`floating` in `ride/hang.ts`). The one at the beach lies before a diving board (`places/coast/dive.ts`).
- **The uppermost hat works**, the others are only high: `hats/works/index.ts` has the list. A `Work` is a rule every tick, what a squeak does, and what is to be seen of it.
- **Under water** (the bowl): the eye goes under when his cheese has, from one picture to the next, and never lies on the skin of the water (`isle/eyes.ts`, `deepEye`; `lent.ts` cuts there). The ceiling hides what stands over the sea, and nothing of him: the painter lays it down before him without how far off it is, and says that after him (`below` in `draw/paint.ts`). `drowned(w, s, at)` (`ride/water.ts`) says whether an eye is under: light, haze and the ceiling (`ceiling` in `draw/waves.ts`) ask that of the eye that takes the picture, so ask it too.
- **What they ask of the ride** is `State.carry` (`Carry`, types.ts), a dozen numbers written anew every tick and read by `ride/`: how he is tugged, how heavy, how he falls, how high the thunk takes him. A new one needs no new rule in `ride/`.
- **Something that drives on a road** says `traffic: true`: the traffic light on his head stops it (over half a second, `ride/cast.ts`), and its brake lamps, skid marks and smoke are drawn from its `body`. **Whoever has a `hit`** is hit by ice under him, by the brick and by the party horn too.
- **Soft things** out of the sink: while a picture is gathered `smoke(at, r, colour, thick, odd)` for a cloud, `splash(at, v, r, much, odd)` for water that flies and tears, `flake` for a bit of paper or a petal, `drip` for a drop of rain and `wisp` for a stroke of wind (`isle/pocket/smoke.ts`), laid over it by `draw/puffs.ts`: they have two tones,
  a soft edge and the light of the place, so draw none of these as flat triangles; the foam he leaves on the water is in the water itself (`draw/foam.ts`). Coloured light on everything round him is `mirrorball` in `draw/shade.ts`.
- **A second one of a hat:** `find(site, 'cowboy', x, z, { also: true })`: whichever he takes, he has it.
- `State.gifts.flock` and `.herd`: ducklings and oxen who go exactly where he went (`flock.ts`). Through a hole, and out of the sky again beside him, too. **An ox and water** (`shore.ts`): he stops before it, looks at it, at the sign that says oxen do not swim (`trail.oxen`), at whoever looks on, and jumps in after him; where he makes for land the ox is there first, and waits; and where the sea ends the ox does not notice. What shines (`STUFF.glow`) may be brighter than 1, throws light over its edge, and no shadow.
- **To try them:** `.../pocket.check.ts ride 20` (three hands for twenty minutes with something new every half minute), `pairs 30`, `up 8` (the road up with each of them). On the page:
  `js const s = world.state();; s.gifts = { in: { kind: 'duck', home: 'x', n: 0, tick: s.tick }, shoved: null, out: [], away: {} }`, and `&hats=lamp`: the last one named is on top.
## The arrow (`isle/cursor/`)

A white arrow as big as a house tidies up here, and he is what is left lying about. It is awake in Big Cheese only (`awake(s)`). Its `index.ts` says which file has what.

- **Have it do something:** `start(me, s, clickAt(at))`, and `deleteAt dragTo dropAt menuAt scrolls quickAt bows seeks fetches sulks` of `plays.ts`, `me` from `cursorOf(s)`; or a single thing at once: `click`, `mark`, `erase`, `carry`, `setDown`, `putBack`, `openMenu`, `scroll`, `freeze`.
  Whoever steers it: it does the rest by itself, each with a sign a second and a half before.
- **There is one arrow.** It does nothing while its window is up over the mountain (`storyOf(s)?.show`), nor on the plate, where `places/plate/tidy.ts` has it. Whoever brings one more asks who has it now, and in the very tick in which he begins.
- **Under a roof it does nothing:** a passage with a `low` (`narrow` in `ride/narrow.ts`) is one, and `roofed(w, at, near)` says so. **While one looks at it alone** (the chase, the scroll bar, its menu) `hasTheStage(s)` is true: whatever writes over the picture waits (`Goal.tsx`).
- **In the picture** it takes up 44 percent of the height at the most, however near the eye comes, and never stands between him and whoever looks (`draw.ts` `seen`). What hangs nearer than 1.7 m goes along with the eye (the scroll bar) and is not drawn out into streaks (`film.ts`). What is only a sign, the line round a box or the scroll bar, throws no shadow: `uncut(sink, draw)` round what is `STUFF.arrow`.
- **What is cut out** is in `State.cuts`, boxes at most eight: `World.solid` leaves it out for everybody who asks (`solid/cuts.ts`; `bodiesNear` too), and a piece that is carried is there to stand on where it is now. The painter does the same with its own few lines (`draw/cuts.ts`,
  which says how a shader joins in). A program knows of it only when it is made with `CUT`: `kit.style(style, true)` is the set that can cut, and it draws only while something is marked, cut out or heaving (`cuts.busy()`). In every other picture the plain set draws: a `discard` that never happens had cost a third to a half of it (2026-12-30). A card has a program ready only when it has drawn with it, so each of that set draws one ordinary picture before the arrow comes (`paint.ts` `tries`). He, the sky and the dust are in both sets the same. `kept.ts` `uncut(sink, draw)` for what falls through a hole and is not cut by it.
- **On the page:** `world.arrow('click')`, `delete drop menu drag scroll`, before him, now; `world.hunt()`, he on the ring road: the chase; `world.run(600, 'good')`, `average`, `beginner`: somebody rides it. In Node: `isle/cursor/chase.check.ts [seeds] [skill] [seed]` (time, holes, falls),
  `isle/cursor/look.check.ts [seeds] [skill] [seed]` (what one sees of it: he behind the arrow or not in the picture, the eye in a tree; `V=1`: at which ticks),
  `isle/cursor/ends.check.ts [metres]` and `ends.check.ts rides [seeds] [skill]` (from where one sees the folder, all round the ring; the eye in something, he not in the picture),
  `isle/cursor/cursor.check.ts [minutes] [seed] [hats]` (when it comes, whether all is back, what it costs).
- **How the chase ends has to be seen, wherever that is.** `view.ts` `besideIt` looks for a place beside the folder and tries all of the way the eye will go from there, against the ground, whatever is set down or loose, and the bodies of the actors, asleep or not. Whoever draws something tall
  by the ring road that is none of those (`Actor.copies`, or a `draw` without a `body`) makes room himself, as the meadow does: `folderOf(s)` (`state.ts`) says where the folder stands, as long as it does.
## The last window (`isle/finale/`)

A mouse moves the pointer: the end of 1.0, between the top of the climb and the button. Its `index.ts` says which file has what; `rises(s)` begins it, `finaleOf(s).done` is the tick at which he stands on the button, `owns(s)` gives him the pointer.

- **Whoever has the arrow in hand** sets `cursorOf(s).hand = { size, deck }`: from then on it does nothing by itself, and with a `deck` (`cursor/deck.ts`: where it lies, the way it points, how it leans) it is drawn as something to stand on. While he is on it `s.held` is `finale`, and nobody
  else moves him. Once it is his (`finaleOf(s)?.own`) it hunts nobody, and the window over the mountain does not come any more.
- **Everything grey, and the colours running back from a point:** `Look.tide` (`draw/light.ts`), and `Hour.over` for places whose light is always the same.
- **To see it:** `&kept={"beta":false,"seen":["plate"],"brought":[],"top":true}` begins at the top, `world.run(600, 'bot')` plays it. `&level=1` is a round in which the pointer is his: hold E. In Node `isle/finale/finale.check.ts [skill | all] [seeds] [first seed] [v]`: how long each of three
  hands takes, how often he slides and is thrown off.
## The road that is only there to be ridden (`places/runner/`)

A rag rug unrolled down a hill of its own, its bends in old tractor tyres, a till's belt up to its top. It leaves the ring where the singing road ends and is back before the gate of the old west; whoever only holds W is taken along, whoever steers or carries somebody stays on the ring.

- **`line.ts` is all of its shape:** pieces and bends, how steep it is metre by metre (`STEEP`; two numbers for one point are an edge to fly from), the walls, `on(s)`, `point(s, u)`, `find(x, z)`. Rug, tyres, land, pencils, duck and eye all ask there: change it and they go along.
- **The light stripes lie a turn of the cheese apart** (`BEAT`), and both lips on one. Whoever has kept his speed goes thunk right on the lip (`eased`).
- **What helps him is in `rides.ts`, beside the ride's own rules:** a bank turns whoever is on it, its rim catches him (in the air too), whoever points far off is brought back and pays for it, the sea gives him back, Space let go where a hollow rises pushes him on. Round crests hold him (the ride's `stick`), so what shall throw him has to be an edge.
- **`runner.check.ts [seeds] [who]`:** four hands down it, how fast and how often they fall. After you change a number: W alone gets down every time, nobody falls on it, good is a sixth faster than average.
- **Trees and grass** were sown before it was there: `clear.ts` tells nature how the land was, so that nothing else on the island moves. Whoever puts another road through a meadow does the same.
- A road with `pull: () => 0` leads nobody who does not steer: at a fork he stays on the other.
## The old west (`places/trail/`)

- **`ground.ts` is where everything stands:** the main street is one long bend, `down(u, v)` is a point `u` metres along it and `v` to its left, `onStreet(x, z)` the way back. What stands there is a list in `street.ts` (`PLAN`).
- **The town stands up** (`rise.ts`): a house is a `Prop` with its foot in the origin (`fronts.ts`), drawn by `copies` with one frame, so it may swing and costs none of our own time. `leanOf(s, 'bank')` is how far it leans back, 0 when it stands; ask it before you
  hang something on a house. The eye waits at the folder's door meanwhile (`arrive.ts`). To see it: `world.goto('trail')`, `world.run(400, 'w')`; it lies down again 15 m before the folder.
- **Soft dust** where something large strikes the ground: `dust(s, id, tick, frame, long, deep)` in an actor's `draw`, as often as you like, once for each `tick`.
- **The wind** is `gustAt(t, seed, x)`: grass, washing, wheel and lint all ask it.
- **Mountains of card** (`buttes.ts`): an outline and bands of paint; they stand in the sea, so nobody ever bumps into one.


## The race track (`places/rally/`)

- **`line.ts` is the track**, `trackAt(s, side)` a point of it: `s` metres from the gate, `side` to its right. Whatever stands or is painted there is a list of such pairs (`tarmac.ts`, `trackside.ts`, `marshals.ts`, `cones.ts`).
- **The cone is a lantern.** It is morning here at every hour, and `SUN` (`giant.ts`) stands behind the giant cone for whoever comes in. Its outside is painted as that sun shines through it, and whoever drives in there throws his shadow on its western wall (`lantern.ts`: an outline for
  each, seen from the left). In the game Cone Rally, which has a light of its own for each cup, it is an ordinary cone: `rallyPlace({ race: true })` leaves out all that belongs to the island only.
- **It is a party popper too** (`popper.ts`): each time somebody has popped out of its tip (`Tip.out`) paper flies over the gap for six seconds.
- **The race** (`race.ts`): it begins for whoever rolls up to the gate the right way round, `begins`; the gate stands at `LINE` (`gate.ts`), 46 m on, where he sees it as he comes in over the zebra (in the game Cone Rally it is at 0). Ducks that are far off are set down behind his eye and come past him.
- **`dare.ts`**: a duck that overtakes him outside a race may be caught up. **`hook.ts`**: the coat hook under the missing bridge; a hat it holds is out of `State.hats` until it is back. **`tow.ts`**: the ski tow up the giant cone, a rail, and the two ducks who slide. **`planks.ts`**: the bridge that is CLOSED.
- **The pit stop** (`plan.ts` says what happens at which tick, `crew.ts` who does it, `pit.ts` what becomes of him): `lane.ts` leads whoever has steered into the lane to the box; there he is `held` for 1.8 s, and thrown out at 13 m/s, a third faster for 30 s (`Wheel.hot`). Not again within 14 s, nor in a race, nor with
  somebody on his head who wants to go somewhere. `showtime(s)`: seconds until then. A duck hurries so that it goes through the cone just while he hangs on the hook.
- **With W alone** one comes from the folder over the zebra round to the left on to the grid, under the gate and into the race, up the hill, through the cone and over the gap, in 35 s (`rally.test.ts`): look at that after each change of the lane, the stands or the land.

**A ride one can send** (`places/runner/rival/`, its `index.ts` says which file is whose). How long it took him from the first thread of the rug to the last hangs behind it on a washing line, a sock for each figure; on Big Cheese's own page one key (`cheese/Post.tsx`) makes one line and an address of that ride, and who opens it stands at the top beside the one who sent it, as a piece of cardboard on a stick.

- **All of it is in the address:** so far along the road, so far beside its middle, so high over it, ten times a second, and only by how much each differs from what one would guess (`link.ts`, `bits.ts`): about eight letters a second, 620 at most. It says where he was and not which keys he pressed, so any change of the ride or the road leaves it as it is.
- **An address is for ever.** `NUMBERED` (the hats) only grows at its end, `FINE` never changes; another way of writing gets another first letter, and the old one goes on being read. `link.test.ts` holds one from 2026-12-30.
- **What counts:** a fall, and whatever he does beside the road if he comes back near where he left it. Whoever is set back or cuts off a bend has no time, and socks with `-.-` tell him so (`clock.ts`); there is nothing to send then.
- **Nothing in the rules knows the other one.** He is drawn from his ride alone, all of him in `State` (`cast['runner.rival']`), so that the film tells it again. He makes room for whoever comes too near.
- **He looks like the mouse because he is the mouse:** `photo.ts` poses him with `hero/`, keeps the triangles one sees, presses them flat and cuts round them; `skinned.ts` says in plain numbers what `draw/fit.ts` and `felt.ts` do to him. If he gets another face or other hands there, look at `only=world`, `await world.sent('<what stands behind the #>')`.
- It is fetched with the first picture, or before it by whoever comes with an address. In Node `await fetchRivals()` first, or nobody keeps the time.
## The lot that jumps (`places/flips/`)

The car that never came down lands on the canvas every 5.5 s (`sky-car.ts`), and everything hops as the wave comes by (`quake.ts`).

- **Something of yours hops with it:** `hopAt(beatOf(s), x, z, light, late).up` in its `draw`, `light` 1 for popcorn, 0.4 for a cupboard; `lands` is 1 as it comes down and soon 0. `passes(beatOf(s), x, z)` is the one tick in which the wave is there, for a sound. All of it is worked out from
  how long ago the car has landed, so nothing is remembered and a film tells it again. It is for the eye only: whatever is solid stays where it is, and he goes up by `Poise.hop`, which nobody in the ride reads.
- **It lands as he comes in:** on his way to the gate the car hangs in the air a little longer or falls a little sooner (`hurries`). The jury waits for ticks 1 and 160 of its hop: no faster past those.
- **A light that moves:** `Place.now(s)` is laid over `Place.light` in every picture. The sun of the lot is its `disc`; the shadows stay where they are.
- **It is the blue hour** (`STUCK` in `bare.ts`), and nowhere else on the island; the violet dusk is that of `exit` alone, and the evening of the mountain is gold (`isle/story/hour.ts`). Three of the masts lay a white pool on the floor where the tour goes (`POOLS` in `flood.ts`).
- **The sun stands in the loop** for whoever comes in at the gate, for some four seconds: keep the line from there to (196, -188) free, and whatever hangs in the air there. The game FLIP LOT has its own evening (`EVENING`), with the sun before the deck.
- **The floor** is colour (`asphalt`) and paint a hair above it (`floor.ts`); `free(x, z)` says whether nothing stands there. What only came later is in `SINCE` (`index.ts`): the game has none of it.
- **Tricks** (`tricks.ts`): whatever he does in the air has a name, `nameOf`, the rarest thing about it first, and a sheet snaps up before him with it. A new one is a line there.
- **What came only later stands elsewhere than in the game** (`BOX_LATER`, `PINS_LATER` in `plan.ts`, the loop's legs and `TAKES`, the skirt round the canvas, the apron up to the deck): the game FLIP LOT is as it was.
- **The crowd** (`crowd.ts`) looks at the car or at him, and jumps for any moment of weight 3 near him.
## The meadow between everything (`places/ring/`)

- **It watches him** (`meadow.ts`): what grows there is as large as it is to somebody of eight centimetres, sewn of felt (`flowers.ts`), and turns its face after him, each a little late; it ducks when he falls, hops when he has saved himself, lies down where he rolls, hangs its head at night. It is one actor with `copies`,
  so two and a half thousand plants cost 0.1 to 0.3 ms. More of them: a line in `DRIFTS` (metres along the ring, how far beside it) or `FIELDS` (anywhere). They keep off roads, `FREE` and the trodden paths by themselves.
- **The rainbow is solid** (`rainbow.ts`, `ring.rainbow` is where one gets on): a rail over the west meadow with an eye of its own from the south. It has whoever touches it where it lies low, from any side, and whoever comes down on it (`caught`): Space hops, S goes slowly. Each stripe is a note, the higher he is the higher it sounds; behind him it falls as drops, and grows again before whoever is on it. Its foot begins beside the road, so that W alone goes past it to the mountain (`ring.test.ts`).
- **What makes a country of it** (`country.ts`): `PATHS` trodden into the grass, toadstools, a fence of lolly sticks he can knock over, mole hills, small heaps on the far side. What a very large gardener has left lying is `garden.ts`, the bonsai with the swing `bonsai.ts`, the sprinkler and its hose `sprinkler.ts`.
## The Heap (`places/heap/`)

What missed the basket, layer on layer: six games, the oldest at the bottom (`LAYERS` in `shape.ts`). `strata.ts` has the large pieces one bumps into; it and the way up throw the place's dice, so put nothing new before them.

- **The skin** (`rubble/`): some 3,200 things laid like slates, bare ground nowhere. What they are is `junk.ts` (each two triangles from far away), how they lie is one line in `SORTS`. They have their own dice and nobody bumps into them: whoever slides over them slides on the mountain. `clear(b, y)`, `behind`, `onPaper` say where something may stand.
- **White is only what opens** (`pages/`): crumpled paper with what he once wanted. It opens for whoever rides past, turns to whoever looks, and crumples up again; all of it at once when he goes down on the paper or round the rim, when he comes up, or squeaks up there. What stands on it is `DRAWN`, by layer: another line there is another page. One function, `leaf`, is the sheet from a ball to flat.
- **Nobody has pulled a plug:** screens (`screens.ts`, a picture each in `PICTURES`), lamps that keep their size from afar (`rubble/lamps.ts`), a keyboard, a can and the old mouse (`rubble/giants.ts`).
- **What he has reached stays his** (`way/spots.ts`): a fall costs him a few metres and never the way up to there. `goesOn` is where he goes on, `asks` when the arrow lifts him over a spot, `spared(s)` (`way/acts.ts`) that he is only just up again: whatever
  comes down there and hits people asks it first. `hard(s, act)` is how hard an act may push now, with all of that in it. Whoever throws or turns him up there leaves him with his face up the road, unless `goesDown(s)`.
- **Its eye** is `way/eye.ts`: over the canvases always from behind, and at a fall from where one sees all of it, which is settled as it begins (`looksFrom`).
- **How hard is it:** `way/way.check.ts [seeds] [act]` climbs it in the real Big Cheese, arrow and all, with W alone, with hands that look as seldom as a stranger's, a beginner, an average and a good one: falls by act, how often at one spot, how far back,
  how long he is out of the picture. Ten seeds take a minute; `V=1` says when and where. After you change anything on the mountain nobody may be farther back than 14 m, nor more often than five times at one spot. A floor of another kind already changes it: stone shakes, card does not.
## Whose hands

- **A button over the picture** is a `<button>` with an `onClick` and nothing else: `cheese/fingers.ts` clicks it for a second finger, of which a browser makes no click. What answers as the finger comes down says `data-press`. On a phone it is at least 44 points high, and a corner of the picture that has something already is taken: upper left how far it is, and below it the name of a place, then "send it"; upper right the pause, the clapper, "clip that?"; lower right the squeak.
- **A key you show** is `<Cap k="W" />` of `hands.tsx` (W S A D Space E Esc) and never a `<kbd>`: on Big Cheese's own page he may be in the hands of a gamepad or of two thumbs, and then it is a picture of what those do. In a narrow picture (a phone upright) `hands() !== 'keys'` says that somebody plays it all the same.
- **Keys come in degrees** there: `drive` and `lean` are anything from -1 to 1. Ask for their sign, or use them as they are; never compare them with 1.
- **Who is not in the picture is not drawn** (`land/stage.ts`): an actor out of sight gets his `draw` again only every tenth picture, unless there is a mirror. Nothing may depend on being drawn.

## How it sounds (`noise/`)

- You do nothing for: rolling on each floor, the thunk, leaning, falling, engines, tyres, the band and how it plays at your place, the air of a place, the echo under a roof, and whatever `ride/` says.
- **The wheel conducts.** A turn of the cheese is two beats of the tune (`noise/crank.ts`), so the thunk is always on one, and what the road says eight times a turn is on the beat too (`noise/treads.ts`). The tune and its chords are data (`noise/songs.ts`), who plays them how is `noise/combo.ts`.
- **Nobody of us hears, so ask:** `node node_modules/tsx/dist/cli.mjs src/streamer/world/noise/take.check.ts <folder> 'ride.ring|falls'` renders a minute of play in ten seconds without a browser (`WA=<where node-web-audio-api lies>`; `--chrome` does it in one, and then it is what a player hears), and `.drafts/streamer/tools/ear <wav>` says how people would like it, what it sounds like, how loud it is, whether it clicks.
- Everything else is a moment: `say(s, 'tonk', 1, at)`. If the word is one of the names on `?game=streamer&only=world-noise` ("Every sound by its name"), it is heard, from where it happens, as loud as `power` says. A word of your own: one line in `noise/kinds.ts`.
- `say(s, 'knock', 1, at, hard, 'pin')`: a thing is hit (cone pin box barrel tyre sign glass duck door brick ball can plank case pot fence sack spring wire bell stone water). Loose things do it by themselves, by `LooseKind.noise`.
- `say(s, 'note', 1, at, 1, 'bird:76')`: a thing plays a note, midi. `TUNE`, `UP`, `NOTES`, `PARTS` come from `noise/`. While somebody else plays the tune the band only keeps the time; `bar:76:5` says that it is the fifth eighth of it, and then the whole band plays along.
- **A rail says what it is made of** (`Rail.floor`), or it sounds smooth, and a wire, a lift and a pipe like metal. **Nothing on a floor lies evenly** (`Strip.row` in `noise/floors.ts`): at a steady speed that is one tone, and it stood for eight seconds on the belt. `floors.test.ts` rolls over each.
- **Nobody says a sound by the clock that lasts longer than the clock's step:** three oxen who each mooed every 0.7 s were one hum for ever, louder than the band. A thing that comes in a crowd takes turns (`isle/pocket/flock.ts`, `TALK`). `take.check.ts <folder> '^(top|gap)'` lets him stand still with each hat and each gift: there one hears it.
- `say(s, 'say', 1, at, 1, 'mom: Left, dear.')`: she mumbles the line (mom kid grandma dad man news ducks pegs). A question goes up, CAPITALS are loud.
- `Game.hear` and `Place.hear` (types.ts, `Sounds`): silence, dull inside something, who plays, the last lap, the lost station, others who drive near by, what his one mouth says.
## What is written (`signs/`)

`?game=streamer&only=world-signs` shows all of it, and one can type.

- **A sign:** `sign(site, 'MAX 5 m', 'red', x, z, { yaw })`. It is as big as its text; a small one flies off when he hits it, a big one stands on solid posts. Kinds: `card wood arrow green yellow red label banner tape note file paper roll` (`signs/kinds.ts`).
  With it: `high` (metres a capital is high), `wide` (metres before it breaks), `post` (how high its lower edge is, on a stick or posts of its own; 0: no foot, its middle is at the origin and its back to the wall, and a label hangs down from there), `under` (a scrap
  below it), `bite`, `tint`. `label tape note paper` have no foot unless you give them a `post`: in the open they need one. `\n` breaks; an arrow's line that begins with `←` points left.
  `board(text, kind, look)` is the same as a `Prop`, for an actor or a wall; its `.loose` is a `LooseKind`.
- **On anything else:** `write(sink, frame, text, { high, colour, wide, crowd, long })`: the frame lies in the surface, x to the right as one reads, z to whoever reads. `measure(text, high)` is the room it takes. All of ASCII and `→←↑↓✓✗♥▣▲▼`.
- **The name of a game, to go through:** `title(site, ['CAR', 'GAME (1)'], 'card', { x, z, yaw, update: 'UPDATE 2: NOW WITH SNOW' })`, `yaw` the way it faces. Kinds: `card dots cones hop cases cheese`. With `wide` and `tall` (metres of room) longer words break into rows and get smaller until they fit; all of 22 m is in a wide picture until he is nearly there, 12 m in one of 527 x 593. The sticker (`update`) sits between the last two rows and hides no letter. It returns where each letter stands. The first touch sends all of it off; for each letter
  the moment `letter` comes, with its place in the word as `what`; a hopping one says `boing`. Those of `dots` fly apart into their dots.
- **Over the picture,** in a game's `Over` (its `look` is how the picture under it was drawn: `face` where the streamer's face lies, `finish`): `<Shouts s shot />` (`signs/words.tsx`: THUNK, HONK, SPLASH where it happened; `words` for a game's own), `<Bubbles s shot talk />` (`signs/bubbles.tsx`: up to four who talk at once, `mumble` for a voice without words; whoever is not in the picture is heard from its edge), both with `card={cardOf(seen, w, shot)}` (`signs/room.ts`) where the arrival card may be up, `<Ink text high />`
  (`signs/ink.tsx`: the marker hand in HTML).

## "Clip that" (`film/`)

`C` on `?game=streamer&only=world&play=bigCheese` shows the last forty seconds as a film, and saves it as an MP4. `film/index.ts` says in its first lines what whoever holds a run has to do.

- **You do nothing for it, but one thing can break it:** nothing is filmed. Every five seconds the state is copied, and from there it is played again with the same keys and other eyes. So whatever a rule remembers has to be in the State. A `let` beside an actor, a `Math.random()`, a clock,
  and the film shows something else than what happened. And what is drawn is often a copy of the State: whoever draws knows nothing but what `draw` is handed, the world too. `film/film.test.ts` plays Big Cheese and tells it again; `film/film.check.ts 90 coneRally,flipLot` does it with any game and says which field differs.
- **It knows what was great** from your moments: weight 5 is a film of its own, 4 is worth one, 3 only if nothing else happened (`film/best.ts`). What was funny about it stands on the last card in a few words. **A moment of weight 4 or 5 of yours needs some:**
  one entry in `THINGS` (`film/card.ts`), in a tired voice; without it the card says "something happened.". What is over only later says so in `UNTIL` (`film/best.ts`).
- **Whoever presses C before it is over** (in the air, flat on the road, with the hat still on its way) is told "wait for it.", and has his film as soon as it is; pressed again, he has at once what there is (`film/worth.ts`).
- **After it has asked** ("clip that?", six seconds) the film of that moment can still be had for two minutes and a half, when he has long forgotten the rest: `waiting()` says so, and the clapper has its red light on. Whoever presses by himself means what he has just seen (`meant` in `film/worth.ts`): the fall he is in, with its end, or what has been over for less than three seconds; and else the last fourteen seconds. `Tape.about` says which it is, and the great thing before it is every second cut (`Tape.also`).
- **On a phone the first showing is the making of it:** each picture he sees goes straight to the encoder (`watched` in `film/play.ts`, `shown` in `film/make.ts`), so that the file is there when the film is over, and "Send" opens the phone's own sheet at once: a browser lets nobody share who has pressed too long ago. `film/send.ts` is all the ways out: sheet, disk, clipboard.
- **The light goes with him and not with the camera** (`Look.lit`), and on the last card with the card (`Card.lit`): at a cut out of one place's evening into another's noon the sky would jump.
- **The cameraman** (`film/shots.ts`) stands nowhere where a wall, a tree, a sheet of paper or somebody large is between him and the mouse, or fills his picture: he looks at a rough one of each place first (`film/coarse.ts`). Near him who falls he asks for his face too, and for where his cheese is: `down` goes down with him on whichever side that is. A long fall ends beside the two of them and once he is up; another cut of the same thing takes none of the shots one has seen of it. `?game=streamer&only=world-film&clip=beetle&cut=1` shows twenty-four pictures of a film on one sheet; a dozen things to make one of are in `film/scenes.ts`,
  `film/scenes.check.ts` says which shots it takes and how quietly the eye moves. `&long=6` presses C after so many seconds.
- `Look.fine`: as good as the painter can, however long it takes. `borrow(world)` (`view.tsx`) lends you the canvas of the view that is there.

## The films somebody posts (`film/reels/`)

Fifteen that somebody has directed, each one idea: `ox selected edge cat flamingos cardboard pointer road balance table rainbow pitstop prompts wave minute`. A take without an eye of its own shows what whoever plays sees: where a builder has given his place a good one (`site.lens`), three lines make a film. `?game=streamer&only=world-film&reel=road` plays one (`&upright=1` for a phone, `&strip=24` as a sheet), `node scripts/reel.mjs <dist> road [upright]` makes the MP4, `all` makes all of them.

- **A film is runs and takes** (`told.ts`): a run is a spot, hats, a seed and keys by the tick; a take is a stretch of it and an eye for each tick. Nothing in it but what the game does with these keys, a tick for a picture, never slower. The tape, the painter and the MP4 are those of C.
- **When you have changed the island or the ride** a run may have become another one: `Run.meets` says which moments the film is about, and when. `reels.test.ts` fails then, and the script says which moment is missing and where the nearest one is. Play it anew: change its keys until the moment is there, or its ticks.
- **A new one:** a file with its run, a line in `index.ts`; then `reels.scout(name, run, tick, eyes)` on the page tries places for a camera (`by` and `to` are ahead of him, to his right, up), `reels.check.ts <name>` says where the eye is in a wall or something hides him, `--strip` shows it whole. `eyes.ts` has the camera that goes round him (`through`, `goes`), `hands.ts` hands that follow a line, brake, leap over what the arrow has deleted.
- **What lies about when a take begins** (tracks, dust, the hole in his shape) comes of being drawn, so the five seconds before each cut are drawn for nobody.
- **What the arrow, a storm or anybody else does in it** has to be begun in `set`, with the tick at which it comes (`selected.ts`): what `keys` changes in the state is not told again. The hour goes on by itself; `evening(s, now)` (`ox.ts`) is a day that goes on into the night, and at the race track it is morning at every hour.
- **Several runs in one film** have one tune (`tune.ts`): in the game the wheel conducts, here a clock, 25 ticks a beat, and all cuts of `minute` are on it.

## From the plate (`places/plate/`), for whoever needs it

- **Cut out of a sheet:** `cutout(sink, frame, outline, { thick, front, edge, holes, bevel })` in `shape.ts`: any outline, with holes; `traced(path, k)` makes outlines of an SVG path. `board`, `sheet`, `word` in `card.ts`.
- **A sheet that falls over:** `site.actor(flat({ id, at, yaw, wide, high, draw, next, door, back }))`, `flat.ts`; `fell(w, s, id, way)` and `raise(s, id)`.
- **Toy bricks:** `bricks(site, low, high, colour)` and `slope(site, 'x', mid, wide, from, to, foot, colour)`, `bricks.ts`.
- **The arrow:** `pointer(sink, tip, shot, { press, ground })`, `hourglass`, `marked` (the dashed frame), `gone` (the dotted one), `pointer.ts`.
- **Carrying a loose thing:** `place(s, i, at, q, true)` in `letters.ts`; while its `held` is true nothing touches it.
- **What one can do to him** (`ride/fling.ts`, all from `ride/index.ts`): `throwHim`, `throwOff`, `leapUp`, `shoot` (a cannon, any end), `catchHim`, `board` (onto a rail). A body throws him with `bounce`, carries him with `v` and `turn`. `s.held` takes him out of the
  engine's hands, `s.frozen` stops everybody else, `s.odd` changes his rules.
- **How hard it is:** a slope across, cobbles (`stone`), a way of 0.9 m, a `wire` with `keen` 0.5 (hardly), 0.75 (one has to do something), 1 (one in ten beginners). Up to 28 degrees he climbs, up to 62 he rolls, above that it is a wall; a step of 0.38 m is a kerb.
- **After you have built something solid:** `ride.check.ts jolts 60 island` (somebody presses anything for an hour: where does he stick, shake, sink in?) and `ride.check.ts ways 6 island` (people on every road, falls a minute). In 5 s each, `node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/...`.
