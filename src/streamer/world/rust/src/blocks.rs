//! The world as small blocks. Triangles are laid into it one after the other (`Laying`), and then it is settled into as little room as it can be and handed to everybody who works with it (`World`).
//!
//! Two levels: squares of 4 m, most of them empty, and in each that is not 8 x 8 x 8 blocks of half a metre, a bit for each. So a ray goes over what is empty in long steps. What light falls on is
//! kept coarser, for each metre, but for each of the six ways something in it may face: a wall as thin as a board is lit on one side and dark on the other.
use crate::light::round;
use crate::points::Seen;

pub type V3 = [f32; 3];

/// Rays that go side by side.
const LANES: usize = 4;
/// Blocks on a side of a square, and how many of them make a metre.
pub const SIDE: usize = 8;
pub const FINE: f32 = 2.0;
/// Metres of a square.
pub const SQUARE: f32 = 4.0;
/// Up to here a number in `World::top` says how many squares round it are empty; from here on which square it is.
const EMPTY: u16 = 64;

pub fn dot(a: V3, b: V3) -> f32 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
pub fn add(a: V3, b: V3, k: f32) -> V3 {
    [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
}
fn cross(a: V3, b: V3) -> V3 {
    [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
pub fn unit(a: V3) -> V3 {
    let l = dot(a, a).sqrt().max(1e-20);
    [a[0] / l, a[1] / l, a[2] / l]
}
/// Paint as light, as the painter has it (draw/shade.ts `lin`).
pub fn lin(c: f32) -> f32 {
    let c = c.max(0.0);
    c * (c * (c * 0.305306 + 0.682171) + 0.012523)
}
/// A number that is always the same one for the same three, and looks like none.
pub fn dice(x: u32, y: u32, z: u32) -> u32 {
    let mut h = x.wrapping_mul(0x9E37_79B1) ^ y.wrapping_mul(0x85EB_CA77) ^ z.wrapping_mul(0xC2B2_AE3D);
    h = (h ^ (h >> 15)).wrapping_mul(0x2C1B_3C6D);
    h = (h ^ (h >> 12)).wrapping_mul(0x297A_2D39);
    h ^ (h >> 15)
}

/// The box of the map that is known: its lowest corner in metres, and how many squares it has along x, y and z.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Room {
    pub low: V3,
    pub n: [usize; 3],
}
impl Room {
    pub fn squares(&self) -> usize {
        self.n[0] * self.n[1] * self.n[2]
    }
    pub fn index(&self, c: [usize; 3]) -> usize {
        (c[1] * self.n[2] + c[2]) * self.n[0] + c[0]
    }
    pub fn place(&self, i: usize) -> [usize; 3] {
        [i % self.n[0], i / (self.n[0] * self.n[2]), i / self.n[0] % self.n[2]]
    }
}

/// What lies in one metre and faces one way: how much of it, its paint and where it looks, added up in whole numbers, so that it is the same in whatever order it came.
#[derive(Clone, Copy, Default)]
struct Sum {
    key: u32,
    much: u32,
    paint: [u32; 3],
    way: [i32; 3],
}
const NOBODY: u32 = u32::MAX;
/// The key of a sum: its square, whether it is of the land, its metre (x, z and y, two bits each), its side.
const LAND: u32 = 1 << 9;
/// As much as one triangle can count in one metre; and of what lies in a metre and faces another way than most of it there has to be this part at least, or nobody asks for it.
const MOST: f32 = 255.0;
const WEAK: u32 = 4;

/// How a triangle is laid: whether it is the land or a thing that stands on it, and how much of it there is, 1 all of it; of leaves only so many blocks are there.
#[derive(Clone, Copy)]
pub struct How {
    pub thing: bool,
    pub much: f32,
    /// What is not there is a gap between boards.
    pub through: bool,
}

pub struct Laying {
    room: Room,
    /// Boxes of the map in which things have gaps too narrow for a block: so much of them is there.
    gaps: Vec<(V3, V3, f32)>,
    /// Where somebody comes near; elsewhere pieces of two metres will do for things too.
    near: Option<Seen>,
    fine: Vec<bool>,
    /// For each square its number in `full` and one more; 0 where it is empty.
    at: Vec<u32>,
    full: Vec<[u64; SIDE]>,
    whose: Vec<u32>,
    thing: Vec<bool>,
    sums: Vec<Sum>,
    used: usize,
}

impl Laying {
    pub fn new(room: Room) -> Self {
        Self { room, gaps: vec![], near: None, fine: vec![], at: vec![0; room.squares()], full: vec![], whose: vec![], thing: vec![], sums: vec![Sum { key: NOBODY, ..Sum::default() }; 1 << 12], used: 0 }
    }

    pub fn with(mut self, gaps: Vec<(V3, V3, f32)>, near: Option<Seen>) -> Self {
        (self.gaps, self.near) = (gaps, near);
        self
    }

    /// Where a key is in the list of sums, or would be.
    fn find(sums: &[Sum], key: u32) -> usize {
        let mut i = (dice(key, 1, 2) as u64 * sums.len() as u64 >> 32) as usize;
        while sums[i].key != key && sums[i].key != NOBODY { i = if i + 1 == sums.len() { 0 } else { i + 1 } }
        i
    }
    fn sum(&mut self, key: u32) -> &mut Sum {
        if self.used * 6 > self.sums.len() * 5 {
            // By a third and not by twice: for a moment there are both, and it is the largest thing anybody holds.
            let empty = vec![Sum { key: NOBODY, ..Sum::default() }; self.sums.len() * 4 / 3];
            for s in std::mem::replace(&mut self.sums, empty).into_iter().filter(|s| s.key != NOBODY) {
                let i = Self::find(&self.sums, s.key);
                self.sums[i] = s;
            }
        }
        let i = Self::find(&self.sums, key);
        if self.sums[i].key == NOBODY {
            self.sums[i].key = key;
            self.used += 1;
        }
        &mut self.sums[i]
    }

    /// One block is full, and so much of the triangle lies in it.
    fn fill(&mut self, b: [i32; 3], c: [u32; 3], n: V3, side: u32, much: u32, how: How) {
        if how.much < 1.0 {
            // A gap goes straight through a wall, however thick.
            let at = [0, 1, 2].map(|a| if how.through && a == side as usize / 2 { 0 } else { b[a] as u32 });
            if (dice(at[0], at[1], at[2]) >> 8) as f32 >= how.much * (1 << 24) as f32 { return }
        }
        let b = b.map(|v| v as usize);
        let square = self.room.index(b.map(|v| v / SIDE));
        if self.at[square] == 0 {
            self.full.push([0; SIDE]);
            self.whose.push(square as u32);
            self.thing.push(false);
            let mid = add(self.room.place(square).map(|v| (v as f32 + 0.5) * SQUARE), self.room.low, 1.0);
            self.fine.push(self.near.as_ref().is_none_or(|seen| seen.near(mid)));
            self.at[square] = self.full.len() as u32;
        }
        let k = self.at[square] as usize - 1;
        self.thing[k] |= how.thing;
        let [x, y, z] = b.map(|v| v % SIDE);
        self.full[k][y] |= 1 << (z * SIDE + x);
        let metre = ((y / 2) * 16 + (z / 2) * 4 + x / 2) as u32;
        // Of the land pieces of two metres will do.
        let metre = if how.thing && self.fine[k] { metre } else { metre & WIDE };
        let s = self.sum((square as u32) << 10 | if how.thing { 0 } else { LAND } | metre << 3 | side);
        s.much += much;
        for a in 0..3 {
            s.paint[a] += c[a] * much;
            s.way[a] += (n[a] * 127.0).round() as i32 * much as i32;
        }
    }

    /// A triangle, in metres of the map, seen from the side from which its corners go round to the left; `c` is its paint as light.
    pub fn triangle(&mut self, p: [V3; 3], c: V3, mut how: How) {
        if let Some((_, _, much)) = self.gaps.iter().find(|(low, high, _)| how.thing && (0..3).all(|a| p[0][a] > low[a] && p[0][a] < high[a])) { (how.much, how.through) = (how.much * much, true) }
        let q = p.map(|v| [0, 1, 2].map(|a| (v[a] - self.room.low[a]) * FINE));
        let n = cross(add(q[1], q[0], -1.0), add(q[2], q[0], -1.0));
        let twice = dot(n, n).sqrt();
        if !(twice > 1e-7) {
            return;
        }
        let n = n.map(|v| v / twice);
        let mut low = [0i32; 3];
        let mut high = [0i32; 3];
        for a in 0..3 {
            let most = (self.room.n[a] * SIDE) as i32 - 1;
            low[a] = (q[0][a].min(q[1][a]).min(q[2][a]).floor() as i32).max(0);
            high[a] = (q[0][a].max(q[1][a]).max(q[2][a]).floor() as i32).min(most);
            if low[a] > high[a] {
                return;
            }
        }
        // Along which axis it looks most, and the two others.
        let a = if n[1].abs() >= n[0].abs() && n[1].abs() >= n[2].abs() { 1 } else if n[0].abs() >= n[2].abs() { 0 } else { 2 };
        let side = (a * 2 + usize::from(n[a] < 0.0)) as u32;
        let paint = c.map(|v| (v.clamp(0.0, 1.0) * 1023.0).round() as u32);
        if low == high {
            let much = (twice * 0.5 * 64.0).clamp(1.0, MOST) as u32;
            self.fill(low, paint, n, side, much, how);
            return;
        }
        let (u, v) = ((a + 1) % 3, (a + 2) % 3);
        // Seen along that axis it is a flat triangle: over which columns of blocks does it lie? An edge is moved out by as much as a column reaches towards it.
        let turn = if (q[1][u] - q[0][u]) * (q[2][v] - q[0][v]) - (q[1][v] - q[0][v]) * (q[2][u] - q[0][u]) < 0.0 { -1.0 } else { 1.0 };
        let edges = [0, 1, 2].map(|i| {
            let (s, t) = (q[i], q[(i + 1) % 3]);
            let (eu, ev) = ((s[v] - t[v]) * turn, (t[u] - s[u]) * turn);
            (eu, ev, -(eu * s[u] + ev * s[v]) + eu.max(0.0) + ev.max(0.0))
        });
        let (du, dv) = (-n[u] / n[a], -n[v] / n[a]);
        let reach = (du.abs() + dv.abs()) * 0.5;
        // So much of it there is in a column it covers.
        let column = (twice * 0.5).min(1.0 / n[a].abs()) * 64.0;
        for iv in low[v]..=high[v] {
            for iu in low[u]..=high[u] {
                let (fu, fv) = (iu as f32, iv as f32);
                if edges.iter().any(|(eu, ev, e)| eu * fu + ev * fv + e < 0.0) {
                    continue;
                }
                let mid = q[0][a] + (fu + 0.5 - q[0][u]) * du + (fv + 0.5 - q[0][v]) * dv;
                let from = ((mid - reach).floor() as i32).max(low[a]);
                let to = ((mid + reach).floor() as i32).min(high[a]);
                let much = (column / (to - from + 1).max(1) as f32).clamp(1.0, MOST) as u32;
                for ia in from..=to {
                    let mut b = [0; 3];
                    b[a] = ia;
                    b[u] = iu;
                    b[v] = iv;
                    self.fill(b, paint, n, side, much, how);
                }
            }
        }
    }

    /// Everything that has been laid so far, in as little room as it can be.
    pub fn settle(&self) -> Settled {
        let mut order: Vec<u32> = (0..self.whose.len() as u32).collect();
        order.sort_unstable_by_key(|&i| self.whose[i as usize]);
        let mut sums: Vec<u32> = (0..self.sums.len() as u32).filter(|&i| self.sums[i as usize].key != NOBODY).collect();
        sums.sort_unstable_by_key(|&i| self.sums[i as usize].key >> 10);
        let mut sums = sums.iter().map(|&i| &self.sums[i as usize]).peekable();
        let mut out = Settled::new(self.room, [order.len(), 0, 0]);
        for (i, &k) in order.iter().enumerate() {
            let (square, thing, full) = (self.whose[k as usize], self.thing[k as usize], self.full[k as usize]);
            let fine = thing && self.fine[k as usize];
            let piece = |metre: u32| (if fine { metre } else { metre & WIDE }) as usize;
            // All of this square, by its pieces and the sides they look to: its things, and its land, of which there is only one for two metres.
            let mut all = [[[Sum::default(); 6]; 64]; 2];
            while let Some(s) = sums.next_if(|s| s.key >> 10 == square) {
                let (metre, land) = (s.key >> 3 & 63, usize::from(s.key & LAND != 0));
                all[land][metre as usize][(s.key & 7) as usize] = *s;
            }
            let some = Square::metres(&full);
            let has = (0..64).filter(|m| some >> m & 1 == 1).fold(0u64, |has, m| has | 1 << piece(m));
            out.squares[i] = Square { full, some, has, base: out.metres.len() as u32, at: square | if thing { THING } else { 0 } | if fine { 0 } else { COARSE } };
            for m in (0..64usize).filter(|m| has >> m & 1 == 1) {
                // What stands there; and the land under it, to the sides that nothing of it looks to.
                let sides = [0, 1, 2, 3, 4, 5].map(|side| if all[0][m][side].much > 0 { all[0][m][side] } else { all[1][m & WIDE as usize][side] });
                let most = sides.iter().map(|s| s.much).max().unwrap_or(0);
                let (mut list, first) = (0u32, out.ways.len() as u32);
                for (side, s) in sides.iter().enumerate().filter(|(_, s)| s.much > 0 && s.much * WEAK >= most) {
                    list |= 1 << side;
                    out.ways.push(way_in(s.way.map(|v| v as f32)));
                    out.paints.push(paint_in(s.paint.map(|v| v as f32 / s.much as f32 / 1023.0)));
                }
                out.metres.push(first << 6 | list);
            }
        }
        out
    }
}
/// The metre a piece of two begins with: of x, z and y only the upper bit.
const WIDE: u32 = 0b101010;

/// Which way, in sixteen bits: the side it looks to most, and by how much to each of the two others.
fn way_in(n: V3) -> u16 {
    let a = if n[1].abs() >= n[0].abs() && n[1].abs() >= n[2].abs() { 1 } else if n[0].abs() >= n[2].abs() { 0 } else { 2 };
    let most = n[a].abs().max(1e-20);
    let of = |v: f32| ((v / most * 31.0).round() + 31.0) as u16;
    (a as u16 * 2 + u16::from(n[a] < 0.0)) << 12 | of(n[(a + 1) % 3]) << 6 | of(n[(a + 2) % 3])
}
/// The same as a direction; how long it is, is anything from 1 to 1.8.
fn way_out(v: u16) -> V3 {
    let (side, mut n) = ((v >> 12) as usize, [0.0; 3]);
    n[side / 2] = if side & 1 == 1 { -1.0 } else { 1.0 };
    n[(side / 2 + 1) % 3] = ((v >> 6 & 63) as f32 - 31.0) / 31.0;
    n[(side / 2 + 2) % 3] = ((v & 63) as f32 - 31.0) / 31.0;
    n
}
/// Paint as light in sixteen bits: its root, five, six and five of them.
fn paint_in(c: V3) -> u16 {
    let of = |v: f32, most: f32| (v.clamp(0.0, 1.0).sqrt() * most).round() as u16;
    of(c[0], 31.0) << 11 | of(c[1], 63.0) << 5 | of(c[2], 31.0)
}
fn paint_out(v: u16) -> V3 {
    [(v >> 11) as f32 / 31.0, (v >> 5 & 63) as f32 / 63.0, (v & 31) as f32 / 31.0].map(|v| v * v)
}

/// A square that is not empty. All of it lies side by side: a ray that waits for one part of it has the others too.
#[repr(C)]
#[derive(Clone, Copy, Default)]
struct Square {
    /// Its blocks: eight layers, in each a row along x for each z. And which of its 64 metres have one (a bit for x, z and y, two each).
    full: [u64; SIDE],
    some: u64,
    /// Which of its pieces have something in them, and where those begin in `metres`.
    has: u64,
    base: u32,
    /// By its number in the room where it is; and in the two highest bits whether anything but land is in it (THING), and whether its pieces are of two metres and not of one (COARSE).
    at: u32,
}
impl Square {
    fn metres(full: &[u64; SIDE]) -> u64 {
        (0..64).filter(|m| (0..2).any(|y| full[m / 16 * 2 + y] >> ((m / 4 % 4 * SIDE + m % 4) * 2) & 0x303 != 0)).fold(0, |all, m| all | 1 << m)
    }
}

/// All that is laid, as plain lists: so it goes from one memory into another.
pub struct Settled {
    pub room: Room,
    squares: Vec<Square>,
    /// For each piece that has something: its first patch, and in the last six bits to which sides there is one.
    metres: Vec<u32>,
    /// For each patch where it looks, and its paint.
    ways: Vec<u16>,
    paints: Vec<u16>,
}
impl Settled {
    /// Room for so many squares, pieces and patches.
    pub fn new(room: Room, [squares, metres, patches]: [usize; 3]) -> Self {
        Self { room, squares: vec![Square::default(); squares], metres: vec![0; metres], ways: vec![0; patches], paints: vec![0; patches] }
    }
    pub fn many(&self) -> [usize; 3] {
        [self.squares.len(), self.metres.len(), self.ways.len()]
    }
    /// Where its lists lie, and how many bytes each of them has.
    pub fn lists(&mut self) -> [(*mut u8, usize); 4] {
        fn of<T>(v: &mut [T]) -> (*mut u8, usize) {
            (v.as_mut_ptr().cast(), size_of_val(v))
        }
        [of(&mut self.squares), of(&mut self.metres), of(&mut self.ways), of(&mut self.paints)]
    }
}

/// What a ray meets.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Met {
    /// Nothing: it has left the map.
    Sky,
    /// Something from behind, where nobody is to look (and which patch it is, or the last number there is).
    Back(u32),
    /// The front of something.
    Front(Patch),
}
/// What lies in one piece and faces one way: which it is, the middle of its piece (metres from the low corner), and how far that reaches to each side.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Patch {
    pub id: u32,
    pub mid: V3,
    pub half: f32,
}

