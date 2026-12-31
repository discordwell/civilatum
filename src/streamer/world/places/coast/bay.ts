import { mix, rise } from '../../land/noise'
import type { Bay, State } from '../../types'
import { shoreZ } from './plan'

// The sea before the beach. Out there it is long and low; towards the sand each wave stands up, lets the sun through, breaks, and becomes what runs up to
// his wheel. One of them now and then is as high as two of him, and it does not come alone: who stands in it is in breakers.ts, and this file says it by itself,
// for the island has its sea before anything stands on it (bare.ts).

/** One every so many seconds, and how much later it comes for each metre further east, counted from `from`. */
export const WAVE = { every: 8, lag: 0.006, from: -60, up: 2, back: 2.4, far: 8.6 } as const
/** How high the others are, and that one. */
const LOW = 0.62
export const HIGH = 2.75

/** What the surf has to remember: which wave is the great one, since when, and which of them has left somebody on the sand. */
export interface Great { tick: number; great: number; since: number; left: number; /** When the large one came: something fell into the sea. */ big: number }
export const SURF = 'coast.surf'
export const surfOf = (s: State): Great | undefined => s.cast[SURF] as Great | undefined

/** Seconds until wave `n` is at the sand at this x. */
export const until = (n: number, t: number, x: number): number => n * WAVE.every - t + (x - WAVE.from) * WAVE.lag
/** Metres off the sand at which it is then. */
export const offAt = (tau: number, x: number, n: number): number => tau * (5.2 + 0.11 * tau) + Math.sin(x * 0.07 + n * 1.9) * 0.16 * Math.min(tau, 9)

/** The three metres after something large has fallen into the sea, and then two that are not. */
export const large = (me: Pick<Great, 'tick' | 'big'>): number => {
  const t = (me.tick - me.big) / 60
  return t > 24 || t < 0 ? 1 : 1 + 1.35 * Math.exp(-t / 9)
}
/** How far up the sand it stands at this x, in metres from the shoreline; below 0 there is none. */
export function runs(t: number, x: number): number {
  const late = t - (x - WAVE.from) * WAVE.lag, n = Math.floor(late / WAVE.every), u = late - n * WAVE.every
  const far = WAVE.far * (0.86 + 0.14 * Math.sin(x * 0.09 + n * 1.7))
  if (u < WAVE.up) return far * (1 - (1 - u / WAVE.up) ** 2)
  if (u < WAVE.up + WAVE.back) return far * (1 - ((u - WAVE.up) / WAVE.back) ** 1.7)
  return -1
}

/** How much of the great one there is by now: it stands up out of an ordinary one. */
export const grown = (me: Great): number => rise(0, 100, me.tick - me.since)

/** How much higher the sea stands at (x, z) because of the waves that come in: the same as `rolled` below, without its lip. */
export function swellAt(me: Great | undefined, t: number, x: number, z: number): number {
  const d = shoreZ(x) - z
  if (d < -2 || Math.abs(x) > 106) return 0
  let y = 0
  const first = Math.floor((t - (x - WAVE.from) * WAVE.lag) / WAVE.every)
  for (let n = first; n < first + 3; n++) {
    const tau = until(n, t, x), big = me?.great === n ? grown(me) : 0
    // The one that has come rolls on up the sand, a little behind its own edge.
    if (tau > 0) y += heightOf(tau, x, n, big, d - offAt(tau, x, n))
    else if (tau > -1.8) y += heightOf(0, x, n, big, d + 0.86 * runs(t, x)) * rise(-1.8, 0, tau)
  }
  return y
}
function heightOf(tau: number, x: number, n: number, big: number, q: number): number {
  const steep = rise(9, 2.6, tau)
  const a = mix(LOW * (0.85 + 0.15 * Math.sin(n * 2.4)) * rise(-106, -90, x) * rise(26, 8, x), HIGH * rise(-74, -50, x) * rise(27, -8, x), big)
    * mix(0.35, 1, rise(11, 3.5, tau)) * rise(17, 14, tau) * mix(mix(0.14, 0.34, big), 1, rise(0.15, 1.9, tau))
  const wide = q > 0 ? mix(9, 6, steep) : mix(8, 1.7, steep)
  return a * (Math.exp(-(q * q) / (wide * wide)) - 0.16 * Math.exp(-(((q + wide * 2.1) / (wide * 1.9)) ** 2)))
}

