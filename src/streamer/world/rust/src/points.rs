//! Points in the air, and what each of them knows: for each of six ways a thing beside it may face, the light that comes back to it from the world (not the sun, not the sky), and how much of the sky it has.
//!
//! Six ways and no smooth function over all of them, because of the walls: a point that lies inside of one answers whoever faces east with what its neighbour in the east sees, and whoever faces west with what the
//! one in the west sees. So a wall thinner than the points are apart lets nothing through.
//!
//! They lie in bricks of 5 x 5 x 5, the outermost of which are those of the neighbours too. A brick is 4, 8, 16 or 64 metres wide, its points 1, 2, 4 or 16 apart; where several lie over one another the finest one counts.
use std::collections::HashMap;

use crate::blocks::{Met, Room, SQUARE, V3, World, add, dot};
use crate::light::{Lit, round};

/// Points on a side of a brick, and bytes of one brick: six ways after one another along x, four bytes for each.
pub const ACROSS: usize = 5;
pub const BYTES: usize = 6 * ACROSS * ACROSS * ACROSS * 4;
/// How often a square is doubled for a brick of each size: 4, 8, 16, 64 m.
pub const SIZES: [u32; 4] = [0, 1, 2, 4];
/// The brightest that can be said (draw/alp/bounced.ts has the same).
pub const MOST: f32 = 3.0;
const WAYS: [V3; 6] = [[1.0, 0.0, 0.0], [-1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, -1.0, 0.0], [0.0, 0.0, 1.0], [0.0, 0.0, -1.0]];

/// Which brick: of which size (a number in SIZES), and where, in bricks of that size.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct Brick {
    pub size: u32,
    pub at: [i32; 3],
}
impl Brick {
    pub fn packed(self) -> u32 {
        self.size << 30 | (self.at[1] as u32) << 20 | (self.at[2] as u32) << 10 | self.at[0] as u32
    }
    pub fn of(v: u32) -> Self {
        Self { size: v >> 30, at: [(v & 1023) as i32, (v >> 20 & 1023) as i32, (v >> 10 & 1023) as i32] }
    }
}

/// Where points are wanted, and how far apart: the same in every memory.
pub struct Plan {
    room: Room,
    /// For each square of the room of which size the brick is that counts there, two bits each.
    sizes: Vec<u8>,
}

const FAR: f32 = 19.0;
const NOBODY: f32 = 90.0;
/// Whether one of them is nearer than `reach`: only those in the boxes round it are asked.
pub struct Seen {
    reach: f32,
    boxes: HashMap<[i32; 3], Vec<V3>>,
}
impl Seen {
    pub fn new(eyes: &[V3], reach: f32) -> Self {
        let mut boxes: HashMap<[i32; 3], Vec<V3>> = HashMap::new();
        for e in eyes { boxes.entry(e.map(|v| (v / reach).floor() as i32)).or_default().push(*e) }
        Self { reach, boxes }
    }
    pub fn near(&self, p: V3) -> bool {
        let c = p.map(|v| (v / self.reach).floor() as i32);
        (0..27).any(|i| self.boxes.get(&[c[0] + i % 3 - 1, c[1] + i / 3 % 3 - 1, c[2] + i / 9 - 1]).is_some_and(|some| some.iter().any(|e| { let d = add(p, *e, -1.0); dot(d, d) < self.reach * self.reach })))
    }
}
/// A box of the map, by its lowest and its highest corner, and how far apart points are wanted beside the things in it: a number in SIZES.
#[derive(Clone, Copy)]
pub struct Wish {
    pub low: V3,
    pub high: V3,
    pub size: u32,
}

const NONE: u8 = u8::MAX;

