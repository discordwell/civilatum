// The land: a grid drawn many times over, fine near by and coarse far off, and its paint. What lies on it (grass, road,
// sand) is known at the points of the grid only, so where two meet the edge is worked out for each pixel: a drawn line.
import { STUFF } from '../types'
import { ALPINE_FLOOR } from './alp/floor'
import { INSIDE, LEVEL } from './alp/paths'
import { AIR, MOST_PLACES } from './light'
import { HATCH, PLIES, SCRAPS, TILES } from './marks'
import { EARLY, FINER, FLOORS, SOIL } from './paintwork'
import { FRAYS } from './frays'
import { layerOf } from './relief'
import { MATTER } from './matter'
import { COMMON } from './shade'
import { CARDBOARD } from './surface'
import { TREAD } from './tread'
import { SHADES, SOWN } from './alp/glsl'
import { SWARD } from './alp/sward'
import { BREEZE } from './tufts'
import { VERGE } from './verge'
import { WIND } from './wind'

export const LAND_VERTEX = `
${AIR}
layout(location=0) in vec2 at;
layout(location=4) in vec4 node; // its first point, how many points a step is, and how far off it has turned into the next coarser one
uniform mat4 vp;
uniform highp sampler2D heights;
out vec3 P;
#ifdef AS_ALP
#if AS_ALP
uniform sampler2D places;
out vec2 way_; // how far inside of a path, and how high the water stands (alp/paths.ts)
#endif
#endif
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
#ifdef AS_ALP
#if AS_ALP
  way_=texelFetch(places,ivec2(g+.5),0).ba;
#endif
#endif
  P=vec3(g.x*lay.y-lay.x,high(g),g.y*lay.y-lay.x);
  P.y+=swell(P.xz);
  P=whither(P);
  gl_Position=vp*vec4(P,1.);
}`

