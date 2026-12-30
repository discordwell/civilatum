// The land: a grid drawn many times over, fine near by and coarse far off, and its paint. What lies on it (grass, road,
// sand) is known at the points of the grid only, so where two meet the edge is worked out for each pixel: a drawn line.
import { STUFF } from '../types'
import { AIR, MOST_PLACES } from './light'
import { HATCH, TILES } from './marks'
import { EARLY, FINER, FLOORS, SOIL } from './paintwork'
import { CARDBOARD, COMMON } from './surface'
import { WIND } from './wind'

export const LAND_VERTEX = `
${AIR}
layout(location=0) in vec2 at;
layout(location=4) in vec4 node; // its first point, how many points a step is, and how far off it has turned into the next coarser one
uniform mat4 vp;
uniform highp sampler2D heights;
out vec3 P;
float high(vec2 g){
  vec2 i=floor(g), f=g-i;
  ivec2 a=ivec2(i), m=ivec2(int(lay.z)-1), b=min(a+1,m);
  a=min(a,m);
  float p=texelFetch(heights,a,0).r, q=texelFetch(heights,ivec2(b.x,a.y),0).r, r=texelFetch(heights,ivec2(a.x,b.y),0).r, s=texelFetch(heights,b,0).r;
  return mix(mix(p,q,f.x),mix(r,s,f.x),f.y);
}
void main(){
  vec2 g=min(node.xy+at*node.z,vec2(lay.z-1.));
  float far=length(g*lay.y-lay.x-eye.xz);
  g-=fract(at*.5)*2.*node.z*smoothstep(.72,1.,far/node.w);
  g=min(g,vec2(lay.z-1.));
  P=vec3(g.x*lay.y-lay.x,high(g),g.y*lay.y-lay.x);
  P.y+=swell(P.xz);
  P=whither(P);
  gl_Position=vp*vec4(P,1.);
}`

