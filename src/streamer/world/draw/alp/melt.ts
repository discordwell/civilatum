// Cheese that has run off his wheel (fx/alp/melts.ts), as it lies on the ground: for lying.ts, which lays it point by point on whatever the picture shows there. Each is a stroke drawn out the way he went, with a belly and a tail, or
// where a drop has come down a splash: thick in the middle, and at its edge a skin one sees the ground through. Then it goes dull, draws together and is gone. Until 2027-01-01 it was one band: barrier tape.

export const MELTED = `
/** How thick it lies there, 0 and less: there is none. \`q\`: along it and across, in metres from its middle; \`large\`: half its length and half its width; \`round_\`: it is a splash; \`own\`: its number; \`old\`: 0 just now, 1 gone. */
float thick(vec2 q, vec2 large, float round_, float own, float old){
  vec3 a=blots(q*.55+own), b=blots(q*1.7-own*3.);
  float in_;
  if(round_>.5){
    // A splash throws out tongues.
    float turn=atan(q.y,q.x);
    in_=1.-length(q)/(large.y*(.68+.12*sin(turn*5.+own*40.)+.09*sin(turn*8.-own*23.)+.3*(a.r-.5)));
  }else{
    // A belly where it has run together and a tail where it came off; round at both ends, in some a neck before it tears, and no two edges of it alike.
    float s=q.x/large.x, r=large.y*(mix(.34,1.,smoothstep(-.5,.45,s+.3*(own-.5)))+.5*(a.r-.45)-.3*exp(-pow((s+.1+.5*own)*5.,2.)));
    in_=1.-length(vec2(max(abs(q.x)-(large.x-r),0.),q.y+.5*large.y*(b.g-.5)+.35*large.y*sin(s*2.4+own*9.)))/max(r,.004);
  }
  return sqrt(max(in_,0.))*(.9+.45*(b.r-.45))-.22*old*old-(in_<=0.?.01:0.);
}
/** \`p\`: where; \`n\`: out of the ground; \`x\`, \`z\`: along it and to its right; \`large\`: half its length and half its width, in metres; \`up_\`: how high over the ground what lies there is: it runs off a pebble and into a crack; \`way\`: the line of sight. As
 * light, and how much of it covers what is there. */
vec4 molten(vec3 p, vec3 n, vec3 x, vec3 z, vec2 q, vec2 large, float up_, float round_, float own, float old, vec3 way){
  float h=thick(q,large,round_,own,old)-clamp(up_*4.,-.25,.5), sun=sunny(p+n*.05);
  if(h<.004){
    // Beside it, away from the sun, its own small shadow: that is how thick it is.
    float over=thick(q+vec2(dot(key,x),dot(key,z))*.03/max(key.y,.3),large,round_,own,old);
    return vec4(0.,0.,0.,.3*smoothstep(.02,.3,over)*sun*(1.-smoothstep(.6,1.,old)));
  }
  const float E=.008;
  float hx=thick(q+vec2(E,0.),large,round_,own,old), hz=thick(q+vec2(0.,E),large,round_,own,old), skin=smoothstep(.22,.42,old);
  vec3 creases=blots(p.xz*1.9)-.5, m=normalize(n-(x*(max(hx,0.)-h)+z*(max(hz,0.)-h))*(.085/E)+(x*creases.r+z*creases.g)*.35*skin);
  float l=dot(m,key), against=max(dot(way,key),0.);
  // (#9A7338 at its edge and #E0AC48 in its middle: an art director, 2027-01-01.)
  vec3 gold=mix(vec3(.25,.125,.03),vec3(.66,.36,.07),smoothstep(.15,.85,h));
  gold=mix(gold,gold*vec3(.72,.66,.6),.8*skin);
  vec3 c=gold*(glow*sun*(.12+.88*clamp(l*.9+.1,0.,1.))+shade*(.6+.7*m.y));
  c+=gold*gold*glow*sun*against*against*.9*(1.-.7*skin);
  // Cheese does not go green under a blue sky.
  c.b=min(c.b,.3*c.g); c.r=max(c.r,1.5*c.g);
  // It shines towards the sun and nowhere else, and only as long as it is wet.
  c+=glow*sun*(1.-skin)*pow(max(dot(m,normalize(key-way+1e-5)),0.),160.)*1.3;
  // And a little of the sky lies in it, where it is round.
  float slip=pow(1.-max(-dot(way,m),0.),4.);
  c=mix(c,shade*1.3,(.02+.11*slip)*(1.-skin));
  return vec4(c,smoothstep(.0,.2,h)*mix(.5,.96,smoothstep(.1,.55,h))*(1.-smoothstep(.68,1.,old)));
}
`
