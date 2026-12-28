import * as THREE from 'three';
import type { Light } from './gi.bake';
// Sunlight that only grazes a wall fades out, or its own shadow would draw stripes on it.
THREE.ShaderChunk.lights_physical_pars_fragment = THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) ); dotNL *= smoothstep( .01, .2, dotNL );');

import type { Quality } from '../types';
import { sunlight, type Rings } from './sunshadow';
import { GLOW } from './air';
const lerp = THREE.MathUtils.lerp, sm = THREE.MathUtils.smoothstep;
/** The sky as a picture all round, painted again bit by bit as the sun moves: clouds are far too much work for every pixel of every frame. */
class Pano {
  readonly mat: THREE.ShaderMaterial; private paint: THREE.ShaderMaterial; private rt: THREE.WebGLRenderTarget[]; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private was = new THREE.Vector4(9); private step = -1; private back = 1;
  constructor(src: THREE.ShaderMaterial, private r: THREE.WebGLRenderer) {
    // height is stretched towards the horizon, where the sky changes most and is seen most
    this.rt = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(2048, 512, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping; return t; });
    this.paint = new THREE.ShaderMaterial({ defines: { PANO: 1 }, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...src.uniforms }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: src.fragmentShader.replace('varying vec3 d;', 'varying vec2 u;').replace('vec3 v=normalize(d);', 'float el=(u.y*u.y*1.05-.05)*1.5708,az=(u.x-.5)*6.28319;vec3 v=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));') });
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...src.uniforms, t: { value: this.rt[0].texture } }, vertexShader: src.vertexShader, fragmentShader: `varying vec3 d;uniform sampler2D t;uniform vec3 sun;uniform float under,night,cover;void main(){vec3 v=normalize(d);vec4 c=texture2D(t,vec2(atan(v.z,v.x)/6.28319+.5,sqrt(clamp((asin(clamp(v.y,-1.,1.))/1.5708+.05)/1.05,0.,1.))));
      c.rgb+=vec3(1.,.95,.85)*smoothstep(.99955,.9998,dot(v,sun))*6.*(1.-night)*(1.-cover)*c.a;gl_FragColor=vec4(c.rgb*(1.-under),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.paint); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  update(sun: THREE.Vector3, under: number, rain: number, night: number) {
    const w = this.was, far = Math.hypot(sun.x - w.x, sun.y - w.y, sun.z - w.z) + Math.abs(rain - w.w), all = far > .05; if (this.step < 0) { if (far < .002 || (under > .99 && !all)) return; this.step = 0; } void night;
    if (!this.step || all) w.set(sun.x, sun.y, sun.z, rain); if (all) this.step = 0; const r = this.r, to = r.getRenderTarget(), t = this.rt[this.back], n = all ? 1 : 16, h = 512 / n, auto = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false;
    t.scissorTest = true; t.scissor.set(0, this.step * h, 2048, h); r.setRenderTarget(t); r.render(this.scene, this.cam); r.setRenderTarget(to); r.autoClear = auto; r.shadowMap.autoUpdate = sh;
    if (++this.step >= n) { this.step = -1; this.mat.uniforms.t.value = t.texture; this.back ^= 1; }
  }
  dispose() { for (const t of this.rt) t.dispose(); this.paint.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); }
}
/** Sky dome, sun, ambient light and fog for a clock time, faded out in tunnels. */
export class Sky {
  private pano?: Pano;
  readonly dome: THREE.Mesh; readonly sun: ReturnType<typeof sunlight>; readonly hemi = new THREE.HemisphereLight(0xbfd8f2, 0x8d7f66, 1); private mat: THREE.ShaderMaterial; private fog: THREE.Fog; private dir = new THREE.Vector3(); night = 0; /** 0 clear .. 1 steady rain. */ rain = 0; private envT = -1e9; private env?: THREE.WebGLRenderTarget; private pm: THREE.PMREMGenerator; private hz = new THREE.Color();
  constructor(private scene: THREE.Scene, private r: THREE.WebGLRenderer, private q: Quality) {
    this.sun = sunlight(q); (this.sun.shadow as Partial<Rings>).attach?.(r); this.pm = new THREE.PMREMGenerator(r); this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: this.dir }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, night: { value: 0 }, under: { value: 0 }, cover: { value: 0 }, sunC: { value: new THREE.Color() }, belt: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform vec3 sun,top,hor,glow,sunC;uniform float night,under,cover,belt;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float e=max(v.y,0.);vec3 c=mix(hor,top,pow(1.-exp(-e*4.2),.85));float s=max(dot(v,sun),0.);c+=glow*(pow(s,7.)*.32*smoothstep(0.,.12,e)+pow(s,90.)*.55);c+=sunC*${GLOW('s')}*exp(-e*3.5);/* after sunset the shade of the earth and the pink band above it stand opposite the sun */{float o=smoothstep(.1,-.8,dot(normalize(v.xz+1e-5),normalize(sun.xz+1e-5)))*belt;c=mix(c,c*vec3(.74,.8,.98),o*smoothstep(.09,.0,e));c+=vec3(.2,.07,.1)*o*smoothstep(.03,.13,e)*smoothstep(.36,.14,e);}\n#ifndef PANO\nc+=vec3(1.,.95,.85)*smoothstep(.99955,.9998,s)*6.*(1.-night)*(1.-cover);\n#endif\nfloat open=1.;
      if(v.y>.015){vec2 p=v.xz/(v.y+.09);float k=smoothstep(.47,.74,fb(p*.62+3.+.35*fb(p*1.7)))*.8*smoothstep(.015,.2,v.y);c=mix(c,mix(hor*1.1+glow*.18,vec3(1.08),.6*(1.-night)*smoothstep(-.2,.6,fb(p*1.4+7.)))*(1.-night*.85),k);open-=k;float st=step(.9975,h(floor(v.xz/(v.y+.4)*230.)));c+=st*night*.6*(1.-k)*(1.-cover);c=mix(c,mix(hor,top,.5)*(.72+.5*fb(p*.8+9.)),cover*.85*smoothstep(.02,.25,v.y));}
      \n#ifdef PANO\ngl_FragColor=vec4(c,open);\n#else\ngl_FragColor=vec4(c*(1.-under),1.);\n#endif\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace('#include <tonemapping', '\n#include <tonemapping') });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = 100; /* last of the solid things, so that only the sky that is seen is worked out */ if (q !== 'high') this.pano = new Pano(this.mat, r); if (this.pano) this.dome.material = this.pano.mat; this.fog = new THREE.Fog(0xffffff, 200, 16000); scene.fog = this.fog; scene.add(this.dome, this.sun, this.hemi);
  }
  update(sec: number, under: number, focus: THREE.Vector3, mouth = under) {
    // Madrid, late September: solar noon near 13:50 local time.
    const h = ((sec / 3600 % 24) - 13.85) / 24 * Math.PI * 2, lat = 40.4 * Math.PI / 180, dec = -1.5 * Math.PI / 180, el = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h); this.dir.set(-Math.sin(h) * Math.cos(dec), el, Math.sin(lat) * Math.cos(dec) * Math.cos(h) - Math.cos(lat) * Math.sin(dec)).normalize();
    const day = sm(el, -.08, .22), low = sm(el, -.12, .02) * (1 - sm(el, .08, .4)); this.night = 1 - sm(el, -.07, .07); const u = this.mat.uniforms;
    u.top.value.setRGB(lerp(.004, .09, day), lerp(.007, .24, day), lerp(.02, .62, day)); this.hz.setRGB(lerp(.02, .56, day) + low * .3, lerp(.024, .7, day) + low * .1, lerp(.04, .86, day) - low * .06); u.hor.value.copy(this.hz); u.glow.value.setRGB(1 * (low + day * .5), .5 * low + .45 * day, .2 * low + .32 * day); u.night.value = this.night; u.under.value = mouth;
    const w = this.rain; if (w) { const g = lerp(.02, .4, day); this.hz.lerp(new THREE.Color(g, g * 1.04, g * 1.1), w * .9); u.hor.value.copy(this.hz); u.top.value.lerp(new THREE.Color(g * .62, g * .67, g * .74), w * .93); u.glow.value.multiplyScalar(1 - w * .92); }
    u.cover.value = w; const out = 1 - under; this.outH = lerp(.42, 1.05, day); this.outE = lerp(.3, .6, day); this.outS = (1 - w * .9) * 3.4 * sm(el, -.03, .12); this.sun.color.setRGB(1, lerp(.55, .95, sm(el, 0, .35)), lerp(.25, .86, sm(el, 0, .4))); this.sun.intensity = this.outS * out; (u.sunC.value as THREE.Color).copy(this.sun.color).multiplyScalar(this.outS); u.belt.value = low * (1 - w); this.shine = this.outS / 3.4 * out * (1 - w); this.hemi.intensity = (lerp(.42, 1.05, day) * out + .22 * under); this.hemi.color.copy(this.hz).lerp(new THREE.Color(.97, .93, .87), .62).lerp(new THREE.Color(1, .82, .62), under); this.scene.environmentIntensity = lerp(.3, .6, day) * out + .09 * under;
    this.fog.color.copy(this.hz).multiplyScalar(out * .92); this.fog.near = lerp(lerp(260, 40, w), 30, under); this.fog.far = lerp(lerp(19000, 2600, w), 900, sm(under, .5, 1)); if (under < .5 && this.night > .5) this.fog.far = 7000;
    if (el > .02) this.sun.position.copy(this.dir); else this.sun.position.set(0, 1, 0); this.sun.shadow.autoUpdate = this.sun.intensity > .01; // never switched off: that would rebuild every shader
    this.pano?.update(this.dir, mouth, w, this.night); if (Math.abs(sec - this.envT) > 900) { this.envT = sec; const s = new THREE.Scene(), d = this.dome.clone(); const m = this.mat.clone(); m.depthTest = false; d.renderOrder = -1; m.uniforms.under.value = 0; m.vertexShader = 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'; d.material = m; d.scale.setScalar(50); const g = new THREE.Mesh(new THREE.CircleGeometry(48, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, .27, .22).multiplyScalar(lerp(.05, 1, day)) })); g.rotation.x = -Math.PI / 2; g.position.y = -2; s.add(d, g); const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; const e = this.pm.fromScene(s, .02, .1, 100); this.r.toneMapping = tm; this.env?.dispose(); this.env = e; this.scene.environment = e.texture; m.dispose(); g.geometry.dispose(); }
  }
  /** What the open sky sends down, whether or not the train is in a tunnel: for the light worked out in the stations. */
  light(): Light {
    const u = this.mat.uniforms, h = this.outH, e = this.outE, c = this.hz, w = [.97, .93, .87], v = (x: THREE.Color, i: number) => (i ? i > 1 ? x.b : x.g : x.r), k = [0, 1, 2], sun = this.sun.color, tint = k.map(i => (v(c, i) * .38 + w[i] * .62) * h / Math.PI), T = u.top.value as THREE.Color, G = [.27, .21, .13], g = [.3, .27, .22];
    return { top: k.map(i => tint[i] + v(T, i) * e), hor: k.map(i => tint[i] + v(c, i) * e), low: k.map(i => G[i] * (h + v(sun, i) * this.outS * Math.max(0, this.dir.y)) / Math.PI + g[i] * e * (1 - this.night)), sun: k.map(i => v(sun, i) * this.outS), dir: [this.dir.x, this.dir.y, this.dir.z], night: this.night };
  }
  /** How strongly the sun shines where the eye is, for its rays. */ shine = 0; /** Where it stands. */ get to() { return this.dir; } private outH = 0; private outE = 0; private outS = 0;
  dispose() { this.pano?.dispose(); this.env?.dispose(); this.pm.dispose(); this.mat.dispose(); this.dome.geometry.dispose(); void this.q; }
}
