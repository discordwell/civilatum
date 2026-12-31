// What the things of the alp are made of, close to: a tile for each with the slope of its height in red and green, how light it is or which piece it is in blue, and how high it lies in alpha (so that moss knows where the
// joints are, and the sun what stands before it). The graphics card paints them once, and only where the alp is drawn.
import { FULL, openTexture, pass, whole, type GL } from '../gpu'
import { TOOLS } from '../relief'

/** Of each: metres it covers along and across, the steepest slope it can keep, and from which height to which it goes (m). All of `along` go into 72 (axes.ts, AGAIN). */
export const TILES = {
  /** A face of old timber: what the rain left standing of each year, checks along it, knots. */
  grain: [9, 3, 0.9, -0.12, 0.03],
  /** Larch that was split and not sawn: straight, without a knot, washed out by the rain. */
  split: [6, 2, 0.9, -0.08, 0.03],
  /** Fibres, seen from a hand's breadth. */
  fibre: [1.5, 0.5, 0.7, -0.008, 0.006],
  bark: [6, 4, 1.1, -0.15, 0.1],
  rock: [6, 6, 1.1, -0.3, 0.3],
  /** Grit and pores, for whatever is of stone or earth. */
  grit: [0.9, 0.9, 0.8, -0.012, 0.012],
  /** Lichen: blue says how much of it there has to be for this point to have some, alpha which one it is. */
  lichen: [4.5, 4.5, 0.3, 0, 1],
  /** Stones laid on one another; and flags laid beside one another. Blue is the number of the stone, alpha how far in from its edge. */
  wall: [9, 6, 1.6, 0, 1],
  flags: [24, 24, 0.4, 0, 1],
  moss: [1.8, 1.8, 1.4, 0, 0.16],
  soil: [4.5, 4.5, 0.8, -0.08, 0.08],
  /** Pebbles, close together: blue is the number of each. */
  pebbles: [3, 3, 1.3, 0, 0.16],
  /** Metal that hands have held: dents, scratches, and where it is still bright. */
  patina: [2.25, 2.25, 0.35, 0, 1],
  /** Stalks over stalks, most of them along. */
  straw: [3, 3, 1.8, 0, 0.12],
  /** Hair that lies along. */
  hair: [1.5, 1.5, 1.2, 0, 0.05],
  /** Between the veins of a leaf. */
  veins: [1.5, 1.5, 0.8, 0, 1],
} as const satisfies Record<string, readonly [along: number, across: number, steep: number, low: number, high: number]>
export type Tile = keyof typeof TILES
const NAMES = Object.keys(TILES) as Tile[]
export const tileNo = (name: Tile): number => NAMES.indexOf(name)

