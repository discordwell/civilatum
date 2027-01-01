//! The finished game's hard number work. What it gets and gives are plain arrays in its own memory; it knows nothing of the page, of pictures or of time, and the
//! same numbers in are the same numbers out on every machine. Who calls what: `../index.ts`.

mod blocks;
mod light;
mod points;

use std::alloc::{Layout, alloc, dealloc};
use std::slice::{from_raw_parts, from_raw_parts_mut};

use blocks::{How, Laying, Room, Settled, V3, World, lin};
use light::{Light, Lit};
use points::{Asks, BYTES, Brick, Plan, Seen, Wish};

/// Sixteen, so that four numbers at once (simd128) may begin anywhere in it.
fn room(bytes: usize) -> Layout {
    Layout::from_size_align(bytes.max(16), 16).expect("as much as there is room for")
}

/// Room for so many bytes, for what is brought here. What lies in it is anything, until it is written.
#[unsafe(no_mangle)]
pub extern "C" fn take(bytes: usize) -> *mut u8 {
    // SAFETY: never for nothing: `room` asks for sixteen bytes at least.
    unsafe { alloc(room(bytes)) }
}

/// And back again.
///
/// # Safety
/// `at` came from `take` with the same number of bytes, and nobody reads it any more.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn give(at: *mut u8, bytes: usize) {
    unsafe { dealloc(at, room(bytes)) }
}

/// Numbers to a triangle: its three corners, and in one the paint as somebody mixes it (a byte each for red, green and blue) and how much of it there is, 255 all. Its corners go round to the left for whoever sees its front.
const TRIANGLE: usize = 10;

/// The laying begins. `room`: the lowest corner in metres, and how many squares of four metres along x, y and z. `gaps`: seven numbers for each box of the map in which things have gaps too narrow for a block, and how much of them is there. `eyes`: where he may be, three numbers for each: only near those things are laid by the metre.
///
/// # Safety
/// All of that is there.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn begin(room: *const f32, gaps: *const f32, many: usize, eyes: *const f32, seen: usize) -> *mut Laying {
    let (r, gaps) = unsafe { (from_raw_parts(room, 6), from_raw_parts(gaps, many * 7)) };
    let room = Room { low: [r[0], r[1], r[2]], n: [r[3] as usize, r[4] as usize, r[5] as usize] };
    Box::into_raw(Box::new(Laying::new(room).with(gaps.chunks_exact(7).map(|g| ([g[0], g[1], g[2]], [g[3], g[4], g[5]], g[6])).collect(), Some(Seen::new(&unsafe { points(eyes, seen) }, FINELY)))))
}

/// Triangles, `floats` numbers; once for each of `many` frames of fifteen numbers (where, its three axes, its tint), or as they are, if there is none.
///
/// # Safety
/// All of that is there, and `to` is from `begin`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn lay(to: *mut Laying, triangles: *const f32, floats: usize, frames: *const f32, many: usize) {
    let (to, d, frames) = unsafe { (&mut *to, from_raw_parts(triangles, floats), from_raw_parts(frames, many * 15)) };
    for t in d.chunks_exact(TRIANGLE) {
        let p = [0, 1, 2].map(|k| [t[k * 3], t[k * 3 + 1], t[k * 3 + 2]]);
        let paint = t[9].to_bits();
        let c = [0, 8, 16].map(|s| lin((paint >> s & 255) as f32 / 255.0));
        let how = How { thing: true, much: (paint >> 24) as f32 / 255.0, through: false };
        if many == 0 { to.triangle(p, c, how) }
        for f in frames.chunks_exact(15) {
            let q = p.map(|v| [0, 1, 2].map(|a| f[a] + v[0] * f[3 + a] + v[1] * f[6 + a] + v[2] * f[9 + a]));
            // A frame may be a mirror.
            let turns = f[3] * (f[7] * f[11] - f[8] * f[10]) - f[4] * (f[6] * f[11] - f[8] * f[9]) + f[5] * (f[6] * f[10] - f[7] * f[9]);
            to.triangle(if turns < 0.0 { [q[0], q[2], q[1]] } else { q }, [0, 1, 2].map(|a| c[a] * lin(f[12 + a])), how);
        }
    }
}

/// The land: `side` by `side` heights, `cell` metres apart, the first at (-half, -half); where there is none it is no number. `tint`: three numbers for each point. Only from metre `x0`, `z0` to `x1`, `z1` of the map.
///
/// # Safety
/// All of that is there, and `to` is from `begin`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn land(to: *mut Laying, heights: *const f32, tint: *const f32, side: usize, cell: f32, half: f32, x0: f32, z0: f32, x1: f32, z1: f32) {
    let (to, y, tint) = unsafe { (&mut *to, from_raw_parts(heights, side * side), from_raw_parts(tint, side * side * 3)) };
    let from = |v: f32| (((v + half) / cell).floor().max(0.0) as usize).min(side - 1);
    for j in from(z0)..from(z1) {
        for i in from(x0)..from(x1) {
            let k = [j * side + i, j * side + i + 1, (j + 1) * side + i, (j + 1) * side + i + 1];
            if k.iter().any(|&k| y[k].is_nan()) { continue }
            let p = |n: usize| [(i + n % 2) as f32 * cell - half, y[k[n]], (j + n / 2) as f32 * cell - half];
            // Half as colourful as it is painted: a meadow is stalks and ears and shade as well, and a milk can beside it had been green.
            let c = [0, 1, 2].map(|a| k.iter().map(|&k| lin(tint[k * 3 + a])).sum::<f32>() / 4.0);
            let grey = c[0] * 0.25 + c[1] * 0.65 + c[2] * 0.1;
            let c = c.map(|v| (v + grey) * 0.5);
            let how = How { thing: false, much: 1.0, through: false };
            to.triangle([p(0), p(3), p(1)], c, how);
            to.triangle([p(0), p(2), p(3)], c, how);
        }
    }
}

