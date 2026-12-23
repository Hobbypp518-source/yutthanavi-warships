// Sky, sea, islands and light.
import * as THREE from 'three';
import { clamp, lerp, smooth, rng, noise, fbm, ridged, waterTexture, noiseTexture } from './util.js';

export const HALF = 3200;               // battle area half-size, metres
const C = h => new THREE.Color(h);

export const MOODS = {
  arctic: { name: 'พายุอาร์กติก', sun: [-.62, .44, -.64], sunCol: 0xdfe9ff, sunI: 3.1, zenith: 0x10151f, horizon: 0x66798f, cloudLit: 0x96a5b8, cloudDark: 0x1a212c, glow: 0x9fb8d8, cover: .62, disc: 0, deep: 0x04172e, scatter: 0x0d4a68, fog: 0x55677c, fogD: .000105, env: 1.25, fill: 1.25, sea: 1.15, snow: 1, shoal: 0x1f6f86, exposure: 1.22 },
  sunset: { name: 'อาทิตย์อัสดง', sun: [-.74, .16, -.66], sunCol: 0xffc391, sunI: 4.0, zenith: 0x25365c, horizon: 0xc48f7c, cloudLit: 0xffa566, cloudDark: 0x39364e, glow: 0xff8a3c, cover: .46, disc: 1, deep: 0x06182c, scatter: 0x1a4a5c, fog: 0xa8796a, fogD: .00009, env: 1, fill: 1.1, sea: .85, snow: .25, shoal: 0x3b7f7c, exposure: .95 },
  clear: { name: 'เช้าฟ้าใส', sun: [-.5, .62, -.6], sunCol: 0xfff1da, sunI: 4.2, zenith: 0x1f5396, horizon: 0xa9c8de, cloudLit: 0xffffff, cloudDark: 0xb4c6d8, glow: 0xffe9c8, cover: .27, disc: 1, deep: 0x07263d, scatter: 0x0f6f86, fog: 0x9dbdd4, fogD: .00008, env: .85, fill: .9, sea: .75, snow: 0, shoal: 0x2c9aa0, exposure: .92 },
  tropic: { name: 'อันดามัน', sun: [-.42, .8, -.44], sunCol: 0xfff3e0, sunI: 4.4, zenith: 0x1c62ad, horizon: 0x9fd2e6, cloudLit: 0xffffff, cloudDark: 0xbdd2e2, glow: 0xffeccb, cover: .3, disc: 1, deep: 0x04324f, scatter: 0x0d8fa0, fog: 0xa3cfe0, fogD: .00006, env: .85, fill: .95, sea: .55, snow: -1, shoal: 0x1fc4b8, exposure: .92 },
  storm: { name: 'มรสุม', sun: [-.5, .5, -.7], sunCol: 0xb9c8d8, sunI: 1.7, zenith: 0x1a2129, horizon: 0x59666f, cloudLit: 0x74818c, cloudDark: 0x20272e, glow: 0x7f909c, cover: .86, disc: 0, deep: 0x07202a, scatter: 0x1a5560, fog: 0x57646d, fogD: .00019, env: 1.2, fill: 1.3, sea: 1.75, snow: -.6, shoal: 0x2f6a6a, exposure: 1.25, rain: 1 },
  night: { name: 'คืนจันทร์', sun: [-.6, .36, -.72], sunCol: 0x9db8ea, sunI: 1.5, zenith: 0x050a18, horizon: 0x16243d, cloudLit: 0x4a5d80, cloudDark: 0x0a101c, glow: 0x4d6ea8, cover: .4, disc: 0, deep: 0x020b18, scatter: 0x0a2c42, fog: 0x142036, fogD: .00009, env: 1.5, fill: 1.2, sea: .9, snow: .8, shoal: 0x124a5a, exposure: 1.75, night: 1 }
};

