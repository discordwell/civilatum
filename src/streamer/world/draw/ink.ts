// The last passes: a pen line round everything, rain before everything, and on top of it he, cut out with a paper edge
// like a sticker.
import { AIR } from './light'
import { BLOTS } from './marks'

/**
 * Where a face is flat, one over its distance is a straight line across the picture, at whatever slant one sees it. So the
 * pen goes where that line jumps or bends, and never over a meadow that is only far away.
 */
export const INK = `
${AIR}
in vec2 uv;
uniform sampler2D layer;
uniform highp sampler2D depth;
uniform vec2 size;
uniform vec3 pen;     // how thick, the near plane, how black
uniform mat3 rays;    // to the right edge, to the upper edge, ahead
uniform sampler2DArray marks;
out vec4 color;
float hash(float n){ return fract(sin(mod(n,1013.)*12.9898)*43758.5453); }
float near_(vec2 q){ return 1.-texture(depth,q).r; }
void main(){
  vec4 base=texture(layer,uv);
  float here=near_(uv);
  vec3 c=base.rgb;
#if AS_OLD
  // One black pixel round what stands near by.
  float dark=0.;
  for(int i=0;i<4;i++){
    vec2 r=vec2(i<2?float(i)*2.-1.:0.,i<2?0.:float(i)*2.-5.)/size;
    float p=near_(uv+r), q=near_(uv-r), top_=max(p,max(q,here));
    if(top_<=0.) continue;
    dark=max(dark,smoothstep(.05,.11,(p+q-2.*here)/top_-1.4*min(abs(p-here),abs(q-here))/top_)*(1.-smoothstep(22.,55.,pen.y/top_)));
  }
  c=mix(c,vec3(.09,.07,.12),dark);
#else
  vec2 px=pen.x/size;
  float mark=0., most=here;
  vec2 whose=uv;
  // The land has no pen line where it only bends, but one where a rise hides what lies behind it.
  float land=max(1.-smoothstep(.0,.03,abs(base.a-.4)),1.-smoothstep(0.,.02,abs(base.a-.25)));
  vec2 least=mix(vec2(.012,.05),vec2(.07,.24),land);
  // Four pairs across at the full width; two more close by, so that far lines stay thin.
  for(int i=0;i<6;i++){
    float a=i<4?float(i)*.785398+.3927:float(i)*1.5708;
    vec2 r=vec2(cos(a),sin(a))*px*(i<4?1.:.5);
    float p=near_(uv+r), q=near_(uv-r), top_=max(p,max(q,here));
    if(top_<=0.) continue;
    float bend=(p+q-2.*here)/top_;
    float slant=min(abs(p-here),abs(q-here))/top_;
    float m=smoothstep(least.x,least.y,bend-slant*1.4);
    // A joint so narrow that only some of its pixels are seen would be a row of dots.
    m*=1.-smoothstep(.002,.008,min(p,q)/top_-here/top_);
    float metres=pen.y/top_;
    // Near things have the whole width, far ones only what the small ring sees.
    float reach=i<4?1.-smoothstep(16.,60.,metres):1.;
    mark+=m*reach*(i<4?.62:.8);
    if(top_>most){ most=top_; whose=p>q?uv+r:uv-r; }
  }
  // What is only half there, so that one sees him behind it, has no line.
  if(mark>0.) mark*=smoothstep(.03,.12,texture(layer,whose).a);
  if(mark>0.){
    float metres=pen.y/max(most,1e-6);
    float strength=mix(1.,.0,smoothstep(20.,shadeTo.w*.62,metres))*min(base.a*2.,1.);
    vec3 at=eye+rays*vec3(uv*2.-1.,1.)*metres;
    float hand=.72+.56*texture(marks,vec3((at.xz+at.y)/3.1,${BLOTS}.)).b;
    vec3 black=mix(c*vec3(.3,.2,.3)+vec3(.055,.025,.06),mix(top,shade,.5)*.6,smoothstep(18.,150.,metres));
    c=mix(c,black,min(mark,1.)*strength*min(hand,1.)*pen.z);
  }
#endif
#if !AS_OLD
  // Rain, in three depths. Less than nothing: it falls upwards.
  if(lowRain.w!=0.){
  vec2 s=vec2(uv.x*size.x/size.y,uv.y);
  float wet=0.;
  for(int i=0;i<3;i++){
    float f=float(i), k=9.+f*8.;
    vec2 q=vec2((s.x+s.y*.22)*k*2.2,s.y*k*.23+time*sign(lowRain.w)*(3.4+f*.8)*keyWind.w+f*.37);
    float col=floor(q.x);
    q.y+=hash(col+f*57.);
    float h=hash(col*1.7+floor(q.y)*3.1+f*11.);
    vec2 e=fract(q)-.5;
    wet+=(1.-smoothstep(.03,.1,abs(e.x+(h-.5)*.7)))*smoothstep(.5,.1,abs(e.y))*step(h,abs(lowRain.w))*(.3-.07*f);
  }
  c=mix(c,mix(low,vec3(1.),.55),min(wet,.6));
  }
#endif
  float grain=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.014;
  // How much of him is here is written over this, for the sixteen colours (old.ts).
  color=vec4(c+grain,0.);
}`

