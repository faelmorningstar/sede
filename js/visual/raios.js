// RAIOS DA ELECUTROR: descargas, feixe da testa, cabos, tiros dos monitores e poças. Só enfeite: não muda a luta.
// Por quê tinta escura em volta: o fundo do cordel é claro, e raio branco sobre papel claro some. A borda faz o papel de contorno de caneta.
import * as THREE from 'three';
const CS = '\n#include <colorspace_fragment>\n';
export const CORES = { teal: [0x06262e, 0x10c9c0, 0xf4fffb], violeta: [0x1b0b3a, 0x7a52ff, 0xf6f0ff], vermelho: [0x4a0008, 0xff1a24, 0xfff0ea], laranja: [0x4a1c00, 0xff8a1f, 0xfff4dc], azul: [0x07144a, 0x2c6bff, 0xeef5ff], verde: [0x032c14, 0x1fc45a, 0xf0fff2] };
for (const k in CORES) CORES[k] = CORES[k].map(c => new THREE.Color(c));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pt = p => typeof p === 'function' ? p() : p;
export class Raios {
  constructor(cena, sorte = Math.random) {
    this.cena = cena; this.sorte = sorte; this.t = 0; this.fios = []; this.vivos = []; this.tremor = 0; this.noite = 0;
    // todos os raios num desenho só: uma chamada para a placa de vídeo, não importa quantos sejam
    const M = this.M = 9000, g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); g.setAttribute('cor', new THREE.BufferAttribute(new Float32Array(M * 4), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(M * 3), 1));
    this.malha = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 cor;varying vec4 c;void main(){c=cor;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec4 c;void main(){gl_FragColor=c;${CS}}` }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 8; cena.add(this.malha);
    // faíscas e clarões
    const N = this.N = 900; this.f = Array.from({ length: N }, () => ({ vida: 0 })); this.i = 0; const h = this.h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); h.setAttribute('cor', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); h.setAttribute('d', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.pontos = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 720 } }, vertexShader: 'attribute vec3 cor,d;varying vec3 c,e;uniform float h;void main(){c=cor;e=d;vec4 w=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*w;gl_PointSize=d.x*h/-w.z*3.4;}',
      // tipo 0 = estrelinha de quatro pontas; tipo 1 = clarão macio
      fragmentShader: `varying vec3 c,e;void main(){vec2 q=abs(gl_PointCoord*2.-1.);if(e.y<=0.)discard;float r=length(q);if(e.z>.5){float a=1.-smoothstep(0.,1.,r);gl_FragColor=vec4(mix(c,vec3(1.),a*a*.8),a*a*e.y);${CS}return;}float s=sqrt(q.x)+sqrt(q.y);if(s>1.)discard;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.75,.2,s)),1.);${CS}}` }));
    this.pontos.frustumCulled = false; this.pontos.renderOrder = 9; cena.add(this.pontos); this.mPoca = [];
  }
  altura(px) { this.pontos.material.uniforms.h.value = px; }
  limpa() { this.fios = []; this.vivos.forEach(e => this.tira(e)); this.vivos = []; this.f.forEach(q => q.vida = 0); this.noite = 0; }
  tira(e) { if (!e.obj || e.guarda) return; this.cena.remove(e.obj); e.obj.traverse(o => { o.geometry?.dispose(); if (!o.material?.userData.guarda) o.material?.dispose(); }); }
  poe(obj, dur, passo) { if (obj) this.cena.add(obj); const e = { obj, dur, t: 0, passo }; this.vivos.push(e); return e; }
  faisca(p, v, cor, tam = .05, vida = .4, tipo = 0, g = 5) { const i = this.i = (this.i + 1) % this.N; this.f[i] = { x: p.x, y: p.y, z: p.z, vx: v[0], vy: v[1], vz: v[2], cor: CORES[cor][1], tam, vida, total: vida, tipo, g }; }
  chuva(p, n, forca, cor, tam = .05, vida = .45) { const s = this.sorte; for (let i = 0; i < n; i++) { const a = s() * 6.28, b = s() * 2 - .7, f = forca * (.3 + s()); this.faisca(p, [Math.cos(a) * f, b * f + .5, Math.sin(a) * f * .6], cor, tam * (.6 + s()), vida * (.5 + s())); } }
  clarao(p, tam, cor, vida = .16) { this.faisca(p, [0, 0, 0], cor, tam, vida, 1, 0); }
  // raio: de a até b (ponto fixo ou função que acompanha um osso). Ele se redesenha 20 vezes por segundo, por isso parece vivo
  raio(a, b, o = {}) { const r = { a, b, dur: .2, larg: .03, cor: 'teal', amp: .16, galhos: 2, espera: 0, t: 0, tiques: -1, reto: false, ...o }; this.fios.push(r); return r; }
  feixe(a, b, o = {}) { return this.raio(a, b, { reto: true, galhos: 0, cor: 'vermelho', larg: .05, ...o }); }
  tracado(a, b, amp, n) {      // quebra a linha ao meio várias vezes, cada vez com um desvio menor
    let L = [a, b]; const s = this.sorte, d = a.distanceTo(b); let k = amp * d;
    for (let j = 0; j < n; j++) { const M = []; for (let i = 0; i < L.length - 1; i++) { const m = L[i].clone().lerp(L[i + 1], .35 + s() * .3); m.x += (s() - .5) * k; m.y += (s() - .5) * k; m.z += (s() - .5) * k * .5; M.push(L[i], m); } M.push(L[L.length - 1]); L = M; k *= .56; } return L;
  }
  // cabos do manto: serpentes que crescem até o rival e dão voltas nele
  cabos(origens, alvo, dur, cresce, volta, elet = [9, 9]) {
    const g = new THREE.Group(), s = this.sorte, SEG = 46, LADO = 6, tinta = [0xd9d2c3, 0x2f7d5a, 0x20242a, 0x2a56b8, 0xb8882f, 0xb52a2a, 0x8fb8a8, 0xe8e2d4];
    const L = origens.map((o, k) => { const geo = new THREE.BufferGeometry(), nv = SEG * LADO; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); const ix = []; for (let i = 0; i < SEG - 1; i++) for (let j = 0; j < LADO; j++) { const a = i * LADO + j, b = i * LADO + (j + 1) % LADO; ix.push(a, b, a + LADO, b, b + LADO, a + LADO); } geo.setIndex(ix);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tinta[k % 8], roughness: .45 })); m.frustumCulled = false; m.layers.enable(1); g.add(m); const p = new THREE.Mesh(new THREE.CylinderGeometry(.016, .022, .07, 8), new THREE.MeshStandardMaterial({ color: 0xc8a04a, metalness: .8, roughness: .3 })); p.layers.enable(1); g.add(p); return { o, m, p, f: s() * 6.28, alto: .1 + s() * .9, z: (s() - .5) * .7, y: .55 + (k / origens.length) * .95 }; });
    const va = V3(), na = V3(), bi = V3(), tg = V3(), UP = V3(0, 0, 1);
    return this.poe(g, dur, (e) => { const k = Math.min(1, e.t / cresce), vt = e.volta ?? volta, vo = Math.max(0, (e.t - vt) / (e.dur - vt)), q = (1 - Math.pow(1 - k, 2.2)) * (1 - vo * vo), A = pt(alvo), choque = e.volta === undefined && e.t > elet[0] && e.t < elet[1];
      for (const c of L) { const o = pt(c.o), pts = [], ab = 1 - Math.min(1, Math.max(0, (e.t - cresce * .8) / .16)); 
        for (let i = 0; i <= 5; i++) { const u = i / 6; pts.push(V3(o.x + (A.x - .5 - o.x) * u, o.y + (c.y - o.y) * u + Math.sin(u * 3.14) * c.alto * (.35 + .65 * ab) + Math.sin(u * 7 - e.t * 14 + c.f) * .07, o.z + (c.z * Math.sin(u * 3.14) * 1.3 + (A.z + .32 - o.z) * u))); }
        const r = .27 + .22 * ab; for (let i = 0; i <= 12; i++) { const w = 2.6 - i / 12 * 8.6; pts.push(V3(A.x - Math.sin(w + 1.1) * r * -1 * -1, c.y + (i / 12 - .3) * .26, A.z + Math.cos(w + 1.1) * r)); }
        const cv = new THREE.CatmullRomCurve3(pts), pos = c.m.geometry.attributes.position, nor = c.m.geometry.attributes.normal; let ult, ta;
        for (let i = 0; i < SEG; i++) { const u = i / (SEG - 1) * Math.max(.002, q); cv.getPoint(u, va); cv.getTangent(u, tg); if (choque) { va.x += (s() - .5) * .025; va.y += (s() - .5) * .03; } na.crossVectors(tg, UP).normalize(); bi.crossVectors(tg, na); const R = .017 * Math.min(1, .5 + (SEG - 1 - i) / 6); for (let j = 0; j < LADO; j++) { const a = j / LADO * 6.283, cx = Math.cos(a), sx = Math.sin(a), n = i * LADO + j; pos.setXYZ(n, va.x + (na.x * cx + bi.x * sx) * R, va.y + (na.y * cx + bi.y * sx) * R, va.z + (na.z * cx + bi.z * sx) * R); nor.setXYZ(n, na.x * cx + bi.x * sx, na.y * cx + bi.y * sx, na.z * cx + bi.z * sx); } }
        pos.needsUpdate = nor.needsUpdate = true; c.p.position.copy(va); c.p.quaternion.setFromUnitVectors(V3(0, 1, 0), tg.normalize()); c.m.visible = c.p.visible = q > .01;
        if (choque && s() < .35) { const u = s() * .5, a = cv.getPoint(u), b = cv.getPoint(Math.min(1, u + .22)); this.raio(a, b, { larg: .017, dur: .09, amp: .22, galhos: 1, cor: s() < .75 ? 'teal' : 'violeta' }); } } });
  }
  // poça: água escura e brilhante com beirada clara; "liga" acende a corrente nela
  poca(x, z, r, dur, espera = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 }, k: { value: 0 }, e: { value: 0 }, f: { value: this.sorte() * 9 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t,a,k,e,f;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
      void main(){float g=atan(u.y,u.x),r=length(u),b=(.70+.13*sin(g*3.+f)+.08*sin(g*5.-f*2.)+.05*sin(g*8.+f*3.))*k;if(r>b)discard;float d=(b-r)/max(k,.01);vec3 c=mix(vec3(.01,.12,.17),vec3(.02,.34,.40),n(u*4.+t*.6));float o=abs(sin((d*9.)-t*3.+n(u*3.)*3.));c=mix(c,vec3(.08,.62,.62),smoothstep(.93,1.,o)*.8);c=mix(c,vec3(.92,1.,.98),1.-smoothstep(.03,.055,d));float w=abs(n(u*5.+vec2(t*5.,-t*3.))-.5);c=mix(c,vec3(.75,1.,1.),e*(1.-smoothstep(.0,.07,w)));c+=e*vec3(.05,.35,.4)*(.6+.4*sin(t*50.));gl_FragColor=vec4(c,a);${CS}}` }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .014 + this.sorte() * .004, z); m.scale.set(r, r * .8, 1); m.renderOrder = -7; m.visible = false;
    const e = this.poe(m, dur + espera, e => { const T = e.t - espera; m.visible = T > 0; const k = Math.min(1, Math.max(0, T / .45)), un = m.material.uniforms; un.k.value = 1 - Math.pow(1 - k, 2.4); un.a.value = Math.min(1, (e.dur - e.t) * 2.5); un.t.value = this.t; un.e.value += ((e.liga ? 1 : 0) - un.e.value) * .3; }); e.r = r; e.x = x; e.z = z; return e;
  }
  passo(dt) {
    this.t += dt; const s = this.sorte;
    for (const e of [...this.vivos]) { e.t += dt; if (e.t >= e.dur) { this.tira(e); this.vivos.splice(this.vivos.indexOf(e), 1); } else e.passo(e); }
    // monta as fitas: primeiro todas as bordas, depois as cores, por fim os miolos claros
    const fitas = []; for (const r of this.fios) { r.t += dt; const T = r.t - r.espera; if (T < 0 || T > r.dur) continue; const a = pt(r.a), b = pt(r.b), f = Math.min(1, (r.dur - T) / Math.min(.08, r.dur * .5)), nasce = r.nasce ? Math.min(1, T / r.nasce) : 1;
      if (r.reto) { const p = a.clone().lerp(b, nasce); fitas.push({ L: [a.clone(), a.clone().lerp(p, .04), a.clone().lerp(p, .5), p], w: r.larg * f * (1 + .14 * Math.sin(this.t * 95)), cor: r.cor, reto: true }); continue; }
      const tique = Math.floor(T * 20); if (tique !== r.tiques || !r.L) { r.tiques = tique; const d = a.distanceTo(b); r.L = this.tracado(a, b, r.amp, d > 2 ? 5 : d > .6 ? 4 : 3).map(p => p.clone()); r.a0 = a.clone(); r.b0 = b.clone(); r.G = []; for (let i = 0; i < r.galhos; i++) { const q = r.L[1 + Math.floor(s() * (r.L.length - 2))], dir = b.clone().sub(a).multiplyScalar(.18 + s() * .22), l = dir.length(); dir.x += (s() - .5) * l * 2; dir.y += (s() - .5) * l * 2; dir.z += (s() - .5) * l; r.G.push(this.tracado(q.clone(), q.clone().add(dir), .3, 3)); } }
      fitas.push({ L: r.L, w: r.larg * f, cor: r.cor }); r.G.forEach(L => fitas.push({ L, w: r.larg * .55 * f, cor: r.cor })); }
    this.fios = this.fios.filter(r => r.t - r.espera < r.dur);
    const P = this.g.attributes.position, C = this.g.attributes.cor, I = this.g.index; let n = 0, q = 0;
    for (let c = 0; c < 3; c++) for (const f of fitas) { const L = f.L, m = L.length; if (n + m * 2 > this.M) break; const w = f.w * (f.reto ? [1.75, 1.15, .5] : [2.3, 1.35, .55])[c], k = CORES[f.cor][c], z = c * .004 + .02;
      for (let i = 0; i < m; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(m - 1, i + 1)]; let nx = -(b.y - a.y), ny = b.x - a.x; const l = Math.hypot(nx, ny) || 1, e = f.reto ? (i ? 1 : .25) : 1 - .75 * i / (m - 1); nx *= w * e / l; ny *= w * e / l; P.setXYZ(n, L[i].x + nx, L[i].y + ny, L[i].z + z); P.setXYZ(n + 1, L[i].x - nx, L[i].y - ny, L[i].z + z); C.setXYZW(n, k.r, k.g, k.b, c ? 1 : .8); C.setXYZW(n + 1, k.r, k.g, k.b, c ? 1 : .8); if (i < m - 1) { I.setXYZ(q, n, n + 1, n + 2); I.setXYZ(q + 3, n + 1, n + 3, n + 2); q += 6; } n += 2; } }
    this.g.setDrawRange(0, q); P.needsUpdate = C.needsUpdate = I.needsUpdate = true;
    const p = this.h.attributes.position, cc = this.h.attributes.cor, d = this.h.attributes.d; this.f.forEach((q, i) => { if (q.vida > 0) { q.vida -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .02 && q.vy < 0) { q.y = .02; q.vy *= -.4; } } const k = Math.max(0, q.vida / (q.total || 1)); p.setXYZ(i, q.x || 0, q.y || 0, q.z || 0); if (q.cor) cc.setXYZ(i, q.cor.r, q.cor.g, q.cor.b); d.setXYZ(i, (q.tam || 0) * (q.tipo ? 1.3 - k * .3 : .3 + k * .7), k, q.tipo || 0); }); p.needsUpdate = cc.needsUpdate = d.needsUpdate = true;
  }
}