const SKY_FRAG = /*glsl*/`
varying vec3 vD; uniform vec3 sunDir,zenith,horizon,cloudLit,cloudDark,glow,sunCol; uniform float cover,disc,night; uniform sampler2D n3t;
#define H0 900.
#define H1 2700.
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p,int o){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<8;i++){if(i>=o)break;s+=a*n2(p);p=m*p;a*=.5;}return s;}
float dens(vec2 p,int o){vec2 q=p+vec2(fb(p*.7+3.1,4),fb(p*.7+9.7,4))*1.5;return fb(q,o);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 rg=textureLod(n3t,(i.xy+vec2(37.,239.)*i.z+f.xy+.5)/256.,0.).yx;return mix(rg.x,rg.y,f.z);}
float map3(vec3 p,int o){float hp=(p.y-H0)/(H1-H0); if(hp<0.||hp>1.)return 0.; vec3 q=p*.00072+vec3(11.3,0.,4.1); float s=0.,a=.53; for(int i=0;i<5;i++){if(i>=o)break; s+=a*n3(q); q=q*2.13+vec3(1.7,.3,5.1); a*=.5;} if(o<4)s+=.066; float top=.45+.55*n3(p*.00025+3.); float sh=smoothstep(0.,.12,hp)*smoothstep(top,top*.45,hp); return clamp((s-mix(.70,.36,cover)-(1.-sh)*.3)*4.2,0.,1.);}
void main(){
  vec3 d=normalize(vD); float up=max(d.y,0.); float sd=max(dot(d,sunDir),0.);
  vec3 col=mix(horizon,zenith,1.-exp(-up*4.2));
  col+=glow*(pow(sd,6.)*.28+pow(sd,48.)*.5)*(1.-up*.4);
  col+=glow*.22*exp(-up*9.)*pow(sd,2.);
  col+=sunCol*disc*smoothstep(.99955,.9998,sd)*22.;
  if(night>0.){vec3 g=floor(d*210.); float h=h2(g.xy+g.z*7.13); vec3 q=fract(d*210.)-.5; col+=vec3(.8,.9,1.)*step(.9972,h)*smoothstep(.45,.05,length(q))*night*(.4+3.*fract(h*913.))*smoothstep(0.,.2,up); col+=sunCol*night*(smoothstep(.99935,.99955,sd)*(2.2+.8*n2(d.xy*140.))+pow(sd,900.)*.35);}
  // thin high cloud, then a ray-marched cumulus layer lit towards the sun
  {vec2 p=d.xz/(up+.07)*.8+17.; float c=dens(p,7),th=1.-cover+.02; float a=smoothstep(th,th+.3,c)*smoothstep(.02,.16,up)*.42; col=mix(col,mix(cloudDark,cloudLit,.72)+glow*pow(sd,5.)*.5,a);}
  if(d.y>.012){
    float t0=H0/d.y,t1=H1/d.y,len=min(t1-t0,11000.),dt=len/32.,t=t0+dt*(.25+.5*h2(gl_FragCoord.xy*.37)),T=1.; vec3 L=vec3(0.); float ph=mix(.75,1.,sd*.5+.5)+.9*pow(sd,14.)+.35*pow(sd,3.);
    for(int i=0;i<32;i++){ vec3 p=d*t; float e=map3(p,5); if(e>.01){ float l=0.; for(int j=1;j<5;j++)l+=map3(p+sunDir*float(j*j)*42.,3)*float(2*j-1); float hp=(p.y-H0)/(H1-H0); float li=exp(-l*.62)*.85+exp(-l*.16)*.22; li*=1.-.45*exp(-e*4.); vec3 c=cloudLit*li*ph*2.+cloudDark*(.45+.75*hp)+glow*pow(sd,8.)*li*.6; float a=1.-exp(-e*dt*.011); float fg=exp(-t/21000.); c=mix(horizon+glow*.25*pow(sd,4.),c,fg); L+=c*a*T; T*=1.-a; if(T<.02)break; } t+=dt; }
    col=mix(col,L+col*T,smoothstep(.012,.05,d.y)); }
  col=mix(col,horizon+glow*.25*pow(sd,4.),exp(-up*26.)*.8);
  if(d.y<0.)col*=mix(1.,.35,smoothstep(0.,-.25,d.y));
  gl_FragColor=vec4(col,1.);
}`;

