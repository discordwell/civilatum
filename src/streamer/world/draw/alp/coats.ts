// What the small ones of the alp are of (cast/figures/{finch,weasel,ant}.ts), as branches of the program for everybody (toys.ts), and only in the one of the alp: the island's does not get longer by them.
// Of the marks (cast/craft/figure.ts) `worn` is another number in each:
//
//   plume    how many rows of small feathers lie before it, from the beak on: so they may be as short on a head as they are long on a breast. Its fourth paint, where `seam` is below 0, is the fourth of the figure
//   vane     how much sun comes through, 0 to 1: a feather one flies with, or a wing of glass. A `line` with `flat`: its shaft runs along the line
//   pelt     how long its hair is, in metres; combed along `up`. Its fourth paint as of plume
//   chitin   how much sun comes through, 0 to 1
//   orb      an eye of one colour, wet, a `bead`: lids of its first paint, and of the second what is round the pupil. The sky stands in it, wherever one looks from

/** So many feathers lie round a bird. */
const ROUND = 30
/** Where the colours of a figure begin in its row (toys.ts, which reads this file and so cannot be asked). */
const PAINTS = 5

/** Among the numbers every stuff begins with: how much of the sun that falls on its other side comes out on this one; and whatever changes from pixel to pixel, for in a branch nothing may ask that (oddstuff.ts). */
export const COATS_OWN = `
#if AS_ALP
  float thin_=0., rows_=fwidth(marks_.w), ball_=max(length(fwidth(W)),.012);
#endif
`
export const COATS = `
#if AS_ALP
  }else if(K==Plume){
    // Rows of small feathers, each lying over the next one behind it, so soft that one sees their down and their ends rather than their edges. Every feather has one colour, so where two colours meet the edge is
    // made of feathers.
    soft=.62; napped=1.15; shine=.035; tight=6.;
    float U=marks_.w, i=floor(U), f=U-i, a=atan(W.z,W.x+1e-5), V=a*${(ROUND / (Math.PI * 2)).toFixed(5)}, r=length(W.xz);
    float last_=hash(vec2(i-1.,mod(floor(V+.5*mod(i,2.)),${ROUND}.)));
    vec4 hair=textureLod(yarn,vec2(a*r*1.9+last_*.07,U*.028+last_*.3),clamp(log2(max(px*256.*1.9,1.))-.7,0.,7.));
    float near_=1.-smoothstep(.003,.009,px), x1=fract(V+.5*mod(i,2.))-.5, end_=.62+.34*last_-1.8*x1*x1+(hair.r-.5)*.5*near_;
    bool over=f<end_;
    float row=over?i-1.:i, x=over?x1:fract(V+.5*mod(i+1.,2.))-.5, along_=over?f+1.:f, e=abs(end_-f);
    float which=over?last_:hash(vec2(row,mod(floor(V+.5*mod(row+1.,2.)),${ROUND}.)));
    float du=max(rows_,px*6.), seen=(1.-smoothstep(.14,.6,du))*smoothstep(3.,11.,U);
    float j=((which-.5)*.06+(over?-.012:.012))*seen+(hair.g-.5)*.05+(tuft.g-.5)*.02, w_=max(px,.008);
    vec3 d_=texelFetch(rig,ivec2(${PAINTS}+3,row_),0).rgb;
    paint=mix(A,B,1.-smoothstep(-w_*3.,w_*3.,marks_.x+j));
    paint=mix(paint,d_,1.-smoothstep(-w_,w_,marks_.y+j*.6));
    paint=mix(paint,C,1.-smoothstep(-w_,w_,marks_.z+j*.6));
    c=lin(min(paint,1.));
    // Down at its root, a shadow under the end of the one before, light on its own end.
    float pale_=smoothstep(.35,.7,bright(c)), under_=over?0.:exp(-e/.26), lip_=over?exp(-e/.2):0., rib=exp(-sq(x/.03));
    seen*=1.-.45*pale_;
    c*=1.+seen*((which-.5)*.2-.24*under_+.1*lip_-.07*rib);
    c*=mix(1.,.74+.5*hair.r,.9-.35*pale_)*(.95+.1*tuft.r);
    open*=1.-.25*under_*seen;
    relief=seen*(.005+.007*near_)*(over?smoothstep(0.,.34,e)*(.55+.45*(1.-4.*x*x)):.3*smoothstep(0.,.6,f-end_)*(1.-4.*x*x))+(hair.r-.5)*.005;
    rough_=.12; wavy=.1;
    thin_=.12;
  }else if(K==Vane){
    // A feather one flies with: barbs that lean out from its shaft and hold on to one another, here and there parted. The sun comes through.
    soft=.3; shine=.34; tight=16.; mirror_=.12; napped=.35;
    float x=W.x, t=(W.y-abs(x)*1.3)*88.+.8*tuft.r, s=1.-smoothstep(.0025,.009,px), rib=exp(-sq(x/.0075));
    float parted=smoothstep(.9,.97,fract(t*.029+.37*step(0.,x)))*s, j=(nap.r-.5)*.02+.008*sin(t*1.9);
    float w_=max(px,.004);
    paint=mix(A,B,1.-smoothstep(-w_,w_,marks_.x+j));
    paint=mix(paint,C,1.-smoothstep(-w_,w_,marks_.z+j));
    c=lin(min(paint,1.));
    c*=.92+.16*nap.r*fine+.08*(1.-fine);
    c*=1.+.1*sin(t*6.2831853)*s-.4*parted;
    c=mix(c,vec3(bright(c))*.6+vec3(.05,.036,.022),rib*.55*(1.-smoothstep(.004,.012,px)));
    relief=.0004*sin(t*6.2831853)*s+.0045*rib-.004*parted;
    thin_=worn;
  }else if(K==Pelt){
    // Short hair, combed along him and lying in locks: each darker where it comes out of him and light at its end, where the sun gets hold of it.
    soft=.5; napped=1.35; shine=.2; tight=9.;
    float r=max(length(W.xz),.02), a=atan(W.z,W.x+1e-5), l=max(worn,.02);
    vec2 q=vec2(a*r,W.y);
    vec4 hair=textureLod(yarn,vec2(q.x*2.3/l*.12,q.y*.23/l*.12),clamp(log2(px*256.*2.3/l*.12)-.6,0.,7.)), lock=textureLod(yarn,vec2(q.x*.62+.2*hair.r*l,q.y*.17),clamp(log2(px*256.*.62),0.,7.));
    float j=(hair.r-.5)*l*.55+(lock.g-.5)*l*.6, w_=max(px,.006);
    vec3 d_=texelFetch(rig,ivec2(${PAINTS}+3,row_),0).rgb;
    paint=mix(A,B,1.-smoothstep(-w_,w_,marks_.x+j));
    paint=mix(paint,d_,1.-smoothstep(-w_,w_,marks_.y+j*.6));
    paint=mix(paint,C,1.-smoothstep(-w_,w_,marks_.z+j*.6));
    c=lin(min(paint,1.));
    c*=.66+.52*hair.r+.3*(lock.r-.5);
    c=mix(c,c*vec3(1.12,.96,.8),lock.b);
    relief=(hair.r-.5)*l*.05+(lock.r-.5)*l*.12;
    glint=.4+.9*hair.r;
    thin_=.1;
  }else if(K==Chitin){
    // Armour as thin as a fingernail, with a hair here and there: it shines, and against the sun it is amber.
    soft=.75; shine=.95; tight=44.; mirror_=.75; napped=.12;
    c*=.86+.22*tuft.r+.06*nap.r;
    float dull_=smoothstep(.45,.8,tuft.b);
    glint=1.-.45*dull_; rough_=.1; wavy=.09;
    thin_=worn;
  }else if(K==Orb){
    vec4 p=eyed(W.xy*1.03,sign(Q.z),f0,vec4(0.,0.,f1.zw),A,false,ball_);
    float on=bare_*step(.02,W.z)*step(.01,p.a), r=length(W.xy-f1.xy*.22);
    c=mix(lin(A)*mix(.5,1.,smoothstep(.0,.35,W.z)),mix(lin(B)*(.45+.9*sat(-W.y*.8+.35)),vec3(.004,.003,.004),1.-smoothstep(.5,.66,r)),on);
    shine=1.4*on; tight=160.; mirror_=.75*on; soft=.2; napped=.5*(1.-on);
    // Wherever one stands: the sky in the upper half of it, as a window with soft corners, and a little of it again below.
    vec3 aside=normalize(vec3(-way.z,0.,way.x)+1e-5), up_=cross(aside,way);
    vec3 e_=normalize(N);
    vec2 g=(vec2(dot(e_,aside)*sign(dot(aside,vec3(key.x,0.,key.z))+1e-4),dot(e_,up_))-vec2(.27,.42))/vec2(.2,.19), h_=(vec2(dot(e_,aside)*sign(dot(aside,vec3(key.x,0.,key.z))+1e-4),dot(e_,up_))-vec2(-.34,-.42))/vec2(.24,.13);
    float glim=(1.-smoothstep(.72,1.1,length(g)))+.22*(1.-smoothstep(.3,1.15,length(h_)));
    own_=(glow*.62+shade*.75)*glim*on;
#endif
`
/** After the light is counted: what comes through from behind. */
export const COATS_LIT = `
#if AS_ALP
  if(thin_>0.) lit+=glow*thin_*sunbeam(P+key*.12*size_,key)*c*(.35+.65*sqrt(c))*(1.5*sat(.1-l)+.6*sq(1.-e)*sat(.5-l)+1.4*pow(max(dot(way,key),0.),6.)*sat(.35-l));
#endif
`
