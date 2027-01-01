// The plumage of a small bird (cast/figures/finch.ts): so sleek that its feathers are no leaves of their own (plant.ts) but rows of them drawn on the skin, each with one colour of its own. It has four paints where
// others have three, for a goldfinch has them all on one head: the fourth, where `seam` is below 0, is the fourth of the figure. `worn` is how many rows lie before that place, from the beak on: so they may be as
// short on a face as they are long on a back. A branch of the program for everybody (toys.ts), and only of the alp's.

/** So many feathers lie round a bird. */
const ROUND = 30
/** Where the colours of a figure begin in its row (toys.ts, which reads this file and so cannot be asked). */
const PAINTS = 5

/** How wide a row is there, in pixels: asked before anything branches (oddstuff.ts). */
export const PLUMAGE_ASKS = `
#if AS_ALP
  float rows_=fwidth(marks_.w);
#endif`
export const PLUMAGE = `
#if AS_ALP
  }else if(K==Plumage){
    // Rows of small feathers, each lying over the next one behind it, so soft that one sees their down and their ends rather than their edges. Every feather has one colour, so where two colours meet the edge is
    // made of feathers.
    soft=.62; napped=1.15; shine=.035; tight=6.;
    float U=marks_.w, i=floor(U), f=U-i, a=atan(W.z,W.x+1e-5), V=a*${(ROUND / (Math.PI * 2)).toFixed(5)}, r=length(W.xz);
    float last_=hash(vec2(i-1.,mod(floor(V+.5*mod(i,2.)),${ROUND}.)));
    vec4 hair=textureLod(yarn,vec2(a*r*1.9+last_*.07,U*.028+last_*.3),clamp(log2(max(px*256.*1.9,1.))-.7,0.,7.));
    float near_=1.-smoothstep(.003,.009,px), x1=fract(V+.5*mod(i,2.))-.5, end_=.62+.34*last_-1.8*x1*x1+(hair.r-.5)*.5*near_;
    bool over=f<end_;
    float row=over?i-1.:i, x=over?x1:fract(V+.5*mod(i+1.,2.))-.5, e=abs(end_-f);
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
    c*=1.+seen*((which-.5)*.2-.17*under_+.07*lip_-.07*rib);
    c*=mix(1.,.74+.5*hair.r,.9-.35*pale_)*(.95+.1*tuft.r);
    open*=1.-.25*under_*seen;
    relief=seen*(.0034+.0055*near_)*(over?smoothstep(0.,.34,e)*(.55+.45*(1.-4.*x*x)):.3*smoothstep(0.,.6,f-end_)*(1.-4.*x*x))+(hair.r-.5)*.005;
    rough_=.12; wavy=.1;
    thin_=.12;
#endif`
