//! What the blocks throw back: of the sun, of the sky, and of what other blocks have thrown at them. Worked out for a patch when somebody first asks for it, and then remembered as long as the light is the same one.
//! Whatever is asked in whatever order, the answer is the same: each is a number of the world and the light alone.
use crate::blocks::{Met, Patch, V3, World, add, dice, dot, unit};

/// The light of one hour. Colours are light as the painter counts it: what a white sheet throws back that looks straight at it.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Light {
    /// Towards the sun, or the moon; and what comes from it.
    pub sun: V3,
    pub glow: V3,
    /// What comes from the sky over the horizon, and what from the sea of clouds under it.
    pub shade: V3,
    pub below: V3,
}
impl Light {
    pub fn of(d: &[f32]) -> Self {
        let three = |i: usize| [d[i], d[i + 1], d[i + 2]];
        Self { sun: unit(three(0)), glow: three(3), shade: three(6), below: three(9) }
    }
    /// What one sees that way where nothing stands in between. Around the sun it is warmer, as `dome` has it (draw/shade.ts).
    pub fn sky(&self, d: V3) -> V3 {
        if d[1] < 0.0 { return self.below }
        let side = ((d[0] * self.sun[0] + d[2] * self.sun[2]) / ((d[0] * d[0] + d[2] * d[2]) * (self.sun[0].powi(2) + self.sun[2].powi(2))).sqrt().max(1e-4)).max(0.0) * (1.0 - d[1]);
        const WARM: V3 = [0.17, 0.13, 0.09];
        [0, 1, 2].map(|i| self.shade[i] + self.glow[i] * WARM[i] * side)
    }
}

/// So many directions all round, as evenly as can be.
pub fn round(many: usize) -> Vec<V3> {
    const GOLDEN: f32 = 2.399_963_2;
    (0..many)
        .map(|i| {
            let y = 1.0 - (2 * i + 1) as f32 / many as f32;
            let r = (1.0 - y * y).sqrt();
            let (s, c) = (i as f32 * GOLDEN).sin_cos();
            [r * c, y, r * s]
        })
        .collect()
}

/// Rays from a patch into the half of the world before it, for what its neighbours throw at it; and to the sun.
const GATHER: usize = 12;
const TO_SUN: usize = 4;
/// Of all that is thrown about near a patch this much at the most is thrown once more.
const AGAIN: f32 = 0.8;
const UNKNOWN: u16 = u16::MAX;

pub struct Lit {
    pub world: World,
    light: Light,
    /// How much of the sun each patch sees, in parts of TO_SUN; and what comes to it from everything but the sun, thrown back once before, and twice.
    sunny: Vec<u8>,
    once: Vec<u16>,
    twice: Vec<u16>,
    /// So many directions over a level floor, more of them the steeper.
    over: [V3; GATHER],
}

/// A light in sixteen bits: eight for how bright it is, a sixteenth of a stop each, and four each for how red and how blue. That is coarse: so each patch rounds as chance has it, and a few of them together are right.
fn pack(c: V3, patch: u32) -> u16 {
    let sum = c[0] + c[1] + c[2];
    let (chance, of) = (dice(patch, 3, 17), |v: f32, most: f32, k: u32| (v + (k & 255) as f32 / 256.0).floor().clamp(0.0, most) as u16);
    if !(sum > DARK) { return 0 }
    let bright = of((sum / DARK).log2() * 16.0, 254.0, chance);
    bright << 8 | of(c[0] / sum * 15.0, 15.0, chance >> 8) << 4 | of(c[2] / sum * 15.0, 15.0, chance >> 16)
}
fn unpack(v: u16) -> V3 {
    if v >> 8 == 0 { return [0.0; 3] }
    let sum = DARK * ((v >> 8) as f32 / 16.0).exp2();
    let (r, b) = ((v >> 4 & 15) as f32 / 15.0, (v & 15) as f32 / 15.0);
    [sum * r, sum * (1.0 - r - b).max(0.0), sum * b]
}
/// Less than that is nothing.
const DARK: f32 = 0.001;

