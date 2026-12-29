// The last service. Cold glazed brick, red enamel and islands of tungsten in the rain.
import { poseOf, type Ghoul } from '../bodies'
import { apart, healthShare, hudBoxes, hudUnit, toPicture } from '../hud'
import type { Frame, MakeLook, Waits } from '../look'
import { CEILING, COLS, OPENINGS, ROWS, SOLIDS, type Point3 } from '../map'
import { Quads, multiply, perspective, program, unitBox, viewOf } from './gl'

type V = Point3
type RGB = readonly [number, number, number]
const v = (x: number, y: number, z: number): V => ({ x, y, z })
const X = v(1, 0, 0)
const Y = v(0, 1, 0)
const Z = v(0, 0, 1)
const { cos, sin, PI, max, min, abs } = Math
const sat = (x: number) => min(1, max(0, x))
const mix = (a: number, b: number, u: number) => a + (b - a) * u
const mul = (a: V, s: number) => v(a.x * s, a.y * s, a.z * s)
const add = (a: V, b: V, s = 1) => v(a.x + s * b.x, a.y + s * b.y, a.z + s * b.z)
const unit = (a: V) => mul(a, 1 / (Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) || 1))
const cross = (a: V, b: V) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
const rgb = (h: number): RGB => [h >> 16 & 255, h >> 8 & 255, h & 255].map(c => c / 255) as [number, number, number]
const lamps = [
  [8.2, 10.8, 1], [16.7, 6.7, 0], [4, 5.7, 0], [11.8, 3.2, 1],
  [22.6, 6.5, 1], [24, 12, 0], [5.7, 16.6, 1], [17.5, 16.5, 0],
]
const signs = ['07  NIGHT LINE', 'DEPOT', 'WORKS  ›', 'NO EXIT', '07', 'MIND THE STEP', 'B', '←  HALL']

