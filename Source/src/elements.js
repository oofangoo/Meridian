import * as T from 'three'
import { common } from './surface.js'
export function horizon(scene, u, tex) {
  const sky = new T.Mesh(
    new T.SphereGeometry(78, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...u, viewTex: { value: tex.woods } },
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+dir,1.);gl_Position.z=gl_Position.w*.99999;}`,
      fragmentShader:
        common +
        `
   varying vec3 dir;uniform sampler2D viewTex;
   void main(){
     vec3 d=normalize(dir);
     vec2 uv=vec2(atan(d.z,d.x)/(2.*PI)+.71,asin(d.y)/PI+.542);
     vec3 f=texture2D(viewTex,uv).rgb;float g=dot(f,vec3(.22,.67,.11));
     float sunD=distance(d,sun);
     vec3 haze=mix(air,hemi,.46);
     vec3 col=mix(f*f*vec3(.79,1.,.81)*hemi*1.4+haze*.72,hemi*(1.62+g*.78)+sunColor*.142,smoothstep(.41,.878,g+.56*max(d.y,0.)));
     col+=sunColor*(.013/(.007+sunD*sunD)+.42*pow(sat(dot(d,sun)),6.))*smoothstep(.2,.65,g);
     col+=sunColor*(1.-smoothstep(.009,.012,sunD))*14.;
     gl_FragColor=vec4(col,1.);
   }`,
    }),
  )
  sky.renderOrder = -20
  sky.frustumCulled = false
  scene.add(sky)
  return sky
}
export function waterPlane(scene, u, tex) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...u,
      mosaic: { value: tex.mosaic },
      tracks: { value: Array.from({ length: 8 }, () => new T.Vector3(0, 0, -20)) },
    },
    vertexShader: `varying vec3 pos;varying vec4 projected;void main(){
   pos=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projected=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
    fragmentShader:
      common +
      `
 uniform sampler2D reflection,mosaic;
 uniform vec3 tracks[8];
 varying vec3 pos;varying vec4 projected;
 vec2 waves(vec2 p,float speed){
  return texture2D(noiseMap,p+time*speed*vec2(-.031,.023)).rg-.5;
 }
 vec2 ripple(vec2 q,float age,float size){
   float r=length(q),b=r-age*1.07;
   return sin(b*34.)*exp(-abs(b)*4.)*smoothstep(0.,.12,age)*(1.-smoothstep(0.,size,age))*q/(r+.02);
 }
 void main(){
   vec3 delta=cameraPosition-pos; float d=length(delta);vec3 v=normalize(delta);
   vec2 p=pos.xz;
   vec2 w1=waves(p*.066,.327)+waves(p.yx*.124,-.419).yx*.54;
   vec2 w2=waves(p*.264,.63)+waves(p.yx*.157,-.65).yx;
   float pond=smoothstep(.13,.92,noise(p*.058));
   vec2 off=(w1*.078+w2*.025)*(.44+pond*.88)*(1.+rain*.73);
   for(int j=0;j<8;j++){
     vec3 hit=tracks[j];float age=time-hit.z;
     if(age<4.)off+=ripple(p-hit.xy,age,4.)*.125;
   }
   vec2 cell=floor(p*.539);
   float ph=hash(cell);
   off+=ripple(fract(p*.539)-.5,mod(time*.43+ph*12.,4.),.46)*.082;
   if(rain>.01){
     for(int j=0;j<3;j++){
       vec2 pt=p*1.201+float(j)*.328;float phase=hash(floor(pt));
       off+=ripple(fract(pt)-.5,mod(time*1.32+phase*20.,.839),.46)*.146*rain;
     }
   }
   vec3 n=normalize(vec3(off.x,1.,off.y)),l=normalize(sun);
   float nv=sat(dot(n,v)),s=sunVis(pos,vec3(0.,1.,0.));
   float f=.104+.864*pow(1.-nv,3.18);
   vec2 uv=projected.xy/projected.w*.5+.5;uv.y=1.-uv.y;
   vec2 o=(mat3(viewMatrix)*vec3(off.x,0.,off.y)).xy;
   vec2 st=uv+vec2(o.x,-o.y+off.y*.62)*vec2(.19,.54)*clamp(12./d,.32,1.);
   vec3 reflectionColor=texture2D(reflection,clamp(st,.001,.999)).rgb;
   vec3 floorDP=pos+(refract(-v,n,.751)*1.05);
   vec2 cuv=floorDP.xz*.27;
   vec3 tiles=texture2D(mosaic,cuv+off*.2).rgb;
   float caustic=pow(1.-abs(fract(noise(cuv*.69+time*.018+off*.72)*2.)*2.-1.),9.);
   vec3 under=vec3(.018,.162,.151)*(.4+tiles.g*tiles.g*2.44)*(hemi*.54+sunColor*s*(.086+.094*caustic));
   under+=hemi*vec3(.011,.052,.054);
   float occ=smoothstep(4.1,5.58,length(p))*(1.-smoothstep(4.34,5.43,abs(p.x)))*(1.-smoothstep(11.5,12.57,abs(p.y)));
   under*=.314+.686*occ;
   vec3 c=mix(under,reflectionColor,f);
   float shine=pow(sat(dot(n,normalize(v+l))),1210.);
   c+=sunColor*s*shine*11.;
   gl_FragColor=vec4(c,1.);
 }`,
  })
  const water = new T.Mesh(new T.PlaneGeometry(30, 42), mat)
  water.rotation.x = -Math.PI / 2
  water.renderOrder = 3
  scene.add(water)
  return water
}
export function dust(scene, u, lights) {
  const count = 6700,
    a = new Float32Array(count * 3)
  for (let i = 0; i < a.length; i++) a[i] = Math.random()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(a, 3))
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      common +
      `
   uniform float pixelSize;varying vec3 f;
   void main(){
    float t=time*.363;
    vec3 p=(position-vec3(.5,0.,.5))*vec3(19.,13.,31.);
    p.y=mod(p.y+t*(.058+position.x*.07),13.);
    p.x+=.37*sin(t+p.z);p.z+=.37*sin(t*.57+p.x);
    vec3 q=(lightVP*vec4(p,1.)).xyz*.5+.5;
    float glint=texture(shadowMap0,q)*dynShadow(p);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    float d=gl_Position.w;
    float b=fract(position.z*473.);
    gl_PointSize=pixelSize*clamp((5.+29.*b*b)/d,.91,6.5);
    f=(sunColor*.236*(.078+glint)+night*vec3(1.,.59,.18)*pow(b,6.))*(.476+.339*sin(4.*t+97.*position.y))*(1.-.84*rain)*smoothstep(.3,2.,d);
   }`,
    fragmentShader: `varying vec3 f;void main(){float k=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(f*k*k,1.);}`,
  })
  const points = new T.Points(g, mat)
  points.frustumCulled = false
  points.renderOrder = 5
  scene.add(points)
  const l = new T.BufferGeometry().setFromPoints(lights)
  const lamps = new T.Points(
    l,
    new T.ShaderMaterial({
      uniforms: u,
      blending: T.AdditiveBlending,
      depthTest: true,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float pixelSize;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=clamp(pixelSize*1240./gl_Position.w,3.,256.);gl_Position.z-=.00058;}`,
      fragmentShader: `uniform float rain,night;void main(){float x=2.*length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.283,.05)*(.41+night*.35)*pow(max(1.-x,0.),3.)/(1.+x*6.),1.);}`,
    }),
  )
  lamps.renderOrder = 6
  scene.add(lamps)
  const drops = new T.LineSegments(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms: u,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      vertexColors: false,
      vertexShader: `uniform float time;varying float strength;void main(){
   vec3 p=position;p.y=mod(position.y-time*(7.24+fract(position.x)*4.57),18.);
   float end=mod(float(gl_VertexID),2.);
   p.y+=end*.364;p.x-=p.y*.146+.031*sin(p.z+time);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);strength=(.144-.129*end)*smoothstep(1.,4.,gl_Position.w);
  }`,
      fragmentShader: `uniform float rain;varying float strength;void main(){gl_FragColor=vec4(vec3(.45,.61,.78)*rain*strength,1.);}`,
    }),
  )
  let dr = []
  for (let i = 0; i < 6600; i++) {
    let p = [Math.random() * 22 - 11, Math.random() * 18, Math.random() * 34 - 17]
    dr.push(...p, ...p)
  }
  drops.geometry.setAttribute('position', new T.Float32BufferAttribute(dr, 3))
  drops.renderOrder = 7
  scene.add(drops)
  return { points, lamps, drops }
}