impl Lit {
    pub fn new(world: World) -> Self {
        let over = std::array::from_fn(|i| {
            let (u, a) = ((i as f32 + 0.5) / GATHER as f32, i as f32 * 2.399_963_2);
            [u.sqrt() * a.cos(), (1.0 - u).sqrt(), u.sqrt() * a.sin()]
        });
        let light = Light { sun: [0.0, 1.0, 0.0], glow: [0.0; 3], shade: [0.0; 3], below: [0.0; 3] };
        Self { world, light, sunny: vec![], once: vec![], twice: vec![], over }
    }
    pub fn light(&self) -> Light {
        self.light
    }
    /// What part of all patches somebody has asked so far.
    #[cfg(test)]
    pub fn asked(&self) -> f32 {
        self.twice.iter().filter(|v| **v != UNKNOWN).count() as f32 / self.twice.len() as f32
    }
    /// Another light: everything is asked anew.
    pub fn shines(&mut self, light: Light) {
        // Nobody takes room for it before it is asked for.
        let n = self.world.patches();
        if light == self.light && self.sunny.len() == n { return }
        if light.sun != self.light.sun { self.sunny.clear() }
        self.sunny.resize(n, u8::MAX);
        self.light = light;
        for known in [&mut self.once, &mut self.twice] {
            known.clear();
            known.resize(n, UNKNOWN);
        }
    }

