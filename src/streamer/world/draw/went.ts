// Where the point that one sees was in the picture before this one (steady.ts). What stands still is found by how far off it is and by where the eye was; who moves by himself has said it (goes.ts).

/** Farther than any point goes: it was not there, or nobody has seen it. */
export const NOWHERE = 9
/** And so far what never was where it is now, and is gone in the next picture. */
export const FLITTED = 2 * NOWHERE

/** For the first half of the film (film.ts, LIGHTS), which has the depth, the way each line of sight goes and the eye. */
export const WENT = `
uniform highp sampler2D last;  // the depth of the picture before
uniform sampler2D goes;        // how far who moves by himself has gone, in the measure of the picture; ${NOWHERE} where nobody does
uniform mat4 was;              // from a point, as seen from this eye, to where that picture had it
uniform vec4 offs;             // how far beside its place this one is drawn, and how far that one was, in the measure of the picture
uniform float knows;           // 1: that depth may be asked
/** How sure it is: 1 what stands still and was there, as far off as it had to be; 0 what may have been something else. */
float sure_=0.;
vec2 went(){
  ivec2 at=ivec2(gl_FragCoord.xy), most_=textureSize(depth,0)-1, nearest=at;
  // An edge goes with what stands before it: of five points round about the one that is nearest says where it was.
  float lies=texelFetch(depth,at,0).r;
  for(int i=0;i<4;i++){
    ivec2 q=clamp(at+ivec2((i&1)*2-1,(i>>1)*2-1),ivec2(0),most_);
    float d=texelFetch(depth,q,0).r;
    if(d<lies){ lies=d; nearest=q; }
  }
  vec2 own=texelFetch(goes,nearest,0).rg;
  if(own.x<${NOWHERE - 1}.) return own;
  vec2 here=(vec2(nearest)+.5)/vec2(textureSize(depth,0));
  vec4 then=was*vec4(rays*vec3(here*2.-1.,1.)*(near/max(1.-lies,2e-6)),1.);
  if(then.w<near) return vec2(${NOWHERE}.);
  vec2 from=then.xy/then.w*.5+.5, by=here-offs.xy-from, there=uv-offs.xy-by;
  if(any(lessThan(there,vec2(0.)))||any(greaterThan(there,vec2(1.)))) return vec2(${NOWHERE}.);
  if(knows>.5){
    // Has something else stood before it there? Only if all of what lies round that place was clearly nearer: between blades of grass there is always one. (The sky is asked too: what came out from behind the handle of the
    // lantern had its edge on it, again and again, like water.)
    vec2 e=1.5/vec2(textureSize(last,0));
    there+=offs.zw;
    vec4 lay=near/max(1.-vec4(texture(last,there+e*vec2(1.,.4)).r,texture(last,there+e*vec2(-.4,1.)).r,texture(last,there-e*vec2(1.,.4)).r,texture(last,there-e*vec2(-.4,1.)).r),vec4(2e-6));
    float mid=near/max(1.-texture(last,there).r,2e-6), far_=max(mid,max(max(lay.x,lay.y),max(lay.z,lay.w)));
    if(far_<then.w*.94-.1) return vec2(${NOWHERE}.);
    // It was there if it is there in the middle and at most of the places round it: where one of them is enough his ear leaves a line behind in every picture. And along an edge what is behind goes with what is before it, and of
    // that nobody is sure.
    float own_=near/max(1.-texelFetch(depth,at,0).r,2e-6), may=then.w*.015+.02;
    bool sky_=lies>.99999;
    vec4 off_=step(vec4(may*2.),abs(lay-then.w));
    sure_=sky_?step(then.w*.8,min(mid,min(min(lay.x,lay.y),min(lay.z,lay.w)))):step(abs(mid-then.w),may)*step(dot(off_,vec4(1.)),1.5)*step(own_-near/max(1.-lies,2e-6),.06*own_);
  }
  return by;
}`
