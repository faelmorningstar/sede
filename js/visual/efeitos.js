// EFEITOS: água da Iara, vento do Saci, faíscas e poeira. Só enfeite: não muda a luta.
// Cor cheia de propósito, porque o preto e papel do cordel é só do cenário.
import * as THREE from 'three';
import { Agua } from './agua.js';
import { AguaCombo } from './agua2.js';
const AGUA = 0x1fb7b0, AGUA_FUNDA = 0x07565f, ESPUMA = 0xf2fffb, PALHA = 0xe9a93a, PALHA_FUNDA = 0x8a4d12, FOLHA = 0x2f8f3a;

// Material de desenho animado: borda escura e miolo claro, para não sumir no papel
const material = (miolo, borda, brilho, alfa = .85) => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, depthWrite: false,
  uniforms: { t: { value: 0 }, a: { value: alfa }, m: { value: new THREE.Color(miolo) }, b: { value: new THREE.Color(borda) }, c: { value: new THREE.Color(brilho) } },
  vertexShader: 'varying vec3 n,v,p;void main(){p=position;vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}',
  fragmentShader: 'varying vec3 n,v,p;uniform vec3 m,b,c;uniform float a,t;void main(){float f=1.-abs(dot(normalize(n),v));vec3 k=mix(m,b,smoothstep(.45,.8,f));k=mix(k,c,step(.93,dot(normalize(n),normalize(vec3(-.4,.6,.7)))));gl_FragColor=vec4(k,a);\n#include <colorspace_fragment>\n}',
});
const MAT_FITA = () => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { a: { value: .9 }, m: { value: new THREE.Color(PALHA) }, b: { value: new THREE.Color(PALHA_FUNDA) } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 u;uniform vec3 m,b;uniform float a;void main(){float e=abs(u.y-.5)*2.;float p=sin(u.x*3.1416);if(e>p*1.05)discard;gl_FragColor=vec4(mix(m,b,smoothstep(.55,.75,e/max(p,.01))),a);\n#include <colorspace_fragment>\n}',
});
// fita enrolada em espiral, como o redemoinho do modelo do Saci
function fita(r0, r1, alt, voltas, larg, fase = 0, n = 90) {
  const p = [], u = [], ix = [];
  for (let i = 0; i <= n; i++) { const k = i / n, a = fase + k * voltas * Math.PI * 2, r = r0 + (r1 - r0) * k; for (const s of [0, 1]) { p.push(Math.cos(a) * r, k * alt + (s - .5) * larg, Math.sin(a) * r); u.push(k, s); } if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
function ondaGeo() {
  // perfil de uma onda quebrando, "puxado" para os lados como massa de macarrão
  const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.bezierCurveTo(-1, .15, -.75, 1.35, -.1, 1.72); s.bezierCurveTo(.35, 1.95, .85, 1.7, .86, 1.3); s.bezierCurveTo(.7, 1.5, .4, 1.5, .25, 1.2); s.bezierCurveTo(.05, .75, .2, .2, .75, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 2.6, steps: 16, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -1.5); return g;
}
const matOnda = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: .93 } },
  vertexShader: 'varying vec3 p;uniform float t;void main(){p=position;vec3 q=position;q.x+=sin(q.z*2.4+t*5.)*.09*q.y-abs(q.z)*.14;q.y*=1.-abs(q.z)*.11+sin(q.z*3.+t*7.)*.04;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
  fragmentShader: 'varying vec3 p;uniform float t,a;void main(){vec3 k=vec3(.012,.42,.42);float l=sin((p.y*1.6-p.x*.9)*11.+sin(p.z*3.)*.8-t*9.);k=mix(k,vec3(.0,.13,.17),step(.45,l));k=mix(k,vec3(.05,.75,.68),step(.86,-l));float e=p.y+.12*sin(p.z*9.+t*8.)+.1*sin(p.x*14.-t*6.);k=mix(k,vec3(.9,1.,.97),step(1.5,e));gl_FragColor=vec4(k,a);\n#include <colorspace_fragment>\n}' });
function estrela(n, r1, r2) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = (i % 2 ? r2 : r1) * (1 + .25 * Math.sin(i * 5.3)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ShapeGeometry(s); }

