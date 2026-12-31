import { BLOTS } from './marks'

/** What lies under the edge of the world, for whoever looks down over it: a sea of clouds far below, each with a lit side. The sky ends in it (sky.ts), and seen from high up the last of the
 * sea lies under it (waves.ts). `c` is the air there; it wants AIR, LIGHT, HEAVEN and `blots` before it. */
export const UNDERSKY = `
vec3 undersky(vec3 c, vec3 d, float px, vec3 lit, vec3 dim){
  float down=max(-d.y,0.), t=(eye.y+90.)/max(down,.004), lod=clamp(log2(max(t*px/max(down,.004)*.5,1.)),0.,7.);
  vec2 on=(eye.xz+d.xz*t)/560.+time*.0008, to=discNight.xz*(.05/max(length(discNight.xz),1e-4));
  vec2 bent=on+(textureLod(marks,vec3(on*.41,${BLOTS}.),lod).rg-.5)*.35;
  vec3 u=textureLod(marks,vec3(bent,${BLOTS}.),lod).rgb, v=textureLod(marks,vec3(bent*3.1+.3,${BLOTS}.),min(lod+1.6,8.)).rgb, w=textureLod(marks,vec3(bent+to,${BLOTS}.),lod).rgb;
  float high=u.r*.6+u.g*.25+v.b*.15, slope=high-(w.r*.6+w.g*.25+v.b*.15);
  vec3 sheet=mix(mix(dim*.75,low,.2),lit*vec3(1.,.93,.82),smoothstep(-.12,.2,slope+(high-.5)*.45));
  // Between them it is deep.
  sheet=mix(mix(top,low,.45)*.8,sheet,smoothstep(.24,.5,high));
  return mix(c,sheet,smoothstep(.0,.22,down)*.9);
}
/** The light and the shade on a cloud that lies in the direction d. */
void clouded(vec3 d, out vec3 lit, out vec3 dim, out vec3 air){
  float night=discNight.w;
  air=airAt(vec3(d.x,.05,d.z));
  lit=mix(glow,vec3(bright(glow)),.45)*.92+shade*.4;
  dim=mix(shade*1.15+low*.18,air,.2);
  lit=mix(lit,shade*.75,night);
  dim=mix(dim,mix(top,shade,.3),night);
}`
