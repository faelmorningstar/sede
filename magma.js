// MAGMA DA MULA: chão que racha, pedras que voam e fogo magenta. Só enfeite: não muda a luta.
// Por quê reaproveitar o fogo do Boitatá: é a mesma "máquina" de faíscas e terra; aqui só trocamos a tinta e criamos peças novas.
import * as THREE from 'three'; import { Fogo } from './fogo.js';
const RUIDO = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
vec3 cor(float k){return k<.33?mix(vec3(.25,.0,.05),vec3(.72,.0,.16),k/.33):k<.66?mix(vec3(.72,.0,.16),vec3(1.,.05,.30),(k-.33)/.33):mix(vec3(1.,.05,.30),vec3(1.,.62,.78),(k-.66)/.34);}`;
const COR_MAGENTA = RUIDO.match(/vec3 cor\([\s\S]*$/)[0], CS = '\n#include <colorspace_fragment>\n';
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Magma extends Fogo {
  constructor(cena, pedras, matPedra, sorte = Math.random) {
    super(cena, sorte); const m = this.brasas.material; m.fragmentShader = m.fragmentShader.replace(/vec3 cor\([\s\S]*?\}(?=void|\n|varying)/, COR_MAGENTA);
    for (let i = 0; i < this.T; i++) this.torroes.setColorAt(i, new THREE.Color([0x7d5a3a, 0x5c4028, 0x3a2a1c, 0x94704a][i % 4]));
    // pedras de verdade, tiradas do lombo dela, com a mesma pintura
    this.geoPedra = pedras.map(q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.computeVertexNormals(); return g; });
    this.matPedra = matPedra.clone(); this.matPedra.normalMap = null; this.matPedra.flatShading = true;
    this.geoLasca = new THREE.ConeGeometry(.5, 1, 5, 1); this.geoLasca.translate(0, .32, 0); this.matLasca = new THREE.MeshStandardMaterial({ color: 0x6e4e32, roughness: 1, flatShading: true });
    this.geoPlano = new THREE.PlaneGeometry(2, 2); this.geoRoda = new THREE.CylinderGeometry(1.06, 1, 1, 96, 1, true); this.geoSombra = new THREE.CircleGeometry(1, 40); this.geoJato = this.formaJato();
    this.matPedra.userData.guarda = this.matLasca.userData.guarda = true;   // tinta usada por todas as pedras: não jogar fora quando uma some
    this.tremor = 0; this.noite = 0;
  }
  formaJato() {
    const g = new THREE.CylinderGeometry(1, 1, 1, 40, 24, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, r = .34 - .20 * sm(0, .35, y) + .20 * sm(.55, 1, y); p.setXYZ(i, p.getX(i) * r, y, p.getZ(i) * r); } g.computeVertexNormals(); return g;
  }
  pedra(r, i = 0) { const m = new THREE.Mesh(this.geoPedra[i % this.geoPedra.length], this.matPedra); m.scale.setScalar(r); m.layers.enable(1); return m; }
  tira(e) { this.cena.remove(e.obj); }
  // pedra que sai do chão, espera no ar e é chutada. alvoX = onde ela estoura
  arremessa(p0, p1, r, espera, alvo, dur, i, aoBater) {
    const m = this.pedra(r, i), giro = new THREE.Vector3(this.sorte() * 4 - 2, this.sorte() * 4 - 2, this.sorte() * 4 - 2); m.position.copy(p0);
    return this.poe(m, espera + dur, (e, k, dt) => {
      if (e.t < espera) { const q = e.t / espera, s = 1 - (1 - q) * (1 - q); m.position.lerpVectors(p0, p1, s); m.rotation.x += giro.x * dt * 2; m.rotation.z += giro.z * dt * 2; }
      else { const q = (e.t - espera) / dur; m.position.lerpVectors(p1, alvo, q); m.position.y += .35 * 4 * q * (1 - q) * (.4 + i * .3); m.rotation.x += giro.x * dt * 6; m.rotation.z -= 14 * dt; if (this.sorte() < .9) this.brasa(m.position, [(this.sorte() - .5) * .6, .3, (this.sorte() - .5) * .6], .035, .35); if (this.sorte() < .4) this.brasa(m.position, [0, .1, 0], .10, .4, .2, 2);
        if (q > .96 && !e.fim) { e.fim = 1; e.t = 99; this.estilhaca(alvo, r); aoBater?.(); } } });
  }
  estilhaca(p, r = .2) { const s = this.sorte; for (let i = 0; i < 9; i++) { const a = s() * 6.28, t = r * (.12 + s() * .28), q = this.k[this.kt = (this.kt + 1) % this.T]; Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * 2.2 * s(), vy: 1 + s() * 2.6, vz: Math.sin(a) * 1.6 * s(), sx: t, sy: t * .8, sz: t, g: s() * 6, w: (s() - .5) * 20, vida: 1.2, apagada: false }); } this.explode(p, .55); }
  // racha no chão, de A até B: abre correndo, com magma no fundo e lascas levantando dos lados
  racha(a, b, dur = 1, larg = .62, abre = .16, lascas = 14) {
    const L = Math.hypot(b.x - a.x, b.z - a.z), g = new THREE.Group(), s = this.sorte, sem = s() * 90;
    const m = new THREE.Mesh(this.geoPlano, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 }, k: { value: 0 }, L: { value: L / larg }, sem: { value: sem } }, vertexShader: VERT,
      fragmentShader: `varying vec2 u;uniform float t,a,k,L,sem;${RUIDO}float zig(float x,float s){return (n(vec3(x*1.7,s,.5))-.5)*.75+(abs(fract(x*1.1+s)*2.-1.)-.5)*.34;}
      void main(){float x=u.x*L,y=u.y*2.-1.;float ponta=smoothstep(k,k-.10,u.x);float w=(.17*(1.-u.x*.55)+.03)*ponta*smoothstep(0.,.05,u.x);float d=abs(y-zig(x,sem))-w;
      for(int i=0;i<7;i++){float x0=(float(i)+.6)*L/7.5,q=(x-x0),sg=mod(float(i),2.)<.5?1.:-1.;if(q>0.&&q<.95&&u.x<k){float yy=zig(x0,sem)+sg*q*(.75+.3*h(vec3(float(i),1.,2.)))+.10*sin(q*17.+float(i));d=min(d,abs(y-yy)-.055*(1.-q/.95));}}
      if(d>.05)discard;float f=smoothstep(.0,-.10,d);float br=.55+.45*n(vec3(x*3.,y*3.,t*2.5));vec3 c=d>-.012?vec3(.028,.014,.012):cor(clamp(.30+f*.8*br,0.,1.));gl_FragColor=vec4(mix(vec3(.05,.02,.02),c,a),smoothstep(0.,.25,a));${CS}}` }));
    m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(L / 2, larg, 1); m.renderOrder = -7; g.add(m); g.position.set((a.x + b.x) / 2, .014, (a.z + b.z) / 2); g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    const l = []; for (let i = 0; i < lascas; i++) { const q = new THREE.Mesh(this.geoLasca, this.matLasca), k = (i + .5) / lascas, lado = i % 2 ? 1 : -1, t = (.06 + s() * .09) * (1.1 - k * .3); q.position.set((k - .5) * L, -.3, lado * (.13 + s() * .12)); q.userData = { k, t, y: s() * 6 }; q.rotation.set(lado * (.5 + s() * .5), s() * 6, (s() - .5) * .5); q.scale.set(t, t * (1.3 + s()), t); q.layers.enable(1); g.add(q); l.push(q); }
    return this.poe(g, dur, (e, k, dt) => { const c = Math.min(1.12, e.t / abre * 1.12), f = Math.min(1, (1 - k) * 3); m.material.uniforms.k.value = c; m.material.uniforms.a.value = f; m.material.uniforms.t.value = this.t;
      for (const q of l) { const v = sm(q.userData.k, q.userData.k + .25, c) * sm(0, .5, f); q.position.y = -.3 + .3 * v; q.visible = v > .02; }
      if (c < 1.1) { const x = a.x + (b.x - a.x) * Math.min(1, c), z = a.z + (b.z - a.z) * Math.min(1, c); this.terra(x, z, 3, 1.8, .12); this.jorro({ x, y: .06, z }, { x: 0, y: 1, z: 0 }, 4, 1.8, .035, .4, 0, .3); } });
  }
  // cratera redonda: rachaduras em estrela com magma
  cratera(x, z, r, dur) {
    const sem = this.sorte() * 90, m = new THREE.Mesh(this.geoPlano, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 }, k: { value: 0 }, sem: { value: sem } }, vertexShader: VERT,
      fragmentShader: `varying vec2 u;uniform float t,a,k,sem;${RUIDO}void main(){vec2 p=u*2.-1.;float r=length(p),g=atan(p.y,p.x);float q=g/6.2832*11.+(n(vec3(p*6.,sem))-.5)*.75;float id=floor(q);float d=abs(fract(q)-.5)*2.*r*.28;float al=k*(.55+.45*h(vec3(mod(id,11.),sem,1.)));float w=.045*(1.-r/al)+.006;
      float an=abs(r-.30*k-(n(vec3(p*5.,3.))-.5)*.16);float e=min(d-w,an-.022*step(r,al));if(r<.13*k)e=min(e,-.06);if(e>.018||r>al)discard;float br=.6+.4*n(vec3(p*7.,t*2.5));vec3 c=e>-.002?vec3(.028,.014,.012):cor(clamp((.45+smoothstep(0.,-.035,e)*.6)*br+.1,0.,1.));gl_FragColor=vec4(mix(vec3(.05,.02,.02),c,a),smoothstep(0.,.25,a));${CS}}` }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .013, z); m.scale.setScalar(r); m.renderOrder = -7;
    return this.poe(m, dur, (e, k) => { m.material.uniforms.k.value = Math.min(1, .3 + e.t / .10); m.material.uniforms.a.value = Math.min(1, (1 - k) * 3); });
  }
  // muralha de fogo que se abre em roda, como a onda de uma pedra na água
  roda(x, z, r1, dur, alt = 1.7, atraso = 0) {
    const g = new THREE.Group(), fz = f => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 }, r: { value: 1 } }, vertexShader: 'varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 p;uniform float t,a,r;${RUIDO}void main(){float g=u.x*6.2832;vec2 c=vec2(cos(g),sin(g))*(1.6+r*1.5);float q=fb(vec3(c*1.5,u.y*1.3-t*3.2+${f}.)),q2=n(vec3(c*4.,u.y*3.-t*5.));float k=q*1.5+q2*.35-u.y*1.05+.05;k-=(1.-a)*.9;float pe=n(vec3(c*9.,t*2.))*.16+n(vec3(c*22.,t*3.))*.06;if(k<.30||u.y<pe)discard;k-=smoothstep(.16,.0,u.y-pe)*.55;k=max(k,.31);gl_FragColor=vec4(cor(clamp((k-.30)*1.15+.12,0.,.92)),1.);${CS}}` });
    for (const [i, e] of [[0, 1], [1, .86]]) { const q = new THREE.Mesh(this.geoRoda, fz(i * 5)); q.position.y = .5 * (i ? .7 : 1); q.scale.set(e, i ? .7 : 1, e); q.renderOrder = 4 + i * .1; g.add(q); } g.position.set(x, 0, z); g.visible = false;
    return this.poe(g, dur + atraso, (e, _, dt) => { if (e.t < atraso) return; g.visible = true; const k = (e.t - atraso) / dur, s = 1 - Math.pow(1 - k, 1.7), r = .3 + r1 * s; g.scale.set(r, alt * (.4 + .6 * sm(0, .25, k)), r); g.children.forEach(m => { m.material.uniforms.t.value = this.t; m.material.uniforms.r.value = r; m.material.uniforms.a.value = 1 - sm(.55, 1, k); });
      for (let i = 0; i < 6; i++) { const b = this.sorte() * 6.28; this.brasa({ x: x + Math.cos(b) * r, y: this.sorte() * .8, z: z + Math.sin(b) * r }, [Math.cos(b) * 2.5, 1.5 + this.sorte() * 2, Math.sin(b) * 2.5], .035, .7); } });
  }
  // solo que esquenta: brilha, vira crosta de lava e escurece de volta. calor(t) = 0 a 1
  poca(x, z, r, dur, esquenta, atraso = 0) {
    const sem = this.sorte() * 90, m = new THREE.Mesh(this.geoPlano, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, q: { value: 0 }, a: { value: 1 }, sem: { value: sem } }, vertexShader: VERT,
      fragmentShader: `varying vec2 u;uniform float t,q,a,sem;${RUIDO}vec2 h2(vec2 p){return vec2(h(vec3(p,1.)),h(vec3(p,7.)));}
      void main(){vec2 p=u*2.-1.;float r=length(p),g=atan(p.y,p.x);float bo=.80*(.35+.65*smoothstep(0.,.7,q))+(n(vec3(cos(g)*2.2,sin(g)*2.2,sem))-.5)*.34;if(r>bo)discard;
      vec2 s=p*4.5+sem,i=floor(s),f=fract(s);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));vec2 w=o+.5+.42*sin(t*1.6+6.28*h2(i+o))-f;float d=dot(w,w);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
      float veio=1.-smoothstep(.0,.30-.12*(1.-q),sqrt(d2)-sqrt(d1));float centro=1.-r/bo;float c=q*(.30+.55*centro)+veio*q*.55+.10*n(vec3(p*6.,t*3.));float cr=smoothstep(.20,.55,c);vec3 k=mix(vec3(.09,.03,.035),cor(clamp(c,0.,1.)),cr);
      gl_FragColor=vec4(k,a*smoothstep(0.,.10,bo-r)*smoothstep(0.,.25,q+.25*veio));${CS}}` }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); m.scale.setScalar(r); m.renderOrder = -7;
    return this.poe(m, dur + atraso, (e, _, dt) => { const T = e.t - atraso; m.visible = T > 0; if (T < 0) return; const fim = Math.min(1, (dur - T) / (dur * .45)); m.material.uniforms.q.value = sm(0, esquenta, T) * (.35 + .65 * fim); m.material.uniforms.a.value = Math.min(1, (dur - T) / (dur * .2)); m.material.uniforms.t.value = this.t;
      if (T < esquenta && this.sorte() < .7) { const b = this.sorte() * 6.28, q = r * .7 * this.sorte(); this.brasa({ x: x + Math.cos(b) * q, y: .04, z: z + Math.sin(b) * q }, [0, .8 + this.sorte(), 0], .022, .5); } });
  }
  // coluna de magma: sobe grossa, abre em cima e volta em pingos pesados
  jato(x, z, alt, dur) {
    const m = new THREE.Mesh(this.geoJato, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 } }, vertexShader: `uniform float t;varying vec2 u;varying float l;${RUIDO}void main(){u=uv;vec3 q=position;float g=uv.x*6.2832;float k=n(vec3(cos(g)*1.8,sin(g)*1.8,uv.y*4.-t*7.));q.xz*=.72+.75*k;q.x+=sin(uv.y*5.-t*9.)*.05*uv.y;vec4 w=modelViewMatrix*vec4(q,1.);l=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*w;}`,
      fragmentShader: `varying vec2 u;varying float l;uniform float t,a;${RUIDO}void main(){float g=u.x*6.2832;float q=fb(vec3(cos(g)*2.,sin(g)*2.,u.y*3.-t*6.));float topo=.80+.35*(n(vec3(cos(g)*3.,sin(g)*3.,t*4.))-.5);if(u.y>topo*(.3+.7*a)||q+.42<u.y*.62+(1.-a)*.9)discard;gl_FragColor=vec4(cor(clamp(.06+l*.42+(q-.5)*1.9+(1.-u.y)*.10,.12,.95)),1.);${CS}}` })); m.renderOrder = 4; m.position.set(x, 0, z);
    for (let i = 0; i < 46; i++) { const b = this.sorte() * 6.28, f = .4 + this.sorte() * 1.5; this.brasa({ x: x + Math.cos(b) * .12, y: .3 + this.sorte() * alt * .4, z: z + Math.sin(b) * .12 }, [Math.cos(b) * f, 2.6 + this.sorte() * 3.4, Math.sin(b) * f], .04 + this.sorte() * .075, .9 + this.sorte() * .4, -4.2, i % 3 ? 0 : 1); } this.terra(x, z, 22, 3, .3);
    return this.poe(m, dur, (e, k) => { const s = sm(0, .16, k), f = 1 - sm(.55, 1, k); m.scale.set(.75 + .4 * s, alt * (.15 + .85 * s) * (.45 + .55 * f), .75 + .4 * s); m.material.uniforms.a.value = f; m.material.uniforms.t.value = this.t; });
  }
  // bola de chama arremessada, com cauda; ao cair se espalha em labaredas baixas
  labareda(p0, alvo, r, dur, aoBater) {
    const modelo = this.projetil({ tipo: 'fogo', vx: 1, id: 0 }).g.children[0], dir = alvo.clone().sub(p0), m = modelo; m.material.fragmentShader = m.material.fragmentShader.replace(/vec3 cor\([\s\S]*?\}(?=void|\n|varying)/, COR_MAGENTA); m.rotation.set(0, 0, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize()); m.position.copy(p0);
    return this.poe(m, dur + .05, (e, _, dt) => { const k = Math.min(1, e.t / dur); m.position.lerpVectors(p0, alvo, k); m.scale.setScalar(r * Math.min(1, .55 + k * 1.6)); m.material.uniforms.t.value = this.t; for (let i = 0; i < 3; i++) this.brasa({ x: m.position.x - dir.x * .12 * this.sorte(), y: m.position.y - dir.y * .12 * this.sorte(), z: m.position.z }, [(this.sorte() - .5) * .8, .6, (this.sorte() - .5) * .8], i ? .03 : .10, .35, 1.2, i ? 0 : 1);
      if (k >= 1 && !e.fim) { e.fim = 1; e.t = 99; this.explode(alvo, 1.5); aoBater?.(); } });
  }
  // sombra redonda no chão, para o rival saber de onde ela vem
  sombra(x, z, dur, r) { const m = new THREE.Mesh(this.geoSombra, new THREE.MeshBasicMaterial({ color: 0x1a1512, transparent: true, opacity: .1, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .016, z); m.renderOrder = -6; return this.poe(m, dur, (e, k) => { m.scale.set(r * (.35 + .65 * k), r * (.35 + .65 * k) * .7, 1); m.material.opacity = .15 + .55 * k; }); }
  // Ensaio: cada efeito aparece uma vez na tela de carregar e fica guardado, para a luta não engasgar no primeiro golpe
  ensaia() {
    const o = { x: 0, y: 1, z: 0 }, p = new THREE.Vector3(0, 1, 0), alvo = new THREE.Vector3(1, .5, 0);
    this.racha(o, { x: 1, z: 0 }); this.cratera(0, 0, 1, 1); this.roda(0, 0, 2, 1); this.poca(0, 0, 1, 1, .1); this.jato(0, 0, 2, 1); this.sombra(0, 0, 1, 1); if (this.geoPedra.length) this.ergue(p, p, .2, 1, 0, () => 'espera');
    for (const e of this.vivos) { e.t = .5; e.passo(e, .5, 0); e.obj.visible = true; }
    this.guardados = this.vivos.map(e => e.obj); this.vivos = []; const b = this.projetil({ tipo: 'labareda', vx: .1, vy: -.1 }); this.cena.add(b.g); b.g.children[0].scale.setScalar(.3); this.guardados.push(b.g);
  }
  fimDoEnsaio() { this.guardados.forEach(o => this.cena.remove(o)); this.limpa(); this.passo(1 / 60); }
  // pedra que sobe do chão e espera no ar até o coice. "viva" diz se ela espera, foi chutada ou se a Mula largou o golpe
  ergue(p0, p1, r, dur, i, viva) {
    const m = this.pedra(r, i), gx = this.sorte() * 4 - 2, gz = this.sorte() * 4 - 2; m.position.copy(p0);
    return this.poe(m, dur, (e, k, dt) => { const v = viva(); if (v !== 'espera') { e.t = 99; if (v === 'largou' && m.position.y > .3) this.estilhaca(m.position, r); return; } const q = Math.min(1, e.t / .18); m.position.lerpVectors(p0, p1, 1 - (1 - q) * (1 - q)); m.rotation.x += gx * dt * 2; m.rotation.z += gz * dt * 2; });
  }
  // o que as regras movem; aqui só o desenho
  projetil(p) {
    const s = Math.sign(p.vx) || 1, r = this.sorte;
    if (p.tipo === 'pedra') {
      const g = new THREE.Group(), m = this.pedra([.27, .20, .21][p.vez || 0], p.vez || 0); g.add(m);
      return { g, passo: () => { m.rotation.z = -s * this.t * 14; m.rotation.x = this.t * 5; if (r() < .9) this.brasa(g.position, [(r() - .5) * .6, .3, (r() - .5) * .6], .035, .35); if (r() < .4) this.brasa(g.position, [0, .1, 0], .10, .4, .2, 2); } };
    }
    if (p.tipo === 'roda') return { g: new THREE.Group(), passo: () => {} };   // a roda de fogo é desenhada por roda()
    const e = super.projetil({ ...p, tipo: 'fogo' }), m = e.g.children[0]; if (p.tipo !== 'labareda') return e;
    m.material.fragmentShader = m.material.fragmentShader.replace(/vec3 cor\([\s\S]*?\}(?=void|\n|varying)/, COR_MAGENTA); m.rotation.set(0, 0, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(p.vx, p.vy, 0).normalize());
    return { g: e.g, passo: (_, q) => { m.material.uniforms.t.value = this.t; m.scale.setScalar(.34 * Math.min(1, .55 + q.idade / 10)); for (let i = 0; i < 3; i++) this.brasa({ x: e.g.position.x - p.vx * 3 * r(), y: e.g.position.y - p.vy * 3 * r(), z: 0 }, [(r() - .5) * .8, .6, (r() - .5) * .8], i ? .03 : .10, .35, 1.2, i ? 0 : 1); } };
  }
  // Fogo e terra que saem do corpo conforme o golpe. T = segundos dentro da animação; rival = o outro lutador
  corpo(b, c, rival, dt) {
    const s = this.sorte, n = c.anim, T = (b.fracao || 0) * (b.clipes[n]?.duration || 1), ant = b.antT ?? 0, L = c.lado, golpe = c.estado === 'golpe';
    this.noite += ((golpe && n === 'forte' && T > .2 && T < 2.15 ? 1 : 0) - this.noite) * (1 - Math.exp(-dt * 6)); if (dt <= 0) return; b.antT = T;
    const passou = q => ant < q && T >= q, V = o => b.nome[o].getWorldPosition(new THREE.Vector3()), chao = o => { const p = V(o); p.y = .03; return p; }, vezes = x => Math.floor(x * dt * 60 + s()), treme = v => { this.tremor = Math.max(this.tremor, v); };
    const pisa = (o, f = 1) => { const p = chao(o); this.terra(p.x, p.z, Math.round(5 * f), 1.3 * f, .12); this.jorro(p, { x: 0, y: 1, z: 0 }, Math.round(5 * f), 1.3, .03, .4, 0, .5); };
    if (c.sob) return; if (s() < dt * 30 * b.nome.fogo1.scale.x) { const q = V('fogo2'); this.brasa({ x: q.x + (s() - .5) * .4, y: q.y + s() * .3, z: q.z + (s() - .5) * .3 }, [(s() - .5) * .8, 1 + s(), (s() - .5) * .5], .02, .7); }
    if (n === 'andar') { for (const [o, f] of [['casco_fL', 0], ['casco_fR', .3]]) if (Math.abs(T - ant) < .3 ? passou(f || .02) : f === 0) pisa(o, .5); return; }
    if (n === 'vitoria' && passou(1.42)) { pisa('casco_fL', 2); pisa('casco_fR', 2); treme(.06); } if (n === 'queda' && passou(.5)) { const q = V('coluna1'); this.terra(q.x, q.z, 30, 2, .8); treme(.06); }
    if (!golpe) return;
    // a trilha de brasas que o casco deixa no ar, nas patadas e no coice
    const trilha = (o, k, r) => { const p = V(o); for (let i = vezes(k); i > 0; i--) this.brasa(p, [(s() - .5) * .8, (s() - .5) * .7, (s() - .5) * .6], r * (.5 + s()), .23, 1.2, 1); }, D = Math.min(2.6, Math.max(1, (rival.x - c.x) * L)), alvo = c.x + L * D;
    if (n === 'soco') { if (passou(.2)) { const p = chao('casco_fR'), d = Math.max(1.2, Math.min(2.2, (rival.x - c.x) * L + .3)); b.fim = c.x + L * d; this.racha(p, { x: b.fim, z: 0 }, .8, .5, .05); this.terra(p.x, p.z, 14, 2.4, .15); treme(.05); } if (passou(.225)) { this.jorro({ x: b.fim - L * .3, y: .1, z: .1 }, { x: 0, y: 1, z: 0 }, 22, 3.4, .05, .5, 1, .25); this.terra(b.fim - L * .3, .1, 14, 2.6, .2); } }
    // COMBO DO LEVE: coice de costas e duas patadas de pé
    else if (n === 'soco2') { if (passou(.145)) { pisa('casco_fL', 1.2); pisa('casco_fR', 1.2); } if (T > .19 && T < .34) for (const o of ['casco_tL', 'casco_tR']) trilha(o, 3, .06); if (passou(.27)) { this.explode(V('casco_tR'), 1.1); treme(.05); } }
    else if (n === 'soco3') { if (T > .2 && T < .32) trilha('casco_fL', 4, .07); if (T > .33 && T < .45) trilha('casco_fR', 4, .07); if (passou(.27)) this.explode(V('casco_fL'), .8); if (passou(.4)) { this.explode(V('casco_fR'), 1.4); treme(.06); }
      if (T > .4 && T < .62) this.jorro(V('fogo2'), { x: .1 * L, y: 1, z: 0 }, vezes(2), 2.6, .08, .45, 1, .4); if (passou(.76)) { pisa('casco_fL', 2); pisa('casco_fR', 2); treme(.06); } }
    // MÉDIO: sopra magma no chão e ele estoura embaixo do rival; depois pisa com as duas patas
    else if (n === 'chute1') {
      if (passou(.13)) { const p = chao('casco_fR'), A = c.mira; pisa('casco_fR', 1.6); treme(.04); this.poca(p.x + .25 * L, p.z, .5, .8, .08); this.poca(p.x + (A - p.x) * .55, p.z * .5, .4, .75, .08, .04); this.poca(A, .08, .85, 1, .15, .04); }
      if (T > .13 && T < .25) { const q = V('fogo1'); this.jorro({ x: q.x + .15 * L, y: Math.max(.25, q.y - .1), z: q.z }, { x: .8 * L, y: -.55, z: 0 }, vezes(4), 2.6, .06, .35, 1, .22); }
      if (passou(.3) && !c.apagou) { (this.apagaveis ??= {}).lava = [this.jato(c.mira, .12, 1.7, .42)]; treme(.09); }
    } else if (n === 'chute2') {
      if (passou(.23)) { const p = chao('casco_fL').lerp(chao('casco_fR'), .5); this.cratera(p.x, p.z, 1.5, 1.2); pisa('casco_fL', 2.4); pisa('casco_fR', 2.4); this.racha(p, { x: alvo + .3 * L, z: 0 }, .9, .7, .04, 8); treme(.12); }
      if (passou(.245)) { this.poca(alvo, .08, 1, .9, .05); this.jato(alvo - .05 * L, .12, 2.9, .65); this.roda(alvo, .05, 1.1, .5, .6); }
    } else if (n === 'aereo') { const q = V('fogo2'); if (T > .06 && T < .2) this.jorro(q, { x: -.6 * L, y: .6, z: 0 }, vezes(2), 1.8, .06, .3, 1, .4); if (passou(.29)) this.jorro(V('fogo1'), { x: .7 * L, y: -.5, z: 0 }, 16, 3.2, .08, .3, 1, .3); }
    else if (n === 'especial1') {
      if (passou(.34)) { pisa('casco_fL', 1.4); pisa('casco_fR', 1.4); }
      if (passou(.46)) { const q = chao('casco_tL').add(chao('casco_tR')).multiplyScalar(.5), x0 = c.x + L * .5; this.cratera(x0, q.z + .1, .85, 1.5); this.terra(x0, q.z, 34, 2.6, .3); treme(.07); const r = b.regra, g = r?.golpe;
        [[.95, 1.15, 0, .27], [.99, 1.42, .1, .20], [.97, .8, -.1, .21]].forEach(([x, y, z, raio], i) => this.ergue(new THREE.Vector3(c.x + L * .6, -.25, z * 3), new THREE.Vector3(c.x + L * x, y, z), raio, 1, i, () => r?.golpe !== g ? 'largou' : r.q < 33 + i * 3 ? 'espera' : 'chutada')); }
      if (passou(.635)) { this.explode(V('casco_tR'), 1.1); treme(.1); } if (passou(.93)) { pisa('casco_tL', 1.4); pisa('casco_tR', 1.4); }
    } else if (n === 'especial2') {
      if (passou(.30)) { for (const o of ['casco_fL', 'casco_fR', 'casco_tL', 'casco_tR']) pisa(o, 1.6); this.cratera(c.x, 0, 1, 1.1); treme(.06); }
      if (passou(1.14)) { const x = c.x + .2 * L; this.cratera(x, .1, 2.5, 1.9); this.terra(x, .1, 110, 4.6, 1); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; this.brasa({ x: x + Math.cos(a), y: .1, z: Math.sin(a) }, [Math.cos(a) * 4, 1.2, Math.sin(a) * 3], .22, .7, .3, 2); } this.jorro({ x, y: .15, z: .3 }, { x: 0, y: 1, z: 0 }, 40, 4.5, .05, .6, 0, .7); treme(.24); }
    } else if (n === 'especial3') {
      if (T > .30 && T < 1.05) { for (const o of ['casco_fL', 'casco_fR', 'casco_tL', 'casco_tR']) { const p = V(o); if (p.y < .13 && s() < dt * 30) { this.terra(p.x, p.z, 2, 1.7, .1); this.jorro({ x: p.x, y: .06, z: p.z }, { x: -L, y: .6, z: 0 }, 3, 2, .035, .5, 0, .3); } } const q = V('fogo2'); for (let i = vezes(2); i > 0; i--) this.brasa({ x: q.x - L * s() * .4, y: q.y + (s() - .5) * .4, z: q.z + (s() - .5) * .3 }, [-2.4 * L, .3, 0], .07 + s() * .05, .32, .8, 1); }
      if (T > 1.04 && T < 1.22 && s() < dt * 60) { pisa('casco_tL', .6); pisa('casco_fL', .6); }
    } else if (n === 'forte') { const boca = V('fogo1');
      if (T > .3 && T < .8) for (let i = vezes(4); i > 0; i--) { const a = s() * 6.28, r = 1.1 + s(); this.brasa({ x: boca.x + Math.cos(a) * r, y: boca.y + Math.sin(a) * r, z: boca.z + .2 }, [-Math.cos(a) * r * 2.6, -Math.sin(a) * r * 2.6, 0], .035, .42, 0); }
      if (passou(1.15)) { this.explode(boca, 3); treme(.26); } if (T > 1.15 && T < 1.7) { const q = V('fogo2'); this.jorro(q, { x: .2 * L, y: 1, z: .1 }, vezes(5), 4.2, .12, .6, 1, .5); if (s() < dt * 30) this.jorro(q, { x: 0, y: .6, z: 0 }, 5, 5, .04, 1, 0, 1); }
      if (passou(2.06)) { pisa('casco_fL', 2.4); pisa('casco_fR', 2.4); this.cratera(c.x + .45 * L, .3, .9, .74); treme(.09); }
    }
  }
}