impl Plan {
    /// Two metres apart beside whatever stands there, four over open land, and as the last wish says that knows the place. With it come all the bricks there are, and for each square of the room which of them counts there.
    /// `eyes`: where he may be, in metres of the map; what is farther than FAR from all of those nobody sees from near, and points twice as far apart will do; beyond NOBODY the coarsest.
    pub fn of(world: &World, wishes: &[Wish], eyes: &[V3]) -> (Self, Vec<Brick>, Vec<u16>) {
        let seen = [FAR, NOBODY].map(|reach| Seen::new(eyes, reach));
        let n = world.is.room.n.map(|v| v as i32);
        // For each square how far apart points are wanted in it: where something is, or right beside it, for whoever asks stands a little before the thing he is about.
        let room = world.is.room;
        let mut wants = vec![NONE; room.squares()];
        let want = |wants: &mut Vec<u8>, c: [i32; 3], size: u32| {
            if (0..3).all(|a| c[a] >= 0 && c[a] < n[a]) {
                let v = &mut wants[room.index(c.map(|v| v as usize))];
                *v = (*v).min(size as u8);
            }
        };
        let looks = round(10);
        for (c, thing) in world.squares() {
            if !eyes.is_empty() && !seen[1].near(add([0, 1, 2].map(|a| (c[a] as f32 + 0.5) * SQUARE), world.is.room.low, 1.0)) { continue }
            let mid = [0, 1, 2].map(|a| (c[a] as f32 + 0.5) * SQUARE);
            let size = if thing {
                let p = add(mid, world.is.room.low, 1.0);
                wishes.iter().rev().find(|w| (0..3).all(|a| p[a] >= w.low[a] && p[a] <= w.high[a])).map_or(if eyes.is_empty() || seen[0].near(p) { 1 } else { 2 }, |w| w.size)
            } else {
                2
            };
            // In the middle of a wall, or between two that nobody gets between, nobody asks.
            let free = !thing || (0..8).any(|i| {
                let p = [0, 1, 2].map(|a| mid[a] + if i >> a & 1 == 0 { -1.1 } else { 0.9 });
                !world.full(p) && looks.iter().filter(|d| matches!(world.meets(p, **d), Met::Back(_))).count() * 4 <= looks.len()
            });
            if free { want(&mut wants, c, size) }
            // How near to each side of the square it comes, in metres.
            let near = |a: usize, high: bool, by: usize| (0..by).any(|k| (0..4).any(|u| (0..4).any(|v| {
                let mut m = [u; 3];
                m[a] = if high { 3 - k } else { k };
                m[(a + 1) % 3] = u;
                m[(a + 2) % 3] = v;
                world.has(c, m)
            })));
            let by = if size == 2 { 2 } else { 1 };
            let sides: Vec<[bool; 3]> = (0..3).map(|a| [near(a, false, by), true, near(a, true, by)]).collect();
            for x in 0..3 { for y in 0..3 { for z in 0..3 {
                let beside = [c[0] + x as i32 - 1, c[1] + y as i32 - 1, c[2] + z as i32 - 1];
                if beside != c && sides[0][x] && sides[1][y] && sides[2][z] && (size > 0 || world.empty(beside)) { want(&mut wants, beside, size) }
            } } }
        }
        let mut bricks: Vec<Brick> = vec![];
        for (size, k) in SIZES.iter().enumerate() {
            // A brick where one of its squares wants just that; not where finer ones have all of it. The coarsest are everywhere.
            let many = n.map(|v| (v + (1 << k) - 1) >> k);
            let mut own = vec![size == 3; (many[0] * many[1] * many[2]) as usize];
            for (i, _) in wants.iter().enumerate().filter(|(_, v)| **v == size as u8) {
                let c = room.place(i).map(|v| v as i32 >> k);
                own[((c[1] * many[2] + c[2]) * many[0] + c[0]) as usize] = true;
            }
            bricks.extend(own.iter().enumerate().filter(|(_, own)| **own).map(|(i, _)| {
                let i = i as i32;
                Brick { size: size as u32, at: [i % many[0], i / (many[0] * many[2]), i / many[0] % many[2]] }
            }));
        }
        bricks.sort_unstable();
        let (mut whose, mut sizes) = (vec![0u16; world.is.room.squares()], vec![0u8; world.is.room.squares().div_ceil(4)]);
        // The coarsest first, and the finer ones over them.
        for (i, b) in bricks.iter().enumerate().rev() {
            let k = SIZES[b.size as usize];
            let from = b.at.map(|v| v << k);
            for y in from[1]..(from[1] + (1 << k)).min(n[1]) { for z in from[2]..(from[2] + (1 << k)).min(n[2]) { for x in from[0]..(from[0] + (1 << k)).min(n[0]) {
                whose[world.is.room.index([x as usize, y as usize, z as usize])] = i as u16;
            } } }
        }
        for (i, &b) in whose.iter().enumerate() { sizes[i / 4] |= (bricks[b as usize].size as u8) << (i % 4 * 2) }
        (Self { room: world.is.room, sizes }, bricks, whose)
    }
    fn size_at(&self, c: [i32; 3]) -> Option<u32> {
        if (0..3).any(|a| c[a] < 0 || c[a] >= self.room.n[a] as i32) { return None }
        let i = self.room.index(c.map(|v| v as usize));
        Some((self.sizes[i / 4] >> (i % 4 * 2) & 3) as u32)
    }
}

/// What one point knows: for each way rgb, and how much of the sky.
#[derive(Clone, Copy)]
struct Knows {
    ways: [[f32; 4]; 6],
    /// It lies in something, or under the ground.
    buried: bool,
}
/// As the card keeps it, 0 to 1: of light its third root and of the sky its root. Most of it is dark, and what is dark is lifted afterwards, with every step in it (draw/alp/bounce/glsl.ts has the way back).
fn kept(v: [f32; 4]) -> [f32; 4] {
    let light = |v: f32| (v / MOST).clamp(0.0, 1.0).cbrt();
    [light(v[0]), light(v[1]), light(v[2]), v[3].clamp(0.0, 1.0).sqrt()]
}
fn given_back(v: [f32; 4]) -> [f32; 4] {
    [v[0].powi(3) * MOST, v[1].powi(3) * MOST, v[2].powi(3) * MOST, v[3] * v[3]]
}
const NOTHING: Knows = Knows { ways: [[0.0; 4]; 6], buried: true };

