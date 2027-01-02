# The workshop: how to make a figure

Everybody the mouse meets is made here: a file of thirty to a hundred lines says what lumps he is of, what he is made of and where his joints are, and the rest is done. The ducks (`cast/figures/duck.ts`), Grandma (`granny.ts`) and the oxen (`ox.ts`) are the examples; begin with `duck.ts`. For hundreds of one see `flamingo.ts`. The mouse himself is
made in `draw/` and stays there.

```ts
// cast/figures/frog.ts, and a line for it in cast/figures/index.ts: whoever is not in that list is never made
export const FROG = figure({
  id: 'frog', cell: 0.08, reach: 1.6,                                   // metres between two points of his net near by; half his size
  bones: { body: [0, 0, 0], head: [0.4, 0.9, 0], legR: [0, 0.3, 0.4], legL: [0, 0.3, -0.4] },   // where each joint is as he is made; the first is the one he stands on
  paints: { skin: 0x55aa33, belly: 0xe8e2a0, dark: 0x203020 },          // up to ten
  face: { at: [0.7, 1.1, 0.25], out: 0.5, size: 0.12, tall: 0.16 },     // eyes painted on rubber; left out, he has none
  skins: [
    { stuff: 'rubber', paint: ['skin', 'belly'], soft: 0.2, patch: (p) => p[1] - 0.35, seam: (p) => p[2],
      lumps: [{ at: [0, 0.5, 0], r: [0.7, 0.45, 0.5] }, { at: [0.4, 0.9, 0], r: 0.45, bone: 'head' }] },
    { stuff: 'rubber', paint: 'skin', bone: 'legR', pair: true, lumps: [{ at: [0, 0.3, 0.45], to: [0.4, 0.05, 0.6], r: 0.12, thin: 0.08 }] },
  ],
})
export const frog = (s: Sink, f: Frame, turn: number, live?: Live) => show(s, FROG, { body: f, head: at(f, [0.4, 0.9, 0], turn), legR: at(f, [0, 0.3, 0.4]), legL: at(f, [0, 0.3, -0.4]) }, { shut: live ? blink(live.now, live.seed) : 0 })
```

**He looks along +x, y is up, his right is +z**, in metres, as all of `cast/`. `show(sink, FROG, bones, mien)` puts him into any picture; `bones` are whole frames in the space of whoever draws him, longer axes make him larger, unequal ones squash him. A bone that is left out is not there, nor is anything on it. It goes through the sink like everything
else, so what is done to a sink (`stamp`, `kept`, `uncut`, the press, the giant car) is done to him too. Whoever writes over the stuff of corners leaves the number that says who he is: `clouded` and `KEPT` in `draw/kept.ts`. Return the same frames as before (`headOf`, `crown`): hats and passengers sit on them.

## Shapes (`clay.ts`): one to a skin