// ---------- ELECUTROR NA LUTA ----------
// As regras dizem "Raio da Testa, quadro 30"; aqui isso vira luz. Os tempos são os da animação dela, em segundos,
// então se um dia o golpe ficar mais rápido nas regras, o raio acompanha o corpo sozinho.
const PONTA = { hand_r: 'middle_03_r', hand_l: 'middle_03_l', hand_2r: 'middle_03_2r', hand_2l: 'middle_03_2l' }, MAOS = Object.keys(PONTA);
const CORPO = ['pelvis', 'spine_03', 'head', 'hand_l', 'hand_r', 'calf_l', 'calf_r', 'hand_2l', 'hand_2r', 'lowerarm_l'];
const FOCOS = ['middle_03_l', 'middle_03_r', 'middle_03_2l', 'middle_03_2r', 'ball_l', 'ball_r', 'head', 'spine_03', 'pelvis', 'mecha_costas_1_5', 'mecha_costas_5_5'];
const VITRAL = ['laranja', 'azul', 'verde', 'vermelho', 'teal', 'violeta', 'laranja'];
const ESCURO = { forte: [.35, 2.6, 1], especial3: [.4, 1.7, .55], fase2: [1.1, 1.8, .55], especial2: [.9, 1.5, .4], especial1: [.2, .95, .4] };   // de quando a quando a arena escurece, e quanto
const DEDOS = ['thumb', 'index', 'middle', 'ring', 'pinky'], CIRCULO = .72, LARGO = { boitata: 1.25, mula: 1.15 };   // CIRCULO = raio em metros; para rival grande o desenho cresce e abraça o corpo dele
export class Elecutrica extends Raios {
  // efeitos = o mesmo de efeitos.js, usado para a água e a poeira. ambiente = o que o latão e a porcelana refletem
  constructor(cena, efeitos, boneco, ambiente) {
    super(cena); this.efeitos = efeitos; this.osso = boneco.nome; this.mats = {}; this.brilho = 1; this.ant = -1; this.chave = ''; let telas;
    boneco.modelo.traverse(o => { if (!o.isMesh) return; const m = this.mats[o.material.name] = o.material; m.envMap = ambiente; m.envMapIntensity = .4; m.userData.forca ??= m.emissiveIntensity; if (m.name === 'Elecutror_Telas') telas = o; });
    // os monitores não têm osso: mede onde cada um está na malha e prende no osso da auréola
    const inv = b => telas.skeleton.boneInverses[telas.skeleton.bones.indexOf(this.osso[b])], M = [], p = telas.geometry.attributes.position;
    for (const i of new Set(telas.geometry.index.array)) { const q = V3().fromBufferAttribute(p, i); let m = M.find(m => m.c.distanceTo(q) < .19); if (!m) M.push(m = { c: q.clone(), s: V3(), n: 0 }); m.s.add(q); m.n++; }
    for (const m of M) m.c.copy(m.s.divideScalar(m.n)); M.sort((a, b) => Math.atan2(b.c.x, 1.95 - b.c.y) - Math.atan2(a.c.x, 1.95 - a.c.y)); this.monitores = M.map(m => m.c.applyMatrix4(inv('halo')));
    this.lTesta = V3(0, 1.925, .15).applyMatrix4(inv('head')); this.lPeito = V3(0, 1.42, .17).applyMatrix4(inv('spine_03')); this.testa = () => this.osso.head.localToWorld(this.lTesta.clone());
  }
  mostra(v) { this.malha.visible = this.pontos.visible = v; }
  limpa() { super.limpa(); this.pocas = []; this.manto = null; this.ant = -1; this.chave = ''; this.brilho = 1; }
  V(n) { return this.osso[n].getWorldPosition(V3()); }
  mon(i) { return this.osso.halo.localToWorld(this.monitores[i % this.monitores.length].clone()); }
  // Prepara as tintas antes da luta, para o primeiro raio não engasgar
  ensaia() {
    const a = V3(0, 1, 0), b = V3(1, 1, 0); this.raio(a, b); this.chuva(a, 4, 1, 'teal'); this.clarao(a, .2, 'teal');
    this.guardados = [this.cabos([a], b, 9, .1, 8), this.poca(0, 0, 1, 9)]; this.guardados.forEach(e => e.guarda = true); this.passo(.05); this.passo(.2); this.guardados.forEach(e => e.obj.traverse(o => o.visible = true));
  }
  fimDoEnsaio() { this.guardados.forEach(e => this.cena.remove(e.obj)); this.limpa(); this.passo(1 / 60); }   // ficam na memória: jogar fora faria preparar tudo de novo
  // a = ela, r = rival, m = o boneco 3D dela. dt = 0 durante a pausa de impacto
  corpo(m, a, r, dt) {
    const n = a.anim, clipe = m.clipes[n]; if (!clipe || dt <= 0) return; const s = this.sorte, L = a.lado, t = m.fracao * clipe.duration, chave = a.conta + n;
    if (chave !== this.chave || t < this.ant - .05) { if (chave !== this.chave) this.solta(); this.chave = chave; this.ant = -1; }
    const passou = q => this.ant < q && t >= q, V = o => this.V(o), acaso = k => (s() - .5) * k, corpo = () => V(CORPO[Math.floor(s() * 10)]).add(V3(0, 0, .12));
    // até onde a descarga vai: no rival, se ele está ao alcance; senão, no vazio à frente dela
    const longe = (r.x - a.x) * L, em = alc => a.x + L * (longe > 0 ? Math.min(longe - .12, alc) : alc), perto = longe > 0 && !r.escondido && !r.sob, noAlvo = alc => V3(em(alc) + acaso(.3), (longe <= alc + .4 ? r.y : 0) + .8 + s() * .8, .2), chao = (x, z = .2) => V3(x, .03, z);
    const G = a.golpe, alc = G?.alcance || 2, pegou = perto && longe <= alc + .4; let cura = 1;
    if (n === 'parado' && passou(2.48)) { this.chuva(V('neck_01').add(V3(.05, 0, .12)), 6, 1.2, 'teal', .035, .3); this.brilho = .25; }
    if (n === 'dano' && passou(.03)) { this.chuva(V('spine_03').add(V3(.1, .1, .2)), 22, 2.6, 'laranja', .05); this.brilho = .1; for (let i = 0; i < 3; i++) this.raio(corpo(), corpo(), { larg: .014, dur: .18, galhos: 1 }); }
    if (n === 'queda') { if (passou(.06)) this.chuva(V('spine_03').add(V3(.1, .1, .2)), 24, 2.6, 'laranja', .05); if (t > .1 && t < 1.05) { this.brilho = Math.max(0, .5 - t * 1.6); cura = 0; } if (passou(.42)) { this.tremor = .08; this.efeitos.poeira(a.x); } if (t > .5 && t < 1 && s() < .1) this.chuva(V('neck_01'), 4, 1, 'laranja', .035, .3); if (passou(1.1)) for (let i = 0; i < 4; i++) this.raio(corpo(), corpo(), { larg: .013, dur: .3, espera: i * .06 }); }
    if (n === 'vitoria' && t > 1 && s() < .12) this.raio(this.mon(Math.floor(s() * 7)), this.mon(Math.floor(s() * 7)), { larg: .012, dur: .16, amp: .12, galhos: 1 });
    if (a.estado === 'golpe') this[a.nomeGolpe]?.({ a, r, t, passou, V, L, s, acaso, corpo, em, noAlvo, chao, alc, pegou, perto, G }), cura = this.semCura ? 0 : 1; this.semCura = false;
    // fase 2: sobra corrente no corpo o tempo todo, para dar para ver que ela mudou
    if (a.fase2 && a.vida > 0 && s() < .05) this.raio(corpo(), corpo(), { larg: .013, dur: .12, galhos: 1, cor: 'violeta' });
    const e = a.estado === 'golpe' && ESCURO[n], alvo = e && t > e[0] && t < e[1] ? e[2] : 0; this.noite += (alvo - this.noite) * (1 - Math.exp(-dt * 8)); if (this.noite < .004) this.noite = 0; if (cura) this.brilho += (1 - this.brilho) * (1 - Math.exp(-dt * 7));
    const b = this.brilho * (a.fase2 ? 1.25 : 1); for (const [k, m] of Object.entries(this.mats)) m.emissiveIntensity = m.userData.forca * (k === 'Elecutror_Telas' ? b : k === 'Elecutror_Paleta' ? .55 + .45 * Math.min(1.3, b) : 1);
    this.ant = t;
  }
  // o golpe acabou ou foi interrompido: os cabos voltam e a corrente das poças desliga
  solta() { const c = this.manto; if (c && c.volta === undefined && c.t < .98) { c.volta = c.t; c.dur = c.t + .25; } this.manto = null; this.pocas?.forEach(p => { p.liga = false; p.dur = Math.min(p.dur, p.t + .5); }); this.pocas = []; }
  soco({ t, passou, V, s, acaso, noAlvo, alc, pegou }) {
    const m = () => V('middle_03_r'); if (t > .04 && t < .15 && s() < .6) this.raio(m, () => m().add(V3(acaso(.4), acaso(.4), .1)), { larg: .012, dur: .06, amp: .4, galhos: 0 });
    if (passou(.14)) { this.clarao(m(), .30, 'teal', .2); for (let i = 0; i < 3; i++) this.raio(m, noAlvo(alc), { larg: .024 - i * .005, dur: .2, amp: .3, galhos: 2 }); if (pegou) this.chuva(noAlvo(alc), 14, 2.4, 'teal'); }
  }
  chute({ r, t, passou, V, s, acaso, em, alc, pegou }) {
    if (t > .1 && t < .26 && s() < .7) { const c = V('hand_l').lerp(V('hand_r'), .5).add(V3(0, .12, .1)); this.raio(c, c.clone().add(V3(acaso(.4), acaso(.4), 0)), { larg: .012, dur: .06, galhos: 0, amp: .4 }); }
    ['hand_r', 'hand_2l', 'hand_l', 'hand_2r'].forEach((h, i) => { if (!passou([.27, .38, .49, .60][i])) return; const m = () => V(PONTA[h]), al = V3(em(alc), (pegou ? r.y : 0) + [1.6, 1.0, 1.3, .7][i], .2); this.clarao(m(), .34, 'teal', .2); this.raio(m, al, { larg: .032, dur: .22, amp: .2, galhos: 3 }); this.raio(m, al, { larg: .014, dur: .16, amp: .34, galhos: 1, cor: 'violeta' }); if (pegou) this.chuva(al, 12, 2.6, 'teal'); });
  }
  // COMBO DO LEVE: um laser fino por dedo, varrendo de cima para baixo; depois a carga se junta no alto e cai como raio
  soco2({ a, r, t, passou, V, L, s, noAlvo, alc, pegou }) {
    if (t > .05 && t < .16) DEDOS.forEach(d => { if (s() < .5) this.clarao(V(d + '_03_l'), .07, 'teal', .05); });
    if (passou(.165)) { const t0 = this.t; DEDOS.forEach((d, i) => { const fim = () => { const k = Math.min(1, Math.max(0, (this.t - t0) / .16)); return V3(a.x + L * 9, 4 - i * 1.1 - k * 3.2, .15 + (i - 2) * .3); }; this.feixe(() => V(d + '_03_l'), fim, { cor: i % 2 ? 'violeta' : 'teal', larg: .017, dur: .22, nasce: .035 }); }); this.clarao(V('middle_03_l'), .3, 'teal', .2); }
    if (pegou && t > .19 && t < .36 && s() < .8) { const p = noAlvo(alc); this.chuva(p, 4, 2.4, s() < .6 ? 'teal' : 'violeta', .05); this.clarao(p, .16, 'teal', .06); }
  }
  soco3({ a, t, passou, V, s, acaso }) {
    const x = a.mira, topo = V3(x, 3.9, .1);
    if (t > .1 && t < .34) { for (const m of ['middle_03_r', 'middle_03_2r']) if (s() < .35) this.raio(() => V(m), V3(x + acaso(.6), 3.6 + s() * .5, .2), { larg: .013, dur: .08, amp: .16, galhos: 1, cor: s() < .6 ? 'teal' : 'violeta' }); this.clarao(topo, .15 + (t - .1) * 1.6, 'teal', .05); if (passou(.14)) this.feixe(topo, V3(x, .03, .1), { cor: 'teal', larg: .01, dur: .2 }); }   // o fio fino no chão avisa onde vai cair
    if (passou(.36)) { const pe = V3(x, .04, .2); for (let i = 0; i < 2; i++) this.raio(topo, pe, { larg: .085 - i * .03, dur: .26, amp: .16, galhos: 5 - i }); this.raio(topo, pe, { larg: .04, dur: .3, amp: .26, galhos: 3, cor: 'violeta' }); this.clarao(V3(x, 1.1, .2), .9, 'teal', .2); this.clarao(pe, .6, 'teal', .22); this.chuva(V3(x, .15, .2), 34, 4, 'teal', .075, .7); this.tremor = .12; }
    if (t > .38 && t < .7 && s() < .45) { const g = s() * 6.28, q = .3 + (t - .36) * 3; this.raio(V3(x + Math.cos(g) * .15, .05, Math.sin(g) * .1), V3(x + Math.cos(g) * q, .05, Math.sin(g) * q * .7), { larg: .02, dur: .1, amp: .25, galhos: 1 }); }
  }
  // COMBO DO MÉDIO: riscar um círculo de luz em volta do rival, que depois sobe como grade e estoura.
  // k = em que ponto da volta (0 a 1). O anel é feito de feixes curtos, para usar a mesma tinta de borda escura dos raios
  ponto(x, k, y = .04, r = this.volta) { const g = -.6 + k * Math.PI * 2; return V3(x + Math.cos(g) * r, y, Math.sin(g) * r * .8); }
  anel(x, y, ate, cor, larg, r) { const n = 28; for (let i = 0; i < n * ate; i++) this.feixe(this.ponto(x, i / n, y, r), this.ponto(x, (i + 1.15) / n, y, r), { cor, larg, dur: .04 }); }
  chute2({ a, r, t, passou, V, s, acaso, pegou }) {
    this.volta = LARGO[r.quem] || CIRCULO; if (t <= .14) return; const x = a.mira, k = Math.min(1, (t - .14) / .24), p = this.ponto(x, k); this.anel(x, .04, k, 'teal', .022, this.volta);
    if (k < 1) { this.feixe(() => V('middle_03_2r'), p, { cor: 'teal', larg: .014, dur: .03 }); this.feixe(() => V('middle_03_2l'), this.ponto(x, Math.max(0, k - .04)), { cor: 'violeta', larg: .012, dur: .03 }); this.chuva(p, 2, 1.6, 'teal', .045, .35); this.clarao(p, .14, 'teal', .05); }
    if (passou(.4) && pegou && Math.abs(r.x - x) < 1.2) for (let i = 0; i < 6; i++) this.raio(this.ponto(x, i / 6), V3(r.x + acaso(.2), .5 + s() * .5, .2), { larg: .018, dur: .12, amp: .22, galhos: 1 });
  }
  chute3({ a, t, passou, V, s }) {
    if (t >= .8) return; const x = a.mira, k = Math.min(1, Math.max(0, (t - .15) / .2)), alto = 2.25 * k * (2 - k), raio = this.volta * (t > .45 ? 1 - .14 * Math.min(1, (t - .45) / .06) : 1), q = (u, y) => this.ponto(x, u, y, raio);
    if (t < .77) { this.anel(x, .04, 1, 'teal', .022, raio); if (alto > .05) { this.anel(x, .04 + alto, 1, 'teal', .022, raio); if (alto > .8) this.anel(x, .04 + alto * .5, 1, 'violeta', .014, raio); for (let i = 0; i < 12; i++) this.feixe(q(i / 12, .04), q(i / 12, .04 + alto), { cor: i % 3 ? 'teal' : 'violeta', larg: .014, dur: .03 }); } }
    if (t > .2 && t < .45) for (const m of Object.values(PONTA)) if (s() < .3) this.raio(() => V(m), q(.4 + s() * .2, .3 + s() * alto), { larg: .012, dur: .07, amp: .2, galhos: 0 });
    if (t > .45 && t < .77) { for (let i = 0; i < 2; i++) if (s() < .8) this.raio(q(s(), .2 + s() * 1.9), q(s(), .2 + s() * 1.9), { larg: .026, dur: .1, amp: .26, galhos: 2, cor: s() < .7 ? 'teal' : 'violeta' }); if (s() < .5) this.chuva(V3(x + (s() - .5) * .3, .8 + s() * .8, .2), 5, 2.4, 'teal', .055); }
    if (passou(.76)) { const c = V3(x, 1.1, .2); this.clarao(c, 1, 'teal', .22); this.chuva(c, 44, 5, 'teal', .08, .7); for (let i = 0; i < 6; i++) this.raio(c, this.ponto(x, i / 6, .3 + s() * 2, 1.5), { larg: .035, dur: .2, amp: .2, galhos: 3, cor: i % 3 ? 'teal' : 'violeta' }); this.tremor = .12; }
  }
  voadora({ a, r, t, passou, V, s, acaso, chao, noAlvo }) {
    if (passou(.3)) { this.clarao(V('hand_r'), .3, 'teal'); this.clarao(V('hand_l'), .3, 'teal'); } if (t < .28 || t > .66) return;
    for (const h of MAOS) { const m = V(PONTA[h]); if (s() < .75) this.faisca(m, [a.lado * (.4 + s() * 1.6), -3 - s() * 2, acaso(1)], s() < .8 ? 'teal' : 'violeta', .07, .6, 0, 5); if (s() < .1) this.raio(() => V(PONTA[h]), chao(m.x + a.lado * (.2 + s() * .6), .1 + s() * .3), { larg: .022, dur: .14, amp: .16, galhos: 2 }); }
    if (s() < .16 && Math.abs(r.x - a.x) < 1.2) { const q = V3(r.x + acaso(.3), r.y + .8 + s() * .8, .2); this.raio(() => V('middle_03_r'), q, { larg: .024, dur: .13, amp: .18 }); this.chuva(q, 8, 2, 'teal'); }
  }
  especial1({ a, r, t, passou, V, L, s, acaso, em, alc, perto }) {
    if (t > .1 && t < .45) { const g = s() * 6.28, d = .35 + s() * .25, q = this.testa(); this.faisca(q.clone().add(V3(Math.cos(g) * d, Math.sin(g) * d, .1)), [-Math.cos(g) * d * 5, -Math.sin(g) * d * 5, 0], 'vermelho', .045, .18, 0, 0); this.clarao(q, .05 + (t - .1) * .32, 'vermelho', .05); if (s() < .3) this.raio(() => V(s() < .5 ? 'middle_03_l' : 'middle_03_r'), this.testa, { cor: 'vermelho', larg: .010, dur: .07, galhos: 0 }); }
    // o fim do raio: para no rival enquanto ele está no caminho; quem se agacha vê o raio passar por cima
    const fim = () => { if (a.barrou !== undefined) return V3(a.barrou, 1.4, .1); const barra = perto && !r.agachado && r.y < 1.6 && (r.estado === 'queda' ? r.q < 16 : r.estado !== 'nocaute'); return V3(barra ? r.x - L * .12 : a.x + L * 12, 1.5, .1); };
    if (passou(.46)) { this.fim = V3(); this.feixe(this.testa, () => this.fim, { larg: .030, dur: .48, nasce: .05 }); this.clarao(this.testa(), .34, 'vermelho', .2); this.tremor = .06; } if (t >= .46 && this.fim) this.fim.copy(fim());
    if (t > .50 && t < .94) { const q = fim(); this.clarao(this.testa(), .13, 'vermelho', .05); if (a.barrou !== undefined || Math.abs(q.x - r.x) < .2) { this.clarao(q, .16 + s() * .08, 'vermelho', .06); this.chuva(q, 3, 3, s() < .5 ? 'vermelho' : 'laranja', .055); if (s() < .25) this.raio(q, q.clone().add(V3(L * (.2 + s() * .5), acaso(.8), .1)), { cor: 'vermelho', larg: .012, dur: .08 }); } }
  }
  especial2({ a, r, t, passou, V, L, s, acaso, corpo, perto }) {
    const A = () => perto && (r.x - a.x) * L < 3.4 ? r.x : a.x + L * 2.6;
    if (passou(.48)) { const o = [], x = A(); this.alvoX = x; for (let i = 0; i < 9; i++) { const n = `mecha_costas_${1 + i % 5}_${3 + (i > 4 ? 1 : 0)}`, d = V3(acaso(.1), acaso(.14), acaso(.1)); o.push(() => V(n).add(d)); } this.manto = this.cabos(o, () => V3(this.alvoX, 0, 0), 1.2, .24, .98, [.46, .98]); }
    if (t > .48 && t < .72 || a.prendeu) this.alvoX = A(); if (a.prendeu && passou(.73)) this.tremor = .05;
    if (t > .78 && !a.prendeu && this.manto && this.manto.volta === undefined && this.manto.t < .9) { this.manto.volta = this.manto.t; this.manto.dur = this.manto.t + .35; }   // errou: os cabos recolhem vazios
    if (a.prendeu && t > .94 && t < 1.46) { const no = () => V3(r.x + acaso(.4), r.y + .6 + s(), .2); if (s() < .5) this.raio(no(), no().add(V3(acaso(.8), acaso(.8), .1)), { larg: .022, dur: .1, amp: .3 }); if (s() < .25) this.raio(corpo(), corpo(), { larg: .012, dur: .08 }); this.chuva(no(), 2, 2.2, 'teal'); this.tremor = Math.max(this.tremor, .05); }
  }
  especial3({ a, r, t, passou, s, em, alc, pegou }) {
    if (t > .3 && t < .75 && s() < .5) { const i = Math.floor(s() * 7); this.clarao(this.mon(i), .16, VITRAL[i], .1); }
    VITRAL.forEach((c, i) => { const q = .78 + .12 * i; if (passou(q - .10)) this.clarao(this.mon(i), .20, c, .14); if (!passou(q)) return; const al = a.barrou !== undefined ? V3(a.barrou, 1.1, .1) : V3(em(alc) + (i % 3 - 1) * .1, pegou && r.y < .8 ? r.y + .75 + ((i * 3) % 7) * .15 * (r.agachado ? .3 : 1) : .06, .2); this.feixe(() => this.mon(i), al, { cor: c, larg: .032, dur: .15, nasce: .04 }); this.clarao(this.mon(i), .32, c, .16); this.clarao(al, .3, c, .16); this.chuva(al, 13, 2.8, c, .06); });
  }
  forte({ a, r, t, passou, V, s, acaso, corpo }) {
    if (t > .3 && t < 1) { const g = s() * 6.28, d = 1 + s() * .8, c = V('spine_03').add(V3(0, 0, .2)); for (let i = 0; i < 2; i++) this.faisca(c.clone().add(V3(Math.cos(g + i * 3) * d, Math.sin(g + i * 3) * d, .1)), [-Math.cos(g + i * 3) * d * 3.6, -Math.sin(g + i * 3) * d * 3.6, 0], 'teal', .055, .26, 0, 0); if (s() < .28) this.raio(corpo(), corpo(), { larg: .014, dur: .09 }); this.brilho = Math.max(.15, 1 - t); this.semCura = true; }
    if (passou(1.02)) { const c = V('spine_03').add(V3(0, 0, .3)); this.clarao(c, 1.5, 'teal', .3); this.chuva(c, 60, 5.5, 'teal', .09, .8); this.tremor = .3; this.brilho = 3; for (let i = 0; i < 6; i++) this.raio(() => V('spine_03'), c.clone().add(V3(Math.cos(i + .3) * 3, Math.sin(i + .3) * 2.4, .1)), { larg: .05, dur: .25, galhos: 4, cor: i % 3 ? 'teal' : 'violeta' }); }
    if (t <= 1.02 || t >= 2.45) return; this.brilho = 1.8 + Math.sin(t * 60) * .6; this.semCura = true; const c = V('spine_03');
    for (let k = 0; k < 2; k++) if (s() < .34) { const n = FOCOS[Math.floor(s() * FOCOS.length)], o = V(n), d = o.clone().sub(c); d.z *= .3; if (d.length() < .25) d.set(acaso(1), s() - .3, .1); d.normalize().multiplyScalar(1.1 + s() * 1.7); d.x += acaso(.8); d.y += acaso(.8); const f = o.clone().add(d); if (f.y < .03) f.y = .03; this.raio(() => V(n), f, { larg: .026 + s() * .022, dur: .15 + s() * .1, amp: .22, galhos: 3, cor: s() < .72 ? 'teal' : 'violeta' }); if (s() < .5) this.clarao(f, .16 + s() * .14, 'teal', .1); if (f.y < .1) this.chuva(f, 6, 2, 'teal'); }
    if (s() < .1) this.raio(this.mon(Math.floor(s() * 7)), V3(a.x + acaso(5), 3.7 + s(), -.4), { larg: .03, dur: .16, galhos: 3 });
    if (s() < .14 && Math.abs(r.x - a.x) < 3.2 && r.y < 2.2 && !r.sob && !r.escondido) { const q = V3(r.x + acaso(.4), r.y + .6 + s(), .2), n = ['middle_03_l', 'middle_03_r', 'middle_03_2l'][Math.floor(s() * 3)]; this.raio(() => V(n), q, { larg: .045, dur: .16, amp: .2, galhos: 4 }); this.clarao(q, .4, 'teal', .12); this.chuva(q, 12, 3, 'teal', .07); this.tremor = Math.max(this.tremor, .1); }
  }
  fase2({ a, r, t, V, s, acaso, chao }) {
    if (t > .44 && t < 1) { const q = this.osso.spine_03.localToWorld(this.lPeito.clone()); for (let i = 0; i < 3; i++) this.efeitos.gota(q.x + acaso(.08), q.y, q.z + .03, a.lado * (.5 + s() * .7), .3 + s() * .5, .3 + acaso(.4), .03 + s() * .035, [0x1fb7b0, 0xf2fffb, 0x07565f][i % 3], .75, 7); }
    if (a.pocas.length && !this.pocas.length) this.pocas = a.pocas.map((p, i) => this.poca(p.x, [.25, .05, .3, .1, .35][i], p.raio, 1.75, [0, .1, .18, .26, .14][i]));   // os mesmos lugares que as regras usam
    const liga = t > 1.14 && t < 1.75; this.pocas.forEach(p => p.liga = liga); if (!liga || !this.pocas.length) return;
    for (let k = 0; k < 2; k++) if (s() < .55) { const p = this.pocas[Math.floor(s() * this.pocas.length)], g = s() * 6.28, h = g + 1.5 + s() * 2, d = p.r * .6, u = chao(p.x + Math.cos(g) * d, p.z + Math.sin(g) * d * .8), w = chao(p.x + Math.cos(h) * d, p.z + Math.sin(h) * d * .8); u.y = w.y = .05; this.raio(u, w, { larg: .02, dur: .1, amp: .3, galhos: 1 }); if (s() < .4) this.raio(u, u.clone().add(V3(acaso(.3), .35 + s() * .5, 0)), { larg: .018, dur: .1, amp: .25 }); if (s() < .4) this.chuva(u, 4, 2, 'teal'); }
    for (const h of ['hand_l', 'hand_r']) if (s() < .4) { const m = V(PONTA[h]); this.raio(() => V(PONTA[h]), chao(m.x + acaso(.5), .25), { larg: .026, dur: .1, amp: .2 }); }
    if (a.acertou && s() < .4) this.raio(chao(r.x + acaso(.5)), V3(r.x + acaso(.3), r.y + .6 + s() * .8, .2), { larg: .028, dur: .12, amp: .24 }); this.tremor = Math.max(this.tremor, .04);
  }
}
