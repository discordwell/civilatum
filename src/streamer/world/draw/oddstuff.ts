// What the odd ones are of, for the program of everybody (toys.ts): cotton wool with a torch battery in it, glazed clay, jelly, painted tin, plywood, crumpled paper. Each is a branch
// of its long `if`, and works on what stands before it there: c the paint as light, n which way the skin looks, W where on it one is, marks_ what lies on it.
// In a branch nothing asks how it changes from pixel to pixel (no `texture`, no `dFdx`): Windows would then work out every branch for every pixel. So the wool is read with
// `strands`, which is told how fine, and what stands out of a skin is written down as `relief`, in metres: what follows from it is worked out once, after the `if`.
import { SHARP } from './eye'

export const ODD_WAYS = `
const float TEXELS=${SHARP.texels}.;
vec3 scatter(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
/** Heaps as large as a fist, everywhere round and nowhere the same. */
float heaped(vec3 p){
  return sin(p.x*6.7+1.7*sin(p.z*4.1))*sin(p.y*6.1+1.3*sin(p.x*3.7))*sin(p.z*7.3+1.9*sin(p.y*4.9))
    +.38*sin(p.y*15.7+2.1*sin(p.z*9.1))*sin(p.z*14.9+1.7*sin(p.x*8.3))*sin(p.x*16.3+1.4*sin(p.y*10.7));
}
/** Broken into pieces as wide as one: how far it is to the next crack. Which piece it is stands in piece_. */
vec3 piece_;
float cracked(vec3 p){
  vec3 i=floor(p-.5);
  float a=9., b=9.;
  for(int k=0;k<8;k++){
    vec3 o=i+vec3(k&1,(k>>1)&1,k>>2), h=scatter(o), d=o+.5+(h-.5)*.8-p;
    float l=dot(d,d);
    if(l<a){ b=a; a=l; piece_=h; } else if(l<b) b=l;
  }
  return sqrt(b)-sqrt(a);
}
/** The same on a plane, for large pieces: how far it is, exactly, to where the next one begins. */
float broken(vec2 p){
  vec2 i=floor(p), to=vec2(0.);
  float a=9., b=9.;
  for(int k=0;k<9;k++){
    vec3 h=scatter(vec3(i+vec2(k%3,k/3)-1.,7.));
    vec2 d=i+vec2(k%3,k/3)-1.+.5+(h.xy-.5)*.86-p;
    float l=dot(d,d);
    if(l<a){ a=l; to=d; piece_=h; }
  }
  for(int k=0;k<25;k++){
    vec2 o=i+vec2(k%5,k/5)-2., d=o+.5+(scatter(vec3(o,7.)).xy-.5)*.86-p, e=d-to;
    if(dot(e,e)>1e-5) b=min(b,dot(.5*(d+to),normalize(e)));
  }
  return b;
}
/** The same brushed wool as fleece reads, where one says oneself how fine: lod. */
vec4 strands(vec3 q, vec3 d, float lod){
  vec3 a=d*d; a*=a; a/=max(a.x+a.y+a.z,1e-4);
  return textureLod(yarn,q.yz,lod)*a.x+textureLod(yarn,q.zx,lod)*a.y+textureLod(yarn,q.xy,lod)*a.z;
}
/** The sun on wool, which has four skins one over the other: it blurs whatever falls on it, so near by four looks do instead of the twenty-eight of a soft shadow. */
float woolsun(vec3 p, vec3 n){
  vec3 a=(sunNear*vec4(p,1.)).xyz;
  if(max(max(abs(a.x),abs(a.y)),abs(a.z))>.9) return sunbeam(p,n);
  return tap(nearShade,a*.5+.5-vec3(0.,0.,.0002),2.2/TEXELS);
}
`
/** Its names there are those of stuffs.ts, and: dQx, dQy how the place on him changes from pixel to pixel; size_ how many times as large as he was made he is; fineness how coarse a
 * copy of the wool one reads. */
