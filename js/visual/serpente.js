// SERPENTE DE FOGO: os golpes do Boitatá em grande. Só enfeite: não muda a luta.
// Por quê reaproveitar as peças da Mula: o chão que racha, a roda e a coluna já estavam prontos e testados.
// É a mesma cozinha com outro tempero: aqui a tinta volta a ser laranja, e entram as peças só dele:
// o rastro que segue o corpo, as presas que se fecham, a labareda em caracol e o anel de estouro.
import * as THREE from 'three'; import { Fogo } from './fogo.js'; import { Magma } from './magma.js';
const RUIDO = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
vec3 cor(float k){return k<.33?mix(vec3(.32,.012,.0),vec3(.95,.09,.0),k/.33):k<.66?mix(vec3(.95,.09,.0),vec3(1.,.42,.02),(k-.33)/.33):mix(vec3(1.,.42,.02),vec3(1.,.9,.5),(k-.66)/.34);}`;
const COR = RUIDO.match(/vec3 cor\([\s\S]*$/)[0], CS = '\n#include <colorspace_fragment>\n', TINTA = /vec3 cor\([^}]*\}/;
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// uma tinta de fogo só para fitas. u.x = do fim (0) até a ponta (1); u.y = da borda de baixo (0) até a de cima (1)
const tinta = (corpo, vert = 'u=uv;vec3 q=position;') => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 }, k: { value: 1 }, sobe: { value: 1 } },
  vertexShader: `varying vec2 u;uniform float t,k;${RUIDO}void main(){${vert}gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader: `varying vec2 u;uniform float t,a,k;${RUIDO}void main(){float f;${corpo}f-=(1.-a)*1.5;if(f<.26)discard;gl_FragColor=vec4(cor(clamp((f-.26)*1.25+.14,0.,1.)),1.);${CS}}` });
