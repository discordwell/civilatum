# Building a place

`?game=streamer&only=world` runs. `F` lets the eye fly, `M` is the map, `R` begins again; the corner button has the rest.

- Your place is `places/<id>/index.ts`: its rectangle, the shape of its land (`land`), what the ground is (`paint`), its `roads`, and `build(site)`.
- A road is a line of points and a width (`Road`). It is smoothed, dug in and painted by itself, and becomes a bridge over water.
- In `build`: `site.put(prop, x, z, { yaw, size, tint })` for what is there many times, `site.draw(sink => ...)` for what is there once, `site.loose`, `site.actor`, `site.spot`, `site.way`.
- x east, z south, metres. A thing faces +x. `yaw` 0 looks east, `Math.PI / 2` north. `site.land(x, z)` is the height, `site.road(x, z)` the metres to the nearest road.
- To look at it: `b serve`, then `b play <you>`: `open <address>/?game=streamer&only=world&still=1&bare=1 1054x593`, `run 3000`, `js world.look('<place>')`, `shot`, `js world.map()`, `shot`,
  `js world.goto('<place>')`, `js world.run(600, 'wd')`, `shot`. In Node: `buildNow(MAPS.island)`.

## What every place uses (`isle/`)

- **Somebody who wants a lift:** `site.actor(lift({ id, at: [x, z, yaw], to: 'coast.grandma', tall, weight, draw, want }))`, `isle/lift.ts`. He waits there, waves, is picked up by whoever passes nearer than 2.5 m and
  slower than 10 m/s, sits on top of the hats and points along the roads to the spot `to` (by itself, from the net of roads). `draw(sink, pose)` draws him in the origin, looking along +x; `isle/pose.ts` says what is in `pose` and `isle/people/granny.ts`
  is an example. `want(sink)` is the picture in his bubble. A rule of his own for getting on: `boards(me, s, w, far)`. Something of his own while he waits: `step`. `brought(s, 'grandma')` says whether she is there.
- **The duckling of your place:** `duckling(site, 'trail', x, z, yaw)`, with `{ y, step, boards }` if it swims or sits in a box. Its spot is called `<id>.duckling`.
- **A hat:** `find(site, 'pancakes', x, z)`, `{ y, abs }` for a height, `{ on: 'greg', at: [1.6, 1.9, 0] }` on the first body of an actor. It turns to him, hops, has a paper edge, and gives him his second of glory.
- **The machine of a deleted game:** `machine(site, 'trailWest', x, z, yaw)`, `yaw` the way its screen looks. It needs 7 m of level ground in front. The moment `machine` with `what` the game asks the window to open it.
- **The gate:** the ring sets the six folders up. A folder elsewhere: `gate(site, name, x, z, yaw, tint)`.
- **Out of the sky:** `fallIn(s, x, z)` from `isle/sky.ts`: 180 m above that point, six seconds, steered; he leaves a hole in his shape. For whoever falls out of the world.
- **The way:** `onTheWay(w, at, goal)` is the next point of the shortest road to a goal, `farTo(w, at, goal)` how far it is, `isle/route.ts`.
- **On top of his head:** `topOf(s)`, `towerOf(s)`, `crownOf(s)` in `isle/tower.ts`.
- **On arriving:** the card with your `file` on it comes by itself, once.
- **A game with its rules on this page:** put it into `games/index.ts`, then `?game=streamer&only=world&play=<name>&level=2`. `&hats=box,party` puts hats on him. `world.run(600, 'bot')` lets its bot play.