export class Efeitos {
  constructor(cena, fogo) {
    this.fogo = fogo; this.cena = cena; this.agua = new Agua(cena, this); this.chuvas = new AguaCombo(this.agua); this.vivos = []; this.proj = new Map(); this.t = 0;
    const MAX = 260; this.gotas = Array.from({ length: MAX }, () => ({ vida: 0 })); this.prox = 0;
    this.malha = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), MAX); this.malha.frustumCulled = false; this.malha.count = MAX;
    for (let i = 0; i < MAX; i++) this.malha.setColorAt(i, new THREE.Color(1, 1, 1)); cena.add(this.malha);
    this.geo = { bolha: new THREE.SphereGeometry(1, 24, 16), onda: ondaGeo(), anel: new THREE.TorusGeometry(1, .035, 8, 48), fogo: estrela(9, 1, .42), rajada: [0, 2.1, 4.2].map(f => fita(.34, .08, 1, 2.4, .13, f)),
      vendaval: [0, 1.6, 3.2, 4.7].map((f, i) => fita(.3 + i * .06, 1.55, 3.4, 3.4, .15, f, 140)), giro: [0, 3.1].map(f => fita(.75, 1.05, 1.5, 1.6, .16, f)) };
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.cor = new THREE.Color();
  }
  gota(x, y, z, vx, vy, vz, tam, cor, vida = .6, g = 7, folha = false) {
    const i = this.prox = (this.prox + 1) % this.gotas.length; this.gotas[i] = { x, y, z, vx, vy, vz, tam, vida, total: vida, g, folha, r: Math.random() * 6 }; this.malha.setColorAt(i, this.cor.set(cor)); this.malha.instanceColor.needsUpdate = true;
  }
  espalha(n, x, y, forca, cores, tam = .05, vida = .6, g = 7) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = forca * (.4 + Math.random()); this.gota(x, y, (Math.random() - .5) * .4, Math.cos(a) * f, Math.sin(a) * f + 1, (Math.random() - .5) * f, tam * (.5 + Math.random()), cores[i % cores.length], vida * (.6 + Math.random() * .6), g); } }
  poe(malhas, dur, passo) { const g = new THREE.Group(); malhas.forEach(m => g.add(m)); this.cena.add(g); const e = { g, dur, t: 0, passo }; this.vivos.push(e); return e; }
  tira(e) { this.cena.remove(e.g); e.g.traverse(o => { if (!o.material?.userData.guarda) o.material?.dispose(); }); }
  // Ensaio geral antes da luta: cada efeito aparece uma vez fora de cena. Sem isso, o computador
  // parava no meio do golpe para preparar a tinta (compilar o desenho) da água, do vento e das faíscas.
  ensaia() {
    const a = { x: 0, y: 0, lado: 1, escondido: false }; this.agua.ensaia(); this.chuvas.ensaia(this.cena);
    this.impacto(0, 1, 10); this.defesa(0, 1); this.canto(new THREE.Vector3(0, 1, 0), 1); this.vendaval(a, 1, 1); this.rodopio(a, 1);
    this.guardados = [...this.vivos, ...['agua', 'vento', 'onda', 'fogo', 'ciclone'].map(tipo => { const e = this.criaProjetil({ tipo, vx: .1, idade: 9 }); e.passo(e, { idade: 9 }); return e; })];
    this.vivos = []; this.vento?.ensaia(); for (const e of this.guardados) { e.passo.length > 1 && e.dur && e.passo(e, .5); e.g.visible = true; }
  }
  fimDoEnsaio() { this.agua.fimDoEnsaio(); this.cena.remove(this.chuvas.guarda); this.vento?.fimDoEnsaio(); for (const e of this.guardados) this.cena.remove(e.g); }   // fica guardado na memória: descartar faria preparar tudo de novo
  limpa() { this.agua.limpa(); this.vento?.limpa(); this.vivos.forEach(e => this.tira(e)); this.vivos = []; for (const e of this.proj.values()) this.tira(e); this.proj.clear(); this.gotas.forEach(g => g.vida = 0); }

  impacto(x, y, forca) {
    const t = Math.min(.72, .34 + forca * .022), f = (c, k, z) => { const m = new THREE.Mesh(this.geo.fogo, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false })); m.scale.setScalar(k); m.position.z = z; m.renderOrder = 10; return m; };
    const e = this.poe([f(0x3a1408, 1.18, 0), f(0xffb81f, 1, .01), f(0xfffbe8, .55, .02)], .2, (e, k) => { e.g.scale.setScalar(t * (.55 + .6 * Math.sqrt(k))); e.g.children.forEach(m => m.material.opacity = k < .55 ? 1 : (1 - k) / .45); });
    e.g.position.set(x, y, .6); e.g.rotation.z = Math.random() * 6; this.espalha(6 + forca / 2, x, y, 2.6, [0xffb81f, 0xe3202b, 0xfffbe8], .045, .4);
  }
  defesa(x, y) { const m = new THREE.Mesh(this.geo.anel, new THREE.MeshBasicMaterial({ color: 0x2456c8, transparent: true, depthTest: false })); m.renderOrder = 10; const e = this.poe([m], .2, (e, k) => { e.g.scale.setScalar(.2 + k * .35); m.material.opacity = 1 - k; }); e.g.position.set(x, y, .5); }
  poeira(x) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) this.gota(x + s * .15, .06, .1, s * (.6 + Math.random()), .5 + Math.random() * .5, Math.random() - .3, .06, 0xc99a5b, .35, 1); }
  canto(p, raio) {
    const aneis = Array.from({ length: 5 }, (_, i) => new THREE.Mesh(this.geo.anel, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8a3fd1 : 0x0f8f88, transparent: true }))), chao = new THREE.Mesh(this.geo.anel, new THREE.MeshBasicMaterial({ color: 0x8a3fd1, transparent: true }));
    chao.rotation.x = Math.PI / 2; const e = this.poe([...aneis, chao], .75, (e, k) => { aneis.forEach((m, i) => { const q = Math.max(0, Math.min(1, k * 1.7 - i * .15)); m.scale.set(q * raio, q * raio * .8, 1 + (1 - q) * 2); m.material.opacity = q > 0 ? 1 - q : 0; }); chao.scale.set(raio * Math.min(1, k * 1.8), raio * Math.min(1, k * 1.8), 1); chao.material.opacity = 1 - k; chao.position.y = .03 - p.y; });
    e.g.position.copy(p);
  }
  vendaval(boneco, lado, dur) {
    const fitas = this.geo.vendaval.map(g => new THREE.Mesh(g, MAT_FITA()));
    const e = this.poe(fitas, dur, (e, k) => {
      const s = Math.min(1, k * 6) * Math.min(1, (1 - k) * 6); e.g.scale.set(s, .5 + s * .5, s); fitas.forEach((m, i) => m.rotation.y = -this.t * (13 - i * 1.7));
      if (Math.random() < .8) { const L = (Math.random() < .5 ? -1 : 1) * 6; this.gota(e.g.position.x + L, .2 + Math.random() * 3, Math.random() * 2 - 1, -L * 1.6, .3, 0, .05, Math.random() < .6 ? FOLHA : PALHA, .6, 0, true); }
    }); e.g.position.set(boneco.x + lado * .8, 0, 0);
  }
  rodopio(a, dur) { const f = this.geo.giro.map(g => new THREE.Mesh(g, MAT_FITA())); this.poe(f, dur, (e, k) => { e.g.position.set(a.x, a.y + .35, 0); e.g.visible = !a.escondido; f.forEach((m, i) => { m.rotation.y = -this.t * 18 + i; m.material.uniforms.a.value = Math.min(1, (1 - k) * 4) * .9; }); }); }
  sumico(x) { this.espalha(16, x, 1, 2.2, [PALHA, PALHA_FUNDA, FOLHA], .06, .5, 1); const f = this.geo.giro.map(g => new THREE.Mesh(g, MAT_FITA())); const e = this.poe(f, .3, (e, k) => { e.g.scale.set(1 - k * .9, 1 + k * .8, 1 - k * .9); e.g.rotation.y = -this.t * 24; }); e.g.position.set(x, .2, 0); }
  // um poder apagado por outro: some de vez o desenho dele (o jato, o anel ou o peixe) e deixa os pedaços
  apaga(x, y, tipo) {
    if (tipo === 'lava' || tipo === 'roda') { for (const e of this.magma.apagaveis?.[tipo] || []) e.dur = Math.min(e.dur, e.t); this.magma.explode({ x, y: 1, z: .15 }, 1.3); }
    else if (tipo === 'peixe' || tipo === 'onda') { if (tipo === 'peixe' && this.agua.nadando) this.agua.nadando.dur = Math.min(this.agua.nadando.dur, this.agua.nadando.t); this.espalha(40, x, y, 3.4, [AGUA, ESPUMA, AGUA_FUNDA], .08, .6); }
    else if (tipo === 'ciclone') this.fogo.explode({ x, y: 1.2, z: .1 }, 1.4);
    else this.estoura(x, y, tipo);
  }
  // o choque dos dois: um anel que se abre no ponto do encontro (sem clarão branco)
  choque(x, y) { for (const [c, k0, z] of [[0x3a1408, .75, 0], [0xffb81f, .62, .01]]) { const m = new THREE.Mesh(this.geo.anel, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false })); m.renderOrder = 9 + z; const e = this.poe([m], .32, (e, k) => { e.g.scale.setScalar(.15 + Math.sqrt(k) * k0); m.material.opacity = 1 - k; }); e.g.position.set(x, y, .5 + z); } }
  estoura(x, y, tipo) { if (tipo === 'vento') { this.vento.estoura(x, y, .1); return; } if (tipo === 'pedra') { this.magma.estilhaca({ x, y, z: .1 }, .22); return; } if (tipo === 'labareda') { this.magma.explode({ x, y, z: .15 }, 1.5); if (y < .5) { this.magma.poca(x, .15, .62, .8, .08); this.magma.roda(x, .1, .75, .5, .7); this.magma.tremor = .06; } return; } if (tipo === 'fogo') { this.fogo.explode({ x, y, z: .1 }, 1); return; } this.espalha(18, x, y, 2.8, tipo === 'agua' ? [AGUA, ESPUMA, AGUA_FUNDA] : [PALHA, PALHA_FUNDA, FOLHA], .07, .5); }
  chicote(p, lado) { for (let i = 0; i < 26; i++) { const a = -1 + i / 26 * 2.2; this.gota(p.x + lado * Math.cos(a) * .5, p.y + Math.sin(a) * .6, .1, lado * (1.5 + Math.random() * 2), Math.sin(a) * 2, Math.random() - .5, .03 + Math.random() * .05, [AGUA, ESPUMA, AGUA_FUNDA][i % 3], .5); } }

  // Iara: a lâmina sai com a mão; no pulo, a água se junta acima das mãos e vira o pirarucu quando as regras soltam o projétil
  golpeIara(nome, a, boneco) {
    if (nome === 'soco') this.agua.lamina(() => [a.x + a.lado * .1, a.y + 1.2], a.lado, 4 / 60);
    if (nome === 'voadora') { const conta = a.conta, m = this.v2 ??= new THREE.Vector3(), p = this.junta = new THREE.Vector3(); let solto = false;
      this.agua.bola(() => { if (!solto) { boneco.posicaoOsso('mE', p); boneco.posicaoOsso('mD', m); p.add(m).multiplyScalar(.5); p.x -= a.lado * .05; p.y += .42; p.z = 0; if (a.q >= 13) solto = true; else if (a.nomeGolpe !== 'voadora' || a.conta !== conta) return null; } return p; }, .5, 13 / 60); }
  }
  // COMBOS DA IARA, quadro a quadro. m = o boneco, c = ela, r = o rival. Os tempos são os da animação, em segundos, como nos outros personagens
  corpoIara(m, c, r, dt) {
    const n = c.anim, W = this.chuvas, A = this.agua, L = c.lado, T = (m.fracao || 0) * (m.clipes[n]?.duration || 1), chave = c.conta + n; if (dt <= 0) return;
    if (chave !== m.chaveAgua) { m.chaveAgua = chave; m.antAgua = -1; } const passou = q => m.antAgua < q && T >= q;
    if (c.estado === 'golpe' && c.golpe.de || c.nomeGolpe === 'chute') {
      const osso = o => m.nome[o].getWorldPosition(new THREE.Vector3()), D = Math.min(2.4, Math.max(.8, (r.x - c.x) * L)), alvo = c.x + L * D, quadris = (dx, y) => () => { const p = osso('quadris'); p.x += dx * L; p.y = y ?? p.y + .05; p.z = y ? 0 : .15; return p; };
      if (n === 'soco2') { if (T > .06 && T < .24) { const p = osso('maoL'); A.gotas(2, p.x, p.y, p.z, .2 * L, .6, .8, .045, .35); } if (passou(.13)) A.gotas(14, c.mira, .06, .1, 0, 1.4, 1.4, .05, .4); if (passou(.165)) { W.jorro(c.mira, 2.35, .62); this.treme = .05; } }
      if (n === 'soco3') { if (T > .08 && T < .26) for (const o of ['maoL', 'maoR']) { const p = osso(o); A.gotas(1, p.x, p.y, p.z, .8 * L, 1.6, .8, .04, .4); } if (passou(.17)) W.chuva(c.mira, .72); if (passou(.57)) { A.coroa(c.mira); this.treme = .06; } }
      if (n === 'chute' && passou(.09)) { W.arco(quadris(.12), L, { tam: .98, ate: .1 }); A.gotas(16, c.x + .45 * L, .08, .15, 1.2 * L, 2.4, 1.6, .05, .5); }
      if (n === 'chute2') { if (passou(.15)) W.arco(quadris(.1, 1.08), L, { deita: .62, sobe: false, ate: .1, dur: .36 }); if (passou(.235)) A.gotas(22, alvo - .2 * L, 1.15, .2, 2.2 * L, 1, 3.2, .055, .5); }
      if (n === 'chute3') for (const q of [.25, .42]) if (passou(q)) { const p = osso('cabeca'); p.y += .06; p.x += .1 * L; W.canto(p, L, Math.max(1, Math.min(1.9, (r.x - p.x) * L + .25))); }
    }
    m.antAgua = T;
  }
  criaProjetil(p) {
    const s = Math.sign(p.vx); let g = new THREE.Group(), e;
    if (p.tipo === 'lava') { this.cena.add(g); return { g, passo() {} }; }   // quem desenha o jato é magma.js; sem esta linha ele ganhava por engano uma onda de água por cima
    if (p.tipo === 'peixe') { const j = this.junta || { x: p.x - p.lado * 1.5, y: 2.6 }; this.agua.nadando = this.agua.pirarucu(j.x, Math.max(2.3, j.y), p.x, p.lado, p.mergulha.ini / 60); this.cena.add(g); return { g, passo() {} }; }
    if (['pedra', 'labareda', 'roda'].includes(p.tipo)) { e = this.magma.projetil(p); this.cena.add(e.g); return e; }
    if (p.tipo === 'fogo' || p.tipo === 'ciclone') { e = this.fogo.projetil(p); this.cena.add(e.g); return e; }
    if (p.tipo === 'agua') { const a = new THREE.Mesh(this.geo.bolha, material(AGUA, AGUA_FUNDA, ESPUMA, .88)), b = new THREE.Mesh(this.geo.bolha, material(AGUA, AGUA_FUNDA, ESPUMA, .8)); b.scale.setScalar(.4); g.add(a, b); e = { g, passo: () => { const w = Math.sin(this.t * 16) * .1; a.scale.set(.3 * (1 + w), .3 * (1 - w), .3); b.scale.setScalar(.13); b.position.set(-s * .42, Math.sin(this.t * 9) * .15, 0); if (Math.random() < .5) this.gota(g.position.x - s * .3, g.position.y, 0, -s * .5, Math.random(), 0, .04, AGUA, .4, 4); } }; }
    else if (p.tipo === 'vento') e = this.vento.projetil(s), g = e.g;
    else { const m = new THREE.Mesh(this.geo.onda, matOnda()); m.scale.x = s; g.add(m); e = { g, passo: (e, q) => { const k = Math.min(1, q.idade / 14); g.scale.set(1.1, .2 + .9 * k, 1); m.material.uniforms.t.value = this.t; for (let i = 0; i < 2; i++) this.gota(g.position.x + s * .5, 1.7 * k, (Math.random() - .5) * 3, s * (2 + Math.random() * 2), 1 + Math.random() * 2, 0, .05, [ESPUMA, AGUA][i], .5); } }; }
    this.cena.add(g); return e;
  }
  projeteis(lista) {
    const ids = new Set(lista.map(p => p.id));
    for (const [id, e] of this.proj) if (!ids.has(id)) { this.tira(e); this.proj.delete(id); }
    for (const p of lista) { let e = this.proj.get(p.id); if (!e) this.proj.set(p.id, e = this.criaProjetil(p)); e.g.position.set(p.x, p.passa ? 0 : p.y, 0); e.passo(e, p); }
  }
  passo(dt) {
    this.t += dt; this.agua.passo(dt);
    for (const e of this.vivos) { e.t += dt; e.passo(e, Math.min(1, e.t / e.dur)); }
    this.vivos = this.vivos.filter(e => e.t < e.dur || (this.tira(e), false));
    this.gotas.forEach((g, i) => {
      if (g.vida > 0) { g.vida -= dt; g.vy -= g.g * dt; g.x += g.vx * dt; g.y = Math.max(.02, g.y + g.vy * dt); g.z += g.vz * dt; }
      const k = g.vida > 0 ? g.tam * Math.min(1, g.vida / g.total * 2) : 0; this.q.setFromAxisAngle(this.v.set(.5, .7, .5).normalize(), (g.r || 0) + this.t * (g.folha ? 9 : 0));
      this.m.compose(this.v.set(g.x || 0, g.y || 0, g.z || 0), this.q, g.folha ? this.s.set(k * 1.6, k * .25, k) : this.s.setScalar(k)); this.malha.setMatrixAt(i, this.m);
    }); this.malha.instanceMatrix.needsUpdate = true;
  }
}
