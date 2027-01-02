// ÁGUA DOS COMBOS DA IARA: jorro que sobe do chão, chuva em cima do rival, arco do chute e canto com ondas.
// Por quê um arquivo separado: o agua.js já aprovado fica intacto; este só pega emprestado as peças dele.
import * as THREE from 'three';
const CORES = `vec3 F=vec3(.002,.10,.125),A=vec3(.010,.44,.43),C=vec3(.13,.82,.76),E=vec3(.92,1.,.99);`;
const RUIDO = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.6+n(p*2.1+3.)*.28+n(p*4.3+7.)*.12;}`;
const FIM = '\n#include <colorspace_fragment>\n';
// jorro: um tubo de água que cresce de baixo para cima e abre no topo, como uma fonte
const matJorro = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, s: { value: 0 }, some: { value: 0 }, alto: { value: 2.3 } },
  vertexShader: `uniform float t,s,alto;varying vec2 u;${RUIDO}void main(){u=uv;float g=uv.x*6.2832,y=uv.y,b=n(vec3(cos(g)*2.2,sin(g)*2.2,y*3.-t*7.));float r=.34-.12*sin(3.14*min(1.,y*1.25))+smoothstep(.68,1.,y)*.42+(b-.5)*.16;float dente=n(vec3(cos(g)*3.5,sin(g)*3.5,t*3.))*.35*y*y;vec3 q=vec3(cos(g)*r,y*s*alto*(1.-dente),sin(g)*r);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader: `uniform float t,some;varying vec2 u;${RUIDO}void main(){float g=u.x*6.2832,b=fb(vec3(cos(g)*3.,sin(g)*3.,u.y*4.-t*9.)),fio=fb(vec3(cos(g)*7.,sin(g)*7.,u.y*1.5-t*6.));if(b*.8+.2*(1.-u.y)<some*1.05)discard;${CORES}vec3 c=mix(F,A,smoothstep(.0,.25,u.y+b*.2));c=mix(c,C,smoothstep(.46,.60,fio));c=mix(c,F,smoothstep(.40,.30,fio)*.7);c=mix(c,E,smoothstep(.62,.72,fio));c=mix(c,E,smoothstep(.86,.97,u.y+b*.14));gl_FragColor=vec4(c,.93);${FIM}}` });
