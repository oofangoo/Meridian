import * as T from 'three'
import { V } from './geometry.js'
export const common = `
uniform float time, night, rain, capture, mirror;
uniform vec3 sun, sunColor, hemi, air;
uniform sampler2D noiseMap;
uniform sampler2DShadow shadowMap0, shadowMap1;
uniform mat4 lightVP, dynamicVP;
const float PI=3.14159265;
float sq(float v){return v*v;}
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){return texture2D(noiseMap,p).b;}
float dynShadow(vec3 p){
 vec3 s=(dynamicVP*vec4(p,1.)).xyz*.5+.5;
 if(max(abs(s.x-.5),abs(s.y-.5))>.498||s.z>1.||s.z<0.||capture>.5)return 1.;
 return texture(shadowMap1,s);
}
float sunVis(vec3 p,vec3 n){
 vec3 s=(lightVP*vec4(p+n*.019,1.)).xyz*.5+.5;
 if(max(abs(s.x-.5),abs(s.y-.5))>.499)return 1.;
 s.z-=.000095;
 vec2 off=vec2(.00034,.00014);
 float shadow=.25*(texture(shadowMap0,s+vec3(off,0.))+texture(shadowMap0,s-vec3(off,0.))+texture(shadowMap0,s+vec3(-off.y,off.x,0.))+texture(shadowMap0,s+vec3(off.y,-off.x,0.)));
 return shadow*dynShadow(p+sun*.008+n*.01);
}
vec3 atmos(vec3 c,float d,vec3 ray){
 float e=exp(-d*(.014+.018*rain));
 float sc=pow(max(0.,dot(sun,ray)),5.);
 return mix(air+sunColor*sc*.018,c,e);
}
`
const vary = `
varying vec3 N,P,shade;
varying vec2 uv0;
`
const vert =
  `
uniform float time,kind,rain;
` +
  vary +
  `
void main(){
 uv0=uv;shade=color;
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=mat3(modelMatrix)*normal;
 if(kind==1.||kind==5.){
    float wave=sin(time*1.1+P.z*1.31+P.y*.46+P.x*.4)+.5*sin(time*2.21+P.z*.9+P.x*2.3);
    float f=kind==1.?.027:.29*pow(1.-uv.y,2.);
    P.xz+=vec2(.66,1.)*wave*f*(1.+rain);
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const frag =
  common +
  vary +
  `
