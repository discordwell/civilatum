// How a point of wood, stone, earth or a leaf comes to its colour: the way through ../surface.ts that is left when one knows beforehand that it is one of the alp's own stuffs, whole, and standing still (families.ts). The same
// numbers come out of both; whoever changes how the light falls on such a thing there does it here too.
import { ALP } from '../../alp/stuff'

export const KIN = `
void kin(vec3 by_){
  int k=int(S+.5);
  vec3 n=by_, c=C, way=P-eye, gleam=vec3(1.);
  float far=length(way), openA=1., beamA=1.;
  vec4 how;
  way/=max(far,.001);
  // A petal and a leaf have a back.
  if(MAY_LEAFY&&dot(n,way)>0.&&(k==${ALP.petal}||k==${ALP.leaf})) n=-n;
  alpineLook(k,Q,M,on,own,P,way,far,n,c,how,openA,beamA,gleam);
  // Rain makes everything that lies open shine.
  if(WET>0.) { how.x=max(how.x,1.1*WET*smoothstep(.3,.9,n.y)); how.y=mix(how.y,70.,WET); c*=1.-.22*WET*max(n.y,0.); }
  c=lin(c);
  // No paint is quite black, and none quite pure.
  c=yields(mix(c,vec3(bright(c)),.05)+.008,P);
  float sun=sunHere*beamA;
  vec4 r=roundHere;
  // What its neighbours throw at it has some of their colour, and not all.
  r.rgb=mix(vec3(bright(r.rgb)),r.rgb,.55);
  r*=openA;
  float e=clamp(dot(n,-way),0.,1.), l=dot(n,key);
  vec3 lit=painted(c,n,sun,r,how.w)+lamplight(c,P,n)+lamped(c,P,n);
  // Light that comes through.
  if(how.w>.4){
    vec3 through=MAY_LEAFY&&k==${ALP.leaf}?mix(c,vec3(1.5,1.4,.24)*bright(c),.6)*2.1:MAY_LEAFY&&k==${ALP.petal}?c*1.25:c*.6;
    lit+=through*glow*(how.w-.3)*1.5*(.35+.65*sun)*max(-l*.7+.3,0.)*(.4+.6*pow(max(dot(way,key),0.),3.));
  }
  // The nap at the edge of things holds the light: of the sun when it stands behind them, else of the sky.
  float edge=pow(1.-e,3.), back=max(dot(way,key)*.6+.4,0.);
  lit+=(c*.7+.05)*edge*how.z*(shade*1.5*r.a+glow*back*back*1.1*(.25+.75*sun));
  if(how.x>0.){
    float shine=pow(max(dot(n,halfway(way)),0.),how.y)*(how.y*.045+.25), fresnel=.04+.96*pow(1.-e,5.);
    lit+=glow*gleam*shine*how.x*sun*.3+mirrored(reflect(way,n),r,.5/how.y*10.)*gleam*how.x*fresnel*.8;
  }
  lit=beamed(lit*besideHisFeet(P,sun),c,P,n)*underHim(P);
  color=vec4(packed(hazy(lit,W<0.?far:mix(far,W,.8),way,P.y)),SOLID);
}
`