/// Numbers that are given away: where they lie and how many there are. `done` takes them back.
#[repr(C)]
pub struct Given {
    at: *mut u32,
    many: usize,
}
fn gives(v: Vec<u32>) -> *mut Given {
    let v = Box::leak(v.into_boxed_slice());
    Box::into_raw(Box::new(Given { at: v.as_mut_ptr(), many: v.len() }))
}
/// # Safety
/// `it` was given away here, and nobody reads it any more.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn done(it: *mut Given) {
    unsafe {
        let it = Box::from_raw(it);
        drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(it.at, it.many)));
    }
}

/// All that has been laid so far, with its fronts to whoever rides there: `eyes`, three numbers for each. Nothing (0) if it is more than there are numbers for. One may go on laying.
///
/// # Safety
/// `it` is from `begin`, and the eyes are there.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn settle(it: *const Laying, eyes: *const f32, many: usize) -> *mut Settled {
    let Some(mut world) = World::of(unsafe { &*it }.settle()) else { return std::ptr::null_mut() };
    world.turned(&unsafe { points(eyes, many) });
    Box::into_raw(Box::new(world.is))
}
/// Within so many metres of somebody's eyes things are laid by the metre.
const FINELY: f32 = 16.0;
unsafe fn points(at: *const f32, many: usize) -> Vec<V3> {
    unsafe { from_raw_parts(at, many * 3) }.chunks_exact(3).map(|p| [p[0], p[1], p[2]]).collect()
}
/// Room for what somebody else has settled. `room` as for `begin`, and then how many squares, pieces and patches it has.
///
/// # Safety
/// `room` is nine numbers.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn blank(room: *const f32) -> *mut Settled {
    let r = unsafe { from_raw_parts(room, 9) };
    Box::into_raw(Box::new(Settled::new(Room { low: [r[0], r[1], r[2]], n: [r[3] as usize, r[4] as usize, r[5] as usize] }, [r[6] as usize, r[7] as usize, r[8] as usize])))
}
/// How many squares, pieces and patches it has; and then for each of its four lists where it lies, and how many bytes it has.
///
/// # Safety
/// `it` is from `settle` or `blank`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn lists(it: *mut Settled) -> *mut Given {
    let it = unsafe { &mut *it };
    gives(it.many().iter().map(|&v| v as u32).chain(it.lists().iter().flat_map(|&(at, bytes)| [at as usize as u32, bytes as u32])).collect())
}
/// # Safety
/// `it` is from `settle`, and nobody reads its lists any more.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn drop_settled(it: *mut Settled) {
    drop(unsafe { Box::from_raw(it) });
}

/// What somebody knows who works out light: the world, and where points are wanted in it.
pub struct Hand {
    lit: Lit,
    plan: Plan,
    /// For the page, until it has asked.
    told: (Vec<Brick>, Vec<u16>),
}
/// The world learnt. Nothing (0) if it is more than there are numbers for. `wishes`: seven numbers for each box of the map in which points are wanted farther apart or nearer together than elsewhere, `eyes`: where he may be (points.rs).
///
/// # Safety
/// `it` is from `settle` or `blank`, with its lists full; it is gone afterwards. The wishes and the eyes are there.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn learn(it: *mut Settled, wishes: *const f32, many: usize, eyes: *const f32, seen: usize) -> *mut Hand {
    let Some(world) = World::of(*unsafe { Box::from_raw(it) }) else { return std::ptr::null_mut() };
    let wishes: Vec<Wish> = unsafe { from_raw_parts(wishes, many * 7) }.chunks_exact(7).map(|w| Wish { low: [w[0], w[1], w[2]], high: [w[3], w[4], w[5]], size: w[6] as u32 }).collect();
    let (plan, bricks, whose) = Plan::of(&world, &wishes, &unsafe { points(eyes, seen) });
    Box::into_raw(Box::new(Hand { lit: Lit::new(world), plan, told: (bricks, whose) }))
}
/// # Safety
/// `it` is from `learn`, and nobody asks it any more.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn forget(it: *mut Hand) {
    drop(unsafe { Box::from_raw(it) });
}
/// How many bricks there are, each as one number (size, y, z, x: 2, 10, 10 and 10 bits), and then for each square of the room which brick counts there, two in a number. Once: it is not kept.
///
/// # Safety
/// `it` is from `learn`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn plan(it: *mut Hand) -> *mut Given {
    let (bricks, whose) = std::mem::take(&mut unsafe { &mut *it }.told);
    gives(std::iter::once(bricks.len() as u32).chain(bricks.iter().map(|b| b.packed())).chain(whose.chunks(2).map(|w| w[0] as u32 | (*w.get(1).unwrap_or(&0) as u32) << 16)).collect())
}
/// Bytes a brick takes.
#[unsafe(no_mangle)]
pub extern "C" fn brick() -> usize {
    BYTES
}
/// What the points of `many` bricks know under that light (twelve numbers, light.rs), into `out`, the bricks side by side along x. `fine`: how many rays, 1 as many as are good for a picture.
///
/// # Safety
/// All of that is there, and there is room for it.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn shine(it: *mut Hand, light: *const f32, which: *const u32, many: usize, fine: f32, out: *mut u8) {
    let (it, light, which, out) = unsafe { (&mut *it, from_raw_parts(light, 12), from_raw_parts(which, many), from_raw_parts_mut(out, many * BYTES)) };
    it.lit.shines(Light::of(light));
    let mut asks = Asks::new(&mut it.lit, &it.plan, fine);
    asks.bricks(&which.iter().map(|b| Brick::of(*b)).collect::<Vec<_>>(), out);
}