pub struct World {
    pub is: Settled,
    top: Vec<u16>,
}

impl World {
    /// None: there is more in it than there are numbers for.
    pub fn of(is: Settled) -> Option<Self> {
        if is.squares.len() > (u16::MAX - EMPTY) as usize { return None }
        let mut top = vec![EMPTY - 1; is.room.squares()];
        for (k, s) in is.squares.iter().enumerate() { top[(s.at & PLACE) as usize] = EMPTY + k as u16 }
        Some(Self { is, top }.measured())
    }

    /// Writes into each empty square how far it is to the nearest one that is not, so that a ray goes all of that in one step. Outside of the box that has all of them it is how far that is: nearer than that there is nothing.
    fn measured(mut self) -> Self {
        let room = self.is.room;
        let [nx, ny, nz] = room.n.map(|v| v as i32);
        let (mut low, mut high) = ([i32::MAX; 3], [-1i32; 3]);
        for s in &self.is.squares {
            let c = room.place((s.at & PLACE) as usize);
            for a in 0..3 { (low[a], high[a]) = (low[a].min(c[a] as i32), high[a].max(c[a] as i32)) }
        }
        if high[0] < 0 { return self }
        let off = |v: i32, a: usize| (low[a] - v).max(v - high[a]).max(0);
        for y in 0..ny { for z in 0..nz { for x in 0..nx {
            let v = &mut self.top[((y * nz + z) * nx + x) as usize];
            let out = off(x, 0).max(off(y, 1)).max(off(z, 2));
            if *v < EMPTY && out > 0 { *v = (out as u16).min(EMPTY - 1) }
        } } }
        let near = |top: &[u16], x: i32, y: i32, z: i32| -> u16 {
            // Past the end of the map nothing stands in the way.
            if x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz { return EMPTY - 1 }
            let v = top[((y * nz + z) * nx + x) as usize];
            if v >= EMPTY { 0 } else { v }
        };
        for back in [false, true] {
            let k = if back { 1 } else { -1 };
            let along = |a: usize| (0..=high[a] - low[a]).map(move |i| if back { high[a] - i } else { low[a] + i });
            for y in along(1) { for z in along(2) { for x in along(0) {
                let i = ((y * nz + z) * nx + x) as usize;
                if self.top[i] >= EMPTY { continue }
                let mut least = near(&self.top, x, y, z).min(near(&self.top, x + k, y, z) + 1);
                for dx in -1..=1 {
                    least = least.min(near(&self.top, x + dx, y, z + k) + 1);
                    for dz in -1..=1 { least = least.min(near(&self.top, x + dx, y + k, z + dz) + 1) }
                }
                self.top[i] = least.min(EMPTY - 1);
            } } }
        }
        self
    }

