// What is cut out of a strip, point by point: where a leaf of the wood ends, its veins, how it is vaulted (alp/places/wood/sprigs.ts has the strips). An outline like that is round for a lens that touches it, and costs no triangle. `u` goes across the strip from -1 to 1, `v` along it from 0 to 1, and `own` is a number of the leaf's own.
import { BLOTS } from '../../marks'

export const CUT = `
/** Each says: how far inside one is (below 0 there is nothing), how far it is pressed up there, in metres, and how much of the light round about gets to it. */
float die_(float a, float b){ return fract(sin(a*12.9898+b*78.233)*43758.5453); }
/** A bilberry's leaf: oval, a point at its end, and fine teeth that look forward. Between its veins it is pressed up. */
vec3 toothed(inout vec3 c, float u, float v, float own, float px){
  float a=abs(u), by=1.-smoothstep(.003,.014,px), f=pow(max(sin(3.1416*pow(clamp(v,0.,1.),.86)),0.),.7)*(1.-.1*v);
  float tooth=fract(v*19.+a*.5+own*3.);
  f*=1.-.11*(1.-tooth)*(1.-smoothstep(.004,.012,px));
  float rib=1.-smoothstep(.02,.09,a), at_=(v*1.5-a*.62)*6.5+own, vein=smoothstep(.8,1.,cos(at_*6.2832)), net=blots(vec2(u*.9+own*7.,v*2.1)).g-.5;
  c*=1.+by*(.2*rib+.13*vein-.05+.14*net);
  // Its rim is a little red, and the older it is the more.
  c=mix(c,vec3(.42,.2,.1),.35*smoothstep(.82,1.,a/max(f,.01))*smoothstep(.3,1.,own));
  return vec3(max(f,.05*step(v,.14))-a,by*(.0045*(1.-vein)*(1.-rib)-.005*rib+.004*net),1.);
}
/** A side leaf of a fern: its leaflets stand close and lean to its tip, each round at its end, finely notched, vaulted and turned a little by itself. Towards the tip they grow together. */
vec3 leaflets(inout vec3 c, float u, float v, float own, float px, bool front_){
  float many=12.+floor(own*4.99), a=abs(u), side=u<0.?0.:7., s=v*many-a*1.15+(u<0.?0.:.35), k=floor(s), f=fract(s)-.5, d=die_(k+side,own), by=1.-smoothstep(.004,.02,px);
  float ends=.8+.2*d, t=a/ends, half_=.455*sqrt(max(1.-pow(max(t-.42,0.)/.58,2.2),0.));
  half_*=1.-.13*by*(.5+.5*cos(a*41.+d*6.))*smoothstep(.1,.3,a);
  // (From farther off the gaps close before they are finer than the picture.)
  half_=mix(half_,min(half_*1.25,.5),max(smoothstep(.55,1.,v),smoothstep(.014,.04,px)));
  float rib=1.-smoothstep(.05,.12,a+.05*v), q=f/max(half_,.05), vein=1.-smoothstep(.03,.12,abs(f));
  c*=(.86+.28*d)*(1.+by*(.22*rib+.2*vein-.2*q*q));
  // Underneath it is paler.
  if(!front_) c=mix(c,vec3(.45,.54,.3),.25);
  return vec3(s<0.?-1.:max(half_-abs(f),.07*(1.-.6*v)-a),by*(.014*(1.-q*q)-.006*vein+(d-.5)*.05*f+(die_(k,own+side+.3)-.5)*.05*a),mix(1.,.72,rib*by));
}
/** One of sorrel's three hearts: two round lobes, and between them it is folded. */
vec3 hearted(inout vec3 c, float u, float v, float px, bool front_){
  float a=abs(u), by=1.-smoothstep(.003,.014,px), lobe=(1.-length(vec2(a-.46,v-.66)/vec2(.5,.32)))*.35, edge=max(lobe,min(1.89*v-a,.7-v));
  float fold=1.-smoothstep(.0,.07,a), vein=smoothstep(.86,1.,cos(atan(a,max(v,.01))*13.))*smoothstep(.15,.4,v);
  c*=1.+by*(.03*vein-.16*fold+.1*(blots(vec2(u*.7,v*.6)+c.g*3.).g-.5))-.16*(1.-smoothstep(.0,.3,v));
  if(!front_) c=mix(c,vec3(.5,.42,.36),.35);
  return vec3(edge,by*(.002*(1.-vein)-.004*fold),1.);
}
/** One of its five petals: white, a yellow spot at its foot, and from there violet veins that part on the way to its rim. */
vec3 veined(inout vec3 c, float u, float v, float own, float px){
  float a=abs(u), by=1.-smoothstep(.0025,.012,px), rim=.95+.03*sin(u*4.+own*19.)+.02*sin(u*11.+own*7.), f=sqrt(max(1.-pow(max((v-.55)/max(rim-.55,.01),0.),2.4),0.))*mix(.72,1.,smoothstep(0.,.5,v));
  float w=u*(1.+.1*sin(v*7.+own*9.)), vein=max(smoothstep(.86,.99,cos(w*9.4)),smoothstep(.9,.99,cos(w*18.8+3.1416))*smoothstep(.42,.6,v))*(1.-smoothstep(.66,.94,v));
  c=mix(c,vec3(.50,.27,.58),.72*vein*mix(.35,1.,by));
  c=mix(c,vec3(.9,.72,.24),(1.-smoothstep(.07,.17,v))*.85);
  return vec3(f-a,by*(.0012*vein+.0016*cos(u*25.)),mix(.8,1.,smoothstep(0.,.5,v)));
}
/** A frond of feather moss: its side branches stand close, each with its own small leaves, gold at their ends, and a red thread carries them. */
vec3 plumed(inout vec3 c, float u, float v, float own, float px, vec3 P){
  float a=abs(u), side=u<0.?0.:5., s=v*12.-a*2.3+(u<0.?0.:.5), k=floor(s), f=fract(s)-.5, d=die_(k+side,own), by=1.-smoothstep(.004,.016,px);
  float ends=(.68+.32*d)*sqrt(max(sin(3.1416*min(v*.86+.14,1.)),0.)), t=a/max(ends,.05), leafs=.5+.5*cos(a*44.+abs(f)*9.+d*6.);
  float half_=(.44*pow(max(1.-t,0.),.55))*mix(1.,.55+.45*leafs,by*.9), q=f/max(half_,.05), rib=1.-smoothstep(.03,.07,a);
  vec3 big=blots(P.xz/19.);
  c=mix(c,mossy(d,.35+.65*t,big),.5)*(.78+.5*t+.2*(1.-q*q))*(1.+by*.3*(leafs-.5));
  c=mix(c,vec3(.42,.37,.14),.5*rib*by);
  return vec3(s<0.?-1.:max(half_-abs(f),.035*step(v,.9)-a),by*(.008*(1.-q*q)+.004*leafs),mix(.72,1.,smoothstep(0.,.55,t*.7+v*.5)));
}
/**
 * A stem of haircap moss from the side: on its top a star of narrow pointed leaves that go up and out, and under that the stars of the years before, each darker than the one above it, down to a bare brown foot. So many of them close together are a cushion: bright at its tips, and dark between them. (As leaves in rows up a stem it
 * had been a fir, a mat, a palm.) \`u\` and \`v\` are made as long as each other first.
 */
vec3 stemmed_(inout vec3 c, inout vec3 n, float u, float v, float own, float px, vec3 P){
  float edge=v<.7?.07-abs(u):-1., much=.3, tip=0.;
  for(int i=0;i<4;i++){
    float year=float(i), turn=die_(own+.1,year);
    vec2 q=vec2(u,(v-.74+.135*year)*5.6);
    float d=length(q), a=atan(q.x,q.y);
    // They bend out, the more the farther they have gone.
    a-=sign(a)*.16*d*d;
    if(abs(a)>1.95) continue;
    float s=a/.27+turn, k=floor(s), e=die_(k+year*7.,own), long_=(year<1.?1.3:1.1)*(.68+.32*e)*(1.-.18*abs(a)/1.95), t=d/long_, wide=.1*pow(max(1.-t,0.),.65)*(.75+.25*min(t*5.,1.)), off=abs(s-k-.5+(e-.5)*.5)*.27*d;
    if(t<1.&&(off<wide||d<.1)){
      edge=1.;
      tip=t;
      much=mix(1.05,.5,min(year*.3,1.))*(.72+.5*e)*(1.-.28*off/max(wide,.02));
      break;
    }
  }
  // (Most of such a strip is air: that is gone before anything is looked up for it.)
  if(edge<0.) return vec3(-1.,0.,1.);
  c=mossy(own,mix(.35,1.05,much),textureLod(marks,vec3(P.xz/19.,${BLOTS}.),0.).rgb)*much*(.75+.65*tip);
  c=mix(c,vec3(.27,.2,.09),(1.-smoothstep(.06,.3,v))*.5);
  n=normalize(n+normalize(cross(vec3(0.,1.,0.),n)+1e-4)*u*.8);
  return vec3(edge,0.,mix(.85,1.12,smoothstep(.2,.8,v)));
}
/** A shoot of a fir from near by: needles, close beside each other, forwards and out, each as long as it likes, round at its end, and the bark of the shoot between their feet. The strip is as broad as they are (alp/places/wood/fir.ts), and where they are finer than the picture it is only round. */
vec3 needled(inout vec3 c, float u, float v, float own, float long_, float px){
  float a=abs(u), side=u<0.?0.:3.7, e=max((v*long_-long_+.34)/.34,0.), round_=sqrt(max(1.-e*e,0.)), by=1.-smoothstep(.07,.15,px);
  // (Never finer than three pixels: from farther off one sees every second one, every fourth; and they lean forwards, and are of every length. Finer than that, and all but equally long, they had run together into the smooth rim of a leaf: two art directors, 2027-01-02.)
  float each=.07*exp2(floor(log2(max(px*3.1/.07,1.))));
  float s=(v*long_-a*.34)/each+side+own*11., k=floor(s), h=die_(k+side,own), t=a/max(round_,.02), half_=(.46-.34*t*t)*step(t,.46+.54*h);
  // (Its feet stand so close that nobody looks through between them.)
  float edge=max(half_-abs(s-k-.5),.3*round_-a);
  c*=mix(1.,(.74+.5*h)*(.76+.4*t),by);
  c=mix(c,vec3(.3,.2,.12),by*(1.-smoothstep(.05,.13,a))*(1.-.8*v)*.6);
  return vec3(mix(.84*round_-a,edge,by),0.,1.);
}
/** Which way the end of a berry looks that has the crown on it: down and to one side, for none hangs straight. */
vec3 askew(float own){ return normalize(vec3(cos(own*43.),-.62,sin(own*43.))); }
/** A berry is a ball: which way it looks at this point (\`n\` comes in as the way to the lens). Its little crown stands out of its outline. */
float berried(float u, float v, float own, vec3 way, inout vec3 n){
  u*=1.12; v*=1.12;
  vec3 look=-way, side=normalize(cross(vec3(0.,1.,0.),look)+vec3(1e-4,0.,0.)), up=cross(look,side);
  float q=u*u+v*v;
  // The rim of its crown: a ring, seen as an ellipse.
  vec3 end=askew(own);
  vec2 to=vec2(dot(end,side),dot(end,up)), e=to/max(length(to),.01), o=vec2(u,v)-.93*to;
  float ring=dot(end,look)>-.3?1.-length(vec2(dot(o,e)/max(.4*abs(dot(end,look)),.1),dot(o,vec2(-e.y,e.x))/.4)):-1.;
  n=normalize(side*u+up*v+look*sqrt(max(1.-q,.0)));
  return max(1.-q,ring);
}
/** Blue from the wax on it, nearly black where that has been rubbed off; red or green while it is not ripe, and then it shines. \`n\` is that of the ball. */
vec3 juicy(vec3 c, vec3 n, vec3 way, float own, float sun, vec4 r, float px){
  float raw=step(c.b,max(c.r,c.g)), by=1.-smoothstep(.003,.012,px);
  vec3 q=blots(n.xz*.33+n.y*.2+own*7.3), w=blots(n.zx*1.7-n.y*1.1+own*3.1);
  // (Here and there something has rubbed along it, no more: a third of it bare had been a soldier's coat.)
  float wax=mix(.5,1.,smoothstep(.2,.5,q.g+.1*n.y))*(.9+.16*(w.g-.5))*(1.-raw);
  vec3 b=mix(lin(mix(vec3(.06,.055,.105),vec3(.40,.44,.57),wax)),lin(c)*(.75+.5*q.g),raw);
  // Its crown: five blunt teeth round a small dish.
  vec3 end=askew(own), a_=normalize(cross(end,vec3(.1,1.,0.))), b_=cross(end,a_);
  float out_=acos(clamp(dot(n,end),-1.,1.)), five=.03*cos(atan(dot(n,b_),dot(n,a_))*5.+own*6.), rim=1.-smoothstep(0.,.07,abs(out_-.43-five)), dish=1.-smoothstep(.34,.42,out_-five);
  b*=1.-.72*dish;
  b=mix(b,lin(mix(vec3(.16,.14,.26),vec3(.36,.26,.14),raw)),rim*.8);
  n=normalize(n+(n-end*dot(n,end))*(dish*-1.4+rim*.5));
  float e=1.-max(dot(n,-way),0.), bare=(1.-wax)*(1.-.6*dish);
  vec3 lit=painted(b,n,sun,r,.3*bare)+mirrored(reflect(way,n),r,.25)*(.04+.35*e*e*e*e)*bare+glow*sun*pow(max(dot(n,halfway(way)),0.),60.)*bare;
  // (A red one lets a little of the sun through.)
  return lit+raw*b*glow*sun*.35*pow(max(dot(way,key),0.),2.);
}
`
