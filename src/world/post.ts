import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
type U = Record<string, { value: unknown }>;
/** High-quality finish: contact shadows from depth, glow around bright lights, then tone mapping and a light grade. */
export class Post {
  private main: THREE.WebGLRenderTarget; private ao: THREE.WebGLRenderTarget; private glow: THREE.WebGLRenderTarget[] = []; private tmp: THREE.WebGLRenderTarget[] = [];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private scene = new THREE.Scene(); private mAo: THREE.ShaderMaterial; private mBlur: THREE.ShaderMaterial; private mOut: THREE.ShaderMaterial; private size = new THREE.Vector2();
  constructor(private r: THREE.WebGLRenderer) {
    const half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType);
    this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); for (let i = 0; i < 3; i++) { this.glow.push(new THREE.WebGLRenderTarget(4, 4, half)); this.tmp.push(new THREE.WebGLRenderTarget(4, 4, half)); }
    const m = (fragmentShader: string, uniforms: U) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.mAo = m(`varying vec2 v;uniform sampler2D dep;uniform mat4 inv;uniform vec2 px;uniform float foc;
      vec3 P(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(dep,u).x)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=P(v);if(p.z<-140.){gl_FragColor=vec4(1.);return;}
      vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float R=clamp(-p.z*.06,.12,1.6),o=0.,g=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=min(R*foc/-p.z,.12);
      for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,t=g+float(i)*2.39996;vec2 u=v+vec2(cos(t)*px.x/px.y,sin(t))*s*k;vec3 q=P(u)-p;float l=length(q);o+=max(dot(q,n)/(l+1e-4)-.22,0.)*smoothstep(R*2.,R*.4,l);}
      float A=clamp(1.-o/12.*2.3,0.,1.);gl_FragColor=vec4(vec3(mix(A,1.,smoothstep(70.,140.,-p.z))),1.);}`, { dep: { value: null }, inv: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, foc: { value: 1 } });
    this.mBlur = m(`varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float cut;
      void main(){vec3 s=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)/7.);vec3 c=min(texture2D(t,v+d*float(i)).rgb,vec3(24.));if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-cut,0.)/max(l,1e-3);}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`, { t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } });
    this.mOut = m(`varying vec2 v;uniform sampler2D t,ao,g0,g1,g2;uniform vec2 px;
      void main(){vec3 c=texture2D(t,v).rgb;float a=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)a+=texture2D(ao,v+(vec2(x,y)-1.5)*px).r;a/=16.;float l=dot(c,vec3(.2126,.7152,.0722));
      c*=mix(mix(vec3(a),vec3(1.),vec3(.06,.03,.0)),vec3(1.),smoothstep(1.2,3.,l));c+=texture2D(g0,v).rgb*.1+texture2D(g1,v).rgb*.12+texture2D(g2,v).rgb*.12;
      float L=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(L),c,1.1),0.);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}`, { t: { value: null }, ao: { value: this.ao.texture }, g0: { value: this.glow[0].texture }, g1: { value: this.glow[1].texture }, g2: { value: this.glow[2].texture }, px: { value: new THREE.Vector2() } });
    this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const r = this.r, s = r.getDrawingBufferSize(this.size), w = s.x, h = s.y;
    if (this.main.width !== w || this.main.height !== h) { this.main.setSize(w, h); this.ao.setSize(w >> 1, h >> 1); for (let i = 0; i < 3; i++) for (const t of [this.glow[i], this.tmp[i]]) t.setSize(Math.max(1, w >> (i * 2 + 2)), Math.max(1, h >> (i * 2 + 2))); }
    r.setRenderTarget(this.main); r.render(scene, camera); const info = { c: r.info.render.calls, t: r.info.render.triangles }, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const a = this.mAo.uniforms; a.dep.value = this.main.depthTexture; (a.inv.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (a.px.value as THREE.Vector2).set(1 / w, 1 / h); a.foc.value = .5 / Math.tan(camera.fov * Math.PI / 360); this.pass(this.mAo, this.ao);
    const b = this.mBlur.uniforms; for (let i = 0; i < 3; i++) { const src = i ? this.glow[i - 1] : this.main, d = b.d.value as THREE.Vector2; b.t.value = src.texture; b.cut.value = i ? 0 : 1.15; d.set((i ? 1.2 : 1.5) / this.tmp[i].width, 0); this.pass(this.mBlur, this.tmp[i]); b.t.value = this.tmp[i].texture; b.cut.value = 0; d.set(0, 1.2 / this.tmp[i].height); this.pass(this.mBlur, this.glow[i]); }
    const o = this.mOut.uniforms; o.t.value = this.main.texture; (o.px.value as THREE.Vector2).set(1 / this.ao.width, 1 / this.ao.height); this.pass(this.mOut, null); r.shadowMap.autoUpdate = sh; r.info.render.calls = info.c; r.info.render.triangles = info.t;
  }
  dispose() { this.main.depthTexture?.dispose(); for (const t of [this.main, this.ao, ...this.glow, ...this.tmp]) t.dispose(); for (const m of [this.mAo, this.mBlur, this.mOut]) m.dispose(); this.quad.geometry.dispose(); }
}
