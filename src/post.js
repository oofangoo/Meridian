import * as T from 'three'
import { common } from './surface.js'
export function createPost(gl, shared) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  camera.position.z = 1
  quad.frustumCulled = false
  const target = (depth = false) => {
    let a = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: depth })
    if (depth) a.depthTexture = new T.DepthTexture(8, 8, T.UnsignedIntType)
    return a
  }
  let original = target(true),
    fog = target(),
    bloom = Array.from({ length: 5 }, () => target())
  const u = {
    ...shared,
    colorBuffer: { value: original.texture },
    sceneDepth: { value: original.depthTexture },
    rays: { value: fog.texture },
    eye: { value: new T.Vector3() },
    invVP: { value: new T.Matrix4() },
    size: { value: new T.Vector2() },
    steps: { value: 36 },
    exposure: { value: 1 },
    vignette: { value: 1 },
  }
  function pass(uniforms, fragmentShader) {
    return new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 st;` + fragmentShader,
      depthTest: false,
      depthWrite: false,
    })
  }
  const world = `
 uniform sampler2D sceneDepth;
 uniform mat4 invVP;
 uniform vec3 eye;
 uniform vec2 size;
 float readDepth(vec2 uv){return texture2D(sceneDepth,uv).x;}
 float linearZ(float z){return .06/(1.-z*.9995);}
 vec3 worldPos(vec2 uv,float z){
   vec4 a=invVP*vec4(uv*2.-1.,z*2.-1.,1.);
   return a.xyz/a.w;
 }`
  const scatter = pass(
    u,
    common +
      world +
      `
   uniform int steps;
   void main(){
    float depth=readDepth(st);
    vec3 p=worldPos(st,depth);
    float viewZ=linearZ(depth);
    vec3 dir=normalize(p-eye);
    float d=min(length(p-eye),35.);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float scatter=0.;
    float stepL=d/float(steps);
    vec3 dp=dir*stepL;
    vec3 loc=eye+dp*jitter;
    vec3 sm=(lightVP*vec4(loc,1.)).xyz*.5+.5;
    vec3 ds=(lightVP*vec4(dp,0.)).xyz*.5;
    for(int i=0;i<64;i++){
     if(i>=steps)break;
     float visibility=texture(shadowMap0,sm)*dynShadow(loc);
     scatter+=visibility*(1.+.26*clamp(2.-loc.y,0.,2.))/(1.+float(i)*stepL*.038);
     loc+=dp;sm+=ds;
    }
    float mu=sat(dot(sun,dir));
    float angle=.27+1.25*pow(mu,6.)+1.64*pow(mu,26.);
    float beam=angle*scatter*stepL*(.0057+rain*.008+night*.007);
    gl_FragColor=vec4(sunColor*beam,viewZ);
   }`,
  )
  const blur = bloom.map((item, i) =>
    pass(
      {
        src: { value: i ? bloom[i - 1].texture : original.texture },
        radius: { value: new T.Vector2() },
      },
      `
   uniform sampler2D src;uniform vec2 radius;
   vec3 tap(vec2 o){
     vec3 c=texture2D(src,st+o*radius).rgb;
     ` +
        (i ? '' : 'c=clamp(c-.77,vec3(0.),vec3(11.));') +
        `
     return c;
   }
   void main(){gl_FragColor=vec4((tap(vec2(0.))*4.+tap(vec2(1.,1.))+tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.)))*.125,1.);}
 `,
    ),
  )
  for (let i = 0; i < bloom.length; i++) u['bl' + i] = { value: bloom[i].texture }
  const finish = pass(
    u,
    common +
      world +
      `
 uniform sampler2D colorBuffer,rays,bl0,bl1,bl2,bl3,bl4;
 uniform float exposure,vignette;
 vec3 tone(vec3 c){
   c=clamp(c*.83,0.,64.);
   c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
   return pow(c,vec3(.4545));
 }
 float nearOcc(vec2 delta,float z,float range){
   float rel=(z-linearZ(readDepth(st+delta)))/range;
   return clamp(rel,-.6,.6)*clamp(1.3-abs(rel)*.62,0.,1.);
 }
 void main(){
   float depth=readDepth(st),z=linearZ(depth);
   vec2 pix=1./size;
   vec3 hdr=texture2D(colorBuffer,st).rgb;
   float rnd=hash(gl_FragCoord.xy);
   float ao=0.;
   if(z<44.){
    float a=rnd*3.14;vec2 dir=vec2(cos(a),sin(a));
    for(int j=0;j<8;j++){
      float rad=.011+.30*sq((float(j)+rnd)/8.);
      vec2 o=dir*pix*min(75.,1.+size.y*rad/z);
      float range=rad*2.42;
      ao+=max(0.,nearOcc(o,z,range)+nearOcc(-o,z,range)-.036);
      dir=mat2(.362,-.932,.932,.362)*dir;
    }
   }
   hdr*=max(.32,1.-.208*ao);
   vec3 scatter=vec3(0.);
   float weight=.0001;
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
     vec4 f=texture2D(rays,st+vec2(x,y)*pix*1.77);
     float w=.011+1./(1.+float(x*x+y*y)*.89+64.*abs(f.a-z)/max(1.,z));
     scatter+=w*f.rgb;weight+=w;
   }
   hdr+=scatter/weight;
   vec3 bloom=texture2D(bl0,st).rgb*.031+texture2D(bl1,st).rgb*.047+texture2D(bl2,st).rgb*.078+texture2D(bl3,st).rgb*.125+texture2D(bl4,st).rgb*.223;
   hdr+=bloom;
   vec2 rad=st-.5;
   float corner=dot(rad,rad);
   hdr*=exposure*(.82+.26*rain+.18*night)*(1.-smoothstep(.02,.68,corner)*.73*vignette);
   hdr*=vec3(1.025,1.,.966);
   vec3 c=tone(hdr);
   float lum=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(lum),c,1.064);
   c+=vec3(-.013,.015,.027)*pow(1.-lum,1.9)+vec3(.009,.004,-.016)*lum;
   c=vec3(.5)+(c-.5)*1.11;
   c+=(rnd-.5)*.021;
   gl_FragColor=vec4(c,1.);
 }`,
  )
  function draw(mat, target) {
    quad.material = mat
    gl.setRenderTarget(target)
    gl.render(quad, camera)
  }
  return {
    original,
    u,
    resize(w, h, quality) {
      let msaa = quality > 1 ? 4 : 0
      if (msaa !== original.samples) {
        original.samples = msaa
        original.dispose()
      }
      original.setSize(w, h)
      u.size.value.set(w, h)
      u.steps.value = quality == 0 ? 20 : quality == 1 ? 36 : 56
      let scl = quality == 2 ? 0.55 : quality == 1 ? 0.445 : 0.315
      fog.setSize(Math.ceil(w * scl), Math.ceil(h * scl))
      bloom.forEach((t, i) => {
        let f = 1 / 2 ** (i + 1)
        t.setSize(Math.ceil(w * f), Math.ceil(h * f))
        blur[i].uniforms.radius.value.set(0.82 / t.width, 0.82 / t.height)
      })
    },
    render(cam) {
      u.invVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse)
      u.eye.value.copy(cam.position)
      draw(scatter, fog)
      for (let i = 0; i < bloom.length; i++) draw(blur[i], bloom[i])
      draw(finish, null)
    },
  }
}