    /// Whether there is a block at that point (metres from the low corner).
    pub fn full(&self, p: V3) -> bool {
        let b = p.map(|v| (v * FINE).floor() as i32);
        if (0..3).any(|a| b[a] < 0 || b[a] >= (self.is.room.n[a] * SIDE) as i32) { return false }
        let b = b.map(|v| v as usize);
        let k = self.top[self.is.room.index(b.map(|v| v / SIDE))];
        k >= EMPTY && self.is.squares[(k - EMPTY) as usize].full[b[1] % SIDE] >> (b[2] % SIDE * SIDE + b[0] % SIDE) & 1 == 1
    }

    /// The first thing in the way of one ray (`all_meet`).
    pub fn meets(&self, o: V3, d: V3) -> Met {
        let mut met = Met::Sky;
        self.all_meet(1, |_| (o, d), |_, m| met = m);
        met
    }

    /// The first thing in the way of each of `many` rays: `ray` says from where (metres from the low corner) and which way (1 long), `met` is told in whatever order they are done. Whoever begins in the middle of something gets out of that first,
    /// as far as a wall is thick.
    ///
    /// All the time this crate takes is spent here. A ray is one long chain of sums in which each waits for the last, so four of them go side by side (every `for` over LANES is one instruction), and where one has done the next takes its
    /// place: that is three times as fast as one after the other. A step goes from the block it is in over all that is empty round it, and counts blocks: a ray that all but runs along a border would creep over it else.
    pub fn all_meet(&self, many: usize, ray: impl Fn(usize) -> (V3, V3), mut met: impl FnMut(usize, Met)) {
        const GETS_OUT: f32 = 0.9 * FINE;
        const WIDE: i32 = SIDE as i32;
        let whole = self.is.room.n.map(|v| v as i32 * WIDE);
        let [nx, _, nz] = self.is.room.n;
        // Of each lane: whose ray it is; from where, which way, one over that, and whether up; in which block it is, how far it has come, whether it has got out.
        let mut whose = [usize::MAX; LANES];
        let (mut o, mut d, mut inv, mut up) = ([[0.0f32; LANES]; 3], [[0.0f32; LANES]; 3], [[0.0f32; LANES]; 3], [[0i32; LANES]; 3]);
        let (mut b, mut t, mut free) = ([[0i32; LANES]; 3], [0.0f32; LANES], [false; LANES]);
        // And the empty box round it: its lowest block, and how wide it is.
        let (mut low, mut wide) = ([[0i32; LANES]; 3], [1i32; LANES]);
        let (mut next, mut works) = (0, 0);
        loop {
            for i in 0..LANES {
                loop {
                    if whose[i] == usize::MAX {
                        if next == many { break }
                        let (from, way) = ray(next);
                        for a in 0..3 {
                            let v = if way[a].abs() < 1e-7 { 1e-7 } else { way[a] };
                            (o[a][i], d[a][i], inv[a][i], up[a][i]) = (from[a] * FINE, v, 1.0 / v, i32::from(v > 0.0));
                            b[a][i] = o[a][i].floor() as i32;
                        }
                        (whose[i], t[i], free[i]) = (next, 0.0, false);
                        next += 1;
                        works += 1;
                    }
                    let [x, y, z] = [b[0][i], b[1][i], b[2][i]];
                    let done = if (x as u32 >= whole[0] as u32) | (y as u32 >= whole[1] as u32) | (z as u32 >= whole[2] as u32) {
                        Met::Sky
                    } else {
                        let c = [x / WIDE, y / WIDE, z / WIDE];
                        let k = self.top[(c[1] as usize * nz + c[2] as usize) * nx + c[0] as usize];
                        if k < EMPTY {
                            let round = k as i32 - 1;
                            for a in 0..3 { low[a][i] = (c[a] - round) * WIDE }
                            (wide[i], free[i]) = ((2 * round + 1) * WIDE, true);
                            break;
                        }
                        let square = &self.is.squares[(k - EMPTY) as usize];
                        let (sx, sy, sz) = (x % WIDE, y % WIDE, z % WIDE);
                        if square.some >> (sy / 2 * 16 + sz / 2 * 4 + sx / 2) & 1 == 0 {
                            for a in 0..3 { low[a][i] = b[a][i] & !1 }
                            (wide[i], free[i]) = (2, true);
                            break;
                        }
                        let full = square.full[sy as usize] >> (sz * WIDE + sx) & 1 == 1;
                        if !full || !(free[i] || t[i] > GETS_OUT) {
                            for a in 0..3 { low[a][i] = b[a][i] }
                            (wide[i], free[i]) = (1, free[i] || !full);
                            break;
                        }
                        self.met(square, c, [sx, sy, sz], [d[0][i], d[1][i], d[2][i]])
                    };
                    met(whose[i], done);
                    whose[i] = usize::MAX;
                    works -= 1;
                }
            }
            if works == 0 { return }
            // All of them over their boxes: out of it on the side that comes first, and on the others wherever it is by then.
            let mut out = [[0.0f32; LANES]; 3];
            for a in 0..3 { for i in 0..LANES { out[a][i] = ((low[a][i] + up[a][i] * wide[i]) as f32 - o[a][i]) * inv[a][i] } }
            let mut least = [0.0f32; LANES];
            for i in 0..LANES { least[i] = if out[0][i] < out[1][i] { out[0][i] } else { out[1][i] } }
            for i in 0..LANES { least[i] = if out[2][i] < least[i] { out[2][i] } else { least[i] } }
            for i in 0..LANES { t[i] = if least[i] > t[i] { least[i] } else { t[i] } }
            for a in 0..3 {
                for i in 0..LANES {
                    // SAFETY: it lies in the box, or a hair beside it: no number here is larger than the map.
                    let at = unsafe { (o[a][i] + d[a][i] * t[i]).to_int_unchecked::<i32>() };
                    let high = low[a][i] + wide[i] - 1;
                    let at = if at < low[a][i] { low[a][i] } else { at };
                    let at = if at > high { high } else { at };
                    b[a][i] = if out[a][i] == least[i] { low[a][i] - 1 + up[a][i] * (wide[i] + 1) } else { at };
                }
            }
        }
    }