/** Each says how high a point lies (m), what goes into blue, and what goes into alpha where that is not its height (less than nothing: its height). `z`: metres of the tile. */
const PAINTED: Record<Tile, string> = {
  grain: `
  // The years run along it, bend round each knot, and drift; what cracks, cracks along them.
  float v=p.y+.1*(hills(p,ivec2(2,2),3)-.5)+.03*(hills(p,ivec2(5,3),5)-.5);
  float knots=0., eyes=0., halo=0.;
  for(int i=0;i<4;i++){
    vec3 r=rnd(ivec2(i,1),ivec2(97),41);
    vec2 o=(fract(p-r.xy+.5)-.5)*z;
    float size=.08+.13*r.z;
    o.x*=.66;
    float d=length(o)/size;
    v+=sign(o.y+1e-4)*.03*exp(-d*.5)*(size/.2)*smoothstep(0.,.3,d);
    knots=max(knots,1.-smoothstep(.8,1.,d));
    eyes=max(eyes,(1.-smoothstep(.9,1.02,d))*(.5+.5*cos(d*15.)));
    halo=max(halo,exp(-max(d-1.,0.)*1.7));
  }
  float year=v*34.+.8*(hills(vec2(p.x,v),ivec2(2,17),8)-.5), f=fract(year), who=rnd(ivec2(int(floor(year)),3),ivec2(34,97),9).x;
  // Rain takes the soft wood first: the hard edge of each year stands up as a ridge.
  float ridge=smoothstep(.1,.72,f)*(1.-smoothstep(.86,1.,f)), wide=.35+.65*who;
  float streak=hills(vec2(p.x,v),ivec2(2,90),12)-.5, fine=hills(vec2(p.x,v),ivec2(24,300),14)-.5, band=hills(vec2(p.x,v),ivec2(2,13),19)-.5;
  // Checks: long, thin to both ends, wide in their middle.
  float crack=0., lip=0.;
  for(int i=0;i<13;i++){
    vec3 r=rnd(ivec2(i,2),ivec2(97),77), s=rnd(ivec2(i,5),ivec2(97),78);
    float l=mix(.07,.46,s.x), x=fract(p.x-r.x+.5)-.5, t=clamp(x/l*.5+.5,0.,1.), taper_=pow(max(4.*t*(1.-t),0.),.7);
    float y=fract(v-r.y+.5)-.5-.007*(hills(vec2(p.x,r.x),ivec2(11,2),50+i)-.5);
    float d=abs(y)*z.y, w=mix(.007,.05,s.y*s.y*s.y)*taper_*(.75+.5*hills(vec2(p.x,r.y),ivec2(23,2),90+i))*step(abs(x),l);
    crack=max(crack,(1.-smoothstep(w*.55,w+.006,d))*step(.0015,w));
    lip=max(lip,(1.-smoothstep(w,w+.1,d))*step(.0015,w)*min(1.,w*40.));
  }
  crack*=1.-knots;
  float h=.013*ridge*wide+.008*streak+.0022*fine+.012*band-.1*crack-.01*lip+.006*halo-.012*knots*eyes;
  float tone=.55+.15*(ridge*wide-.3)+.2*streak+.13*fine+.16*band-.08*lip-.1*halo-.2*knots*(.4+.6*eyes);
  return vec3(h,mix(tone,.03,crack),-1.);`,

  split: `
  float v=p.y+.02*(hills(p,ivec2(2,2),3)-.5)+.006*(hills(p,ivec2(5,4),5)-.5);
  float year=v*30.+.9*(hills(vec2(p.x,v),ivec2(2,15),8)-.5), f=fract(year), who=rnd(ivec2(int(floor(year)),3),ivec2(30,97),9).x;
  float ridge=smoothstep(.1,.7,f)*(1.-smoothstep(.84,1.,f)), wide=.35+.65*who;
  float streak=hills(vec2(p.x,v),ivec2(2,60),12)-.5, fine=hills(vec2(p.x,v),ivec2(17,260),14)-.5, flute=hills(vec2(p.x,v),ivec2(2,9),17)-.5;
  float crack=0.;
  for(int i=0;i<7;i++){
    vec3 r=rnd(ivec2(i,2),ivec2(97),177), s=rnd(ivec2(i,5),ivec2(97),178);
    vec2 o=fract(p-r.xy+.5)-.5;
    float l=mix(.08,.34,s.x), t=clamp(o.x/l*.5+.5,0.,1.), w=mix(.006,.024,s.y*s.y)*max(4.*t*(1.-t),0.)*step(abs(o.x),l);
    crack=max(crack,(1.-smoothstep(w*.5,w+.005,abs(o.y-.006*(hills(vec2(p.x,r.x),ivec2(7,2),50+i)-.5))*z.y))*step(.001,w));
  }
  return vec3(.014*ridge*wide+.012*streak+.003*fine+.03*flute-.07*crack,mix(.52+.16*(ridge*wide-.3)+.26*streak+.14*fine+.12*flute,.05,crack),-1.);`,

  fibre: `
  float bend_=.03*(hills(p,ivec2(3,2),1)-.5);
  vec2 q=vec2(p.x,p.y+bend_);
  float a=hills(q,ivec2(4,70),2), b=hills(q,ivec2(9,150),3), c=hills(q,ivec2(30,240),4);
  float split=0.;
  for(int i=0;i<10;i++){
    vec3 r=rnd(ivec2(i,4),ivec2(97),31), s=rnd(ivec2(i,6),ivec2(97),32);
    vec2 o=fract(q-r.xy+.5)-.5;
    float l=mix(.06,.3,s.x), t=clamp(o.x/l*.5+.5,0.,1.), w=.0035*(.4+s.y)*max(4.*t*(1.-t),0.)*step(abs(o.x),l);
    split=max(split,(1.-smoothstep(w*.5,w+.002,abs(o.y+.012*(hills(vec2(p.x,r.z),ivec2(13,3),80+i)-.5))*z.y))*step(.0004,w));
  }
  vec4 dirt=cells(p,ivec2(40,16),9);
  float speck=step(.93,dirt.w)*(1.-smoothstep(.1,.26,dirt.x));
  return vec3(.004*(a-.5)+.0024*(b-.5)+.0012*(c-.5)-.007*split,.5+.3*(a-.5)+.24*(b-.5)+.12*(c-.5)-.42*split-.24*speck,-1.);`,

  bark: `
  // Scales as a spruce has them, longer than wide, thin, one over the other: each is loose at its lower end. Between them it goes down to the red.
  vec2 w=vec2(rough(p,ivec2(9,6),3),rough(p,ivec2(9,6),8))-.5, to, t2;
  vec4 big=cells(p+vec2(.05,.035)*w,ivec2(7,10),21,to), small=cells(p+vec2(.05,.03)*w+.013,ivec2(13,21),33,t2);
  float ga=smoothstep(.015,.11,big.y+.2*w.x), gb=smoothstep(.0,.07,small.y+.14*w.y);
  float loose=smoothstep(-.5,.5,to.x), loose2=smoothstep(-.5,.5,t2.x);
  float fine=rough(p,ivec2(21,44),14)-.5, flake=hills(p+.03*w,ivec2(14,90),15)-.5, layer_=hills(p+.05*w,ivec2(26,34),16);
  float plates=floor(layer_*4.)/4.;
  float h=-.12+.1*ga*(.55+.45*big.z)+.05*(1.-loose)*ga+(.018*small.z+.026*(1.-loose2))*gb*ga+.03*plates*ga+.03*fine+.012*flake;
  float tone=.26+.2*ga+.1*(big.w-.5)*ga+.1*gb*ga+.1*(small.z-.5)*gb+.16*(plates-.4)*ga+.42*fine+.2*flake;
  return vec3(h,clamp(tone,.02,.98),-1.);`,

  rock: `
  // Broken long ago along its own planes, then rounded by the frost; and what the rain has washed out of it.
  vec2 w=vec2(rough(p,ivec2(4),3),rough(p,ivec2(4),8))-.5;
  vec3 a=facet(p+.05*w,3,12), b=facet(p+.04*w,8,7);
  float r1=rough(p,ivec2(5),19)-.5, r2=rough(p,ivec2(17),23)-.5, r3=rough(p,ivec2(51),29)-.5;
  float layers=hills(vec2(p.x,p.y+.12*w.x),ivec2(2,19),41)-.5;
  float seam=cells(p+.05*w,ivec2(2,3),61).y, crack=(1.-smoothstep(.006,.028,seam))*smoothstep(.42,.6,hills(p,ivec2(4),66));
  float pit=smoothstep(.62,.8,rough(p+.3,ivec2(26),71));
  float h=.16*a.x+.09*b.x+.16*r1+.07*r2+.03*r3+.05*layers-.1*crack-.02*pit;
  float tone=.5+.2*r1+.24*r2+.24*r3+.12*(a.z-.5)+.09*(b.z-.5)+.14*layers+.05*a.y-.32*crack-.1*pit;
  return vec3(h,tone,-1.);`,

  grit: `
  vec4 a=cells(p,ivec2(46),1), b=cells(p+.37,ivec2(19),31);
  float grain_=(1.-smoothstep(.1,.62,a.x))*a.z, big=step(.86,b.w)*(1.-smoothstep(.12,.42,b.x));
  float n=rough(p,ivec2(14),5)-.5, pore=smoothstep(.66,.8,rough(p,ivec2(33),7));
  return vec3(.004*grain_+.006*big+.012*n-.008*pore,.5+.34*(a.w-.5)*smoothstep(.06,.2,a.y)+.4*n+.3*big*(b.z-.5)-.3*pore,-1.);`,

  lichen: `
  // Discs that have grown outwards for a hundred years, into one another, each with a lobed rim.
  vec2 w=vec2(rough(p,ivec2(12),3),rough(p,ivec2(12),8))-.5;
  float most=0., who=0., crust=0.;
  for(int k=0;k<3;k++){
    int n=k==0?4:k==1?8:17;
    vec2 to;
    vec4 c=cells(p+float(k)*.21+.055*w/float(k+1),ivec2(n),60+k*7,to);
    float a=atan(to.y,to.x), lobes=.07*sin(a*(7.+floor(c.z*6.))+c.w*9.)+.05*sin(a*17.+c.z*20.);
    float r=.2+.5*c.w*c.w, d=c.x/r+lobes*.6;
    // How early it is there: the middle of a large one first.
    float early=clamp(1.-d*.5,0.,1.)*step(.35,c.z)*smoothstep(0.,.09,c.y);
    if(early>most){ most=early; who=fract(c.w*17.3+c.z*3.1); crust=smoothstep(.5,.55,early)*(.6+.4*cos(d*20.)); }
  }
  float bits_=rough(p,ivec2(60),15);
  return vec3(.012*crust*bits_+.004*bits_,clamp(most*(.82+.36*(bits_-.5)),0.,1.),who);`,

  wall: `
  // Six courses, none as high as the next, and in each so many stones, none as wide as the next. Nobody has cut them, only chosen.
  vec2 w=(vec2(rough(p,ivec2(9,6),3),rough(p,ivec2(9,6),8))-.5);
  float v=p.y+.012*sin(p.x*12.566+1.)+.03*w.y;
  v=fract(v);
  float at_[7]=float[7](0.,.17,.31,.5,.63,.83,1.);
  int row=0;
  for(int i=0;i<6;i++) if(v>=at_[i]) row=i;
  float lowest=at_[row], high_=at_[row+1]-lowest, up=(v-lowest)/high_;
  int many=row==0?6:row==1?8:row==2?5:row==3?9:row==4?6:7;
  float u=fract(p.x+.02*w.x+float(row)*.137)*float(many), c=floor(u);
  float left=rnd(ivec2(int(c),row),ivec2(many,97),5).x*.5-.25, right=rnd(ivec2(int(c)+1,row),ivec2(many,97),5).x*.5-.25;
  if(u-c<left){ c-=1.; right=left; left=rnd(ivec2(int(c),row),ivec2(many,97),5).x*.5-.25; }
  else if(u-c>1.+right){ c+=1.; left=right; right=rnd(ivec2(int(c)+1,row),ivec2(many,97),5).x*.5-.25; }
  float a0=c+left, a1=c+1.+right;
  vec3 r=rnd(ivec2(int(c),row),ivec2(many,97),17);
  // Metres to its middle, and half its size; its corners are round, each stone in its own way.
  vec2 half_=vec2((a1-a0)/float(many)*z.x,high_*z.y)*.5, o=vec2((u-(a0+a1)*.5)/float(many)*z.x,(up-.5)*high_*z.y);
  o.y+=(r.z-.5)*.24*o.x*.5;
  float gap_=.012+.022*r.x, round_=min(half_.x,half_.y)*(.24+.4*r.y);
  vec2 q=abs(o)-half_+gap_+round_;
  float d=-(length(max(q,0.))+min(max(q.x,q.y),0.)-round_)+.1*w.x+.05*w.y;
  float in_=clamp(d/.27,0.,1.), belly=1.-(1.-in_)*(1.-in_);
  float tilt_=(r.x-.5)*.16*o.x+(r.y-.5)*.2*o.y;
  float grain_=rough(p,ivec2(27,18),44)-.5, face_=facet(p+.02*w,11,9).x;
  float h=(.2*belly+tilt_*in_+.05*grain_*in_+.1*face_*in_)*smoothstep(-.03,.03,d)+.02*grain_;
  return vec3(h,.06+.88*fract(r.z*7.7+r.x*3.3),clamp(d/.5*.75+.25,0.,1.));`,

  flags: `
  vec2 w=vec2(rough(p,ivec2(12),3),rough(p,ivec2(12),8))-.5, to;
  vec4 c=cells(p+.018*w,ivec2(4),27,to);
  // Metres in from the edge.
  float d=c.y*6.-.1+.12*w.x;
  float in_=clamp(d/.5,0.,1.), belly=1.-(1.-in_)*(1.-in_)*(1.-in_);
  float wear_=hills(p+.02*w,ivec2(9),51)-.5;
  float h=.11*belly+.05*dot(to,vec2(cos(c.w*6.28),sin(c.w*6.28)))+.12*wear_*in_;
  return vec3(h,c.w,clamp(d/1.2*.75+.25,0.,1.));`,

  moss: `
  // Cushions, and out of each stand small stars.
  vec2 w=vec2(rough(p,ivec2(5),3),rough(p,ivec2(5),8))-.5, to, t2;
  vec4 a=cells(p+.06*w,ivec2(5),12,to), b=cells(p+.02*w,ivec2(23),13,t2), c=cells(p,ivec2(47),19);
  float dome_=sqrt(max(1.-a.x*a.x*1.1,0.));
  float an=atan(t2.y,t2.x), star=(1.-smoothstep(.05,.62,b.x))*(.55+.45*cos(an*6.+b.w*6.28));
  float tip_=1.-smoothstep(.0,.5,c.x);
  float h=.085*dome_*(.6+.4*a.z)+.035*star*(.5+.5*b.z)+.012*tip_;
  return vec3(h,.18+.28*dome_*(.7+.3*a.w)+.34*star+.2*tip_*c.w,-1.);`,

  soil: `
  // Trodden, dried, trodden again: crumbs, a few small stones that have come up, and hair cracks where it has dried.
  vec2 w=vec2(rough(p,ivec2(6),3),rough(p,ivec2(6),8))-.5, to;
  float lumps=rough(p,ivec2(5),11)-.5, crumbs=rough(p,ivec2(29),17)-.5;
  vec4 st=cells(p+.03*w,ivec2(11),39,to);
  float r=.1+.26*fract(st.w*9.1), has=step(.66,st.w), dome_=has*sqrt(max(1.-st.x*st.x/(r*r),0.));
  float moat=has*(1.-smoothstep(r,r+.16,st.x))*step(r,st.x);
  vec4 cr=cells(p+.05*w,ivec2(9),73);
  float crack=(1.-smoothstep(.008,.035,cr.y))*smoothstep(.5,.66,hills(p,ivec2(3),75));
  vec4 cb=cells(p,ivec2(37),81);
  float bit_=step(.8,cb.w)*(1.-smoothstep(.12,.4,cb.x));
  float h=.05*lumps+.025*crumbs+.055*dome_*(.6+.4*st.z)-.012*moat-.03*crack+.02*bit_*cb.z;
  // Above .8 it is a stone.
  float tone=.42+.26*lumps+.42*crumbs-.12*moat-.26*crack+.14*bit_*(cb.z-.4);
  return vec3(h,dome_>.05?.82+.17*st.z:clamp(tone,.04,.78),-1.);`,

  pebbles: `
  // Each an egg of its own, turned as it came to lie; the higher one covers the lower. Small ones first, large ones over them.
  float h=0., who=0.;
  for(int k=0;k<2;k++){
    ivec2 n=ivec2(k==0?22:9);
    vec2 q=p*vec2(n), f=fract(q);
    ivec2 c=ivec2(floor(q));
    for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){
      vec3 r=rnd(c+ivec2(i,j),n,14+k), s=rnd(c+ivec2(i,j),n,24+k);
      if(k==1&&s.z<.26) continue;
      vec2 o=f-vec2(i,j)-.5-.7*(r.xy-.5);
      float a=r.z*6.283185, big=k==0?mix(.5,.74,s.x):mix(.42,.7,s.x);
      o=vec2(cos(a)*o.x+sin(a)*o.y,cos(a)*o.y-sin(a)*o.x);
      // Not quite an egg either.
      o*=1.+.1*sin(atan(o.y,o.x)*3.+s.y*6.)/1.;
      float d=length(o*vec2(1.,1.2+.55*s.y))/big;
      float up=(k==0?.055:.135)*(.55+.45*s.z)*pow(max(1.-pow(d,2.4),0.),.55)+(k==1?.012:0.);
      if(d<1.&&up>h){ h=up; who=fract(s.x*7.3+r.z*3.1+float(k)*.37); }
    }
  }
  return vec3(h+.004*(rough(p,ivec2(60),51)-.5),.05+.9*who,-1.);`,

  patina: `
  float cloud_=rough(p,ivec2(4),3), fine=rough(p,ivec2(26),9);
  vec3 s=strokes(p,z.x,46,.1,.8,.6,3.,13);
  float scratch=soft(s.x,.0045)*taper(s.y);
  vec2 to;
  vec4 c=cells(p+.03*(cloud_-.5),ivec2(7),22,to), pits=cells(p,ivec2(38),25);
  float dent=1.-smoothstep(0.,.75,c.x), pit=step(.82,pits.w)*(1.-smoothstep(.1,.36,pits.x));
  return vec3(-.02*dent*c.z+.004*(fine-.5)-.0016*scratch-.006*pit,clamp(.5+.95*(cloud_-.5)+.6*(fine-.5),0.,1.),clamp(.5+.34*scratch-.45*pit+.3*(fine-.5),0.,1.));`,

  straw: `
  float most=-1., tone=0., h=0.;
  for(int i=0;i<64;i++){
    vec3 r=rnd(ivec2(i,3),ivec2(997),5), s=rnd(ivec2(i,7),ivec2(997),5);
    float a=(s.x-.5)*(i%4==0?2.6:.75), l=mix(.5,1.5,s.y);
    vec2 d=vec2(cos(a),sin(a)), o=(fract(p-r.xy+.5)-.5)*z;
    float t=dot(o,d);
    o-=d*clamp(t,-l,l);
    o+=vec2(-d.y,d.x)*.05*sin(t*2.+r.z*6.);
    float r_=.022+.02*s.z, x=length(o)/r_, on_=1.-smoothstep(.88,1.02,x);
    float top_=float(i)/64.*.075+.028*sqrt(max(1.-x*x,0.));
    if(on_>.3&&top_>h){ h=top_; tone=.3+.62*r.z-.2*x*x; }
  }
  return vec3(h,h>0.?tone:.04,-1.);`,

  hair: `
  float wave_=.05*(hills(p,ivec2(2,3),1)-.5)+.02*(hills(p,ivec2(5,6),2)-.5), y=p.y+wave_;
  // Locks, and in each its hairs, which come together at the tips.
  float lock_=y*13.+1.4*(hills(p,ivec2(4,7),5)-.5), n=floor(lock_), f=fract(lock_)-.5;
  vec3 r=rnd(ivec2(int(n),2),ivec2(13,97),7);
  float along_=fract(p.x*2.+r.x), hang=.5+.5*r.y, tip_=smoothstep(0.,.5,along_)*(1.-smoothstep(.82,1.,along_));
  float tuft=(1.-smoothstep(.1,.5,abs(f)*(.75+.5*along_)))*hang*tip_;
  float strand=hills(vec2(p.x,y+.012*f*tip_),ivec2(4,190),9), fine=hills(vec2(p.x,y),ivec2(9,330),11);
  return vec3(.026*tuft+.011*strand+.005*fine,.12+.34*tuft+.34*strand+.2*fine,-1.);`,

  veins: `
  vec2 w=vec2(hills(p,ivec2(7),3),hills(p,ivec2(7),4))-.5;
  vec4 a=cells(p+.02*w,ivec2(6),5), b=cells(p+.012*w,ivec2(19),6), c=cells(p,ivec2(52),7);
  float va=1.-smoothstep(.0,.07,a.y), vb=(1.-smoothstep(.0,.09,b.y))*.6, vc=(1.-smoothstep(0.,.14,c.y))*.3;
  float v=max(va,max(vb,vc));
  return vec3(-.016*va-.007*vb+.012*(1.-smoothstep(0.,.8,b.x))+.004*(1.-c.x),v,.35+.3*b.z+.2*(1.-smoothstep(0.,.8,b.x))+.15*c.z);`,
}

