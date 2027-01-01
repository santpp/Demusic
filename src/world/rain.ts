import * as THREE from 'three';
/** Falling rain: streaks in a box that travels with the camera, leaning with the train's speed. */
export class Rain {
  readonly mesh: THREE.LineSegments; private mat: THREE.ShaderMaterial; private vel = new THREE.Vector3();
  constructor(n: number, private snow = false) {
    const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = [Math.random(), Math.random(), Math.random()]; p.set([...q, ...q], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: new THREE.Vector3() }, vel: { value: this.vel }, cam: { value: new THREE.Vector3() }, k: { value: 1 } },
      vertexShader: 'attribute float e;uniform vec3 t,vel,cam;varying float a;void main(){vec3 b=vec3(44.,26.,44.);vec3 p=mod(position*b+t-cam,b)-b*.5;a=(1.-e*.8)*smoothstep(2.2,5.,length(p.xz));p+=cam+vel*e*.022;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float k;varying float a;void main(){gl_FragColor=vec4(vec3(.72,.77,.82),a*.34*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    if (snow) {
      this.mat.vertexShader = this.mat.vertexShader.replace('vel*e*.022','vec3(.018,-.044,.01)*e').replace('e*.8','e*.18');
      this.mat.fragmentShader = this.mat.fragmentShader.replace('vec3(.72,.77,.82),a*.34','vec3(1.),a*.94');
    }
    this.mesh = new THREE.LineSegments(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  update(dt: number, cam: THREE.Vector3, moving: THREE.Vector3, k: number) { this.mesh.visible = k > .02; const u = this.mat.uniforms; this.vel.set(1.2, this.snow ? -1.6 : -9.5, .6); (u.t.value as THREE.Vector3).addScaledVector(this.vel,dt); this.vel.sub(moving); u.cam.value.copy(cam); u.k.value = k; }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); }
}
