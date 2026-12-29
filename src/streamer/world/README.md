# Building a place

`?game=streamer&only=world` runs. `F` lets the eye fly, `M` is the map, `R` begins again; the corner button has the rest.

- Your place is `places/<id>/index.ts`: its rectangle, the shape of its land (`land`), what the ground is (`paint`), its `roads`, and `build(site)`.
- A road is a line of points and a width (`Road`). It is smoothed, dug in and painted by itself, and becomes a bridge over water.
- In `build`: `site.put(prop, x, z, { yaw, size, tint })` for what is there many times, `site.draw(sink => ...)` for what is there once, `site.loose`, `site.actor`, `site.spot`, `site.way`.
- x east, z south, metres. A thing faces +x. `yaw` 0 looks east, `Math.PI / 2` north. `site.land(x, z)` is the height, `site.road(x, z)` the metres to the nearest road.
- To look at it: `b serve`, then `b play <you>`: `open <address>/?game=streamer&only=world&still=1&bare=1 1054x593`, `run 3000`, `js world.look('<place>')`, `shot`, `js world.map()`, `shot`,
  `js world.goto('<place>')`, `js world.run(600, 'wd')`, `shot`. In Node: `buildNow(MAPS.island)`.
