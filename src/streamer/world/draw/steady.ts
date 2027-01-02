// What the last pictures knew. On the alp a picture is drawn in fewer points than the screen has, one sample for each, and every time a fraction of a point beside its place; what each point of the whole screen was in the
// picture before is found again (went.ts), drawn to what its neighbours are now, and a little of the new one is mixed in. So edges, needles and shine become still and fine, soft shadows and blur lose their grain, and two
// thirds of the screen's width look like all of it.
import { dot, sub, type V3 } from '../../deadwatch/ending/mesh'
import type { World } from '../types'
import { NEAR, type View } from './eye'
import { bindTexture, FULL, laidOver, pass, target, whole, type GL, type Pass, type Target } from './gpu'
import { movers } from './goes'
import { LIGHT } from './shade'
import { FLITTED, NOWHERE } from './went'

/** So many pictures lie beside their place in so many ways before it begins again. So many make one that nobody sees run; and of a film, where each goes on from the one before, so many are enough. */
const PLACES = 16
export const SIXTEEN = 16, FOUR = 4
/** Halton's: any few in a row lie as evenly as they can. */
function halton(n: number, by: number): number {
  let [sum, part] = [0, 1]
  for (let i = n + 1; i > 0; i = Math.floor(i / by)) sum += (part /= by) * (i % by)
  return sum
}
/** Farther than this in a tick, in metres, the eye has not gone there but cut; or so much turned (1 less its cosine). */
const CUT = { metres: 1.6, turns: 0.06, ticks: 30 }

/**
 * How much of a new picture goes in, and how far what was may be from what is round about now, in spreads of that. What stands still and was there is known: it may keep nearly all it was, and only so is it crisp while one rides; a
 * new picture counts there by how well it has hit the point. He goes as his corners go, but his eyes shine and his hair stirs: a few pictures of him are enough. Of grass in the wind nobody knows the way, and eighteen pictures of a
 * blade are a smear; nor of what something else stood before. Two strangers had seen all of that at once (2027-01-01).
 */
const NEW = { known: 0.11, he: 0.28, sways: 0.22, else: 0.24, passes: 0.6 }, SPREAD = { known: 2, he: 1.3, sways: 1.25, else: 1 }
/** So much of the picture's height a point goes in one picture, for that to begin and to be all there is; and one of his: his head as he falls, an arm he throws out. */
const PASSES = { from: 0.0015, all: 0.011, he: 0.004, his: 0.02 }
/** And how much of it is made crisp. */
export const CRISP = 0.45

