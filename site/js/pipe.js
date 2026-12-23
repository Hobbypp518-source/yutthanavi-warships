// Frame pipeline: one multisampled HDR render, a cheap mip-chain bloom, and a single finishing pass
// (tone mapping, light shafts, rain, grade) so the picture crosses the screen as few times as possible.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, ...o });
// NaN or endless highlights would spread through the blur, so both readers of the HDR image tame it
const SAFE = 'vec3 safe(vec3 c){c=vec3(c.r>=0.?min(c.r,60.):0.,c.g>=0.?min(c.g,60.):0.,c.b>=0.?min(c.b,60.):0.);float m=max(max(c.r,c.g),c.b);return m>1.5?c*(1.5+3.2*(1.-exp(-(m-1.5)*.16)))/m:c;}';

export class Pipe {
  constructor(renderer) {
    this.r = renderer; this.samples = 2; this.bloomOn = true; this.levels = 5; this.main = null; this.mips = [];
    const T = () => ({ value: null }), P = () => ({ value: new THREE.Vector2() });
    this.pre = mat({ t: T(), p: P() }, `uniform sampler2D t;uniform vec2 p;varying vec2 u;${SAFE}vec3 s(vec2 o){vec3 c=safe(texture2D(t,u+o*p).rgb);float m=max(max(c.r,c.g),c.b);return c*smoothstep(1.05,1.5,m);}void main(){gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25,1.);}`);
    this.down = mat({ t: T(), p: P() }, 'uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+vec2(-1.,-1.)*p).rgb+texture2D(t,u+vec2(1.,-1.)*p).rgb+texture2D(t,u+vec2(-1.,1.)*p).rgb+texture2D(t,u+p).rgb;gl_FragColor=vec4(c/8.,1.);}');
    this.up = mat({ t: T(), p: P() }, 'uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec3 c=texture2D(t,u+vec2(-2.,0.)*p).rgb+texture2D(t,u+vec2(2.,0.)*p).rgb+texture2D(t,u+vec2(0.,2.)*p).rgb+texture2D(t,u+vec2(0.,-2.)*p).rgb+2.*(texture2D(t,u+vec2(-1.,1.)*p).rgb+texture2D(t,u+p).rgb+texture2D(t,u+vec2(1.,-1.)*p).rgb+texture2D(t,u-p).rgb);gl_FragColor=vec4(c/12.*.92,1.);}', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const v = value => ({ value }); this.u = { t: T(), b: T(), time: v(0), dead: v(0), rain: v(0), flash: v(0), shaft: v(0), asp: v(1), bloom: v(.3), exp: v(1), sun: v(new THREE.Vector3()) };
    this.fin = mat(this.u, `uniform sampler2D t,b;uniform float time,dead,rain,flash,shaft,asp,bloom,exp;uniform vec3 sun;varying vec2 u;${SAFE}
float h(float n){return fract(sin(n)*43758.5453);}
float drops(vec2 p,float s,float v){p.x+=p.y*.12;float c=floor(p.x*s),r=h(c*7.31),q=p.y*(1.1+r*.5)+time*v*(1.+r*.4)+r*9.,y=fract(q),x=abs(fract(p.x*s)-.5);return smoothstep(.5,.1,x*3.)*smoothstep(.0,.12,y)*smoothstep(.34,.12,y)*step(.45,h(c*3.7+floor(q)));}
void main(){vec3 c=safe(texture2D(t,u).rgb)+texture2D(b,u).rgb*bloom;vec3 a=vec3(0.);
if(sun.z*shaft>.01){vec2 d=(sun.xy-u)/12.,p=u+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);float w=1.;for(int i=0;i<12;i++){vec3 q=min(texture2D(t,clamp(p,.001,.999)).rgb*exp,vec3(1.4));float l=max(max(q.r,q.g),q.b);a+=q/(q+.35)*smoothstep(.45,1.3,l)*w;w*=.9;p+=d;}a*=shaft*sun.z*exp2(-length((sun.xy-u)*vec2(asp,1.))*2.4)/12.;}
c=toneMapping(c);c=linearToOutputTexel(vec4(c,1.)).rgb+max(a,0.);
if(rain>0.){vec2 p=u*vec2(asp,1.);c+=(drops(p,90.,2.6)*.5+drops(p+3.,46.,3.2)*.7+drops(p+7.,24.,3.9)*.6)*vec3(.55,.62,.68)*.16*rain;}
c*=1.+flash*.5;vec2 q=u-.5;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(1.1,.25,dead));c=mix(c,c*c*(3.-2.*c),.28);c*=1.-dot(q,q)*.62;c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c,1.);}`.replaceAll('uniform float time,dead,rain,flash,shaft,asp,bloom,exp;', 'uniform float time,dead,rain,flash,shaft,asp,bloom,expo;').replaceAll('*exp,vec3', '*expo,vec3'));
    this.u.expo = this.u.exp; this.q = new FullScreenQuad(); this.black = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.black.needsUpdate = true;
  }
  setSize(w, h) { // drawing-buffer pixels
    this.main?.dispose(); this.mips.forEach(m => m.dispose()); this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.samples }); this.mips = [];
    let a = w, b = h; for (let i = 0; i < this.levels; i++) { a = Math.max(2, a >> (i ? 1 : 2)); b = Math.max(2, b >> (i ? 1 : 2)); this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); }
  }
  pass(m, src, dst) { m.uniforms.t.value = src.texture; m.uniforms.p.value.set(1 / src.width, 1 / src.height); this.q.material = m; this.r.setRenderTarget(dst); this.q.render(this.r); }
  render(scene, cam) {
    const r = this.r, M = this.mips, ac = r.autoClear; r.setRenderTarget(this.main); r.render(scene, cam);
    if (this.bloomOn) { r.autoClear = false; this.pass(this.pre, this.main, M[0]); for (let i = 1; i < M.length; i++) this.pass(this.down, M[i - 1], M[i]); for (let i = M.length - 1; i > 0; i--) this.pass(this.up, M[i], M[i - 1]); r.autoClear = ac; }
    this.u.t.value = this.main.texture; this.u.b.value = this.bloomOn ? M[0].texture : this.black; this.u.exp.value = r.toneMappingExposure; this.q.material = this.fin; r.setRenderTarget(null); this.q.render(r);
  }
}
