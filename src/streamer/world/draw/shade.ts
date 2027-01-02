// The light itself, for every shader that draws the world: light is counted as light (twice as much is twice as much, and there is no end above) and
// only the last pass makes a picture of it (film.ts). Here is the sun with its soft shadow, the sky with what stands in its way, what the ground and the
// neighbours throw back, the air, and the grey plan of what is not finished.
import { STUDS, STUFF } from '../types'
import { CONED } from './cones'
import { SHARP } from './eye'
import { MOST_BEAMS } from './light'
import { BLOTS, TILES } from './marks'
import { ALP } from './alp/block'
import { BOUNCED } from './alp/bounce/glsl'
import { WOODLIGHT } from './alp/grove/light'
import { MISTY } from './alp/mist'

const float = (n: number) => (Number.isInteger(n) ? `${n}.` : `${n}`)
const stuffs = Object.entries(STUFF).map(([name, n]) => `const float ${name.toUpperCase()}=${n}.;`).join('\n')
const numbers = [...Array(Math.max(...Object.values(STUFF)) - 19).keys()].map((i) => TILES[i + 20] ?? [0, 1, 0, 0])

/** Paint to light and back, and how light is packed into the picture: ten bits a colour, with room above white. */
export const LIGHT = `
vec3 lin(vec3 c){ c=max(c,0.); return c*(c*(c*.305306+.682171)+.012523); }
vec3 dis(vec3 c){ return max(1.055*pow(max(c,0.),vec3(.416667))-.055,0.); }
vec3 packed(vec3 c){ c=max(c,0.); return sqrt(c/(c+1.)); }
vec3 unpacked(vec3 e){ e*=e; return e/max(1.-e,.002); }
float bright(vec3 c){ return dot(c,vec3(.25,.65,.1)); }
`

/** What the sky is in one direction, without its clouds and its sun. What is far away turns into it. */
export const HEAVEN = `
#if AS_ALP
${ALP}
vec3 airAt(vec3 d){ return alpSky(d); }
#else
vec3 airAt(vec3 d){
  float up=max(d.y,0.), s=max(dot(d,discNight.xyz),0.);
  // Pale at its foot, and there a breath of gold; between the two it stays blue.
  float foot_=exp(-up*6.4);
  vec3 c=mix(top,low,foot_);
#if !AS_GREY && !AS_CARD
  c*=mix(vec3(1.),vec3(1.16,1.02,.82),foot_*foot_*foot_*(1.-discNight.w));
  // Towards the sun it glows, and more so near the ground.
  float s4=s*s*s*s, day=(1.-.85*discNight.w)*min(bright(low)*5.,1.); // where the sky is black there is no air to glow
  vec3 gold=low*vec3(.6,.4,.17)+glow*vec3(.38,.22,.065);
  // From gold at the foot over rose to the blue above, so that half a sky towards the sun is not one pale colour.
  gold=mix(gold,low*vec3(.62,.4,.42)+glow*vec3(.2,.1,.09),smoothstep(.06,.42,up)*(1.-s4));
  c=mix(c,gold,clamp((.12*s*s+.42*s4)*exp(-up*4.6)+.45*pow(s,18.),0.,.85)*day);
  c+=glow*vec3(.42,.28,.12)*pow(s,40.)*.6*day;
#endif
  return c;
}
#endif
`

/** Only for programs that do leave points out: three of them. */
export const PARTLY = `
/** What is there only so much: some of a pixel's samples have it; or, where it has one and the pictures are mixed (steady.ts), some of the pictures. */
float partly(float much){
  if(again.z<.5) return much;
  if(much<1.){
    // Of any four points in a square, and at each point in any four pictures, one each is there at a quarter, two at a half: a finer sieve than that is seen as dots.
    ivec2 g=ivec2(gl_FragCoord.xy), h=g>>1;
    int a=(((g.x^g.y)&1)*2+(g.y&1)+int(again.z+.5))&3, b=((h.x^h.y)&1)*2+(h.y&1);
    if(much<=(float(a==1?2:a==2?1:a)+(float(b)+.5)*.25)*.25) discard;
  }
  return 1.;
}
`

