// The clouds over the peaks (alp/clouds.ts says which there are, how old each is and where it stands). Nobody marches through them in a picture: each is worked out now and then into a tile of one sheet, a strip of it in each picture, and the sky (sky.ts)
// lays the tiles where the clouds are. A tile has no colours but what light does there, so it serves for every hour: how much of the sun gets to what one sees (r) and how much comes through by many ways (g), how open it is to the sky (b), how thick it is (a).
// Of each cloud there are two tiles, one of a moment ago and one of a moment ahead, and it goes over from the one into the other: so it boils up and frays without anybody seeing a step.
//
// How a tile is made: its body is some balls that have run together (`BODY`), in a small block of space, with what the sun has to come through to each point of it (`SHADE`); then one looks through that, and wool in three sizes makes cauliflower of it (`LOOKS`).
import { BALLS, bodyOf, cloudsAt, MOST_CLOUDS, type Cloud } from '../../alp/clouds'
import type { V3 } from '../../types'
import { bindTexture, drawnWith, floats, FULL, openTexture, pass, whole, type GL, type Pass } from '../gpu'

/** Points of a tile, tiles in a row and rows; and of the block of space a body stands in. */
const W = 512, H = 336, COLS = 5, ROWS = 5, BX = 64, BY = 40, BZ = 32
/** Pieces of a tile made in a second: nine clouds want a new one each every eight seconds, and a tile has 24. */
const PIECES = 72
/** What a tile shows, in sizes of its cloud: to each side, below its foot, above it; and how deep the block is, to each side. */
export const TILE = { side: 1.2, foot: 0.2, top: 1.4, deep: 0.8 } as const

const SPACE = `
const vec3 LOW_=vec3(-${TILE.side.toFixed(2)},-${TILE.foot.toFixed(2)},-${TILE.deep.toFixed(2)}), SIZE_=vec3(${(2 * TILE.side).toFixed(2)},${(TILE.foot + TILE.top).toFixed(2)},${(2 * TILE.deep).toFixed(2)});
`
const BODY = `
in vec2 uv;
out vec4 color;
uniform vec4 BALL[${BALLS}];
uniform float slice;
${SPACE}
void main(){
  vec3 p=LOW_+SIZE_*vec3(uv,slice);
  float sum=0.;
  for(int i=0;i<${BALLS};i++){ vec4 b=BALL[i]; if(b.w<=0.) continue; sum+=exp((b.w-length((p-b.xyz)*vec3(1.,1.12,1.)))/.045); }
  // Metres, as it were, into it: less than nothing outside.
  color=vec4(sum>1e-12?.045*log(sum):-1.,0.,0.,1.);
}`
const SHADE = `
in vec2 uv;
out vec4 color;
uniform highp sampler3D body;
uniform float slice;
uniform vec3 sun;
${SPACE}
void main(){
  vec3 q=vec3(uv,slice), p=LOW_+SIZE_*q;
  float d=textureLod(body,q,0.).r, sum=0., t=.045, by=.055;
  for(int i=0;i<12;i++){
    vec3 o=(p+sun*t-LOW_)/SIZE_;
    if(any(lessThan(o,vec3(0.)))||any(greaterThan(o,vec3(1.)))) break;
    sum+=smoothstep(-.03,.09,textureLod(body,o,0.).r)*by*step(0.,p.y+sun.y*t+.02);
    t+=by; by*=1.16;
  }
  color=vec4(d,sum,0.,1.);
}`
const LOOKS = `
in vec2 uv;
out vec4 color;
uniform highp sampler3D body, fleece;
uniform vec3 sun;
uniform vec4 how;  // how torn it is; how far its wool has risen; its own place in the wool; how thick it is
uniform vec2 look_; // how steeply one looks up at it: sine and cosine
${SPACE}
/** How far into the cloud a point is. */
float into_(vec3 p, out float shade_){
  vec2 m=textureLod(body,(p-LOW_)/SIZE_,0.).rg;
  shade_=m.y;
  if(m.x<-.2) return m.x;
  vec3 w=p+vec3(how.z,-how.y,how.z*.7);
  float big=textureLod(fleece,w/1.45,0.).r, mid=textureLod(fleece,w/.61+.3,0.).r, small_=textureLod(fleece,w/.23+.7,0.).r;
  float d=m.x+(big-.52)*.19+(mid-.5)*.1+(small_-.5)*.042;
  // Where it goes it is torn, first at its thin ends.
  d-=how.x*(.1+.5*(1.-big)*(.4+.6*mid)+.06*small_);
  // Its foot is as flat as if somebody had cut it: there the air is cold enough, and nowhere below.
  return min(d,(p.y+.075*(big-.5)+.05*(mid-.5))*.8+.012);
}
void main(){
  vec2 s=LOW_.xy+SIZE_.xy*uv;
  vec3 d=vec3(0.,look_.x,look_.y);
  // The line of sight through that point of the tile, from before the block to behind it. Seen from below the near side of its foot hangs lower than its middle: without room for that the tile had cut it off like a knife.
  s.y-=.5*look_.x;
  vec3 o=vec3(s.x,s.y*look_.y,-s.y*look_.x);
  float t=-1.15, T=1., one=0., many=0., open_=0.;
  float dither=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  t+=dither*.03;
  for(int i=0;i<64;i++){
    if(t>1.15||T<.012) break;
    vec3 p=o+d*t;
    vec3 a=abs((p-LOW_)/SIZE_-.5);
    if(max(a.x,max(a.y,a.z))>.5){ t+=.07; continue; }
    float thick, m=into_(p,thick);
    if(m<-.01){ t+=clamp(-m*.62,.014,.16); continue; }
    float by=.02+.02*smoothstep(.05,.2,m), none;
    // What is right before it, towards the sun: each lump throws a shadow on the next.
    float near_=max(into_(p+sun*.035,none),0.)*.5+max(into_(p+sun*.09,none),0.)*.7;
    // (What is torn lets the light in everywhere: its rags had stayed in the shade of the cloud they were.)
    float way=(thick*(1.-.85*min(how.x*1.4,1.))+near_*2.1)*how.w;
    // And each lump hides some of the heaven from what lies under it: so it has a form also where the sun stands straight before it or behind.
    float over_=max(into_(p+vec3(0.,.075,0.)-d*.03,none),0.);
    float gone=1.-exp(-smoothstep(-.01,.035,m)*how.w*27.*by);
    float crease=smoothstep(.0,.085,over_);
    one+=T*gone*exp(-way*9.)*(1.-.5*crease); many+=T*gone*exp(-way*2.9)*(1.-.35*crease);
    // Open to the sky above, and the less the deeper in a fold: a lump is lighter than the seam beside it.
    open_+=T*gone*clamp(.1+.95*smoothstep(-.05,.85,p.y)+1.4*(.06-m),.0,1.)*(1.-.72*crease);
    T*=1.-gone;
    t+=by;
  }
  float a=1.-T;
  color=vec4(one,many,open_,a)*smoothstep(0.,.05,uv.x)*smoothstep(0.,.05,1.-uv.x)*smoothstep(0.,.04,1.-uv.y)*smoothstep(0.,.02,uv.y);
}`

