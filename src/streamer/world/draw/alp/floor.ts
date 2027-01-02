// The ground of the alp (soil.ts, under AS_ALP): trodden earth with grit and small stones in it, gravel by the brook, rock that comes through the turf, flags with moss between them. The grass is somebody else's.
// It is all laid on from above, in metres of the map, and rock also from the side.
import { RILL } from '../../alp/places/rocks/plan'
import { ALPINE_TILES } from './look'

/** Flagstones with moss between them, for a path that is a `road`. There is none on the alp (2027-01-01), and as long as that is so nobody waits for them to be compiled: they are switched off. Whoever lays one puts `true` here, and `road` into what land.ts knows. */
const FLAGS = false as boolean
/**
 * The light on trodden earth where no sun gets to, for the ground (land.ts) and the floor of the wood (grove/ground.ts). Two art directors, 2027-01-02: "shade lies on earth, not on tar"; at every hour the way had been blue-black there, a quarter of the picture, and had no grain. Asks for COMMON.
 */
/** Three patches of the last light on the way into the wood, one to two wheels wide, ahead of whoever comes in from the meadow: where, x and z, and how far they go. (A beam in the air has each of `SHAFTS`, places/wood/plan.ts; these have none.) */
const GLINTS = [[-172.5, -167.6, 1.9], [-180.2, -165, 2.7], [-188.4, -162.4, 2]] as const
export const EARTH_SHADE = `
/** \`even\`: how the ground lies, \`n\`: with its crumbs; \`r\`: what stands round it; \`brown\`: how much of it is earth and no stone; \`open_\`: how much it lies open, 1 a way, 0 between blades, where it has to stay as dark as their feet are, and more than 1 what is dark itself. */
vec3 earthLight(vec3 even, vec3 n, vec4 r, float brown, float open_){
  vec3 sky=dome(n)*r.a+r.rgb;
  // (The moon has a light of its own, and by that nobody sees a colour: lamps.ts.)
  float day=1.-moonlight, b=max(bright(sky),1e-4);
  // A good part of what gets down there has come off other earth, in the colour of the hour.
  sky=mix(sky,b*mix(vec3(1.),glow/max(bright(glow),1e-4),.85),.38*brown*day);
  // An eye that looks into a shade gets used to it: below this it is no longer as dark as it is.
  sky*=mix(1.,max(1.,mix(1.,(.38+.12*bright(glow))*max(open_,1.)/(film.x*b),.8)),day*min(open_,1.));
  // And the sky is brightest round the sun: so each crumb and the lip of each crack has a light side and a dark one there too.
  return sky*(1.+1.5*clamp(dot(n-even,normalize(vec3(key.x,.3,key.z))),-.5,.7));
}
/** What the sun does beside that: a narrow warm edge where its light ends, and in the red of the evening the last of it on the way into the wood. */
vec3 lastLight(vec2 p, float sun){
  vec3 edge_=glow*vec3(.62,.27,.05)*sun*(1.-sun)*(1.-moonlight);
  float late=smoothstep(.02,.1,discNight.w)*(1.-moonlight);
  vec2 d=p-vec2(${GLINTS[1][0].toFixed(1)},${GLINTS[1][1].toFixed(1)});
  if(late<=0.||dot(d,d)>196.) return edge_;
  const vec3 at[${GLINTS.length}]=vec3[${GLINTS.length}](${GLINTS.map(([x, z, r]) => `vec3(${x.toFixed(1)},${z.toFixed(1)},${r.toFixed(1)})`).join()});
  float torn=blots(p/5.3).g*.6+blots(p/1.9+.3).b*.4, much=0.;
  for(int i=0;i<${GLINTS.length};i++) much=max(much,1.-smoothstep(.55,1.05,length((p-at[i].xy)*vec2(.62,1.))/at[i].z+(torn-.5)*1.1));
  return edge_+vec3(1.5,.72,.3)*much*late;
}
`
/** Which floor is what (solid/floors.ts): dirt and mud are earth, stone is rock or, where its tint is warm, gravel; sand too is gravel; road is laid with flags. */
export const ALPINE_FLOOR = `
${ALPINE_TILES}
${EARTH_SHADE}
/** The water that runs down the path from the old snow (places/rocks/plan.ts): metres to the middle of it, and how far down it that is, 0 to 1. */
vec2 rilled(vec2 p){
  const vec2 at[${RILL.length}]=vec2[${RILL.length}](${RILL.map(([x, z]) => `vec2(${x.toFixed(1)},${z.toFixed(1)})`).join()});
  p+=vec2(.4*sin(p.y*1.31+.6)+.13*sin(p.y*3.7+p.x*1.1),.4*sin(p.x*1.13)+.13*sin(p.x*3.3-p.y*.9));
  vec2 best=vec2(99.,0.);
  for(int i=0;i<${RILL.length - 1};i++){
    vec2 a=at[i], b=at[i+1]-a;
    float t=clamp(dot(p-a,b)/dot(b,b),0.,1.), d=length(p-a-b*t);
    if(d<best.x) best=vec2(d,(float(i)+t)/${RILL.length - 1}.);
  }
  return best;
}
/**
 * \`id\` is the floor, \`q\` where on the map; \`edge\` metres to the next floor, \`inset\` metres inside of a path, \`rim\` how much of a path's side it is, \`overWater\` metres over the brook beside it (alp/paths.ts), \`hollow_\` how much of a hollow it is. Out come its paint, which way it looks, how it takes the light, how open it is to sky and sun, and how much water stands on it.
 */
void alpineFloor(float id, vec2 q, vec3 p, vec3 way, float far, float edge, float inset, float rim, float overWater, float hollow_, vec3 big, vec3 mid, inout vec3 n, inout vec3 c, inout vec4 how, inout float open_, inout float beam_, out float water_){
  water_=0.;
  vec3 N0=n, px=dFdx(p), py=dFdy(p);
  vec2 qx=dFdx(q), qy=dFdy(q), sunq=key.xz/max(key.y,.1);
  float near_=1.-smoothstep(10.,26.,far), warm=(c.r-c.b)/max(c.r,.01);
  vec3 small_=blots(q/2.7);
  bool gravel_=id==3.||id==15.||(id==6.&&warm>.13), rock_=id==6.&&!gravel_;
  // Rock from its side where it is steep, its grain too: laid on from above that was drawn out down every drop, in threads.
  bool upright_=rock_&&N0.y<.68;
  vec2 w=!rock_?q:abs(N0.x)>abs(N0.z)?vec2(q.y,-p.y):vec2(q.x+31.7,-p.y), wx=dFdx(w), wy=dFdy(w);
  vec4 f=alps(T_GRIT,upright_?w:q,upright_?wx:qx,upright_?wy:qy,1.);
  // What throws a shadow on itself: which tile, how large it is drawn and how deep it is, how much of that shows and from how far.
  int rough_tile=T_SOIL; vec4 rough_at; float large_=1., deep_=.2, shadowy, seen_=30.;
  float fine=(f.b-.5)*near_;
  if(rock_){
    // From above, and on its sides from the side: whichever stands out further there.
    vec4 t=alps(T_ROCK,q,qx,qy,1.3), v=alps(T_ROCK,w,wx,wy,1.3);
    float k_=smoothstep(-.1,.1,(1.-smoothstep(.5,.86,N0.y))-.5+(v.a-t.a)*.8);
    n=normalize(mix(tilted(n,leans(t,T_ROCK)+leans(f,T_GRIT)*.8*near_,qx,qy,px,py),tilted(n,leans(v,T_ROCK),wx,wy,px,py),k_));
    t=mix(t,v,k_);
    // Seven times as large once more: shelves and shades, so that no cliff is a wallpaper.
    // (Whichever of the two it is, asked once: written out for both it stood in the program twice.)
    bool from_above=k_<.5;
    if(from_above){ w=q; wx=qx; wy=qy; }
    vec2 by=vec2(.55,1.);
    vec4 g=alps(T_ROCK,from_above?w.yx:w*by+big.rg*3.,from_above?wx.yx:wx*by,from_above?wy.yx:wy*by,7.3);
    vec2 leans_=leans(g,T_ROCK)*.7;
    n=tilted(n,from_above?leans_.yx:leans_,wx,wy,px,py);
    // Right before the lens it lies over itself once more, four times as fine: its grain, its cracks, the small broken edges. There it had been a pale sheet with spots on it (an art director, 2027-01-02). At the best quality only.
    float close_=film.y>1.5?1.-smoothstep(4.5,11.,far):0.;
    vec4 s_=vec4(.5);
    if(close_>0.){
      s_=alps(T_ROCK,w.yx+7.3,wx.yx,wy.yx,.36);
      n=tilted(n,leans(s_,T_ROCK).yx*.9*close_,wx,wy,px,py);
      t.b+=close_*.9*(s_.b-.5);
      open_*=mix(1.,mix(.5,1.,smoothstep(.08,.46,s_.a)),close_);
    }
    vec4 l=alps(T_LICHEN,w,wx,wy,2.);
    c*=mix(vec3(1.1,1.,.86),vec3(.9,.96,1.04),big.r)*mix(.55,1.4,smoothstep(.14,.86,t.b*.6+g.b*.4+.3*(g.b-.5)))*(1.+.9*fine);
    // (And no lighter there than stone is: what is pale burns out in the sun, and then there is nothing on it.)
    c*=mix(1.,mix(.56,1.,smoothstep(.3,.66,s_.b*.62+mid.b*.38))*mix(1.,.7,smoothstep(.3,.62,bright(c))),close_);
    float r_=0.;
    c=lichened(c,l,.56*smoothstep(.44,.7,big.g*.5+mid.g*.5),.1,r_);
    float moss_=smoothstep(.45,.75,((1.-t.a)*.4+(1.-g.a)*.35)*(1.-.4*k_)+.7*(mid.g-.5)+.5*max(1.-max(edge,0.)*1.5,0.)+.5*(big.b-.5));
    vec4 m=alps(T_MOSS,w,wx,wy,1.);
    c=mix(c,mix(vec3(.1,.15,.04),vec3(.45,.52,.15),smoothstep(.12,.8,m.b)),moss_*.92);
    open_*=mix(.45,1.,smoothstep(.1,.5,t.a));
    how=vec4(.09*(1.-moss_),11.,.1+.5*moss_,.4*moss_);
    rough_tile=T_ROCK; rough_at=t; large_=1.3; deep_=.7; shadowy=1.-k_; seen_=34.;
  }else if(gravel_){
    // Pebbles the brook has brought: grey, white, rust, green. What lies in the water's reach is dark and shines.
    // On a bank it comes from the side: laid on from above each was drawn out down the slope, and all of them were scales (an art director, 2027-01-01).
    if(N0.y<.84+.12*(small_.r-.5)){
      bool along=abs(N0.x)>abs(N0.z);
      w=along?vec2(q.y,-p.y*1.25):vec2(q.x+31.7,-p.y*1.25); wx=along?vec2(qx.y,-px.y*1.25):vec2(qx.x,-px.y*1.25); wy=along?vec2(qy.y,-py.y*1.25):vec2(qy.x,-py.y*1.25);
    }
    vec4 t=alps(T_PEBBLES,w,wx,wy,1.);
    vec3 who=whoIs(vec2(floor(t.b*97.+.5),floor(w.x/3.)+5.*floor(w.y/3.)));
    vec3 kind_=who.x<.45?vec3(.56,.56,.55):who.x<.7?vec3(.7,.66,.6):who.x<.86?vec3(.5,.41,.34):who.x<.95?vec3(.8,.79,.76):vec3(.4,.45,.42);
    float sand_=smoothstep(.55,.8,small_.g*.5+mid.r*.5);
    n=tilted(n,leans(t,T_PEBBLES)*(1.-.75*sand_)*mix(.6,1.,near_),wx,wy,px,py);
    n=tilted(n,leans(f,T_GRIT)*.5*near_,qx,qy,px,py);
    // (Out of a steep bank most of them have fallen, as out of one of earth, below: all there, they were the scales of a fish.)
    float in_=smoothstep(.12,.5,t.a)*max(step(who.y,.34),smoothstep(.8,.94,N0.y));
    kind_*=(.75+.5*who.y)*(1.+.8*fine);
    // What lies between them is sand and grit, and only the deepest of it is dark.
    c=mix(vec3(.4,.35,.29)*(1.+1.3*fine)*(.75+.5*small_.r),kind_,in_);
    c=mix(c,vec3(.6,.54,.45)*(.85+.3*small_.b)*(1.+1.3*fine),sand_*(1.-.8*smoothstep(.55,.8,t.a)));
    open_*=mix(.5,1.,max(in_,sand_));
    how=vec4(.12+.12*who.z,16.,.05,0.);
    // Where the brook has just been they are dark, and each has a light on it.
    float wet_=1.-smoothstep(.03,.6,overWater+.35*(mid.b-.5)+.12*(t.a-.5));
    c*=1.-.5*wet_;
    c=mix(c,c*vec3(.86,1.04,.8),.5*wet_*smoothstep(.45,.6,mid.g));
    how.xy=mix(how.xy,vec2(1.1,60.),wet_);
    water_=wet_*(1.-in_)*.8;
    rough_tile=T_PEBBLES; rough_at=t; deep_=.16; shadowy=1.-sand_*.7;
${FLAGS ? `  }else if(id==5.){
    // Laid by somebody a long time ago, each where it fitted; worn smooth where people walk, and in the joints grow moss and thyme.
    vec4 t=alps(T_FLAGS,q,qx,qy,1.), g=alps(T_ROCK,q+t.b*37.,qx,qy,1.1);
    vec3 who=whoIs(vec2(floor(t.b*127.+.5),floor(q.x/24.)+3.*floor(q.y/24.)));
    // How far in from the joint: it wanders a little more than the tile can say.
    float in_=t.a+.09*(small_.r-.5)+.05*(g.b-.5), stone_=smoothstep(.2,.3,in_);
    n=tilted(n,leans(t,T_FLAGS)+leans(g,T_ROCK)*.3*stone_+leans(f,T_GRIT)*.5*near_,qx,qy,px,py);
    vec3 col=mix(vec3(.5,.51,.52),vec3(.63,.59,.52),who.x)*(.82+.36*who.y)*mix(.68,1.26,smoothstep(.2,.85,g.b))*(1.+.7*fine);
    col=mix(col,col*vec3(1.14,.95,.76),.6*step(.75,who.z));
    vec4 l=alps(T_LICHEN,q,qx,qy,1.);
    float r_=0.;
    col=lichened(col,l,.34*smoothstep(.42,.7,mid.b*.6+big.g*.4)*(1.-smoothstep(.5,1.,t.a)*.5),.6,r_);
    vec4 m=alps(T_MOSS,q,qx,qy,1.);
    float creep=smoothstep(.42,.6,(1.-in_)*.6+.42*(mid.g-.5)+.3*(big.b-.5)+.12*(m.a-.5)+.06);
    vec3 green_=mix(vec3(.1,.15,.04),vec3(.44,.52,.16),smoothstep(.12,.8,m.b));
    // Here earth, there moss; and where thyme flowers it is violet, a breath of it.
    vec3 joint=mix(vec3(.25,.2,.15)*(1.+1.2*fine),green_,smoothstep(.35,.55,mid.r*.5+small_.b*.5));
    green_=mix(green_,vec3(.5,.34,.52),.7*step(.8,m.b)*smoothstep(.56,.7,mid.b));
    c=mix(mix(joint,col,stone_),green_,creep*.95);
    n=normalize(mix(n,tilted(N0,leans(m,T_MOSS)*.7*near_,qx,qy,px,py),creep*.8));
    open_*=mix(.5,1.,max(smoothstep(.05,.4,in_),creep));
    how=mix(vec4(.26*smoothstep(.4,.9,t.a)*stone_+.02,20.,.06,0.),vec4(.02,8.,.7,.5),creep);
    rough_tile=T_FLAGS; rough_at=t; shadowy=stone_*(1.-creep); seen_=34.;
` : ''}  }else{
    // Earth. Where it is trodden most it has a crust, smooth and pale with dust; that has broken, here as wide as a hand and there as wide as a wheel, and what comes out is darker and all crumbs. Along its sides lies gravel; a barrow has left its ruts, and in the
    // hollows it has never quite dried.
    vec4 t=alps(T_SOIL,q,qx,qy,1.);
    bool grit_=rim>.5;
    // Once more, turned, so that nobody sees it come back: in the middle larger, and along the sides so small that its stones are gravel.
    float twice_=grit_?.55:2.3;
    vec4 u=alps(T_SOIL,q.yx*vec2(1.,-1.)+11.3,qx.yx*vec2(1.,-1.),qy.yx*vec2(1.,-1.),twice_);
    float side=max(exp(-max(edge,0.)*.9)*.7,rim), trodden_=smoothstep(.1,1.9,inset);
    // Two ruts, as far apart as its wheels: worn deep here, lost there.
    float crossing=inset-1.78+.64*(mid.r-.5)+.18*(mid.b-.5)+.1*(t.b-.4), worn_rut=smoothstep(.2,.6,big.g+.29*(mid.b-.2))*trodden_*(1.-smoothstep(3.,3.6,inset));
    float furrow=(1.-smoothstep(.1,.8,abs(crossing)))*worn_rut*.8, ridge=worn_rut*(1.-smoothstep(.04,.24,abs(abs(crossing)-.5)));
    vec2 across_=vec2(dFdx(inset),dFdy(inset)), rut=runs(px*across_.x+py*across_.y,N0,qx,qy,px,py);
    // Water runs off a slope, and what is steep is dry by the morning.
    float level_=smoothstep(.95,.992,N0.y);
    float low_=clamp(.5*hollow_+.5*(big.r-.5)+.42*(mid.g-.5)+.3*(mid.b-.5)-.3*(min(t.b,.7)-.4)+.05*furrow-.17+(id==4.?.6:0.)-.3*(1.-level_),-.6,1.);
    float damp_=smoothstep(.04,.34,low_);
    // (It runs out over a hand's breadth: with less it was a blue scrap that ended along a crack.)
    water_=smoothstep(.27,.64,low_+.05*(small_.g-.5))*(1.-step(.8,t.b))*level_;
    // The crust, and the same again a finger nearer to the sun: what stands between the two is its edge, in the light or in the shade.
    vec3 sunward_=blots((q+normalize(sunq+1e-4)*max(.05,2.*length(qx)))/2.7);
    float same_=.3*(mid.b-.5)+.6*(mid.r-.5)+.3*(big.b-.5)-.34*(min(t.b,.8)-.42)+.1*side-.2*ridge+.1*furrow;
    vec2 broke_=smoothstep(vec2(.49),vec2(.68),vec2(dot(small_,vec3(.45,.4,.15)),dot(sunward_,vec3(.45,.4,.15)))+same_);
    float dust_=(1.-smoothstep(-.2,.12,low_))*(.6+.4*trodden_)*(1.-.78*broke_.x), lip_=(broke_.x-broke_.y)*near_;
    // Not every stone the tile has lies there: many along the sides and where it has broken, few where feet go, or the path is dotted like a dress.
    // What is painted is gravel, and as dusty as the earth: whatever is large enough to be a stone is one (alp/places/alp/lying.ts). As pale ovals half a metre long they had been stickers on the way, and shone in the shade (an art director, 2027-01-01).
    vec3 who=whoIs(vec2(floor(t.b*200.),floor(q.x/4.5)+7.*floor(q.y/4.5)));
    float two_=fract(u.b*91.);
    float stone_=step(.8,t.b)*step(who.z,.02+.16*smoothstep(.52,.7,small_.g*.55+mid.g*.45)+.2*broke_.x+.45*side), gravel2_=grit_?step(.8,u.b)*step(two_,1.5*rim-.65):0., rough_=mix(1.,.45,dust_), crumbs1_=t.b<.8?t.b:.5, crumbs2_=u.b<.8||grit_?min(u.b,.8):.5;
    // Out of a bank as steep as a roof they have fallen, all but a few: seen from the side they stood in it edge to edge, a wall of mosaic (an art director, 2027-01-01).
    float bank_=1.-smoothstep(.8,.93,N0.y);
    stone_*=step(who.y,1.-.82*bank_); gravel2_*=1.-.9*bank_;
    n=tilted(n,(leans(t,T_SOIL)*(1.-gravel2_)+leans(u,T_SOIL).yx*vec2(-1.,1.)*mix(.5,1.,gravel2_))*rough_*(1.-.85*water_)+leans(f,T_GRIT)*.9*near_*(1.-water_)+rut/max(length(rut),1e-4)*sign(crossing)*furrow*(1.-furrow)*.7*step(1e-4,length(rut)),qx,qy,px,py);
    // Three sizes: where it is paler and where warmer, a step or two across; crust and crumbs; and the grain.
    vec3 wide_=mix(vec3(.9,.93,.97),vec3(1.04,1.,.94),smoothstep(.4,.6,mid.r+.35*(mid.b-.5)+.2*(big.b-.5)));
    vec3 dry=c*vec3(1.06,1.13,1.2)+.02, wet2=c*vec3(.68,.63,.57), crumbs_=c*mix(vec3(.86,.88,.9),vec3(.76,.71,.66),side);
    vec3 col=mix(crumbs_,dry*wide_,dust_)*(1.+(1.15*(crumbs1_-.42)+.6*(crumbs2_-.42))*mix(1.,.5,dust_))*(1.+1.05*fine);
    col=mix(col,wet2*(.8+.6*min(t.b,.8)),damp_);
    // As light as the earth round them, or from afar they are holes in it, and near by stickers on it: what one sees of them is how they stand out of it.
    vec3 kinds_=mix(vec3(.5,.47,.43),vec3(.7,.64,.56),who.x);
    col=mix(col,mix(kinds_*.7,col,.8)*(1.+.8*fine)*(.78+.3*smoothstep(.6,.95,t.a)),stone_);
    col=mix(col,mix(vec3(.49,.46,.42),vec3(.74,.69,.6),fract(two_*7.))*(1.+.8*fine)*(.8+.3*smoothstep(.5,.95,u.a))*mix(1.,.8,damp_),gravel2_*(1.-stone_));
    c=col*(1.+.08*ridge-.1*furrow)*(1.-.24*max(lip_,0.)+.16*max(-lip_,0.));
    open_*=mix(.55,1.,smoothstep(.25,.6,t.a+.1*dust_));
    how=vec4(.03+.34*damp_*damp_,mix(8.,26.,damp_),.08,0.);
    rough_at=t; shadowy=max(rough_,.8);
  }
  if(film.y>1.5&&far<seen_) beam_*=mix(1.,raked(rough_tile,rough_at,q,sunq,qx,qy,large_,deep_),shadowy);
}
`