const MIX = `
in vec2 uv;
uniform sampler2D light, was;   // as it was drawn now, in fewer points; and the steady picture before this one
uniform sampler2D ways;         // how far each of those points has gone since (went.ts)
uniform vec2 size, full;        // points of the one and of the other
uniform vec2 off;               // how far beside its place it was drawn, in its own points
uniform vec3 how;               // 1: there is one before this; so many pictures have been collected before this one, or -1 where each passes by; another number for each picture
out vec4 color;
${LIGHT}
vec3 apart(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,dot(c,vec3(-.5,1.,-.5))); }
vec3 whole_(vec3 y){ float g=y.x-.5*y.z; return vec3(g+.5*y.y,y.x+.5*y.z,g-.5*y.y); }
/** The picture before, between its points, without making it softer (Catmull and Rom, in five looks). */
vec4 finely(vec2 q){
  vec2 p=q*full, c=floor(p-.5)+.5, f=p-c, e=1./full;
  vec2 a=f*(-.5+f*(1.-.5*f)), d=f*f*(-.5+.5*f), b=1.+f*f*(-2.5+1.5*f), m=1.-a-d, t=1.-a-b-d;
  vec2 q0=(c-1.)*e, q1=(c+t/m)*e, q3=(c+2.)*e;
  vec4 sum=texture(was,q1)*m.x*m.y+texture(was,vec2(q1.x,q0.y))*m.x*a.y+texture(was,vec2(q0.x,q1.y))*a.x*m.y+texture(was,vec2(q3.x,q1.y))*d.x*m.y+texture(was,vec2(q1.x,q3.y))*m.x*d.y;
  return sum/(m.x*m.y+m.x*a.y+a.x*m.y+d.x*m.y+m.x*d.y);
}
/** What is there now where nothing of before helps: its steps blurred along the edge they are on, as at the lowest quality (film.ts, evened). p: where, in points that were drawn; a to d: how bright its four corners are. */
vec3 evenly(vec2 p, float a, float b, float c, float d, float low_, float high){
  vec2 e=1./size, q=p*e, way=vec2(c+d-a-b,a+c-b-d);
  way=clamp(way/(min(abs(way.x),abs(way.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*e;
  vec3 m=.5*(texture(light,q-way/6.).rgb+texture(light,q+way/6.).rgb), l=m*.5+.25*(texture(light,q-way*.5).rgb+texture(light,q+way*.5).rgb);
  float g=apart(l).x;
  return apart(g<low_||g>high?m:l);
}
void main(){
  vec2 p=uv*size+off;
  ivec2 at=ivec2(floor(p)), most_=ivec2(size)-1;
  vec2 f=p-vec2(at)-.5;
  // What is there now: of the nine points round about, each by how near it is to this one. A point of the screen is smaller than one of them.
  float sharp=3.*full.x*full.x/(size.x*size.x), sum=0., hit=0.;
  vec3 now=vec3(0.), mean=vec3(0.), two=vec3(0.);
  float lum[9], low_=9., high=0., whose=1.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec4 l=texelFetch(light,clamp(at+ivec2(x,y),ivec2(0),most_),0);
    vec3 c=apart(l.rgb);
    // Whose point it is, and how sure the way (film.ts).
    if(x==0&&y==0) whose=l.a;
    vec2 d=vec2(x,y)-f;
    float w=exp(-sharp*dot(d,d));
    now+=c*w; sum+=w; hit=max(hit,w);
    lum[(y+1)*3+x+1]=c.x; low_=min(low_,c.x); high=max(high,c.x);
    mean+=c; two+=c*c;
  }
  now/=sum;
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+how.z);
  if(how.y>=0.){
    // Nothing has moved: all of them count the same.
    vec4 had=texelFetch(was,ivec2(gl_FragCoord.xy),0);
    vec3 c=how.y<.5?whole_(now):mix(had.rgb,whole_(now),1./(how.y+1.));
    color=vec4(c+(grain-.5)/1023.,1.);
    return;
  }
  vec2 by=texelFetch(ways,clamp(at,ivec2(0),most_),0).rg;
  if(how.x<.5||by.x>${NOWHERE - 1}.){ color=vec4(whole_(by.x>${FLITTED - 1}.&&how.x>.5?now:evenly(p,lum[0],lum[2],lum[6],lum[8],low_,high))+(grain-.5)/1023.,0.); return; }
  mean/=9.;
  vec2 trust=whose<.17?vec2(${SPREAD.he},${NEW.he}):whose>.9?vec2(${SPREAD.known},${NEW.known}):whose>.5?vec2(${SPREAD.sways},${NEW.sways}):vec2(${SPREAD.else},${NEW.else});
  // Grass that goes by leans away from him and from the lens, and by more than the wind moves it: there it had become a watercolour. The faster it goes the more of it is new.
  float quick=length(by*vec2(full.x/full.y,1.)), passes=whose>.9?0.:whose<.17?smoothstep(${PASSES.he},${PASSES.his},quick):smoothstep(${PASSES.from},${PASSES.all},quick);
  trust=mix(trust,vec2(${SPREAD.else},${NEW.passes}),passes);
  vec3 wide=sqrt(max(two/9.-mean*mean,0.))*trust.x+.0008;
  vec4 had=finely(uv-by);
  vec3 then=apart(had.rgb), out_=then-mean, far=abs(out_)/wide;
  float most=max(far.x,max(far.y,far.z));
  if(most>1.) then=mean+out_/most;
  // Its fourth number says how many pictures it is made of: nothing, one, two, or enough.
  float many=floor(had.a*3.+.5);
  // Where what was says nothing, or something quite wrong, what is now has to do alone. So it is at his outline, behind which all is another thing in every picture: his ears and his helmet had steps there.
  float alone=max(max(1.-.5*many,smoothstep(.9,2.,most)),.3*passes);
  if(alone>0.) now=mix(now,evenly(p,lum[0],lum[2],lum[6],lum[8],low_,high),alone);
  // And the farther what was lies from it, the more of what is now goes in: his paw before his belly had been a smear of both.
  float much=max(max(whose>.9?trust.y*hit:trust.y,many<2.5?1./(many+2.):0.),.6*smoothstep(1.2,3.2,most));
  color=vec4(whole_(mix(then,now,much))+(grain-.5)/1023.,min(many+step(grain,.5),3.)/3.);
}`

/** One picture before this one: where from, and how large. */
interface Before { of: World; tick: number; view: View; w: number; h: number }