    /// Which of the things in that piece looks most towards where the ray comes from.
    fn met(&self, square: &Square, c: [i32; 3], b: [i32; 3], d: V3) -> Met {
        // Blocks in a piece of it.
        let wide = if square.at & COARSE != 0 { 4 } else { 2 };
        let m = b.map(|v| v / wide * (wide / 2));
        let bit = m[1] * 16 + m[2] * 4 + m[0];
        if square.has >> bit & 1 == 0 { return Met::Back(u32::MAX) }
        let entry = self.is.metres[(square.base + (square.has & ((1u64 << bit) - 1)).count_ones()) as usize];
        let (mut best, mut least) = (0, f32::INFINITY);
        for id in entry >> 6..(entry >> 6) + (entry & 63).count_ones() {
            let towards = dot(way_out(self.is.ways[id as usize]), d);
            if towards < least { (best, least) = (id, towards) }
        }
        // (What just looks away is no back: a stone has more sides than one piece of it knows.)
        if least > 0.3 { return Met::Back(best) }
        let half = wide as f32 / 4.0;
        Met::Front(Patch { id: best, mid: [0, 1, 2].map(|a| c[a] as f32 * SQUARE + m[a] as f32 + half), half })
    }

    /// Whatever one sees from where he rides is a front. Some shapes were made the wrong way round, and the painter never minded: what shows `eyes` (metres of the map) more often its back than its front is turned.
    pub fn turned(&mut self, eyes: &[V3]) {
        // Whoever stands in a room has all of its walls near, and nobody else sees them: he looks longer.
        let (few, many) = (round(250), round(6000));
        let mut shows = vec![0i16; self.patches()];
        for (i, eye) in eyes.iter().enumerate() {
            let p = add(*eye, self.is.room.low, -1.0);
            if self.full(p) { continue }
            let (s, c) = (i as f32 * 2.4).sin_cos();
            let mut sky = 0;
            for looks in [&few, &many] {
                let way = |d: V3| [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c];
                self.all_meet(looks.len(), |i| (p, way(looks[i])), |_, m| match m {
                    Met::Front(q) => shows[q.id as usize] = shows[q.id as usize].saturating_add(1),
                    Met::Back(id) if id != u32::MAX => shows[id as usize] = shows[id as usize].saturating_sub(1),
                    Met::Back(_) => {}
                    Met::Sky => sky += 1,
                });
                if sky * 10 > few.len() { break }
            }
        }
        // Whatever nobody has seen goes by its neighbours that look the same way: most of them are of the same shape.
        for _ in 0..2 {
            let mut more = vec![];
            for (k, square) in self.is.squares.iter().enumerate().filter(|(_, s)| s.at & COARSE == 0) {
                let c = self.is.room.place((square.at & PLACE) as usize);
                for m in (0..64).filter(|m| square.has >> m & 1 == 1) {
                    let at = [c[0] as i32 * 4 + m % 4, c[1] as i32 * 4 + m / 16, c[2] as i32 * 4 + m / 4 % 4];
                    for id in self.list(k, m as u32) {
                        if shows[id as usize] != 0 { continue }
                        let (way, mut sum) = (self.way(id), 0);
                        for i in 0..6 {
                            let mut beside = at;
                            beside[i / 2] += if i % 2 == 0 { 1 } else { -1 };
                            let c = beside.map(|v| v >> 2);
                            if self.empty(c) { continue }
                            let other = (self.top[self.is.room.index(c.map(|v| v as usize))] - EMPTY) as usize;
                            let m = (beside[1] & 3) * 16 + (beside[2] & 3) * 4 + (beside[0] & 3);
                            if self.is.squares[other].at & COARSE != 0 || self.is.squares[other].has >> m & 1 == 0 { continue }
                            for id in self.list(other, m as u32) { if dot(self.way(id), way) > 0.75 { sum += shows[id as usize].signum() } }
                        }
                        if sum != 0 { more.push((id, sum)) }
                    }
                }
            }
            for (id, sum) in more { shows[id as usize] = sum }
        }
        for (way, shows) in self.is.ways.iter_mut().zip(shows) {
            if shows < 0 { *way = (*way & 0xF000 ^ 0x1000) | (62 - (*way >> 6 & 63)) << 6 | (62 - (*way & 63)) }
        }
    }
    /// The patches in one piece of a square.
    fn list(&self, square: usize, bit: u32) -> std::ops::Range<u32> {
        let square = &self.is.squares[square];
        let entry = self.is.metres[(square.base + (square.has & ((1u64 << bit) - 1)).count_ones()) as usize];
        entry >> 6..(entry >> 6) + (entry & 63).count_ones()
    }

