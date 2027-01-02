// What the things of the alp are made of, close to: a tile for each with the slope of its height in red and green, how light it is or which piece it is in blue, and how high it lies in alpha (so that moss knows where the
// joints are, and the sun what stands before it). The graphics card paints them once, and only where the alp is drawn.
import { compiled, FULL, openTexture, pass, whole, type GL } from '../gpu'
import { TOOLS } from '../relief'

/** Of each: metres it covers along and across, the steepest slope it can keep, and from which height to which it goes (m). All of `along` go into 72 (axes.ts, AGAIN) but that of `cut`. */
export const TILES = {
  /** A face of old timber: what the rain left standing of each year, long checks along it, a knot. Alpha is where it is silver. */
  beam: [24, 4.25, 1.32, 0, 0],
  /** Sawn, and planed by the weather. The same. */
  board: [18, 4.6, 0.78, 0, 0],
  /** The end of a tree: its heart is at (3.76, 4.02). Alpha is how far it is from there to the bark. */
  cut: [7.74, 7.74, 0.85, 0, 0],
  /** Fibres, seen from a hand's breadth. */
  fibre: [3.6, 0.73, 0.55, 0, 0],
  /** Long scales, deep between them. Alpha is where it is grey. */
  bark: [12, 7.57, 1.75, 0, 0],
  rock: [6, 6, 1.1, -0.3, 0.3],
  /** Grit and pores, for whatever is of stone or earth. */
  grit: [0.9, 0.9, 0.8, -0.012, 0.012],
  /** Lichen: blue says how much of it there has to be for this point to have some, alpha which one it is. */
  lichen: [4.5, 4.5, 0.3, 0, 1],
  /** Stones laid on one another; and flags laid beside one another. Blue is the number of the stone, alpha how far in from its edge. */
  wall: [9, 6, 1.6, 0, 1],
  flags: [24, 24, 0.4, 0, 1],
  moss: [2.4, 2.4, 1.5, 0, 0.16],
  soil: [4.5, 4.5, 1.1, -0.08, 0.12],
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

/** How many years lie within so many metres of the heart of a tree, for what was cut across it and for what was sawn along it: twelve in a metre, good years four times as wide as bad ones. */
export const YEARS = `float yearsOf(float r){ return 11.8*(r+.045*sin(r*7.3+.4)+.013*sin(r*19.+2.)); }`

/** Noise that comes out on the other side where it went in, for the three woods: quicker than TOOLS, and rougher. */
const BRUSHES = `
${YEARS}
vec4 seed4(vec4 keys){
  uvec4 h=uvec4(keys)*747796405u+2891336453u;
  h=((h>>((h>>28u)+4u))^h)*277803737u;
  return vec4((h>>22u)^h)*(1./4294967296.);
}

float hill(vec2 p, vec2 grid, int salt){
  vec2 q=p*grid, u=fract(q), a=mod(floor(q),grid);
  vec2 b=a+1.-grid*step(grid,a+1.);
  vec4 h=seed4(vec4(a.x,b.x,a.x,b.x)+vec4(a.yy,b.yy)*512.+float(salt)*262144.);
  u=u*u*(3.-2.*u);
  return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y)-.5;
}
float hill(vec2 p, float n, int salt){ return hill(p,vec2(n),salt); }
float crags(vec2 p, vec2 n, int salt){
  return hill(p,n,salt)+.52*hill(p,n*2.,salt+1)+.28*hill(p,n*4.,salt+2)+.15*hill(p,n*8.,salt+3);
}
float crags(vec2 p, float n, int salt){ return crags(p,vec2(n),salt); }
float hair(float d, float w){ return 1.-smoothstep(0.,w,abs(d)); }
float band(float d, float w){ return hair(fract(d+.5)-.5,w); }

// Distance to the seed, distance to the seam, two properties of this piece.
vec4 chips(vec2 p, vec2 grid, int salt, out vec2 delta){
  vec2 q=p*grid, a=floor(q), f=fract(q);
  vec2 who=vec2(0.);
  float first=8., next=8.;
  delta=vec2(0.);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 v=vec2(i,j), key=mod(a+v,grid);
    vec4 r=seed4(key.x+key.y*512.+262144.*vec4(salt,salt+1,salt+2,salt+3));
    vec2 o=f-v-.09-.82*r.xy;
    float d=dot(o,o);
    next=min(next,max(first,d));
    if(d<first){ first=d; delta=o; who=r.zw; }
  }
  vec2 near_=sqrt(max(vec2(first,next),0.));
  return vec4(near_.x,.5*(near_.y-near_.x),who);
}
vec4 chips(vec2 p, vec2 grid, int salt){
  vec2 delta;
  return chips(p,grid,salt,delta);
}
`

/** Each says how high a point lies (m), what goes into blue, and what goes into alpha where that is not its height (less than nothing: its height). `z`: metres of the tile. */
const PAINTED: Record<Tile, string> = {
  beam: `
  // (Its years and its knots are no affair of the tile: they came back with it, on every board the same two. look.ts.)
  float bend=crags(p,vec2(4,5),1), splinter=hill(p,vec2(91,253),6);
  float y=p.y+.024*bend+.028*hill(p,vec2(3,2),31);
  vec2 q=vec2(p.x,y);
  float torn=hill(q,vec2(8,15),43);
  float tooth=hill(q,vec2(143,277),44);
  float wood=crags(q,vec2(2,23),12);
  float fibre=hill(q,vec2(9,209),17), soft=hill(q,vec2(12,58),15);
  // Tapering frost checks.
  float split=hill(q,vec2(3,48),20)+.23*wood+.062*soft;
  float depth=hill(q,vec2(5,13),21)+.6*soft;
  float fissure=smoothstep(.36,.52,split+.039*splinter);
  float lip=hair(split-.342,.064);
  float check=fissure*smoothstep(-.3,.12,depth);
  float i=floor(y*14.);
  vec4 cut=seed4(mod(i,14.)+vec4(87.,68.,44.,11.));
  float s_=fract(p.x-cut.x+.5)-.5;
  float l=.086+.247*cut.y;
  float d1=fract(y*14.)-.21-.58*cut.z+.071*torn+.076*soft+.042*splinter;
  float width=(hair(s_,l)*(.03+.103*cut.w)+.022)*(.89+.51*torn+.42*tooth+.47*soft);
  float reach=1.-smoothstep(l*.58,l,abs(s_));
  float cut_=hair(d1,width)*reach*smoothstep(-.18,.19,cut.y+.31*torn-.145);
  float branch=hair(d1-.12+.48*s_+.15*wood,.054)*reach*smoothstep(-.17,.21,torn+.28*tooth);
  check=max(check,max(cut_,branch));
  lip+=hair(abs(d1)-width,.057)*reach;
  float chip=smoothstep(.21,.56,wood-.33*soft)*smoothstep(-.18,.33,fibre+.39*splinter);
  float hewn=hill(p,vec2(17,5),22);
  float h=.087*hewn+.027*wood+.011*fibre-.064*check-.026*chip+.005*tooth;
  float tint=.528+.134*wood+.091*fibre+.071*soft+.044*lip-.41*check-.163*chip;
  tint+=.138*tooth+.079*torn+.093*hewn;
  float mask=.48+.54*hill(q,vec2(4,17),28)+.24*wood+.21*fibre-.39*check+.4*torn;
  return vec3(h,tint,mask);`,

  board: `
  float bend=crags(p,vec2(4,3),35);
  float y=p.y+.029*bend;
  vec2 q=vec2(p.x,y);
  float fine=hill(q,vec2(24,317),42), stripe=crags(q,vec2(2,19),1);
  float split=smoothstep(.426,.55,hill(q,vec2(3,89),17)+.22*stripe+.1*fine);
  float saw=band(p.x*185.+p.y*3.+.25*bend+.26*stripe,.29)*smoothstep(-.14,.31,hill(p,vec2(14,4),30));
  float streak=hill(q,vec2(5,86),16);
  float h=.013*stripe+.0036*fine-.023*split-.0015*saw;
  float l=.515+.132*stripe+.123*fine+.103*streak-.32*split-.048*saw;
  return vec3(h,l,.48+.56*stripe+.4*hill(q,vec2(5,15),9));`,

  cut: `
  vec2 q=p-vec2(.486,.519);
  float grain=hill(p,443.,14), knot=crags(p,5.,12);
  vec2 v=q*vec2(1.044,.972);
  float d=length(v);
  float radius=d*(1.+.064*knot)+.006*hill(p,6.,22)+.0042*hill(p,26.,18);
  float age=yearsOf(radius*z.x)+.042*grain;
  // Each year begins light and ends dark, and then at once the next one.
  float year=fract(age), wood=smoothstep(.3,.86,year)*(1.-smoothstep(.93,1.,year))*(.72+.4*sin(floor(age)*2.4)), early=hair(year-.14,.3);
  float rays=hill(v/max(.001,d)*.29,142.,12);
  float saw=band(p.y*156.+p.x*28.+3.*dot(q,q)+.29*knot,.235);
  float split=0.;
  float bend=hill(p,24.,7)+.6*hill(p,71.,8)+.3*grain;
  for(int i=0;i<9;i++){
    float k=float(i), a=k*2.42+1.79+.183*cos(4.7*k);
    vec2 u=vec2(cos(a),sin(a));
    // It looks for its way towards the heart: from year to year it gives a little to one side, and no two of them run alike. (Drawn with a ruler it had been the slot of a screw: an art director, 2027-01-02.)
    float x=dot(q,u), y=dot(q,vec2(-u.y,u.x))+.011*knot+.013*bend+.03*hill(vec2(x*.9+k*.19,k*.11),9.,41)+.004*(fract(age*.5+k*.3)-.5);
    float start=i<3?.011:fract(k*.733)*.24+.114;
    float end=i<3?.16+.095*k:.58;
    float reach=smoothstep(start,start+.052,x)*(1.-smoothstep(end-.06,end,x));
    float j=hair(y+.14*(x-.14)+.004*knot,.0026)*hair(x-.17,.084);
    split=max(split,j*reach);
    float width=i<3?.002+.003*hair(x,.23):.001+.004*smoothstep(start,end,x);
    width*=1.+.62*knot+.48*bend;
    split=max(split,hair(y,width+.0011)*reach);
    // And where the wood is harder on one side it forks, and one of the two soon ends.
    float fork=start+.3*(end-start), on_=x-fork, side=fract(k*.618)>.5?1.:-1.;
    split=max(split,.85*hair(y+side*.42*on_+.01*bend,width*.55+.0009)*smoothstep(0.,.008,on_)*(1.-smoothstep(.05,.1,on_)));
  }
  float pith=hair(d,.022);
  float heart=smoothstep(.19,.41,radius+.044*knot)+.17*knot;
  float light=.509-.151*wood+.04*early+.115*grain+.067*rays-.042*saw+.105*knot-.47*split-.21*pith;
  return vec3(.0046*wood-.028*split+.0022*grain-.0019*saw+.0026*rays,light,heart);`,

  fibre: `
  float bend=hill(p,vec2(5,6),8)+.29*hill(p,vec2(11,23),4);
  vec2 q=vec2(p.x,p.y+.012*bend);
  float w=hill(q,vec2(9,104),1), hard=hill(q,vec2(39,250),3);
  float fuzz=hill(q,vec2(149,377),6);
  float tear=smoothstep(.25,.52,hard+.4*fuzz)*smoothstep(-.1,.33,w);
  vec2 o;
  vec4 pits=chips(q,vec2(33,77),7,o);
  float pore=hair(length(o*vec2(.81,1.3)),.23)*step(.74,pits.w);
  float nick=hair(w+.35*hard,.06)*smoothstep(.12,.42,hill(q,vec2(19,42),9));
  float h=.0024*w+.0013*hard+.00088*fuzz-.0033*tear-.0026*pore-.0015*nick;
  return vec3(h,.51+.14*w+.177*hard+.2*fuzz-.12*tear-.3*pore-.12*nick,.5+.55*w+.3*hard+.2*bend);`,

  bark: `
  vec2 w=vec2(crags(p,vec2(6,18),2),crags(p,vec2(4,14),7));
  float grit=hill(p,279.,13), tooth=hill(p,vec2(63,158),18);
  vec2 q=p+w*vec2(.031,.016)+.0026*tooth+.0017*grit;
  vec2 o;
  vec4 plate=chips(q,vec2(7,23),19,o);
  vec4 layer=chips(q-.011*w.yx,vec2(17,39),23);
  float wall=plate.y+.04*grit;
  float groove=1.-smoothstep(.012,.097,wall);
  float mouth=hair(wall,.17);
  float lip=hair(wall-.137,.063)*smoothstep(-.28,.26,o.x);
  float split=hair(layer.y,.089)*smoothstep(.06,.48,layer.w);
  float under=hair(layer.y-.096,.094)*smoothstep(-.3,.32,tooth+.45*w.x);
  float scale=hair(plate.x,.72);
  float resin=hair(layer.y-.03,.037)*smoothstep(.12,.46,layer.w-.37*scale);
  float long_=crags(q,vec2(3,27),30);
  float h=.046*long_+.066*scale-.095*groove-.036*split+.022*lip+.012*under+.026*tooth+.011*grit;
  float l=.54+.21*(plate.z-.5)+.17*(layer.z-.5)+.156*long_+.108*tooth+.095*grit;
  l+=.095*lip+.074*under-.21*groove-.094*mouth-.145*split+.061*scale+.072*resin;
  return vec3(h,l,.37+.58*w.y+.22*long_+.18*grit+.22*mouth);`,

  rock: `
  // Broken long ago along its own planes, then rounded by the frost; and what the rain has washed out of it.
  vec2 w=vec2(rough(p,ivec2(4),3),rough(p,ivec2(4),8))-.5;
  vec3 a=facet(p+.05*w,3,12), b=facet(p+.04*w,8,7);
  float r1=rough(p,ivec2(5),19)-.5, r2=rough(p,ivec2(17),23)-.5, r3=rough(p,ivec2(51),29)-.5;
  float layers=hills(vec2(p.x,p.y+.12*w.x),ivec2(2,19),41)-.5;
  // A few hair cracks that wander and run out. (Along the seams of large cells they had corners, as no crack in a stone has.)
  vec3 line=strokes(p+.11*w+.02*(rough(p,ivec2(19),62)-.5),z.x,7,.5,1.5,.7,2.2,61);
  float crack=soft(line.x,.006+.03*taper(line.y)*line.z)*smoothstep(0.,.25,min(line.y,1.-line.y));
  float pit=smoothstep(.62,.8,rough(p+.3,ivec2(26),71));
  float h=.16*a.x+.09*b.x+.16*r1+.07*r2+.03*r3+.05*layers-.06*crack-.02*pit;
  float tone=.5+.2*r1+.24*r2+.24*r3+.12*(a.z-.5)+.09*(b.z-.5)+.14*layers+.05*a.y-.26*crack-.1*pit;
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
  // Where the tile begins again it is straight: there one may lay it on from somewhere else (look.ts).
  float v=fract(p.y+(.012*sin(p.x*12.566+1.)+.03*w.y)*smoothstep(0.,.07,min(p.y,1.-p.y)));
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
  // Cushions, deep between them; and out of each stand stars, none as large as the next, some still closed, and over them the brown stalks of its fruit.
  vec2 w=vec2(rough(p,ivec2(5),3),rough(p,ivec2(5),8))-.5, to, t2, t3;
  vec4 a=cells(p+.09*w,ivec2(4,5),12,to), b=cells(p+.03*w,ivec2(27),13,t2), c=cells(p+.02*w+.31,ivec2(41),19,t3);
  float dome_=sqrt(max(1.-a.x*a.x*1.15,0.))*smoothstep(0.,.3,a.y+.13);
  float an=atan(t2.y,t2.x), am_=atan(t3.y,t3.x), wide_=.34+.36*b.z, open_=.25+.75*b.w;
  float star=(1.-smoothstep(wide_*.1,wide_,b.x))*mix(1.,.5+.5*cos(an*(5.+floor(b.z*3.))+b.w*6.28),open_*.8);
  float small=(1.-smoothstep(.04,.2+.36*c.z,c.x))*mix(1.,.5+.5*cos(am_*5.+c.w*6.28),.7)*step(.25,c.w);
  float fuzz=rough(p,ivec2(70),23);
  float h=.1*dome_*(.55+.45*a.z)+.036*max(star*(.4+.6*b.z),small*.8)+.014*fuzz;
  return vec3(h,.08+.3*dome_*(.6+.4*a.w)+.34*max(star*(.55+.45*b.w),small*.75)+.26*(fuzz-.35),-1.);`,

  soil: `
  // Trodden, dried, trodden again: crumbs, a few small stones that have come up, and hair cracks where it has dried.
  vec2 w=vec2(rough(p,ivec2(6),3),rough(p,ivec2(6),8))-.5, to;
  float lumps=rough(p,ivec2(5),11)-.5, crumbs=rough(p,ivec2(29),17)-.5;
  vec4 st=cells(p+.03*w,ivec2(11),39,to);
  // None is round, none as large as the next, and each leans: what sticks out of the ground is a corner of it. None is wider than a thumb: as broad as a hand each was a pale disc on the way (alp/places/alp/lying.ts has the stones).
  float way_=atan(to.y,to.x), k_=fract(st.w*9.1);
  float r=(.06+.1*k_*k_)*(1.+.24*sin(way_*2.+st.w*40.)+.07*sin(way_*3.+st.z*30.)+.05*sin(way_*5.+st.z*50.)), has=step(.7,st.w), x_=st.x/r;
  float dome_=has*pow(max(1.-x_*x_,0.),.42)*(.72+.28*dot(to/max(st.x,1e-3),vec2(cos(st.z*20.),sin(st.z*20.)))*min(x_,1.));
  float moat=has*(1.-smoothstep(r,r+.05,st.x))*step(r,st.x);
  // It has broken twice: into plates a step across, and some of those once more, finer, up to the first cracks and no further. (All of one size it was the coat of a giraffe: an art director, 2027-01-01.)
  vec4 cr=cells(p+.1*w,ivec2(5),73), c2=cells(p+.13*w+.3,ivec2(11,16),77);
  // (Where it is less dry they are narrower, and so they run out and do not break off.)
  float dried=smoothstep(.4,.68,hills(p,ivec2(3),75)+.1*(rough(p,ivec2(7),79)-.5));
  float crack=max((1.-smoothstep(0.,.004+(.01+.016*cr.w)*dried,cr.y))*smoothstep(0.,.35,dried),.6*(1.-smoothstep(0.,.006+.04*dried*c2.w,c2.y))*step(.56,cr.z)*smoothstep(.25,.8,dried));
  vec4 cb=cells(p,ivec2(37),81);
  float bit_=step(.8,cb.w)*(1.-smoothstep(.12,.4,cb.x));
  float h=.05*lumps+.025*crumbs+.05*dome_*(.45+.55*k_)-.006*moat-.03*crack+.02*bit_*cb.z;
  // Above .8 it is a stone.
  float tone=.42+.26*lumps+.42*crumbs-.05*moat-.26*crack+.14*bit_*(cb.z-.4);
  return vec3(h,dome_>.05?.82+.17*st.z:clamp(tone,.04,.78),-1.);`,

  pebbles: `
  // Each an egg of its own, turned as it came to lie; the higher one covers the lower. Grit first, then pebbles, and a few large ones over them, with sand between: of one size and side by side they had been the scales of a fish (an art director, 2027-01-01).
  float h=0., who=0.;
  for(int k=0;k<3;k++){
    ivec2 n=ivec2(k==0?25:k==1?13:6);
    vec2 q=p*vec2(n), f=fract(q);
    ivec2 c=ivec2(floor(q));
    for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){
      vec3 r=rnd(c+ivec2(i,j),n,14+k), s=rnd(c+ivec2(i,j),n,24+k);
      if(s.z<(k==0?.2:k==1?.5:.58)) continue;
      vec2 o=f-vec2(i,j)-.5-.7*(r.xy-.5);
      float a=r.z*6.283185, big=k==0?mix(.4,.7,s.x):mix(.26,.66,s.x);
      o=vec2(cos(a)*o.x+sin(a)*o.y,cos(a)*o.y-sin(a)*o.x);
      // Not quite an egg either.
      o*=1.+.1*sin(atan(o.y,o.x)*3.+s.y*6.)/1.;
      float d=length(o*vec2(1.,1.2+.55*s.y))/big;
      float up=(k==0?.045:k==1?.085:.135)*(.55+.45*s.z)*(.6+.4*s.x)*pow(max(1.-pow(d,2.4),0.),.55)+(k>0?.012:0.);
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
  float dent=1.-smoothstep(0.,.75,c.x), pit=step(.94,pits.w)*(1.-smoothstep(.06,.3,pits.x))*smoothstep(.5,.62,rough(p,ivec2(5),31));
  return vec3(-.02*dent*c.z+.004*(fine-.5)-.0016*scratch-.006*pit,clamp(.5+.95*(cloud_-.5)+.6*(fine-.5),0.,1.),clamp(.5+.34*scratch-.45*pit+.3*(fine-.5),0.,1.));`,

  straw: `
  float tone=0., h=0.;
  for(int i=0;i<150;i++){
    vec3 r=rnd(ivec2(i,3),ivec2(997),5), s=rnd(ivec2(i,7),ivec2(997),5);
    float a=(s.x-.5)*(i%7==0?1.9:.36), l=mix(.6,1.5,s.y);
    vec2 d=vec2(cos(a),sin(a)), o=(fract(p-r.xy+.5)-.5)*z;
    float t=dot(o,d);
    o-=d*clamp(t,-l,l);
    o+=vec2(-d.y,d.x)*.03*sin(t*2.+r.z*6.);
    float r_=.016+.022*s.z, x=length(o)/r_, on_=1.-smoothstep(.88,1.02,x);
    float top_=.012+float(i)/150.*.07+.026*sqrt(max(1.-x*x,0.));
    // A knee here and there, and each is lighter along its middle.
    float knee=1.-smoothstep(.0,.03,abs(fract(t*.8+r.z)-.5));
    if(on_>.3&&top_>h){ h=top_; tone=.34+.6*r.z-.22*x*x-.16*knee; }
  }
  return vec3(h,h>0.?tone:.05,-1.);`,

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
${BRUSHES}
${NAMES.map((n) => `vec3 ${n}_(vec2 p, vec2 z){ ${PAINTED[n]} }`).join('\n')}
vec3 stuff(vec2 p){
  vec2 z=KIND[layer].xy;
${NAMES.map((n, i) => `  if(layer==${i}) return ${n}_(p,z);`).join('\n')}
  return vec3(0.);
}
uniform float dot_; // one point of the tile
// This point and the four beside it. That there are five of them the compiler is not told: written out five times, with every tile in each, this was a third of all it had to do for somebody who comes for the first time (2027-01-02).
uniform int five;
void main(){
  vec3 me=vec3(0.);
  float high[5];
  for(int i=0;i<five;i++){
    vec3 s=stuff(uv+dot_*vec2(i==1?1.:i==2?-1.:0.,i==3?1.:i==4?-1.:0.));
    if(i==0) me=s;
    high[i]=s.x;
  }
  vec2 slope=vec2(high[1]-high[2],high[3]-high[4])/(2.*dot_*KIND[layer].xy*KIND[layer].z);
  // The steepest are as steep as they can be, and none of them lies.
  slope/=max(1.,length(slope));
  vec2 g=GOES[layer];
  // Without a height of its own (from 0 to 0) it is always a mask, also where that dips below nothing: pale patches on every log (2026-12-31).
  color=clamp(vec4(slope*.5+.5,me.y,me.z<0.&&g.y>g.x?(me.x-g.x)/(g.y-g.x):me.z),0.,1.);
}`

/** Points on a side. All seventeen are 24 MB on the card, with the smaller copies. */
const SIDE = 512

/** Paints one tile after the other, a slice each. */
export function* tiles(gl: GL): Generator<unknown, WebGLTexture, void> {
  const t = gl.TEXTURE_2D_ARRAY, tex = gl.createTexture()!, frame = gl.createFramebuffer()!, program = pass(gl, FULL, FRAGMENT, ['ALPINE'])
  openTexture(gl, tex, t)
  gl.texStorage3D(t, Math.log2(SIDE) + 1, gl.RGBA8, SIDE, SIDE, NAMES.length)
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const slanted = gl.getExtension('EXT_texture_filter_anisotropic')
  if (slanted) gl.texParameterf(t, slanted.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(slanted.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  yield
  yield* compiled(gl)
  for (let i = 0; i < NAMES.length; i++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i)
    gl.viewport(0, 0, SIDE, SIDE)
    for (const what of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(what)
    whole(gl)
    program.use()
    program.int('layer', i)
    program.int('five', 5)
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