export const ODD_STUFFS = `
#if !AS_ALP
  }else if(K==Cotton){
    // Pulled off the roll and teased apart by hand: soft heaps, long wisps that lie across one another, no hard edge anywhere, and round it once and twice more a skin of loose
    // ends (band says how far out). Its three shades run into one another: patch is the way to the second, seam the way to the third.
    // Read where it is in him and not along the thread or the lathe it was made on: there its wisps were drawn out like the grain of wood.
    c=lin(mix(mix(A,B,1.-smoothstep(-.17,.17,marks_.x)),C,1.-smoothstep(-.17,.17,marks_.y)));
    vec4 wisp=strands(Q*.23+f1.w*.31,M,fineness-2.1), curl=strands(Q.zxy*.66-f1.w*.17,M.zxy,fineness-.6);
    float thick=.46*wisp.r+.34*curl.r+.2*nap.r, look_=dot(n,-way), stray=marks_.z<8.?marks_.z:0.;
    if(stray>0.){
      float tuft_=.62*strands(Q.yzx*.42,M.yzx,fineness-1.2).r+.38*curl.r;
      // An end is thin: it fades, by as much as the picture has samples, else it is there or it is not.
      float in_=tuft_-.425-.135*stray-.075*max(look_-.2,0.);
      if(his>.5||film.y<.5){ if(in_<0.) discard; }
      else { cover=floor(sat(.5+in_*13.)*4.+.5)*.25; if(cover<=0.) discard; }
    }
    soft=1.; napped=1.15;
    float heap_=heaped(Q+f1.w*.7);
    relief=.042*heap_;
    vec3 pulled=(wisp.rgb-vec3(.5,.52,.32))*1.3+(curl.rgb-vec3(.5,.52,.32))*.9;
    n=normalize(n+(pulled-n*dot(pulled,n))*(.24+.5*stray));
    // The light goes through it: a hollow is not black but full of its own colour. Whoever comes as near as his nose sees the single hairs.
    float deep=1.-open, near_=(1.-smoothstep(.002,.006,px)), hair=near_>0.?strands(Q*6.7,M,fineness+2.7).r:.5;
    c=mix(c,pow(max(c,vec3(.002)),vec3(1.24,1.34,1.05)),deep);
    // White wool with nothing in it must stay under the white from which on the film glows.
    c*=((worn>0.?.85:.70)+.30*thick+.30*(hair-.5)*near_)*(1.+.20*heap_);
    c=mix(c,vec3(bright(c))*.45+c*.8+.05,.20*stray+.07*smoothstep(.52,.70,wisp.r));
    open=mix(open,1.,.22);
    // The bulb of a torch, somewhere in there: how near stands in what is worn.
    float bulb=sat(worn)*sat(worn), on_=texelFetch(rig,ivec2(LIT,row_),0).a;
    own_=mix(vec3(1.5,.50,.16),vec3(2.6,1.7,.8),bulb)*bulb*on_*(.45+1.1*(1.-thick))*(.4+.6*sat(look_));
    // Its edge is never black, before the sky least of all: a hair hides nothing, and what is behind it comes through.
    float back_=sat(dot(way,key)*.7+.3), rim_=pow(1.-sat(look_),3.)*(.45+.75*stray);
    own_+=(worn>0.?c*1.15+.02:c*.35)*rim_*(airAt(vec3(way.x,max(way.y,.02),way.z))+glow*.5*back_*back_);
  }else if(K==Glaze){
    // Dipped, and it ran: thick and dark in every hollow, thin on whatever stands out, where the clay shows. Then it cracked all over as it cooled, and what broke was mended with gold.
    soft=.3; shine=.62; tight=260.; mirror_=1.35;
    float run=sat(.5+1.3*(strands(W*vec3(.5,.16,.5)+f1.w*.2,M,fineness-1.).r-.5)+.7*(tuft.r-.5));
    c=mix(c*vec3(.42,.5,.74),c*vec3(1.5,1.42,1.22)+vec3(.004,.007,.012),run*(.35+.65*open));
    float net=cracked(W*7.5+(tuft.rgb-.5)*.55), wide=px*7.5, seen=1.-smoothstep(.10,.34,wide);
    c*=.93+.14*piece_.x;
    c=mix(c,c*vec3(.34,.3,.34),(1.-smoothstep(.012,.026+wide,net))*seen*.8);
    n=normalize(n+(piece_-.5)*.022*seen+(tuft.rgb-.5)*.02);
    float bare=smoothstep(.42,.58,worn+.5*(tuft.g-.5));
    c=mix(c,vec3(.30,.135,.07)*(.8+.4*nap.r),bare); shine*=1.-bare; mirror_*=1.-.93*bare;
    // Gold, laid on with a brush: it stands up a little, and is not equally wide everywhere. How large the pieces were stands where others have their seam; they lie round its axis.
    if(seam<8.){
      float w=.017+.007*sin(W.y*11.+3.*sin(W.z*6.)), edge_=broken(vec2(W.y,atan(W.z,W.x+1e-5)*.8)/seam+.055*vec2(sin(W.z*8.+2.*sin(W.y*5.)),sin(W.y*7.+2.*sin(W.x*6.)))+f1.w)*seam, gold=1.-smoothstep(w-px,w+px,edge_);
      relief=-.64*min(edge_,w)*(1.-smoothstep(.004,.02,px));
      c=mix(c,vec3(.80,.36,.035),gold); metal_=gold; tight=mix(tight,34.,gold); shine=mix(shine,1.2,gold); mirror_=mix(mirror_,1.,gold);
    }
  }else if(K==Jelly){
    // One looks into it. d is the way one looks as the figure knows it, that was made upright: how far it is through the box along that, what is on the way, what comes in at its end.
    vec3 d=normalize((dQx*dot(way,px_)+dQy*dot(way,py_))*turn_+M*dot(way,n)/size_), at=Q-vec3(0.,1.,0.), t3=(vec3(1.)-at*sign(d+1e-5))/max(abs(d),1e-3);
    vec4 r_=about(P,n);
    float through=clamp(min(t3.x,min(t3.y,t3.z)),0.,2.6);
    vec3 end=at+d*through;
    vec3 thin=pow(max(c,vec3(.004)),vec3(.80*through+.16));
    vec3 behind=mirrored(refract(way,n,.78),vec4(r_.rgb*1.6+.02,1.),.5);
    // Light pools where it leaves: low down, and on the side away from the sun.
    float pool=sat(.5-.42*end.y)*sat(.65+.35*dot(normalize(end+1e-4),normalize(d)));
    own_=thin*(behind*.62+glow*(.10+.42*pool)+shade*.22);
    // Bubbles that never got out.
    for(int i=0;i<9;i++){
      vec3 h=scatter(vec3(float(i),2.,f1.w)), o=(h-.5)*vec3(1.5,1.55,1.5); float r=.028+.05*fract(h.x*7.3);
      vec3 q=at-o; float b=dot(q,d), k=r*r-(dot(q,q)-b*b);
      if(k<=0.||-b<0.||-b>through) continue;
      float rim=1.-sqrt(max(k,0.))/r;
      own_=mix(own_,own_*mix(1.5,.5,smoothstep(.35,.95,rim))+thin*glow*.55*pow(max(1.-length(q-d*b-vec3(-.3,.45,0.)*r)/(r*.45),0.),2.),.8);
    }
    // What is left for its skin; an old machine, and cardboard, know of nothing but paint.
#if !AS_OLD && !AS_CARD
    c*=.16;
#endif
    soft=1.; shine=1.2; tight=130.; mirror_=1.5;
    // On his head it had been a lamp, and he is what one looks at (shade.ts, yields). So there it gives less light, and a little of the sky comes through it: a little, with more it is milk.
    if(his>.5){ own_=mix(own_*.68,airAt(normalize(way+vec3(0.,.06,0.)))*mix(vec3(1.),thin/max(max(thin.g,thin.r),.01),.8),.16); mirror_=.7; shine=.7; }
    n=normalize(n+(tuft.rgb-.5)*.03);
  }else if(K==Tinplate){
    // Printed sheet, pressed and folded: smooth paint, and wherever it was hit, bent or held for forty years, the metal.
    soft=0.; shine=1.5; tight=70.; mirror_=1.3;
    vec3 g=tuft.rgb-.5;
    n=normalize(n+(g-n*dot(g,n))*.045);
    relief=.0052*exp(-sq(seam/.02))*(1.-smoothstep(.006,.03,px));
    c*=.94+.1*tuft.r;
    vec4 long_=strands(W.yzx*vec3(.31,.9,.31)+.37,M.yzx,fineness-.8);
    // Large chips with small teeth: the two coarser ones alone would show their own squares near by.
    vec4 teeth=strands(W*5.3+.21,M,fineness+2.4);
    float bite=worn+.50*(tuft.g-.5)+.34*(nap.r-.5)+.42*(teeth.r-.5), scratch=smoothstep(.64,.74,.78*long_.r+.22*teeth.r+.03)*smoothstep(.36,.6,tuft.b)*fine;
    float bare=max(smoothstep(.40,.44,bite),scratch*.85), rust=smoothstep(.27,.40,bite)*(1.-bare);
    c=mix(c,vec3(.17,.062,.022)*(.6+.8*nap.r),rust*.22);
    // Bare metal has next to no colour of its own: it is dark, and bright where it mirrors the sky or the sun.
    c=mix(c,vec3(.66,.65,.64)*(.55+.8*long_.r),bare); dull=1.-.78*bare;
    metal_=.45+.55*bare; mirror_*=(1.-.2*rust)*(1.+.7*bare); shine*=(1.-.2*rust)*(1.+.8*bare);
  }else if(K==Ply){
    // Sawn out of a board whose sheets lie along z: the grain runs along x, and round the edge one counts the layers.
    soft=.2; napped=.25; shine=.10; tight=12.; mirror_=.16;
    vec3 wood=lin(A);
    float ring=textureLod(yarn,vec2(Q.x*.045,Q.y*.33)+(Q.z>0.?.2:.7),fineness-1.6).r, fibre=textureLod(yarn,vec2(Q.x*.22,Q.y*2.7),fineness+.6).r;
    float wave=.5+.5*sin((Q.y*3.4+ring*7.5+.25*sin(Q.x*1.3))*6.2831853);
    wood*=mix(vec3(1.06),vec3(.80,.66,.50),wave*wave*.62)*(.86+.28*fibre);
    wood*=1.-.42*smoothstep(.70,.8,fibre)*fine;
    float sawn=1.-smoothstep(.45,.75,abs(M.z)), layer=step(.5,fract(Q.z/.04+.25));
    wood=mix(wood,lin(A)*mix(vec3(.40,.27,.17),vec3(1.05,.92,.74),layer)*(.75+.5*nap.r),sawn);
    // Paint on one side of it, laid on once and thin: the grain comes through, and it is rubbed off at the edge.
    float brush=.03*(fibre-.5)+.02*(nap.r-.5), ink_=max(1.-smoothstep(-px,px,marks_.x+brush),1.-smoothstep(-px,px,marks_.z+brush*.4));
    ink_*=1.-sawn; ink_*=1.-.8*smoothstep(.45,.7,worn+.6*(fibre-.5)+.35*(tuft.g-.5));
    c=mix(wood,c*(.84+.3*fibre),ink_*(.92-.2*wave));
    shine+=.22*ink_; tight+=16.*ink_;
    vec3 g=nap.rgb-.5; n=normalize(n+(g-n*dot(g,n))*.10*fine);
  }else if(K==Paper){
    // Written on, and crumpled: its folds are there as corners (seam says how far the nearest is), each little face has a tone of its own, and on a fold the paper is worn white.
    soft=.8; napped=.25; shine=.03; tight=8.;
    float own_=floor(marks_.w*512.+.5)/512.; // the same in all of it, to the last digit, for lies is thrown with it
    vec3 lies=scatter(vec3(own_*91.,3.,7.))-.5;
    // Paper bends towards its folds; and in each face there are finer ones that nobody can count.
    float small=cracked(W*9.+lies*3.+(nap.rgb-.5)*.3); vec3 tilt=(piece_-.5)*.26+(tuft.rgb-.5)*.10;
    n=normalize(n+(tilt-n*dot(tilt,n))*(1.-smoothstep(.006,.02,px)));
    c*=.93+.10*own_+.05*(nap.r-.5);
    c=mix(c,c*vec3(.80,.76,.72),(1.-open)*.7);
    float ply=max(px,.002);
    c=mix(c,vec3(1.,.97,.9),max((1.-smoothstep(.006,.006+ply*1.5,seam))*.26,(1.-smoothstep(.0,.03+px*9.,small))*.20)*step(seam,8.));
    // Its lines go on from face to face, each time a little beside where they were.
    if(marks_.x>8.){
      vec3 up_=normalize(vec3(.24,.93,.27)+lies*.42);
      float rule=abs(fract(dot(W,up_)/.15+lies.x*.4)-.5)*.15, margin=abs(dot(W,normalize(vec3(.9,-.2,.38)+lies*.3))-.52);
      c=mix(c,lin(B),(1.-smoothstep(.0045,.0045+ply,rule))*.75*(1.-smoothstep(.008,.03,px)));
      c=mix(c,vec3(.75,.16,.16),(1.-smoothstep(.0045,.0045+ply,margin))*.6*(1.-smoothstep(.008,.03,px)));
    }
#endif`