    pub fn patches(&self) -> usize {
        self.is.ways.len()
    }
    /// Which way it looks.
    pub fn way(&self, patch: u32) -> V3 {
        unit(way_out(self.is.ways[patch as usize]))
    }
    /// How much of the light it throws back.
    pub fn paint(&self, patch: u32) -> V3 {
        paint_out(self.is.paints[patch as usize])
    }
    /// Every square that is not empty: where it is, and whether anything but land is in it.
    pub fn squares(&self) -> impl Iterator<Item = ([i32; 3], bool)> {
        self.is.squares.iter().map(|s| (self.is.room.place((s.at & PLACE) as usize).map(|v| v as i32), s.at & THING != 0))
    }
    /// Whether nothing lies in a square (or it is not in the room).
    pub fn empty(&self, c: [i32; 3]) -> bool {
        (0..3).any(|a| c[a] < 0 || c[a] >= self.is.room.n[a] as i32) || self.top[self.is.room.index(c.map(|v| v as usize))] < EMPTY
    }
    /// Whether anything lies in metre (x, y, z) of a square.
    pub fn has(&self, square: [i32; 3], m: [usize; 3]) -> bool {
        let k = self.top[self.is.room.index(square.map(|v| v as usize))];
        k >= EMPTY && self.is.squares[(k - EMPTY) as usize].some >> (m[1] * 16 + m[2] * 4 + m[0]) & 1 == 1
    }
}
const THING: u32 = 1 << 31;
const COARSE: u32 = 1 << 30;
const PLACE: u32 = COARSE - 1;