export const LAND_FRAGMENT = `
${AIR}
in vec3 P;
uniform sampler2D bed;    // the slope towards x and z, the height, how hollow it is
uniform sampler2D floors; // colour, and floor with 16 times its neighbour, FINER times as fine as the land
uniform sampler2D shares; // how much of a point is its own floor, and which has the rest
uniform sampler2D places;
const float STUFFS[${FLOORS.length}]=float[${FLOORS.length}](${FLOORS.map((f) => `${SOIL[f][0]}.`).join()});
out vec4 color;
uniform bool holes;
${COMMON}
${WIND}
${CARDBOARD}
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  vec3 G=whence(P); // where that was before somebody carried it off
  vec2 g=(G.xz+lay.x)/lay.y;
  if(holes&&texelFetch(places,ivec2(floor(g)),0).g>.5) discard;
  if(cutaway(P,true)) discard;
  vec4 b=texture(bed,(g+.5)/lay.z);
  vec3 n=vec3(b.x,sqrt(max(1.-b.x*b.x-b.y*b.y,.01)),b.y);
  n=heaved(turnedBy(n),P.xz);
  vec3 big=blots(G.xz/71.), mid=blots(G.xz/17.);
  float px=sizes.z*far/max(abs(way.y)*.6+.4,.2); // about how wide a pixel is here
  // Nothing grows along a ruler.
  vec2 bent=g*${FINER}.+(vec2(mid.r,big.b)-.5)*1.1;
  ivec2 m=ivec2((int(lay.z)-1)*${FINER}), o=clamp(ivec2(floor(bent+.5)),ivec2(0),m);
  vec4 f=texelFetch(floors,o,0);
  float id=floor(f.a*255.+.5), other=id, edge=9.;
  bool verge=texelFetch(shares,o,0).r<.999;
  vec3 c;
  if(!verge){
    // The colour runs on softly from point to point.
    ivec2 i=clamp(ivec2(floor(bent)),ivec2(0),m-1);
    vec2 u=clamp(bent-vec2(i),0.,1.);
    c=mix(mix(texelFetch(floors,i,0).rgb,texelFetch(floors,i+ivec2(1,0),0).rgb,u.x),
      mix(texelFetch(floors,i+ivec2(0,1),0).rgb,texelFetch(floors,i+ivec2(1,1),0).rgb,u.x),u.y);
  }else{
    // Each neighbour has a say, the nearer the more. The floor with the most wins; where two have the same runs the edge.
    vec2 u=bent-vec2(o);
    vec2 w[3]=vec2[3](.5*(.5-u)*(.5-u),.75-u*u,.5*(.5+u)*(.5+u));
    vec4 sum[3]=vec4[3](vec4(0.),vec4(0.),vec4(0.));
    vec3 who=vec3(-1.), say=vec3(0.);
    for(int j=0;j<3;j++) for(int i=0;i<3;i++){
      ivec2 at=clamp(o+ivec2(i-1,j-1),ivec2(0),m);
      vec4 q=texelFetch(floors,at,0);
      vec2 part=texelFetch(shares,at,0).rg;
      float k=floor(q.a*255.+.5), v=w[i].x*w[j].y, own=min(part.r*1.004,1.);
      int n=k==who.x||who.x<0.?0:k==who.y||who.y<0.?1:2;
      who[n]=k;
      say[n]+=v*own;
      sum[n]+=vec4(q.rgb,1.)*(v+1e-4);
      if(own<1.){
        k=floor(part.g*255.+.5);
        n=k==who.x||who.x<0.?0:k==who.y||who.y<0.?1:2;
        who[n]=k;
        say[n]+=v*(1.-own);
      }
    }
    // Grass hangs over the edge of whatever it borders on.
    float blades=(blots(G.xz/3.7).b-.5)*.42;
    say+=vec3(equal(who,vec3(1.)))*blades;
    int one=say.x>=say.y&&say.x>=say.z?0:say.y>=say.z?1:2;
    int two=one==0?(say.y>=say.z?1:2):one==1?(say.x>=say.z?0:2):(say.x>=say.y?0:1);
    id=who[one];
    other=who[two]<0.?id:who[two];
    c=sum[one].a>0.?sum[one].rgb/sum[one].a:f.rgb;
    edge=other==id?9.:(say[one]-say[two])*lay.y/1.5/${FINER}.;
  }
  // A road that has its colour before the rest of its place (Road.kept).
  bool early=id>${EARLY - 0.5}, by=other>${EARLY - 0.5};
  id=mod(id,${EARLY}.);
  other=mod(other,${EARLY}.);
  if(id==other) edge=9.;
  bool wild=(id<4.5&&id>.5)||id==15.;
  vec4 D=vec4(0.,0.,0.,1.);
  int whose=int(texelFetch(places,clamp(ivec2(floor(g+.5)),ivec2(0),ivec2(int(lay.z)-1)),0).r*255.+.5);
  if(whose<${MOST_PLACES}) D=spots[whose];
  float ahead=early?99.:finished(G,D);
#if AS_GREY
  ahead=-99.;
#endif
  float left=before(P);
  if(left<0.) ahead=-99.;
  bool raw=ahead<0.;
  float K=STUFFS[int(min(id,${FLOORS.length - 1}.))];
  float gloss=0.;
  // A pen went round it.
  float wide=max(.075+.05*(mid.r-.5),px*.55);
  float line=(1.-smoothstep(wide,wide+max(px,.035),edge))*(1.-smoothstep(45.,150.,far));
  if(raw){
    c=plan(G,vec3(0.,1.,0.),dot(c,GREY3)-.6);
    if(by) c=mix(c,c*vec3(.44,.33,.44),line*.8);
  }else{
#if AS_CARD
    // The floor of a hobby room; what is a road or a field is a sheet of cardboard on it.
    if(id==1.) {
      vec3 felt=texture(marks,vec3((G.xz+G.zx*vec2(.3,-.3))/9.,${HATCH}.)).rgb;
      vec3 floor_=vec3(.735,.735,.74)*(.96+.08*mid.g);
      floor_=mix(floor_,floor_*.88,gridline(G.xz/4.,.006));
      float pen=smoothstep(.2,.6,felt.r)*smoothstep(.42,.6,big.r+.25*(mid.r-.5));
      c=mix(floor_,floor_*mix(vec3(1.),c*1.25,.8),pen);
    } else c=cardboard(c,G.xz*.7,0.);
#elif AS_OLD
    if(id==1.) c*=big.r>.5?1.06:.9;
#else
    int i=int(K)-20;
    vec4 T=TILE[i];
    vec3 t=texture(marks,vec3(G.xz/T.y,T.x)).rgb;
    // The same strokes once more and larger, so that further off one still sees a brush.
    vec3 u=texture(marks,vec3(G.zx/(T.y*3.7)+.31,T.x)).rgb;
    if(id==0.||id==7.) u*=0.;
    t=max(t*(1.-smoothstep(30.,80.,far)),u*.75*smoothstep(9.,40.,far));
    float tone=smoothstep(.47,.535,big.r+.16*(mid.r-.5));
#if AS_TOY
    // Mown in squares, as for a race on the television.
    if(id==1.) { tone=squares(G.xz); t*=.25; }
    else t*=.4;
#endif
    // Where a gust runs over it one sees the pale side of the grass.
    if(id==1.) c=mix(c,c*1.18+vec3(.06,.06,.03),min(length(windHere(G.xz))*.14,1.));
    if(wild) c*=mix(vec3(.87,.93,.93),vec3(1.06,1.03,.9),tone);
    else c*=mix(.955,1.03,tone);
    c*=1.-T.z*t.r*vec3(.42,.46,.36);
    c=mix(c,vec3(1.,.97,.78),T.w*t.g*.42);
    c=mix(c,c*vec3(.38,.3,.4),LINES[i]*t.b);
#endif
    // Too steep for anything to hold on: the bare rock, in layers.
    if(wild){
      float bare=.72-n.y-.12*(mid.b-.5)-.06*(blots(vec2(P.x-P.z,P.y*2.3)/9.).g-.5), soft=max(fwidth(bare),1e-5);
      float steep=smoothstep(-.5,.5,bare/soft);
      if(bare>-3.*soft){
        vec3 s=texture(marks,vec3((P.x-P.z)/7.,P.y/5.,${TILES[STUFF.stone]![0]}.)).rgb;
        float bed_=blots(vec2(P.y*.071,(P.x+P.z)*.004)).b;
        vec3 rock=mix(vec3(.8,.62,.5),vec3(.93,.79,.62),smoothstep(.46,.54,bed_));
        rock=mix(rock,c,.18)*(1.-.24*s.r)+vec3(.1,.09,.07)*s.g;
        c=mix(c,rock,steep);
        // It ends where it is cut, with a line round it.
        c=mix(c,c*vec3(.44,.33,.44),.75*(1.-smoothstep(.8,2.2,abs(bare)/soft))*(1.-smoothstep(45.,150.,far)));
      }
    }
    if(id==13.||id==14.) gloss=1.;
    if(id==15.) gloss=.85;
    c=mix(c,c*vec3(.44,.33,.44),line*.8);
    // And what is lower lies in the shade of what it cuts through.
    if(id!=1.&&other==1.) c*=1.-.16*(1.-smoothstep(.1,.75,edge));
  }
  c*=1.-.2*clamp(b.a*.6,-.35,1.);
#if AS_STORM
  gloss=max(gloss,id==5.?.8:.35);
#endif
  float sun=sunbeam(P,n);
  vec3 lit=marked(rung(painted(c,n,sun)+lamplight(c,P,n),P),P);
  float d=length(P.xz-foot.xz)/lay.w, down=foot.y-P.y;
  float under=smoothstep(-.5,.04,down)*(1.-smoothstep(.45,1.4,down))*foot.w;
  lit*=1.-(.26*exp(-1.6*d*d)+.34*exp(-9.*d*d))*under;
  lit=beamed(lit,c,P,n);
  if(gloss>0.){
    // Wet: it holds the sky, broken up.
    float slip=pow(max(1.-max(-way.y,0.),0.),3.);
    float pool=smoothstep(.44,.6,mid.r*.6+big.g*.4);
    lit=mix(lit,mix(low,top,.25)*.95,gloss*slip*(.25+.6*pool));
  }
  if(ahead>0. && ahead<2.6) lit=mix(lit,mix(vec3(1.,.93,.55),vec3(1.),smoothstep(.0,.5,ahead)),(1.-smoothstep(.2,2.6,ahead))*.85);
  if(ahead>-1.3 && ahead<0.) lit*=.8;
  float gone=left<0.?dropped(vec3(P.x,0.,P.z),left):-1.;
  if(gone>0.){
    // Paper, and on it the shadow of the square that has just gone.
    color=vec4(SHEET*(1.-.35*exp(-gone*1.4)),0.);
    return;
  }
  lit=hazy(lit,far,way,P.y);
  color=vec4(lit,raw?.25:.4);
}`