const WAVES = [[190, .52, .1], [131, .44, -.35], [89, .36, .5], [61, .27, -.15], [43, .19, .75], [30, .13, -.7], [21, .085, .3], [14.5, .05, -.4]]
  .map(([L, a, d]) => ({ L, a, k: 6.28318 / L, w: Math.sqrt(9.81 * 6.28318 / L) * .8, x: Math.cos(d + .7), z: Math.sin(d + .7) }));

const OCEAN_VERT = /*glsl*/`
uniform vec4 W[8]; uniform float wA[8]; uniform float time; uniform mat4 texM; varying vec3 vP; varying vec4 vR; varying vec2 vO; varying float vH;
void main(){
  vec3 p=position; p.xz+=floor(cameraPosition.xz/4.)*4.; float r=length(position.xz); float sp=max(r*.04,2.);
  vO=p.xz; float h=0.; vec2 dx=vec2(0.);
  for(int i=0;i<8;i++){float ph=dot(W[i].xy,p.xz)*W[i].z+time*W[i].w; float f=wA[i]*smoothstep(sp*2.,sp*4.5,6.28318/W[i].z); h+=f*sin(ph); dx+=W[i].xy*f*.8*cos(ph);}
  p.y=h; p.xz+=dx; vH=h; vP=p; vR=texM*vec4(p.x,0.,p.z,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const OCEAN_FRAG = /*glsl*/`