/** What the sky says to it: \`heaped(c, d)\` is the clouds in the direction \`d\` over whatever is there. It wants LIGHT and ALP before it. */
export const HEAPED = `
uniform sampler2D heaps_;
uniform vec4 HEAP[${MOST_CLOUDS * 3}]; // for each, the farthest first: towards its foot, how large; its two tiles and how far it has gone over, how much air lies before it; how wide for its height, how much of it there is, how much is gone from its foot up, how it glows from within
float ball_(float c, float g){ return (1.-g*g)/pow(max(1.+g*g-2.*g*c,1e-3),1.5); }
vec4 tile_(float n, vec2 q){ vec2 at=vec2(mod(n,${COLS}.),floor(n/${COLS}.)); return textureLod(heaps_,(at+q)/vec2(${COLS}.,${ROWS}.),0.); }
vec3 heaped(vec3 c, vec3 d){
  float s=dot(d,discNight.xyz);
  // Light goes through a cloud and on in nearly the way it had, and wider with every time it is thrown: as in the sea of clouds (sea.ts).
  float once=.30*min(ball_(s,.8),9.)+.34*ball_(s,.25)+.5, often=.34*ball_(s,.45)+.66;
  for(int i=0;i<${MOST_CLOUDS};i++){
    vec4 a=HEAP[i*3], b=HEAP[i*3+1], e=HEAP[i*3+2];
    if(a.w<=0.) break;
    // Nine of ten are somewhere else: whoever looks past one pays for nothing but this.
    float ahead_=dot(d,a.xyz), r_=a.w*(1.2*e.x+1.);
    if(1.-ahead_>.62*r_*r_) continue;
    vec2 side=normalize(vec2(-a.z,a.x));
    vec3 r=vec3(side.x,0.,side.y), u=cross(r,a.xyz);
    u*=sign(u.y);
    vec2 q=vec2(dot(d,r)/e.x,dot(d,u))/(ahead_*a.w);
    q=(q-vec2(-${TILE.side.toFixed(2)},-${TILE.foot.toFixed(2)}))/vec2(${(2 * TILE.side).toFixed(2)},${(TILE.foot + TILE.top).toFixed(2)});
    if(q.x<=.003||q.y<=.004||q.x>=.997||q.y>=.996) continue;
    vec4 m=mix(tile_(b.x,q),tile_(b.y,q),b.z);
    if(m.a<=.002) continue;
    vec3 sky_=alpSky(normalize(vec3(d.x,max(d.y,.03)*.5+.02,d.z)));
    // Its belly is blue: what the heaven gives it, and from below a little of the white it floats over.
    // Right before the sun the rim burns most where the sun is nearest, and is nothing but a seam on the other side.
    vec2 by_=q*vec2(2.4*e.x,1.6)*a.w-vec2(1.2*e.x,.2)*a.w-vec2(dot(discNight.xyz,r),dot(discNight.xyz,u));
    float burns=mix(1.,.3+1.25*exp(-dot(by_,by_)/(a.w*a.w)*1.5),smoothstep(.9,.985,dot(a.xyz,discNight.xyz)));
    // In the evening the shadow of the earth climbs up them, as it does on the peaks (peaks.ts).
    float far_=12.+30.*b.w, sun_=alpPeak.w>0.?smoothstep(-.3,1.1,d.y/max(length(d.xz),.05)*far_-alpPeak.w*(18.+far_)):1.;
    vec3 lit=alpHeap.rgb*sun_*(once*m.r*.5*burns+often*m.g*.22)+(alpHollow.rgb*.55+sky_*.45)*m.b+(alpHollow.rgb*vec3(.34,.4,.5)+alpCrest.rgb*.018)*(m.a-m.b*.6);
    lit=mix(lit,sky_*m.a,b.w);
    // Lightning in it: the light comes from deep inside, out of one of its heads.
    if(e.w>0.){ vec2 o=(q-vec2(.5+.1*sin(b.x*5.),.42))*vec2(2.1,1.5); lit+=vec3(.5,.55,.85)*e.w*(max(m.a-m.b,0.)*1.1+.12*m.a)*exp(-dot(o,o)*9.); }
    // In the evening they go out from the foot up.
    float there=e.y*(e.z>0.?smoothstep(e.z*1.5-.5,e.z*1.5,q.y+.14*sin(q.x*17.+b.x*3.)*sin(q.y*23.)+.1*m.a):1.);
    c=c*(1.-m.a*there)+lit*there;
  }
  return c;
}
/** While a cloud is at the sun the light comes down under it in shafts, where there is haze: far off, faint, and only on that side. */
vec3 shafts_sun(vec3 c, vec3 d){
  vec3 s=discNight.xyz;
  float ahead_=dot(d,s);
  // A high sun makes none that anybody sees: they had stood there like spotlights.
  float much=alpWander.w*(1.-smoothstep(.22,.5,s.y));
  if(much<=0.||ahead_<.4||d.y>s.y) return c;
  vec3 r=vec3(-s.z,0.,s.x)/max(length(s.xz),.01), u=cross(r,s);
  u*=u.y<0.?-1.:1.;
  vec2 q=vec2(dot(d,r),dot(d,u))/ahead_;
  float l=length(q), a=atan(q.x,-q.y);
  float bands=textureLod(veil,vec2(a*.27+time*.0005,.27),3.6).g*.65+textureLod(veil,vec2(a*.7-time*.0008,.71),3.2).g*.35;
  float k=smoothstep(.4,.72,bands)*(1.-smoothstep(.5,1.25,abs(a)))*smoothstep(.05,.14,l)*exp(-l*2.4);
  return c+alpFlare.rgb*much*k*.34*alpPeakSky.w*exp(-max(d.y,0.)*3.);
}
`