uniform sampler2D baseMap,normalMap,detailMap,pattern;
uniform samplerCube probe;
uniform vec3 tint;
uniform float tile,metal,rough,kind,bump,baked;
vec3 perturb(vec3 normal,vec2 coords,vec2 deriv){
 vec3 ex=dFdx(P),ey=dFdy(P);
 vec2 sx=dFdx(coords),sy=dFdy(coords);
 vec3 px=cross(ey,normal),py=cross(normal,ex);
 vec3 t=px*sx.x+py*sy.x;
 vec3 b=px*sx.y+py*sy.y;
 return normalize(normal+(t*deriv.x+b*deriv.y)*inversesqrt(max(1.e-14,max(dot(t,t),dot(b,b)))));
}
vec3 lamp(vec3 p,vec3 n,vec3 refl,float r){
 vec3 a=p-abs(P);vec3 l=normalize(a+vec3(.00001));
 return vec3(1.,.326,.063)*(max(.0,dot(l,n))+.09+pow(max(0.,dot(l,refl)),32.)*(1.7-r))/(.26+dot(a,a));
}
void main(){
 if(mirror>0.&&P.y<-.018)discard;
 vec2 coords=uv0*tile;
 vec4 tex=texture2D(baseMap,coords);
 vec3 rawN=normalize(gl_FrontFacing?N:-N),n=rawN;
 vec3 eye=cameraPosition-P;
 float dist=length(eye);vec3 v=eye/dist;
 vec3 base=tint*shade;
 float r=rough,mt=metal,glow=0.,trans=0.,wet=0.;
 vec2 patUV=P.xz*.089+vec2(.035,.083)*P.y;
 float grime=noise(patUV);
 if(kind==6.){
   vec2 a=abs(uv0-.5);
   float seal=pow(sat(2.*max(a.x,a.y)),14.);
   vec3 sheet=vec3(.59,.857,.86)*(.33+.48*tex.b+.45*noise(uv0*.5))*(1.-.73*seal)*shade;
   vec3 sky=hemi*1.37+sunColor*.081;
   gl_FragColor=vec4(atmos(sheet*sky,dist,-v),1.);return;
 }else if(kind==1.){
    if(tex.a<.39||dist<.33)discard;
    base*=tex.rgb*tex.rgb*1.46;
    trans=.87;
 }else if(kind==4.){
    base*=mix(vec3(3.66,1.46,.285),vec3(12.,4.6,.969),max(night,rain*.51));
    base*=.86+.14*sin(uv0.x*3.)+.38*pow(sat(1.-abs(fract(uv0.y)*2.-1.)),3.);
    gl_FragColor=vec4(atmos(base,dist,-v),1.);return;
 }else{
    vec3 detail=texture2D(normalMap,coords).rgb;
    vec2 perturbation=(detail.xy*2.-1.)*bump;
    float age=smoothstep(.21,.8,tex.r-.47*tex.g+detail.x*.32);
    float engraving=0.;
    if(kind==2.||kind==3.||kind==5.){
      vec3 patternCol=texture2D(pattern,uv0).rgb;
      engraving=patternCol.g;
      float land=smoothstep(.12,.83,patternCol.r);
      if(kind==2.){
        base=mix(vec3(.012,.087,.118)*(.58+tex.g*1.04),vec3(.88,.475,.144)*(.68+tex.g*1.22),land);
        base=mix(base,vec3(1.,.725,.315),engraving);
        r=mix(.27,.41,land)+.22*(detail.b-.47);mt=.76;
        glow=(.61+night*.36)*engraving+land*(.061+night*.12);
      }else if(kind==3.){
        base=mix(vec3(.018,.014,.009),vec3(1.,.61,.201),engraving);
        mt=.75;glow=.92*engraving;
      }else{
        base=mix(vec3(.365,.014,.012)*(.52+tex.g*1.26),vec3(.89,.455,.109),engraving)*shade;
        mt=engraving*.64;trans=.3;
        if(uv0.y<.058*(.4+grime)*(.35+hash(vec2(floor(uv0.x*190.),0.))))discard;
      }
      perturbation+=vec2(dFdx(land),dFdy(land))*.32;
    }else if(mt>.44){
      float scar=smoothstep(.365,.59,tex.r-tex.g*.7+detail.g*.21);
      base*=.67+.66*tex.g+.18*grime;
      base=mix(base,base*vec3(.11,.27,.43)+vec3(.022,.071,.056),scar*.89);
      r=clamp(r+.26*(detail.b-.52)+.27*scar,.18,.78);
      mt-=.35*scar;
    }else{
      base*=tex.rgb*tex.rgb;
      float stain=texture2D(detailMap,((P.xz+P.yy*vec2(.131,.68))*.216)).r;
      float erode=smoothstep(.46,.85,(.6*stain+grime*.78))*smoothstep(.08,.49,rawN.y+.24);
      base=mix(base,base*vec3(.36,.447,.108),erode*.9);
      base*=.72+.41*stain+.18*grime;
      r=r*(detail.b*.59+.55);
      wet=1.-smoothstep(.06,.47,P.y-grime*.16);
      wet=max(wet,(.26+.664*rain)*smoothstep(.056,.45,grime)*max(0.,rawN.y));
      r=mix(r,.15,wet);base*=1.-.34*wet;
    }
    n=perturb(rawN,coords,perturbation);
 }
 vec3 l=sun;
 float nl=sat(dot(n,l)),nv=max(.02,dot(n,v));
 vec3 h=normalize(v+l),refl=reflect(-v,n);
 float vh=sat(dot(h,v)),nh=sat(dot(h,n));
 r=clamp(r,.115,.95);
 float s=sunVis(P,rawN);
 float pp=sq(sq(max(.184,r)));
 float D=pp/(PI*sq(nh*nh*(pp-1.)+1.));
 float k=sq(r+1.)*.125;
 float G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
 vec3 f0=mix(vec3(.042),base,mt);
 vec3 F=mix(f0,vec3(1.),pow(1.-vh,5.));
 vec3 direct=((1.-mt)*base*(1./PI)+D*G*F)*nl;
 direct+=trans*base*(max(.0,dot(-n,l))*.45+.61*pow(sat(dot(-l,v)),5.));
 vec3 col=direct*sunColor*s;
 if(kind==1.)col+=base*sunColor*s*.065;
 float ylight=sat(P.y*.081),sideLight=smoothstep(3.,9.,abs(P.x));
 float ao=.52+.35*ylight+.14*sideLight+.08*s;
 ao*=.65+.35*smoothstep(-.12,.72,P.y);
 vec3 sky=hemi*(.56+.46*n.y+.131*max(dot(n,vec3(.4,.2,-.62)),0.));
 vec3 bounce=vec3(1.,.577,.274)*sunColor.r*.014*(.64+.24*(1.-n.y)+.42*max(0.,-dot(n,l)));
 vec3 ambient=(sky+bounce)*ao;
 col+=(base*(1.-mt)+f0*.139)*ambient;
 if(capture<.5&&(mt>.31||r<.5)){
    vec3 ref=textureCubeLodEXT(probe,refl,max(0.,r*5.7-baked)).rgb;
    vec3 fr=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);
    col+=ref*fr*(1.-.52*r)*mix(ao,1.,mt)*(.389+mt*.438);
 }
 float z=clamp(floor(abs(P.z)/6.2+.5)*6.2,0.,12.4);
 vec3 warm=lamp(vec3(8.261,3.723,z),n,refl,r)+lamp(vec3(7.062,2.125,z),n,refl,r)*.57;
 warm+=lamp(vec3(4.55,2.213,13.6),n,refl,r);
 col+=warm*(base+.137)*(.38+night*3.44+rain*.9);
 if(kind==2.)col+=vec3(.002,.017,.023)*(1.-s);
 col+=vec3(1.,.579,.174)*glow;
 col*=1.-.4*(1.-smoothstep(-.2,.092,P.y));
 gl_FragColor=vec4(atmos(col,dist,-v),1.);
}
`
const shadowFrag =
  vary +
  `