    /// Where a ray from it begins: before the middle of its piece, a little out on the side it looks to.
    fn from(patch: Patch, n: V3) -> V3 {
        let a = if n[1].abs() >= n[0].abs() && n[1].abs() >= n[2].abs() { 1 } else if n[0].abs() >= n[2].abs() { 0 } else { 2 };
        let mut p = patch.mid;
        p[a] += (patch.half + 0.1) * n[a].signum();
        p
    }
    fn sunny(&mut self, patch: Patch) -> f32 {
        let known = self.sunny[patch.id as usize];
        if known != u8::MAX { return known as f32 / TO_SUN as f32 }
        let n = self.world.way(patch.id);
        let mut sees = 0;
        if dot(n, self.light.sun) > 0.0 {
            let (p, [u, v]) = (Self::from(patch, n), across(n));
            const BESIDE: [(f32, f32); TO_SUN] = [(0.5, 0.2), (-0.2, 0.5), (-0.5, -0.2), (0.2, -0.5)];
            self.world.all_meet(TO_SUN, |i| (add(add(p, u, BESIDE[i].0 * patch.half), v, BESIDE[i].1 * patch.half), self.light.sun), |_, m| sees += u8::from(m == Met::Sky));
        }
        self.sunny[patch.id as usize] = sees;
        sees as f32 / TO_SUN as f32
    }
    /// What comes to a patch from everything but the sun itself; `again`: of what its neighbours have from theirs, too.
    fn comes(&mut self, patch: Patch, again: bool) -> V3 {
        let known = if again { self.twice[patch.id as usize] } else { self.once[patch.id as usize] };
        if known != UNKNOWN { return unpack(known) }
        let n = self.world.way(patch.id);
        let (p, [u, v]) = (Self::from(patch, n), across(n));
        let (s, c) = (dice(patch.id, 5, 11) as f32 * (std::f32::consts::TAU / u32::MAX as f32)).sin_cos();
        let (mut sum, mut less, mut back) = ([0.0; 3], [0.0; 3], [0.0; 3]);
        let ways: [V3; GATHER] = std::array::from_fn(|i| {
            let [x, y, z] = self.over[i];
            unit(add(add(n.map(|k| k * y), u, x * c - z * s), v, x * s + z * c))
        });
        let mut all = [Met::Sky; GATHER];
        self.world.all_meet(GATHER, |i| (p, ways[i]), |i, m| all[i] = m);
        for (d, met) in ways.into_iter().zip(all) {
            match met {
                Met::Sky => {
                    let sky = self.light.sky(d);
                    sum = add(sum, sky, 1.0);
                    less = add(less, sky, 1.0);
                }
                Met::Back(_) => {}
                Met::Front(q) => {
                    sum = add(sum, self.gives(q, if again { 1 } else { 0 }), 1.0);
                    if again {
                        less = add(less, self.gives(q, 0), 1.0);
                        back = add(back, self.world.paint(q.id), 1.0);
                    }
                }
            }
        }
        // All the times after that: each is so much of the one before as its neighbours shut it in, and as they are white.
        let all = [0, 1, 2].map(|a| {
            let part = (back[a] / GATHER as f32).min(AGAIN);
            (sum[a] + (sum[a] - less[a]).max(0.0) * if again { part / (1.0 - part) } else { 0.0 }) / GATHER as f32
        });
        // To this very number, so that whoever finds it remembered has the same.
        let all = pack(all, patch.id);
        if again { self.twice[patch.id as usize] = all } else { self.once[patch.id as usize] = all }
        unpack(all)
    }
    /// The light a patch throws back: of the sun (0), of everything that comes to it (1), and of what comes after that (2).
    pub fn gives(&mut self, patch: Patch, deep: u8) -> V3 {
        let n = self.world.way(patch.id);
        let sun = dot(n, self.light.sun).max(0.0);
        let sun = if sun > 0.0 { sun * self.sunny(patch) } else { 0.0 };
        let more = match deep {
            0 => [0.0; 3],
            1 => self.comes(patch, false),
            _ => self.comes(patch, true),
        };
        let paint = self.world.paint(patch.id);
        let through = self.through(n, paint);
        [0, 1, 2].map(|a| paint[a] * (self.light.glow[a] * sun + more[a]) + through[a])
    }
    /// Ice and old snow over somebody's head are no lid: the day comes through, weaker and bluer the deeper one looks into it, and lies on whatever is under it. How deep that is its paint says: the more blue there is over the red (alp/places/rocks/snow.ts, `tinted`).
    /// A ray that ends there has gone on through it, as it were, into the open: nothing but sky lies over the only roof of it that there is. (The lead, 2027-01-01: "let a ray go through ice, weaker and bluer, and not end there".)
    fn through(&self, n: V3, paint: V3) -> V3 {
        if n[1] > -0.1 || paint[2] < 0.4 || paint[0] > 0.8 * paint[2] { return [0.0; 3] }
        let (deep, high) = ((1.0 - paint[0] / paint[2]).clamp(0.0, 1.0), self.light.sun[1].max(0.0));
        const THIN: V3 = [0.42, 0.5, 0.56];
        const THICK: V3 = [0.07, 0.2, 0.34];
        [0, 1, 2].map(|a| (THIN[a] + (THICK[a] - THIN[a]) * deep) * (self.light.shade[a] + self.light.glow[a] * high * 0.5))
    }
}
/// Two directions that lie in a plane that looks along `n`.
fn across(n: V3) -> [V3; 2] {
    let a = if n[1].abs() < 0.9 { [0.0, 1.0, 0.0] } else { [1.0, 0.0, 0.0] };
    let u = unit([a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]);
    [u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]]
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::blocks::tests::{GROUND, SOME, quad, settled};
    use crate::blocks::{Laying, Room};

    #[test]
    fn a_few_patches_together_remember_a_light_as_it_was() {
        for c in [[0.0; 3], [1.0, 0.5, 0.25], [3.9, 0.3, 1.0], [0.04, 0.03, 0.02], [0.6, 0.7, 0.9]] {
            let mut mean = [0.0; 3];
            for patch in 0..2000 { mean = add(mean, unpack(pack(c, patch)), 1.0 / 2000.0) }
            for a in 0..3 { assert!((mean[a] - c[a]).abs() <= 0.02 * (c[0] + c[1] + c[2]).max(1e-5), "{c:?} {mean:?}") }
        }
    }

    /// The one room of which everybody knows how bright it is: white light from everywhere, and it stays what it is however grey things are. Here the sky, over a level field: each patch gets all of it.
    #[test]
    fn an_open_field_has_all_of_the_sky_and_throws_back_its_part() {
        let mut s = Laying::new(Room { low: [-32.0, -4.0, -32.0], n: [16, 8, 16] });
        quad(&mut s, [[-32.0, 0.2, -32.0], [-32.0, 0.2, 32.0], [32.0, 0.2, 32.0], [32.0, 0.2, -32.0]], [0.3, 0.5, 0.1], GROUND);
        let mut lit = Lit::new(settled(&s));
        for (light, part) in [(Light { sun: [0.0, 1.0, 0.0], glow: [0.0; 3], shade: [1.0; 3], below: [9.0; 3] }, 1.0), (Light { sun: unit([1.0, 1.0, 0.0]), glow: [2.0; 3], shade: [0.0; 3], below: [0.0; 3] }, 1.4142)] {
            lit.shines(light);
            let mut c = [0.0; 3];
            for i in 0..40 {
                let Met::Front(patch) = lit.world.meets([22.0 + (i % 7) as f32 * 2.5, 12.0, 20.0 + (i / 7) as f32 * 3.0], [0.0, -1.0, 0.0]) else { panic!() };
                c = add(c, lit.gives(patch, if part > 1.0 { 0 } else { 2 }), 1.0 / 40.0);
            }
            // (Dark paint is known to four per cent.)
            for a in 0..3 { assert!((c[a] / [0.3, 0.5, 0.1][a] / part - 1.0).abs() < 0.05, "{c:?}") }
        }
    }

    /// The floor of a hut with a lid and no walls, as far from its edges as one can be: what comes down on it from the lid.
    #[test]
    fn under_a_roof_of_ice_it_is_light_and_blue_and_under_a_board_as_pale_it_is_not() {
        let under = |paint: V3| {
            let mut s = Laying::new(Room { low: [-32.0, -4.0, -32.0], n: [16, 8, 16] });
            quad(&mut s, [[-24.0, 0.2, -24.0], [-24.0, 0.2, 24.0], [24.0, 0.2, 24.0], [24.0, 0.2, -24.0]], [0.3; 3], GROUND);
            quad(&mut s, [[-20.0, 6.0, -20.0], [20.0, 6.0, -20.0], [20.0, 6.0, 20.0], [-20.0, 6.0, 20.0]], paint, SOME);
            quad(&mut s, [[-20.0, 7.0, -20.0], [-20.0, 7.0, 20.0], [20.0, 7.0, 20.0], [20.0, 7.0, -20.0]], paint, SOME);
            let mut lit = Lit::new(settled(&s));
            lit.shines(Light { sun: unit([0.3, 1.0, 0.0]), glow: [1.5; 3], shade: [0.8; 3], below: [0.0; 3] });
            let Met::Front(patch) = lit.world.meets([32.0, 7.0, 32.0], [0.0, -1.0, 0.0]) else { panic!() };
            lit.comes(patch, true)
        };
        let (ice, board) = (under([0.07, 0.26, 0.51]), under([0.26, 0.26, 0.26]));
        println!("ice {ice:?}, board {board:?}");
        assert!(ice[2] > 3.0 * board[2] && ice[2] > 2.0 * ice[0], "ice {ice:?}, board {board:?}");
        // And it is weaker than in the open.
        assert!(ice[2] < 0.8);
    }

    /// Light followed by hand: from a patch again and again to wherever chance sends it, a dozen times to and fro.
    fn followed(lit: &mut Lit, patch: Patch, walks: u32) -> f32 {
        let chance = |i: u32, k: u32| (dice(i, k, patch.id) >> 8) as f32 / (1 << 24) as f32;
        let mut sum = 0.0;
        for i in 0..walks {
            let (mut patch, mut left) = (patch, 1.0);
            for k in 0..12 {
                left *= lit.world.paint(patch.id)[0];
                let n = lit.world.way(patch.id);
                let sun = dot(n, lit.light.sun).max(0.0);
                if sun > 0.0 { sum += left * sun * lit.sunny(patch) * lit.light.glow[0] }
                let (r, a, [u, v]) = (chance(i, 2 * k).sqrt(), chance(i, 2 * k + 1) * std::f32::consts::TAU, across(n));
                let d = unit(add(add(n.map(|q| q * (1.0 - r * r).sqrt()), u, r * a.cos()), v, r * a.sin()));
                match lit.world.meets(Lit::from(patch, n), d) {
                    Met::Sky => { sum += left * lit.light.sky(d)[0]; break }
                    Met::Back(_) => break,
                    Met::Front(q) => patch = q,
                }
            }
        }
        sum / walks as f32
    }

    /// A white room with a hole in its lid, the sky over it and the sun on one of its walls: on its floor, in its corners and under its lid it is as bright as if one had followed the light a dozen times to and fro.
    #[test]
    fn light_goes_to_and_fro_in_a_room_as_often_as_its_paint_allows() {
        for (paint, glow) in [(0.3, 0.0), (0.65, 0.0), (0.65, 2.5)] {
            let mut s = Laying::new(Room { low: [-16.0, -16.0, -16.0], n: [8, 8, 8] });
            let (l, h) = (-8.0, 8.0);
            for f in [[[l, l, l], [l, l, h], [h, l, h], [h, l, l]], [[l, l, l], [l, h, l], [l, h, h], [l, l, h]], [[h, l, l], [h, l, h], [h, h, h], [h, h, l]], [[l, l, l], [h, l, l], [h, h, l], [l, h, l]], [[l, l, h], [l, h, h], [h, h, h], [h, l, h]]] {
                quad(&mut s, f, [paint; 3], SOME);
            }
            for (x0, x1, z0, z1) in [(l, h, l, -3.0), (l, h, 3.0, h), (l, -3.0, -3.0, 3.0), (3.0, h, -3.0, 3.0)] {
                quad(&mut s, [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [paint; 3], SOME);
            }
            let mut lit = Lit::new(settled(&s));
            lit.shines(Light { sun: unit([1.0, 1.1, 0.2]), glow: [glow; 3], shade: [1.0; 3], below: [0.0; 3] });
            let (mut ours, mut theirs) = (0.0, 0.0);
            let looks = round(60);
            for d in &looks {
                let Met::Front(patch) = lit.world.meets([16.3, 12.2, 15.4], *d) else { continue };
                ours += lit.gives(patch, 2)[0];
                theirs += followed(&mut lit, patch, 600);
            }
            println!("paint {paint}, sun {glow}: ours {ours}, followed {theirs}");
            assert!(theirs > 0.3 && (ours / theirs - 1.0).abs() < 0.07, "paint {paint}, sun {glow}: ours {ours}, followed {theirs}");
        }
    }
}