export class AguaCombo {
  constructor(agua) { this.a = agua; this.geo = { tubo: new THREE.CylinderGeometry(1, 1, 1, 64, 26, true), pingo: new THREE.ConeGeometry(.024, .42, 6) }; }
  // prepara as tintas novas antes da luta, para o primeiro combo não engasgar; ficam guardadas na memória
  ensaia(cena) { const g = this.guarda = new THREE.Group(), j = new THREE.Mesh(this.geo.tubo, matJorro()), c = new THREE.InstancedMesh(this.geo.pingo, new THREE.MeshBasicMaterial({ transparent: true }), 1); c.setColorAt(0, new THREE.Color(1, 1, 1)); j.material.uniforms.s.value = 1; g.add(j, c); g.children.forEach(o => { o.frustumCulled = false; }); g.position.y = 1; cena.add(g); }
  // sobe em 0,08 s, segura e desmancha
  jorro(x, alto = 2.3, dur = .6, largo = 1) { const m = new THREE.Mesh(this.geo.tubo, matJorro()), u = m.material.uniforms; m.position.set(x, 0, 0); m.scale.set(largo, 1, largo); m.renderOrder = 4; u.alto.value = alto; this.a.gotas(22, x, .15, .2, 0, 4.2, 2.6, .055, .6);
    return this.a.poe(m, dur, (e, k) => { u.t.value = this.a.t; const s = Math.min(1, e.t / .08); u.s.value = 1 - (1 - s) ** 2; u.some.value = Math.max(0, (k - .42) / .58); if (e.t < .3) this.a.gotas(2, x, alto * .9, .1, 0, 1.8, 2.8, .05, .5); }); }
  // arco: a mesma lua de água da Lâmina, virada de baixo para cima (sobe) ou deitada (deita)
  arco(pega, lado, { deita = 0, sobe = true, tam = 1, dur = .32, ate = .1 } = {}) { const m = new THREE.Mesh(this.a.geo.lamina, this.a.geoMat()), u = m.material.uniforms; m.renderOrder = 4; m.scale.set(lado * tam, (sobe ? -1 : 1) * tam, tam); m.rotation.x = deita; let p = pega();
    return this.a.poe(m, dur, (e, k) => { if (e.t < ate) p = pega(); m.position.copy(p); u.t.value = this.a.t; u.k.value = Math.min(1.1, e.t / ate); const q = Math.max(0, (k - .4) / .6); u.some.value = q * q; u.raio.value = .86 + .22 * k; u.esp.value = .36;
      if (e.t < ate) { const a = (1.78 - Math.min(1, e.t / ate) * 2.6), v = new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(u.raio.value); m.updateMatrixWorld(); v.applyMatrix4(m.matrixWorld); this.a.gotas(4, v.x, v.y, v.z, lado * 1.2, 1.6, 1.8, .045, .5); } }); }
  // chuva: três bolas de água viram uma nuvem baixa, e dela caem pingos compridos
  chuva(x, dur = .62, alto = 2.75) { const N = 80, g = new THREE.InstancedMesh(this.geo.pingo, new THREE.MeshBasicMaterial({ transparent: true, opacity: .95 }), N), cor = [0x07565f, 0x1fb7b0, 0x0f8f88, 0xf2fffb].map(c => new THREE.Color(c)), o = new THREE.Object3D(), s = this.a.sorte;
    const P = Array.from({ length: N }, (_, i) => { g.setColorAt(i, cor[i % 4]); return [(s() - .5) * 1.15, (s() - .5) * .9, s(), .8 + s() * .5]; }); g.renderOrder = 4;
    [[-.38, 0, .30], [.05, .10, .40], [.42, -.01, .29]].forEach(([dx, dy, r], i) => { const p = new THREE.Vector3(x + dx, alto + dy, 0), e = this.a.bola(() => p, dur * .95, .05); const f = e.passo; e.passo = (q, k) => { f(q, k); const b = Math.min(1, q.t / .08) * Math.min(1, (1 - k) * 4); q.m.scale.set(r * 1.25 * b + .001, r * .62 * b + .001, r * b + .001); }; });
    return this.a.poe(g, dur, (e, k) => { P.forEach(([dx, dz, f, v], i) => { const y = alto - .15 - (((e.t * 6.5 * v) / alto + f) % 1) * alto, nasceu = e.t * 6.5 * v > (alto - y) * .98, acaba = k > .8 && y > alto * (1 - (k - .8) * 5); o.position.set(x + dx, y, dz); o.scale.setScalar(nasceu && !acaba && y > .1 ? v : .0001); o.updateMatrix(); g.setMatrixAt(i, o.matrix); }); g.instanceMatrix.needsUpdate = true;
      if (e.t > .1 && k < .85) { this.a.gotas(2, x + (s() - .5) * 1.1, .06, (s() - .5) * .6, 0, 1.7, 1.2, .035, .35); this.a.gotas(1, x + (s() - .5) * .4, 1.75, .1, 0, 1.2, 1.6, .035, .35); } }); }
  // canto: luas de água saem da boca, crescem e passam pelo rival
  canto(p, lado, d = 1.5) { for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(this.a.geo.lamina, this.a.geoMat()), u = m.material.uniforms, esp = i * .085; m.renderOrder = 4; m.rotation.z = lado * .45; 
    this.a.poe(m, .40 + esp, (e) => { const k = Math.max(0, e.t - esp) / .40; m.visible = e.t >= esp; const z = .28 + .95 * k; m.scale.set(lado * z * .8, z, z); m.position.set(p.x + lado * d * (1 - (1 - k) ** 1.5) - lado * .3 * z, p.y - .22 * k - .05, .05); u.t.value = this.a.t; u.k.value = 1.1; u.raio.value = .95; u.esp.value = .30; u.some.value = Math.max(0, (k - .6) / .4); if (m.visible && k < .7) this.a.gotas(1, m.position.x + lado * z * .75, p.y - .2 * k, .1, lado * 2, .3, 1.6, .035, .35); }); } }
}