const tintaRastro = () => tinta('float q=fb(vec3(u.x*11.-t*5.,u.y*3.2-t*2.6,t*1.3)),q2=n(vec3(u.x*26.-t*9.,u.y*5.,2.)),w=.22+.78*u.x,b=abs(u.y-.30)/(u.y>.30?.70:.30)/w;f=q*1.5+q2*.25-.28-b*b*.55-(1.-u.x)*.42;');
const tintaPresa = () => tinta('float q=fb(vec3(u.x*5.,u.y*3.-t*5.,t*2.)),b=abs(u.y-.5)*2.;float fina=sin(3.1416*pow(u.x,.75));f=(fina*1.35-b*.9)+(q-.5)*.75;');
const tintaCaracol = (malha = 16) => tinta('float q=fb(vec3(u.x*' + malha.toFixed(1) + '-t*4.,u.y*2.4-t*2.4,3.)),b=abs(u.y-.35)*2.;f=q*1.3+.25-b*.85;f-=smoothstep(k-.10,k,u.x)*2.;f-=smoothstep(.12,.0,u.x-(k-1.)*1.4)*1.2;');
const tintaAnel = () => tinta('float g=u.x*6.2832,q=fb(vec3(cos(g)*2.6,sin(g)*2.6,u.y*1.6-t*4.));f=q*1.25+.30-abs(u.y-.35)*1.5;');
function fitaCaracol(r0, r1, alt, voltas, larg, fase, N = 150) {
  const p = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const k = i / N, a = fase + k * voltas * 6.2832, r = r0 + (r1 - r0) * k; for (const j of [0, 1]) { const rr = r + j * larg * .35; p.push(Math.cos(a) * rr, k * alt + (j - .35) * larg, Math.sin(a) * rr); uv.push(k, j); } if (i < N) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
// presa: uma meia-lua grossa no meio e fina nas pontas, como o risco de uma mordida
function meiaLua(N = 40) {
  const p = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const k = i / N, a = Math.PI * (1.12 - k * 1.05), g = Math.sin(Math.PI * Math.pow(k, .75)) * .34 + .03; for (const j of [0, 1]) { const r = 1 - g * .55 + j * g; p.push(Math.cos(a) * r, Math.sin(a) * r * .82, 0); uv.push(k, j); } if (i < N) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
function aro(N = 72) { const p = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; for (const j of [0, 1]) { const r = .62 + j * .5; p.push(Math.cos(a) * r, Math.sin(a) * r, 0); uv.push(i / N, j); } if (i < N) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; }

export class Serpente extends Magma {
  constructor(cena, sorte = Math.random) {
    super(cena, [], new THREE.MeshStandardMaterial(), sorte); this.laranja(this.brasas); for (let i = 0; i < this.T; i++) this.torroes.setColorAt(i, new THREE.Color([0x4a2c14, 0x6b4220, 0x2f1b0c, 0x8a5c30][i % 4]));
    this.geoPresa = meiaLua(); this.geoAro = aro(); this.geoCaracol = [0, 3.1416].map(f => fitaCaracol(1.2, .8, 3.7, 2.3, .52, f)); this.geoCauda = [0, 3.1416].map(f => fitaCaracol(.05, .26, 1.7, 1.15, .36, f, 60)); this.rastros = new Map();
  }
  laranja(o) { const m = o.material; if (m?.fragmentShader && TINTA.test(m.fragmentShader)) m.fragmentShader = m.fragmentShader.replace(TINTA, COR); }
  poe(obj, dur, passo) { obj.traverse(o => this.laranja(o)); return super.poe(obj, dur, passo); }   // toda peça herdada da Mula troca de tinta aqui
  // ---------- peças ----------
  // rastro: uma fita que lembra por onde duas pontas passaram. "pontas" devolve [de baixo, de cima] ou nada quando acaba
  rastro(nome, pontas, N = 26) {
    let r = this.rastros.get(nome);
    if (!r) { const g = new THREE.BufferGeometry(), uv = [], ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); for (let i = 0; i < N; i++) { uv.push(i / (N - 1), 0, i / (N - 1), 1); if (i < N - 1) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const m = new THREE.Mesh(g, tintaRastro()); m.frustumCulled = false; m.renderOrder = 4.5; m.visible = false; this.cena.add(m); this.rastros.set(nome, r = { m, N, fila: [], a: 0 }); }
    if (pontas) { if (!r.vivo) { r.fila = []; r.a = 1; } r.vivo = 2; r.fila.push([...pontas[0], ...pontas[1]]); if (r.fila.length > N) r.fila.shift(); }
    return r;
  }
  passoRastros(dt) {
    for (const r of this.rastros.values()) { if (r.vivo > 0) r.vivo--; else { r.a = Math.max(0, r.a - dt * 4.5); if (dt > 0 && r.fila.length > 2) r.fila.shift(); } r.m.visible = r.a > 0 && r.fila.length > 2; if (!r.m.visible) continue;
      const p = r.m.geometry.attributes.position, F = r.fila.length; for (let i = 0; i < r.N; i++) { const q = r.fila[Math.max(0, F - r.N + i)]; p.array.set(q, i * 6); } p.needsUpdate = true; r.m.material.uniforms.t.value = this.t; r.m.material.uniforms.a.value = r.a; }
  }
  // duas meias-luas de fogo que se fecham em cima do alvo, como a boca da cobra
  presas(p, lado, r = .8) {
    const g = new THREE.Group(), l = [1, -1].map(s => { const m = new THREE.Mesh(this.geoPresa, tintaPresa()); m.scale.set(lado, s, 1); m.renderOrder = 6; g.add(m); return m; }); g.position.set(p.x, p.y, .45); g.scale.setScalar(r);
    return this.poe(g, .30, (e, k) => { const f = sm(0, .38, k); l.forEach((m, i) => { const s = i ? -1 : 1; m.position.y = s * (.55 * (1 - f) - .52 * f); m.rotation.z = -lado * s * .5 * (1 - f); m.material.uniforms.a.value = 1 - sm(.55, 1, k); }); });
  }
  // anel que se abre: de pé (estouro) ou deitado (chão)
  anel(p, r, dur = .3, deitado = false) {
    const m = new THREE.Mesh(this.geoAro, tintaAnel()); m.position.set(p.x, deitado ? .03 : p.y, p.z ?? .3); if (deitado) m.rotation.x = -Math.PI / 2; m.renderOrder = deitado ? -6.5 : 6;
    return this.poe(m, dur, (e, k) => { m.scale.setScalar(r * (.25 + .75 * (1 - (1 - k) * (1 - k)))); m.material.uniforms.a.value = 1 - sm(.35, 1, k); });
  }
  // duas labaredas em caracol que sobem em volta do corpo e somem de baixo para cima
  caracol(x, z, dur, larg = 1) {
    const g = new THREE.Group(); this.geoCaracol.forEach(q => { const m = new THREE.Mesh(q, tintaCaracol()); m.renderOrder = 4.4; g.add(m); }); g.position.set(x, 0, z);
    return this.poe(g, dur, (e, k) => { g.rotation.y = -this.t * 5; g.scale.set(larg, 1, larg); g.children.forEach(m => { m.material.uniforms.k.value = .15 + k * 1.75; }); });
  }
  // fogueirinhas que ficam no chão por onde o fogo passou
  queima(x, z, r = .34, dur = .8) { this.poca(x, z, r, dur, .06); for (let i = 0; i < 6; i++) { const a = this.sorte() * 6.28, q = r * .7 * this.sorte(); this.brasa({ x: x + Math.cos(a) * q, y: .05, z: z + Math.sin(a) * q }, [0, .5 + this.sorte() * .8, 0], .09 + this.sorte() * .07, .35 + this.sorte() * .3, 1.2, 1); } }
  // ---------- o que acontece quando acerta ----------
  acerta(e, golpe) {
    const leve = golpe === 'soco' || golpe === 'soco2', p = { x: e.x, y: e.y, z: .3 }; this.explode({ ...p, z: .2 }, Math.min(1.5, .35 + e.forca * .065)); this.anel(p, leve ? .75 : golpe === 'chute' ? 1.05 : 1.35, leve ? .24 : .32);
    if (leve) return; this.anel({ x: e.x, z: 0 }, 1.3, .4, true); this.queima(e.x, .05, .45, .8);
  }
  // ---------- bola e ciclone ----------
  projetil(p) {
    const e = Fogo.prototype.projetil.call(this, p), s = Math.sign(p.vx) || 1; if (p.tipo !== 'fogo' && p.tipo !== 'ciclone') return e;
    let rasto = null;
    if (p.tipo === 'fogo') {   // a bola arrasta duas labaredas trançadas, como um rabo de cobra
      const c = new THREE.Group(); this.geoCauda.forEach(q => { const m = new THREE.Mesh(q, tintaCaracol(4)); m.renderOrder = 4.8; c.add(m); }); c.rotation.z = s * Math.PI / 2; e.g.add(c);
      return { g: e.g, passo: (_, q) => { e.passo(_, q); const k = Math.min(1, q.idade / 14); e.g.children[0].scale.setScalar(.33 * Math.min(1, .5 + q.idade / 12)); c.scale.set(1, .25 + .75 * k, 1); c.children.forEach((m, i) => { m.rotation.y = this.t * 13; m.material.uniforms.t.value = this.t; m.material.uniforms.k.value = 1.12; });
        const x = e.g.position.x; if (rasto === null) rasto = x; if (Math.abs(x - rasto) > .55) { rasto = x; this.queima(x, .05, .26, .7); } if (this.sorte() < .5) this.brasa({ x, y: e.g.position.y - .15, z: 0 }, [-s * .6, -1.2, (this.sorte() - .5) * .6], .06, .5, -2, 1); } };
    }
    const base = new THREE.Mesh(this.geoAro, tintaAnel()); base.rotation.x = -Math.PI / 2; base.renderOrder = -6.4; base.position.y = .03; e.g.add(base);
    return { g: e.g, passo: (_, q) => { e.passo(_, q); base.scale.setScalar(1.15 + .12 * Math.sin(this.t * 17)); base.rotation.z = -this.t * 7; base.material.uniforms.t.value = this.t; const x = e.g.position.x; if (rasto === null || Math.abs(x - rasto) > .5) { rasto = x; this.queima(x, e.g.position.z, .5, 1.1); } if (this.sorte() < .5) this.terra(x, e.g.position.z, 1, 2.4, .6); } };
  }
  // ---------- golpes, um por um. T = segundos dentro da animação ----------
  corpo(b, c, rival, dt) {
    const s = this.sorte, golpe = c.estado === 'golpe', n = c.anim, ant = b.antT ?? 0, L = c.lado; Fogo.prototype.corpo.call(this, b, c, dt); const T = (b.fracao || 0) * (b.clipes[n]?.duration || 1);
    this.noite += ((golpe && n === 'forte' && T > .2 && T < 2 ? .85 : 0) - this.noite) * (1 - Math.exp(-dt * 6)); if (dt <= 0) return;
    const passou = q => ant < q && T >= q, V = o => b.nome[o].getWorldPosition(new THREE.Vector3()), osso = i => V('coluna_' + String(i).padStart(2, '0')), treme = v => { this.tremor = Math.max(this.tremor, v); }, alto = (p, y) => [p.x, p.y + y, p.z];
    // os olhos soltam fagulhas o tempo todo, e labaredas quando ele ataca
    if (!c.sob) for (const o of b.olhos) for (let i = Math.floor(dt * (golpe ? 70 : 38) + s()); i > 0; i--) { const p = b.nome.cabeca.localToWorld(o.clone()); if (p.y > .1) this.brasa({ x: p.x + (s() - .5) * .16, y: p.y + .08 + s() * .1, z: p.z + (s() - .5) * .1 }, [(s() - .5) * .5 - L * .3, .7 + s() * .8, (s() - .5) * .3], .014 + s() * .018, golpe ? .4 : .7, 1.6, 0); }
    if (!golpe) return; const cab = V('cabeca'), boca = V('lingua_1'); const D = Math.min(3, Math.max(1, (rival.x - c.x) * L)), alvo = c.x + L * D;
    const cabeca = id => this.rastro(id + c.quem, [alto(cab, -.05), alto(cab, .62)]);
    if (n === 'soco') { if (T > .06 && T < .34) cabeca('cabeca'); if (passou(.12)) { const d = Math.min(Math.abs(rival.x - c.x), 2.06); this.presas({ x: c.x + L * Math.max(1.55, d - .05), y: Math.max(.9, boca.y - .22) }, L, .74); treme(.03); } if (passou(.2)) this.jorro({ x: boca.x + .3 * L, y: boca.y, z: .3 }, { x: .5 * L, y: .5, z: .2 }, 12, 2.6, .09, .3, 1, .5); }
    // MÉDIO: o bote de lado é uma mordida mais larga; a rabada vem com o rabo em chamas
    else if (n === 'chute1') { if (T > .06 && T < .3) cabeca('cabeca'); if (passou(.12)) { this.presas({ x: c.x + L * Math.min(2, Math.max(1.55, D - .1)), y: 1.35 }, L, .9); treme(.04); } if (passou(.2)) { this.jorro({ x: boca.x + .3 * L, y: boca.y, z: .3 }, { x: .5 * L, y: .5, z: .2 }, 12, 2.6, .09, .3, 1, .5); this.anel({ x: alvo, y: 1.35, z: .3 }, .75, .24); } }
    else if (n === 'chute2') {
      if (T > .05 && T < .5) { const p = osso(0), a = b.rabo || p; for (let i = Math.floor(dt * 960 + s()), k = 0; k < i; k++) { const o = a.clone().lerp(p, k / i).lerp(osso(Math.floor(s() * 9)), s() * .5); this.brasa(o, [(s() - .5) * .6, .7, (s() - .5) * .6], .13 * (.5 + s() * .9), .2, 1.6, 1); } this.rastro('rabo', [alto(osso(5), 0), alto(p, .2)]); b.rabo = p; } else b.rabo = null;
      if (passou(.315)) { const x = c.x + L * Math.min(2.4, Math.max(1.5, D)); this.explode({ x, y: .8, z: .2 }, 1.6); this.anel({ x, y: .9, z: .3 }, 1.4, .32); this.anel({ x, z: 0 }, 1.7, .4, true); this.cratera(x, .1, 1.4, 1.2); this.queima(x, .05, .55, 1); this.roda(x, 0, 1.3, .45, .7); treme(.12); }
    }
    // COMBO DO LEVE: a cauda vem reta para a frente; depois entra no solo e sai embaixo do rival
    else if (n === 'soco2') { const p = osso(0); if (T > .06 && T < .26 && p.y > .1) this.rastro('rabo', [alto(p, -.12), alto(p.clone().lerp(osso(5), .25), .22)]); if (passou(.185)) { this.explode(p, .7); this.anel({ x: p.x, y: 1.15, z: .3 }, .8, .26); treme(.04); } }
    else if (n === 'soco3') { const x = c.mira, p = osso(0);
      if (passou(.09)) { this.terra(x - .4 * L, .3, 30, 3, .3); this.buraco(x - .35 * L, .35, .8, .9); treme(.06); } if (T > .1 && T < .27) this.terra(x - .1 * L, .2, Math.floor(dt * 180 + s()), 2, .3);
      if (passou(.265)) { this.cratera(x, .1, 1.5, 1.3); this.jato(x + .05 * L, -.1, 1.9, .5); this.anel({ x, z: 0 }, 1.7, .45, true); this.terra(x, .1, 46, 4, .4); treme(.12); }
      if (T > .27 && T < .48) this.brasa(p, [(s() - .5) * 2, 1.5, (s() - .5) * 2], .09, .35, 1.4, 1); if (passou(.6)) this.terra(x - .3 * L, .2, 16, 2, .3);
    } else if (n === 'aereo') { if (T > .05) { cabeca('cabeca'); for (let i = 0; i < 3; i++) this.brasa({ x: cab.x + (s() - .5) * .5, y: cab.y + .1 + s() * .3, z: cab.z + (s() - .5) * .5 }, [-L * 1.6, 1.4, 0], .07 + s() * .05, .22, 1, 1); } }
    else if (n === 'especial1') {
      // junta o fogo na boca antes de cuspir: dá para ver que vem coisa grande
      if (T < .3) for (let i = 0; i < 3; i++) { const a = s() * 6.28, r = .5 + s() * .5; this.brasa({ x: boca.x + Math.cos(a) * r, y: boca.y + Math.sin(a) * r, z: boca.z + .1 }, [-Math.cos(a) * r * 4, -Math.sin(a) * r * 4, 0], .04, .24, 0); }
      if (passou(.27)) { this.anel({ x: boca.x + .35 * L, y: boca.y, z: .3 }, .95, .26); this.jorro(boca, { x: L, y: .05, z: .2 }, 26, 4.2, .11, .34, 1, .28); this.anel({ x: c.x + .9 * L, z: 0 }, 1.1, .4, true); treme(.06); }
    } else if (n === 'especial2') {
      if (passou(.12)) { this.cratera(c.x, 0, 1.5, 1); this.anel({ x: c.x, z: 0 }, 1.6, .4, true); treme(.06); }
      if (passou(.56)) { this.cratera(c.x, 0, 2.3, 1.9); this.roda(c.x, 0, 2.2, .7, 1.05); this.anel({ x: c.x, z: 0 }, 2.4, .5, true); this.caracol(c.x, 0, 1.25); treme(.16); }
      if (T > .62 && T < 1.15) this.rastro('cabeca' + c.quem, [alto(cab, -.3), alto(cab, .45)]);
      if (passou(1.12)) { this.anel({ x: cab.x, y: cab.y, z: .4 }, 1.7, .42); this.explode(cab, 1.8); for (let i = 0; i < 40; i++) { const a = s() * 6.28; this.brasa(cab, [Math.cos(a) * 3.2 * s(), 1.6 + s() * 2, Math.sin(a) * 2 * s()], .035, 1.3, -3.4); } }
    } else if (n === 'especial3') {
      if (T > .25 && T < .8) cabeca('cabeca');
      if (passou(.72)) { this.jato(cab.x, 0, 2.1, .55); this.cratera(cab.x, 0, 1.9, 1.7); this.roda(cab.x, 0, 1.6, .5, .8); this.anel({ x: cab.x, z: 0 }, 2, .45, true); b.entrou = cab.x; treme(.17); }
      if (passou(1.44)) { this.jato(cab.x, 0, 1.7, .5); this.cratera(cab.x, 0, 1.5, 1.2); this.anel({ x: cab.x, z: 0 }, 1.6, .4, true); if (b.entrou !== undefined && Math.abs(b.entrou - cab.x) > .6) this.racha({ x: b.entrou, z: .1 }, { x: cab.x, z: .1 }, .9, .4, .05, 6); treme(.1); }
    } else if (n === 'forte') {
      if (T > .25 && T < 1) for (let i = 0; i < 4; i++) { const a = s() * 6.28, r = 1.2 + s(); this.brasa({ x: boca.x + Math.cos(a) * r, y: boca.y + Math.sin(a) * r * .8, z: boca.z + .2 }, [-Math.cos(a) * r * 2.6, -Math.sin(a) * r * 2.1, 0], .045, .42, 0, i ? 0 : 1); }
      if (passou(.45)) this.caracol(c.x, 0, 1.6, 1.25);
      if (passou(1.0)) { this.anel({ x: boca.x, y: boca.y, z: .3 }, 1.8, .4); this.explode(boca, 2.2); this.roda(c.x, 0, 2.6, .8, .9); this.cratera(c.x + 1.2 * L, 0, 1.8, 1.6); treme(.2); }
    }
  }
  ensaia() {
    super.ensaia(); const p = new THREE.Vector3(0, 1, 0);
    this.presas(p, 1); this.anel(p, 1); this.caracol(0, 0, 1); this.queima(0, 0); this.buraco(0, 0, 1, 1); for (const e of this.vivos) { e.t = .1; e.passo(e, .3, 0); this.guardados.push(e.obj); } this.vivos = [];
    for (const id of ['cabecaboitata', 'rabo']) { this.rastro(id, [[0, 1, 0], [0, 1.4, 0]]).m.visible = true; }
  }
  passo(dt) { super.passo(dt); this.passoRastros(dt); }
  limpa() { super.limpa(); this.rastros?.forEach(r => { r.a = 0; r.fila = []; r.vivo = 0; r.m.visible = false; }); this.noite = 0; }
}
