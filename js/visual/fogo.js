// FOGO DO BOITATÁ: brasas, bolas de fogo, ciclones e terra abrindo. Só enfeite: não muda a luta.
import * as THREE from 'three';
const RUIDO = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
vec3 cor(float k){return k<.33?mix(vec3(.32,.012,.0),vec3(.95,.09,.0),k/.33):k<.66?mix(vec3(.95,.09,.0),vec3(1.,.42,.02),(k-.33)/.33):mix(vec3(1.,.42,.02),vec3(1.,.9,.5),(k-.66)/.34);}`;
const CS = '\n#include <colorspace_fragment>\n';
const matBola = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 } },
  vertexShader: `uniform float t;varying vec3 p,nn,v;${RUIDO}void main(){p=position;vec3 q=position;float tr=smoothstep(.2,-2.4,q.x);q+=normal*(fb(vec3(q.x*2.+t*7.,q.y*3.,q.z*3.))-.45)*(.35+tr*.7);vec4 w=modelViewMatrix*vec4(q,1.);nn=normalize(normalMatrix*normal);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
  fragmentShader: `uniform float t,a;varying vec3 p,nn,v;${RUIDO}void main(){float f=abs(dot(normalize(nn),v)),tr=smoothstep(.3,-2.3,p.x),q=fb(vec3(p.x*2.2+t*8.,p.y*4.,p.z*4.));float k=f*1.05+q*.55-tr*.75;if(k<.28+tr*.12)discard;gl_FragColor=vec4(cor(clamp(k-.12,0.,1.)),a);${CS}}` });
// casca do ciclone: labaredas inclinadas que sobem girando. Só o lado da frente é desenhado, senão as faixas de trás cruzam e viram zigue-zague
const matCiclone = (fase, corte) => new THREE.ShaderMaterial({ transparent: true, side: THREE.FrontSide, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 }, sobe: { value: 0 } },
  vertexShader: `uniform float t;varying vec2 u;varying float l;${RUIDO}void main(){u=uv;vec3 q=position;float y=uv.y;q.xz*=1.+.13*sin(y*11.-t*8.+${fase.toFixed(1)})+.10*sin(uv.x*12.566+y*7.-t*13.);q.x+=.22*y*sin(t*4.+y*3.6);q.z+=.18*y*cos(t*3.6+y*3.6);vec4 w=modelViewMatrix*vec4(q,1.);l=abs(dot(normalize(normalMatrix*normal),normalize(-w.xyz)));gl_Position=projectionMatrix*w;}`,
  fragmentShader: `uniform float t,a,sobe;varying vec2 u;varying float l;${RUIDO}void main(){float g=6.2832*(u.x+u.y*1.15-t*1.35)+${fase.toFixed(1)};float q=fb(vec3(cos(g)*2.1,sin(g)*2.1,u.y*2.6-t*2.2)),q2=n(vec3(cos(g)*5.5,sin(g)*5.5,u.y*4.-t*3.5));float k=q*1.25+q2*.35-.30+(1.-u.y)*.18;k*=.55+.6*l;k-=smoothstep(sobe-.3,sobe,u.y)*.9;k-=smoothstep(.7,1.,u.y)*.4;if(k<${corte.toFixed(2)})discard;gl_FragColor=vec4(cor(clamp((k-${corte.toFixed(2)})*1.7+.12,0.,1.)),a);${CS}}` });