/** He, over the finished picture. What stands less than \`through\` metres before him does not hide him; behind more he is a shape on tracing paper. */
export const DEFAULT_EDGE = false
export const DEFAULT_INK = false
export const STICKER = `
uniform bvec2 trim;
in vec2 uv;
uniform sampler2D him;
uniform highp sampler2D hisDepth, depth;
uniform vec4 rect;      // where his picture lies in the whole one, in pixels
uniform vec2 room;      // how big the picture is that he was drawn in
uniform vec2 size;
uniform vec4 pen;       // how thick, the near plane, how far one sees him through things, how wide the paper is
out vec4 color;
float near_(vec2 q){ return 1.-texture(hisDepth,q).r; }
void main(){
  vec2 p=uv*rect.zw/room;
  vec4 me=texture(him,p);
  float here=near_(p), most=here, outline=0., paper=0., lines=0.;
  vec2 px=pen.x/room;
  // Inside, only a break in depth needs the pen. Outside, share the eight
  // taps between paper and ink. The lit fibres need neither by default.
  if(any(trim)&&(me.a<1.||trim.y)) for(int i=0;i<8;i++){
    float angle=float(i)*.78539816;
    vec2 r=vec2(cos(angle),sin(angle))*px;
    if(me.a<1.){
      bool white=trim.x&&(!trim.y||i%2==0);
      float coverage=texture(him,p+r*(white?pen.w:1.65)).a;
      if(white) paper=max(paper,coverage);
      else outline=max(outline,coverage);
    }else{
      float q=near_(p+r);
      most=max(most,q);
      if(here>0.) lines=max(lines,smoothstep(.13,.36,(q-here)*pen.y/max(here*q,1e-9)));
    }
  }
  if(me.a<=0.&&paper<=0.&&outline<=0.) discard;
  vec3 c=vec3(1.,.978,.87);
  float a=smoothstep(0.,.55,paper);
  c=mix(c,vec3(.16,.08,.13),smoothstep(0.,.6,outline));
  a=max(a,smoothstep(0.,.6,outline));
  c=c*a*(1.-me.a)+me.rgb*mix(vec3(1.),vec3(.34,.16,.2),lines*.86);
  a=a*(1.-me.a)+me.a;
  float world=1.-texture(depth,(rect.xy+uv*rect.zw)/size).r;
  float his=pen.y/max(most,1e-6), its=pen.y/max(world,1e-6);
  float hidden=most>0.?smoothstep(pen.z,pen.z+.35,his-its):0.;
  // Behind something he is a drawing on tracing paper: his edge whole, the rest thin.
  float inside=smoothstep(.2,.8,me.a);
  color=vec4(c,a)*(1.-hidden*mix(.18,.6,inside));
}`