/** What all of them share: names for the materials, the tiles of strokes, light and shadow, haze, and the grey plan of a place. */
export const COMMON = `
${stuffs}
const vec4 TILE[${numbers.length}]=vec4[${numbers.length}](${numbers.map((t) => `vec4(${t.map(float).join()})`).join()});
uniform sampler2DArray marks;
uniform highp sampler2DShadow nearShade, wideShade, liveShade;
uniform highp sampler2D nearDeep; // the first of them again, as metres and not as an answer
uniform sampler2D above;          // the world from above: the light that comes from it, and how high it is (above.ts)
const vec3 GREY3=vec3(.3,.59,.11);
// For 1985 the picture knows where he is, and everything else is nothing (old.ts).
#if AS_OLD
#define SOLID 0.
#else
#define SOLID 1.
#endif
// And what goes with the wind or runs downhill: nobody knows where a point of that was in the picture before (steady.ts).
#define SWAYS .667
// And what flits is somewhere else in every picture, a drop, a spark: of that only the newest counts. (Nobody but that and his thinnest hairs writes so little.)
#define FLITS .3334
${LIGHT}
${HEAVEN}
/** Half way between the sun and the eye, for a shine. Whoever looks straight into the sun has the two against each other, and nothing is half way. */
vec3 halfway(vec3 way){ vec3 h=key-way; return h/max(length(h),1e-4); }
/** What is seen from the side, 1, and from straight above, 0: a number a hair less than nothing has no fifth power on some machines. */
float slanted(float straight, float tight){ return pow(clamp(1.-straight,0.,1.),tight); }
#ifdef FRAGMENT
vec3 blots(vec2 p){ return texture(marks,vec3(p,${BLOTS}.),again.w).rgb; }
#else
vec3 blots(vec2 p){ return texture(marks,vec3(p,${BLOTS}.)).rgb; }
#endif
/** Which way a pattern lies on a face: along its two longest sides. */
vec2 flatten(vec3 q, vec3 m){
  vec3 a=abs(m);
  return a.y>.62?q.xz:a.x>a.z?vec2(q.z,-q.y):vec2(q.x,-q.y);
}
float tap(highp sampler2DShadow map, vec3 uv, float texel){
  vec2 o=vec2(.74,-.74)*texel;
  return .25*(texture(map,uv+vec3(o,0.))+texture(map,uv-vec3(o,0.))+texture(map,uv+vec3(o.xx,0.))+texture(map,uv-vec3(o.xx,0.)));
}
#ifdef FRAGMENT
/** A number for each pixel, as even as can be over any few of them. */
float grainy(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+again.x); }
/** In four steps, for a pixel has four samples, and never between two of them: that would be dots. Where it has one (partly) as it is. */
float fourth(float much){ return again.z>.5?much:floor(much*4.+.5)*.25; }
const vec2 DISC[16]=vec2[16](vec2(0.177,0.000),vec2(-0.226,0.207),vec2(0.035,-0.394),vec2(0.285,0.371),vec2(-0.522,-0.092),vec2(0.495,-0.315),vec2(-0.165,0.616),vec2(-0.316,-0.608),vec2(0.685,0.250),vec2(-0.712,0.294),vec2(0.343,-0.734),vec2(0.254,0.809),vec2(-0.765,-0.443),vec2(0.897,-0.197),vec2(-0.547,0.779),vec2(-0.127,-0.976));
/** The near shadow: sharp where a thing stands on the ground, softer the further its shadow falls. */
float softly(vec3 uv, vec3 n){
  // How deep a plane like this one goes to the side of the point: so it does not shade itself, however wide the search.
  vec3 m=mat3(sunNear)*n*vec3(${float(SHARP.half)},${float(SHARP.half)},${float(-SHARP.deep)});
  vec2 tilt=clamp(m.xy/max(m.z,.12),-4.,4.)*${float(SHARP.half / SHARP.deep)};
  if(film.y<1.5) return tap(nearShade,uv-vec3(0.,0.,.00012),1./${float(SHARP.texels)});
  // The four pixels that are shaded together look a quarter of a step apart, and in the end each gets what all four have seen (sunbeam).
  ivec2 four=ivec2(gl_FragCoord.xy)&1;
  float turn=(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy*.5),vec2(.06711056,.00583715))))+float(four.x+2*four.y)*.25+again.x)*6.2832;
  vec2 cs=vec2(cos(turn),sin(turn));
  mat2 spin=mat2(cs.x,cs.y,-cs.y,cs.x);
  float sum=0., n_=0.;
  const float WIDE=${float(0.2 / (2 * SHARP.half))};
  // Where the pictures are mixed (steady.ts) each looks another way, and a third of the looks do.
#if AS_ALP
  bool mixes=again.z>.5;
#else
  const bool mixes=false;
#endif
  for(int i=0;i<(mixes?4:8);i++){
    vec2 o=spin*DISC[mixes?i*4+1:i*2+1]*WIDE;
    float d=textureLod(nearDeep,uv.xy+o,0.).r;
    if(d<uv.z+dot(tilt,o)-.0004){ sum+=d; n_+=1.; }
  }
  float plain=tap(nearShade,uv-vec3(0.,0.,.00012),1./${float(SHARP.texels)});
  float gap=max(uv.z-(n_>0.?sum/n_:textureLod(nearDeep,uv.xy,0.).r),0.)*${float(2 * SHARP.deep)};
  // A thread far off throws no line: the edge of a cloth 26 m away had been a zip of stripes down the side of a bath tub.
  plain=mix(plain,1.,smoothstep(2.5,9.,gap));
  if(n_==0.) return plain;
  float wide=clamp(gap*.024,.018,.17)/${float(2 * SHARP.half)};
  float lit=0.;
  int many=mixes?6:16;
  for(int i=0;i<many;i++){
    vec2 o=spin*DISC[mixes?i*3:i]*wide*1.1;
    lit+=texture(nearShade,vec3(uv.xy+o,uv.z+dot(tilt,o)-.00014));
  }
  // What only one or two of them have seen is thin, like his tail: that stays a clear line.
  return mix(plain,lit/float(many),smoothstep(.5,3.5,mixes?n_*2.:n_));
}
#else
float softly(vec3 uv, vec3 n){ return texture(nearShade,uv); }
#endif
#if AS_ALP
${WOODLIGHT}
#endif
/** 1 in the sun, 0 in the shadow. */
float sunbeam(vec3 p, vec3 n){
  float slant=1.-max(dot(n,key),0.);
  vec3 a=(sunNear*vec4(p+n*sizes.x*(.8+2.2*slant),1.)).xyz;
  // Beyond its reach along the light too: from high up in the sky the ground is too far below it.
  float inner=1.-smoothstep(.9,.985,max(max(abs(a.x),abs(a.y)),abs(a.z)));
  float sharp=1., wide=1., wood_=1.;
  if(inner>0.) sharp=softly(a*.5+.5,n);
#if AS_ALP
  // Under the crowns of the wood the sun is where somebody has let it in, and only what stands near throws a shadow there.
  float roof_=roofed_(p.xz);
  if(roof_>0.){
    // How far before it whatever is in its way stands: a trunk forty metres off is none.
    float before_=max(a.z*.5+.5-textureLod(nearDeep,a.xy*.5+.5,0.).r,0.)*${float(2 * SHARP.deep)};
    float in_=mix(1.,mix(sharp,1.,smoothstep(9.,16.,before_)),inner)*shafts_(p);
    if(roof_>=1.) return in_*sunny_(p);
    wood_=in_;
  }
#endif
  if(inner<1.){
    vec3 b=(sunFar*vec4(p+n*sizes.y*(.7+1.8*slant),1.)).xyz;
    float out_=smoothstep(.86,.99,max(max(abs(b.x),abs(b.y)),abs(b.z)));
    if(out_<1.){
      vec3 q=vec3(b.xy,b.z-.0004)*.5+.5;
#if AS_ALP
      // What moves lies there in points twice as large, so one stands twice as far off it: an ox had thrown stripes of himself on his own back.
      vec3 m_=(sunFar*vec4(p+n*sizes.y*(1.6+3.8*slant),1.)).xyz;
      wide=min(tap(wideShade,q,1./float(textureSize(wideShade,0).x)),texture(liveShade,vec3(m_.xy,m_.z-.001)*.5+.5));
#else
      wide=min(tap(wideShade,q,1./float(textureSize(wideShade,0).x)),texture(liveShade,q));
#endif
      wide=mix(wide,1.,out_);
    }
  }
  float lit=mix(wide,sharp,inner);
#if AS_ALP
  if(roof_>0.) lit=mix(lit,wood_,roof_);
#endif
#ifdef FRAGMENT
  if(film.y>1.5){
    vec2 four=vec2(ivec2(gl_FragCoord.xy)&1)-.5;
    lit-=dFdx(lit)*four.x;
    lit-=dFdy(lit)*four.y;
    lit=clamp(lit,0.,1.);
  }
#endif
#if AS_ALP
  // And what goes before the sun up there (alp/passes.ts).
  lit*=sunny_(p)*eagled_(p.xz);
#endif
  return lit;
}
/** What stands round a point: how much of the sky is left over it (a), and the light its neighbours and the ground throw at it (rgb). */
float deepIn(vec3 p){ return well.w<=0.?0.:well.w*(1.-smoothstep(well.y,well.z,p.y))*(1.-smoothstep(well.x-1.,well.x+2.,length(p.xz))); }
vec4 about_(vec3 p, vec3 n){
  float down=.5-.5*n.y;
#if AS_ALP
  float sunny=sunny_(p);
#else
  const float sunny=1.;
#endif
  vec3 plain=(glow*.5*sunny+shade)*vec3(.2,.19,.13)*down;
  if(overhead.z<=0.) return vec4(plain,1.);
  vec3 q=p+n*.4;
  vec2 o=(q.xz-overhead.xy)/overhead.z;
  float in_=1.-smoothstep(.8,.97,max(abs(o.x),abs(o.y)));
  if(in_<=0.) return vec4(plain,1.);
  vec2 uv=o*.5+.5;
  float m=.5/overhead.z, shut=0.;
  // To two sides only, where the machine is weak.
  int sides=film.y<.5?2:4;
  for(int i=0;i<4;i++){
    if(i>=sides) break;
    int j=sides==2?i*3:i;
    vec2 a=vec2(j<2?.8:-.6,(j&1)==0?.6:-.8), b=vec2(a.y,-a.x)*vec2(.4,1.)+a*.7;
    float h=max(textureLod(above,uv+a*.75*m,1.6).a-q.y-.05,0.), k=max(textureLod(above,uv+b*2.9*m,3.4).a-q.y-.1,0.);
    shut+=h*h/(h*h+.35)+k*k/(k*k+5.);
  }
  shut*=4./float(sides);
  float lid=smoothstep(.15,1.,textureLod(above,uv,2.).a-q.y);
  float open_=(1.-.105*shut)*(1.-.5*lid);
#if AS_TRASH
  // At its foot, a hand high, everything that stands on something is dark: right beside it lies the ground. (Under a roof that is what one sees from above, and nobody's foot.)
  if(film.y>1.5&&n.y<.6) open_*=1.-.6*(1.-abs(n.y))*exp(-abs(p.y-textureLod(above,uv,0.).a)*5.);
#endif
  vec4 near_=textureLod(above,uv,4.3);
  // Under a red bridge it is red, over a lawn green from below.
  // And in a hall (a roof that goes on for ten metres; a tree is none) the light goes to and fro: on the floor inside an orange cone lies orange.
  vec4 roof=textureLod(above,uv,5.6);
  float hall=lid*smoothstep(1.7,5.,roof.a-q.y);
#if AS_ALP
  // A stone vault under a house is no tent: what the sun does to the roof high above nobody sees down there.
  near_.rgb*=mix(1.,.3,hall); roof.rgb*=.2;
  // The picture from above is painted in the sun (above.ts): while a cloud goes by only what the sky has done to it comes back.
  near_.rgb*=mix(.4,1.,sunny); roof.rgb*=mix(.4,1.,sunny);
#endif
  vec3 back=near_.rgb*(down*.62/(1.+.3*max(p.y-near_.a,0.))+.45*lid*(1.-down))+(roof.rgb*1.9+shade*.07)*hall*(1.-down)*(1.-well.w);
#if AS_ALP
  // Up here there is sky in every shadow: nothing under it is ever black.
  return mix(vec4(plain,1.),vec4(back,.4+.6*clamp(open_,0.,1.)),in_);
#else
  return mix(vec4(plain,1.),vec4(back,clamp(open_*(1.-.62*deepIn(p)),.12,1.)),in_);
#endif
}
#if AS_ALP
${BOUNCED}
#endif
vec4 about(vec3 p, vec3 n){
#if AS_ALP
  // What is known need not be guessed. While it comes one goes over into the other.
  // At night an eye has got used to it: where nothing gets to it is deep blue, and never black (under the crowns of the wood one had seen him, and nothing else).
  vec4 back_=alpBack.x>0.?bounced_(p,n):vec4(0.,0.,0.,-1.);
  if(moonlight>0.&&back_.a>=0.) back_.a=mix(back_.a,max(back_.a,(.75+.25*n.y)*(1.+1.2*roofed_(p.xz))),moonlight);
  if(back_.a>=0.&&alpBack.x>=1.) return back_;
#endif
  vec4 r=about_(p,n);
#if AS_ALP
  float roof_=roofed_(p.xz);
  if(roof_>0.) r=woodsky(r,p,n,roof_);
  if(back_.a>=0.) r=mix(r,back_,alpBack.x);
#endif
  return r;
}
#if AS_ALP
// The sun on this point and what stands round it, asked for once for whatever it is made of (surface.ts, main). Written out in each of the alp's stuffs it had stood in one program eleven times, and every visitor's machine
// was two seconds at that program before it drew anything (2027-01-01).
float sunHere=1.;
vec4 roundHere=vec4(0.,0.,0.,1.);
#endif
/** The light of the sky, where nothing is in its way: most from above, and warm from where the sun is. */
vec3 dome(vec3 n){
  float side=max(dot(normalize(vec3(n.x,.001,n.z)),normalize(vec3(key.x,.001,key.z))),0.)*(1.-abs(n.y));
#if AS_ALP
  side*=1.-alpCool.w;
#endif
  return shade*(.68+.32*n.y)+glow*vec3(.11,.085,.06)*side;
}
/** Whether a paint is a yellow or an orange one, and no brown (wood, cardboard) and no gold that is nearly grey. */
// 1: a lawn, whatever yellow is in its green. It stays green in the shade of the sky and in the warmest sun: a bank behind his title had been as golden as he is, (228, 181, 40), for whatever is yellow goes
// to orange. The straw of the old west is none (0).
float leafy=0.;
float golden(vec3 c){
  float most=max(c.r,max(c.g,c.b)), pure=(most-c.b)/max(most,1e-4);
  return smoothstep(.86,.95,pure)*smoothstep(.13,.3,c.g/max(c.r,1e-4))*(1.-smoothstep(.8,1.05,c.g/max(c.r,1e-4)))*smoothstep(.05,.22,most);
}
/** Paint in the light. \`soft\`: how far the light goes into it, 0 stone to 1 wax. \`r\` is what stands round it. */
vec3 painted(vec3 c, vec3 n, float sun, vec4 r, float soft){
  float l=dot(n,key);
#if AS_ALP
  c=moonseen(c,MOON_TAKES);
#endif
  // It turns into the shade slowly, and the red last.
  vec3 turn=smoothstep(vec3(-.12,-.07,-.04)-soft*vec3(.42,.26,.2),vec3(.74),vec3(l)), sky=dome(n)*r.a+r.rgb;
#if !AS_GREY && !AS_OLD && !AS_CARD
  // A blue sky makes yellow green. In the shade of something it goes to orange and down to brown, as every painter has it: a duck, a helmet, straw.
#if AS_ALP
  sky=mix(sky,bright(sky)*vec3(2.1,1.12,.5)+glow*.035,golden(c)*(1.-leafy)*(1.-moonlight));
#else
  sky=mix(sky,bright(sky)*vec3(2.1,1.12,.5)+glow*.035,golden(c)*(1.-leafy));
#endif
#endif
  return c*(glow*turn*sun+sky);
}
/**
 * What has to be read wherever it hangs (the paper of whoever says or wants something, surface.ts): it is as bright as it is painted, but in the colour of the light that is here, so that nothing of it is ever white in the
 * evening; and at night it is paper in moonlight.
 */
vec3 byTheLight(vec3 c){
#if AS_GREY || AS_OLD
  return c/film.x;
#else
  vec3 hue=glow*.55+shade*.75;
  hue/=max(max(hue.r,max(hue.g,hue.b)),1e-3);
  return c*mix(vec3(1.),hue,mix(.8,.45,discNight.w))*mix(1.,.8,discNight.w)/film.x;
#endif
}
/** What a smooth thing shows of the world: the sky, or below that the ground. */
#if AS_ALP
/** \`up\`: how high it looks there; \`sky\`: what of the sky lies in that direction, for whoever has asked for it already. */
vec3 mirrors(float up, vec3 sky, vec4 r, float rough){
  // Where the light is known nothing has to be added for what is not.
  float more_=.12*(1.-alpBack.x), much_=mix(1.4,.95,alpBack.x);
  return mix(r.rgb*much_+shade*more_,sky*r.a,smoothstep(-.12-rough,.12+rough,up));
}
vec3 mirrored(vec3 d, vec4 r, float rough){ return mirrors(d.y,airAt(vec3(d.x,max(d.y,0.),d.z)),r,rough); }
#else
vec3 mirrored(vec3 d, vec4 r, float rough){
  return mix(r.rgb*1.4+shade*.12,airAt(vec3(d.x,max(d.y,0.),d.z))*r.a,smoothstep(-.12-rough,.12+rough,d.y));
}
#endif
/** And in headlights: a cone with a brighter one in it, on the ground and on whatever stands in it. Where two of them meet the brighter one shows. */
vec3 beamed(vec3 lit, vec3 c, vec3 p, vec3 n){
  float most=0.;
  for(int i=0;i<${MOST_BEAMS};i++){
    vec4 from=beams[i*2];
    if(from.w<=0.) break;
    vec2 way=beams[i*2+1].xz;
    vec3 q=p-from.xyz;
    float d=dot(q.xz,way);
    if(d<0.||d>from.w) continue;
    float side=abs(q.z*way.x-q.x*way.y), wide=1.3+.3*d;
    float k=(1.-smoothstep(wide*.7,wide*1.1,side))*(.45+.55*(1.-smoothstep(wide*.3,wide*.75,side)));
    k*=smoothstep(0.,.5,d)*(1.-smoothstep(.45,1.,d/from.w))*(1.-smoothstep(.7,1.,q.y/(1.2+.24*d)))*(1.-smoothstep(.7,1.,-q.y/(3.+.35*d)));
    k*=max(smoothstep(.0,.2,-dot(n,q)/max(length(q),.01)),smoothstep(.6,.9,n.y));
    most=max(most,k);
  }
  return lit+c*vec3(2.6,1.75,.8)*most;
}
/**
 * What the mirror ball on his head throws on everything round him (hats/works/light.ts): spots of coloured light in rows that go round, large and pale the further they fall. They are
 * light and no paint: on grass they lie on the blades, on him they run over his back.
 */
vec3 mirrorball(vec3 c, vec3 p, vec3 n){
  if(lampHue.w==0.) return vec3(0.);
  // Under water it is the sun that comes through the waves: a net of it, on all that looks up.
  if(lampHue.w<0.){
    vec2 q=p.xz-key.xz*p.y/max(key.y,.2);
    vec3 a=blots(q/9.7+time*vec2(.016,.01)), b=blots(q.yx/8.3-time*vec2(.013,.018));
    float k=max(0.,1.-abs(a.b+b.b-1.)*3.6);
    return c*glow*(k*k*(.35+1.5*smoothstep(.35,.75,a.r*.5+b.g*.5))*smoothstep(.8,.96,n.y)*step(p.y,foot.y+6.)*(1.-smoothstep(14.,40.,length(p.xz-foot.xz))));
  }
#if AS_ALP
  return vec3(0.);
#else
  vec3 d=p-foot.xyz-vec3(0.,4.7,0.);
  float r=max(length(d),.4);
  if(r>34.) return vec3(0.);
  d/=r;
  float up=asin(clamp(d.y,-1.,1.))*3.7, row=floor(up), high=(row+.5)/3.7, wide=max(cos(high),.1), many=max(floor(wide*14.),4.);
  float round_=(atan(d.z,d.x)+time*(mod(row,2.)<.5?.42:-.34))/6.2832*many+row*.37, cell=floor(round_);
  vec2 o=vec2((round_-cell-.5)*wide*6.2832/many,(up-row-.5)/3.7);
  float h=fract(sin(mod(cell,many)*12.9898+row*78.233)*43758.5453), s=length(o)/(.07+.035*fract(h*7.));
  float k=(1.-smoothstep(.45,1.,s))+.16*exp(-s*s*.7);
  vec3 tint=clamp(abs(fract(h*3.+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);
  tint=mix(tint*tint,vec3(1.,.95,.8),.05);
  return (c*.55+vec3(.12))*tint*k*step(.12,fract(h*13.))*(.35+.65*max(dot(n,-d),0.))*(1.-smoothstep(12.,34.,r))*9.*lampHue.w;
#endif
}
${CONED}
/**
 * Nothing near him is redder or brighter than he is: what stands within eight metres of him and is not he gives way a little, and has all of its colour again as he goes. \`c\` is paint, as light. What can be picked
 * up stays the brightest thing there is: it hangs in a cone of its own (cones.ts).
 */
vec3 yields(vec3 c, vec3 p){
#if AS_TRASH
  float k=1.-smoothstep(6.,10.,length(p-foot.xyz-vec3(0.,1.6,0.)));
  if(k<=0.) return c;
  for(int i=0;i<2;i++) if(cones[i*2].w>0.&&cones[i*2].w<3.&&p.y>cones[i*2].y+.05) k*=smoothstep(.8,1.3,length(p.xz-cones[i*2].xz)/cones[i*2].w);
  // Red, and not pink: a flamingo that is not pink is none.
  float red=smoothstep(.12,.45,c.r-max(c.g,c.b))*(1.-smoothstep(.03,.1,c.b-c.g));
  c=mix(c,mix(vec3(bright(c)),c,.94)*.74,k*red);
  float b=bright(c);
  return c*mix(1.,min(1.,(.52+.55*max(b-.52,0.))/max(b,.01)),k);
#else
  return c;
#endif
}
/** What the lamp on his helmet throws on it, at night: a pool on the road 25 m long, brighter in its middle, and a little round his feet. */
vec3 lamplight(vec3 c, vec3 p, vec3 n){
  vec3 party=mirrorball(c,p,n)+coned(c,p,n);
#if AS_ALP
  if(lamps_>0.) party+=lanterned(c,vec3(0.),n);
#endif
  if(tide.w<=0.) return party;
  vec2 to=vec2(cos(tide.z),-sin(tide.z));
  vec3 d=p-foot.xyz-vec3(to.x*.5,3.,to.y*.5);
  float r=max(length(d),.01);
  d/=r;
  float in_=dot(d,vec3(to.x*.985,-.174,to.y*.985));
  float k=(.4*smoothstep(.84,.93,in_)+.6*smoothstep(.92,.985,in_))*(1.-smoothstep(7.,31.,r))+.12*exp(-r*r*.09);
  return party+c*vec3(3.,2.1,1.05)*k*(.4+.6*max(dot(n,-d),0.))*tide.w;
}
/**
 * The lamp that somebody holds for him and his cheese, and for nothing else (light.ts, \`lantern\`): beside the camera on the side of the sun, in the sun's own colour and not half as strong. Where the sun lights him it is gone;
 * at night it is a warm one.
 */
vec3 besideHim(vec3 n, float sun){
#if AS_GREY || AS_OLD
  return vec3(0.);
#else
  vec3 hue=mix(glow*.5+shade*.12,vec3(.62,.47,.33),discNight.w);
  // Not all of its colour: in an orange evening a white cheek is to stay a white one.
  hue=mix(hue,vec3(bright(hue)),.5);
  return hue*smoothstep(-.4,.95,dot(n,lantern.xyz))*(1.-.9*sun*smoothstep(-.05,.4,dot(n,key)));
#endif
}
/**
 * How he wears the sun: he, his cheese, his hats and whoever sits on them, and nothing else. x: which side of him in the picture a point is on, 1 the side towards the sun, -1 the other one; y: how far the
 * sun stands before the eye, 0 beside us or behind us, 1 in the picture or nearly; z: how far aside of him it stands, 0 straight behind him: there it has no side. \`V\` is towards the eye.
 */
vec3 sunward(vec3 n, vec3 V){
  // From the sun one sees: the one that throws the shadows may stand higher.
  float ahead=-dot(V,discNight.xyz);
  vec3 s=discNight.xyz+V*ahead;
  float aside=length(s);
  return vec3(dot(n,s)/max(aside,.1),smoothstep(-.12,.5,ahead),aside);
}
/** How much of that there is here: none on the plan, on an old machine and in cardboard, where there is no sun, and under water. */
float worn_(){
#if AS_GREY || AS_OLD || AS_CARD
  return 0.;
#else
  return lampHue.w<0.?0.:min(bright(low)*5.,1.);
#endif
}
/** The side that is turned from the sun lies in the shade: a third of the light, as one sees it six tenths, and a tenth of it the sky's. \`much\`: how far it goes; his face it leaves alone.
 * \`r\` is what stands round it: who stands in the shadow of a house where the sky is dark too is dark already, and has next to no side. That goes by the light there is and never by how dark a point is, or the holes in his
 * cheese would stay as they are while all round them goes down, and be gone. */
vec3 turnedAway(vec3 lit, vec3 n, vec3 to, vec4 r, float much){
  float k=max(1.-smoothstep(-.75,.55,to.x),.8-.8*smoothstep(.04,.14,to.z))*(1.-.2*discNight.w);
  vec3 sky=shade/max(bright(shade),.001);
  // Whoever has the sun behind him shows us his dark side, all of it.
  // A tenth as one sees it: of light that is much less, or his cheese would be grey there.
  float open_=smoothstep(.08,.45,bright(dome(n)*r.a+r.rgb+besideHim(n,0.))*film.x);
  vec3 dark=mix(lit,sky*bright(lit),.018)*mix(.95,mix(.6,.48,to.y),open_);
  return mix(lit,mix(lit*mix(1.,mix(1.,.82,open_),to.y),dark,k),much*worn_());
}
#ifdef FRAGMENT
/**
 * How many pixels a point is inside his outline, and how round he is there, in pixels too. \`e\` is how straight one looks at it: on a ball its square grows evenly from the edge, and how fast it does says how large the ball
 * is. Ask it before anything branches.
 */
vec2 inwards(float e){
  float q=e*e, grows=max(length(vec2(dFdx(q),dFdy(q))),1e-6);
  return vec2(q/grows,2./grows);
}
/**
 * How much of his outline here has the sun on it: the side towards it; more of it the nearer it stands behind him, and all round where it stands straight behind him. But not on what is as thin as a finger or an arm, \`round_\` pixels:
 * a line on both sides of that is a drawing.
 */
float sunOn(vec3 to, float round_){
  float near_=(1.-smoothstep(.15,.5,to.z))*smoothstep(-.25,.15,to.x), behind_=1.-smoothstep(.04,.14,to.z);
  return max(smoothstep(0.,.55,to.x),max(near_,behind_)*smoothstep(10.,30.,round_));
}
/** The edge of light on the side towards the sun, where that stands behind him: \`wide\` pixels of a picture 900 high, softer inwards, in the colour of the sun of the place and the hour. */
vec3 edgeOfLight(vec2 lies, vec3 to, float sun, float wide){
  float much=to.y*sunOn(to,lies.y)*worn_(), night=discNight.w;
  if(much<=0.) return vec3(0.);
#if AS_ALP
  // (By day and at dusk there is the other one.)
  much*=smoothstep(.25,.7,night);
  if(much<=0.) return vec3(0.);
#endif
  // In a picture as small as a tile it is two pixels all the same, and something as thin as his tail has it on half of its side.
  float px=min(max(wide*2.*tan(film.w*.5)/(sizes.z*900.),1.7)*mix(1.,.75,night),.65*lies.y);
  float in_=1.-smoothstep(.35,1.,lies.x/max(px,.01));
  float most=max(glow.r,max(glow.g,glow.b));
  vec3 hue=glow/max(most,1e-4);
  // Between the sun and the moon nothing shines, for a minute.
  much*=smoothstep(.03,.4,most);
  hue=mix(mix(hue,vec3(1.),.07),vec3(.5,.68,1.),night);
  // In the shade of a house too: somebody who lights a film holds it there.
  return hue*in_*much*mix(.7,1.,sun)*mix(1.5,1.05,night)*(1.-.5*deepIn(foot.xyz))/film.x;
}
#if AS_ALP
/**
 * The same as long as there is no moon: what stands behind him, the sky or the last of the sun in it, runs over his edge, in the colour it has. It is strongest at the very edge and fades inwards as the form turns to us, \`e\`, how straight one looks at it
 * where no fibre has bent that. White, as hard as a stroke and as wide as the net just was there, it had been chalk on hat and snail (two art directors, 2027-01-01).
 */
vec3 skyOver(float e, vec2 lies, vec3 to, float sun){
  float much=to.y*sunOn(to,lies.y)*worn_()*(1.-smoothstep(.25,.7,discNight.w)), turns=clamp(1.-e*2.1,0.,1.);
  // What is flat has no edge, however much from the side one sees it: a brim.
  much*=turns*turns*(1.-smoothstep(12.,30.,lies.x))*smoothstep(2.,9.,lies.y);
  if(much<=0.) return vec3(0.);
  vec3 d=foot.xyz+vec3(0.,3.,0.)-eye;
  d/=max(length(d),.01);
  vec3 behind_=alpSky(normalize(vec3(d.x,max(d.y,0.)+.1,d.z)));
  // Right beside the sun that is brighter than anything he has on.
  behind_*=min(1.,1.5/(max(behind_.r,max(behind_.g,behind_.b))*film.x+.001));
  return (behind_*.95+glow*.3*sun)*much*(1.-.5*deepIn(foot.xyz));
}
#endif
#endif
/** What the one lamp throws on it (Look.lamp). */
vec3 lamped(vec3 c, vec3 p, vec3 n){
#if AS_ALP
  return vec3(0.);
#else
  if(lampAt.w<=0.) return vec3(0.);
  vec3 d=lampAt.xyz-p;
  float r=max(length(d),.05), k=max(1.-r/lampAt.w,0.);
  return c*lampHue.xyz*k*k*(.25+.75*max(dot(n,d/r)*.8+.2,0.))/(1.+r*r*.06);
#endif
}
/** Far things pale, into the very air that stands behind them; least of all what stands high. */
#if AS_ALP
${MISTY}
vec3 hazy(vec3 c, float far, vec3 way, float y){ return misty(woodmist(c,far,way,y),far,way,y); }
#else
vec3 hazy(vec3 c, float far, vec3 way, float y){
  float t=max(far-glowFrom.w,0.)/max(shadeTo.w-glowFrom.w,1.), thin=exp(-max(y-max(sizes.w,-3.)-12.,0.)/70.);
#if AS_GREY || AS_CARD || AS_OLD
  // In a room, on a plan and on an old machine the air is clearer.
  t*=.45; far*=.3;
#endif
  float f=1.-exp(-1.5*t*(.35+.65*thin)*(1.-.4*smoothstep(35.,90.,eye.y))-max(far-40.,0.)*.0004*thin);
  return mix(c,airAt(vec3(way.x,max(way.y,0.)*.35+.015,way.z)),clamp(f,0.,.97));
}
#endif
/** Metres that the colour has run past here, over a place that is being finished; less than nothing: still a plan. */
float finished(vec3 p, vec4 spot){
#if AS_ALP
  return 99.; // No place up here is ever a plan, and no storm comes (before).
#else
  if(spot.w>=1.) return 99.;
  if(spot.w<=0.) return -99.;
  float ragged=(blots(p.xz/31.).r-.5)*13.+(blots(p.xz/9.).g-.5)*4.;
  return spot.w*(spot.z+18.)-9.-length(p.xz-spot.xy)+ragged;
#endif
}
/** Metres before the front of the storm; less than nothing: it has eaten this. */
#if AS_ALP
float before(vec3 p){ return 999.; }
#else
float before(vec3 p){ return eaten.y==0.?999.:(p.x-eaten.x)*eaten.y+(blots(p.xz/23.).r-.5)*6.; }
#endif
/** Above nothing: this metre of the plan has dropped out. edge is what goes just now. */
float dropped(vec3 p, float left){
  vec3 q=floor(p+.001);
  float h=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);
  return -left-eaten.z-h*eaten.w;
}
const vec3 SHEET=vec3(.93,.88,.77);
#if !AS_ALP
/** What colour a lawn is where it is asked for this one: lush here, sunburnt there. */
vec3 lawn(vec3 c, float tone){ return mix(vec3(dot(c,GREY3)),c,.86)*mix(vec3(.8,.83,.66),vec3(1.1,.95,.62),tone); }
vec3 green(vec3 lit, float sun){ return lit*mix(vec3(1.),vec3(.78,.98,1.12),sun*leafy); }
/** The lawn of a toy race track. */
float squares(vec2 p){
  vec2 s=sin(vec2(p.x+p.y*.35,p.y-p.x*.35)*.42);
  return smoothstep(-.03,.03,s.x*s.y);
}
/** How far a floor is from the mountain: up there the road is violet in the evening, and stays so. */
float offTheHeap(vec3 p){ return smoothstep(88.,106.,length(p.xz)); }
/** Tarmac is a grey thing, in whatever blue somebody had painted it: warm in the sun. \`c\` is light. What is really red or blue on it (a kerb, a line) stays. */
vec3 tarry(vec3 c, vec3 p){
  float most=max(c.r,max(c.g,c.b)), least=min(c.r,min(c.g,c.b));
  float k=offTheHeap(p)*(1.-smoothstep(.75,.9,(most-least)/max(most,1e-4)))*step(c.r,c.b+.02);
  return mix(c,bright(c)*vec3(1.22,1.12,1.03),.86*k);
}
/** The shade on a road is that of a grey thing and not of ink: a quarter of colour at the most, and a little lighter. On the mountain only the blue is taken out of it: the violet of an evening may lie there. */
vec3 ashen(vec3 lit, float sun, vec3 p){
  float b=bright(lit), most=max(lit.r,max(lit.g,lit.b)), least=min(lit.r,min(lit.g,lit.b));
  vec3 was=mix(lit,b*vec3(1.3,1.25,1.42),.62*(1.-sun)*smoothstep(1.7,3.6,lit.b/max(max(lit.r,lit.g),.0005)));
  // So far towards grey that the weakest of the three has eight tenths of the strongest (film.ts gives some of the colour back).
  const float LEAST=.8;
  float k=clamp((LEAST*most-least)/max((b-least)-LEAST*(b-most),1e-5),0.,1.);
  vec3 grey=mix(lit,vec3(b),k)*mix(vec3(1.95,1.84,1.95),vec3(1.),sun);
  return mix(was,grey,offTheHeap(p));
}
#endif
#if AS_ALP
/** How dark it is right where his cheese stands: under the end that carries it, and a little already under the one that comes down (hero/rolls.ts). Without that it stood on nothing, or hovered (an art director, 2027-01-01). */
float pressed(vec3 p, vec2 to){
  // All the rest of the land has nothing of it.
  vec2 far_=p.xz-touch.xz;
  if(dot(far_,far_)>9.) return 0.;
  float dark=0., wide=alpSize.z;
  for(int i=0;i<2;i++){
    vec4 s=alpStands[i];
    vec2 q=p.xz-s.xy;
    float a=dot(q,to)/s.z, c=abs(dot(q,vec2(-to.y,to.x)));
    // Short, and soft at its edge: with the gap down one sees two of them and light between.
    dark=max(dark,s.w*(.8*exp(-a*a*1.3)+.2*exp(-a*a*.45))*(1.-smoothstep(wide*.6,wide+.35,c)));
  }
  return dark*(1.-smoothstep(.1,.6,abs(p.y-touch.y)));
}
#endif
/** Under him it is dark, whatever the light does: an oval that lies across the way he goes, on the ground straight below him however high he flies (light.ts). No lamp gets in there either: ask it when all light is
 * counted (four floodlights had left him without any, 2026-12-31). */
float underHim(vec3 p){
  vec2 q=p.xz-touch.xz, to=vec2(cos(tide.z),-sin(tide.z));
  float down=touch.y-p.y, wide=lay.w*lantern.w;
  vec2 o=vec2(dot(q,to)/.98,dot(q,vec2(-to.y,to.x))/1.1)/wide;
  float k=max(1.-dot(o,o),0.), d=dot(q,q)/(lay.w*lay.w);
  float dark=1.-(touch.w*mix(k*k,smoothstep(0.,.8,k),.55)+.22*exp(-.8*d)*foot.w)*smoothstep(-.5,.04,down)*(1.-smoothstep(.45,1.4,down));
#if AS_ALP
  // Where it stands that oval is hardly anything, for the wheel takes the sun from there as it is: together they were ink, and flowers shone in a black hole (an art director, 2027-01-01). Dark are the two spots on which it stands.
  // In the air and in a fall the oval says where he comes down: half as strong, for
  // there it had been a black patch under him (a stranger, 2027-01-01).
  dark=1.-(1.-dark)*mix(.5,.15,max(alpStands[0].w,alpStands[1].w));
  dark*=1.-.64*pressed(p,to);
#endif
  return dark;
}
/** Where he is in the shade it is lighter round him: his lamp shines on it. */
float besideHisFeet(vec3 p, float sun){
  vec3 to_=p-foot.xyz;
  float lamp=.65*(1.-sun)*exp(-dot(to_,to_)*.04);
#if AS_ALP
  lamp*=1.-moonlight;
#endif
  // Only where he is in the shade himself, and not in the shadow he throws.
  if(lamp>.01) lamp*=1.-texture(nearShade,(sunNear*vec4(foot.xyz+vec3(0.,2.,0.)+key*4.,1.)).xyz*.5+.5);
  return 1.+lamp;
}
#ifdef FRAGMENT
/** How much of it is left out, so that one sees him behind it. */
float thinned(vec3 p){
  if(heart.w<.5) return 0.;
  vec3 a=heart.xyz-eye, q=p-eye;
  float l=max(length(a),.01), t=dot(q,a)/l;
  if(t<.2||t>l-1.1) return 0.;
  float wide=mix(.7,2.1,t/l), k=1.-smoothstep(wide*.55,wide,length(q-a*(t/l)));
  // What one sees below his wheel hides nothing of him: the canvas of the wagon he had landed on had a hole in it (2026-12-31).
  return k*.84*smoothstep(-.3,-.02,eye.y+q.y*l/t-foot.y);
}
/** Of a crown the leaves that hang right before the eye, nearer than he is, are not there (Eye.near). Whatever else stands so near goes by its size, all of it (way.ts): a flower at the edge may stay. */
float atLens(vec3 p){
  return moment.w<=0.?0.:moment.w*(1.-smoothstep(.65,.85,length(p-eye)/max(length(heart.xz-eye.xz),.01)));
}
float gridline(vec2 p, float wide){
  vec2 w=max(fwidth(p),1e-5);
  vec2 d=abs(fract(p-.5)-.5);
  vec2 l=(1.-smoothstep(vec2(0.),w*1.2,d-wide))*(1.-smoothstep(.12,.45,w));
  return max(l.x,l.y);
}
#if !AS_ALP
// Of the studs: metres from one to the next, and how large they are in that.
const float APART=${float(STUDS.apart)}, STUD=${float(STUDS.r / STUDS.apart)};
/**
 * The studs of a toy plate (the points here are in pitches), with a body: their tops lie where the ground is and the plate a hand below, and one looks down between them. What is hit: how
 * much of a top (x), how much of the sun gets there past the others (y), how open it is (z); and which way it looks.
 */
vec3 studs(vec3 p, vec3 way, float px, float deep, out vec3 n, out vec2 hit, out float bed){
  const float R=STUD;
  vec2 w=way.xz/max(-way.y,.09);
  float t=deep;
  vec2 mid=vec2(0.);
  n=vec3(0.,1.,0.);
  bool side=false;
  for(int i=0;i<4;i++){
    vec2 c=floor(p.xz+w*deep*float(i)*.333)+.5, o=p.xz-c;
    float a=dot(w,w)+1e-5, b=dot(o,w), d=b*b-a*(dot(o,o)-R*R);
    if(d<0.) continue;
    float s=(-b-sqrt(max(d,0.)))/a;
    if(s>0.&&s<t){ t=s; mid=c; side=true; }
  }
  vec2 own=floor(p.xz)+.5;
  float r=length(p.xz-own), top_=1.-smoothstep(R-px*.7,R+px*.7,r);
  // At the near lip the ray goes straight on into the stud. Keep the bed out of the transition.
  if(r<R&&dot(p.xz-own,w)<0.){ side=true; mid=own; t=0.; }
  vec2 q=p.xz+w*t;
  hit=top_>.5?p.xz:q;
  bed=side?0.:1.-top_;
  // Towards the sun: by how much it misses the next stud.
  vec2 s=key.xz/max(key.y,.2);
  float free=9.;
  for(int i=0;i<3;i++){
    vec2 c=floor(q+s*t*float(i)*.5)+.5, o=c-q;
    if(side&&distance(c,mid)<.1) continue;
    float u=clamp(dot(o,s)/max(dot(s,s),1e-4),0.,t);
    free=min(free,length(o-s*u)-R);
  }
  float near_=length(q-floor(q)-.5)-R;
  vec3 out_=vec3(0.,smoothstep(-.012-px,.03+px,free),side?.55+.45*(1.-t/deep):.62+.38*smoothstep(0.,.2,near_));
  if(side) n=normalize(vec3((q-mid)/R,.12).xzy);
  // Its rim is round.
  float ring=clamp((r-.18)/.016,-1.,1.);
  float lip=.24*ring*(1.-abs(ring))*(1.-smoothstep(.004,.026,px));
  float rim=smoothstep(R-.045,R,r)+lip;
  n=normalize(mix(n,normalize(vec3((p.xz-own)/max(r,.01)*rim*.8,1.).xzy),top_));
  return mix(out_,vec3(1.,1.,1.),top_);
}
#endif
/** Every four metres choose a direction. Each metre-wide row is one long brick or two short ones. */
vec3 mould(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.xxy+a.yxx)*a.zyx);
}
#if !AS_ALP
// The seam lies on the plate below the studs. Look for it where the ray hit, never at the top of the ray. laid: the bricks are things of their own already, with joints and colours
// (places/plate/floor.ts), and only their studs are missing.
vec3 plate(vec3 p, vec3 way, float far, float px, bool laid, inout vec3 n, inout vec3 c, inout float polish, out vec2 q){
  // From twelve metres on they sink into it, and at twenty it is flat: farther off nobody sees a stud, only that half the picture flickers.
  float body=1.-smoothstep(12.,20.,far);
  vec3 stud=vec3(1.);
  q=p.xz;
  float bed=1.;
  if(body>0.){
    vec3 m;
    vec2 hit;
    stud=studs(p/APART,way,px/APART,max(.2*body,.0001),m,hit,bed);
    q=hit*APART;
    n=normalize(vec3(m.x*body,m.y,m.z*body)+vec3(n.x,0.,n.z));
  }
  stud.yz*=mix(vec2(.7,.86),vec2(1.),body);
  // What is flat there keeps a painted trace of them as far as a pixel is smaller than a stud is long before the eye, and is as dark as it was between them farther off: else the plate had
  // ended there, and paving begun.
  float long_=px/max(-way.y,.03), disc_=1.-smoothstep(STUD*APART-px*.8-.02,STUD*APART+px*.8+.02,length(mod(p.xz,APART)-APART*.5));
  c*=1.-(1.-body)*mix(.3,.7*(1.-disc_),1.-smoothstep(.7,2.6,long_/APART));
  vec2 cell=floor(q*.25);
  vec3 code=mould(cell);
  bool turn=code.x>.5;
  vec2 uv=turn?q.yx:q;
  float row=floor(uv.y);
  float span=mould(vec2(floor(uv.x*.25),row)+.38).y>.5?2.:4.;
  vec2 size=vec2(span,1.), id=floor(uv/size)*size;
  vec3 r=mould(id+vec2(.13,.47));
  vec2 f=uv-id-size*.5, dist=size*.5-abs(f);
  float seam=laid?1.:min(dist.x,dist.y), joined=1.-smoothstep(24.,45.,far);
  vec2 out_=dist.x<dist.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y));
  float edge=1.-smoothstep(.006,.046,seam);
  float w=max(.002,px*.65);
  float gap=(1.-smoothstep(.0075-w,.0075+w,seam))*min(1.,.012/w);
  float dirt=(1.-smoothstep(.0,.068,seam))*.1;
  vec2 tilt=(r.xy-.5)*.037;
  tilt+=(turn?out_.yx:out_)*joined*edge*edge*bed*.68*(1.-smoothstep(.008,.05,px));
  n=normalize(n+vec3(tilt.x,0.,tilt.y));
  vec3 tint=vec3(.928+.042*floor(4.*r.z));
  if(laid) tint=vec3(1.);
  else if(r.z<.03333){
    tint=r.y<.25?vec3(1.24,.64,.63):r.y<.5?vec3(1.31,1.,.52):
         r.y<.75?vec3(.64,1.1,.92):vec3(.57,.85,1.17);
  }
  float foot_=1.-smoothstep(STUD*APART,STUD*APART+.045,length(mod(q,APART)-APART*.5));
  float dust=((gap*.42+dirt)*joined+.145*foot_*body)*bed;
  c*=tint*(1.-dust-.045*bed*body);
  polish*=mix(.38,1.08,fract(31.67*r.x))*(1.-dust)*mix(.52,1.,smoothstep(.2,.85,n.y));
  return stud;
}
/** Moulded plastic holds the sky between the studs. The sun has a soft skirt round a much sharper centre. */
vec3 plastic(vec3 n, vec3 way, float sun, vec4 r, vec2 how){
  vec3 h=key-way;
  float l=max(dot(n,h)/max(length(h),.0001),0.), slip=clamp(1.+dot(n,way),0.,1.);
  float flash=pow(max(l,0.),max(12.,how.y))*1.1+.16*pow(max(l,0.),14.);
  return how.x*(glow*flash*sun+mirrored(reflect(way,n),r,.16)*(.074+.49*slip*slip*slip));
}
/** Nobody has painted it yet: grey by which way it faces, and a line at every metre. */
vec3 plan(vec3 p, vec3 n, float own){
  vec3 a=abs(n);
  float face=a.y>.62?.84:a.x>a.z?.7:.76;
  vec2 q=flatten(p,n);
  float ten=gridline(q*.1,.004), one=gridline(q,.012);
  vec2 cell=floor(q*.5);
  float check=mod(cell.x+cell.y,2.)*(1.-smoothstep(.2,.8,max(fwidth(q.x),fwidth(q.y))));
  vec3 c=vec3(face)*vec3(.985,.995,1.02)-.028*check+own*.06;
  return mix(mix(c,vec3(.6,.64,.72),one*.55),vec3(.45,.5,.62),ten*.7);
}
/** The wet bright rim where colour is just running over a plan, and the dark one before it. */
vec3 running(vec3 lit, float ahead){
  if(ahead>=0.&&ahead<2.6) lit=mix(lit,mix(vec3(2.6,1.9,.6),vec3(2.),smoothstep(.0,.5,ahead)),(1.-smoothstep(.2,2.6,ahead))*.85);
  if(ahead>-1.3&&ahead<0.) lit*=.65;
  return lit;
}
#endif
#endif
`