- `lumps`: eggs (`at`, `r`, `turn`), sausages (`to`, `thin`), boxes (`box`: how round its corners are). Each melts into those before it by `soft` metres; `cut: true` takes it away. A lump on another `bone` bends the skin between the two, as a neck does. `rough` adds dents and folds.
- `limb`: an arm or a leg as soft as a stocking, through three bones: `bow(from, elbow, to)` gives their frames, `elbowOf` an elbow. Give those three bones and the hand `[0, 0, 0]` as their joint. Several, each `flush` with the one before, are a neck that bends anywhere (`giant.ts`).
- `line`: wire, thread, a brim, along any path (`through` some points), `wide` where it is flat: a beak, a tail. `lathe`: buttons, discs, bells. `bead`: a ball that is an eye, a nostril, a bubble.
- `sheet`: cut out by an `outline`, `thick`, with a `bulge`: a lens, a petal, a strip of cloth. Its edge is clean in the coarsest net too. **Whatever is thin is a `sheet` or a `line`, never a lump.** Its second colour is another sheet, for it has corners only at its rim.
- `folds`: paper, as a list of triangles: sharp edges, and its seam is the nearest fold (`paper.ts`). `line` with `flat` is a strip and no wire (`whirl.ts`). What has no lumps bends with `hold`, which says which two bones hold a point (`shark.ts`); lumps may have it too.
- `pair: true` makes it once more on the other side, for bones whose names end in L instead of R (`armR2`, `armL2`).
- `carve` cuts lumps with a function (a knife, the round of a wheel), `warp` bends whatever was made (a brim turned up, a dent, pleats; its pattern goes with it), `arc` leaves a lathe open (the gore of a cap), `every` keeps its corners where the points of a crown are, a `limb` that is `flush` may be a tube one looks into.
- `bends: [from, to]`: what is on the first bone goes over to the second between those heights: something soft that leans. Nobody holds a corner by less than a thousandth (`settled` in `clay.ts`): the card would leave that out, and the corner stood a quarter of a metre beside its place. `easy` for whatever is mostly turned and cut out: it gets its finer net later.
- `also: { bone, by }`: a second bone that holds it from place to place: so a lathe bends (`cone.ts`).
- `cell` below 1 for a lump with a sharp edge (a visor): one thinner than two cells falls to pieces. Cover a cut edge with a `line`. `near: 1` is left out from afar, `near: 2` in all but the finest net. `aside: true` for what is not always there, `table: 'hand'` for whatever is made at the origin beside the body: else they lie in each other's shade.

## Stuffs (`draw/toys.ts`): one program for all of them

| `stuff` | what it is | what it does with the marks |
|---|---|---|
| `rubber` | vinyl from a mould, soft shine, cloudy | `seam` is the ridge of the mould, `worn` is rubbed pale, below 0 black from tyres; the painted face |
| `hard` | plastic, porcelain, enamel | the same; `worn` below 0 is dull (a button that is an eye) |
| `knit` | stitches, `gauge` metres wide, round `round` along `up` | `seam` is a join; a sewn mouth (`face.mouth`) |
| `yarn` | thread as a `line`; in lumps it is hair combed along `up`, or `wound` a ball of wool | |
| `plush`, `felt` | worn velvet; cloth | `seam` and the edge of a `patch` are sewn, `worn` is bald |
| `beech` | wood off a lathe, painted by hand; its grain runs along `up`, round `round` | `worn` is chipped down to the wood, below 0 it was never painted; `seam` is a groove; the painted face |
| `wire` | metal | |
| `blown` | garden plastic, hollow and thin: the sun comes through it, from above it is bleached to its second paint, no two alike (`seed`) | `seam` is the ridge of the mould, `patch` was sprayed on; where `band` is below 0 feathers are pressed into it; `face.size` says how large all of it is, so the giant is as coarse as he is large; `mien.lamp`: its eyes shine; whoever is of it goes thin where it hides him |
| `sheen` | felt with a piece of changeable silk let in | the silk lies where `band` is below 0, from the second paint to the third |
| `cotton` | wool that light goes through (`worn` 0: only the sun, and then its shadows are sharp); its three paints run into one another (`shaded`), and `loose` puts loose ends round it | `worn` is how near the lamp in it is, `Mien.lit` how bright it burns |
| `glaze` | fired clay, crackled all over | `worn` is bare clay; `seam: () => 0.8` broke it into pieces that wide, mended with gold, round its `up` |
| `tinplate` | what toys are printed on: the old car, the whirl, jack's box. Its chips are bright; enamel that chips black is `tin` | `seam` is pressed in; `worn` is off down to the metal (`edges` in `jack.ts`: the edges of a box) |
| `ply` | a sawn board, its face along z, its grain along x | `patch` and `band` are thin paint; one counts the layers where it was cut |
| `paper` | lined, and crumpled | with a `patch` there are no lines |
| `jelly` | two metres of it on y 0: one looks into it | |
| `eye`, `dark`, `soap` | a `bead` with lids of its paint, (its second paint, if it has one, is the white of it), or with `face.dots` half a table tennis ball with a dot of marker on it; a hole; a bubble (say `clear: true` for its figure: no shadow) | |