export function steady(gl: GL) {
  let mixes: Pass | null = null
  const two: [Target, Target] = [target(gl, 'packed'), target(gl, 'packed')], ways = target(gl, 'ways')
  const frame = laidOver(gl, 'packed and ways'), who = movers(gl)
  let n = 0, before: Before | null = null
  /** From points as seen from `at` to where that view has them; as they would be if nothing were drawn beside its place. */
  const from = ({ vp, off = [0, 0] }: View, at: V3): Float32Array => {
    const m = new Float32Array(vp)
    for (let c = 0; c < 16; c += 4) for (const a of [0, 1] as const) m[c + a]! -= off[a] * vp[c + 3]!
    for (let r = 0; r < 4; r++) m[12 + r] = m[r]! * at[0] + m[4 + r]! * at[1] + m[8 + r]! * at[2] + m[12 + r]!
    return m
  }
  /** Whether the last picture says anything about this one. */
  const follows = (of: World, tick: number, view: View, w: number, h: number): boolean => {
    if (!before || before.of !== of || before.w !== w || before.h !== h) return false
    const ticks = tick - before.tick
    return ticks >= 0 && ticks <= CUT.ticks && Math.hypot(...sub(view.at, before.view.at)) < CUT.metres * Math.max(1, ticks) && 1 - dot(view.ahead, before.view.ahead) < CUT.turns
  }
  return {
    ways,
    follows,
    /** How far beside its place the next picture is drawn, in halves of it, for so many points. */
    place(w: number, h: number): readonly [number, number] {
      n++
      return [((halton(n % PLACES, 2) - 0.5) * 2) / w, ((halton(n % PLACES, 3) - 0.5) * 2) / h]
    },
    /** The how manieth picture this is: for whatever is to be another one in each. */
    get n() { return n },
    /** Draws into `to` how far whoever moves by himself has gone since the picture before, as `screen` shows them. */
    goes(to: Target, screen: Target, of: World, tick: number, view: View, w: number, h: number, each: Parameters<typeof who.draw>[5]): void {
      const says = follows(of, tick, view, w, h)
      who.draw(to, screen, view, from({ ...view, off: view.off ?? [0, 0] }, view.at), says ? from(before!.view, view.at) : new Float32Array(16), says ? each : () => {})
    },
    /** For nobody (gpu.ts): into a small picture of its own, and nobody has gone anywhere. */
    tries(to: Target, screen: Target, view: View, each: Parameters<typeof who.draw>[5]): void { who.draw(to, screen, view, from(view, view.at), from(view, view.at), each) },
    /** All programs of it, asked for. */
    ready(): void {
      who.ready()
      mixes ??= pass(gl, FULL, MIX)
    },
    /** What the first half of the film has to be told (went.ts). `knows`: the depth of the picture before is there. */
    told(p: Pass, view: View, slot: number, last: WebGLTexture | null, goes: WebGLTexture | null): void {
      const { off = [0, 0] } = view, had = before?.view.off ?? [0, 0]
      bindTexture(gl, slot, last)
      p.int('last', slot)
      bindTexture(gl, slot + 1, goes)
      p.int('goes', slot + 1)
      gl.uniformMatrix4fv(p.at('was'), false, before ? from(before.view, view.at) : new Float32Array(16))
      gl.uniform4f(p.at('offs'), off[0] / 2, off[1] / 2, had[0] / 2, had[1] / 2)
      gl.uniform1f(p.at('knows'), Number(!!before && !!last))
    },
    /** Opens the two pictures the first half of the film is drawn into: its light, into the colour of `to`, and the ways. */
    opens(to: Target): void {
      ways.begin(to.w, to.h)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to.color, 0)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, ways.color, 0)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
      gl.viewport(0, 0, to.w, to.h)
    },
    /** Mixes this light into what was, and gives the steady picture of w by h points. `collected`: so many of the same picture there are already; left out, each passes by. */
    mixes(of: World, tick: number, view: View, light: Target, w: number, h: number, collected?: number): Target {
      const p = (mixes ??= pass(gl, FULL, MIX)), { off = [0, 0] } = view, goesOn = follows(of, tick, view, w, h)
      const [was, to] = two
      to.begin(w, h)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      whole(gl)
      p.use()
      for (const [i, [name, tex]] of Object.entries({ light: light.color, was: goesOn ? was.color : light.color, ways: ways.color }).entries()) {
        bindTexture(gl, i + 1, tex)
        p.int(name, i + 1)
      }
      gl.uniform2f(p.at('size'), light.w, light.h)
      gl.uniform2f(p.at('full'), w, h)
      gl.uniform2f(p.at('off'), (off[0] * light.w) / 2, (off[1] * light.h) / 2)
      gl.uniform3f(p.at('how'), +goesOn, collected ?? -1, (n * 0.61803399) % 1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      two.reverse()
      before = { of, tick, view, w, h }
      return to
    },
    /** Nothing that was says anything any more. */
    forget(): void { before = null },
    dispose(): void {
      mixes?.dispose()
      who.dispose()
      for (const t of [...two, ways]) t.dispose()
      gl.deleteFramebuffer(frame)
    },
  }
}
export type Steady = ReturnType<typeof steady>