#[cfg(test)]
pub mod tests {
    use super::*;

    pub const GROUND: How = How { thing: false, much: 1.0, through: false };
    pub const SOME: How = How { thing: true, much: 1.0, through: false };
    /// Four corners, seen from the side from which they go round to the left.
    pub fn quad(s: &mut Laying, [a, b, c, d]: [V3; 4], paint: V3, how: How) {
        s.triangle([a, b, c], paint, how);
        s.triangle([a, c, d], paint, how);
    }
    /// A box that one looks at from outside (or, `inside`, a room one stands in).
    pub fn cube(s: &mut Laying, l: V3, h: V3, paint: V3, inside: bool) {
        let p = |i: usize| [if i & 1 == 0 { l[0] } else { h[0] }, if i & 2 == 0 { l[1] } else { h[1] }, if i & 4 == 0 { l[2] } else { h[2] }];
        for f in [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]] {
            let mut q = f.map(p);
            if inside { q.reverse() }
            quad(s, q, paint, SOME);
        }
    }
    pub fn settled(s: &Laying) -> World {
        World::of(s.settle()).unwrap()
    }
    #[test]
    fn land_under_a_thing_is_still_there_whichever_of_them_was_laid_first() {
        for first in [true, false] {
            let mut s = room();
            let land = |s: &mut Laying| quad(s, [[-16.0, 0.3, -16.0], [-16.0, 0.3, 16.0], [16.0, 0.3, 16.0], [16.0, 0.3, -16.0]], [0.1, 0.5, 0.1], GROUND);
            if first { land(&mut s) }
            cube(&mut s, [0.0, 0.0, 0.0], [1.5, 3.0, 1.5], [0.6, 0.1, 0.1], false);
            if !first { land(&mut s) }
            let w = settled(&s);
            for (x, z, green) in [(-9.0, 3.0, true), (-0.6, 0.7, true), (2.4, 2.2, true), (0.7, 0.7, false)] {
                let Met::Front(p) = meets(&w, [x, 7.0, z], [x, 0.0, z]) else { panic!("there is ground at {x} {z}") };
                assert_eq!(w.paint(p.id)[1] > w.paint(p.id)[0], green, "{x} {z}, land first: {first}");
            }
        }
    }

    fn room() -> Laying {
        Laying::new(Room { low: [-16.0, -8.0, -16.0], n: [8, 6, 8] })
    }
    /// From a point of the map.
    fn meets(w: &World, from: V3, to: V3) -> Met {
        w.meets(add(from, w.is.room.low, -1.0), unit(add(to, from, -1.0)))
    }

    #[test]
    fn a_ray_meets_the_first_thing_in_its_way_and_from_the_side_it_comes_from() {
        let mut s = room();
        cube(&mut s, [2.0, 0.0, -3.0], [2.4, 6.0, 3.0], [0.5, 0.25, 0.1], false);
        let w = settled(&s);
        for (from, to, way) in [([-9.0, 2.2, 0.3], [9.0, 2.3, 0.1], -1.0), ([11.0, 2.2, 0.3], [-9.0, 2.3, 0.1], 1.0)] {
            let Met::Front(Patch { id, mid, half }) = meets(&w, from, to) else { panic!("it is in the way") };
            assert!((w.way(id)[0] - way).abs() < 0.02, "{:?}", w.way(id));
            assert_eq!((mid, half), ([18.5, 10.5, 16.5], 0.5));
            assert!((w.paint(id)[1] - 0.25).abs() < 0.02);
        }
        assert_eq!(meets(&w, [-9.0, 2.0, 5.0], [9.0, 2.0, 5.0]), Met::Sky);
        assert_eq!(meets(&w, [-9.0, 7.0, 0.0], [9.0, 7.0, 0.0]), Met::Sky);
    }

    #[test]
    fn a_closed_room_lets_no_ray_out_however_thin_and_crooked_its_walls_are() {
        for turn in [0.0f32, 0.3, 0.7] {
            let mut s = room();
            let (sin, cos) = turn.sin_cos();
            let at = |x: f32, y: f32, z: f32| [x * cos - z * sin, y + 0.2 * x, x * sin + z * cos];
            let p = |i: usize| at(if i & 1 == 0 { -5.0 } else { 6.0 }, if i & 2 == 0 { -2.0 } else { 5.0 }, if i & 4 == 0 { -4.0 } else { 4.5 });
            for f in [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]] {
                let mut q = f.map(p);
                q.reverse();
                quad(&mut s, q, [0.5; 3], SOME);
            }
            let w = settled(&s);
            for i in 0..20_000u32 {
                let of = |k: u32| (dice(i, k, 7) >> 8) as f32 / (1 << 24) as f32 * 2.0 - 1.0;
                let way = [of(1), of(2), of(3)];
                if dot(way, way) < 0.01 { continue }
                let from = at(of(4) * 3.0, 1.0 + of(5), of(6) * 2.0);
                assert!(matches!(w.meets(add(from, w.is.room.low, -1.0), unit(way)), Met::Front(_)), "{i}: from {from:?} along {way:?}");
            }
        }
    }

    #[test]
    fn a_room_that_was_made_inside_out_is_turned_by_whoever_stands_in_it() {
        let mut s = room();
        cube(&mut s, [-6.0, -2.0, -6.0], [6.0, 5.0, 6.0], [0.5; 3], false);
        let mut w = settled(&s);
        let looks = crate::light::round(3000);
        let backs = |w: &World| looks.iter().filter(|d| matches!(w.meets(add([0.3, 1.0, 0.2], w.is.room.low, -1.0), **d), Met::Back(_))).count();
        assert!(backs(&w) > looks.len() * 9 / 10);
        w.turned(&[[0.3, 1.0, 0.2], [2.0, 2.0, -3.0]]);
        assert!(backs(&w) < looks.len() / 50, "{}", backs(&w));
    }

    #[test]
    fn what_is_laid_in_another_order_is_the_same_world() {
        let all: Vec<[V3; 3]> = (0..400u32).map(|i| [0, 1, 2].map(|k| [0, 1, 2].map(|a| (dice(i, k, a) >> 8) as f32 / (1 << 24) as f32 * 14.0 - 7.0))).collect();
        let (mut s, mut t) = (room(), room());
        for p in &all { s.triangle(*p, [0.3, 0.2, 0.7], SOME) }
        for p in all.iter().rev() { t.triangle(*p, [0.3, 0.2, 0.7], SOME) }
        let bytes = |s: &Laying| s.settle().lists().map(|(at, n)| unsafe { std::slice::from_raw_parts(at, n) }.to_vec());
        assert!(bytes(&s) == bytes(&t));
    }

    #[test]
    fn where_nobody_comes_near_the_same_things_are_there_in_larger_pieces() {
        let (mut s, mut far) = (room(), room().with(vec![], Some(Seen::new(&[[90.0; 3]], 16.0))));
        for s in [&mut s, &mut far] { cube(s, [2.0, 0.0, -3.0], [2.4, 6.0, 3.0], [0.5, 0.25, 0.1], false) }
        let (fine, coarse) = (settled(&s), World::of(far.settle()).unwrap());
        assert!(coarse.patches() * 2 < fine.patches(), "{} {}", coarse.patches(), fine.patches());
        for w in [&fine, &coarse] { for (from, way) in [(-9.0, -1.0), (11.0, 1.0)] {
            let Met::Front(p) = meets(w, [from, 2.2, 0.3], [2.2, 2.3, 0.1]) else { panic!("it is in the way") };
            assert!((w.way(p.id)[0] - way).abs() < 0.02 && (w.paint(p.id)[1] - 0.25).abs() < 0.02);
        } }
    }

    #[test]
    fn a_gap_between_boards_goes_through_the_whole_wall() {
        let mut s = room().with(vec![([-20.0; 3], [20.0; 3], 0.8)], None);
        cube(&mut s, [2.0, -4.0, -12.0], [3.2, 10.0, 12.0], [0.5; 3], false);
        let w = settled(&s);
        let of = |i: u32, k: u32| (dice(i, k, 3) >> 8) as f32 / (1 << 24) as f32 - 0.5;
        let through = (0..4000).filter(|&i| meets(&w, [-9.0, of(i, 1) * 9.0 + 3.0, of(i, 2) * 20.0], [9.0, of(i, 1) * 9.0 + 3.0, of(i, 2) * 20.0]) == Met::Sky).count() as f32 / 4000.0;
        assert!((through - 0.2).abs() < 0.05, "{through}");
    }

    #[test]
    fn of_leaves_there_are_only_some_blocks() {
        let mut s = room();
        quad(&mut s, [[-15.0, 6.0, -15.0], [-15.0, 6.0, 15.0], [15.0, 6.0, 15.0], [15.0, 6.0, -15.0]], [0.1, 0.3, 0.05], How { thing: true, much: 0.3, through: false });
        let w = settled(&s);
        let through = (0..4000u32).filter(|&i| {
            let of = |k: u32| (dice(i, k, 3) >> 8) as f32 / (1 << 24) as f32 * 24.0 - 12.0;
            meets(&w, [of(1), 0.0, of(2)], [of(1), 9.0, of(2) + 0.01]) == Met::Sky
        });
        let part = through.count() as f32 / 4000.0;
        assert!((part - 0.7).abs() < 0.05, "{part}");
    }
}
