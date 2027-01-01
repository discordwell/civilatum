// The ground of the alp (soil.ts, under AS_ALP): trodden earth with grit and small stones in it, gravel by the brook, rock that comes through the turf, flags with moss between them. The grass is somebody else's.
// It is all laid on from above, in metres of the map, and rock also from the side.
import { RILL } from '../../alp/places/rocks/plan'
import { ALPINE_TILES } from './look'

/** Flagstones with moss between them, for a path that is a `road`. There is none on the alp (2027-01-01), and as long as that is so nobody waits for them to be compiled: they are switched off. Whoever lays one puts `true` here, and `road` into what land.ts knows. */
const FLAGS = false as boolean
/** Which floor is what (solid/floors.ts): dirt and mud are earth, stone is rock or, where its tint is warm, gravel; sand too is gravel; road is laid with flags. */
export const ALPINE_FLOOR = `
${ALPINE_TILES}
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
 * \`id\` is the floor, \`q\` where on the map; \`edge\` metres to the next floor, \`inset\` metres inside of a path, \`overWater\` metres over the brook beside it (alp/paths.ts), \`hollow_\` how much of a hollow it is. Out come its paint, which way it looks, how it takes the light, how open it is to sky and sun, and how much water stands on it.
 */
void alpineFloor(float id, vec2 q, vec3 p, vec3 way, float far, float edge, float inset, float overWater, float hollow_, vec3 big, vec3 mid, inout vec3 n, inout vec3 c, inout vec4 how, inout float open_, inout float beam_, out float water_){
  water_=0.;
  vec3 N0=n, px=dFdx(p), py=dFdy(p);
  vec2 qx=dFdx(q), qy=dFdy(q), sunq=key.xz/max(key.y,.1);
  float near_=1.-smoothstep(10.,26.,far), warm=(c.r-c.b)/max(c.r,.01);
  vec3 small_=blots(q/2.7);
  bool gravel_=id==3.||id==15.||(id==6.&&warm>.13), rock_=id==6.&&!gravel_;
  vec4 f=alps(T_GRIT,q,qx,qy,1.);
  // What throws a shadow on itself: which tile, how large it is drawn and how deep it is, how much of that shows and from how far.
  int rough_tile=T_SOIL; vec4 rough_at; float large_=1., deep_=.2, shadowy, seen_=30.;
  float fine=(f.b-.5)*near_;
  if(rock_){
    // From above, and on its sides from the side: whichever stands out further there.
    vec2 w=abs(N0.x)>abs(N0.z)?vec2(q.y,-p.y):vec2(q.x+31.7,-p.y), wx=dFdx(w), wy=dFdy(w);
    vec4 t=alps(T_ROCK,q,qx,qy,1.3), v=alps(T_ROCK,w,wx,wy,1.3);
    float k_=smoothstep(-.1,.1,(1.-smoothstep(.5,.86,N0.y))-.5+(v.a-t.a)*.8);
    n=normalize(mix(tilted(n,leans(t,T_ROCK)+leans(f,T_GRIT)*.8*near_,qx,qy,px,py),tilted(n,leans(v,T_ROCK),wx,wy,px,py),k_));
    t=mix(t,v,k_);
    // Seven times as large once more: shelves and shades, so that no cliff is a wallpaper.
    vec4 g=k_<.5?alps(T_ROCK,q.yx,qx.yx,qy.yx,7.3):alps(T_ROCK,w*vec2(.55,1.)+big.rg*3.,wx*vec2(.55,1.),wy*vec2(.55,1.),7.3);
    n=k_<.5?tilted(n,leans(g,T_ROCK).yx*.7,qx,qy,px,py):tilted(n,leans(g,T_ROCK)*.7,wx,wy,px,py);
    vec4 l=k_<.5?alps(T_LICHEN,q,qx,qy,2.):alps(T_LICHEN,w,wx,wy,2.);
    c*=mix(vec3(1.1,1.,.86),vec3(.9,.96,1.04),big.r)*mix(.55,1.4,smoothstep(.14,.86,t.b*.6+g.b*.4+.3*(g.b-.5)))*(1.+.9*fine);
    float r_=0.;
    c=lichened(c,l,.56*smoothstep(.44,.7,big.g*.5+mid.g*.5),.1,r_);
    float moss_=smoothstep(.45,.75,((1.-t.a)*.4+(1.-g.a)*.35)*(1.-.4*k_)+.7*(mid.g-.5)+.5*exp(-max(edge,0.)*1.4)+.5*(big.b-.5));
    vec4 m=alps(T_MOSS,q,qx,qy,1.);
    c=mix(c,mix(vec3(.1,.15,.04),vec3(.45,.52,.15),smoothstep(.12,.8,m.b)),moss_*.92);
    open_*=mix(.45,1.,smoothstep(.1,.5,t.a));
    how=vec4(.09*(1.-moss_),11.,.1+.5*moss_,.4*moss_);
    rough_tile=T_ROCK; rough_at=t; large_=1.3; deep_=.7; shadowy=1.-k_; seen_=34.;
  }else if(gravel_){
    // Pebbles the brook has brought: grey, white, rust, green. What lies in the water's reach is dark and shines.
    vec4 t=alps(T_PEBBLES,q,qx,qy,1.);
    vec3 who=whoIs(vec2(floor(t.b*97.+.5),floor(q.x/3.)+5.*floor(q.y/3.)));
    vec3 kind_=who.x<.45?vec3(.56,.56,.55):who.x<.7?vec3(.7,.66,.6):who.x<.86?vec3(.5,.41,.34):who.x<.95?vec3(.8,.79,.76):vec3(.4,.45,.42);
    float sand_=smoothstep(.55,.8,small_.g*.5+mid.r*.5);
    n=tilted(n,leans(t,T_PEBBLES)*(1.-.75*sand_)+leans(f,T_GRIT)*.5*near_,qx,qy,px,py);
    float in_=smoothstep(.12,.5,t.a);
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
    // Earth. Where it is trodden most it is smooth and pale with dust, along its sides crumbs and stones have gathered; a barrow has left its ruts, and in the hollows it has never quite dried.
    vec4 t=alps(T_SOIL,q,qx,qy,1.);
    // Once more, larger and turned, so that nobody sees it come back.
    vec4 u=alps(T_SOIL,q.yx*vec2(1.,-1.)+11.3,qx.yx*vec2(1.,-1.),qy.yx*vec2(1.,-1.),2.3);
    float side=exp(-max(edge,0.)*.9), trodden_=smoothstep(.1,1.9,inset);
    // Two ruts, as far apart as its wheels: worn deep here, lost there.
    float crossing=inset-1.78+.64*(mid.r-.5)+.18*(mid.b-.5)+.1*(t.b-.4), worn_rut=smoothstep(.2,.6,big.g+.29*(mid.b-.2))*trodden_*(1.-smoothstep(3.,3.6,inset));
    float furrow=(1.-smoothstep(.1,.8,abs(crossing)))*worn_rut*.8, ridge=worn_rut*(1.-smoothstep(.04,.24,abs(abs(crossing)-.5)));
    vec2 across_=vec2(dFdx(inset),dFdy(inset)), rut=runs(px*across_.x+py*across_.y,N0,qx,qy,px,py);
    // Water runs off a slope, and what is steep is dry by the morning.
    float level_=smoothstep(.95,.992,N0.y);
    float low_=clamp(.5*hollow_+.5*(big.r-.5)+.42*(mid.g-.5)+.3*(mid.b-.5)-.3*(min(t.b,.7)-.4)+.05*furrow-.17+(id==4.?.6:0.)-.3*(1.-level_),-.6,1.);
    float dust_=(1.-smoothstep(-.2,.12,low_+.2*side))*(.6+.4*trodden_), damp_=smoothstep(.04,.34,low_);
    water_=smoothstep(.34,.56,low_+.05*(small_.g-.5))*(1.-step(.8,t.b))*level_;
    // Not every stone the tile has lies there: many along the sides and in patches, few where feet go, or the path is dotted like a dress.
    vec3 who=whoIs(vec2(floor(t.b*200.),floor(q.x/4.5)+7.*floor(q.y/4.5)));
    float stone_=step(.8,t.b)*step(who.z,.04+.46*smoothstep(.5,.7,small_.g*.55+mid.g*.45)+.3*side), rough_=mix(1.,.45,dust_);
    n=tilted(n,(leans(t,T_SOIL)+leans(u,T_SOIL).yx*vec2(-1.,1.)*.5)*rough_*(1.-.85*water_)+leans(f,T_GRIT)*.9*near_*(1.-water_)+rut/max(length(rut),1e-4)*sign(crossing)*furrow*(1.-furrow)*.7*step(1e-4,length(rut)),qx,qy,px,py);
    vec3 dry=c*vec3(1.06,1.13,1.2)+.02, wet2=c*vec3(.68,.63,.57);
    vec3 col=mix(c*.92,dry,dust_)*(1.+(.9*(min(t.b,.8)-.42)+.5*(min(u.b,.8)-.42))*mix(1.,.5,dust_))*(1.+1.05*fine);
    col=mix(col,wet2*(.8+.6*min(t.b,.8)),damp_);
    // As light as the earth round them, or from afar they are holes in it.
    col=mix(col,mix(mix(vec3(.5,.47,.43),vec3(.7,.64,.56),who.x),dry,.4)*(1.+.8*fine)*(.86+.24*smoothstep(.6,.95,t.a))*mix(1.,.62,damp_),stone_);
    // Needles, bits of straw and dead leaf: what the wind leaves lying there.
    vec4 s_=alps(T_STRAW,q*1.3+3.,qx*1.3,qy*1.3,1.);
    float litter=step(.86,s_.a)*smoothstep(.52,.72,small_.b*.5+mid.b*.5+.2*side)*near_;
    col=mix(col,mix(vec3(.42,.3,.17),vec3(.7,.58,.34),s_.b),litter*.9);
    c=col*(1.+.08*ridge-.1*furrow);
    open_*=mix(.55,1.,smoothstep(.25,.6,t.a+.1*dust_));
    how=vec4(.03+.34*damp_*damp_,mix(8.,26.,damp_),.08,0.);
    rough_at=t; shadowy=max(rough_,.8);
  }
  if(film.y>1.5&&far<seen_) beam_*=mix(1.,raked(rough_tile,rough_at,q,sunq,qx,qy,large_,deep_),shadowy);
}
`