/// Rays from a point of each size, for a picture one looks at.
const RAYS: [usize; 4] = [224, 96, 64, 48];
/// From this part of them on: whoever sees the sky with less than one in so many looks again with so many times as many.
const WHOLE: f32 = 0.9;
const SHUT: usize = 14;
const LONGER: usize = 4;

/// Works out bricks. What it has found of a point it keeps until the work is done: neighbours have theirs in common.
pub struct Asks<'a> {
    lit: &'a mut Lit,
    plan: &'a Plan,
    /// How many rays, as a part of RAYS.
    fine: f32,
    first: Vec<V3>,
    rays: HashMap<usize, Vec<V3>>,
    known: HashMap<(u32, [i32; 3]), Knows>,
    /// What the rays of a point have met, as they come.
    met: Vec<Met>,
}
impl<'a> Asks<'a> {
    pub fn new(lit: &'a mut Lit, plan: &'a Plan, fine: f32) -> Self {
        Self { lit, plan, fine, first: round(12), rays: HashMap::new(), known: HashMap::new(), met: vec![] }
    }

    /// Point `p` of a lattice, as far apart as those of bricks of that size are.
    fn point(&mut self, size: u32, p: [i32; 3]) -> Knows {
        if let Some(k) = self.known.get(&(size, p)) { return *k }
        let at = p.map(|v| (v << SIZES[size as usize]) as f32);
        let knows = self.looks(size, at);
        self.known.insert((size, p), knows);
        knows
    }
    fn looks(&mut self, size: u32, at: V3) -> Knows {
        let world = &self.lit.world;
        if world.full(at) { return NOTHING }
        let mut backs = 0;
        world.all_meet(self.first.len(), |i| (at, self.first[i]), |_, m| backs += usize::from(matches!(m, Met::Back(_))));
        if backs * 2 > self.first.len() { return NOTHING }
        let many = ((RAYS[size as usize] as f32 * self.fine) as usize).max(16);
        let Some((knows, sky)) = self.sees(at, many) else { return NOTHING };
        // Where hardly any of the sky is seen one ray more or less is as much as all there is, and the dark is lifted afterwards: there it looks again, and longer. (Not at the first look at all: that is soon followed by another.)
        if self.fine < WHOLE || sky * SHUT > many { return knows }
        self.sees(at, many * LONGER).map_or(knows, |(knows, _)| knows)
    }
    /// What so many rays say, and how many of them see the sky; nothing, if it lies behind something.
    fn sees(&mut self, at: V3, many: usize) -> Option<(Knows, usize)> {
        let rays = self.rays.remove(&many).unwrap_or_else(|| round(many));
        let (mut sum, mut all, mut back, mut free) = ([[0.0f32; 4]; 6], [0.0f32; 6], 0, 0);
        self.met.clear();
        self.met.resize(many, Met::Sky);
        let met = &mut self.met;
        self.lit.world.all_meet(many, |i| (at, rays[i]), |i, m| met[i] = m);
        for (d, met) in rays.iter().zip(&self.met) {
            let (light, sky) = match *met {
                Met::Back(_) => { back += 1; ([0.0; 3], 0.0) }
                Met::Front(patch) => (self.lit.gives(patch, 2), 0.0),
                // What lies under the horizon is no sky: it is the clouds, and they throw light up.
                Met::Sky if d[1] < 0.0 => (self.lit.light().below, 0.0),
                Met::Sky => { free += 1; ([0.0; 3], 1.0) }
            };
            for (i, way) in WAYS.iter().enumerate() {
                let k = dot(*way, *d);
                if k <= 0.0 { continue }
                all[i] += k;
                for a in 0..3 { sum[i][a] += light[a] * k }
                sum[i][3] += sky * k;
            }
        }
        self.rays.insert(many, rays);
        (back * 4 <= many).then(|| (Knows { ways: std::array::from_fn(|i| sum[i].map(|v| v / all[i])), buried: false }, free))
    }

    /// What it answers: a point that is buried has to ask others. First whoever lies before the thing that asks, and so on the same side of it; then whoever is near.
    fn answers(&mut self, size: u32, p: [i32; 3]) -> [[f32; 4]; 6] {
        let own = self.point(size, p);
        if !own.buried { return own.ways }
        let to = |w: V3| [0, 1, 2].map(|a| p[a] + w[a] as i32);
        let mut beside: Option<[[f32; 4]; 6]> = None;
        std::array::from_fn(|i| {
            let it = self.point(size, to(WAYS[i]));
            if !it.buried { return it.ways[i] }
            let mean = match beside {
                Some(m) => m,
                None => {
                    let (mut sum, mut n) = ([[0.0; 4]; 6], 0.0);
                    for w in WAYS {
                        let it = self.point(size, to(w));
                        if it.buried { continue }
                        n += 1.0;
                        for i in 0..6 { for a in 0..4 { sum[i][a] += it.ways[i][a] } }
                    }
                    *beside.insert(sum.map(|way| way.map(|v| if n > 0.0 { v / n } else { 0.0 })))
                }
            };
            mean[i]
        })
    }

