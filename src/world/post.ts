import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
type U = Record<string, { value: unknown }>;
/** Where a pixel was in the last picture: the land by the camera's own movement, the train by its movement with the train. */
const BACK = `uniform highp sampler2D dep;uniform mat4 mWorld,mTrain,toCar;uniform vec3 car;
vec2 back(vec2 u,float d,out bool own){vec4 c=vec4(vec3(u,d)*2.-1.,1.);vec4 q=toCar*c;q/=q.w;own=abs(q.x)<1.75&&q.y>-.3&&q.y<4.6&&q.z>car.x&&q.z<car.y;vec4 p=(own?mTrain:mWorld)*c;return p.xy/p.w*.5+.5;}`;
const HALTON = Array.from({ length: 8 }, (_, i) => [2, 3].map(b => { let f = 1, r = 0; for (let k = i + 1; k > 0; k = Math.floor(k / b)) { f /= b; r += f * (k % b); } return r - .5; }));
/** High-quality finish: pictures gathered over time for clean edges, contact shadows from depth, glow around bright lights, blur at speed, then tone mapping and a film-like grade. */
export class Post {
  private main: THREE.WebGLRenderTarget; private ao: THREE.WebGLRenderTarget; private glow: THREE.WebGLRenderTarget[] = []; private tmp: THREE.WebGLRenderTarget[] = [];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private scene = new THREE.Scene(); private mAo: THREE.ShaderMaterial; private mBlur: THREE.ShaderMaterial; private mRay: THREE.ShaderMaterial; private rays: THREE.WebGLRenderTarget[] = []; /** Where the sun stands, its colour and how strong its rays are; set each frame. */ readonly sun = { dir: new THREE.Vector3(0, 1, 0), color: new THREE.Color(), k: 0 }; private mTaa: THREE.ShaderMaterial; private past: THREE.WebGLRenderTarget[] = []; private turn = 0; private fresh = true; private vp = new THREE.Matrix4(); private carWas = new THREE.Matrix4(); private frame = 0; private seat = new THREE.Vector3(); private mOut: THREE.ShaderMaterial;
  constructor(private r: THREE.WebGLRenderer) {
    const half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType);
    this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); for (let i = 0; i < 3; i++) { this.glow.push(new THREE.WebGLRenderTarget(4, 4, half)); this.tmp.push(new THREE.WebGLRenderTarget(4, 4, half)); }
    const m = (fragmentShader: string, uniforms: U) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    for (let i = 0; i < 2; i++) this.past.push(new THREE.WebGLRenderTarget(4, 4, half));
    this.mTaa = m(`varying vec2 v;uniform sampler2D t,old;uniform vec2 px;uniform float keep;${BACK}
      vec3 Y(vec3 c){c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-.5*(c.r+c.b));}vec3 R(vec3 y){float a=y.x-y.z*.5,g=y.z+a,b=a-y.y*.5;vec3 c=vec3(b+y.y,g,b);return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);}
      void main(){vec3 c=Y(texture2D(t,v).rgb),m=c,s=c*c;float d=texture2D(dep,v).x;vec2 at=v;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){if(i==0&&j==0)continue;vec2 u=v+vec2(i,j)*px;vec3 q=Y(texture2D(t,u).rgb);m+=q;s+=q*q;float e=texture2D(dep,u).x;if(e<d){d=e;at=u;}}
      m/=9.;s=sqrt(max(s/9.-m*m,0.));bool own;vec2 u=back(at,d,own)+v-at;float k=keep;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)k=0.;float w=length((u-v)/px);k*=mix(1.,.86,clamp(w/24.,0.,1.));
      vec3 h=clamp(Y(texture2D(old,u).rgb),m-s*1.15,m+s*1.15);gl_FragColor=vec4(max(R(mix(c,h,k)),0.),1.);}`, { t: { value: null }, old: { value: null }, dep: { value: null }, px: { value: new THREE.Vector2() }, keep: { value: 0 }, mWorld: { value: new THREE.Matrix4() }, mTrain: { value: new THREE.Matrix4() }, toCar: { value: new THREE.Matrix4() }, car: { value: new THREE.Vector3() } });
    this.mAo = m(`varying vec2 v;uniform sampler2D dep;uniform mat4 inv;uniform vec2 px;uniform float foc;
      vec3 P(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(dep,u).x)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=P(v);if(p.z<-140.){gl_FragColor=vec4(1.);return;}
      vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float R=clamp(-p.z*.06,.12,1.6),o=0.,g=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=min(R*foc/-p.z,.12);
      for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,t=g+float(i)*2.39996;vec2 u=v+vec2(cos(t)*px.x/px.y,sin(t))*s*k;vec3 q=P(u)-p;float l=length(q);o+=max(dot(q,n)/(l+1e-4)-.22,0.)*smoothstep(R*2.,R*.4,l);}
      float A=clamp(1.-o/12.*2.3,0.,1.);gl_FragColor=vec4(vec3(mix(A,1.,smoothstep(70.,140.,-p.z))),1.);}`, { dep: { value: null }, inv: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, foc: { value: 1 } });
    this.mBlur = m(`varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float cut;
      void main(){vec3 s=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)/7.);vec3 c=min(texture2D(t,v+d*float(i)).rgb,vec3(24.));if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-cut,0.)/max(l,1e-3);}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`, { t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } });
    for (let i = 0; i < 2; i++) this.rays.push(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }));
    // Rays: open sky near the sun, drawn out away from it in two rounds, so that whatever stands in front leaves a dark shaft in the air.
    this.mRay = m(`varying vec2 v;uniform sampler2D dep,t;uniform vec2 at;uniform float asp,first;
      void main(){vec2 d=(at-v)*(first>.5?.16:.86);float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=0.,w=0.;for(int i=0;i<10;i++){float f=(float(i)+n)/10.;vec2 u=v+d*f;float k=1.-.55*f;vec2 q=(u-at)*vec2(asp,1.);
      s+=k*(first>.5?step(.99999,texture2D(dep,u).x)*exp(-dot(q,q)*5.):texture2D(t,u).r);w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`, { dep: { value: null }, t: { value: null }, at: { value: new THREE.Vector2() }, asp: { value: 1 }, first: { value: 1 } });
    this.mOut = m(`varying vec2 v;uniform sampler2D t,ao,g0,g1,g2,ray;uniform vec2 px,one;uniform float blur,time,ak;uniform vec3 rayC;${BACK}
      void main(){vec3 c=texture2D(t,v).rgb;c+=clamp((c*4.-texture2D(t,v+vec2(one.x,0.)).rgb-texture2D(t,v-vec2(one.x,0.)).rgb-texture2D(t,v+vec2(0.,one.y)).rgb-texture2D(t,v-vec2(0.,one.y)).rgb)*.16,-.12*c,.12*c);
      bool own;vec2 mv=(v-back(v,texture2D(dep,v).x,own))*blur;if(!own){float l=length(mv/one);if(l>1.5){mv*=min(1.,28./l);float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 s=c;float w=1.;for(int i=0;i<7;i++){vec2 u=v+mv*((float(i)+n)/7.-.5);bool o;back(u,texture2D(dep,u).x,o);if(!o){s+=texture2D(t,u).rgb;w+=1.;}}c=s/w;}}float a=1.;if(ak>0.){a=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)a+=texture2D(ao,v+(vec2(x,y)-1.5)*px).r;a=mix(1.,a/16.,ak);}float l=dot(c,vec3(.2126,.7152,.0722));
      c*=mix(mix(vec3(a),vec3(1.),vec3(.06,.03,.0)),vec3(1.),smoothstep(1.2,3.,l));if(rayC.r>.001){float r=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)r+=texture2D(ray,v+vec2(x,y)*px*2.).r;c+=rayC*r/9.*(own?.3:texture2D(dep,v).x>.99999?.35:1.);}c+=texture2D(g0,v).rgb*.1+texture2D(g1,v).rgb*.12+texture2D(g2,v).rgb*.12;
      float L=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(L),c,1.1),0.);vec2 e=(v-.5)*vec2(1.,.8);c*=1.-.4*smoothstep(.12,.66,dot(e,e)*1.6);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 o=gl_FragColor.rgb;float y=dot(o,vec3(.3,.59,.11));o=mix(o,o*o*(3.-2.*o),.1);o*=mix(vec3(.975,1.,1.03),vec3(1.022,1.,.968),smoothstep(.1,.8,y));gl_FragColor.rgb=o+(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*mix(.022,.008,y);}`, { dep: { value: null }, ray: { value: this.rays[1].texture }, rayC: { value: new THREE.Color() }, mWorld: this.mTaa.uniforms.mWorld, mTrain: this.mTaa.uniforms.mTrain, toCar: this.mTaa.uniforms.toCar, car: this.mTaa.uniforms.car, one: { value: new THREE.Vector2() }, blur: { value: 0 }, time: { value: 0 }, ak: { value: 1 }, t: { value: null }, ao: { value: this.ao.texture }, g0: { value: this.glow[0].texture }, g1: { value: this.glow[1].texture }, g2: { value: this.glow[2].texture }, px: { value: new THREE.Vector2() } });
    this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  /** The world's origin moved by `d`: keep the memory of the last picture in step. */
  shift(d: THREE.Vector3) { const T = new THREE.Matrix4().makeTranslation(d.x, d.y, d.z); this.vp.multiply(T); this.carWas.premultiply(T.makeTranslation(-d.x, -d.y, -d.z)); }
  get target() { return this.main; }
  /** Contact shadows wanted; they fade in and out. */ contact = true; private ak = 1;
  /** Forget the last picture, after a jump. */
  cut() { this.fresh = true; }
  /** `car`: the leading car and the length of the train behind it. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, car: THREE.Object3D, length: number, front: number, dt: number, s: { x: number; y: number }) {
    const r = this.r, w = s.x, h = s.y;
    if (this.main.width !== w || this.main.height !== h) { this.fresh = true; for (const p of this.past) p.setSize(w, h); this.main.setSize(w, h); this.ao.setSize(w >> 1, h >> 1); for (const t of this.rays) t.setSize(w >> 2, h >> 2); for (let i = 0; i < 3; i++) for (const t of [this.glow[i], this.tmp[i]]) t.setSize(Math.max(1, w >> (i * 2 + 2)), Math.max(1, h >> (i * 2 + 2))); }
    // a slightly different part of each pixel every time
    camera.updateMatrixWorld(); car.updateWorldMatrix(true, false); const P = camera.projectionMatrix, still = P.clone(), VP = still.clone().multiply(camera.matrixWorldInverse), J = HALTON[this.frame++ & 7]; P.elements[8] += J[0] * 2 / w; P.elements[9] += J[1] * 2 / h; camera.projectionMatrixInverse.copy(P).invert();
    r.setRenderTarget(this.main); r.render(scene, camera); const info = { c: r.info.render.calls, t: r.info.render.triangles }, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.ak = Math.max(0, Math.min(1, this.ak + (this.contact ? dt : -dt) / 2)); this.mOut.uniforms.ak.value = this.ak;
    const a = this.mAo.uniforms; a.dep.value = this.main.depthTexture; (a.inv.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (a.px.value as THREE.Vector2).set(1 / w, 1 / h); a.foc.value = .5 / Math.tan(camera.fov * Math.PI / 360); if (this.ak) this.pass(this.mAo, this.ao);
    P.copy(still); camera.projectionMatrixInverse.copy(P).invert();
    const q = this.mTaa.uniforms, inv = VP.clone().invert(), M = this.past[this.turn], old = this.past[this.turn ^= 1]; const at = car.worldToLocal(new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld)); if (at.distanceTo(this.seat) > 4) this.fresh = true; this.seat.copy(at); /* another view */ if (this.fresh) { this.vp.copy(VP); this.carWas.copy(car.matrixWorld); } const toCar = car.matrixWorld.clone().invert().multiply(inv); (q.toCar.value as THREE.Matrix4).copy(toCar); (q.mWorld.value as THREE.Matrix4).multiplyMatrices(this.vp, inv); (q.mTrain.value as THREE.Matrix4).copy(this.vp).multiply(this.carWas).multiply(toCar); (q.car.value as THREE.Vector3).set(-front, length - front + .5, 0);
    q.t.value = this.main.texture; q.old.value = old.texture; q.dep.value = this.main.depthTexture; (q.px.value as THREE.Vector2).set(1 / w, 1 / h); q.keep.value = this.fresh ? 0 : .88; this.fresh = false; this.vp.copy(VP); this.carWas.copy(car.matrixWorld); this.pass(this.mTaa, M);
    const b = this.mBlur.uniforms; for (let i = 0; i < 3; i++) { const src = i ? this.glow[i - 1] : M, d = b.d.value as THREE.Vector2; b.t.value = src.texture; b.cut.value = i ? 0 : 1.15; d.set((i ? 1.2 : 1.5) / this.tmp[i].width, 0); this.pass(this.mBlur, this.tmp[i]); b.t.value = this.tmp[i].texture; b.cut.value = 0; d.set(0, 1.2 / this.tmp[i].height); this.pass(this.mBlur, this.glow[i]); }
    const o = this.mOut.uniforms; { const f = camera.getWorldDirection(new THREE.Vector3()).dot(this.sun.dir), k = this.sun.k * THREE.MathUtils.smoothstep(f, .25, .75), c = o.rayC.value as THREE.Color; c.copy(this.sun.color).multiplyScalar(k); if (k > .001) {
      const u = this.mRay.uniforms, p = this.sun.dir.clone().multiplyScalar(1e4).add(camera.position).project(camera); (u.at.value as THREE.Vector2).set(p.x * .5 + .5, p.y * .5 + .5); u.asp.value = w / h; u.dep.value = this.main.depthTexture; u.t.value = null; u.first.value = 1; this.pass(this.mRay, this.rays[0]); u.first.value = 0; u.t.value = this.rays[0].texture; this.pass(this.mRay, this.rays[1]); } }
    o.t.value = M.texture; o.dep.value = this.main.depthTexture; (o.one.value as THREE.Vector2).set(1 / w, 1 / h); o.time.value = this.frame % 97; o.blur.value = Math.min(1, .008 / Math.max(.004, dt)); (o.px.value as THREE.Vector2).set(1 / this.ao.width, 1 / this.ao.height); this.pass(this.mOut, null); r.shadowMap.autoUpdate = sh; r.info.render.calls = info.c; r.info.render.triangles = info.t;
  }
  dispose() { this.main.depthTexture?.dispose(); for (const t of [this.main, this.ao, ...this.glow, ...this.tmp, ...this.past, ...this.rays]) t.dispose(); for (const m of [this.mTaa, this.mAo, this.mBlur, this.mRay, this.mOut]) m.dispose(); this.quad.geometry.dispose(); }
}