uniform float kind;
uniform sampler2D baseMap;
void main(){
 if(kind==1.&&texture2D(baseMap,uv0).a<.44)discard;
 gl_FragColor=vec4(1.);
}`
export function surfaces(textures, uniforms) {
  let map = {}
  function make(name, src, color, tile, mt, r, bump = 1, kind = 0, pattern = null) {
    const u = {
      ...uniforms,
      kind: { value: kind },
      tint: { value: V(...color) },
      tile: { value: tile },
      metal: { value: mt },
      rough: { value: r },
      bump: { value: bump },
      pattern: { value: textures[pattern] || textures.noise },
      baseMap: { value: textures[src] },
      normalMap: { value: textures[src + '-n'] || textures.noise },
      detailMap: { value: textures.moss },
    }
    const opts = { vertexShader: vert, uniforms: u, side: T.DoubleSide, vertexColors: true }
    const mat = new T.ShaderMaterial({ ...opts, fragmentShader: frag })
    const depth = new T.ShaderMaterial({ ...opts, fragmentShader: shadowFrag, colorWrite: false })
    mat.userData.depth = depth
    depth.userData.surface = mat
    map[name] = { mat, tile: kind !== 1 && kind !== 2 && kind !== 3 && kind !== 5 && kind !== 6 }
  }
  make('stem', 'moss', [0.338, 0.41, 0.2], 1, 0, 0.77)
  make('grass', 'moss', [0.85, 1.18, 0.29], 0.23, 0, 0.69)
  make('lily', 'stone', [0.229, 0.612, 0.14], 0.89, 0.07, 0.354, 0.37)
  make('pollen', 'crack', [1.91, 0.737, 0.37], 1, 0, 0.76, 0.4)
  make('blossom', 'stone', [2.71, 1.36, 1.83], 1, 0, 0.58, 0.23)
  make('glass', 'stone', [0.97, 1, 1], 1, 0, 0.76, 0.4, 6)
  make('stone', 'stone', [1.17, 1.09, 0.96], 0.514, 0, 0.66, 0.96)
  make('slate', 'slate', [0.626, 0.695, 0.72], 0.52, 0.09, 0.46, 0.8)
  make('brick', 'brick', [0.91, 0.962, 0.96], 0.275, 0, 0.76, 1.03)
  make('floor', 'floor', [1.26, 1.13, 1.08], 0.289, 0.03, 0.58, 0.77)
  make('mosaic', 'mosaic', [1.38, 1.31, 1.18], 0.57, 0.12, 0.49, 1.2)
  make('iron', 'metal', [0.065, 0.085, 0.082], 0.95, 0.61, 0.44, 0.41)
  make('bronze', 'metal', [0.205, 0.124, 0.05], 0.826, 0.68, 0.362, 0.346)
  make('black', 'metal', [0.036, 0.049, 0.045], 0.68, 0.74, 0.288, 0.27)
  make('gold', 'metal', [0.998, 0.601, 0.211], 1.06, 0.86, 0.266, 0.201)
  make('brass', 'metal', [0.58, 0.284, 0.081], 1.31, 0.79, 0.338, 0.329)
  make('gem', 'slate', [0.089, 0.542, 0.728], 1, 0.47, 0.16, 0.097)
  make('moss', 'moss', [0.741, 0.81, 0.452], 0.79, 0, 0.88)
  make('earth', 'metal', [1, 1, 1], 5, 0.76, 0.3, 0.268, 2, 'globe')
  make('dial', 'metal', [1, 0.8, 0.5], 12, 0.68, 0.342, 0.163, 3, 'band')
  make('light', 'metal', [1, 1, 1], 1, 0, 1, 0, 4)
  make('flag', 'crack', [1, 1, 1], 3, 0, 0.68, 0.38, 5, 'cloth')
  for (let s of ['fern', 'leaves', 'vine', 'branch'])
    make(s, s, [0.94, 1.24, 0.76], 1, 0, 0.61, 0, 1)
  return map
}