/** The bay as the painter has it. */
const BOX = [-112, -384, 112, -252] as const
export const bay: Bay = {
  box: BOX,
  net() {
    // Fine where they stand up and break, coarse out at sea. The farthest first.
    const off: number[] = []
    for (let d = 120; d > 60; d -= 3) off.push(d)
    for (let d = 60; d > 32; d -= 1.1) off.push(d)
    for (let d = 32; d > 2; d -= 0.46) off.push(d)
    for (let d = 2; d > -12.5; d -= 0.62) off.push(d)
    const xs: number[] = []
    for (let x = BOX[0]; x < -76; x += 4) xs.push(x)
    for (let x = -76; x < 26; x += 1.8) xs.push(x)
    for (let x = 26; x < BOX[2]; x += 5) xs.push(x)
    xs.push(BOX[2])
    const points: number[] = [], order: number[] = []
    // Up the sand it reaches as far as the flat sea is left out, wherever the shore runs.
    for (const d of off) for (const x of xs) points.push(x, d > 0 ? Math.max(BOX[1], shoreZ(x) - d) : mix(shoreZ(x), BOX[3], d / off.at(-1)!))
    const wide = xs.length
    for (let j = 1; j < off.length; j++) for (let i = 1; i < wide; i++) {
      const a = (j - 1) * wide + i - 1, b = a + 1, c = a + wide, e = c + 1
      if (points[a * 2 + 1] === points[c * 2 + 1] && points[b * 2 + 1] === points[e * 2 + 1]) continue
      order.push(a, c, e, a, e, b)
    }
    return { points: new Float32Array(points), order: new Uint16Array(order) }
  },
  numbers(s) {
    const me = surfOf(s)
    return me ? [me.great, grown(me), large(me), 0] : [-99, 0, 1, 0]
  },
  lift: (s, x, z) => swellAt(surfOf(s), s.tick / 60, x, z) * rise(9, 15, shoreZ(x) - z),
  shape: `
float offShore(vec2 p){ float k=p.x/85.; return -264.-18.*k*k-p.y; }
/** At the point (x, z) of the sea: how high it stands and how far its lip hangs over towards the sand; then how white it is, how much light it lets through, how far one is
 * behind the edge of what runs up the sand, and how much of a great one it is. */
vec2 rolled(vec2 p, float ground, out vec4 how){
  float d=offShore(p), late=time-(p.x+60.)*.006, n=floor(late/8.), u=late-n*8.;
  vec2 up=vec2(0.);
  how=vec4(0.);
  for(int j=0;j<3;j++){
    // The one that has come rolls on up the sand, a little behind its own edge.
    float id=n+float(j), tau=max(8.*float(j)-u,0.), gone=j>0?1.:fade(1.8,0.,u), climbs=j>0||u>2.?0.:.86*8.6*(.86+.14*sin(p.x*.09+n*1.7))*bayNow.z*(1.-(1.-u*.5)*(1.-u*.5)), big=abs(id-bayNow.x)<.5?bayNow.y:0.;
    float off=tau*(5.2+.11*tau)+sin(p.x*.07+id*1.9)*.16*min(tau,9.)-climbs, q=d-off, steep=fade(9.,2.6,tau), left=fade(.15,1.9,tau);
    float a=mix(${LOW}*(.85+.15*sin(id*2.4))*fade(-106.,-90.,p.x)*fade(26.,8.,p.x),${HIGH}*fade(-74.,-50.,p.x)*fade(27.,-8.,p.x),big)
      *mix(.35,1.,fade(11.,3.5,tau))*fade(17.,14.,tau)*mix(mix(.14,.34,big),1.,left)*gone;
    float wide=q>0.?mix(9.,6.,steep):mix(8.,1.7,steep), f=exp(-q*q/(wide*wide)), g=(q+wide*2.1)/(wide*1.9);
    up.x+=a*(f-.16*exp(-g*g));
    // It leans over, and breaks from one end to the other.
    float curl=fade(4.4,2.3,tau)*left;
    up.y+=a*.62*curl*f*f*f;
    float breaks=2.75-.8*sin(p.x*.05+id*1.3), over=fade(breaks+.5,breaks-.9,tau);
    // Its face stays clear until it falls: one sees who is in it.
    float falls=fade(1.45,.5,tau);
    how.x=max(how.x,over*max(fade(mix(.5,.06,falls),mix(1.,.5,falls),f)*(q>0.?.85:1.3),q>0.?.8*exp(-q*.14):0.)*fade(.08,.3,a+.2*over));
    // Before it breaks its crest is ragged.
    how.x=max(how.x,fade(.93,1.,f)*fade(5.,3.,tau)*.55*fade(.3,.6,a));
    how.y=max(how.y,f*f*mix(.4,1.,fade(.5,2.2,a)));
    how.w=max(how.w,fade(1.1,2.2,a)*f);
  }
  up*=fade(-384.,-368.,p.y);
  // The swell everybody swims on (ride/sea.ts).
  float k=.2856*min(1.,max(d,0.)*.02);
  float a1=(p.x*.64-p.y*.77)*.2856-time*1.5708, a2=p.x*.4855-time*2.042;
  up.x+=.175*min(1.,max(d,0.)*.02)*(sin(a1)*.8+sin(a2)*.2);
  // What runs up the sand: a film that is thinnest at its edge.
  float far=8.6*(.86+.14*sin(p.x*.09+n*1.7))*bayNow.z, r=u<2.?far*(1.-(1.-u*.5)*(1.-u*.5)):u<4.4?far*(1.-pow(max(u-2.,0.)/2.4,1.7)):-1.;
  r+=.55*sin(p.x*.61+n*2.3)+.35*sin(p.x*1.37-n);
  float in_=max(r,-.6)+d;
  how.z=in_;
  // The painter lets its edge run out in threads (waves.ts).
  // At the foot of the hill the land stands up out of the sea: there it stays under it.
  if(d<1.) up.x=ground>.75?-.4:in_>-.6?max(up.x,ground+.02+.16*fade(0.,4.,in_)):min(up.x,ground+(in_+.6)*.08);
  // Before a great one the water draws back, but not to under its own bed.
  else up.x=max(up.x,min(ground+.05,0.));
  return up;
}`,
}