    /// Some bricks, as the card gets them: side by side along x.
    pub fn bricks(&mut self, some: &[Brick], out: &mut [u8]) {
        for (i, b) in some.iter().enumerate() { self.brick(*b, out, i, some.len()) }
    }
    /// The `nth` of `many`. At a border with a coarser one it says what that one says there, or one would see the seam.
    fn brick(&mut self, b: Brick, out: &mut [u8], nth: usize, many: usize) {
        let k = SIZES[b.size as usize];
        let last = ACROSS as i32 - 1;
        for z in 0..=last { for y in 0..=last { for x in 0..=last {
            let q = [x, y, z];
            let p = [0, 1, 2].map(|a| b.at[a] * last + q[a]);
            let mut coarsest = b.size;
            if q.iter().any(|&v| v == 0 || v == last) {
                // All the squares that touch this point.
                for i in 0..8 {
                    let c = [0, 1, 2].map(|a| ((p[a] << k) - (i >> a & 1)).div_euclid(SQUARE as i32));
                    coarsest = coarsest.max(self.plan.size_at(c).unwrap_or(0));
                }
            }
            let ways = if coarsest == b.size { self.answers(b.size, p) } else { self.between(coarsest, p.map(|v| (v << k) as f32)) };
            for (i, way) in ways.iter().enumerate() {
                let at = (((z as usize * ACROSS + y as usize) * many + nth) * 6 * ACROSS + i * ACROSS + x as usize) * 4;
                for (a, v) in kept(*way).iter().enumerate() { out[at + a] = (v * 255.0).round() as u8 }
            }
        } } }
    }
    /// What the points of a coarser lattice say at a place between them: mixed as the card does it, which knows nothing of roots.
    fn between(&mut self, size: u32, at: V3) -> [[f32; 4]; 6] {
        let wide = (1 << SIZES[size as usize]) as f32;
        let q = at.map(|v| v / wide);
        let (low, part) = (q.map(|v| v.floor()), q.map(|v| v - v.floor()));
        let mut sum = [[0.0; 4]; 6];
        for i in 0..8 {
            let on = [0, 1, 2].map(|a| (i >> a & 1) as f32);
            let much = (0..3).map(|a| if on[a] == 1.0 { part[a] } else { 1.0 - part[a] }).product::<f32>();
            if much == 0.0 { continue }
            let ways = self.answers(size, [0, 1, 2].map(|a| (low[a] + on[a]) as i32));
            for w in 0..6 { for (a, v) in kept(ways[w]).iter().enumerate() { sum[w][a] += v * much } }
        }
        sum.map(given_back)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::blocks::tests::{GROUND, cube, quad, settled};
    use crate::blocks::{Laying, Room, World, unit};
    use crate::light::Light;

    const LIGHT: Light = Light { sun: [0.8, 0.6, 0.0], glow: [2.0; 3], shade: [1.0; 3], below: [0.0; 3] };
    /// A level field, 64 m wide, and whatever else one puts on it.
    fn field(more: impl Fn(&mut Laying)) -> World {
        let mut s = Laying::new(Room { low: [-32.0, -8.0, -32.0], n: [16, 10, 16] });
        quad(&mut s, [[-32.0, 0.1, -32.0], [-32.0, 0.1, 32.0], [32.0, 0.1, 32.0], [32.0, 0.1, -32.0]], [0.2; 3], GROUND);
        more(&mut s);
        settled(&s)
    }
    /// As the shader asks (draw/alp/bounced.ts): at a place of the map a little before the thing, by the way it faces.
    fn asked(lit: &mut Lit, (plan, bricks, whose): &All, p: V3, n: V3) -> [f32; 4] {
        let low = lit.world.is.room.low;
        let size = plan.size_at([0, 1, 2].map(|a| ((p[a] + n[a] * 0.7 - low[a]) / SQUARE).floor() as i32)).unwrap();
        let off = 0.3 + 0.4 * (1 << SIZES[size as usize]) as f32;
        let q = [0, 1, 2].map(|a| p[a] + n[a] * off - low[a]);
        let c = q.map(|v| (v / SQUARE).floor() as i32);
        let b = bricks[whose[lit.world.is.room.index(c.map(|v| v as usize))] as usize];
        let mut out = [0; BYTES];
        Asks::new(lit, plan, 1.0).bricks(&[b], &mut out);
        let wide = (1 << SIZES[b.size as usize]) as f32;
        let f = [0, 1, 2].map(|a| q[a] / wide - (b.at[a] * (ACROSS as i32 - 1)) as f32);
        let mut sum = [0.0; 4];
        for (i, w) in WAYS.iter().enumerate() {
            let k = dot(*w, n).max(0.0).powi(2);
            for j in 0..8 {
                let c = [0, 1, 2].map(|a| (f[a].floor() as usize + (j >> a & 1)).min(ACROSS - 1));
                let much: f32 = (0..3).map(|a| if j >> a & 1 == 1 { f[a].fract() } else { 1.0 - f[a].fract() }).product();
                for a in 0..4 { sum[a] += k * much * out[((c[2] * ACROSS + c[1]) * 6 * ACROSS + i * ACROSS + c[0]) * 4 + a] as f32 / 255.0 }
            }
        }
        given_back(sum)
    }
    type All = (Plan, Vec<Brick>, Vec<u16>);
    fn of(world: World) -> (Lit, All) {
        let plan = Plan::of(&world, &[Wish { low: [-12.0; 3], high: [12.0; 3], size: 0 }], &[]);
        let mut lit = Lit::new(world);
        lit.shines(LIGHT);
        (lit, plan)
    }

    #[test]
    fn in_an_open_field_the_ground_has_all_of_the_sky_and_what_stands_there_the_light_of_the_field() {
        let (mut lit, plan) = of(field(|_| ()));
        let up = asked(&mut lit, &plan, [1.3, 0.1, 2.1], [0.0, 1.0, 0.0]);
        assert!(up[3] > 0.97 && up[0] < 0.01, "{up:?}");
        // Half of what stands upright sees is field: paint times sun and sky.
        let side = asked(&mut lit, &plan, [1.3, 1.5, 2.1], [1.0, 0.0, 0.0]);
        let gives = 0.2 * (2.0 * 0.6 + 1.0);
        assert!((side[3] - 0.5).abs() < 0.04 && (side[0] - gives / 2.0).abs() < 0.05, "{side:?}, half of {gives}");
        let down = asked(&mut lit, &plan, [1.3, 2.5, 2.1], [0.0, -1.0, 0.0]);
        assert!(down[3] < 0.01 && (down[0] - gives).abs() < 0.08, "{down:?}, {gives}");
    }

    /// A house with walls as thin as a board, the sun on it, and no window.
    #[test]
    fn no_light_gets_through_a_thin_wall_nor_under_it() {
        for shift in [0.0, 0.2, 0.45, 0.7] {
            let (l, h) = ([-9.0 + shift, 0.0, -7.0], [9.0 + shift, 9.0, 7.0]);
            let thick = 0.4;
            let (mut lit, plan) = of(field(|s| {
                cube(s, l, h, [0.6; 3], false);
                cube(s, l.map(|v| v + thick), h.map(|v| v - thick), [0.6; 3], true);
            }));
            for (p, n) in [
                ([h[0] - thick, 4.3, 0.4], [-1.0, 0.0, 0.0]), ([l[0] + thick, 2.3, 0.4], [1.0, 0.0, 0.0]), ([0.3, 4.1, h[2] - thick], [0.0, 0.0, -1.0]), ([0.3, h[1] - thick, 0.3], [0.0, -1.0, 0.0]),
                ([0.3, thick, 0.3], [0.0, 1.0, 0.0]), ([h[0] - thick - 1.1, thick, 0.3], [0.0, 1.0, 0.0]),
            ] {
                // (A metre from a wall of four tenths the floor asks a point that lies in it, and that one knows both sides.)
                let in_ = asked(&mut lit, &plan, p, n);
                assert!(in_[3] < 0.06 && in_[0] < 0.06, "shift {shift}: inside at {p:?} {in_:?}");
            }
            // And outside it is as bright at its foot as a wall in the sun makes it, not darker for what is behind it.
            let out = asked(&mut lit, &plan, [h[0], 4.3, 0.4], [1.0, 0.0, 0.0]);
            assert!(out[3] > 0.42, "shift {shift}: outside {out:?}");
            let foot = asked(&mut lit, &plan, [h[0] + 1.2, 0.1, 0.4], [0.0, 1.0, 0.0]);
            assert!(foot[3] > 0.4 && foot[3] < 0.85 && foot[0] > 0.15, "shift {shift}: the ground before it {foot:?}");
        }
    }

    #[test]
    fn a_post_in_the_open_has_a_dark_foot_and_no_dark_halo() {
        let (mut lit, plan) = of(field(|s| cube(s, [0.2, 0.0, 0.3], [1.8, 12.0, 1.9], [0.4; 3], false)));
        let at = |x: f32, lit: &mut Lit| asked(lit, &plan, [x, 0.1, 1.1], [0.0, 1.0, 0.0])[3];
        let [by, near, far] = [2.0, 4.5, 9.0].map(|x| at(x, &mut lit));
        assert!(by < near && near < far + 0.02 && by > 0.45 && near > 0.85 && far > 0.95, "{by} {near} {far}");
    }

    #[test]
    fn a_fine_brick_says_at_its_border_what_the_coarse_one_beside_it_says() {
        let (mut lit, plan) = of(field(|s| cube(s, [-5.0, 0.0, -5.0], [5.0, 6.0, 5.0], [0.4; 3], false)));
        let mut seams = 0;
        for z in [-20.0f32, -12.0, -3.0, 2.5, 9.0] { for i in 0..120 {
            let p = [-28.0 + 0.5 * i as f32, 1.0, z];
            let c = |x: f32| plan.0.size_at([((x + 32.0) / 4.0).floor() as i32, ((1.0 + 8.0f32) / 4.0).floor() as i32, ((z + 32.0) / 4.0).floor() as i32]).unwrap();
            if p[0].rem_euclid(4.0) != 0.0 || c(p[0] - 0.01) == c(p[0] + 0.01) { continue }
            seams += 1;
            // On both sides of the border, a finger wide apart: the same light. (Asked without the step to the front, which is not the same for both.)
            let of = |lit: &mut Lit, x: f32| {
                let q = [x + 32.0, 9.0, z + 32.0];
                let b = plan.1[plan.2[lit.world.is.room.index(q.map(|v| (v / 4.0).floor() as usize))] as usize];
                let mut out = [0; BYTES];
                Asks::new(lit, &plan.0, 1.0).bricks(&[b], &mut out);
                let wide = (1 << SIZES[b.size as usize]) as f32;
                let f = [0, 1, 2].map(|a| q[a] / wide - (b.at[a] * 4) as f32);
                let mut sum = 0.0;
                for j in 0..8 {
                    let c = [0, 1, 2].map(|a| (f[a].floor() as usize + (j >> a & 1)).min(4));
                    let much: f32 = (0..3).map(|a| if j >> a & 1 == 1 { f[a].fract() } else { 1.0 - f[a].fract() }).product();
                    sum += much * out[((c[2] * 5 + c[1]) * 30 + 10 + c[0]) * 4 + 3] as f32 / 255.0;
                }
                sum * sum
            };
            let (a, b) = (of(&mut lit, p[0] - 0.01), of(&mut lit, p[0] + 0.01));
            assert!((a - b).abs() < 0.025, "at {p:?}: {a} and {b}");
        } }
        assert!(seams > 3, "{seams}");
    }

    #[test]
    fn whoever_works_it_out_with_whatever_else_finds_the_same() {
        let (mut lit, plan) = of(field(|s| cube(s, [-5.0, 0.0, -5.0], [5.0, 6.0, 5.0], [0.4, 0.2, 0.1], false)));
        let few: Vec<Brick> = plan.1.iter().copied().step_by(7).collect();
        let (mut one, mut other) = (vec![[0u8; BYTES]; few.len()], vec![[0u8; BYTES]; few.len()]);
        let mut asks = Asks::new(&mut lit, &plan.0, 0.3);
        for (b, out) in few.iter().zip(&mut one) { asks.bricks(&[*b], out) }
        lit.shines(Light { sun: unit([0.0, 1.0, 0.0]), ..LIGHT });
        lit.shines(LIGHT);
        for (b, out) in few.iter().zip(&mut other).rev() { Asks::new(&mut lit, &plan.0, 0.3).bricks(&[*b], out) }
        assert!(one == other);
    }

    /// Where points are wanted in it, as the page has it.
    fn the_alps_plan() -> (Vec<Wish>, Vec<V3>) {
        let read = |end: &str| std::fs::read(std::env::var("ALP").unwrap() + end).unwrap().chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect::<Vec<f32>>();
        (read(".wishes").chunks_exact(7).map(|w| Wish { low: [w[0], w[1], w[2]], high: [w[3], w[4], w[5]], size: w[6] as u32 }).collect(), read(".eyes").chunks_exact(3).map(|e| [e[0], e[1], e[2]]).collect())
    }
    fn the_alp_settled() -> crate::blocks::Settled {
        let all = std::fs::read(std::env::var("ALP").unwrap()).unwrap();
        let word = |i: usize| u32::from_le_bytes(all[i * 4..i * 4 + 4].try_into().unwrap()) as usize;
        let mut is = crate::blocks::Settled::new(Room { low: [-356.0, 0.0, -372.0], n: [188, 31, 156] }, [word(0), word(1), word(2)]);
        let mut from = 12;
        for (at, n) in is.lists() {
            unsafe { std::ptr::copy_nonoverlapping(all[from..].as_ptr(), at, n) };
            from += n;
        }
        is
    }
    /// Not a test: the alp itself (`ALP=file`, what the job `settle` gives), for whoever wants to know where the time goes.
    #[test]
    #[ignore]
    fn the_alp() {
        let now = std::time::Instant::now;
        let t = now();
        let world = World::of(the_alp_settled()).unwrap();
        println!("top {:?}", t.elapsed());
        let t = now();
        let (wishes, eyes) = the_alps_plan();
        let plan = Plan::of(&world, &wishes, &eyes);
        println!("plan {:?}, bricks {:?}", t.elapsed(), [0, 1, 2, 3].map(|s| plan.1.iter().filter(|b| b.size == s).count()));
        let mut where_: std::collections::BTreeMap<String, [usize; 4]> = Default::default();
        for b in &plan.1 {
            let wide = 4 << SIZES[b.size as usize];
            let [x, y, z] = [0, 1, 2].map(|a| world.is.room.low[a] as i32 + b.at[a] * wide + wide / 2);
            let name = if x < -120 && z < -130 { "wood" } else if x.abs() < 64 && z.abs() < 64 { if y < 44 { "hut below" } else { "hut above" } } else if z < -345 { "behind wall" } else if x < -96 && z > 54 { "hens" } else if x > 96 && z > 50 { "garden" } else if z > 54 { "yard, edge" } else if x < -128 { "tree" } else if x > 148 { "brook, rocks" } else if z < -142 { "meadow" } else { "between" };
            where_.entry(name.into()).or_default()[b.size as usize] += 1;
        }
        for (k, v) in &where_ { println!("bricks {k}: {v:?}") }
        let mut lit = Lit::new(world);
        lit.shines(LIGHT);
        // A quarter of the alp, in lots of up to eight as the page asks for them: first few rays, then all.
        let quarter = |b: &Brick| { let wide = 4 << SIZES[b.size as usize]; b.at[0] * wide > 188 * 2 && b.at[2] * wide > 156 * 2 };
        let mut lots: std::collections::BTreeMap<(u32, [i32; 3]), Vec<Brick>> = Default::default();
        for b in plan.1.iter().filter(|b| quarter(b)) { lots.entry((b.size, b.at.map(|v| if b.size == 3 { v } else { v >> 1 }))).or_default().push(*b) }
        for fine in [0.3, 1.0] {
            let mut took = [(0, 0.0, 0, 0); 4];
            for (key, some) in &lots {
                let (t, mut out) = (now(), vec![0; BYTES * some.len()]);
                let mut asks = Asks::new(&mut lit, &plan.0, fine);
                asks.bricks(some, &mut out);
                let e = &mut took[key.0 as usize];
                *e = (e.0 + some.len(), e.1 + t.elapsed().as_secs_f32(), e.2 + asks.known.len(), e.3 + asks.known.values().filter(|k| !k.buried).count());
            }
            println!("shine, {fine} of the rays, a quarter of the alp: {:.1} s of one hand, patches asked {:.2}", took.iter().map(|t| t.1).sum::<f32>(), lit.asked());
            for (size, t) in took.iter().enumerate() { println!("shine  size {size}: {} bricks, {:.1} s, {:.1} ms each, {} points a brick, {} of them not buried", t.0, t.1, t.1 * 1000.0 / t.0.max(1) as f32, t.2 / t.0.max(1), t.3 / t.0.max(1)) }
        }
        let world = &lit.world;
        for n in [16, 256, 4096] {
            let rays = round(n);
            let p = [0, 1, 2].map(|a| [14.0, 25.0, 70.0][a] - world.is.room.low[a]);
            let (t, mut s) = (now(), 0);
            for _ in 0..(400_000 / n) { world.all_meet(n, |i| (p, rays[i]), |_, m| s += matches!(m, Met::Sky) as usize) }
            println!("same {n} rays: {:.0} ns a ray ({s})", t.elapsed().as_nanos() as f32 / (400_000 / n * n) as f32);
        }
        let rays = round(4096);
        for (name, p) in [("cellar", [8.0, 26.0, -20.0]), ("yard", [14.0, 25.0, 70.0]), ("meadow", [-8.0, 80.0, -196.0]), ("wood", [-210.0, 78.0, -200.0])] {
            let p = [0, 1, 2].map(|a| p[a] - world.is.room.low[a]);
            let t = now();
            let (mut sky, mut back) = (0, 0);
            for _ in 0..20 { for d in &rays { match world.meets(p, *d) { Met::Sky => sky += 1, Met::Back(_) => back += 1, _ => {} } } }
            println!("{name}: {:.0} ns a ray, sky {:.2}, back {:.3}", t.elapsed().as_nanos() as f32 / 81920.0, sky as f32 / 81920.0, back as f32 / 81920.0);
        }
    }

    /// Not a test either: the light alone as somebody sees it who stands there, white wherever light falls (`ALP=file SEE=x,y,z,x,y,z,wide OUT=file.ppm`, from where and towards what).
    #[test]
    #[ignore]
    fn seen() {
        let var = |k: &str| std::env::var(k).unwrap_or_default();
        let numbers = |k: &str| var(k).split(',').filter_map(|v| v.parse().ok()).collect::<Vec<f32>>();
        let world = World::of(the_alp_settled()).unwrap();
        let see = numbers("SEE");
        let (from, to) = ([see[0], see[1], see[2]], [see[3], see[4], see[5]]);
        let (wishes, eyes) = the_alps_plan();
        let (plan, bricks, whose) = Plan::of(&world, &wishes, &eyes);
        let mut lit = Lit::new(world);
        let l = numbers("LIGHT");
        lit.shines(Light::of(&if l.len() == 12 { l } else { vec![0.19, 0.212, 1.0, 8.9, 6.0, 3.0, 0.45, 0.55, 0.95, 1.2, 0.9, 0.8] }));
        // `ASK=x,y,z,x,y,z,x,y,z`: what somebody is told who goes from the one place of the map to the other and looks that way all the while.
        let ask = numbers("ASK");
        if ask.len() == 9 {
            let all: All = (plan, bricks, whose);
            for k in 0..=24 {
                let (p, n) = ([0, 1, 2].map(|a| ask[a] + (ask[a + 3] - ask[a]) * k as f32 / 24.0), [ask[6], ask[7], ask[8]]);
                let c = [0, 1, 2].map(|a| ((p[a] + n[a] * 0.7 - lit.world.is.room.low[a]) / SQUARE).floor() as i32);
                println!("asked at {:.1?}: size {:?}, {:.3?}", p, all.0.size_at(c).unwrap_or(9), asked(&mut lit, &all, p, n));
            }
            return;
        }
        let (wide, high) = (384usize, 216usize);
        let low = lit.world.is.room.low;
        let ahead = unit(add(to, from, -1.0));
        let right = unit([-ahead[2], 0.0, ahead[0]]);
        let up = [right[1] * ahead[2] - right[2] * ahead[1], right[2] * ahead[0] - right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]];
        let open = (see[6] / 2.0).tan();
        let mut known: HashMap<u32, Vec<u8>> = HashMap::new();
        let gain = numbers("GAIN").first().copied().unwrap_or(1.0);
        let mut out = format!("P6 {wide} {high} 255\n").into_bytes();
        for y in 0..high { for x in 0..wide {
            let (u, v) = (((x as f32 + 0.5) / wide as f32 * 2.0 - 1.0) * open, (1.0 - (y as f32 + 0.5) / high as f32 * 2.0) * open * high as f32 / wide as f32);
            let d = unit(add(add(ahead, right, u), up, v));
            let o = add(from, low, -1.0);
            let c = match lit.world.meets(o, d) {
                Met::Sky => [0.3, 0.45, 0.8],
                Met::Back(_) => [0.6, 0.0, 0.6],
                Met::Front(patch) => {
                    let n = lit.world.way(patch.id);
                    let far = (1..4000).map(|i| i as f32 * 0.08).find(|t| lit.world.full(add(o, d, *t))).unwrap_or(0.0);
                    let p = add(o, d, far);
                    let c = |q: V3| q.map(|v| (v / SQUARE).floor() as i32);
                    let size = plan.size_at(c(add(p, n, 0.7))).unwrap_or(3);
                    let q = add(p, n, (0.3 + 0.4 * (1 << SIZES[size as usize]) as f32).min(2.3));
                    if (0..3).any(|a| c(q)[a] < 0 || c(q)[a] >= lit.world.is.room.n[a] as i32) { [0.0; 3] } else {
                        let b = bricks[whose[lit.world.is.room.index(c(q).map(|v| v as usize))] as usize];
                        let data = known.entry(b.packed()).or_insert_with(|| { let mut out = vec![0; BYTES]; Asks::new(&mut lit, &plan, 0.6).bricks(&[b], &mut out); out });
                        let w = (1 << SIZES[b.size as usize]) as f32;
                        let f = [0, 1, 2].map(|a| (q[a] / w - (b.at[a] * 4) as f32).clamp(0.0, 4.0));
                        let (mut sum, mut all) = ([0.0f32; 4], 0.0);
                        for (i, way) in WAYS.iter().enumerate() {
                            let k = dot(*way, n).max(0.0).powi(2);
                            if k == 0.0 { continue }
                            all += k;
                            for j in 0..8 {
                                let c = [0, 1, 2].map(|a| (f[a].floor() as usize + (j >> a & 1)).min(4));
                                let much: f32 = (0..3).map(|a| if j >> a & 1 == 1 { f[a].fract() } else { 1.0 - f[a].fract() }).product();
                                for a in 0..4 { sum[a] += k * much * data[((c[2] * 5 + c[1]) * 30 + i * 5 + c[0]) * 4 + a] as f32 / 255.0 }
                            }
                        }
                        let sun = if var("SUN") == "1" { dot(n, lit.light().sun).max(0.0) * f32::from(u8::from(lit.world.meets(add(p, n, 0.8), lit.light().sun) == Met::Sky)) } else { 0.0 };
                        [0, 1, 2].map(|a| (sum[a] / all).powi(3) * MOST + lit.light().shade[a] * (sum[3] / all).powi(2) + lit.light().glow[a] * sun)
                    }
                }
            };
            out.extend(c.map(|v| { let v = v * gain; ((v / (v + 0.6)).powf(1.0 / 2.2) * 255.0) as u8 }));
        } }
        std::fs::write(var("OUT"), out).unwrap();
    }

    #[test]
    fn a_brick_goes_into_a_number() {
        for b in [Brick { size: 3, at: [2, 0, 1] }, Brick { size: 0, at: [187, 37, 155] }] { assert_eq!(Brick::of(b.packed()), b) }
    }
}