function funil(r0, r1, alt) { const g = new THREE.CylinderGeometry(1, 1, alt, 56, 40, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / alt + .5, r = r0 + (r1 - r0) * Math.pow(Math.max(0, y), 1.4); p.setXYZ(i, p.getX(i) * r, y * alt, p.getZ(i) * r); } g.computeVertexNormals(); return g; }
export class Fogo {
  constructor(cena, sorte = Math.random) {
    this.cena = cena; this.sorte = sorte; this.t = 0; this.vivos = [];
    const M = this.M = 1400; this.b = Array.from({ length: M }, () => ({ vida: 0 })); this.i = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); g.setAttribute('d', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); this.g = g;
    this.brasas = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 720 } },
      vertexShader: 'attribute vec3 d;varying vec3 e;uniform float h;void main(){e=d;vec4 w=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*w;gl_PointSize=d.x*h/-w.z*3.4;}',
      fragmentShader: `varying vec3 e;${RUIDO}void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(e.z>.5){r+=(n(vec3(q*2.5+e.x*90.,e.y*4.))-.5)*.9;}if(r>1.||e.y<=0.)discard;if(e.z>1.5){gl_FragColor=vec4(vec3(.36,.22,.11),(1.-smoothstep(.1,1.,r))*min(.42,e.y*.7));${CS}return;}float k=e.y*(1.15-r*.75);gl_FragColor=vec4(cor(clamp(k,0.,1.)),(1.-smoothstep(e.z>.5?.55:.3,1.,r))*min(1.,e.y*3.));${CS}}` }));
    this.brasas.frustumCulled = false; this.brasas.renderOrder = 6; cena.add(this.brasas);
    // torrões de terra que voam e rolam, com luz de verdade
    const T = this.T = 260; this.torroes = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), T); this.torroes.frustumCulled = false; this.k = Array.from({ length: T }, () => ({ vida: 0 })); this.kt = 0; this.M4 = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.va = new THREE.Vector3(); this.vb = new THREE.Vector3();
    for (let i = 0; i < T; i++) this.torroes.setColorAt(i, new THREE.Color([0x4a2c14, 0x6b4220, 0x2f1b0c, 0x8a5c30][i % 4])); cena.add(this.torroes);
    this.geoBola = new THREE.SphereGeometry(1, 40, 28); const p = this.geoBola.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < 0) { const k = 1 + x * .75; p.setXYZ(i, x * 2.5, p.getY(i) * k, p.getZ(i) * k); } } this.geoBola.computeVertexNormals();
    this.geoCic = [funil(.34, 1.05, 4.0), funil(.26, .78, 3.8), funil(.17, .5, 3.6)];
  }
  altura(px) { this.brasas.material.uniforms.h.value = px; }
  // bolas e ciclones que as regras movem; aqui só o desenho
  projetil(p) {
    const g = new THREE.Group(), s = Math.sign(p.vx) || 1;
    if (p.tipo === 'fogo') {
      const m = new THREE.Mesh(this.geoBola, matBola()); m.renderOrder = 5; m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m);
      return { g, passo: (e, q) => { m.material.uniforms.t.value = this.t; m.scale.setScalar(.25 * Math.min(1, .5 + q.idade / 12)); if (this.sorte() < .8) this.brasa(g.position, [-s * this.sorte() * 1.5, this.sorte() - .3, this.sorte() - .5], .03, .4); } };
    }
    const fase = (p.id || 0) * 2.1; this.geoCic.forEach((q, i) => { const m = new THREE.Mesh(q, matCiclone(i * 2.1, [.42, .30, .18][i])); m.renderOrder = 3.3 - i * .1; g.add(m); });
    return { g, passo: (e, q) => { const k = Math.min(1, q.idade / 16), a = q.idade / 60; g.position.z = Math.sin(a * 5 + fase) * .45 * k - .15; g.scale.set(.5 + .5 * k, .9, .5 + .5 * k); g.children.forEach(m => { m.material.uniforms.t.value = this.t; m.material.uniforms.sobe.value = 1.25 * k; });
      for (let i = 0; i < 2; i++) { const b = this.sorte() * 6.28, y = this.sorte() * 3 * k, r = .4 + y * .25; this.brasa({ x: g.position.x + Math.cos(b) * r, y, z: g.position.z + Math.sin(b) * r }, [-Math.sin(b) * 3, 1.5, Math.cos(b) * 3], .03, .5); } } };
  }
  // fogo que sai do próprio corpo, conforme o golpe. T = segundos dentro da animação
  corpo(b, c, dt) {
    if (dt <= 0) return; const s = this.sorte, n = c.golpe ? c.anim : c.anim === 'vitoria' ? 'vitoria' : '', T = (b.fracao || 0) * (b.clipes[c.anim]?.duration || 1), ant = b.antT ?? 0; b.antT = T;
    const passou = q => ant < q && T >= q, V = o => b.nome[o].getWorldPosition(new THREE.Vector3()), osso = i => V('coluna_' + String(i).padStart(2, '0')), L = c.lado, forca = b.brilho || 0, vezes = x => Math.floor(x * dt * 60 + s());
    if (forca > .1) for (let k = vezes(2.2 * forca); k > 0; k--) { const o = osso(4 + Math.floor(s() * 50)); if (o.y > .05) this.brasa({ x: o.x + (s() - .5) * .4, y: o.y + .25, z: o.z + (s() - .5) * .4 }, [s() - .5, .6 + s(), s() - .5], .022, .7); }
    if (n !== 'chute') b.rabo = null; if (!n) return; const boca = V('lingua_3');
    if (n === 'soco' && T > .13 && T < .32) this.jorro(boca, { x: .9 * L, y: -.05, z: .3 }, vezes(4), 2.4, .035, .4, 0, .5);
    else if (n === 'chute' && T > .1 && T < .78) { const r = osso(0), a = b.rabo || r; for (let k = 0; k < 14; k++) { const p = a.clone().lerp(r, k / 14); this.brasa(p, [(s() - .5) * .5, .5, (s() - .5) * .5], .1 * (.5 + s() * .9), .16, 1.6, 1); if (k % 4 === 0) this.brasa(p, [(s() - .5) * 2, 1, (s() - .5) * 2], .03, .5); } b.rabo = r; }
    else if (n === 'especial1') { for (const q of [.27, .5, .74]) if (passou(q)) this.jorro(boca, { x: L, y: 0, z: .3 }, 12, 3, .05, .3, 1, .3); }
    else if (n === 'especial2') {
      if (T > .1 && T < .4) this.terra(c.x, 0, vezes(4), 1.8); if (passou(.12)) this.buraco(c.x, 0, 1.9, .7); if (passou(.56)) { this.buraco(c.x, 0, 2, 1.5); this.terra(c.x, 0, 46, 4); } if (T > .56 && T < 1) this.terra(c.x, 0, vezes(3), 2.5);
      if (T > .6 && T < 1.5) for (let k = vezes(4); k > 0; k--) { const o = osso(Math.floor(s() * 54)); if (o.y > .2) { const a = s() * 6.28; this.brasa({ x: o.x + Math.cos(a) * .4, y: o.y, z: o.z + Math.sin(a) * .4 }, [-Math.sin(a) * 2.5, .8, Math.cos(a) * 2.5], .035, .6); } }
    } else if (n === 'especial3') {
      if (passou(.72)) { const o = V('cabeca'); b.furo = o; this.buraco(o.x, o.z, 1, 1); this.terra(o.x, o.z, 44, 3.6); this.explode({ x: o.x, y: .3, z: o.z }, 1.5); } if (b.furo && T > .74 && T < 1.3) this.terra(b.furo.x, b.furo.z, vezes(2), 1.8);
      if (passou(1.44)) { const o = V('cabeca'); this.buraco(o.x, o.z, 1, 1); this.terra(o.x, o.z, 20, 2.4); }
    } else if ((n === 'forte' && T > 1 && T < 1.9) || (n === 'vitoria' && T > .55 && T < 1.4)) this.jorro(boca, { x: .3 * L, y: 1, z: .1 }, vezes(3), 2.4, .06, .4, 1, .3);
  }
  // tipo 0 = faísca redonda; 1 = labareda solta
  brasa(p, v, tam, vida, sobe = 1.2, tipo = 0) { const i = this.i = (this.i + 1) % this.M; this.b[i] = { x: p.x, y: p.y, z: p.z, vx: v[0], vy: v[1], vz: v[2], tam, vida, total: vida, sobe, tipo }; }
  jorro(p, dir, n, forca, tam = .03, vida = .5, tipo = 0, abre = .5) { const s = this.sorte; for (let i = 0; i < n; i++) { const f = forca * (.3 + s() * .9), r = () => (s() - .5) * 2 * abre * forca; this.brasa(p, [dir.x * f + r(), dir.y * f + r(), dir.z * f + r()], tam * (.5 + s()), vida * (.5 + s() * .8), 1.4, tipo); } }
  terra(x, z, n, f, raio = .5) {
    const s = this.sorte; for (let i = 0; i < n; i++) { const a = s() * 6.28, r = raio * (.5 + s() * .7), v = f * (.35 + s() * .8), tam = .018 + s() * s() * .085, q = this.k[this.kt = (this.kt + 1) % this.T]; Object.assign(q, { x: x + Math.cos(a) * r, y: .05, z: z + Math.sin(a) * r, vx: Math.cos(a) * v * .55, vy: v * (.8 + s()), vz: Math.sin(a) * v * .55, sx: tam * (.7 + s() * .7), sy: tam * (.6 + s() * .5), sz: tam * (.7 + s() * .7), g: s() * 6, w: (s() - .5) * 18, vida: 1.1 });
      if (i % 2 === 0) this.brasa({ x: x + Math.cos(a) * r, y: .1, z: z + Math.sin(a) * r }, [Math.cos(a) * v * .4, .3 + s() * v * .25, Math.sin(a) * v * .4], .14 + s() * .14, .7, .3, 2); }
  }
  poe(obj, dur, passo) { this.cena.add(obj); const e = { obj, dur, t: 0, passo }; this.vivos.push(e); return e; }
  bola(p, lado, r = .22, vel = 6.5, alcance = 9, bate = null) {
    const m = new THREE.Mesh(this.geoBola, matBola()); m.renderOrder = 5; m.position.copy(p); m.scale.setScalar(r); m.rotation.y = lado > 0 ? 0 : Math.PI; const y0 = p.y, z0 = p.z;
    return this.poe(m, alcance / vel, (e, k, dt) => { m.position.x += lado * vel * dt; m.position.z += (0 - m.position.z) * dt * 4; m.position.y += (Math.min(y0, 1.25) - m.position.y) * dt * 2.2; m.scale.setScalar(r * Math.min(1, .5 + e.t * 8)); if (this.sorte() < .9) this.brasa(m.position, [-lado * this.sorte() * 1.5, (this.sorte() - .3), (this.sorte() - .5)], .03, .4);
      if (bate !== null && (m.position.x - bate) * lado > 0) { e.t = 99; this.explode(m.position, 1); } });
  }
  explode(p, k = 1) { this.jorro(p, { x: 0, y: .3, z: 0 }, 26 * k, 3.2, .04, .45, 0, 1); this.jorro(p, { x: 0, y: .5, z: 0 }, 14 * k, 1.3, .11 * k, .32, 1, .8); }
  ciclone(x, z, dur, anda) {
    const g = new THREE.Group(); this.geoCic.forEach((q, i) => { const m = new THREE.Mesh(q, matCiclone(i * 2.1, [.42, .30, .18][i])); m.renderOrder = 3 - i * .1 + .3; g.add(m); });
    return this.poe(g, dur, (e, k) => { const [px, pz] = anda(k); g.position.set(x + px, 0, z + pz); const s = Math.min(1, e.t / .35), f = Math.min(1, (1 - k) * 5); g.scale.set(.5 + .5 * s, 1, .5 + .5 * s); g.children.forEach(m => { m.material.uniforms.sobe.value = 1.25 * s * (.35 + .65 * f); m.material.uniforms.a.value = f; });
      for (let i = 0; i < 3; i++) { const a = this.sorte() * 6.28, y = this.sorte() * 3 * s, r = .4 + y * .25; this.brasa({ x: g.position.x + Math.cos(a) * r, y, z: g.position.z + Math.sin(a) * r }, [-Math.sin(a) * 3, 1.5, Math.cos(a) * 3], .03, .5); } });
  }
  // buraco na terra: mancha escura rachada com a borda em brasa
  buraco(x, z, r, dur) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t,a;${RUIDO}void main(){float r=length(u),g=atan(u.y,u.x);float ra=n(vec3(cos(g)*3.2,sin(g)*3.2,1.))*.42+n(vec3(cos(g)*9.,sin(g)*9.,2.))*.24;float d=r-(.34+ra);if(d>.0)discard;float brasa=smoothstep(-.16,-.02,d)*(.6+.4*n(vec3(u*6.,t*3.)));gl_FragColor=vec4(mix(vec3(.018,.008,.004),vec3(1.,.22,.01),brasa),a);${CS}}` }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); m.renderOrder = -7;
    return this.poe(m, dur, (e, k) => { m.scale.setScalar(r * Math.min(1, e.t / .12)); m.material.uniforms.a.value = Math.min(1, (1 - k) * 4); });
  }
  passo(dt) {
    this.t += dt;
    for (const e of [...this.vivos]) { e.t += dt; e.obj.traverse(o => { if (o.material?.uniforms?.t) o.material.uniforms.t.value = this.t; }); if (e.t < e.dur) e.passo(e, e.t / e.dur, dt); if (e.t >= e.dur) { this.cena.remove(e.obj); e.obj.traverse(o => { if (!o.material?.userData.guarda) o.material?.dispose(); }); this.vivos.splice(this.vivos.indexOf(e), 1); } }
    const p = this.g.attributes.position, d = this.g.attributes.d; this.b.forEach((q, i) => { if (q.vida <= 0 && q.apagada) return; q.apagada = q.vida <= 0; if (q.vida > 0) { q.vida -= dt; const f = Math.exp(-dt * 2.5); q.vx *= f; q.vz *= f; q.vy = q.vy * f + q.sobe * dt * 2; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; } const k = Math.max(0, q.vida / (q.total || 1)); p.setXYZ(i, q.x || 0, q.y || 0, q.z || 0); d.setXYZ(i, (q.tam || 0) * (q.tipo === 2 ? 1.5 - k * .8 : q.tipo ? .45 + k * .75 : .4 + k * .6), k, q.tipo || 0); }); p.needsUpdate = d.needsUpdate = true;
    this.k.forEach((q, i) => { if (q.vida <= 0 && q.apagada) return; q.apagada = q.vida <= 0; let e = 0; if (q.vida > 0) { q.vida -= dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.g += q.w * dt; if (q.y < q.sy && q.vy < 0) { q.y = q.sy; q.vy *= -.3; q.vx *= .6; q.vz *= .6; q.w *= .5; } e = Math.min(1, q.vida * 4); } this.M4.compose(this.va.set(q.x || 0, q.y || 0, q.z || 0), this.Q.setFromEuler(this.E.set(q.g || 0, (q.g || 0) * .7, 0)), this.vb.set((q.sx || 0) * e, (q.sy || 0) * e, (q.sz || 0) * e)); this.torroes.setMatrixAt(i, this.M4); }); this.torroes.instanceMatrix.needsUpdate = true;
  }
  limpa() { this.vivos.forEach(e => this.cena.remove(e.obj)); this.vivos = []; this.b.forEach(b => { b.vida = 0; b.apagada = false; }); this.k.forEach(b => { b.vida = 0; b.apagada = false; }); }
}
