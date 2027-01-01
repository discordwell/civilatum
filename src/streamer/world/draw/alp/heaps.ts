// The clouds over the peaks (alp/clouds.ts says which there are, how old each is and where it stands). Nobody marches through them in a picture: each is worked out now and then into a tile of one sheet, a strip of it in each picture, and the sky (sky.ts)
// lays the tiles where the clouds are. A tile has no colours but what light does there, so it serves for every hour: how much of the sun gets to what one sees (r) and how much comes through by many ways (g), how open it is to the sky (b), how thick it is (a).
// Of each cloud there are two tiles, one of a moment ago and one of a moment ahead, and it goes over from the one into the other: so it boils up and frays without anybody seeing a step.
//
// How a tile is made: its body is some balls that have run together (`BODY`), in a small block of space, with what the sun has to come through to each point of it (`SHADE`); then one looks through that, and wool in three sizes makes cauliflower of it (`LOOKS`).
import { BALLS, bodyOf, cloudsAt, MOST_CLOUDS, type Cloud } from '../../alp/clouds'
import type { V3 } from '../../types'
import { bindTexture, floats, FULL, openTexture, pass, whole, type GL, type Pass } from '../gpu'

/** Points of a tile, tiles in a row and rows; and of the block of space a body stands in. */
const W = 384, H = 256, COLS = 5, ROWS = 5, BX = 64, BY = 40, BZ = 32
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
    float way=(thick+near_*2.1)*how.w;
    float gone=1.-exp(-smoothstep(-.01,.035,m)*how.w*27.*by);
    one+=T*gone*exp(-way*9.); many+=T*gone*exp(-way*2.9);
    // Open to the sky above, and the less the deeper in a fold: a lump is lighter than the seam beside it.
    open_+=T*gone*clamp(.06+.84*smoothstep(-.05,.85,p.y)+1.7*(.06-m),.0,1.);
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
    vec3 lit=alpHeap.rgb*(once*m.r*.5+often*m.g*.22)+(alpHollow.rgb*.55+sky_*.45)*m.b+(alpHollow.rgb*vec3(.34,.4,.5)+alpCrest.rgb*.018)*(m.a-m.b*.6);
    lit=mix(lit,sky_*m.a,b.w);
    // Lightning in it: the light comes from deep inside, out of one of its heads.
    if(e.w>0.){ vec2 o=(q-vec2(.56,.5))*vec2(2.1,1.7); lit+=vec3(.42,.46,.72)*e.w*(m.g*.55+m.b*.8+.1*m.a)*exp(-dot(o,o)*2.6); }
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
  return c+alpFlare.rgb*much*k*.16*alpPeakSky.w*exp(-max(d.y,0.)*3.);
}
`

export function heaps(gl: GL) {
  const can = floats(gl)
  let sheet: WebGLTexture | null = null, blocks: [WebGLTexture, WebGLTexture] | null = null, frame: WebGLFramebuffer | null = null
  let of: { body: Pass; shade: Pass; looks: Pass } | null = null
  /** What lies in which tile, and which is being made: that work, and for whom it is. */
  const lies = new Map<string, { tile: number; sun: V3 }>(), free: number[] = []
  let work: { key: string; tile: number; go: Generator<void, void, void> } | null = null
  const told = new Float32Array(MOST_CLOUDS * 12)
  const empty = (tex: WebGLTexture, t: number): void => {
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(t, k, v)
    void tex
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
  /** How much of each is there yet: one whose tiles have only now been made comes softly. */
  const there = new Map<string, number>()
  const me = {
    *load(): Generator<unknown, void, void> {
      if (sheet || !can) return
      of = { body: pass(gl, FULL, BODY), shade: pass(gl, FULL, SHADE), looks: pass(gl, FULL, LOOKS) }
      sheet = gl.createTexture()!
      openTexture(gl, sheet)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W * COLS, H * ROWS)
      empty(sheet, gl.TEXTURE_2D)
      blocks = [0, 1].map(() => {
        const tex = gl.createTexture()!
        openTexture(gl, tex, gl.TEXTURE_3D)
        gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RG16F, BX, BY, BZ)
        empty(tex, gl.TEXTURE_3D)
        return tex
      }) as [WebGLTexture, WebGLTexture]
      frame = gl.createFramebuffer()
      for (let i = 0; i < COLS * ROWS; i++) free.push(i)
    },
    /** What the heaven has at that hour and second. `whole`: whoever asks wants this very picture, with all there is in it; else a piece or two of a tile are made in each. `sun`: towards what lights them. */
    look(at: number, seconds: number, eye: V3, fleece: WebGLTexture | null, sun: V3, whole: boolean): void {
      const clouds = cloudsAt(at, seconds, eye)
      me.show(clouds, fleece, sun, whole ? Infinity : clouds.every((c) => lies.has(`${c.id}/${c.step}`) && lies.has(`${c.id}/${c.step + 1}`)) ? 1 : 4)
    },
    /** The same for these. `steps`: so many pieces. */
    show(clouds: readonly Cloud[], fleece: WebGLTexture | null, sun: V3, steps: number): void {
      told.fill(0)
      if (!sheet || !fleece) return
      const wants: { key: string; c: Cloud; age: number }[] = []
      for (const c of clouds) for (const n of [c.step, c.step + 1, c.step + 2]) wants.push({ key: `${c.id}/${n}`, c, age: n })
      const asked = new Set(wants.map((w) => w.key))
      for (const [key, { tile, sun: [x, y, z] }] of lies) if (!asked.has(key) || x * sun[0] + y * sun[1] + z * sun[2] < 0.985) { lies.delete(key); free.push(tile) }
      if (work && !asked.has(work.key)) { free.push(work.tile); work = null }
      // First what is to be seen now, then what comes next.
      const now = wants.filter((w) => w.age < w.c.step + 2), next = wants.filter((w) => w.age === w.c.step + 2)
      for (let left = steps; left > 0; left--) {
        if (!work) {
          const w = [...now, ...(steps === Infinity ? [] : next)].find((w) => !lies.has(w.key))
          const tile = w && free.pop()
          if (!w || tile === undefined) break
          const a = Math.atan2(w.c.at[2], w.c.at[0]), x = -Math.sin(a), z = Math.cos(a), s: V3 = [sun[0] * x + sun[2] * z, sun[1], sun[0] * Math.cos(a) + sun[2] * Math.sin(a)]
          work = { key: w.key, tile, go: makes(w.c, w.age, tile, fleece, s) }
        }
        if (work.go.next().done) { lies.set(work.key, { tile: work.tile, sun }); work = null }
      }
      for (const id of there.keys()) if (!clouds.some((c) => c.id === id)) there.delete(id)
      let i = 0
      for (const c of clouds) {
        const a = lies.get(`${c.id}/${c.step}`), b = lies.get(`${c.id}/${c.step + 1}`)
        if (a === undefined && b === undefined) continue
        const much = Math.min(1, (there.get(c.id) ?? 0) + (steps === Infinity ? 1 : 1 / 90))
        there.set(c.id, much)
        told.set([...c.at, c.size, (a ?? b!).tile, (b ?? a!).tile, c.over, c.air, c.wide, c.much * much, c.gone, c.glows], i++ * 12)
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
      lies.clear()
      free.length = 0
      work = null
    },
  }
  return me
}