/** A tile that is to be made: of which cloud, the how manieth of its shapes, where, and in which light. */
export interface Job { key: string; c: Cloud; age: number; tile: number; sun: V3 }
/**
 * Which tile is whose: bookkeeping alone, that needs no card. Nobody loses the tile he is shown with before there is another for him: when the sun had turned by ten degrees they had all been thrown away at once, and for a second every evening
 * there was no cloud in the sky (2027-01-01).
 */
export function tiles(many: number) {
  const lies = new Map<string, { tile: number; sun: V3 }>(), free = [...Array(many).keys()], name = (c: Cloud, n: number): string => `${c.id}/${n}`
  /** How well the light it was made in is still the light there is: 1, the same. */
  const fits = (key: string, [x, y, z]: V3): number => { const l = lies.get(key); return l ? l.sun[0] * x + l.sun[1] * y + l.sun[2] * z : -2 }
  return {
    /** Whether anybody still asks for that one. */
    asked: (clouds: readonly Cloud[], key: string): boolean => clouds.some((c) => [0, 1, 2].some((n) => name(c, c.step + n) === key)),
    /** What comes next, if anything: what is missing now, then what somebody will want soonest, then what the light has left behind. `whole`: whoever asks wants this very picture as it has to be, and nothing for later. */
    next(clouds: readonly Cloud[], towards: V3, whole: boolean): Job | null {
      // (While one light goes over into another the way to the sun is shorter than one: then no tile ever fitted, and a page that waited for all of them stood still for good.)
      const long = Math.hypot(...towards) || 1, sun: V3 = [towards[0] / long, towards[1] / long, towards[2] / long]
      const asked = new Set(clouds.flatMap((c) => [0, 1, 2].map((n) => name(c, c.step + n))))
      for (const [key, { tile }] of lies) if (!asked.has(key)) { lies.delete(key); free.push(tile) }
      const all = clouds.flatMap((c) => [0, 1].map((n) => ({ c, age: c.step + n }))), soon = [...clouds].sort((a, b) => b.over - a.over).map((c) => ({ c, age: c.step + 2 }))
      const old = (than: number) => (j: { c: Cloud; age: number }): boolean => fits(name(j.c, j.age), sun) < than
      const j = whole ? all.find(old(0.985)) : all.find(old(-1)) ?? soon.find(old(-1)) ?? all.find(old(0.94)), tile = j && free.pop()
      return j && tile !== undefined ? { ...j, key: name(j.c, j.age), tile, sun } : null
    },
    done({ key, tile, sun }: Job): void {
      const was = lies.get(key)
      if (was) free.push(was.tile)
      lies.set(key, { tile, sun })
    },
    drops(job: Job): void { free.push(job.tile) },
    /** The two between which a cloud is now; one of them may still be missing. */
    of: (c: Cloud): readonly [number | undefined, number | undefined] => [lies.get(name(c, c.step))?.tile, lies.get(name(c, c.step + 1))?.tile],
  }
}