const vert = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 tint;
layout(location=3) in float kind;
layout(location=4) in mat4 model;
layout(location=8) in vec4 paint;
uniform mat4 vp;
uniform highp int mode;
uniform float clockTime,fail;
uniform vec2 screen;
out vec3 P,N,C;
out vec2 st;
flat out float matID;
void main(){
  P=pos; N=norm; C=tint; matID=kind; st=pos.xy;
  if(mode==4){
    // Static quads carry a centre in norm and a phase in pos.z. Only match time advances them.
    P=norm;
    vec2 radius=vec2(0.);
    if(kind<2.){
      float t=pos.z+clockTime*.51;
      P+=vec3(.19*sin(t),.24*sin(t*.63),.15*cos(t*.81));
      C*=(.57+.39*cos(t*1.4))*(kind==1.?fail:1.);
      radius=vec2(.009+.004*sin(pos.z));
    }else{
      float t=mod(clockTime+pos.z,5.7+.31*pos.z);
      if(kind==2.){
        P.y-=4.9*t*t;
        radius=vec2(.009,.015+.063*t);
      }else{
        t-=.86;
        P.y=.014;
        P.xz+=st*(.026+.29*t);
        C*=1.-smoothstep(.0,.81,t);
        if(t<0.||t>.81) P.y=-1.;
      }
    }
    gl_Position=vp*vec4(P,1.);
    float depth=gl_Position.w;
    C*=smoothstep(.4,1.35,depth)*(1.-smoothstep(6.,13.,depth));
    if(kind<3.){
      vec2 size=max(radius,vec2(depth*2.1/screen.y));
      gl_Position.xy+=st*size*vec2(screen.y/screen.x,1.);
    }
    return;
  }
  if(mode!=0){
    P=(model*vec4(pos,1.)).xyz;
    mat3 m=mat3(model);
    vec3 sizes=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
    N=normalize(m*(norm/max(sizes,vec3(1.0e-10))));
    C=paint.rgb; matID=paint.a;
    // Lock weave and tooling marks to the part as it moves.
    vec3 a=abs(norm);
    st=a.y>.65?pos.xz:(a.x>.65?pos.zy:pos.xy);
  }
  gl_Position=vp*vec4(P,1.);
}`

const frag = `
in vec3 P,N,C;
in vec2 st;
flat in float matID;
uniform highp int mode;
uniform vec3 eye,muzzle;
uniform float flash,clockTime,fail,downed;
uniform vec4 wound;
uniform vec2 screen;
uniform sampler2D grain,plan,printMap;
out vec4 color;
float sq(float a){return a*a;}
float joint(vec2 uv,vec2 aa,float width){
  vec2 d=abs(fract(uv+.5)-.5);
  vec2 f=smoothstep(vec2(width)-aa,vec2(width)+aa+.001,d);
  return mix(min(f.x,f.y),1.,smoothstep(.19,.65,max(aa.x,aa.y)));
}
void lamp(vec3 src,vec3 tint,vec3 n,vec3 r,float shine,inout vec3 lit,inout vec3 spec){
  vec3 l=src-P;
  float d=dot(l,l)+.03;
  vec3 dir=l*inversesqrt(d);
  float pool=max(0.,1.-d*.018)/(1.+d*.24);
  lit+=tint*(.13+.87*max(dot(dir,n),0.))*pool;
  float h=max(dot(dir,r),0.);
  float h8=sq(sq(sq(h)));
  spec+=tint*pool*h8*(.11+shine*sq(sq(h8))*1.8);
}
void main(){
  int id=int(matID+.5);
  if(mode==4){
    float d=dot(st,st);
    float a=sq(max(0.,1.-d));
    if(id==3){
      float aa=max(.035,fwidth(d));
      a=(1.-smoothstep(.025,.063+aa,abs(d-.72)))*min(1.,.15/aa);
    }
    color=vec4(C*a,0.);
    if(downed>.5) color.rgb=vec3(dot(color.rgb,vec3(.18,.55,.07)));
    return;
  }
  if(mode==3){
    vec2 q=st*2.;
    float d=dot(q,q);
    float fade=max(0.,1.-d);
    if(id==3){
      // A ribbon of suspended water. Both ends vanish into the sill light and its footprint.
      vec2 drift=vec2(clockTime*.064,clockTime*.022);
      float vapour=texture(grain,st*vec2(.56,1.3)+drift).r;
      float shaft=(1.-smoothstep(.33,.99,abs(q.x)))*(1.-smoothstep(.42,1.,abs(q.y)));
      color=vec4(C*shaft*(.42+.85*vapour),0.);
    }
    else if(id==1){
      // As the body settles, spread contact along the full spine instead of darkening the hips.
      float along=sq(q.y);
      float trail=max(0.,1.-sq(q.x)-sq(along));
      float occlusion=mix(.69*sq(fade),.39*sq(trail),C.r);
      color=vec4(vec3(.012,.024,.04)*occlusion,occlusion);
    }
    else if(id==2) color=vec4(C*fade*fade,fade*fade*.28);
    else color=vec4(C*fade*fade/(1.+d*12.),0.);
    if(downed>.5) color.rgb=vec3(dot(color.rgb,vec3(.18,.55,.07)));
    return;
  }
  vec3 n=normalize(N);
  vec3 e=eye-P;
  float dist=length(e);
  vec3 V=e/max(.0001,dist);
  vec3 r=reflect(-V,n);
  bool gun=mode==2;
  bool body=mode==1;
  bool floorMat=mode==0 && id==1;
  vec3 base=C;
  vec3 an=abs(n);
  vec2 uv=an.y>.65?P.xz:(an.x>.65?P.zy:P.xy);
  vec2 tc=mode==0?uv:st;
  vec3 grit=texture(grain,tc*2.8).rgb;
  float fleck=grit.g*.58+grit.b*.42;
  float shine=id==2?.47:.045;
  float ao=1.;
  float bounce=0.;
  vec3 glow=vec3(0.);
  vec3 site=texture(plan,(P.xz+n.xz*.065)/vec2(28.,20.)).rgb;
  if(mode==0){
    ao=mix(.36,1.,site.r);
    if(!floorMat) ao=mix(ao,1.,smoothstep(0.,1.6,P.y))*(.58+.42*smoothstep(0.,.56,P.y));
    float drip=texture(grain,uv*vec2(3.6,.17)).g;
    float runnel=smoothstep(.68,.86,drip+.14*(fleck-.5));
    if(id==0){
      float stripe=step(1.42,P.y)-step(1.53,P.y);
      bool glazed=P.y<1.59 && an.y<.5;
      vec2 tile=uv*(glazed?vec2(2.7,5.):vec2(1.94,4.));
      vec2 aa=fwidth(uv)*vec2(1.6,3.);
      tile.x+=.5*mod(floor(tile.y),2.);
      float seam=joint(tile,aa,glazed?.022:.013);
      if(glazed){
        base=mix(vec3(.14,.33,.35),vec3(.8,.62,.32),stripe);
        shine=.24;
      }
      // Worn glaze on the lips of the bricks, rust washing out under the steel cornice.
      float lip=seam-joint(tile,aa,.049);
      if(an.y<.5) bounce=(.62+.43*an.x+.44*smoothstep(.14,1.8,P.y))*(1.+1.5*lip);
      base*=1.-(glazed?.51:.23)*(1.-seam)+lip*.32*smoothstep(.49,.67,fleck);
      float rust=runnel*smoothstep(2.66,3.47,P.y);
      base*=1.-rust*vec3(.21,.39,.5);
      base*=1.-.42*smoothstep(3.26,4.,P.y)-.36*(1.-smoothstep(.12,.68,P.y))*(.5+fleck);
    }
    if(floorMat){
      vec2 grid=uv*.64;
      vec2 aa=fwidth(grid)*.6;
      float seam=joint(grid,aa,.006);
      float wet=1.-joint(grid,aa,.08+.077*(grit.r-.5));
      base*=(1.-.12*wet)*(.62+.38*seam);
      float track=abs(P.z-7.5);
      float yellow=step(abs(track-2.05),.046)*step(P.x,19.);
      yellow+=step(abs(P.x-18.38),.046)*step(P.z,14.);
      yellow+=step(abs(P.z-15.53),.045)*step(.35,fract(P.x*.88));
      base=mix(base,vec3(.87,.56,.19),min(yellow,1.)*smoothstep(.22,.5,fleck));
      shine=.22+wet*.6;
      r=normalize(r+(grit-.5)*.095);
    }else if(id==3){
      base=vec3(.035,.074,.096)+vec3(.12,.24,.29)*smoothstep(-.6,.65,r.y);
      base+=vec3(.15,.21,.21)*smoothstep(.89,.94,fract(r.x*.8+r.z*.7+r.y*.46));
      base*=.93-.26*runnel;
      shine=.82;
    }else if(id==21){
      // The folded edge of a column catches the skylight, even on its dark side.
      float corner=abs(fract(uv.x)-.5);
      bounce=.78+.85*an.x+smoothstep(.37,.5,corner)+2.*smoothstep(.466,.492,corner);
    }else if(id==22){
      bounce=.5+1.75*an.y;
    }else if(id==6){
      float rust=1.-smoothstep(.03,.24,fleck+.085*(drip-.5));
      base=mix(base,vec3(.37,.19,.104),rust);
      base*=1.-.21*runnel;
      shine=.27;
    }else if(id==7){
      base*=mix(.12,1.,step(.46,fract((uv.x+uv.y*.74)*3.)));
    }else if(id>=10 && id<18){
      vec2 t=vec2(C.r,(float(id-10)+C.g)*.125);
      base=texture(printMap,t).rgb;
      glow=base*(id==10?.75:.28);
    }else if(id==20){
      float rain=texture(grain,uv*vec2(4.,.08)+vec2(0.,clockTime*.64)).g;
      glow=vec3(.29,.69,.92)*(.94+.21*rain)*max(.38,1.69-P.y*.33);
      base=vec3(0.);
    }
  }else if(id==0){
    // Tailoring follows the limb. A piping seam and compression folds at either end.
    float hem=abs(st.y)+.041*st.x;
    float crease=abs(hem-.373-.057*abs(st.x));
    float thread=abs(abs(st.x)-.273);
    float detail=1.-smoothstep(.009,.055,fwidth(st.y));
    base*=1.+detail*(.17*(1.-smoothstep(.0,.044,crease))
      -.27*(1.-smoothstep(.0,.022,abs(crease-.045)))
      -.21*(1.-smoothstep(.003,.016,thread)));
  }else if(body && id==6){
    base*=.93+.11*grit.r-.24*smoothstep(.66,.83,fleck);
  }else if(gun && id==2){
    float scuff=texture(grain,vec2(st.x*4.3,st.y*.39)).g;
    float edgeWear=smoothstep(.414,.495,max(abs(st.x),abs(st.y)));
    base=mix(base,vec3(.79,.83,.81),(.14+.46*fleck)*edgeWear+.26*smoothstep(.78,.92,scuff));
  }
  if(id==5){
    float fibre=texture(grain,tc*vec2(.34,4.3)).g;
    base*=.84+.32*fibre;
  }
  if(id==4 || id==8){
    glow=C*(id==8?fail:1.);
    base=vec3(0.);
  }
  base*=.91+.18*fleck;
  vec3 lit=vec3(.15,.215,.29)+n.y*vec3(.055,.075,.09);
  vec3 spec=vec3(0.);
  float rim=1.-clamp(dot(n,V),0.,1.);
  if(gun){
    lit=vec3(.33,.39,.5)+max(dot(n,normalize(vec3(-.65,.8,.27))),0.)*vec3(.55,.8,.91);
    lit+=vec3(1.,.53,.24)*max(0.,dot(n,normalize(vec3(.84,.39,-.6))));
    spec=shine*(vec3(.48,.72,.9)*smoothstep(.64,.84,r.y)+vec3(.87,.52,.23)*smoothstep(.72,.86,r.x));
    spec+=shine*vec3(.6,.78,.88)*sq(rim);
    if(flash>0.){
      vec3 ray=muzzle-P;
      float k=flash/(1.+dot(ray,ray)*48.);
      float edge=max(sq(rim),max(0.,dot(n,normalize(ray))));
      spec+=vec3(.59,.26,.064)*k*edge*(.48+shine);
    }
  }else{
    vec3 amber=vec3(2.45,1.17,.48);
    vec3 ice=vec3(.49,1.34,1.83);
    ${lamps.map(([x, z, warm], i) =>
      `lamp(vec3(${x.toFixed(2)},3.37,${z.toFixed(2)}),${warm ? 'amber' : 'ice'}${i === 1 ? '*fail' : ''},`
      + 'n,r,shine,lit,spec);'
    ).join('\n    ')}
    lit+=site.g*vec3(.48,1.19,1.86)*(.68+.32*n.y);
    lit+=vec3(.24,.28,.29)*max(dot(n,V),0.)/(1.+dist*dist*.13);
    float facing=max(dot(n,V),0.);
    float pulse=flash*(.19+facing)/(1.+dist*dist*.44);
    if(body){
      lit+=vec3(.36,.37,.36);
      spec+=sq(rim)*vec3(.14,.33,.38)*(.72+n.y*.48);
      spec+=site.g*sq(rim)*vec3(.24,.71,.95);
      // The fraction of the instance material carries an 80 ms hit envelope.
      float hit=4.*fract(matID);
      lit+=vec3(1.,.48,.15)*(.27*pulse+hit*(.26+.64*facing));
      spec+=vec3(.24,.105,.024)*hit*rim;
      if(id==6){
        float close=1.-smoothstep(1.3,2.2,dist);
        lit+=close*vec3(.14,.18,.17)*dot(n,vec3(.43,.8,.32));
        spec+=close*vec3(.05,.087,.1)*smoothstep(.5,.85,rim);
      }
      if(id==9) spec*=.09;
    }else{
      lit+=vec3(1.,.52,.19)*pulse*3.8;
      float shade=1.-smoothstep(.26,.68,lit.g);
      glow+=vec3(.023,.05,.065)*bounce*shade*(.75+.25*ao);
    }
    if(floorMat){
      lit+=vec3(.086,.108,.12);
      spec+=vec3(.06,.17,.23)*shine*(site.g+rim)+site.b*vec3(.14,.36,.52);
    }
  }
  vec3 col=(base*lit+spec)*ao+glow;
  col=col/(.89+col*.34);
  if(!gun){
    float mist=1.-exp(-.032*dist);
    if(body) mist*=.58;
    col=mix(col,vec3(.098,.19,.245)+vec3(.045,.08,.09)*site.g,mist);
  }
  vec2 edge=gl_FragCoord.xy/screen-.5;
  col*=1.045-.55*dot(edge,edge);
  col+=vec3(.009,.013,.023);
  if(downed>.5){
    float luma=dot(col,vec3(.25,.64,.11));
    col=mix(vec3(luma),col,.14)*(.9-.61*smoothstep(.034,.43,dot(edge,edge)));
  }
  if(wound.z>0.){
    vec2 border=smoothstep(vec2(.24),vec2(.52),abs(edge));
    vec2 side=border*max(vec2(0.),sign(edge)*wound.xy);
    float red=1.-(1.-side.x)*(1.-side.y);
    float blink=wound.w*(1.-(1.-border.x)*(1.-border.y));
    vec3 tint=mix(vec3(1.,.08,.036),vec3(1.,.78,.7),blink);
    col=mix(col,tint,max(.45*wound.z*red,.39*blink));
  }
  color=vec4(col,1.);
}`

// Periodic mist, fine grain and aggregate, filtered down to the smallest mip.
function textures(gl: WebGL2RenderingContext) {
  const all: WebGLTexture[] = []
  function alloc(tile = false) {
    const tex = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE0 + all.length)
    all.push(tex)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    const wrap = tile ? gl.REPEAT : gl.CLAMP_TO_EDGE
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  }
  let seed = 241
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) >>> 24)
  const data = new Uint8Array(256 * 256 * 4)
  const src = new Uint8Array(256 * 256)
  for (let i = 0; i < src.length; i++) src[i] = rand()
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const k = 4 * (y * 256 + x)
    for (let c = 0; c < 3; c++) {
      const n = [32, 4, 1][c]
      const a = x / n | 0
      const b = y / n | 0
      const i = (a + 1) % (256 / n)
      const j = (b + 1) % (256 / n)
      const u = x / n - a
      const t = y / n - b
      data[k + c] = (src[b * 256 + a] * (1 - u) + src[b * 256 + i] * u) * (1 - t)
        + (src[j * 256 + a] * (1 - u) + src[j * 256 + i] * u) * t
    }
    data[k + 3] = 255
  }
  alloc(true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.generateMipmap(gl.TEXTURE_2D)

  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')!
  const upload = () => {
    alloc()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
    gl.generateMipmap(gl.TEXTURE_2D)
  }
  canvas.width = COLS * 16
  canvas.height = ROWS * 16
  c.scale(16, 16)
  c.fillStyle = '#f00'
  c.fillRect(0, 0, COLS, ROWS)
  // Occlusion around foundations. The green channel stores light spilling through the apertures.
  c.fillStyle = '#000'
  for (const b of SOLIDS) if (!b.y0) {
    for (let i = 10; i >= 0; i--) {
      c.globalAlpha = .12
      const r = i * .075
      c.fillRect(b.x0 - r, b.z0 - r, b.x1 - b.x0 + 2 * r, b.z1 - b.z0 + 2 * r)
    }
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'lighter'
  for (const o of OPENINGS) {
    const g = c.createRadialGradient(o.x, o.z, 0, o.x, o.z, 4.8)
    g.addColorStop(0, '#0f0')
    g.addColorStop(.4, '#084500')
    g.addColorStop(1, '#000')
    c.fillStyle = g
    c.fillRect(o.x - 5, o.z - 5, 10, 10)
    // Blue stores the splayed footprint of the light beyond the sill. Keep the ambient occlusion in red.
    c.save()
    c.translate(o.x, o.z)
    c.rotate(Math.atan2(o.dz, o.dx))
    const pool = c.createLinearGradient(.59, 0, 3.68, 0)
    pool.addColorStop(0, '#000')
    pool.addColorStop(.24, '#0000ff')
    pool.addColorStop(.62, '#00009c')
    pool.addColorStop(1, '#000')
    c.fillStyle = pool
    c.globalAlpha = .1
    for (let j = 0; j < 10; j++) {
      const r = .34 + j * .029
      c.beginPath()
      c.moveTo(.59, -r)
      c.lineTo(3.68, -r * 1.84)
      c.lineTo(3.68, r * 1.84)
      c.lineTo(.59, r)
      c.fill()
    }
    c.restore()
  }
  upload()
  canvas.width = 512
  canvas.height = 768
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '900 72px "Archivo Variable"'
  signs.forEach((s, i) => {
    c.fillStyle = i === 3 ? '#922d19' : '#0a1b20'
    c.fillRect(0, 96 * i, 512, 96)
    c.fillStyle = i === 0 ? '#ffc664' : '#fff1c9'
    c.fillText(s, 256, i * 96 + 50, 482)
  })
  upload()
  return () => all.forEach(t => gl.deleteTexture(t))
}

// A profile revolved about Y, with flat facets to catch strips of light on the bevels.
function profile(rings: number[][], cut = .414) {
  const q = new Quads()
  const white = rgb(0xffffff)
  const a = cut * .5
  const edge = [[.5, a], [a, .5], [-a, .5], [-.5, a], [-.5, -a], [-a, -.5], [a, -.5], [.5, -a]]
  for (let j = 0; j < rings.length - 1; j++) {
    const p = (i: number, k: number) => {
      const [x, z] = edge[i % 8]
      const [y, w] = rings[k]
      return v(x * w, y, z * w)
    }
    for (let i = 0; i < 8; i++) {
      const b = p(i, j)
      const c = p(i, j + 1)
      const d = p(i + 1, j + 1)
      const e = p(i + 1, j)
      const n = unit(cross(add(c, b, -1), add(d, c, -1)))
      q.quad(b, c, d, e, rings[j + 1][1] ? n : Y, white)
    }
  }
  return q
}
const tube = () => profile([[-.5, 0], [-.5, 1], [.5, 1], [.5, 0]])
const ink = rgb(0x17212a)
const iron = rgb(0x3b4851)
const alloy = rgb(0x92a5a5)
const ochre = rgb(0xe49a3e)
const ivory = rgb(0xe6d9b4)
const red = rgb(0xbd3625)
const green = rgb(0x275058)
const wood = rgb(0x97623c)
const tar = rgb(0x100e17)
const brass = rgb(0xca8841)
const sides = [-1, 1]

function station(gl: WebGL2RenderingContext) {
  const q = new Quads()
  const cylinder = tube()
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, m = 2) =>
    q.box({ x0: x - w / 2, y0: y - h / 2, z0: z - d / 2, x1: x + w / 2, y1: y + h / 2, z1: z + d / 2 }, c, m)
  function pipe(a: V, b: V, dia: number, col: RGB, m = 2) {
    const y = add(b, a, -1)
    const h = unit(y)
    const x = unit(cross(h, abs(h.x) > .9 ? Z : X))
    const z = cross(x, h)
    const verts = cylinder.verts
    for (let i = 0; i < verts.length; i += 10) {
      const p = add(add(add(a, x, verts[i] * dia), y, .5 + verts[i + 1]), z, verts[i + 2] * dia)
      const n = add(add(mul(x, verts[i + 3]), h, verts[i + 4]), z, verts[i + 5])
      q.verts.push(p.x, p.y, p.z, n.x, n.y, n.z, ...col, m)
    }
  }
  function panel(x: number, z: number, nx: number, nz: number) {
    const point = (u: number, y: number, t: number) => v(x + u * nz + nx * t, y, z - nx * u + nz * t)
    function slab(u: number, y: number, t: number, w: number, h: number, d: number, c: RGB, m = 2) {
      const p = point(u, y, t)
      box(p.x, y, p.z, nx ? d : w, h, nx ? w : d, c, m)
    }
    function sign(u: number, y: number, t: number, w: number, h: number, index: number) {
      slab(u, y, t - .013, w + .04, h + .04, .024, iron)
      const start = q.verts.length
      const p = (a: number, b: number) => point(u + a * w / 2, y + b * h / 2, t)
      q.quad(p(-1, 1), p(1, 1), p(1, -1), p(-1, -1), v(nx, 0, nz), ink, 10 + index)
      for (let i = 0; i < 6; i++) {
        q.verts[start + i * 10 + 6] = [0, 1, 1, 0, 1, 0][i]
        q.verts[start + i * 10 + 7] = [0, 0, 1, 0, 1, 1][i]
      }
    }
    function disc(u: number, y: number, t: number, d: number, width: number, color: RGB) {
      pipe(point(u, y, t), point(u, y, t + width), d, color)
    }
    return { slab, point, sign, disc }
  }
  // Track bed, double flanged rails and inspection studs.
  box(COLS / 2, -.052, ROWS / 2, COLS + 6, .1, ROWS + 6, rgb(0x53616a), 1)
  box(14, CEILING + .051, 10, 28, .1, 20, rgb(0x404c56), 0)
  for (const s of sides) {
    const z = 7.5 + s * .93
    box(10, .001, z, 18, .006, .205, tar)
    box(10, .006, z, 18, .011, .086, alloy)
    for (let i = 1; i < 19; i++) {
      box(i, .007, z + s * .1, .089, .012, .09, iron)
      box(i, .002, 7.5 + s * 1.91, .32, .005, .058, ochre, 6)
    }
  }
  for (const b of SOLIDS) {
    const w = b.x1 - b.x0
    const d = b.z1 - b.z0
    const x = b.x0 + w / 2
    const z = b.z0 + d / 2
    const h = b.y1
    if (b.kind === 'tram') {
      box(x, .32, z, w - .05, .64, d - .08, ink)
      box(x, .994, z, w, .756, d, red, 6)
      box(x, 2.085, z, w, 1.43, d, ivory, 6)
      box(x, 2.88, z, w - .02, .24, d - .025, green, 6)
      for (const s of sides) {
        for (const end of [false, true]) {
          const width = end ? d : w
          const f = end ? panel(x + s * w / 2, z, s, 0) : panel(x, z + s * d / 2, 0, s)
          const { slab, disc, sign, point } = f
          slab(0, .627, .01, width, .107, .045, iron)
          slab(0, .764, .009, width, .027, .023, ochre)
          slab(0, 1.294, .008, width, .047, .024, ivory, 6)
          slab(0, 1.397, .011, width, .066, .03, red, 6)
          slab(0, 2.744, .018, width, .071, .045, iron)
          const window = (u: number, span: number, y: number, height: number) => {
            slab(u, y, .013, span, height, .033, ink)
            slab(u, y, .031, span - .064, height - .072, .008, green, 3)
            slab(u, y + height * .25, .041, span - .018, .028, .018, iron)
            slab(u, y - height / 2, .034, span + .02, .037, .035, alloy)
          }
          if (end) {
            for (const side of sides) {
              window(.676 * side, 1.274, 1.98, .99)
              disc(side * .99, 1.044, .01, .335, .032, ink)
              disc(side * .99, 1.044, .04, .255, .022, alloy)
              disc(side * .99, 1.044, .06, .2, .008, rgb(0x59584d))
              pipe(point(side * .33, 1.5, .049), point(side * .92, 1.96, .049), .032, ink)
            }
            sign(0, 2.607, .039, 1.42, .209, 0)
            sign(0, 1, .031, .565, .256, 4)
            slab(0, .49, .04, 2.62, .16, .055, iron)
          } else {
            for (let i = -2; i <= 2; i++) window(i * 1.084, .986, 2.02, 1.113)
            sign(0, 2.631, .052, 1.71, .214, 0)
            sign(0, 1.047, .034, .61, .275, 4)
            for (const side of sides) {
              const u = side * 3.531
              slab(u, 1.437, .012, 1.422, 2.377, .037, ink)
              for (const a of sides) {
                const at = u + a * .349
                slab(at, 1.47, .032, .656, 2.24, .021, green, 6)
                slab(at, 2.01, .047, .51, .95, .012, ink)
                slab(at, 2.01, .055, .443, .88, .009, green, 3)
                slab(u + a * .076, 1.15, .058, .025, .37, .038, brass)
                slab(at, .455, .05, .62, .066, .02, ochre, 7)
                const wheel = side * 2.04 + a * .45
                disc(wheel, .317, -.035, .623, .054, tar)
                disc(wheel, .317, .018, .49, .022, iron)
                disc(wheel, .317, .04, .236, .024, ink)
                disc(wheel, .317, .063, .146, .009, brass)
              }
              sign(side * 1.81, 1.02, .035, 1.32, .173, 5)
              for (let k = 0; k < 8; k++) {
                slab(side * (.51 + k * .055), 1.001, .015, .031, .255, .023, ink)
              }
            }
            for (let k = -10; k <= 10; k++) disc(k * .26, .834, .001, .024, .013, brass)
          }
        }
      }
    } else if (b.kind === 'crate') {
      const layers = h > 2 ? 2 : 1
      for (let i = b.x0 + .5; i < b.x1; i++) for (let j = b.z0 + .5; j < b.z1; j++) {
        for (let l = 0; l < layers; l++) {
          const dh = h / layers
          const y = dh * (l + .5)
          box(i, y, j, .955, dh - .035, .955, ink)
          for (let k = -2; k <= 2; k++) {
            box(i, y + k * dh / 5, j, .977, dh / 5 - .014, .977, (k + i + j) % 3 ? wood : rgb(0xb08053), 5)
          }
          for (const a of sides) {
            box(i, y + a * (dh / 2 - .066), j, 1, .126, 1, rgb(0xbc8856), 5)
            for (const s of sides) box(i + .428 * a, y, j + .428 * s, .15, dh - .02, .15, wood, 5)
            box(i + a * .293, y, j, .042, dh, 1.01, iron)
            box(i, y, j + a * .289, 1.01, dh, .042, iron)
          }
        }
      }
    } else if (b.kind === 'bench') {
      box(x, .455, z, w, .91, d, green, 6)
      box(x, .904, z, w + .03, .092, d + .03, wood, 5)
      for (const a of sides) for (let i = b.x0 + .5; i < b.x1; i++) {
        const f = panel(i, z + d * a / 2, 0, a)
        for (let j = 0; j < 3; j++) {
          f.slab(0, .26 + .23 * j, .01, .932, .21, .02, iron)
          f.slab(0, .28 + .23 * j, .029, .3, .038, .025, alloy)
        }
      }
    } else if (b.kind === 'pillar') {
      q.box(b, green, 21)
      for (const y of [.19, 1.07, 3.72]) box(x, y, z, 1.06, .24, 1.06, y === 1.07 ? ochre : iron, y === 1.07 ? 7 : 2)
      for (const s of sides) {
        panel(x, z + s * .5, 0, s).sign(0, 2.22, .03, .77, .62, 6)
        box(x + .48 * s, 2, z, .08, 4, 1.028, iron, 21)
      }
    } else {
      q.box(b, rgb(0x86908b), 0)
      if (!b.y0) box(x, .094, z, w + .032, .188, d + .032, iron, 22)
      if (h === CEILING) box(x, 3.49, z, w + .054, .127, d + .054, iron)
    }
  }
  for (const o of OPENINGS) {
    const f = panel(o.x, o.z, o.dx, o.dz)
    f.slab(0, 1.74, -2.4, 6, 4.8, .05, ink, 20)
    f.slab(0, .794, 0, 1.05, .06, 1.08, alloy)
    f.slab(0, 2.59, .5, 1.23, .15, .07, ochre, 7)
    for (const s of sides) f.slab(.502 * s, 1.66, .494, .047, 1.72, .064, iron)
  }
  panel(9, 14, 0, -1).sign(0, 2.64, .04, 3.7, .68, 1)
  panel(19, 8.94, -1, 0).sign(0, 2.31, .04, 2.56, .53, 2)
  panel(20, 9, 1, 0).sign(0, 2.31, .04, 2.56, .53, 7)
  panel(14, 19, 0, -1).sign(0, 2.02, .04, 1.81, .42, 3)
  panel(10, 1, 0, 1).sign(0, 2.46, .04, 3.8, .71, 1)
  for (let x = 2; x <= 26; x += 3) {
    box(x, 3.937, 10, .147, .129, 18, iron)
    box(x, 3.864, 10, .243, .046, 18, green)
  }
  for (const z of [3.7, 9.7, 13.28, 17.6]) {
    for (let i = 0; i < 3; i++) {
      const at = z + i * .204
      pipe(v(1, 3.743, at), v(27, 3.743, at), i ? .103 : .219, i === 1 ? red : iron)
    }
    for (let x = 2; x < 26; x += 3) {
      box(x, 3.68, z + .177, .082, .074, .649, alloy)
      let prev = v(x, 3.661, z)
      for (let j = 1; j <= 6; j++) {
        const next = v(x + j * .5, 3.661 - sin(j * PI / 6) * (.25 + .11 * cos(x)), z + .09 * sin(j))
        pipe(prev, next, .023, ink)
        prev = next
      }
    }
  }
  lamps.forEach(([x, z, warm], i) => {
    for (const s of sides) pipe(v(x + s * .45, 3.633, z), v(x + s * .45, 4, z), .027, iron)
    box(x, 3.622, z, 1.39, .142, .39, iron)
    box(x, 3.529, z, 1.48, .059, .464, ink)
    for (const s of sides) {
      const light: RGB = warm ? [3, 1.48, .57] : [1.28, 2.43, 3]
      pipe(v(x - .635, 3.474, z + s * .108), v(x + .635, 3.474, z + s * .108), .086, light, i === 1 ? 8 : 4)
    }
  })
  return q.mesh(gl)
}

// One immutable mesh for the dust, leaking pipes and their expanding rings. No per-frame particle list.
function air(gl: WebGL2RenderingContext) {
  const q = new Quads()
  function sprite(p: V, phase: number, c: RGB, kind: number) {
    q.quad(v(-1, -1, phase), v(1, -1, phase), v(1, 1, phase), v(-1, 1, phase), p, c, kind)
  }
  lamps.forEach(([x, z, warm], i) => {
    const tint: RGB = warm ? [.61, .4, .18] : [.26, .52, .64]
    for (let j = 0; j < 32; j++) {
      const a = j * 2.4 + i
      const r = .18 + 1.27 * ((j * .73) % 1)
      sprite(v(x + r * cos(a), 3.14 - .08 * j, z + r * sin(a)), a * 4.7, tint, i === 1 ? 1 : 0)
    }
  })
  for (const [x, z, phase] of [[4.68, 3.7, .4], [12.51, 9.7, 2.3], [17.18, 9.7, 5.6],
    [6.24, 13.28, 1.2], [21.86, 13.28, 3.8], [15.61, 17.6, 4.7]]) {
    const source = v(x, 3.625, z)
    sprite(source, phase, [.43, .68, .79], 2)
    sprite(source, phase, [.18, .34, .43], 3)
  }
  return q.mesh(gl)
}

// Write straight into the upload buffer. A crowd would otherwise build a temporary array for
// each finger, tooth and fold. The fourth row of every affine transform is constant.
class Batch {
  private readonly vao: WebGLVertexArrayObject
  private readonly mesh: WebGLBuffer
  private readonly instances: WebGLBuffer
  private readonly data: Float32Array
  private readonly vertices: number
  private used = 0

  constructor(private gl: WebGL2RenderingContext, shape: Quads, limit: number) {
    this.vertices = shape.verts.length / 10
    this.vao = gl.createVertexArray()!
    this.mesh = gl.createBuffer()!
    this.instances = gl.createBuffer()!
    this.data = new Float32Array(limit * 20)
    for (let i = 15; i < this.data.length; i += 20) this.data[i] = 1
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mesh)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.verts), gl.STATIC_DRAW)
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 40, i * 12)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(i + 4)
      gl.vertexAttribPointer(i + 4, 4, gl.FLOAT, false, 80, i * 16)
      gl.vertexAttribDivisor(i + 4, 1)
    }
    gl.bindVertexArray(null)
  }

  clear() {
    this.used = 0
  }

  draw() {
    if (!this.used) return
    const gl = this.gl
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.used)
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.vertices, this.used / 20)
  }

  dispose() {
    this.gl.deleteBuffer(this.instances)
    this.gl.deleteBuffer(this.mesh)
    this.gl.deleteVertexArray(this.vao)
  }

  push(x: V, y: V, z: V, at: V, c: RGB, m = 0) {
    const a = this.data
    const i = this.used
    if (i >= a.length) return
    a[i] = x.x
    a[i + 1] = x.y
    a[i + 2] = x.z
    a[i + 4] = y.x
    a[i + 5] = y.y
    a[i + 6] = y.z
    a[i + 8] = z.x
    a[i + 9] = z.y
    a[i + 10] = z.z
    a[i + 12] = at.x
    a[i + 13] = at.y
    a[i + 14] = at.z
    a[i + 16] = c[0]
    a[i + 17] = c[1]
    a[i + 18] = c[2]
    a[i + 19] = m
    this.used = i + 20
  }

  limb(a: V, end: V, w: number, d: number, right: V, c: RGB, m = 0) {
    const y = add(end, a, -1)
    const axis = unit(y)
    const z = unit(cross(right, axis))
    this.push(mul(cross(axis, z), w), y, mul(z, d), add(a, y, .5), c, m)
  }
}

function parts(gl: WebGL2RenderingContext) {
  const box = new Batch(gl, unitBox(), 2304)
  const rod = new Batch(gl, tube(), 1536)
  const taper = new Batch(gl, profile([[-.5, 0], [-.5, 1], [.5, .68], [.5, 0]]), 1536)
  const oval = new Batch(gl, profile([[-.5, 0], [-.4, .68], [-.16, 1], [.21, .98], [.43, .63], [.5, 0]]), 1152)
  const bevel = new Batch(gl, profile([[-.5, 0], [-.5, 1], [.5, 1], [.5, 0]], .73), 1024)
  const plane = new Quads()
  plane.quad(v(-.5, -.5, 0), v(.5, -.5, 0), v(.5, .5, 0), v(-.5, .5, 0), Z, ink)
  const soft = new Batch(gl, plane, 512)
  const solid = [box, bevel, rod, taper, oval]
  return {
    box, bevel, rod, taper, oval, soft,
    clear: () => { for (const b of solid) b.clear() },
    draw: () => { for (const b of solid) b.draw() },
    dispose: () => {
      soft.dispose()
      for (const b of solid) b.dispose()
    },
  }
}
type Parts = ReturnType<typeof parts>
const coats = [0x28656c, 0x485f79, 0x877457, 0x703e37, 0x526e5a, 0x4d4759, 0x577c85].map(rgb)
const slickers = [0xe67634, 0xbf4e30, 0xc77448].map(rgb)
const overalls = [0xae9b59, 0xd89239, 0xcf7839].map(rgb)
const complexions = [0x8c9a78, 0x7e9587, 0x98a68d, 0x798978, 0x96a18d].map(rgb)
const fingers = [0x667553, 0x496760, 0x63745a, 0x515f53, 0x676e5e].map(rgb)
const hair = [0x232321, 0x37312a, 0x4f544a, 0x201e22].map(rgb)
const bone = rgb(0xb7ab83)
const hollow = rgb(0x121816)
const shadow = rgb(0x404e43)
const blood = rgb(0x450e1d)
const denim = rgb(0x2b3543)
const eyes: RGB = [1.13, .61, .21]
const litEyes: RGB = [1.3, .79, .32]
const down = v(0, -1, 0)
const smooth = (u: number) => u * u * (3 - 2 * u)
function offset(o: V, a: V, b: V, c: V, x: number, y: number, z: number) {
  return v(o.x + a.x * x + b.x * y + c.x * z, o.y + a.y * x + b.y * y + c.y * z,
    o.z + a.z * x + b.z * y + c.z * z)
}

/** How far one of them can turn his head on his shoulders, in radians. */
const NECK = 1.5

function dead(b: Parts, g: Ghoul, t: number, alpha: number, eye: V, distance2: number, waits: Waits | null) {
  const p = poseOf(g, t, alpha)
  const { hips, neck, head, yaw, u } = p
  const size = p.headR / .135
  const run = g.kind === 'runner'
  const big = g.kind === 'brute'
  const killed = g.diedAt !== null
  const fall = killed ? smooth(u) : 0
  const close = distance2 < 4
  const step = g.gait * (run ? 3.4 : 4.4) + g.look * 6
  const swing = sin(step) * (1 - fall)
  const side = v(cos(yaw), 0, sin(yaw))
  const fwd = v(side.z, 0, -side.x)
  const up = unit(add(neck, hips, -1))
  const front = unit(cross(up, side))
  const right = cross(front, up)
  const point = (o: V, x: number, y: number, z: number) =>
    offset(o, right, up, front, size * x, size * y, size * z)
  const leg = (o: V, x: number, y: number, z: number) =>
    offset(o, side, Y, fwd, size * x, size * y, size * z)
  const hurt = sat(1 - (t - g.hitAt) / .08)
  const heat = .25 * hurt
  const style = g.look * 97
  const pick = (colors: RGB[], n: number) => colors[Math.floor(n) % colors.length]
  const jacket = pick(big ? overalls : run ? slickers : coats, style)
  const skin = pick(complexions, style * 5.7)
  const handColor = pick(fingers, style * 5.7)
  const width = (big ? 1.27 : run ? .79 : 1) * (.914 + .195 * (style % 1))
  const long = !run && (big || style % 3 < 1.4)
  const loose = style % 2 < 1 ? 1 : -1
  const fine = distance2 < 48 && (!killed || u < 1)
  // While he types they stop where they are, fold their hands and look at him, mouth open.
  const calm = waits && !killed && g.act !== 'climb' ? smooth(sat(waits.u * 1.5 - .5 * g.look)) : 0
  const idle = waits ? waits.sec + 9 * g.look : 0
  const strike = killed ? 0 : (1 - calm) * (g.act === 'swing' ? smooth(sat((u - .6) / .4))
    : g.act === 'recover' ? smooth(sat(1 - u * 2.8)) : 0)
  const limb = (batch: Batch, a: V, end: V, w: number, d: number, c: RGB, m = 0) =>
    batch.limb(a, end, w * size, d * size, right, c, m + heat)
  const part = (shape: Batch, o: V, w: number, h: number, d: number, c: RGB, m = 0) =>
    shape.push(mul(right, w * size), mul(up, h * size), mul(front, -d * size), o, c, m + heat)
  b.soft.push(mul(side, (1.42 - .28 * fall) * size), mul(fwd, (1.03 + 1.41 * fall) * size), Y,
    v(hips.x, .016 + p.feet.y, hips.z), [fall, 0, 0], 1)
  // Settle the padding against the floor and tuck the chin. The skull stays on poseOf's head ball.
  const settle = .102 * fall * fall
  const collar = settle ? add(neck, front, -settle * size) : neck
  limb(b.taper, point(collar, 0, -.012, 0), point(hips, 0, -.07, 0), .49 * width, .354, jacket)
  part(b.bevel, point(hips, 0, .013, -.014), .381 * width, .16, .29, denim)
  part(b.rod, point(hips, 0, .06, 0), .391 * width, .067, .291, ink)
  part(b.box, point(hips, 0, .062, .148), .08, .049, .018, brass, 2)
  part(b.oval, point(collar, 0, -.043, -.077), .46 * width, .215, .251, jacket)
  limb(b.rod, neck, head, .121, .136, shadow, 6)
  limb(b.bevel, point(collar, 0, -.007, .17), point(hips, .019, .099, .139), .029, .022, ink)
  if (big) {
    // Match the brass band and ribbed pump of the pickup. Both tubes stand proud of one shoulder.
    const sling = (u: number, offset = 0) => point(neck, -.44 + .99 * u, -.71 + 1.14 * u + offset, -.259)
    limb(b.taper, sling(0), sling(.34), .151, .097, wood, 5)
    limb(b.bevel, sling(-.011), sling(.018), .159, .105, tar)
    limb(b.bevel, sling(.287), sling(.592), .129, .105, iron, 2)
    limb(b.rod, sling(.54, .042), sling(1, .042), .061, .061, blueSteel, 2)
    limb(b.rod, sling(.55, -.045), sling(.904, -.045), .049, .049, ink, 2)
    limb(b.rod, sling(.627, -.045), sling(.8, -.045), .093, .093, wood, 5)
    limb(b.rod, sling(.873, -.045), sling(.903, -.045), .062, .062, brass, 2)
    limb(b.box, point(collar, .212, 0, .18), point(hips, -.185, 0, .167), .075, .05, ink)
  }
  for (const s of sides) {
    const spread = s * width
    const hip = point(hips, spread * .102, .012, 0)
    const k = s * swing
    const lift = max(0, -cos(step) * s) * (run ? .25 : s > 0 ? .116 : .062) * (1 - fall)
    const ankle = leg(p.feet, .13 * spread + .13 * s * fall, .105 + lift, k * (run ? .36 : .24) + fall * .77)
    const knee = leg(hips, .119 * spread + s * fall * .11, (-.434 + lift * .72) * (1 - fall) - .094 * fall,
      .096 + k * .136 + lift * .63 + fall * .299)
    limb(b.taper, hip, knee, .197 * width, .222, denim)
    limb(b.taper, knee, ankle, .159 * width, .172, g.look > .6 ? iron : denim)
    limb(b.oval, leg(knee, 0, -.073, 0), leg(knee, 0, .082, .04), .152 * width, .175, s > 0 ? denim : blood)
    limb(b.bevel, leg(ankle, 0, -.091, .038), leg(ankle, 0, .056, .032), .149, .265, ink)
    limb(b.rod, leg(ankle, 0, -.102, .045), leg(ankle, 0, -.071, .044), .153, .285, tar)
    const primary = loose !== s
    const hem = (long ? -.21 : -.046) - .068 * (primary ? 1 : 0) + .046 * sin(style + s)
    limb(b.taper, point(hips, .14 * spread, .17, .076), point(hips, .164 * spread, hem, .125),
      .129, .083, jacket)
    if (fine || run) {
      limb(b.taper, point(hips, .198 * spread, .085, .063), point(hips, .21 * spread, hem - .079, .054),
        .061, .052, jacket)
    }
    limb(b.taper, point(collar, spread * .141, .023, .094), point(collar, s * (run ? .092 : .043), -.156, .166),
      .094, .068, big ? ink : long ? green : jacket)
    if (fine) {
      if (primary) part(b.box, point(neck, .139 * spread, -.19, .15), .082, .029, .018, big ? brass : bone)
      part(b.box, point(hips, .107 * spread, .181, .15), .083, .061, .037, jacket)
    }
    const shoulder = point(collar, spread * .211, -.051 + (primary ? .049 : -.058) + s * swing * .028, -.008)
    let angle = (primary ? 1.13 + .36 * (style % 1) : .104) - k * (run ? .94 : .33)
    if (!killed) {
      if (g.act === 'climb') angle = 1.45 + s * .28
      if (g.act === 'swing') angle = 1.26 + min(u, .6) * (primary ? 2.44 : 1.9)
      if (g.act === 'recover') angle = 1.31 - u * .92
      if (g.act === 'reel') angle = -.37 + s * .4
    }
    angle = angle * (1 - fall) + .08 * fall
    const arm = (o: V, a: number, length: number, out: number) =>
      point(o, s * out, -cos(a) * length, sin(a) * length)
    let bend = angle + (1 - fall) * (run ? .89 : primary ? .41 : .17)
    let out = .089 + .107 * fall
    let inward = -.024 + .134 * fall
    let wrist = bend - .26
    if (strike) {
      // Aim in the leaning torso's frame. Fold the elbow when the player steps inside the reach.
      const dx = eye.x - shoulder.x
      const dz = eye.z - shoulder.z
      const ahead = max(.12, dx * fwd.x + dz * fwd.z)
      const lift = eye.y - shoulder.y - (primary ? .025 : .12)
      const aim = PI / 2 + Math.atan2(-front.y, up.y) + Math.atan2(lift, ahead)
      const fold = .21 + .96 * sat(2.09 - 2 * ahead / size)
      const across = s * (dx * side.x + dz * side.z) / size
      const reach = min(.1, max(-.19, across + (primary ? .082 : .14)))
      angle += strike * (aim - fold - angle)
      bend += strike * (aim + fold - bend)
      wrist += strike * (aim + .16 - wrist)
      out += strike * (.06 + reach * .36 - out)
      inward += strike * (reach * .64 - .06 - inward)
    }
    if (calm) {
      const breath = .035 * sin(idle * 1.9)
      angle += calm * (.13 + breath * .6 - angle)
      bend += calm * (1.2 + (primary ? .1 : 0) + breath - bend)
      wrist += calm * (1.08 - wrist)
      out += calm * (.075 - out)
      inward += calm * (-.2 * width - inward)
    }
    const elbow = arm(shoulder, angle, primary ? .314 : .35, out)
    const hand = arm(elbow, bend, .298, inward)
    part(b.oval, shoulder, .204 * width, .209 * width, .238 * width, jacket)
    limb(b.taper, shoulder, elbow, .194 * width, .189 * width, jacket)
    if (run || big || long) limb(b.rod, arm(shoulder, angle, .146, out * .45), arm(shoulder, angle, .212, out * .65),
      .173 * width, .17 * width, run ? ivory : big ? tar : ochre)
    limb(b.taper, elbow, hand, .127 * width, .133 * width, skin, 6)
    const sleeve = run ? .047 : primary ? .105 : long ? .26 : .185
    limb(b.taper, elbow, arm(elbow, bend, sleeve, inward * sleeve / .298), .163 * width, .167 * width, jacket)
    if (run || fine) {
      const flap = arm(elbow, bend, sleeve + .076, .073 + inward * (sleeve + .076) / .298)
      limb(b.taper, arm(elbow, bend, .016, .052), flap, .052, .065, jacket)
    }
    const palm = arm(hand, wrist, .132, 0)
    limb(b.oval, arm(hand, wrist, -.03, 0), palm, .114, .074, handColor, 6)
    if (fine) {
      limb(b.taper, hand, arm(hand, wrist + .67, .085, -.075), .046, .048, handColor, 6)
      for (let j = -1; j <= 1; j++) {
        const base = arm(hand, wrist, .086, j * .033)
        const curl = wrist - .53 + strike * (.63 + j * .24)
        const tip = arm(base, curl, j ? .094 : .11, j * (.016 + .022 * strike))
        limb(b.taper, base, tip, .034, .039, handColor, 6)
        if (close) limb(b.taper, tip, arm(tip, curl - .94, .042, .004 * j), .026, .03, skin, 6)
      }
    }
  }
  // Keep the skull at the ballistic centre. Let the face pitch independently of the spine.
  const tilt = (run ? -.216 : -.059) * (1 - fall) + .79 * fall + swing * .089 - hurt * .31
  // Like a dog that has heard its name: the head goes over to one side, and in a while to the other.
  const other = Math.tanh(4 * sin(idle * .83))
  const cant = mix(loose * (.134 + .203 * (style % 1)) + swing * .074, .3 * loose * other, calm)
  const crown = add(mul(up, cos(tilt)), front, sin(tilt))
  let hz = cross(crown, right)
  let across = right
  let above = crown
  if (calm) {
    const to = v(eye.x - head.x, eye.y - head.y, eye.z - head.z)
    const off = Math.atan2(to.x * side.x + to.z * side.z, to.x * fwd.x + to.z * fwd.z)
    const turn = calm * max(-NECK, min(NECK, off))
    const nod = calm * Math.atan2(to.y, Math.hypot(to.x, to.z))
    const flat = add(mul(fwd, cos(turn)), side, sin(turn))
    const want = add(mul(flat, cos(nod)), Y, sin(nod))
    hz = unit(add(mul(hz, 1 - calm), want, calm))
    across = unit(cross(hz, Y))
    above = cross(across, hz)
  }
  const hx = add(mul(across, cos(cant)), above, sin(cant))
  const hy = cross(hx, hz)
  function face(shape: Batch, x: number, y: number, z: number, w: number, h: number, d: number,
    c: RGB, m = 6, bank = 0) {
    const at = offset(head, hx, hy, hz, x * size, y * size, z * size)
    const a = bank ? add(mul(hx, cos(bank)), hy, sin(bank)) : hx
    const b = bank ? cross(a, hz) : hy
    shape.push(mul(a, w * size), mul(b, h * size), mul(hz, -d * size), at, c, m + heat)
  }
  const jaw = -.109 - .024 * (style % 1) - .011 * swing - (run ? .016 : 0) - calm * (.032 + .012 * sin(idle * 1.3))
  const skew = loose * (.009 + .013 * (style % 1))
  const crooked = loose * (.083 + .168 * (style % 1))
  face(b.oval, 0, .021, -.017, .242, .232, .221, skin)
  face(b.bevel, 0, -.046, .026, .164, .094, .123, shadow)
  face(b.taper, 0, -.012, .074, .127, .11, .069, skin)
  // Recessed sockets under a shelf of bone. The lower jaw has slipped sideways on its hinges.
  face(b.bevel, skew * .45, (jaw - .045) / 2, .083, .108, -.024 - jaw, .048, tar, 9, -loose * .14)
  face(b.bevel, skew, jaw, .069, .119, .038, .09, skin, 6, crooked)
  face(b.taper, 0, -.019, .111, .029, .045, .014, hollow, 9)
  if (fine || (killed && distance2 < 25)) {
    for (let j = -2; j <= 2; j++) {
      if (j !== loose) face(b.box, .016 * j, -.052, .112, .014, .019 - .002 * abs(j), .011, bone, 9)
    }
    face(b.box, skew - .009, jaw + .021, .106, .055, .015, .012, bone, 9, crooked)
  }
  for (const s of sides) {
    if (fine) face(b.oval, s * .116, -.008, -.019, .039, .071, .042, skin)
    face(b.oval, s * .05, .009, .088, .085, .059, .045, hollow, 9, s * .16)
    face(b.bevel, s * .05, .039, .094, .102, .03, .052, skin, 6, s * .143)
    if (!killed) face(b.oval, s * .047, .009, .11, .022, .014, .012, big ? litEyes : eyes, 4)
    face(b.taper, s * .077, -.025, .071, .053, .036, .063, skin, 6, s * .39)
    if (fine) face(b.bevel, s * .061 + skew * .46, jaw * .73, .033, .028, .087, .056, skin, 6, s * .23)
  }
  const strands = pick(hair, style * 3.3)
  if (big || (!run && style % 4 < 1.45)) {
    const slant = loose * .19
    face(b.rod, .012 * loose, .107, -.019, .263, .068, .265, big ? ochre : jacket, 0, slant)
    face(b.rod, .012 * loose, .078, .033, .242, .021, .253, ink, 0, slant)
    face(b.box, .01 * loose, .104, .116, .037, .038, .014, brass, 2, slant)
  } else {
    face(b.oval, skew, .084, -.064, .211, .113, .188, strands, 0, -.21)
    face(b.taper, loose * .092, .057, -.015, .05, .106, .161, strands, 0, loose * .19)
    if (run || style % 3 > 1) {
      face(b.taper, -.043, .114, -.006, .077, .087, .165, strands, 0, -.58)
      face(b.taper, .016, .121, -.022, .039, .104, .104, strands, 0, -.41)
    }
  }
}

const blueSteel = rgb(0x374657)
const leather = rgb(0x633c2e)
const signal: RGB = [.33, 2.1, 1.36]
const hot: RGB = [4, 2.3, .62]
function weapon(b: Parts, f: Frame, swap: number, flash: number) {
  const p = f.s.player
  const pump = p.gun === 'shotgun'
  const t = max(0, f.now - p.firedAt)
  const kick = max(0, 1 - t / (pump ? .29 : .15)) ** 2
  const reload = sin(PI * (f.hud.gun.reload ?? 0))
  const dip = max(reload, swap)
  const sway = sin(p.stride * 2.02)
  const yaw = -.14 - .19 * reload + sway * .012
  const pitch = .063 + kick * (pump ? .104 : .147) - dip * .32
  const roll = -.079 + .55 * reload + .028 * sway
  const axis = v(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch))
  const lateral = v(cos(yaw), 0, sin(yaw))
  const right = add(mul(lateral, cos(roll)), cross(lateral, axis), sin(roll))
  const up = cross(right, axis)
  const origin = v(.132 + sway * .009, -.123 - .238 * dip + kick * .015 + .005 * sway * sway,
    -.391 + kick * .038 + dip * .042)
  const at = (x: number, y: number, z: number) => add(add(add(origin, right, x), up, y), axis, z)
  function rail(shape: Batch, z: number, length: number, w: number, h: number, color: RGB,
    y = 0, x = 0, m = 2) {
    shape.push(mul(right, w), mul(axis, length), mul(up, h), at(x, y, z), color, m)
  }
  function pad(x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, m = 0) {
    b.oval.push(mul(right, w), mul(up, h), mul(axis, -d), at(x, y, z), c, m)
  }
  // Waxed leather shooting glove with raised pads, thumb web and a canvas cuff.
  b.taper.limb(at(.105, -.254, -.198), at(.024, -.137, -.047), .158, .147, right, green)
  b.bevel.limb(at(.046, -.166, -.079), at(.026, -.139, -.043), .126, .133, right, ink)
  b.rod.limb(at(.035, -.151, -.061), at(.031, -.146, -.054), .129, .129, right, brass, 2)
  b.bevel.limb(at(0, -.041, .046), at(0, -.164, .001), .063, .08, right, ink)
  pad(.019, -.099, -.004, .112, .125, .139, leather)
  pad(.012, -.087, -.052, .088, .099, .052, ink)
  b.oval.limb(at(-.024, -.103, -.041), at(-.044, -.054, .076), .049, .054, right, leather)
  for (let j = 0; j < 3; j++) {
    const y = -.081 - j * .023
    pad(-.026, y, .043 - j * .008, .053, .028, .063, leather)
    pad(-.035, y, .046 - j * .008, .041, .018, .041, ink)
  }
  rail(b.bevel, .078, .214, .073, .052, ink, -.026)
  rail(b.box, .094, .073, .028, .009, iron, -.082)
  rail(b.box, .131, .014, .028, .049, iron, -.061)
  pad(.004, -.065, .101, .076, .027, .029, leather)
  const muzzle = pump ? .722 : .304
  if (pump) {
    rail(b.bevel, .051, .306, .093, .104, blueSteel)
    rail(b.bevel, -.093, .15, .084, .091, wood, -.018, 0, 5)
    rail(b.bevel, -.036, .015, .098, .107, brass)
    rail(b.rod, .426, .582, .058, .058, iron, .023)
    rail(b.rod, .379, .481, .048, .048, ink, -.039)
    rail(b.rod, .612, .022, .061, .064, brass, -.038)
    rail(b.box, .423, .57, .017, .012, alloy, .051)
    rail(b.box, .706, .022, .013, .022, red, .066, 0, 4)
    const slide = .378 - .096 * sin(sat((t - .148) * 2.38) * PI)
    rail(b.bevel, slide, .213, .097, .087, wood, -.044, 0, 5)
    for (let i = -5; i <= 5; i++) rail(b.rod, slide + i * .017, .008, .102, .094, leather, -.045)
    // The support elbow stays low as the hand follows the pump. A rolled cuff breaks the line at the wrist.
    const wrist = at(-.122, -.129, slide - .044)
    const elbow = v(-.29 - .14 * min(2, f.w / f.h), -.326 - .29 * dip, -.34)
    const forearm = add(elbow, wrist, -1)
    const along = (u: number) => add(wrist, forearm, u)
    b.taper.limb(elbow, along(.49), .158, .151, Y, green)
    b.taper.limb(along(.59), along(.17), .135, .137, Y, green)
    b.oval.limb(along(.48), along(.62), .142, .143, Y, green)
    b.oval.limb(along(.19), along(.36), .119, .124, Y, green)
    b.rod.limb(along(.14), along(.23), .136, .127, Y, ink)
    b.rod.limb(along(.173), along(.19), .139, .13, Y, brass, 2)
    b.taper.limb(along(.154), along(-.043), .11, .105, Y, leather)
    b.oval.limb(along(.04), at(-.009, -.106, slide), .115, .144, Y, leather)
    pad(-.087, -.105, slide - .048, .067, .081, .084, ink)
    pad(-.096, -.081, slide - .025, .054, .046, .056, leather)
    for (let i = -2; i < 2; i++) pad(.038, -.075, slide + i * .035, .05, .094, .038, ink)
    b.oval.limb(at(-.086, -.111, slide - .064), at(-.057, -.02, slide + .049), .049, .053, right, leather)
    for (let i = 0; i < 4; i++) {
      const z = .027 + .041 * i
      b.rod.limb(at(-.058, -.037, z), at(-.058, .019, z), .033, .033, right, red)
      b.rod.limb(at(-.058, .019, z), at(-.058, .032, z), .034, .034, right, brass, 2)
    }
  } else {
    const r = -.056 * max(0, 1 - t * 10)
    rail(b.rod, .18, .253, .045, .046, ink, .009)
    rail(b.rod, .285, .019, .049, .05, brass, .009)
    rail(b.bevel, .125 + r, .292, .074, .071, blueSteel, .009)
    rail(b.bevel, .121 + r, .275, .077, .012, brass, -.013)
    rail(b.bevel, .108 + r, .25, .045, .009, iron, .043)
    rail(b.bevel, .133 + r, .078, .059, .014, tar, .043)
    rail(b.bevel, .132 + r, .065, .046, .014, alloy, .045)
    rail(b.bevel, .137 + r, .048, .03, .003, blueSteel, .052)
    for (const s of sides) {
      for (let j = 0; j < 7; j++) rail(b.box, r + j * .009, .004, .005, .033, ink, .017, s * .037)
      for (let j = 0; j < 3; j++) rail(b.box, .191 + r + j * .016, .008, .005, .021, ink, .019, s * .037)
      rail(b.bevel, r + .006, .031, .02, .027, ink, .053, s * .024)
      rail(b.rod, r - .011, .005, .008, .008, signal, .056, s * .024, 4)
    }
    rail(b.rod, r - .022, .01, .032, .032, tar, .01)
    rail(b.rod, r - .028, .005, .02, .02, brass, .01)
    rail(b.rod, r - .031, .004, .01, .01, iron, .01)
    rail(b.bevel, r + .244, .028, .012, .026, ink, .052)
    rail(b.box, r + .229, .003, .007, .013, hot, .058, 0, 4)
  }
  const flame = flash > 0 ? at(0, .019, muzzle + .012) : null
  if (flame) {
    // Zero alpha in the premultiplied pass adds light without obscuring the target.
    const glow = pump ? .185 : .124
    b.soft.push(mul(X, glow), mul(Y, glow), Z, flame, [1.5 * flash, .68 * flash, .18 * flash])
    b.soft.push(mul(X, glow * .43), mul(Y, glow * .59), Z, flame, [2 * flash, 1.6 * flash, .78 * flash])
  }
  if (t < .36) for (let j = 0; j < 4; j++) {
    const w = .048 + t * .32
    const k = .09 * (1 - t / .36)
    b.soft.push(mul(X, w), mul(Y, w), Z, at(sin(t * 12 + j) * .024, .029 + t * (.24 + j * .105),
      muzzle + .05 + j * .018), [k, k, k], 2)
  }
  return flame
}

interface Impact {
  t: number
  at: V
  normal: V | null
}

export const makeCodex: MakeLook = ({ scene, hud }) => {
  const gl = scene.getContext('webgl2', { antialias: true, alpha: false })
  const ctx = hud.getContext('2d')
  if (!gl || !ctx) return null
  const prog = program(gl, vert, frag)
  const free = textures(gl)
  const place = station(gl)
  const motes = air(gl)
  const b = parts(gl)
  const spill = OPENINGS.map(o => {
    const axis = v(o.dx, 0, o.dz)
    const across = v(o.dz, 0, -o.dx)
    const sill = v(o.x, 1.58, o.z)
    const shaft = add(axis, Y, -.85)
    return {
      glow: add(sill, axis, .36),
      wide: mul(across, 1.68), length: mul(shaft, 3.03), centre: add(add(sill, axis, 1.86), Y, -.36),
      across, depth: mul(shaft, 3.19), core: add(add(sill, axis, 1.8), Y, -.46),
    }
  })
  const impacts: Impact[] = []
  let previous = -1
  let swapped = -1
  prog.use()
  gl.uniform1i(prog.at('grain'), 0)
  gl.uniform1i(prog.at('plan'), 1)
  gl.uniform1i(prog.at('printMap'), 2)
  gl.enable(gl.DEPTH_TEST)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const mode = (i: number) => gl.uniform1i(prog.at('mode'), i)
  function transparent(room = false) {
    if (!gl) return
    mode(3)
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    b.soft.draw()
    if (room) {
      mode(4)
      motes.draw()
    }
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    b.soft.clear()
  }
  return {
    draw(f) {
      if (gl.isContextLost()) return
      const { now, eye, s, w, h } = f
      if (now < previous) {
        impacts.length = 0
        swapped = -1
      }
      // A repaint of a paused frame can carry the same burst of hits.
      if (now !== previous) for (const e of f.events) {
        if (e.type === 'swap') swapped = now
        if (e.type === 'hit' || e.type === 'kill') impacts.push({ t: now, at: e.at, normal: null })
        if (e.type === 'shot') for (const h of e.hits) {
          if (h.kind === 'solid') impacts.push({ t: now, at: h.at, normal: h.normal })
        }
      }
      previous = now
      while (impacts.length > 64 || (impacts.length && now - impacts[0].t > 8)) impacts.shift()
      const downed = f.hud.down !== null
      const view = viewOf(downed ? { ...eye, roll: eye.roll - .095 } : eye)
      const right = v(view[0], view[4], view[8])
      const up = v(view[1], view[5], view[9])
      const back = v(view[2], view[6], view[10])
      const flash = downed ? 0 : sat(1 - (now - s.player.firedAt) / .05)
      // A brief dropout, a false start, then the tube strikes again. All its light shares this envelope.
      const cycle = now % 9.7
      const fail = cycle < 8.84 ? 1 : cycle < 8.94 ? .08 : cycle < 9.01 ? .69 : cycle < 9.32 ? .02
        : .02 + 1.14 * smooth(sat((cycle - 9.32) / .084)) - .16 * smooth(sat((cycle - 9.41) / .26))
      gl.viewport(0, 0, scene.width, scene.height)
      gl.clearColor(.074, .16, .22, 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      prog.use()
      gl.uniform2f(prog.at('screen'), scene.width, scene.height)
      gl.uniform1f(prog.at('flash'), flash)
      gl.uniform1f(prog.at('fail'), fail)
      gl.uniform1f(prog.at('clockTime'), now)
      gl.uniform1f(prog.at('downed'), downed ? 1 : 0)
      const hurt = f.hud.hurt
      const age = hurt ? max(0, hurt.age) : 1
      const from = hurt?.from ?? 0
      gl.uniform4f(prog.at('wound'), sin(from), cos(from), sat(1 - age / .6),
        hurt?.part === 'head' ? sat(1 - age / .145) : 0)
      gl.uniform3f(prog.at('eye'), eye.x, eye.y, eye.z)
      gl.uniformMatrix4fv(prog.at('vp'), false, multiply(perspective(eye.fovY, w / h, .035, 58), view))
      mode(0)
      place.draw()
      b.clear()
      for (const list of [s.ghouls, s.corpses]) for (const g of list) {
        const dx = g.x - eye.x
        const dz = g.z - eye.z
        const depth = -dx * back.x - dz * back.z + (eye.y - 1) * back.y
        if (depth < -2 || abs(dx * right.x + dz * right.z) > depth * Math.tan(eye.fovY / 2) * w / h + 3) continue
        dead(b, g, now, f.alpha, eye, dx * dx + dz * dz, f.waits)
      }
      for (const a of impacts) {
        const t = now - a.t
        const n = a.normal
        if (n) {
          b.rod.limb(add(a.at, n, -.005), add(a.at, n, .042), .055, .059, n.x ? Z : X, tar)
          if (t < .32) {
            const r = .15 + t * 1.1
            const k = .19 * (1 - t / .32)
            b.soft.push(mul(right, r), mul(up, r), back, add(a.at, n, .089), [k, k * .86, k * .74], 2)
          }
        }
        if (t > .36) continue
        for (let i = 0; i < (n ? 5 : 12); i++) {
          const phi = i * 2.4 + a.t
          const vel = v(cos(phi) * 1.34, sin(phi) * 1.72 + .82, cos(i * 3.17) * 1.63)
          const dir = add(vel, n ?? back, n ? 1.8 : .7)
          const pt = add(add(a.at, dir, t), down, t * t * 5)
          b.taper.limb(pt, add(pt, dir, .034), n ? .015 : .033, n ? .014 : .027, right,
            n ? t < .107 ? hot : alloy : blood, n && t < .107 ? 4 : 0)
        }
      }
      for (const l of s.loot) {
        const p = v(l.x, .41 + .095 * sin(now * 3), l.z)
        const axis = v(cos(now), 0, sin(now))
        b.rod.limb(p, add(p, axis, .62), .07, .068, Y, signal, 4)
        b.bevel.limb(add(p, axis, -.52), p, .129, .102, Y, wood)
        b.rod.limb(add(p, axis, .13), add(p, axis, .38), .116, .108, Y, brass)
        b.soft.push(mul(right, 1.8), mul(up, .93), back, p, [.14, .96, .62])
      }
      for (let i = 0; i < lamps.length; i++) {
        const [x, z, warm] = lamps[i]
        const k = i === 1 ? fail : 1
        b.soft.push(mul(right, 3.6), mul(up, 2.2), back, v(x, 3.38, z),
          warm ? [.49, .215, .048] : [.09 * k, .29 * k, .41 * k])
      }
      const wide = mul(right, 2.8)
      const high = mul(up, 3.6)
      for (const shaft of spill) {
        b.soft.push(wide, high, back, shaft.glow, [.082, .217, .345])
        b.soft.push(shaft.wide, shaft.length, Y, shaft.centre, [.042, .113, .17], 3)
        b.soft.push(Y, shaft.depth, shaft.across, shaft.core, [.032, .08, .115], 3)
      }
      mode(1)
      b.draw()
      transparent(true)
      if (!downed) {
        gl.clear(gl.DEPTH_BUFFER_BIT)
        gl.uniform3f(prog.at('eye'), 0, 0, 0)
        // Scale about the optical centre, then shift in units of picture height. Even in portrait the
        // sights stay below the aim circle. This projection also applies to smoke and muzzle light.
        const aspect = w / h
        const projection = perspective(max(1.02, 2 * Math.atan(.64 / aspect)), aspect, .01, 3)
        projection[0] *= .7
        projection[5] *= .7
        projection[8] = -min(.26, .31 / aspect)
        projection[9] = .33
        gl.uniformMatrix4fv(prog.at('vp'), false, projection)
        b.clear()
        const flame = weapon(b, f, sat(1 - (now - swapped) / .31), flash)
        if (flame) gl.uniform3f(prog.at('muzzle'), flame.x, flame.y, flame.z)
        mode(2)
        b.draw()
        transparent()
      }
      overlay(ctx, f)
    },
    dispose() {
      place.dispose()
      motes.dispose()
      free()
      b.dispose()
      gl.deleteProgram(prog.id)
    },
  }
}

const paper = '#fff1cd'
const amber = '#ffb84d'
const mint = '#7ff1d3'
const danger = '#ff6046'
const black = '#08151bf0'
function overlay(c: CanvasRenderingContext2D, f: Frame) {
  const { w, h, hud: H } = f
  const u = hudUnit(w, h)
  const boxes = hudBoxes(w, h, H.cover)
  const cx = w / 2
  const cy = h / 2
  const cover = H.cover
  c.setTransform(f.dpr, 0, 0, f.dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  c.textBaseline = 'middle'
  function rect(x: number, y: number, width: number, height: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, width, height)
  }
  // A half-round ticket punch in each end. On the scorecard the punches meet the header seam.
  function ticket(x: number, y: number, width: number, height: number, header = 0) {
    const r = min(4.5 * u, height * .18)
    const mid = y + (header || height / 2)
    const end = x + width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(end, y)
    c.arc(end, mid, r, -PI / 2, PI / 2, true)
    c.lineTo(end, y + height)
    c.lineTo(x, y + height)
    c.arc(x, mid, r, PI / 2, -PI / 2, true)
    c.closePath()
    c.fillStyle = black
    c.fill()
    if (header) {
      c.save()
      c.clip()
      rect(x, y, width, header, amber)
      c.restore()
    }
  }
  function text(t: string | number, x: number, y: number, px: number, color = paper,
    align: CanvasTextAlign = 'center', width = w, weight = 800) {
    c.font = weight + ' ' + max(11, px * u).toFixed(1) + 'px "Archivo Variable"'
    c.fontStretch = 'condensed'
    c.textAlign = align
    c.fillStyle = color
    c.fillText(String(t), x, y, width)
  }
  // Prefer the centre unless the camera covers this line.
  function safe(x: number, y: number, width: number, height: number) {
    if (cover && y + height / 2 > cover.y && y - height / 2 < cover.y + cover.h &&
      x + width / 2 > cover.x && x - width / 2 < cover.x + cover.w) {
      return cover.x > w / 2 ? cover.x - width / 2 - 5 : cover.x + cover.w + width / 2 + 5
    }
    return x
  }
  const left = 11 * u
  const top = 11 * u
  rect(left, top, 168 * u, 68 * u, black)
  rect(left, top, 54 * u, 68 * u, amber)
  text('ROUND', 38 * u, 24 * u, 12, black, 'center', 46 * u)
  text(H.round, 38 * u, 55 * u, 41, black, 'center', 48 * u, 950)
  for (let i = H.next === null ? 0 : 1; i < 3; i++) {
    const y = (H.next === null ? 25 + 20 * i : 9 + 24 * i) * u
    text(['LEFT', 'SCORE', 'KILLS'][i], 74 * u, y, 12, i ? '#bad1cf' : amber, 'left', 43 * u)
    text([H.left, H.score.toLocaleString('en-US'), H.kills][i], 170 * u, y, 17, paper, 'right', 54 * u)
  }
  // Under it, small: the lives left in this round, and the matches won in a row.
  rect(left, 82 * u, 168 * u, 20 * u, black)
  text('LIVES', 20 * u, 92.5 * u, 12, '#bad1cf', 'left', 34 * u)
  for (let i = 0; i < H.downs.of; i++)
    rect((56 + i * 9) * u, 88 * u, 6 * u, 9 * u, i < H.downs.left ? H.downs.left === 1 ? danger : mint : '#34474b')
  text('STREAK ' + H.streak, 170 * u, 92.5 * u, 12, H.streak ? amber : '#bad1cf', 'right', 64 * u)
  const hx = boxes.health.x
  const hy = boxes.health.y + 6 * u
  const hp = H.hp <= 30 ? danger : mint
  rect(hx + left, hy, 186 * u, 41 * u, black)
  rect(hx + 20 * u, hy + 17 * u, 18 * u, 6 * u, hp)
  rect(hx + 26 * u, hy + 11 * u, 6 * u, 18 * u, hp)
  text(H.hp, hx + 68 * u, hy + 22 * u, 26, paper, 'center', 48 * u)
  for (let i = 0; i < 10; i++) {
    const x = hx + (98 + i * 9) * u
    rect(x, hy + 12 * u, 7 * u, 17 * u, '#34474b')
    rect(x, hy + 12 * u, 7 * u * sat(healthShare(H) * 10 - i), 17 * u, hp)
  }
  const gun = H.gun
  const gx = boxes.gun.x + 9 * u
  const gy = boxes.gun.y + 3 * u
  const color = gun.ammo <= 2 ? danger : amber
  rect(gx, gy, 160 * u, 56 * u, black)
  rect(gx + 156 * u, gy, 4 * u, 56 * u, color)
  text(gun.name.toUpperCase(), gx + 10 * u, gy + 15 * u, 13, amber, 'left', 77 * u)
  text(gun.ammo, gx + 115 * u, gy + 25 * u, 34, paper, 'right', 43 * u, 950)
  text('/' + gun.mag, gx + 146 * u, gy + 30 * u, 16, paper, 'right', 29 * u)
  if (gun.spare !== null) text('+' + gun.spare, gx + 10 * u, gy + 32 * u, 15, mint, 'left', 52 * u)
  for (let i = 0; i < gun.mag; i++) {
    const step = 137 / gun.mag
    rect(gx + (10 + i * step) * u, gy + 43 * u, (step - 2) * u, 6 * u, i < gun.ammo ? color : '#425456')
  }
  if (gun.reload !== null) rect(gx, gy, 156 * u * gun.reload, 3 * u, mint)
  c.save()
  c.translate(cx, cy)
  if (H.hurt && H.hurt.age < .6) {
    const angle = H.hurt.from - PI / 2
    c.save()
    c.globalAlpha = sat(1 - H.hurt.age / .6)
    c.beginPath()
    c.arc(0, 0, 30, angle - .49, angle + .49)
    c.strokeStyle = black
    c.lineWidth = 4
    c.stroke()
    c.strokeStyle = H.hurt.part === 'head' ? '#ffb4a1' : danger
    c.lineWidth = 2
    c.stroke()
    c.restore()
  }
  if (H.behind !== null) {
    c.save()
    c.rotate(H.behind)
    c.fillStyle = danger
    c.beginPath()
    c.moveTo(-8, -35)
    c.lineTo(0, -46)
    c.lineTo(8, -35)
    c.lineTo(0, -38)
    c.closePath()
    c.strokeStyle = black
    c.lineWidth = 3
    c.stroke()
    c.fill()
    c.restore()
  }
  function ticks(gap: number, len: number, tint: string, thick: number) {
    c.beginPath()
    for (let i = 0; i < 4; i++) {
      c.moveTo(gap, 0)
      c.lineTo(gap + len, 0)
      c.rotate(PI / 2)
    }
    c.lineWidth = thick + 2
    c.strokeStyle = black
    c.stroke()
    c.lineWidth = thick
    c.strokeStyle = tint
    c.stroke()
  }
  const aiming = H.down === null && H.ask === null
  if (aiming) {
    ticks(5, 6, '#ffffea', 1.5)
    rect(-1, -1, 2, 2, paper)
  }
  if (aiming && H.mark) {
    const k = H.mark.kind
    c.rotate(PI / 4)
    ticks(7 + H.mark.age * 13, k === 'kill' ? 13 : 7, k === 'kill' ? danger : k === 'head' ? amber : mint, 3)
    if (k === 'head') ticks(19, 4, amber, 2)
  }
  c.restore()
  const pops = H.pops.flatMap((p) => {
    const loc = toPicture(f.eye, p.at, w, h)
    if (!loc) return []
    const y = max(16, loc.y - u * (24 + p.age * 67))
    const width = (p.big ? 144 : 54) * u
    const x = safe(max(width / 2, min(w - width / 2, loc.x)), y, width, 22)
    return [{ p, box: { x: x - width / 2, y: y - 11 * u, w: width, h: 22 * u } }]
  })
  apart(pops.map((q) => q.box)).forEach((b, i) => {
    const { p } = pops[i]
    c.globalAlpha = sat((.9 - p.age) * 4)
    ticket(b.x, b.y, b.w, b.h)
    text(p.text, b.x + b.w / 2, b.y + b.h / 2, p.big ? 16 : 14, p.big ? amber : paper, 'center', b.w - 12 * u)
  })
  c.globalAlpha = 1
  function strip(t: string, y: number, width: number, size: number, tint: string) {
    const ht = max(17, (size + 9) * u)
    const x = safe(cx, y, width, ht)
    ticket(x - width / 2, y - ht / 2, width, ht)
    text(t, x, y, size, tint, 'center', width - 14 * u)
  }
  if (H.banner) {
    const a = H.banner
    c.globalAlpha = sat((1.6 - a.age) * 4)
    const y = max(99 * u, cy * .43)
    strip(a.text, y, 208 * u, 23, a.tone === 'bad' ? danger : a.tone === 'good' ? mint : amber)
    if (a.sub) strip(a.sub, y + 29 * u, 183 * u, 14, paper)
    c.globalAlpha = 1
  }
  if (H.down !== null) {
    strip('DOWN', cy - 66 * u, 244 * u, 57, danger)
    strip('UP IN ' + Math.ceil(H.down), cy + 61 * u, 162 * u, 26, paper)
  }
  const next = H.next === null ? '' : H.next.toUpperCase()
  if (H.card) {
    const width = 231 * u
    // Keep the ticket above the reticle, or alongside it in the shortest windows.
    const room = cy - 204 * u - 33
    const beside = room < 5
    const y = beside ? cy - 99 * u : max(5, room * .64)
    const x = safe(beside ? cx - width / 2 - 33 : cx, y + 102 * u, width, 204 * u)
    ticket(x - width / 2, y, width, 204 * u, 35 * u)
    text(H.card.title, x, y + 18 * u, 19, black, 'center', width - 8)
    H.card.rows.forEach((r, i) => {
      const line = y + (51 + i * 23) * u
      text(r.label, x - 100 * u, line, 15, paper, 'left', 130 * u)
      text(r.value, x + 100 * u, line, 16, mint, 'right', 64 * u)
    })
    if (next) text(next, x, y + 188 * u, 14, amber)
  } else if (next) strip(next, cy + 82 * u, 181 * u, 16, amber)
  if (H.ask) {
    const below = H.down !== null || (H.next !== null && !H.card)
    strip(H.ask, cy + (below ? 121 : 89) * u, 154 * u, 17, paper)
  }
  // The note stands between the health and the gun, or over them where they stand side by side; the keys over the health.
  const beside = boxes.gun.x > hx + 500 * u
  const wide = min(w - (beside ? 421 : 22) * u, 311 * u)
  const noteY = beside ? h - 21 * u : boxes.gun.y - 18 * u
  const over = H.note !== null && !beside && safe(cx, noteY, wide, 21 * u) - wide / 2 < hx + 170 * u ? 36 : 0
  H.keys.forEach((line, i) => {
    const y = boxes.health.y - (18 + over + (H.keys.length - 1 - i) * 26) * u
    let x = hx + left + 5 * u
    const cap = (line.keys[0].length > 1 ? 51 : 21) * u
    ticket(hx + left, y - 12 * u, line.keys.length * cap + 70 * u, 24 * u)
    for (const key of line.keys) {
      rect(x + u, y - 10 * u, cap - 2 * u, 20 * u, paper)
      text(key, x + cap / 2, y, 13, black, 'center', cap - 3 * u)
      x += cap
    }
    text(line.words, x + 6 * u, y, 13, paper, 'left', 53 * u)
  })
  if (H.note) strip(H.note, noteY, wide, 12, paper)
}