#define LAND 3600.
uniform vec4 W[8]; uniform float wA[8]; uniform float time,fogD,wakeH,seaA,hasRefl; uniform vec2 wakeC; uniform vec3 shoal;
uniform sampler2D land,detail,wake,refl; uniform samplerCube sky; uniform vec3 sunDir,sunCol,deep,scatter,ambient; varying vec3 vP; varying vec4 vR; varying vec2 vO; varying float vH;
void main(){
  vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec2 xz=vO; float px=max(length(fwidth(vP.xz)),.01);
  vec2 s=vec2(0.); float crest=0.;
  for(int i=0;i<8;i++){float ph=dot(W[i].xy,xz)*W[i].z+time*W[i].w; float f=1.-smoothstep(.15,.6,px*W[i].z/6.28318); float a=wA[i]*W[i].z; s+=W[i].xy*a*cos(ph)*f*1.5; crest+=wA[i]*sin(ph)*f;}
  vec2 w=vec2(.76,.64)*time;
  vec4 a=texture2D(detail,xz/61.+w*.018), b=texture2D(detail,mat2(.8,.6,-.6,.8)*xz/23.-w.yx*.031), c=texture2D(detail,mat2(.6,-.8,.8,.6)*xz/7.3+w*.07), e=texture2D(detail,xz/190.-w*.009);
  s+=((e.xy-.5)*.42+(a.xy-.5)*.75+(b.xy-.5)*.62+(c.xy-.5)*.36*exp(-dist*.004))*(.55+.45*seaA);
  vec4 wk=vec4(0.); vec2 wu=(vP.xz-wakeC)/wakeH*.5+.5; if(all(greaterThan(wu,vec2(.002)))&&all(lessThan(wu,vec2(.998))))wk=texture2D(wake,wu);
  s*=1.-wk.r*.35; float far=1.-exp(-dist*.0011);
  vec3 N=normalize(vec3(-s.x,1.,-s.y)); float nv=max(dot(N,V),.03);
  float F=.02+.98*pow(1.-nv,5.); F*=mix(1.,.62,far);
  vec3 R=reflect(-V,N); R.y=abs(R.y)+.05*far+.02; vec3 sk=textureLod(sky,R,1.5+far*2.5).rgb;
  if(hasRefl>.5){vec4 rr=texture2D(refl,vR.xy/vR.w+N.xz*vec2(.055,.10)*(1.-far*.7)); sk=mix(sk,rr.rgb/max(rr.a,.001),clamp(rr.a,0.,1.)*.9);}
  float hgt=crest/(1.2*seaA+.2); float sun=max(sunDir.y,.12);
  vec3 body=deep*(.55+.5*ambient)+scatter*(smoothstep(-.4,1.6,hgt+(a.z-.5)*1.5)*.30+pow(max(dot(-V,sunDir)*.5+.5,0.),4.)*max(hgt+.3,0.)*.35)*ambient;
  vec2 lu=vP.xz/float(LAND)*.5+.5; float lh=(all(greaterThan(lu,vec2(0.)))&&all(lessThan(lu,vec2(1.))))?texture2D(land,lu).r*28.-20.:-20.; float shl=smoothstep(-7.5,-1.5,lh);
  body=mix(body,shoal*ambient*(.55+.3*a.z)*.8,shl*.85*(1.-wk.b));
  body*=1.-wk.b*.75; body+=scatter*wk.r*.5*ambient;
  vec3 col=mix(body,sk,F);
  vec3 H=normalize(V+sunDir); float nh=max(dot(N,H),0.); col+=sunCol*(pow(nh,mix(700.,140.,far))*2.6+pow(nh,60.)*.045)*(1.-wk.b);
  float lace=texture2D(detail,xz/34.+s*.08).a*.6+texture2D(detail,xz/11.3-w*.012).a*.6;
  float cap=smoothstep(.62,1.35,hgt+(e.z-.5)*2.4+(a.z-.5)*.9)*seaA*.75*exp(-dist*.00045);
  float surf=smoothstep(-2.8,-.6,lh)*(.55+.45*sin(lh*3.2+time*1.1+a.z*5.)); float m=clamp(wk.r*1.25+cap*.62+surf*.95,0.,1.35); float foam=smoothstep(1.02-m,1.42-m*.72,lace+.34)*step(.01,m);
  foam=max(foam,smoothstep(.72,1.2,wk.r)*(.55+.45*lace));
  vec3 fc=(sunCol*(.10+.16*max(dot(N,sunDir),0.))+ambient*.42)*(.72+.35*lace); col=mix(col,fc,clamp(foam,0.,1.)*.9);
  float fg=1.-exp(-pow(dist*fogD,2.)*1.2); vec3 fd=vec3(-V.x,.012,-V.z); col=mix(col,textureLod(sky,fd,3.).rgb,clamp(fg,0.,1.));
  gl_FragColor=vec4(col,1.);
}`;

// Point-symmetric island layout: both fleets meet the same map.
function cloudNoise() { const S = 256, r = rng(99), v = new Uint8Array(S * S), d = new Uint8Array(S * S * 4); for (let i = 0; i < v.length; i++) v[i] = r() * 256; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; d[i + 1] = v[y * S + x]; d[i] = v[((y + 239) & 255) * S + ((x + 37) & 255)]; } const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
const PAIRS = [[1050, 420, 470, 250, 1], [-1650, 760, 420, 210, 2], [2350, 1250, 360, 190, 3], [250, 1420, 300, 120, 4], [-2500, 1900, 380, 230, 5], [-640, 700, 170, 60, 6], [1700, -640, 160, 55, 7]];

export class World {
  constructor(renderer, scene) {
    this.renderer = renderer; this.scene = scene; this.time = 0;
    this.detail = waterTexture(); this.noiseTex = noiseTexture();
    this.cube = new THREE.WebGLCubeRenderTarget(window.__cube || (matchMedia('(pointer:coarse)').matches ? 512 : 1024), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cubeCam = new THREE.CubeCamera(.1, 10, this.cube);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, toneMapped: false,
      uniforms: Object.fromEntries(['sunDir', 'zenith', 'horizon', 'cloudLit', 'cloudDark', 'glow', 'sunCol', 'cover', 'disc', 'night'].map(k => [k, { value: k == 'sunDir' ? new THREE.Vector3() : ['cover', 'disc', 'night'].includes(k) ? 0 : C(0) }])),
      vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY_FRAG
    });
    this.skyMat.uniforms.n3t = { value: cloudNoise() }; this.skyScene = new THREE.Scene(); this.skyScene.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), this.skyMat));
    this.pmrem = new THREE.PMREMGenerator(renderer);

    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.left = s.camera.bottom = -150; s.camera.right = s.camera.top = 150; s.camera.near = 10; s.camera.far = 900; s.bias = -.0012; s.normalBias = .6;
    this.fill = new THREE.HemisphereLight(0xffffff, 0x223344, 1); scene.add(this.sun, this.sun.target, this.fill);
    scene.fog = new THREE.FogExp2(0xffffff, .0001);
    this.sunDir = new THREE.Vector3();

    this.reflRT = new THREE.WebGLRenderTarget(640, 360, { type: THREE.HalfFloatType });
    this.reflCam = new THREE.PerspectiveCamera(); this.texM = new THREE.Matrix4();
    this.buildOcean(); this.buildTerrain();
  }
  setMood(id) {
    const m = this.mood = MOODS[id], u = this.skyMat.uniforms, o = this.ocean.material.uniforms;
    this.sunDir.set(...m.sun).normalize(); u.sunDir.value.copy(this.sunDir);
    for (const k of ['zenith', 'horizon', 'cloudLit', 'cloudDark', 'glow', 'sunCol']) u[k].value.set(m[k]);
    u.cover.value = m.cover; u.disc.value = m.disc; u.night.value = m.night || 0; o.shoal.value.set(m.shoal);
    this.cubeCam.update(this.renderer, this.skyScene);
    this.env?.dispose(); this.env = this.pmrem.fromCubemap(this.cube.texture);
    this.scene.background = this.cube.texture; this.scene.environment = this.env.texture; this.scene.environmentIntensity = m.env;
    this.scene.fog.color.set(m.fog); this.scene.fog.density = m.fogD;
    this.fill.color.set(m.horizon).lerp(C(0xffffff), .35); this.fill.groundColor.set(m.scatter).lerp(C(m.horizon), .4); this.fill.intensity = m.fill; this.sun.color.set(m.sunCol); this.sun.intensity = m.sunI;
    o.sunDir.value.copy(this.sunDir); o.sunCol.value.set(m.sunCol).multiplyScalar(m.sunI * .5); o.deep.value.set(m.deep); o.scatter.value.set(m.scatter);
    o.ambient.value.set(m.horizon).lerp(C(0xffffff), .25).multiplyScalar(1.25); o.fogD.value = m.fogD; o.seaA.value = m.sea; o.sky.value = this.cube.texture;
    WAVES.forEach((w, i) => { w.A = w.a * m.sea; o.wA.value[i] = w.A; });
    this.terrainU.snow.value = m.snow; this.terrainU.amb.value.set(m.horizon).lerp(C(m.zenith), .4).multiplyScalar(m.env * .55); this.trees.visible = m.snow < 2; this.trees.material.color.set(m.snow > .5 ? 0x8fa09c : m.snow < -.3 ? 0x2c5a22 : 0x33482b); this.flash = 0; this.nextBolt = 3;
    this.renderer.toneMappingExposure = m.exposure;
  }
  buildOcean() {
    const S = 240, pos = [], idx = []; let r = 1.5; const rs = [0];
    while (r < 26000) { rs.push(r); r += Math.max(1.6, r * .034); }
    for (const q of rs) for (let i = 0; i < S; i++) { const a = i / S * 6.28318; pos.push(Math.cos(a) * q, 0, Math.sin(a) * q); }
    for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + (i + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    this.ocean = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG, uniforms: {
        W: { value: WAVES.map(w => new THREE.Vector4(w.x, w.z, w.k, w.w)) }, wA: { value: WAVES.map(w => w.a) }, time: { value: 0 }, texM: { value: this.texM }, detail: { value: this.detail },
        wake: { value: null }, wakeC: { value: new THREE.Vector2() }, wakeH: { value: 1 }, refl: { value: this.reflRT.texture }, hasRefl: { value: 1 }, sky: { value: null }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: C(0) },
        deep: { value: C(0) }, scatter: { value: C(0) }, ambient: { value: C(0) }, shoal: { value: C(0) }, land: { value: null }, fogD: { value: 0 }, seaA: { value: 1 }
      }
    }));
    this.ocean.frustumCulled = false; this.scene.add(this.ocean);
  }
  waveHeight(x, z) { let h = 0; for (const w of WAVES) h += w.A * Math.sin((w.x * x + w.z * z) * w.k + this.time * w.w); return h; }

  buildTerrain() {
    this.terrainU = { snow: { value: 1 }, amb: { value: C(0) }, nt: { value: this.noiseTex } };
    const mat = this.terrainMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.terrainU);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 tP,tN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntP=(modelMatrix*vec4(position,1.)).xyz;tN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 tP,tN;uniform float snow;uniform sampler2D nt;\nuniform vec3 amb;vec4 tri(float k){vec3 a=abs(tN);vec2 w=vec2(tP.x+tP.z*.31,tP.y*1.15);vec2 v=vec2(tP.z+tP.x*.31,tP.y*1.15);float t=smoothstep(.62,.82,normalize(tN).y);return mix(texture2D(nt,(a.x>a.z?v:w)*k),texture2D(nt,tP.xz*k),t);}')
        .replace('#include <color_fragment>', `
          float kf=smoothstep(1800.,5000.,length(vViewPosition)); vec4 n1=texture2D(nt,tP.xz*.0033),n2=tri(mix(.021,.0027,step(.5,kf))),n3=mix(tri(.11),vec4(.5,.5,.6,.5),kf); float ny=normalize(tN).y; float rough_=(n2.b-.6)*.5+(n3.b-.6)*.34;
          float strata=.5+.5*sin(tP.y*.55+n1.r*22.); vec3 rock=mix(vec3(.052,.056,.064),vec3(.19,.185,.18),clamp(n2.r*1.5-.35+strata*.18,0.,1.))*(.55+n3.b*.75);
          vec3 grass=mix(vec3(.045,.085,.025),vec3(.13,.155,.055),n2.g)*(.6+n3.r*.8);
          vec3 snowC=vec3(.62,.69,.79)*(.86+n3.r*.2); float flat_=ny+rough_+(n1.g-.5)*.28;
          float g_=smoothstep(.62,.78,flat_)*smoothstep(3.,9.,tP.y)*(1.-smoothstep(120.,190.,tP.y+n1.r*60.))*(1.-smoothstep(.3,.7,snow)); vec3 t_=mix(rock,grass,g_);
          float sl=mix(210.,3.,snow); float lush=clamp(-snow,0.,1.); vec3 jungle=mix(vec3(.018,.055,.012),vec3(.075,.15,.03),n2.g*.6+n3.r*.5)*(.55+n3.b*.8); t_=mix(t_,jungle,lush*smoothstep(.38,.6,flat_+.12)*smoothstep(4.,11.,tP.y)); t_=mix(t_,vec3(.62,.54,.40)*(.85+n3.r*.3),smoothstep(.72,.86,ny)*(1.-smoothstep(4.5,8.,tP.y+n2.r*3.))*(1.-smoothstep(.2,.6,snow))); float s_=step(-.3,snow)*smoothstep(.60,.74,flat_+.05*snow)*smoothstep(sl,sl+9.,tP.y+n2.g*10.); t_=mix(t_,snowC,s_);
          t_*=mix(.35,1.,smoothstep(.2,3.4,tP.y+n3.r*1.5)); diffuseColor.rgb=t_; totalEmissiveRadiance+=t_*amb*(.65+.35*ny);`)
        .replace('#include <normal_fragment_maps>', `{vec2 e=vec2(.0,.6);vec3 q=tP; float k=1.-smoothstep(1500.,5000.,length(vViewPosition)); vec3 bump=vec3(n2.r-.5,0.,n2.g-.5)*1.5*k+vec3(n3.r-.5,n3.b-.5,n3.g-.5)*1.1*k; normal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz*(1.-.55*s_));}`);
    };
    this.islands = []; const treePos = []; const r = rng(5);
    const defs = [[0, 0, 230, 95, 11, 1]]; for (const p of PAIRS) { defs.push([...p, 1]); defs.push([-p[0], -p[1], p[2], p[3], p[4], -1]); }
    for (const [cx, cz, R, H, seed, sg] of defs) {
      const N = Math.round(clamp(R / 2.6, 70, 150)), ext = R * 1.25, step = ext * 2 / N, hs = new Float32Array((N + 1) * (N + 1));
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const x = (-ext + i * step) * sg, z = (-ext + j * step) * sg, a = seed * 37.7, q = 1 / R;
        const wx = (fbm(x * q * 2.2 + a, z * q * 2.2, 3) - .5) * R * .75, wz = (fbm(x * q * 2.2, z * q * 2.2 + a, 3) - .5) * R * .75;
        const d = Math.hypot((x + wx) * (seed % 2 ? 1 : 1.25), (z + wz) * (seed % 2 ? 1.3 : 1)) / R, f = clamp(1 - d, 0, 1);
        const rg = ridged(x * q * 1.5 + a, z * q * 1.5 + a, 6), fine = fbm(x * .035 + a, z * .035, 4) - .5;
        hs[j * (N + 1) + i] = Math.pow(f, 1.15) * H * (.28 + rg * 1.45) + smooth(.0, .16, f) * 11 - 7 + fine * 15 * smooth(0, .3, f);
      }
      const isl = { cx, cz, ext, step, N, hs, R }; this.islands.push(isl); this.addGrid(isl, mat);
      for (let t = 0; t < R * 4; t++) { const x = cx + (r() - .5) * ext * 2, z = cz + (r() - .5) * ext * 2, h = this.islandH(isl, x, z), h2 = this.islandH(isl, x + 6, z + 4); if (h > 5 && h < 75 && Math.abs(h - h2) < 5 && noise(x * .012, z * .012) > .5) treePos.push([x, h, z]); }
    }
    { const S = 640, d = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) d[(j * S + i) * 4] = clamp((this.height(((i + .5) / S * 2 - 1) * 3600, ((j + .5) / S * 2 - 1) * 3600) + 20) / 28, 0, 1) * 255; const t = new THREE.DataTexture(d, S, S); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.ocean.material.uniforms.land.value = t; }
    const cone = new THREE.ConeGeometry(2.3, 9, 5, 1); cone.translate(0, 4, 0);
    this.trees = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({ roughness: 1 }), treePos.length); const m = new THREE.Matrix4();
    treePos.forEach(([x, y, z], i) => { const s = .55 + r() * .8; m.makeScale(s, s * (.8 + r() * .5), s).setPosition(x, y - .5, z); this.trees.setMatrixAt(i, m); }); this.trees.frustumCulled = false; this.scene.add(this.trees);
    // far coast around the arena
    const A = 1100, B = 64, pos = [], idx = [];
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const a = i / A * 6.28318, t = j / B, rad = 6200 + t * 4200 + 700 * Math.sin(a * 3 + 1), x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      const mask = smooth(.36, .56, noise(Math.cos(a) * 2.1 + 9, Math.sin(a) * 2.1 + 9)), h = mask * (Math.pow(Math.sin(Math.min(t * 1.25, 1) * 1.571), .8) * (60 + 1050 * Math.pow(ridged(x * .00062 + 3, z * .00062 + 3, 6), 1.25))) * (t > .97 ? .3 : 1) - 22;
      pos.push(x, h, z);
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // make sure normals face up whatever the winding
    const nn = g.attributes.normal; if (nn.getY(A * 30) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
    this.coast = new THREE.Mesh(g, mat); this.coast.frustumCulled = false; this.scene.add(this.coast);
  }
  addGrid(I, mat) {
    const { N, step, ext, hs, cx, cz } = I, pos = [], idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(-ext + i * step, hs[j * (N + 1) + i], -ext + j * step);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if (Math.max(hs[a], hs[b], hs[c], hs[d]) < -4) continue; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.position.set(cx, 0, cz); this.scene.add(m); I.mesh = m;
  }
  islandH(I, x, z) {
    const u = (x - I.cx + I.ext) / I.step, v = (z - I.cz + I.ext) / I.step; if (u < 0 || v < 0 || u >= I.N || v >= I.N) return -20;
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, W = I.N + 1, a = j * W + i, h = I.hs; return lerp(lerp(h[a], h[a + 1], fu), lerp(h[a + W], h[a + W + 1], fu), fv);
  }
  height(x, z) { let h = -20; for (const I of this.islands) if (Math.abs(x - I.cx) < I.ext && Math.abs(z - I.cz) < I.ext) h = Math.max(h, this.islandH(I, x, z)); return h; }
  // true when land taller than y blocks the straight line
  blocked(ax, az, bx, bz, y = 12) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 35); for (let i = 1; i < n; i++) { const t = i / n; if (this.height(ax + (bx - ax) * t, az + (bz - az) * t) > y) return true; } return false; }

  follow(p) { this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(this.sunDir, 420); }
  update(dt) {
    if (this.mood?.rain && (this.nextBolt -= dt) < 0) { this.nextBolt = 5 + Math.random() * 11; this.flash = 1; this.onBolt?.(); } this.flash = Math.max(0, (this.flash || 0) - dt * 2.6); if (this.mood) this.fill.intensity = this.mood.fill + (this.flash > .55 || (this.flash > .2 && this.flash < .4) ? 5 : 0);
    this.time += dt; this.ocean.material.uniforms.time.value = this.time; }
  renderReflection(cam, hide) {
    if (!this.sun.shadow.map) return; // shadow samplers need a real map first
    const r = this.renderer, c = this.reflCam, prevBg = this.scene.background, p = cam.position;
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    c.position.set(p.x, -p.y, p.z); c.up.set(0, 1, 0); c.lookAt(p.x + dir.x, -p.y - dir.y, p.z + dir.z); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    this.texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // clip everything below the surface
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), .3).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix, q = new THREE.Vector4();
    q.x = (Math.sign(cp.x) + P.elements[8]) / P.elements[0]; q.y = (Math.sign(cp.y) + P.elements[9]) / P.elements[5]; q.z = -1; q.w = (1 + P.elements[10]) / P.elements[14];
    cp.multiplyScalar(2 / cp.dot(q)); P.elements[2] = cp.x; P.elements[6] = cp.y; P.elements[10] = cp.z + 1; P.elements[14] = cp.w; c.projectionMatrixInverse.copy(P).invert();
    this.scene.background = null; this.ocean.visible = false; hide.forEach(o => o.visible = false);
    const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const ca = r.getClearAlpha(); r.setClearAlpha(0);
    r.setRenderTarget(this.reflRT); r.clear(); r.render(this.scene, c); r.setRenderTarget(null);
    r.setClearAlpha(ca); r.shadowMap.autoUpdate = au; this.scene.background = prevBg; this.ocean.visible = true; hide.forEach(o => o.visible = true);
  }
}