export const LAND_FRAGMENT = `
${AIR}
in vec3 P;
#if AS_ALP
in vec2 way_;
#endif
uniform sampler2D bed;    // the slope towards x and z, the height, how hollow it is
uniform sampler2D floors; // colour, and floor with 16 times its neighbour, FINER times as fine as the land
uniform sampler2D shares; // how much of a point is its own floor, and which has the rest
uniform sampler2D places;
const float STUFFS[${FLOORS.length}]=float[${FLOORS.length}](${FLOORS.map((f) => `${SOIL[f][0]}.`).join()});
out vec4 color;
uniform bool holes;
${COMMON}
${MATTER}
${WIND}
${BREEZE}
${TREAD}
${CARDBOARD}
// What lies there has a thickness where it ends (verge.ts); on a plan, on cardboard and at home on the first computer a pen went round it.
#if !AS_OLD && !AS_CARD && !AS_GREY
#define SLABS
${VERGE}
${FRAYS}
#endif
#if AS_ALP
${SOWN}
${SHADES}
${SWARD}
${ALPINE_FLOOR}
#endif
vec3 tarmac(vec3 c){ return mix(vec3(dot(c,GREY3)),c,.72)*vec3(1.3,1.22,1.12); }
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  if(cutaway(P,true)) discard;
  vec3 G=whence(P); // where that was before somebody carried it off
  vec2 g=(G.xz+lay.x)/lay.y;
  if(holes&&texelFetch(places,ivec2(floor(g)),0).g>.5) discard;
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
  bool near_=texelFetch(shares,o,0).r<.999;
  vec3 c, beside=f.rgb;
  vec2 to=vec2(0.);
  if(!near_){
    // The colour runs on softly from point to point.
    ivec2 i=clamp(ivec2(floor(bent)),ivec2(0),m-1);
    vec2 u=clamp(bent-vec2(i),0.,1.);
    c=mix(mix(texelFetch(floors,i,0).rgb,texelFetch(floors,i+ivec2(1,0),0).rgb,u.x),
      mix(texelFetch(floors,i+ivec2(0,1),0).rgb,texelFetch(floors,i+ivec2(1,1),0).rgb,u.x),u.y);
  }else{
    // Each neighbour has a say, the nearer the more. The floor with the most wins; where two have the same runs the edge.
    vec2 u=bent-vec2(o);
    vec2 w[3]=vec2[3](.5*(.5-u)*(.5-u),.75-u*u,.5*(.5+u)*(.5+u)), dw[3]=vec2[3](u-.5,-2.*u,u+.5);
    vec2 grows[3]=vec2[3](vec2(0.),vec2(0.),vec2(0.));
    vec4 sum[3]=vec4[3](vec4(0.),vec4(0.),vec4(0.));
    vec3 who=vec3(-1.), say=vec3(0.);
    for(int j=0;j<3;j++) for(int i=0;i<3;i++){
      ivec2 at=clamp(o+ivec2(i-1,j-1),ivec2(0),m);
      vec4 q=texelFetch(floors,at,0);
      vec2 part=texelFetch(shares,at,0).rg;
      float k=floor(q.a*255.+.5), v=w[i].x*w[j].y, own=min(part.r*1.004,1.);
      vec2 dv=vec2(dw[i].x*w[j].y,w[i].x*dw[j].y);
      int n=k==who.x||who.x<0.?0:k==who.y||who.y<0.?1:2;
      who[n]=k;
      say[n]+=v*own;
      grows[n]+=dv*own;
      sum[n]+=vec4(q.rgb,1.)*(v+1e-4);
      if(own<1.){
        k=floor(part.g*255.+.5);
        n=k==who.x||who.x<0.?0:k==who.y||who.y<0.?1:2;
        who[n]=k;
        say[n]+=v*(1.-own);
        grows[n]+=dv*(1.-own);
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
    // How much more it says a metre further in: so far it is to the edge, and there it lies.
    to=(grows[one]-grows[two])*${FINER}./lay.y;
    float steep_=length(to);
    edge=other==id?9.:(say[one]-say[two])/max(steep_,.9);
    to/=max(steep_,1e-3);
    if(sum[two].a>0.) beside=sum[two].rgb/sum[two].a;
    // Wet sand dries: there is no line where it stops being wet.
    if((id==15.&&other==3.)||(id==3.&&other==15.)){ c=mix(.5*(c+(sum[two].a>0.?sum[two].rgb/sum[two].a:c)),c,smoothstep(0.,.45,edge)); edge=9.; }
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
  float tar=1.; // so much of a road is road here, and not what has been blown over it
#ifdef SLABS
  // Here something lies on something else. What one sees may be the other of the two: the ground beside a road, past its edge and below it.
  int end_=0;
  float fray=raw||far>70.?0.:frayed(G.xz,id,other,end_);
  // Where a path ends there is something below it everywhere, and not only at its side.
  if(fray>0.&&id==other){
    other=ends[end_*3+1].z;
    beside=ends[end_*3+2].rgb;
  }
  bool slab=!raw&&(edge<1.3||fray>0.);
#if AS_ALP
  // Turf has no edge like a slab's: it thins out over the earth (alp/sward.ts).
  if(id==1.||other==1.) slab=false;
#endif
  vec2 lean=vec2(0.), dome=vec2(0.);
  vec3 body_=vec3(0.), bit=vec3(0.,1.,0.), loose=vec3(0.);
  float side=0., crack=0., beam=1., blown=0., lit_=0.;
  if(slab){
    bool up_=LIES[int(id)]>LIES[int(other)];
    int over=int(up_?id:other), under=int(up_?other:id);
    vIn=up_?edge:-edge;
    vTo=up_?to:-to;
    vAt=G.xz;
    vHow=BREAKS[over];
    vFray=fray;
    vFine=max(log2(px*256.),0.);
    // Sand drifts the furthest, turf grows in; rubbish and stone lie where they lie.
    float runs=under==3||under==15?.115:under==1?.075:under==2||under==4?.085:.02;
    vLoose=runs*smoothstep(.42,.66,blots(G.xz/3.1).r*.7+blots(G.zx/1.3).g*.3);
    vec4 h=verge(way,n,px,lean,side,crack);
    loose=up_?beside:c;
    body_=up_?c:beside;
    c=mix(loose,body_,h.x);
    // The light runs along its lip.
    lit_=h.x*(1.-smoothstep(vHow.y*.5,vHow.y+.03+px,h.y));
    id=float(h.x>.5?over:under);
    other=float(h.x>.5?under:over);
    edge=abs(h.y);
    beam=h.w;
    n=normalize(vec3(n.x-lean.x,n.y,n.z-lean.y));
    // Along the ground they would be holes in it: there lie some that have a body (hem.ts).
    if(h.x<.5){ bit=bits(G.xz,-h.y,px,dome); bit.xz*=smoothstep(.1,.32,-dot(way,n)); }
    // Sand lies in tongues on it, thick at the edge and thin where they end.
    else if(under==3||under==15||under==2) blown=smoothstep(.0,.34,blots(G.xz/1.7).g*.62+blots(G.zx/.43).b*.3*(1.-smoothstep(.006,.03,px))-.52+.46*exp(-max(h.y,0.)*4.6))*.8*(1.-.85*fray);
    tar=1.-blown;
    // What a slab is made of inside: grit, earth.
    if(over==5||over==12) body_=mix(tarmac(body_),vec3(.66,.62,.57),.2);
    if(over==1) body_=vec3(.47,.33,.21);
  }
#endif
  vec3 stud=vec3(1.);
  vec2 q=G.xz;
  float K=STUFFS[int(min(id,${FLOORS.length - 1}.))];
  float gloss=0., polish=1., sheen=0.;
#if AS_ALP
  // Everything but the grass is painted in alp/floor.ts.
  // Where it is too steep for turf the rock comes through it, first here and there and then all over.
  if(!raw&&id<4.5&&id>.5&&n.y<.86){
    // In outcrops, and not in crumbs.
    float bare_=.775-n.y+.22*(mid.r-.5)+.12*(big.b-.5)+.05*(blots(vec2(P.x-P.z,P.y*2.3)/5.).g-.5);
    if(bare_>0.){ id=6.; c=vec3(.56,.55,.54); }
  }
  bool alp_=!raw&&id!=1.;
  float openA=1., beamA=1.;
  vec3 paint_=c;
  if(alp_) K=FLAT;
#endif
  // Keep the white gully, the receipt and the exit's paper clear.
  bool pile=K==CARD||(K==PAPER&&c.r<.77&&dot(G.xz,G.xz)<9409.);
  float foil=0.;
#if AS_ALP
  float mat_=0.; // how much of it is turf here, and not earth
  vec4 grown_=vec4(0.);
  vec3 sward_=c, bare_=c;
  bool earth_=false;
#endif
  // A pen went round it.
  float wide=max(.075+.05*(mid.r-.5),px*.55);
  float line=(1.-smoothstep(wide*.4,wide*2.6+px,edge))*(1.-smoothstep(45.,150.,far));
  vec2 mx=dFdx(G.xz), my=dFdy(G.xz);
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
#if AS_ALP
    vec4 T=alp_?vec4(0.,1.,0.,0.):TILE[max(int(K)-20,0)];
#else
    int i=int(K)-20;
    vec4 T=TILE[i];
#endif
    vec3 t=vec3(0.);
#if !AS_GREY
    if(K==STUDS) stud=plate(G,way,far,sizes.z*far/max(-way.y,.15),false,n,c,polish,q);
#endif
    // The same strokes once more and larger, so that further off one still sees a brush.
    vec3 u=vec3(0.);
    if(T.z+T.w>0.){
      t=textureGrad(marks,vec3(G.xz/T.y,T.x),mx/T.y,my/T.y).rgb;
      float span=T.y*3.7;
      u=textureGrad(marks,vec3(G.zx/span+.31,T.x),mx.yx/span,my.yx/span).rgb;
    }
    t=max(t*(1.-smoothstep(30.,80.,far)),u*.75*smoothstep(9.,40.,far));
    float tone=id==1.?smoothstep(.38,.62,big.r+.16*(mid.r-.5)):smoothstep(.44,.56,big.r+.16*(mid.r-.5));
#if AS_TOY
    // Mown in squares, as for a race on the television.
    if(id==1.) { tone=squares(G.xz); t*=.25; }
    else t*=.4;
#endif
    // Where a gust runs over it one sees the pale side of the grass.
    if(id==1.) {
      // Near by it is the dark between the blades; further off one looks at their tips.
#if AS_ALP
      // (The alp's turf is laid over all this. A card hands a shader sixteen pictures and no more, and its ground needs fifteen: that of the wind is not among them, nor what things of the island are made of.)
      float tips=smoothstep(5.,42.,far), gust=min(length(breeze(G.xz)),1.);
#else
      float tips=smoothstep(5.,42.,far), gust=min(length(breeze(G.xz)+windHere(G.xz)*.14),1.);
#endif
      vec3 nap=blots(G.xz/2.3), nap2=blots(G.zx/.83);
      leafy=smoothstep(.84,.96,c.g/max(c.r,.001));
      c=lawn(c,tone)*mix(.72,1.03,tips)*(1.+.24*gust*tips)*(1.+(.34*(nap.b-.5)+.3*(nap2.b-.5)*(1.-smoothstep(20.,70.,far)))*(.5+.5*tips));
      t*=.35;
    }
    else if(wild) c*=mix(vec3(.87,.93,.93),vec3(1.06,1.03,.9),tone);
    else c*=mix(.955,1.03,tone);
    float ink=id==5.?.55:.8;
    c*=1.-ink*T.z*t.r*vec3(.42,.46,.36);
    c=mix(c,vec3(1.,.97,.78),ink*T.w*t.g*.42);
#endif
#if AS_ALP
    if(!raw){
      bare_=other==2.?beside:vec3(.5,.41,.31);
      c=sward(c,id,bare_,G.xz,far,px,big,mid,mat_,grown_);
      bare_=chilled(bare_,grown_);
      // And it has the cracks, the stones and the crumbs a path has (alp/floor.ts), wherever one sees it between the turf.
      earth_=id==1.&&mat_<.6;
    }
    sward_=c;
#endif
    // Too steep for anything to hold on: the bare rock, in layers.
    if(wild){
#if !AS_ALP
      // (On a lawn only where it is a cliff: at the very slope at which it begins there lay a few pale flecks of it in the grass, like petals.)
      float bare=(id==1.?.55:.72)-n.y-.12*(mid.b-.5)-.06*(blots(vec2(P.x-P.z,P.y*2.3)/9.).g-.5), soft=max(fwidth(bare),1e-5);
      float steep=smoothstep(-.5,.5,bare/soft);
      if(bare>-3.*soft){
        vec3 s=texture(marks,vec3((P.x-P.z)/7.,P.y/5.,${TILES[STUFF.stone]![0]}.)).rgb;
        float bed_=blots(vec2(P.y*.071,(P.x+P.z)*.004)).b;
        vec3 rock=mix(vec3(.8,.62,.5),vec3(.93,.79,.62),smoothstep(.46,.54,bed_));
        rock=mix(rock,c,.18)*(1.-.24*s.r)+vec3(.1,.09,.07)*s.g;
#if AS_ALP
        // Under the turf of a pasture lies earth, dark, with roots in it, and no sandstone.
        rock=mix(vec3(.37,.29,.21),vec3(.47,.38,.28),mid.r)*(1.-.35*s.r)+.05*s.g;
#endif
        c=mix(c,rock,steep);
      }
#endif
    }
    // Asphalt: grit, patches where it was mended, paler where most have rolled; and gravel before the grass begins.
    if(id==5.) c=tarmac(c)*(1.+.2*(blots(G.xz/.41).b-.5)*(1.-smoothstep(5.,22.,far))+.14*(blots(G.xz/2.9).g-.5)+.22*(big.b-.5))*(1.+.1*smoothstep(.6,2.4,edge));
    // Where the sea has just been the sand is dark and holds the sky.
    if(id==3.&&sizes.w>-1e3){
      float damp=1.-smoothstep(.1,.5,P.y-sizes.w+.18*(mid.b-.5)+.06*sin(time*.5+big.r*20.));
      c*=1.-.36*damp;
      gloss=max(gloss,damp*.75);
    }
    // Earth and sand drink the rain: they get dark of it and hold little of the sky.
    if(WET>0.&&id!=1.){ gloss=max(gloss,WET*(id==2.||id==3.||id==4.?.25:1.)); c*=1.-.3*WET; }
    if(id==13.||id==14.) gloss=1.;
    // Water stands on what is flat: a slope that mirrored the sky looked like a hole in the hill.
    if(id==15.){ gloss=.85*smoothstep(.95,.99,n.y); sheen=1.-smoothstep(.05,.42,P.y-max(sizes.w,-9.)+.12*(mid.b-.5)); }
#ifndef SLABS
    c=mix(c,c*vec3(.62,.52,.52),line*.7);
#endif
    // The groove he has left in what is soft.
    if(id==3.||id==2.||id==4.||id==15.){
      float t_=trodden(G.xz,SAND_UP);
#if AS_ALP
      // A path that many have trodden takes hardly a print: he only brushes the dust off it.
      c*=1.-(id==4.?.3:.1)*smoothstep(.25,.75,t_)
#else
      c*=1.-(id==3.||id==15.?.3:.38)*smoothstep(.25,.75,t_)
#endif
      +.1*smoothstep(.05,.3,t_)*(1.-smoothstep(.3,.6,t_));
    }
#ifdef SLABS
#if AS_ALP
    paint_=c;
#endif
    if(slab){
      c=mix(c*(1.+.16*lit_),loose,blown);
      // Where it has broken off one sees into it.
      c=mix(c,body_*(.55+.45*blots(vec2(G.x-G.z,G.x+G.z)/.31).g),side);
      // Bits of it, and none of them black: from afar that is pepper.
      c=mix(c*(1.-.36*bit.z),mix(body_,loose,.3)*1.12*bit.y,bit.x)*(1.-.6*crack);
      n=normalize(n+vec3(dome.x,.15,dome.y)*1.1*bit.x);
    }
#else
    // And what is lower lies in the shade of what it cuts through.
    if(id!=1.&&other==1.) c*=1.-.16*(1.-smoothstep(.1,.75,edge));
#endif
  }
  c*=1.-.2*clamp(b.a*.6,-.35,1.);
#if AS_STORM
  gloss=max(gloss,id==5.?.8:.35);
#endif
  vec4 how=vec4(polish,74.,0.,0.);
#if AS_ALP
  // What lies between the blades and creeps out over the path is moss and short grass (alp/sward.ts): from near by it has a nap, and ends where the last of its cushions end. Without that it was a smear of green.
  float turf_=smoothstep(.05,.6,mat_), nap_=raw||mat_<.003||film.y<.5?0.:1.-smoothstep(10.,24.,far);
  vec3 flat_=n;
  if(nap_>0.){
    vec2 mx_=dFdx(G.xz), my_=dFdy(G.xz);
    vec4 m_=alps(T_MOSS,G.xz,mx_,my_,1.);
    float light_=mix(1.,.5+1.1*m_.b,nap_);
    sward_*=light_;
    flat_=normalize(mix(n,tilted(n,leans(m_,T_MOSS)*.7,mx_,my_,dFdx(P),dFdy(P)),nap_));
    turf_=mix(turf_,smoothstep(.3,.5,turf_+(m_.a-.5)*.9*(1.-turf_)),nap_);
    if(!alp_&&!earth_){ c*=light_; n=flat_; }
  }
  if(alp_||earth_){
    // What its edge is made of, its crack and its crumbs (verge.ts) are laid over it as they are, lighter or darker.
    vec3 over_=earth_?vec3(1.):clamp(c/max(paint_,.02),.25,1.5);
    float inset_=earth_?0.:(way_.x*255.-${INSIDE.edge}.)/${INSIDE.steps}., over_brook=way_.y>.002?G.y+${LEVEL.below}.-way_.y*${(255 / LEVEL.steps).toFixed(1)}:99., water_=0.;
    if(earth_) c=bare_;
    alpineFloor(earth_?2.:id,G.xz,P,way,far,edge,inset_,over_brook,clamp(b.a+(earth_||id==2.?.7*thawed(grown_):0.),-1.,1.),big,mid,n,c,how,openA,beamA,water_);
    c*=over_;
    if((earth_||id==2.)&&far<60.&&thawed(grown_)>0.){
      vec2 r_=rilled(G.xz);
      if(r_.x<1.){
        vec3 s_=blots(G.xz/1.9);
        float left_=(1.-smoothstep(.55,1.,r_.y))*thawed(grown_), wet_=(1.-smoothstep(.14,.44,r_.x+.3*(s_.r-.5)))*left_, run_=(1.-smoothstep(.02,.1,r_.x-.13*smoothstep(.48,.66,s_.g)))*left_;
        c*=1.-.45*wet_;
        water_=max(water_,run_);
        n=normalize(mix(n,normalize(flat_+.09*vec3(sin(time*6.+r_.y*190.+s_.b*9.),0.,cos(time*4.7+r_.y*130.+s_.r*7.))),run_));
        how.xy=mix(how.xy,vec2(1.,70.),run_);
      }
    }
    c=mix(c,sward_,turf_);
    if(earth_){
      // Under the turf itself the ground is as it was.
      n=normalize(mix(n,flat_,turf_));
      how*=1.-turf_; openA=mix(openA,1.,turf_); beamA=mix(beamA,1.,turf_); water_*=1.-turf_;
      mat_=min(mat_,turf_);
    }
    gloss=max(gloss,.62*water_);
    sheen=max(sheen,water_*water_);
  }
  // Grass that the snow has pressed flat: stalk beside stalk, pale ones over dark ones.
  float old_=!raw&&id==1.?thawed(grown_)*mat_*(1.-smoothstep(26.,48.,far)):0.;
  if(old_>.01){
    // In tufts, with earth and the first green between them: as one sheet it was a mat.
    vec3 tuft_=blots(G.xz/2.9);
    old_*=.3+.7*smoothstep(.36,.56,tuft_.g*.6+tuft_.b*.4);
    // (To the south, where it goes down up here: each point by its own slope, or bent by a stroke, was marbled paper.)
    vec2 q_=vec2(G.z*.97-G.x*.24,G.x*.97+G.z*.24);
    vec2 qx_=dFdx(q_), qy_=dFdy(q_);
    vec4 w_=alps(T_STRAW,q_,qx_,qy_,.62);
    c=mix(c,mix(vec3(.25,.21,.13),vec3(.6,.52,.35),w_.b)*(.72+.5*smoothstep(.1,.7,w_.a))*(.85+.3*mid.g),old_*.9);
    n=normalize(mix(n,tilted(n,leans(w_,T_STRAW)*.6,qx_,qy_,dFdx(P),dFdy(P)),old_));
  }
#endif
#if AS_CARD
  matter(raw||id==1.?FLAT:CARD,q,vec4(0.),0.,P,far,n,c,how);
#elif !AS_OLD && !AS_GREY && !AS_ALP
  vec3 dx=dFdx(G), dy=dFdy(G), px_=dFdx(P), py_=dFdy(P);
  matter(raw||pile||(K==STUDS&&n.y<.55)?FLAT:K,q,vec4(0.),0.,P,far,n,c,how);
  if(pile&&!raw){
    // Look down on the last few pages. At the cut bank the edges of many years show at once.
    vec2 sheet=G.xz*.11+.009*(mid.gb-.5), sx=mx*.11, sy=my*.11;
    if(K==CARD){
      // Thirty sheets round a full turn. The height follows the bank, not the plan of the island.
      float radius=max(length(G.xz),1.);
      vec2 radial=G.xz/radius, side=vec2(radial.y,-radial.x)*4.774648/radius;
      sheet=vec2(atan(G.x,G.z)*4.774648,G.y*.167-radius*.044+.051*mid.g+.09*big.b);
      sx=vec2(dot(mx,side),dx.y*.167-dot(mx,radial)*.044);
      sy=vec2(dot(my,side),dy.y*.167-dot(my,radial)*.044);
      c=mix(vec3(.52,.48,.44),c,.34);
    }
    float paper=K==CARD?${PLIES}.:${SCRAPS}.;
    vec3 scraps=textureGrad(marks,vec3(sheet,paper),sx,sy).rgb;
    c=mix(c,scraps,.68-.29*mid.r)*(1.+.17*(big.r-.5));
    if(film.y>.5&&far<70.){
      vec4 crush=textureGrad(relief,vec3(G.xz*.23,${layerOf('crumple')}.),mx*.23,my*.23);
      float press=1.-smoothstep(41.,70.,far);
      c*=1.+.56*(crush.b-.5)*press;
      n=tilted(n,(crush.rg-.5)*.51*press,mx,my,px_,py_);
    }
    foil=smoothstep(.67,.79,scraps.b);
  }
#endif
  c=lin(c);
#if AS_TRASH
  if((id==5.||id==12.)&&!raw) c=mix(c,tarry(c,P),tar);
#endif
  float sun=sunbeam(P,K==STUDS?vec3(0.,1.,0.):n)*stud.y;
#ifdef SLABS
  sun*=beam;
#endif
#if AS_ALP
  // Grass throws its shadow far over the path, for the sun stands low.
  sun*=raw?1.:stemmy(P,flecks(P.xz,through_(P.xz,.05,b.xy)));
#endif
  vec4 r=about(P,n);
  r.a*=stud.z;
#if AS_ALP
  sun*=beamA;
  r.rgb=mix(vec3(bright(r.rgb)),r.rgb,mix(.55,.68,alpBack.x));
  r*=openA;
  vec3 lit=painted(c,n,sun,r,raw?0.:id==1.?.35:how.w);
  if(alp_||earth_){
    // How it takes the light, as everything else on the alp does (surface.ts).
    float e=clamp(dot(n,-way),0.,1.), edge_=pow(max(1.-e,0.),3.), back_=max(dot(way,key)*.6+.4,0.);
    lit+=(c*.7+.05)*edge_*how.z*(shade*1.5*r.a+glow*back_*back_*1.1*(.25+.75*sun))*.6;
    if(how.x>0.){
      lit+=glow*pow(max(dot(n,halfway(way)),0.),how.y)*(how.y*.045+.25)*how.x*sun*.3;
      lit+=mirrored(reflect(way,n),r,5./how.y)*how.x*(.04+.96*pow(max(1.-e,0.),5.))*.8;
    }
  }
#else
  vec3 lit=painted(c,n,sun,r,raw?0.:id==1.?.35:.05);
#endif
#if !AS_OLD
  // A road that lies towards the sun shines.
  if(!raw&&id==5.) lit+=glow*pow(max(dot(normalize(vec3(n.x,n.y*1.0,n.z)+(blots(P.xz/1.3)-.5)*.14),halfway(way)),0.),18.)*.24*sun;
#if AS_ALP
  if(!raw&&mat_>0.) lit=mix(lit,swardLit(c,n,way,sun,r,far,grown_),mat_);
#else
  if(!raw&&id==1.) {
    // A lawn is no wall: against the sun its blades shine, and at a flat angle one sees their tips.
    float s=max(dot(way,key),0.), slip=slanted(-way.y,4.);
    lit+=c*glow*sun*(.55*s*s*s+.16)*slip*vec3(1.05,1.,.6)+c*shade*slip*.5*r.a;
    lit=green(lit,sun);
  }
#endif
#endif
#if !AS_OLD && !AS_GREY
  if(foil>0.) lit+=glow*sun*foil*.6*pow(max(dot(reflect(way,n),key),0.),14.);
  if(K==STUDS&&!raw) lit+=plastic(n,way,sun,r,how.xy)*stud.z;
#endif
  if(gloss>0.){
    // Wet: it holds the sky, broken up.
    float slip=slanted(-way.y,3.);
    // Where a wave has just been it stands on the sand as on a mirror.
    float pool=max(smoothstep(.44,.6,mid.r*.6+big.g*.4),sheen);
    vec3 m=normalize(vec3((mid.g-.5)*.12,1.,(mid.b-.5)*.12)), d=reflect(way,m);
    lit=mix(lit*(1.-.45*gloss*pool),mirrored(d,r,.1)+glow*pow(max(dot(d,key),0.),60.)*2.*sun,gloss*(.06+.94*slip)*(.3+.6*pool));
  }
#if !AS_OLD
  if(id==3.&&!raw&&far<26.){
    // Here and there a grain turns its face to the sun.
    vec2 cell=floor(P.xz*17.);
    vec3 h=fract(sin(vec3(dot(cell,vec2(12.99,78.23)),dot(cell,vec2(39.35,11.13)),dot(cell,vec2(73.16,52.24))))*43758.55);
    float spark=pow(max(dot(normalize(vec3(h.x-.5,.55,h.y-.5)),halfway(way)),0.),90.)*(1.-smoothstep(.05,.22,length(fract(P.xz*17.)-.5)));
    lit+=glow*spark*2.6*sun*(1.-smoothstep(9.,26.,far));
  }
#endif
#if AS_TRASH
  if((id==5.||id==12.)&&!raw) lit=mix(lit,ashen(lit,sun,P),tar);
#endif
  // All of it, or a road that shines would shine under him too.
  lit=beamed(lit*besideHisFeet(P,sun)+lamplight(c,P,n),c,P,n)*underHim(P);
#if AS_TRASH
  // No streak on the floor is brighter than he is, however low the sun stands; only sand may be as pale as sand is.
  if(!raw&&id!=3.){ float b=bright(lit)*film.x; if(b>.44) lit*=(.44+.16*(1.-exp((.44-b)*3.)))/b; }
#endif
  lit=marked(rung(running(lit,ahead),P),P);
  float gone=left<0.?dropped(vec3(P.x,0.,P.z),left):-1.;
  if(gone>0.){
    // Paper, and on it the shadow of the square that has just gone.
    color=vec4(packed(SHEET*(1.-.35*exp(-gone*1.4))/film.x),SOLID);
    return;
  }
  color=vec4(packed(hazy(lit,far,way,P.y)),SOLID);
}`
