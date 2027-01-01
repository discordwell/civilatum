// Cheese that has run off his wheel (fx/alp/melts.ts), as it lies on the ground: for lying.ts, which lays it point by point on whatever the picture shows there. Thick along both its edges, where it has run together, thinner between
// them, and drawn out the way he went; gold with the light in it, pale where it is thin. Then it draws a skin, loses its shine, draws together and goes. It has no holes: with those it was a tape measure.

export const MELTED = `
/** How thick it lies there, in its own measure: 0 and less, there is none. \`q\`: metres along it, and across, from -1 to 1; \`grass\`: it hangs in the blades, in lumps and threads; \`old\`: 0 just now, 1 gone; \`young\`: 0 to 1, where it has only just come off the wheel it begins in a tip. */
float thick(vec2 q, float much, float grass, float old, float young){
  float a=blots(vec2(q.x*.17,q.y*.13+.3)).r, b=blots(vec2(q.x*.41+.5,q.y*.21)).g, strand=blots(vec2(q.x*.055+.2,q.y*.62)).b, x=abs(q.y);
  // Its edge goes in and out in slow tongues, no two of them alike on both sides.
  float c=blots(vec2(q.x*.093+.7,q.y<0.?.2:.63)).r, edge=(.56+.5*(a-.4)+.75*(c-.45)+.25*(b-.5))*(1.-.62*old*old)*young, in_=edge-x, bead=(in_-.11)/.1;
  float h=.3+.16*(strand-.4)+.75*exp(-bead*bead)+.75*(b-.5);
  h=min(h,in_*9.)*(.55+.45*much);
  h-=(1.-much)*.35;
  // Between the blades there is air: it hangs from one to the next, along the way he went.
  h-=grass*(.1+1.1*max(.47-strand,0.)+.8*max(.45-b,0.));
  // It draws together as it gets cold, from its edges inwards: if the thin of it went first, what is left would be blotches on glass.
  return h-.2*old*old;
}
/** \`p\`: where; \`n\`: out of the ground; \`x\`, \`z\`: along it and to its right; \`half_\`: metres to each side; \`way\`: the line of sight. As light, and how much of it covers what is there. */
vec4 molten(vec3 p, vec3 n, vec3 x, vec3 z, vec2 q, float half_, float much, float grass, float old, float young, vec3 way){
  float h=thick(q,much,grass,old,young);
  // Beside it, away from the sun, its own small shadow: that is how thick it is.
  if(h<.004){
    float over=thick(q+vec2(dot(key,x),dot(key,z)/half_)*.045/max(key.y,.3),much,grass,old,young);
    return vec4(0.,0.,0.,.42*smoothstep(.02,.22,over)*(1.-grass)*sunny(p+n*.05)*(1.-smoothstep(.8,1.,old)));
  }
  // It stands up round like a drop: steep at its edge, and nearly flat in the middle.
  const float E=.014;
  float r=sqrt(h), rx=sqrt(max(thick(q+vec2(E,0.),much,grass,old,young),0.)), rz=sqrt(max(thick(q+vec2(0.,E/half_),much,grass,old,young),0.));
  float skin=smoothstep(.3,.62,old);
  vec3 creases=blots(vec2(q.x*.9,q.y*1.7))-.5, m=normalize(n-(x*(rx-r)+z*(rz-r))*(.06/E)+(x*creases.r+z*creases.g)*.5*skin);
  float sun=sunny(p+n*.05), l=dot(m,key), against=max(dot(way,key),0.);
  // Light goes into it and comes out beside, warmer the farther it has gone: so the thick of it is orange and never brown, and the thin of it pale.
  vec3 gold=mix(vec3(1.,.61,.14),vec3(1.,.44,.03),smoothstep(.1,.9,h));
  gold=mix(gold,vec3(.74,.36,.07),.6*skin);
  // What he throws up sticks to it, grain by grain: on a path more and more of it, in the grass none. (In spots as large as coins it had been the skin of a snake: a stranger, 2027-01-01.)
  float dust_=(1.-grass)*smoothstep(.06,.7,old)*(.22+.6*smoothstep(.56,.74,blots(p.xz*7.3).g));
  gold=mix(gold,vec3(.43,.3,.14),dust_);
  vec3 c=gold*(glow*sun*(.3+.7*clamp(l*.75+.25,0.,1.))+shade*(.75+.35*m.y));
  c+=gold*gold*glow*sun*(.3+1.5*against*against*against)*(1.-.6*smoothstep(.2,.9,h))*(1.-.7*skin);
  // Brown it never is, in whatever shade: a plank had lain in the grass.
  c+=mix(gold,vec3(1.,.55,.1),.5)*max(.16/film.x-bright(c),0.)*(1.-.5*dust_);
  float wet=(1.-.85*skin)*(1.-dust_), nv=max(-dot(way,m),0.), f=.03+.6*pow(1.-nv,5.);
  vec3 b=reflect(way,m), half2=normalize(key-way+1e-5);
  c=mix(c,airAt(normalize(vec3(b.x,abs(b.y)+.03,b.z))),f*wet*.6);
  // Cheese does not go blue under a blue sky.
  c.b=min(c.b,.5*c.g); c.r=max(c.r,1.36*c.g);
  c+=glow*sun*wet*(pow(max(dot(m,half2),0.),150.)*3.6+pow(max(dot(m,half2),0.),24.)*.3);
  return vec4(c,smoothstep(.004,.12,h)*(1.-smoothstep(.72,1.,old)));
}
`
