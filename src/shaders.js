// The studio is defined analytically. Reflections follow the actual normals of
// the rolled edge, the concentric pressings in the tin and the spoon.
export const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal, vPoint;
  void main() {
    vPoint = position;
    vNormal = normalMatrix * normal;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`

const studio = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal, vPoint;
  float grain(vec2 v) {
    vec3 p = fract(vec3(v.xyx) * vec3(0.1031,0.1030,0.0973));
    p += dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float glow(float x,float width) {
    return exp(-x*x/(width*width));
  }
  float panel(float a,float c,float w,float blur) {
    return 1. - smoothstep(w-blur,w+blur,abs(a-c));
  }
  vec3 chrome(vec3 n) {
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    float a=atan(r.x,r.z);
    float b=asin(clamp(r.y,-1.,1.));
    float orbit=a+b*.13;
    vec3 sky=mix(vec3(.23,.215,.18),vec3(.62,.69,.78),smoothstep(-.4,.48,b));
    vec3 c=sky * (.58+.35*cos(orbit*4.8+.45));
    c+=vec3(.33,.31,.285)*panel(orbit,0.,.75,.21);
    c+=vec3(.86,.85,.82)*panel(orbit,-1.23,.3,.085);
    c+=vec3(.34,.32,.3)*panel(orbit,-1.71,.075,.03);
    c+=vec3(.9,.94,.98)*panel(orbit,.6,.19,.09);
    c+=vec3(.64,.66,.69)*panel(orbit,1.9,.13,.048);
    c+=vec3(.7,.74,.77)*panel(orbit,2.52,.23,.22);
    c+=vec3(.53,.55,.57)*panel(orbit,-2.62,.31,.16);
    c*=1.-.91*panel(orbit,.27,.078,.048);
    c*=1.-.75*panel(orbit,-.76,.062,.025);
    c+=vec3(.72,.74,.76)*glow(b-.96,.19);
    c+=vec3(.73,.7,.67)*glow(b+.72,.21);
    c+=vec3(.52,.5,.5)*glow(b+1.31,.1);
    c*=.93-.54*glow(b+.32,.1);
    c+=vec3(.08,.082,.09);
    return c;
  }`

export const metal =
  studio +
  /* glsl */ `
  uniform float disk;
  void main() {
    vec3 n=normalize(vNormal);
    if(!gl_FrontFacing) n=-n;
    float radial=length(vPoint.xz);
    float stripes=sin(vPoint.y*1500.)*.014;
    vec3 c=chrome(n);
    if(disk>.5) {
      float phi=atan(vPoint.z,vPoint.x);
      float rings=(sin(radial*1821.)*.17+sin(radial*420.)*.21+grain(vec2(floor(radial*1200.),2.))-.5)*.033;
      float sun=cos(phi*2.-.74);
      float brushed=.63+sun*.126+pow(max(sun,0.),13.)*.19+sin(phi*6.2)*.034+rings;
      float face=clamp(1.0-abs(dFdx(vPoint.y))*112.-abs(dFdy(vPoint.y))*112.,0.,1.);
      c=mix(c,vec3(.985,1.,1.025)*brushed,face*.92);
      c*=1.-.52*smoothstep(.85,.981,radial);
      c+=.7*rings;
    }
    c+=(grain(gl_FragCoord.xy)-.5)*.05+stripes;
    gl_FragColor=vec4(c,1.);
  }`

export const print =
  studio +
  /* glsl */ `
  uniform sampler2D paper;
  uniform float open;
  void main(){
    vec3 n=normalize(vNormal);
    vec3 dye=texture2D(paper,vUv).rgb;
    float facing=max(0.,dot(n,vec3(0.,0.,1.)));
    float light=max(0.,dot(n,normalize(vec3(-.54,.56,1.))));
    float shade=.38+.25*sqrt(facing)+.415*light;
    float edge=min(vUv.y,1.-vUv.y);
    shade*=1.-.25*exp(-155.*edge);
    float across=dot(n,normalize(vec3(1.,-.12,0.)));
    float highlight=.13*glow(across+.54,.225)+.044*glow(across-.82,.13);
    vec3 rgb=dye*shade+highlight*vec3(1.,.98,.96);
    rgb+=vec3(.135,.19,.29)*pow(1.-facing,3.8);
    rgb*=mix(vec3(.74,.82,.955),vec3(1.),smoothstep(0.,.82,facing));
    rgb=mix(rgb,dye,open);
    gl_FragColor=vec4(rgb,1.);
  }`

export const cream =
  studio +
  /* glsl */ `
  uniform float clock, ripple, pool;
  uniform vec4 spoonPose;
  void main() {
    float radial=length(vPoint.xz);
    vec3 n=normalize(vNormal);
    float phi=atan(vPoint.z,vPoint.x);
    float twist=radial*13.+phi*2.;
    vec2 delta=vPoint.xz-vec2(-.37,.23);
    float d=length(delta);
    float wave=sin(d*29.-clock*4.)*.044*ripple*exp(-d*.79);
    vec2 curl=vec2(cos(phi+1.),sin(phi+1.));
    n=normalize(n+vec3(wave+curl.x*.04,0.,-wave+curl.y*.05)*pool);
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    vec3 c=mix(vec3(.74,.487,.18),vec3(.997,.909,.712),smoothstep(-.56,1.,dot(n,normalize(vec3(-.57,.82,.59)))));
    c+=vec3(.12,.097,.068)*pow(max(0.,n.z),4.);
    c+=vec3(.99,.97,.92)*(glow(r.x+.5,.24)*glow(r.y-.5,.16)*.65+glow(r.y-.2,.09)*glow(r.x-.65,.4)*.68);
    c+=glow(r.y-.97,.08)*.29;
    if(pool<-.5){
      float a=dot(normalize(n.xz),vec2(.94,.341));
      c=mix(vec3(.79,.568,.277),vec3(1.,.877,.646),.64-a*.38);
      c+=glow(a+.65,.12)*.18+glow(a-.47,.21)*.07;
      c+=.079*smoothstep(.87,1.,abs(a));
    }else if(pool<.5){
      c=mix(vec3(.93,.715,.391),vec3(1.,.926,.74),clamp(n.z,.0,1.));
      c+=.176*glow(r.x+.415,.18)*glow(r.y-.5,.16);
      c+=.067*glow(r.x-.114,.24);
      c-=vec3(.04,.083,.086)*smoothstep(.72,.92,length(vPoint.xz*vec2(2.,3.)));
    }else{
      float edge=smoothstep(.7,1.,radial);
      float focus=cos(phi+.4);
      c=mix(vec3(.98,.86,.648),vec3(1.,.945,.794),.5+.43*focus);
      c+=.014*sin(twist)*radial+wave*.48;
      c-=vec3(.084,.152,.19)*edge*(1.+.45*sin(phi));
      c-=.125*smoothstep(.935,.995,radial);
      c+=.2*glow(radial-.956,.017)*(.62+.52*sin(phi*3.1));
      c+=.174*glow(radial-(.9+.023*cos(phi*3.)),.015)*glow(phi+2.5,.4);
      c+=.14*glow(d-.19,.041)*ripple;
      c+=.081*glow(d-.29,.028)*ripple;
      vec2 uv=vPoint.xz-spoonPose.xy-vec2(.06,.046);
      float angle=spoonPose.z;
      uv=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*uv;
      float shadow=1.-smoothstep(.72,1.36,length(uv*vec2(1.75,2.52)));
      float shade=max(shadow,(1.-smoothstep(.02,.17,abs(uv.y)))*step(.25,uv.x));
      c-=shade*vec3(.12,.168,.21)*(1.-spoonPose.w);
      c-=vec3(.067,.10,.118)*glow(d,.155)*ripple;
    }
    gl_FragColor=vec4(c,1.);
  }`
