// The ground of the alp, written down by itself: turf, trodden earth and rock are all there is up here (and gravel, which is rock in a warm colour). The island's way through (../soil.ts) can do seventeen floors, studs, asphalt,
// beaches, plans and a storm, and the program for the ground had carried all of it along (2027-01-01). How land, paint and edges are read is the same in both: whoever changes that does it there and here.
// (Which floors lie on the alp: alp/stuffs.check.ts. A new one is a branch in floor.ts.)
import { FINER, FLOORS } from '../paintwork'
import { INSIDE, LEVEL } from './paths'

/** Any other is painted like earth; sand like gravel (floor.ts). */
export const FLOOR_KNOWS = ['grass', 'dirt', 'mud', 'stone', 'sand'] as const
const floor = (name: (typeof FLOORS)[number]): string => `${FLOORS.indexOf(name)}.`
const TURF = floor('grass'), EARTH = floor('dirt'), MUD = floor('mud'), ROCK = floor('stone')

export const ALP_LAND = `
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  vec2 g=(P.xz+lay.x)/lay.y;
  if(holes&&texelFetch(places,ivec2(floor(g)),0).g>.5) discard;
  vec4 b=texture(bed,(g+.5)/lay.z);
  vec3 n=vec3(b.x,sqrt(max(1.-b.x*b.x-b.y*b.y,.01)),b.y);
  // Right before an edge it is still level: the slope is known every two metres, and goes over into that of the drop from there on. The last step of turf had been painted as a wall for it, in streaks, and no grass stood on it.
  vec3 lies_=cross(dFdx(P),dFdy(P));
  if(n.y<.86){
    float level_=abs(lies_.y)/max(length(lies_),1e-9);
    if(level_>n.y+.12){ n.xz*=sqrt(max(1.-level_*level_,0.)/max(1.-n.y*n.y,1e-4)); n.y=level_; }
  }
  vec3 big=blots(P.xz/71.), mid=blots(P.xz/17.);
  float px=sizes.z*far/max(abs(way.y)*.6+.4,.2); // about how wide a pixel is here
  // Nothing grows along a ruler.
  vec2 bent=g*${FINER}.+(vec2(mid.r,big.b)-.5)*1.1;
  ivec2 m=ivec2((int(lay.z)-1)*${FINER}), o=clamp(ivec2(floor(bent+.5)),ivec2(0),m);
  vec4 f=texelFetch(floors,o,0);
  float id=floor(f.a*255.+.5), other=id, edge=9.;
  vec3 c, beside=f.rgb;
  vec2 to=vec2(0.);
  if(texelFetch(shares,o,0).r>=.999){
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
    float blades=(blots(P.xz/3.7).b-.5)*.42;
    say+=vec3(equal(who,vec3(${TURF})))*blades;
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
    // (Earth that is nowhere the larger share has no colour here: that of the turf had stood for it, and lay bare as acid green between the tufts.)
    else if(other==${EARTH}) beside=vec3(.5,.41,.31);
  }
  bool loosely=id>.5&&id<4.5;
  // Here something lies on something else: rock on earth, for only those two meet with an edge (LIES in ../verge.ts); turf has none, it thins out over the earth (sward.ts). What one sees may be the other of the two: the ground beside a path, past its edge and below it.
  int end_=0;
  float fray=far>70.?0.:frayed(P.xz,id,other,end_);
  // Where a path ends there is something below it everywhere, and not only at its side.
  if(fray>0.&&id==other){
    other=ends[end_*3+1].z;
    beside=ends[end_*3+2].rgb;
  }
  bool slab=(edge<1.3||fray>0.)&&id!=${TURF}&&other!=${TURF};
  vec3 body_=vec3(0.), loose=vec3(0.);
  float side=0., crack=0., beam=1., lit_=0., below_=0.;
  if(slab){
    bool up_=id==${ROCK};
    vIn=up_?edge:-edge;
    vTo=up_?to:-to;
    vAt=P.xz;
    vHow=vec2(.5,.11); // rock that frost and feet have rounded, and no slab: how ragged, how round
    vFray=fray;
    vLoose=.085*smoothstep(.42,.66,blots(P.xz/3.1).r*.7+blots(P.zx/1.3).g*.3);
    vec2 lean;
    vec4 h=verge(way,n,px,lean,side,crack);
    loose=up_?beside:c;
    body_=up_?c:beside;
    c=mix(loose,body_,h.x);
    lit_=h.x*(1.-smoothstep(vHow.y*.5,vHow.y+.03+px,h.y));
    id=h.x>.5?${ROCK}:${EARTH};
    other=h.x>.5?${EARTH}:${ROCK};
    edge=abs(h.y);
    beam=h.w;
    n=normalize(vec3(n.x-lean.x,n.y,n.z-lean.y));
    // At its foot lies what has broken off it: gravel, as beside any path (floor.ts, \`rim\`).
    if(h.x<.5) below_=1.-smoothstep(.1,1.1,-h.y);
    // Earth lies in tongues on it, and is painted as what it is: in the colour of earth but with the face of rock they were scraps of paper.
    else if(blots(P.xz/1.7).g*.62+blots(P.zx/.43).b*.2*(1.-smoothstep(.006,.03,px))+.46*exp(-max(h.y,0.)*4.6)>.66+.3*fray){ id=${EARTH}; other=${ROCK}; c=loose; below_=1.; lit_=0.; side=0.; }
  }
  // Where it is too steep for turf the rock comes through it, in outcrops, and not in crumbs. (The blades ask the same, in blades.ts where up_ is: change both.)
  if(id<4.5&&id>.5&&n.y<.86){
    float bare=.775-n.y+.22*(mid.r-.5)+.12*(big.b-.5)+.05*(blots(vec2(P.x-P.z,P.y*2.3)/5.).g-.5);
    // (So far it is from there to the turf, about: moss grows over its hem, or it was a hole cut into the green.)
    if(bare>0.){ id=${ROCK}; c=vec3(.56,.55,.54); edge=min(edge,bare*9.); }
  }
  bool turf=id==${TURF}, soft_=id==${EARTH}||id==${MUD};
  if(turf) leafy=smoothstep(.84,.96,c.g/max(c.r,.001));
  else{
    float tone=smoothstep(.44,.56,big.r+.16*(mid.r-.5));
    c*=loosely?mix(vec3(.87,.93,.93),vec3(1.06,1.03,.9),tone):vec3(mix(.955,1.03,tone));
  }
  // Turf, as one sees it between its blades, and how much of it there is; where it is thin the ground under it is earth, with the cracks, the stones and the crumbs a path has.
  float mat_, gloss=0., sheen=0.;
  vec4 grown_;
  // (Towards a path its earth has the colour of that, and gets its own within the metre in which the path is a neighbour: else there is a seam, as straight as a floor tile.)
  float own_=other==${EARTH}?smoothstep(0.,1.,edge):1.;
  vec3 bare_=mix(vec3(.5,.41,.31),LOAM,.6);
  if(own_<1.) bare_=mix(beside,bare_,own_);
  c=sward(c,id,bare_,P.xz,far,px,big,mid,mat_,grown_);
  bare_=mix(bare_,chilled(bare_,grown_),own_);
  bool thin_=turf&&mat_<.6, ground_=!turf||thin_;
  vec3 sward_=c;
  // Earth drinks the rain: it gets dark of it and holds little of the sky.
  if(WET>0.&&!turf){ gloss=WET*(soft_?.25:1.); c*=1.-.3*WET; }
  // The groove he has left in what is soft. A path that many have trodden takes hardly a print: he only brushes the dust off it.
  if(soft_){
    float t_=trodden(P.xz,SAND_UP);
    c*=1.-(id==${MUD}?.3:.1)*smoothstep(.25,.75,t_)+.1*smoothstep(.05,.3,t_)*(1.-smoothstep(.3,.6,t_));
  }
  vec3 paint_=c;
  if(slab){
    // Where it goes into the ground it is dark of that.
    c*=1.-.4*lit_;
    // Where it has broken off one sees into it.
    c=mix(c,body_*(.55+.45*blots(vec2(P.x-P.z,P.x+P.z)/.31).g),side);
    c*=1.-.45*crack;
  }
  c*=1.-.2*clamp(b.a*.6,-.35,1.);
  vec4 how=vec4(1.,74.,0.,0.);
  float openA=1., beamA=1.;
  // What lies between the blades and creeps out over the path is moss and short grass: from near by it has a nap, and ends where the last of its cushions end. Without that it was a smear of green.
  float turf_=smoothstep(.4,.9,lush_), nap_=mat_<.003?0.:1.-smoothstep(10.,24.,far);
  vec3 flat_=n, even_=n;
  if(nap_>0.){
    vec2 mx_=dFdx(P.xz), my_=dFdy(P.xz);
    vec4 m_=alps(T_MOSS,P.xz,mx_,my_,1.);
    float light_=mix(1.,.5+1.1*m_.b,nap_);
    sward_*=light_;
    flat_=normalize(mix(n,tilted(n,leans(m_,T_MOSS)*.7,mx_,my_,dFdx(P),dFdy(P)),nap_));
    turf_=mix(turf_,smoothstep(.3,.5,turf_+(m_.a-.5)*.9*(1.-turf_)),nap_);
    if(!ground_){ c*=light_; n=flat_; }
  }
  if(ground_){
    // What its edge is made of, its crack and its crumbs (verge.ts) are laid over it as they are, lighter or darker.
    vec3 over_=thin_?vec3(1.):clamp(c/max(paint_,.02),.25,1.5);
    float inset_=thin_?0.:(way_.x*255.-${INSIDE.edge}.)/${INSIDE.steps}., over_brook=way_.y>.002?P.y+${LEVEL.below}.-way_.y*${(255 / LEVEL.steps).toFixed(1)}:99., water_=0., thaws=thin_||id==${EARTH}?thawed(grown_):0.;
    if(thin_) c=bare_;
    // Beside the path gathers what wheels and rain have pushed out of it: crumbs and gravel, half a wheel wide and nowhere as wide as a step further on.
    float rim_=max(below_,max(smoothstep(-1.9,-.5,grown_.w+3.2*(mid.b-.5)+1.8*(mid.g-.5)),smoothstep(0.,.2,lush_))*(1.-.9*stand_));
    alpineFloor(thin_?${EARTH}:id,P.xz,P,way,far,edge,inset_,rim_,over_brook,clamp(b.a+.7*thaws,-1.,1.),big,mid,n,c,how,openA,beamA,water_);
    c*=over_;
    if(far<60.&&thaws>0.){
      vec2 r_=rilled(P.xz);
      if(r_.x<1.){
        vec3 s_=blots(P.xz/1.9);
        float left_=(1.-smoothstep(.55,1.,r_.y))*thaws, wet_=(1.-smoothstep(.14,.44,r_.x+.3*(s_.r-.5)))*left_, run_=(1.-smoothstep(.02,.1,r_.x-.13*smoothstep(.48,.66,s_.g)))*left_;
        c*=1.-.45*wet_;
        water_=max(water_,run_);
        n=normalize(mix(n,normalize(flat_+.09*vec3(sin(time*6.+r_.y*190.+s_.b*9.),0.,cos(time*4.7+r_.y*130.+s_.r*7.))),run_));
        how.xy=mix(how.xy,vec2(1.,70.),run_);
      }
    }
    c=mix(c,sward_,turf_);
    if(thin_){
      // Under the turf itself the ground is as it was.
      n=normalize(mix(n,flat_,turf_));
      how*=1.-turf_; openA=mix(openA,1.,turf_); beamA=mix(beamA,1.,turf_); water_*=1.-turf_;
      mat_=min(mat_,turf_);
    }
    // (Between the blades of a stand there is no sky for a damp spot to hold: it was a blue patch on the earth.)
    water_*=1.-.85*stand_; how.x*=1.-.85*stand_;
    gloss=max(gloss,.62*water_);
    sheen=water_*water_;
  }
  c=lin(c);
  flamesAt(P);
  // Grass throws its shadow far over the path, for the sun stands low.
  float sun=sunbeam(P,n)*beam*stemmy(P,flecks(P.xz,through_(P.xz,.05,b.xy)))*beamA;
  vec4 r=about(P,n);
  // Each tuft along a path has its foot in the dark, and its shade beside it (glsl.ts).
  if(far<30.&&grown_.y>.004&&grown_.w<5.){ vec2 left_=mix(rooted(P.xz),vec2(1.),smoothstep(20.,30.,far)); sun*=left_.x; openA*=left_.y; }
  r.rgb=mix(vec3(bright(r.rgb)),r.rgb,mix(.55,.68,alpBack.x));
  r*=openA;
  // The sky that gets down to the floor of a stand has been through its blades, and is not blue any more (as in leafed, blades.ts).
  c*=mix(vec3(1.),vec3(1.5,1.24,.86),stand_*(1.-sun)*(1.-turf_));
  // (In the shade it is lit as earth is: floor.ts. What is dark itself, as the way along the wood, gets more of it.)
  vec3 lit=painted(c,n,sun,ground_?vec4(earthLight(even_,n,r,id==${ROCK}?.4:1.-.8*stand_,thin_?.2:clamp(.2/max(.5*(bright(lin(paint_))+bright(c)),.01),.25,3.2)),0.):r,turf?.35:how.w);
  if(ground_) lit+=c*lastLight(P.xz,sun);
  // What of the world lies in it: in the ground itself, and in the water on it, which is smoother. In a loop, or the sky stood here twice.
  vec3 wet_=reflect(way,normalize(vec3((mid.g-.5)*.12,1.,(mid.b-.5)*.12))), shows[2]=vec3[2](vec3(0.),vec3(0.));
  int asks=gloss>0.?2:ground_&&how.x>0.?1:0;
  for(int i=0;i<asks;i++) shows[i]=mirrored(i==0?reflect(way,n):wet_,r,i==0?5./how.y:.1);
  if(ground_){
    // How it takes the light, as everything else on the alp does (kin.ts).
    float e=clamp(dot(n,-way),0.,1.), edge_=pow(max(1.-e,0.),3.), back_=max(dot(way,key)*.6+.4,0.);
    lit+=(c*.7+.05)*edge_*how.z*(shade*1.5*r.a+glow*back_*back_*1.1*(.25+.75*sun))*.6;
    if(how.x>0.){
      lit+=glow*pow(max(dot(n,halfway(way)),0.),how.y)*(how.y*.045+.25)*how.x*sun*.3;
      // (What is only damp lies under a skin of dust: with all the blue of the sky in it the way was ink wherever the sun did not get to.)
      lit+=mix(vec3(bright(shows[0])),shows[0],.35+.4*sun)*how.x*(.04+.96*pow(max(1.-e,0.),5.))*(.45+.35*sun);
    }
  }
  if(mat_>0.) lit=mix(lit,swardLit(c,n,way,sun,r,far,grown_,P.xz),mat_);
  if(gloss>0.){
    // Wet: it holds the sky, broken up.
    float slip=slanted(-way.y,3.), pool=max(smoothstep(.44,.6,mid.r*.6+big.g*.4),sheen);
    // Whoever looks down into it sees the top of the sky, and that is so blue that on dark earth it was paint: so much of it goes through brown water first.
    vec3 holds_=mix(mix(vec3(bright(shows[1])),shows[1],.4)*vec3(1.06,1.,.9),shows[1],slip*(.4+.6*max(sun,sheen)));
    lit=mix(lit*(1.-.45*gloss*pool),holds_+glow*pow(max(dot(wet_,key),0.),60.)*2.*sun,gloss*(.06+.94*slip)*(.3+.6*pool));
  }
  lit=beamed(lit*besideHisFeet(P,sun)+lamplight(c,P,n),c,P,n)*underHim(P);
  // No streak on the floor is brighter than he is, however low the sun stands.
  float much=bright(lit)*film.x;
  if(much>.44) lit*=(.44+.16*(1.-exp((.44-much)*3.)))/much;
  color=vec4(packed(hazy(lit,far,way,P.y)),SOLID);
}`