const FRAGMENT = `
in vec2 uv;
uniform int layer;
out vec4 color;
const vec3 KIND[${NAMES.length}]=vec3[${NAMES.length}](${NAMES.map((n) => `vec3(${TILES[n].slice(0, 3).map((v) => v.toFixed(4)).join()})`).join()});
const vec2 GOES[${NAMES.length}]=vec2[${NAMES.length}](${NAMES.map((n) => `vec2(${TILES[n].slice(3).map((v) => v.toFixed(4)).join()})`).join()});
${TOOLS}
${NAMES.map((n) => `vec3 ${n}_(vec2 p, vec2 z){ ${PAINTED[n]} }`).join('\n')}
vec3 stuff(vec2 p){
  vec2 z=KIND[layer].xy;
${NAMES.map((n, i) => `  if(layer==${i}) return ${n}_(p,z);`).join('\n')}
  return vec3(0.);
}
uniform float dot_; // one point of the tile
void main(){
  vec3 me=stuff(uv);
  vec2 slope=vec2(stuff(uv+vec2(dot_,0.)).x-stuff(uv-vec2(dot_,0.)).x,stuff(uv+vec2(0.,dot_)).x-stuff(uv-vec2(0.,dot_)).x)/(2.*dot_*KIND[layer].xy*KIND[layer].z);
  // The steepest are as steep as they can be, and none of them lies.
  slope/=max(1.,length(slope));
  vec2 g=GOES[layer];
  color=clamp(vec4(slope*.5+.5,me.y,me.z<0.?(me.x-g.x)/(g.y-g.x):me.z),0.,1.);
}`

/** Points on a side. All sixteen are 22 MB on the card, with the smaller copies. */
const SIDE = 512

/** Paints one tile after the other, a slice each. */
export function* tiles(gl: GL): Generator<void, WebGLTexture, void> {
  const t = gl.TEXTURE_2D_ARRAY, tex = gl.createTexture()!, frame = gl.createFramebuffer()!, program = pass(gl, FULL, FRAGMENT, ['ALPINE'])
  openTexture(gl, tex, t)
  gl.texStorage3D(t, Math.log2(SIDE) + 1, gl.RGBA8, SIDE, SIDE, NAMES.length)
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const slanted = gl.getExtension('EXT_texture_filter_anisotropic')
  if (slanted) gl.texParameterf(t, slanted.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(slanted.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  yield
  for (let i = 0; i < 600 && !program.ready(); i++) yield
  for (let i = 0; i < NAMES.length; i++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i)
    gl.viewport(0, 0, SIDE, SIDE)
    for (const what of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(what)
    whole(gl)
    program.use()
    program.int('layer', i)
    gl.uniform1f(program.at('dot_'), 1 / SIDE)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    yield
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteFramebuffer(frame)
  program.dispose()
  openTexture(gl, tex, t)
  gl.generateMipmap(t)
  return tex
}