Those from `cotton` to `jelly` are in `draw/oddstuff.ts`. The hats brought more of them (`draw/stuffs.ts`: what each does with `worn` is in its first lines): `cloth`, `silk`, `leather` (sewn along `seam` and `patch`), `card`, `foil` (gold paper), `wood` (grown along `up`), `tin` (enamel on metal, chipped by `worn`), `iron`, `straw` (plaits `worn` metres wide, round `round`),
`cake`, `gel` (syrup, wine gum, a lens), `cheese`, `mache` (newspaper where the paint is thin), `clay`, `stone`, `mirror` (tiles, `worn` of them round it), `glass` and `water`. One sees through `glass`: only its edge and a window in it are drawn; of `water` its far side and its top, so whatever swims in it goes between the two; both belong into a figure of
their own that is `clear`. A paint brighter than white shines by itself, in any stuff: `paints: [[2, 1.6, 0.8]]`.

`seam`, `patch` and `band` are metres to a line on the skin, more than nothing on one side and less on the other: the second colour lies where `patch` is below 0, the third where `band` is. **They must not jump:** where a function goes from 9 to -9 there is a seam. To end one, make it thinner (`ends_` in `ox.ts`); for two at once take the nearer, with the product of the signs (`both`).
A stripe narrower than a mesh is lost, for marks are read at the corners: let one run right across (`whirl.ts`).
**Whoever lives on the alp is grown and not made** (`draw/grown.ts`, only in the style `alp`: elsewhere they are black, so nobody of the island is of these):

| `stuff` | what it is | what it does with the marks |
|---|---|---|
| `pelt` | short wool, and with `hair` a coat; without it bare skin (a paw, an ear) | its third paint is that of the tips; on a hair of it `worn` is 2 and more |
| `wetskin` | a snail, a frog, a nose: light goes in, the sky lies on it; its three paints run into each other | `worn` is how wide its grain is, in metres, 0: smooth |
| `conch` | the house of a snail: a straight tube (`line` from y 0 at its point to y 1 at its mouth) that `warp` winds up; rings of growth, three bands of the second paint | `worn: 1` is the lip of its mouth, with chips in it |
| `slug` | the snail's skin: islands with furrows between them, wet; his mouth is drawn where the figure's `face.mouth` is, and `Mien.open`, `smile` move it | `worn` 1 is all of that, below 0 only a pad, a nose, the inside of an ear |
| `cornea` | an eye that stands on a stalk: white (first paint), iris, lids (third) | `worn: 1` is a mouse's: nothing but iris and pupil, no lids |
| `quill`, `plume` | with `hair` in the form of that name: rings in the third paint; feathers, on which the third paint shimmers | |
| `chitin` | lacquered armour | `seam` is a groove, `worn` is how matt |
| `wing` | dust or glass, the sun comes through | `seam` is a vein, `worn` is how much one sees through it |
| `pearl` | a `bead` that is an animal's eye: lids of its first paint, iris of its second | `worn` 0 a round pupil, 1 a bar, -1 nothing but pupil; `Mien.smile` shuts one eye of the two |

`hair: { many, long, wide, way, stands, form }` on any skin lets hair, quills or feathers grow out of it (`sprout` in `clay.ts`), each a blade of its own on the bones that hold the skin there, spread evenly. `way(p)` says which way it lies: on a head away from the nose. In the finest net it is three triangles a hair, in the middle one a third as many of one each,
from afar none: 5,000 of 3 cm make a coat for somebody of two metres. Finer and more of it, never broader: broad hairs are scales. `dense` where it is short (a face), `sheer` on whoever is smaller than a hand, or it lies in its own shadow.
`vanes` are flight feathers, each from its root to its tip with a shaft and a vane on both sides: a wing is three bones with a row of them on each (`alp/folk/jackdaw.ts`). For somebody as small as a bee say `folds: 0.3`, or all of him is one dark fold, and `easy: 0.3`, or he gets his fine net only when he sits on the lens.

A new stuff is a name in `STUFFS` (`figure.ts`), a branch in `toys.ts` and a line in `PLAIN` (`flesh.ts`). No program of its own: Windows compiles for a second each.