export function heaps(gl: GL) {
  const can = floats(gl)
  let sheet: WebGLTexture | null = null, blocks: [WebGLTexture, WebGLTexture] | null = null, frame: WebGLFramebuffer | null = null
  let of: { body: Pass; shade: Pass; looks: Pass } | null = null
  let whose = tiles(COLS * ROWS)
  /** The one that is being made. */
  let work: { job: Job; go: Generator<void, void, void> } | null = null
  const told = new Float32Array(MOST_CLOUDS * 12)
  const smooth = (t: number): void => {
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(t, k, v)
  }
  const plain = (w: number, h: number): void => {
    gl.viewport(0, 0, w, h)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    whole(gl)
  }
  /** One tile, a piece at a time. `sun`: where the light comes from, as this cloud has it: x to the right, y up, z away from us. */
  function* makes(c: Cloud, age: number, tile: number, fleece: WebGLTexture, sun: V3): Generator<void, void, void> {
    const { body, shade, looks } = of!, [first, second] = blocks!, balls = new Float32Array(BALLS * 4), { torn, risen, thick } = bodyOf(c, age, balls)
    for (let z = 0; z < BZ; z += 8) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      plain(BX, BY)
      body.use()
      gl.uniform4fv(body.at('BALL'), balls)
      for (let i = z; i < z + 8; i++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, first, 0, i)
        gl.uniform1f(body.at('slice'), (i + 0.5) / BZ)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      yield
    }
    for (let z = 0; z < BZ; z += 8) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      plain(BX, BY)
      shade.use()
      bindTexture(gl, 1, first, gl.TEXTURE_3D)
      shade.int('body', 1)
      gl.uniform3f(shade.at('sun'), ...sun)
      for (let i = z; i < z + 8; i++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, second, 0, i)
        gl.uniform1f(shade.at('slice'), (i + 0.5) / BZ)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      yield
    }
    const STRIPS = 16
    for (let i = 0; i < STRIPS; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0)
      plain(W, H)
      const [x, y] = [(tile % COLS) * W, Math.floor(tile / COLS) * H]
      gl.viewport(x, y, W, H)
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(x, y + (i * H) / STRIPS, W, H / STRIPS)
      looks.use()
      bindTexture(gl, 1, second, gl.TEXTURE_3D)
      bindTexture(gl, 2, fleece, gl.TEXTURE_3D)
      looks.int('body', 1)
      looks.int('fleece', 2)
      gl.uniform3f(looks.at('sun'), ...sun)
      gl.uniform4f(looks.at('how'), torn, risen, c.seed * 3.7, thick)
      gl.uniform2f(looks.at('look_'), Math.sin(c.high), Math.cos(c.high))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.disable(gl.SCISSOR_TEST)
      yield
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  /** How much of each is there yet, and how far it has gone over from its one shape to the next: one whose tiles have only now been made comes softly, and one whose second tile is late does not jump. */
  const there = new Map<string, { much: number; step: number; over: number }>()
  let was = 0
  const me = {
    *load(): Generator<unknown, void, void> {
      if (sheet || !can) return
      of = { body: pass(gl, FULL, BODY), shade: pass(gl, FULL, SHADE), looks: pass(gl, FULL, LOOKS) }
      sheet = gl.createTexture()!
      openTexture(gl, sheet)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W * COLS, H * ROWS)
      smooth(gl.TEXTURE_2D)
      blocks = [0, 1].map(() => {
        const tex = gl.createTexture()!
        openTexture(gl, tex, gl.TEXTURE_3D)
        gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RG16F, BX, BY, BZ)
        smooth(gl.TEXTURE_3D)
        return tex
      }) as [WebGLTexture, WebGLTexture]
      frame = gl.createFramebuffer()
    },
    /** What the heaven has at that hour and second. `whole`: whoever asks wants this very picture, with all there is in it; else a piece or two of a tile are made in each. `sun`: towards what lights them. */
    look(at: number, seconds: number, eye: V3, fleece: WebGLTexture | null, sun: V3, whole: boolean): void {
      me.show(cloudsAt(at, seconds, eye), fleece, sun, whole, seconds)
    },
    /** The same for these. */
    show(clouds: readonly Cloud[], fleece: WebGLTexture | null, sun: V3, whole: boolean, seconds: number): void {
      told.fill(0)
      if (!sheet || !fleece) return
      const since = Math.min(0.1, Math.max(0, seconds - was))
      was = seconds
      if (work && !whose.asked(clouds, work.job.key)) { whose.drops(work.job); work = null }
      // As many pieces in a second on a slow machine as on a quick one, and more as long as one that should be seen is missing.
      for (let left = whole ? Infinity : clouds.some((c) => whose.of(c).includes(undefined)) ? 6 : Math.ceil(since * PIECES) || 1; left > 0; left--) {
        if (!work) {
          const job = whose.next(clouds, sun, whole)
          if (!job) break
          const a = Math.atan2(job.c.at[2], job.c.at[0]), x = -Math.sin(a), z = Math.cos(a)
          work = { job, go: makes(job.c, job.age, job.tile, fleece, [sun[0] * x + sun[2] * z, sun[1], sun[0] * Math.cos(a) + sun[2] * Math.sin(a)]) }
        }
        const knew = drawnWith(gl)
        if (work.go.next().done) { whose.done(work.job); work = null }
        // Three programs make one, and each of them for the first time is enough for one picture.
        if (!whole && drawnWith(gl) > knew) break
      }
      for (const id of there.keys()) if (!clouds.some((c) => c.id === id)) there.delete(id)
      let i = 0
      for (const c of clouds) {
        const [a, b] = whose.of(c), had = there.get(c.id) ?? { much: 0, step: c.step, over: 0 }
        if (a === undefined && b === undefined) { there.delete(c.id); continue }
        const to = a === undefined || b === undefined ? 0 : c.over, over = whole ? to : Math.min(to, (had.step === c.step ? had.over : 0) + since * 0.8), much = whole ? 1 : Math.min(1, had.much + since / 1.5)
        there.set(c.id, { much, step: c.step, over })
        told.set([...c.at, c.size, a ?? b!, b ?? a!, over, c.air, c.wide, c.much * much, c.gone, c.glows], i++ * 12)
      }
    },
    /** Where each of them stands, for the sky; the sheet itself lies where index.ts puts it. */
    dress(p: Pass): void { gl.uniform4fv(p.at('HEAP'), told) },
    sheet: () => sheet,
    dispose(): void {
      for (const t of [sheet, ...(blocks ?? [])]) gl.deleteTexture(t)
      gl.deleteFramebuffer(frame)
      for (const p of Object.values(of ?? {})) p.dispose()
      sheet = blocks = frame = of = null
      whose = tiles(COLS * ROWS)
      there.clear()
      work = null
    },
  }
  return me
}
