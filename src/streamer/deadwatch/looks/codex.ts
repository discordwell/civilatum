// The painter players get: the light, the dead, the guns and the HUD, in whichever place the match is (depotSite.ts,
// officeSite.ts).
import { apart, healthShare, hudBoxes, hudUnit, toPicture } from '../hud'
import type { Box } from '../hud'
import type { Frame, MakeLook } from '../look'
import { mannerOf } from '../manner'
import { bathsSite } from './bathsSite'
import { dead } from './dead'
import { depotSite } from './depotSite'
import { officeSite } from './officeSite'
import { Quads, multiply, perspective, program, viewOf } from './gl'
import {
  X, Y, Z, PI, abs, add, alloy, brass, cos, cross, green, ink, iron, max, min, mul, parts, red, rgb, sat, sides,
  sin, smooth, tar, v, wood, GLYPHS, SHEET, blood, blueSteel, placed, Batch, type Parts, type RGB, type V,
} from './kit'
import type { Site } from './site'
import { spout } from './water'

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

const glsl = (c: RGB) => `vec3(${c.map((x) => x.toFixed(3))})`

const frag = (site: Site) => `
in vec3 P,N,C;
in vec2 st;
flat in float matID;
uniform highp int mode;
uniform vec3 eye,muzzle;
uniform float flash,clockTime,fail,downed;
uniform vec4 wound;
uniform vec2 screen;
uniform sampler2D grain,plan,printMap,glyphs;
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
  vec3 site=texture(plan,(P.xz+n.xz*.065)/vec2(${site.ground.cols}.,${site.ground.rows}.)).rgb;
  bool letter=mode!=0 && id>=40;
  if(letter){
    // A letter on its card: dark on a pale one, pale on a dark one.
    float g=float(id-40);
    vec2 q=clamp(vec2(st.x+.5,.5-st.y),.015,.985);
    float a=texture(glyphs,(vec2(mod(g,8.),floor(g*.125))+q)/vec2(8.,5.)).a;
    float pale=step(.4,dot(C,vec3(.3,.6,.1)));
    base=mix(C,mix(vec3(1.,.93,.74),vec3(.06,.07,.09),pale),a);
    glow=base*mix(.62,.3,pale);
  }else if(mode==0){
    ao=mix(.36,1.,site.r);
    if(!floorMat) ao=mix(ao,1.,smoothstep(0.,1.6,P.y))*(.58+.42*smoothstep(0.,.56,P.y));
    float drip=texture(grain,uv*vec2(3.6,.17)).g;
    float runnel=smoothstep(.68,.86,drip+.14*(fleck-.5));
    if(id==0){
${site.wall}
    }
    if(floorMat){
${site.floor}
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
    }else if(id==10){
      base=texture(printMap,C.rg).rgb;
      glow=base*C.b;
    }else if(id==23){
      // Water with lamps in it: two sheets of mist drift over one another, and where they meet the light gathers.
      float a=texture(grain,P.xz*.11+vec2(clockTime*.013,clockTime*.019)).r;
      float b=texture(grain,P.xz*.17-vec2(clockTime*.021,clockTime*.011)).r;
      float web=1.-smoothstep(.0,.075,abs(a-b));
      float under=fract((P.x+.9*(a-.5))*.5);
      float mark=smoothstep(.055,.03,abs(under-.5))*smoothstep(3.6,4.3,P.z)*smoothstep(13.4,12.7,P.z);
      base=mix(vec3(.03,.36,.42),vec3(.1,.62,.62),b);
      base=mix(base,vec3(.02,.12,.24),mark*.75);
      glow=base*.85+vec3(.34,.86,.72)*web*.42;
      n=normalize(vec3((a-.5)*.7,1.,(b-.5)*.7));
      r=reflect(-V,n);
      shine=.9;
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
  if(!letter) base*=.91+.18*fleck;
  vec3 lit=${glsl(site.shade)}*(1.+.33*n.y);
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
    ${site.lamps.map(([x, z, hue], i) =>
      `lamp(vec3(${x.toFixed(2)},${site.lampY.toFixed(2)},${z.toFixed(2)}),${glsl(site.hues[hue])}`
      + `${i === site.fails ? '*fail' : ''},n,r,shine,lit,spec);`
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
      glow+=${glsl(mul3(site.shade, .19))}*bounce*shade*(.75+.25*ao);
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
    col=mix(col,${glsl(site.haze)}+vec3(.045,.08,.09)*site.g,mist);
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
function textures(gl: WebGL2RenderingContext, site: Site) {
  const { cols: COLS, rows: ROWS, solids: SOLIDS, openings: OPENINGS } = site.ground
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
  canvas.width = SHEET.w
  canvas.height = SHEET.h
  placed(site.prints).forEach(({ x, y, w, h }, i) => {
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    c.translate(x, y)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    site.prints[i].draw(c, w, h)
    c.restore()
  })
  upload()
  // One character a cell, white on nothing: paper and flaps bring their own colours.
  canvas.width = 1024
  canvas.height = 640
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#fff'
  c.font = '800 124px "Archivo Variable"'
  c.fontStretch = 'condensed'
  ;[...GLYPHS].forEach((ch, i) => c.fillText(ch, 128 * (i % 8) + 64, 128 * (i >> 3) + 70, 116))
  upload()
  return () => all.forEach(t => gl.deleteTexture(t))
}

const down = v(0, -1, 0)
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

const mul3 = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

interface Impact {
  t: number
  at: V
  /** The way out of the wall it is in. */
  into: 'flesh' | 'water' | V
  shutter?: boolean
}

const FONT = '900 72px "Archivo Variable"'

export const makeCodex: MakeLook = ({ scene, hud }) => {
  const gl = scene.getContext('webgl2', { antialias: true, alpha: false })
  const ctx = hud.getContext('2d')
  if (!gl || !ctx) return null
  const b = parts(gl)
  function open(site: Site) {
    const prog = program(gl!, vert, frag(site))
    let free = textures(gl!, site)
    // Words painted before their letters have come are painted again.
    if (!document.fonts.check(FONT)) void document.fonts.load(FONT).then(() => {
      if (gone) return
      free()
      free = textures(gl!, site)
    }, () => {})
    let gone = false
    const [q, dust] = [new Quads(), new Quads()]
    site.station(q)
    site.air(dust)
    const place = q.mesh(gl!)
    const motes = dust.mesh(gl!)
    prog.use()
    ;['grain', 'plan', 'printMap', 'glyphs'].forEach((name, i) => gl!.uniform1i(prog.at(name), i))
    // Light falls in through the holes in an outer wall that have a sill; a door is just a door.
    const spill = site.ground.openings.filter(o => o.sill).map(o => {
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
    return {
      site, prog, place, motes, spill,
      dispose() {
        gone = true
        place.dispose()
        motes.dispose()
        free()
        gl!.deleteProgram(prog.id)
      },
    }
  }
  /** The place the match is in, made when it gets there. */
  let here: ReturnType<typeof open> | null = null
  const impacts: Impact[] = []
  let previous = -1
  let swapped = -1
  gl.enable(gl.DEPTH_TEST)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const mode = (i: number) => gl.uniform1i(here!.prog.at('mode'), i)
  function transparent(room = false) {
    if (!gl) return
    mode(3)
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    b.soft.draw()
    if (room) {
      mode(4)
      here!.motes.draw()
    }
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    b.soft.clear()
  }
  return {
    draw(f) {
      if (gl.isContextLost()) return
      const { now, eye, s, w, h } = f
      const want = s.ground === 'depot' ? depotSite : s.ground === 'baths' ? bathsSite : officeSite
      if (here?.site !== want) {
        here?.dispose()
        here = open(want)
        impacts.length = 0
      }
      const { site, prog, place, spill } = here
      if (now < previous) {
        impacts.length = 0
        swapped = -1
      }
      // A repaint of a paused frame can carry the same burst of hits.
      if (now !== previous) for (const e of f.events) {
        if (e.type === 'swap') swapped = now
        if (e.type === 'hit' || e.type === 'kill') impacts.push({ t: now, at: e.at, into: 'flesh' })
        if (e.type === 'shot') for (const h of e.hits) {
          if (h.kind === 'water') impacts.push({ t: now, at: h.at, into: 'water' })
          if (h.kind === 'solid') impacts.push({ t: now, at: h.at, into: h.normal, shutter: h.solid?.kind === 'shutter' })
        }
        // They go up, and the holes in them with them.
        if (e.type === 'lunch') impacts.splice(0, impacts.length, ...impacts.filter((a) => !a.shutter))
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
      site.moving?.(b, f)
      for (const list of [s.ghouls, s.corpses, site.others?.(f) ?? []]) for (const g of list) {
        const dx = g.x - eye.x
        const dz = g.z - eye.z
        const depth = -dx * back.x - dz * back.z + (eye.y - 1) * back.y
        if (depth < -2 || abs(dx * right.x + dz * right.z) > depth * Math.tan(eye.fovY / 2) * w / h + 3) continue
        if (site.figure?.(b, g, f)) continue
        dead(b, g, now, f.alpha, eye, dx * dx + dz * dz, f.waits, mannerOf(s, g, now))
      }
      for (const a of impacts) {
        const t = now - a.t
        if (a.into === 'water') {
          spout(b, a.at, t)
          continue
        }
        const n = a.into === 'flesh' ? null : a.into
        if (n) {
          // A hole, flat in the wall: anything thicker is a peg to whoever sees it from the side.
          b.rod.limb(add(a.at, n, -.005), add(a.at, n, .008), .055, .059, n.x ? Z : X, tar)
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
      site.lamps.forEach(([x, z, hue], i) => {
        const k = (i === site.fails ? fail : 1) * .2
        b.soft.push(mul(right, 3.6), mul(up, 2.2), back, v(x, site.lampY, z), mul3(site.hues[hue], k))
      })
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
      overlay(ctx, f, readsAt(f, site))
    },
    dispose() {
      here?.dispose()
      b.dispose()
    },
  }
}

const paper = '#fff1cd'
const amber = '#ffb84d'
const mint = '#7ff1d3'
const danger = '#ff6046'
const black = '#08151bf0'
/** Where in the picture that is which one plays by, or null when it is not in it. */
function readsAt(f: Frame, { reads }: Site): Box | null {
  if (!reads) return null
  const { at, w, h } = reads
  const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => toPicture(f.eye, v(at.x + x * w / 2, at.y + y * h / 2, at.z), f.w, f.h))
  if (corners.some((p) => !p)) return null
  const [xs, ys] = [corners.map((p) => p!.x), corners.map((p) => p!.y)]
  const box = { x: min(...xs), y: min(...ys), w: max(...xs) - min(...xs), h: max(...ys) - min(...ys) }
  return box.x < f.w && box.x + box.w > 0 && box.y < f.h && box.y + box.h > 0 ? box : null
}

function overlay(c: CanvasRenderingContext2D, f: Frame, board: Box | null) {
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
  for (let i = H.left === null ? 1 : 0; i < 3; i++) {
    const y = (H.left !== null ? 25 + 20 * i : 9 + 24 * i) * u
    text(['LEFT', 'SCORE', 'KILLS'][i], 74 * u, y, 12, i ? '#bad1cf' : amber, 'left', 43 * u)
    text([H.left ?? '', H.score.toLocaleString('en-US'), H.kills][i], 170 * u, y, 17, paper, 'right', 54 * u)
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
  if (H.last !== null && H.behind === null) {
    c.save()
    c.rotate(H.last)
    const far = (58 + 4 * sin(f.now * 6)) * max(.8, u)
    c.beginPath()
    c.moveTo(-11, -far)
    c.lineTo(0, -far - 15)
    c.lineTo(11, -far)
    c.lineTo(0, -far - 4)
    c.closePath()
    c.strokeStyle = black
    c.lineWidth = 4
    c.stroke()
    c.fillStyle = amber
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
    const width = (p.big ? 144 : 54) * u
    // Up from where they were earned, but not over the board.
    const under = board && loc.y > board.y + board.h && abs(loc.x - board.x - board.w / 2) < (board.w + width) / 2 ? board.y + board.h + 13 * u : 16
    const y = max(under, loc.y - u * (24 + p.age * 67))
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
  function strip(t: string, y: number, width: number, size: number, tint: string, at = cx) {
    const ht = max(17, (size + 9) * u)
    const x = safe(at, y, width, ht)
    ticket(x - width / 2, y - ht / 2, width, ht)
    text(t, x, y, size, tint, 'center', width - 14 * u)
  }
  if (H.banner) {
    const a = H.banner
    c.globalAlpha = sat((1.6 - a.age) * 4)
    // Where there is a board to read it stands over it, at the top of the picture, or else under it.
    const over = board && board.y > 64 * u
    const y = !board ? max(99 * u, cy * .43) : over ? 21 * u : max(21 * u, board.y + board.h + 21 * u)
    const x = board && over ? max(cx, 287 * u) : cx
    strip(a.text, y, 208 * u, 23, a.tone === 'bad' ? danger : a.tone === 'good' ? mint : amber, x)
    if (a.sub) strip(a.sub, y + 29 * u, 183 * u, 14, paper, x)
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