`face.dots`: eyes that are two dots of ink and go where he looks (Mom, the pegs). `face.mouth` on beech is painted and on rubber drawn with a marker; `Mien.open` and `smile` move it. With `real` only the mouth is drawn, for his eyes are beads.

## Grown, and not made (`plant.ts`, `draw/coats.ts`): only on the alp

The great ones (`alp/folk/shapes/`) are no toys. A figure of theirs says `alp: true` (nobody makes it on the island, and the island's program knows nothing of its stuffs) and `deep`: how many times as deep as a toy's its folds are.

- `grows` on a skin of lumps plants leaves on it, `every` so many metres: `way` the way they lie, `long`, `wide` (half), `lift` how far they stand off (radians) and `curl` how much of that is gone at the tip, `wave`, `wild`, `where` how many stay, `leaf` its outline, `shaft: true` for a feather. Each follows the body under it and is held by the same bones; `patch` and `band` colour it as a whole, so where two colours meet the edge is one of hair. Two layers are better than one: a dense one that lies, a thin one that does not.
- `leaves` are set by hand, one by one: the feathers of a wing, lashes, whiskers.
- The first `way` of a skin is also how the strands run on the skin itself: it is as light as what grows on it, so that a bald place is hair as well, and from far away it is all there is.
- They count: 1.5 leaves for each `every` squared, three to ten triangles each. In the middle net they are 1.6 times as far apart and as wide, in the coarsest 2.7 times, or gone with `near: 1`.

| `stuff` | what it is | `worn` |
|---|---|---|
| `hide`, `coat` | short hair that lies close; long soft fur. Each leaf is a wisp of eight or eleven single hairs | nothing |
| `feather` | shaft, barbs, a seam in the second paint, a drop of the third at the tip | how wide that seam is; less than nothing: black that shimmers green and violet |
| `down` | a chick, a hen's belly: the light goes round in it | nothing |
| `flesh` | bare skin: a nose, a comb. `band` is how wide its grain is, in metres; 7: none | how wet |
| `hoof` | horn, beak, claw; with a `seam` it lies in plates that wide, as a hen's leg does | how far from its first paint to its second |
| `eyeball` | a `bead` that mirrors mountains, the sun, and him, whoever stands before it. `Mien.gaze` turns it, `wide` opens the pupil. Lids and lashes: `alp/folk/shapes/eyes.ts` | 0 a round pupil, 1 a level one, 2 an upright one |

## Hundreds of one

- `herds(me)` of an actor hands the painter all of them at once: the figure, the frames of its bones one after the other, and for each its seed, where its eyes go and how far they are shut (`Herd` in `types.ts`, `places/coast/flock.ts`). No corner of them goes through the sink, so four hundred cost a quarter of a millisecond. Fill the same arrays again in every picture.
- `afar`: the same figure once more in some 150 triangles, of lines and lathes only. It is what one sees of those far away, and what throws all the shadows.
- What makes many out of one: a few moulds with the same bones (`BUILDS`), and the seed.

## Alive (`alive.ts`)

`live: lives(s, me, i)` in an actor's `draw`: seconds, which one of many he is, and where the mouse's head is. `regard(live, head)` says where he looks (the eyes jump, the head follows a fifth of a second later, and when nobody is there the eyes wander), `blink`, `breath`, `wobble` (hit rubber), `squashed`. What only he does goes into `cast/habits.ts`. All of
it is for the picture: nothing of it is in `State`.

## Look, and count

`?game=streamer&only=world-cast` shows everybody in the light of the island; a new one is a line in `cast/catalogue.ts`. For a script: `castroom.group([{ id: 'frog', at: [0, 0, 0], turn: -0.8, pose: { look: 0.3 } }], yaw, pitch, [0, 1, 0], height)`. `craft.check.ts` says how long each takes to make and how many triangles its three nets have: aim at 10,000, 3,500 and
700. The finest are made after the first picture, two milliseconds in each. All of one kind are drawn in one call, however many there are (`draw/troupe.ts`): so many copies of one figure cost little, and many figures of one copy more. A figure in a `Prop` (`site.put`) becomes plain triangles by itself (`flesh.ts`).
