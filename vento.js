// VENTO DO SACI: rastro das mãos e do pé, lâmina, espiral, broca e vendaval. Só enfeite: não muda a luta.
// Por quê fitas e não fumaça: vento não tem cor, então ele aparece no que carrega: poeira clara, palha e folhas.
import * as THREE from 'three';
const CLARO = 0xffe9b0, PALHA = 0xe8992a, FUNDA = 0x7a3f0e, FOLHA = 0x2f8f3a, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tinta = (a = 1, cheio = 0) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false,
  uniforms: { a: { value: a }, t: { value: 0 }, corre: { value: 0 }, cheio: { value: cheio }, c: { value: new THREE.Color(CLARO) }, m: { value: new THREE.Color(PALHA) }, f: { value: new THREE.Color(FUNDA) } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // pincelada: fios claros que correm ao longo da fita, ponta fina e borda que se desfaz
  fragmentShader: `varying vec2 u;uniform float a,t,corre,cheio;uniform vec3 c,m,f;
    float fio(float y,float s){float k=floor(y*s);float r=fract(sin(k*91.7)*437.5);return .5+.5*sin((u.x*(3.+r*4.)-t*(6.+r*5.)*corre+r)*6.283);}
    void main(){float p=mix(pow(sin(clamp(u.x,0.,1.)*3.1416),.6),smoothstep(0.,.35,u.x),cheio),e=abs(u.y-.5)*2.;if(e>p)discard;float r=e/max(p,.01),s=fio(u.y,7.)*.6+fio(u.y,15.)*.4;
      vec3 k=mix(mix(c,m,smoothstep(.1,.75,s*.6+r*.5)),f,smoothstep(.62,.9,r)*.85);gl_FragColor=vec4(k,a*(.72+.28*s)*(1.-smoothstep(.93,1.,r)*.6));
    #include <colorspace_fragment>
    }` });
function malhaFita(pontos) {      // pontos: [borda de fora, borda de dentro] em cada passo
  const p = [], u = [], ix = [], n = pontos.length - 1; pontos.forEach(([a, b], i) => { p.push(...a, ...b); u.push(i / n, 0, i / n, 1); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
const espira = (r0, r1, y0, y1, voltas, larg, fase = 0, n = 72) => malhaFita(Array.from({ length: n + 1 }, (_, i) => { const k = i / n, a = fase + k * voltas * 6.283, r = r0 + (r1 - r0) * k, y = y0 + (y1 - y0) * k, w = larg / 2; return [[Math.cos(a) * (r + w * .25), y + w, Math.sin(a) * (r + w * .25)], [Math.cos(a) * (r - w * .25), y - w, Math.sin(a) * (r - w * .25)]]; }));
const lua = (r, larg, ang) => malhaFita(Array.from({ length: 41 }, (_, i) => { const k = i / 40, a = (k - .5) * ang, w = larg * Math.sin(k * 3.1416); return [[Math.cos(a) * r - r, Math.sin(a) * r, 0], [Math.cos(a) * (r - w) - r, Math.sin(a) * r * .94, 0]]; }));
// quanto do efeito aparece: entra rápido e sai devagar
const vida = (k, e = .15, s = .45) => Math.min(1, k / e) * Math.min(1, (1 - k) / s);

export class Vento {
  constructor(cena, efeitos, sorte = Math.random) {
    this.cena = cena; this.ef = efeitos; this.sorte = sorte; this.vivos = []; this.rastros = {}; this.t = 0; this.tremor = 0;
    this.geo = { lua: lua(.62, .30, 2.3), lua2: lua(.50, .16, 2.0), sobe: [0, 1, 2, 3].map(i => espira(.30 + i * .05, .62 + i * .06, 0, .52, .62, .20, i * 1.7)), broca: [0, 2.1, 4.2].map(f => espira(.06, .44, 0, 1.7, 1.15, .2, f)), cone: [0, 2.1, 4.2].map(f => espira(.16, .56, 0, 1.0, 1.3, .15, f)), pilar: [0, .9, 1.8, 2.7, 3.6, 4.5, 5.4].map((f, i) => espira(.35 + (i % 3) * .1, 1.55 + (i % 2) * .35, (i % 4) * .22, 2.9 + (i % 3) * .35, 1.5, .26, f, 110)), reta: malhaFita(Array.from({ length: 25 }, (_, i) => { const k = i / 24; return [[k - .5, .5 + Math.sin(k * 5) * .5, 0], [k - .5, -.5 + Math.sin(k * 5) * .5, 0]]; })), anel: espira(1, 1, 0, 0, 1, .28, 0) };
  }
  limpa() { this.vivos.forEach(e => this.cena.remove(e.g)); this.vivos = []; for (const r of Object.values(this.rastros)) this.cena.remove(r.m); this.rastros = {}; this.tremor = 0; this.tufao = null; }
  poe(geos, dur, passo, a = 1) { const g = new THREE.Group(); geos.forEach(x => { const m = new THREE.Mesh(x, tinta(a)); m.material.uniforms.corre.value = 1; m.renderOrder = 4; m.frustumCulled = false; g.add(m); }); this.cena.add(g); const e = { g, dur, t: 0, passo, a }; this.vivos.push(e); return e; }
  folhas(n, x, y, z, vx, vy, esp = .4) { const s = this.sorte; for (let i = 0; i < n; i++) this.ef.gota(x + (s() - .5) * esp, y + (s() - .5) * esp, z + (s() - .5) * esp, vx * (.5 + s()), vy * (.3 + s()), (s() - .5) * 1.5, .035 + s() * .02, s() < .6 ? FOLHA : PALHA, .45 + s() * .35, 1.5, true); }
  po(n, x, z, f) { const s = this.sorte; for (let i = 0; i < n; i++) { const a = s() * 6.28; this.ef.gota(x + Math.cos(a) * .15, .05, z + Math.sin(a) * .15, Math.cos(a) * f * (.5 + s()), .4 + s() * .8, Math.sin(a) * f * (.5 + s()), .03 + s() * .04, 0xd9b27a, .4, 1.5); } }

  // Rastro: a fita que fica no ar por onde a mão ou o pé passou. Chamar todo quadro com o ponto e o lado de dentro.
  rastro(nome, fora, dentro, dura = .16) {
    let r = this.rastros[nome]; if (!r) { const m = new THREE.Mesh(new THREE.BufferGeometry(), tinta(.9, 1)); m.frustumCulled = false; m.renderOrder = 4; this.cena.add(m); r = this.rastros[nome] = { m, l: [] }; }
    r.dura = dura; r.l.push({ a: fora.clone(), b: dentro.clone(), t: this.t }); r.novo = true;
  }
  // Sopro Cortante: meia-lua de vento que sai da mão, voa pouco e se desfaz
  lamina(p, lado, dist = .95) {
    const e = this.poe([this.geo.lua, this.geo.lua2], .30, (e, k) => { const c = 1 - (1 - k) ** 2; e.g.position.set(p.x + lado * (.1 + dist * c), p.y, p.z + .05); const s = .75 + .65 * c; e.g.scale.set(lado * s * (1 + .3 * k), s, s); e.g.children[1].position.x = -.22 - k * .25; }); e.g.rotation.z = lado * .28; e.g.rotation.y = -.25 * lado; this.folhas(5, p.x, p.y, p.z, lado * 3, .6);
  }
  // Rasteira: o vento sobe em espiral na frente do pé, arco por cima de arco
  espiral(x, z = 0, dur = .55, alt = 1.7) {
    this.poe(this.geo.sobe, dur, (e, k) => { e.g.position.set(x, .06, z); e.g.children.forEach((m, i) => { const q = Math.min(1, Math.max(0, k * 1.55 - i * .13)), c = 1 - (1 - q) ** 2; m.position.y = c * alt * (.25 + i * .25); m.rotation.y = -(this.t * 15 + i); m.scale.set(.6 + c * .7, .8, .6 + c * .7); m.material.uniforms.a.value = q > 0 ? vida(q, .12, .5) : 0; }); if (this.sorte() < .6) this.folhas(1, x, .2 + k * 1.5, z, (this.sorte() - .5) * 2, 3, .9); }); this.po(12, x, z, 1.6);
  }
  // Pé de Vento: broca de vento na ponta do pé. Chamar todo quadro: p = pé, d = para onde a perna aponta
  broca(p, d, f = 1) {
    let e = this.vivos.find(e => e.broca); if (!e) { e = this.poe(this.geo.cone, .12, () => { }); e.broca = true; e.f = 0; } e.t = 0; e.f = Math.min(1, e.f + .12); e.g.position.copy(p).addScaledVector(d, .22); e.g.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().negate()); e.g.scale.setScalar((.6 + .5 * e.f) * f); e.g.children.forEach((m, i) => { m.rotation.y = this.t * (24 + i * 2); m.material.uniforms.a.value = .85 * e.f; });
    e.passo = (e, k) => { if (k > .2) e.g.children.forEach(m => m.material.uniforms.a.value = .85 * (1 - k)); }; if (this.sorte() < .5) this.folhas(1, p.x, p.y + .3, p.z, -d.x * 3, 2, .6);
  }
  onda(x, y, z, r = 1, dur = .35, deitado = true) { const e = this.poe([this.geo.anel, this.geo.anel], dur, (e, k) => { const c = 1 - (1 - k) ** 3; e.g.children.forEach((m, i) => { m.scale.set((.2 + c * r) * (1 - i * .25), 1 - k * .6, (.2 + c * r) * (1 - i * .25)); m.rotation.y = -this.t * 9 + i * 2; m.material.uniforms.a.value = 1 - k; }); }); e.g.position.set(x, y, z); if (!deitado) e.g.rotation.set(0, .75, Math.PI / 2); }
  // Rajada: cone de vento que atravessa a arena, com fios retos em volta
  rajada(p, lado, ate) {
    const vel = 8.7, e = this.poe([...this.geo.broca, ...Array(5).fill(this.geo.reta)], ate / vel, (e, k) => { e.g.position.set(p.x + lado * (.2 + vel * e.t), p.y, p.z); const s = Math.min(1, .5 + e.t * 5); e.g.children.forEach((m, i) => { if (i < 3) { m.rotation.set(0, 0, lado * Math.PI / 2); m.rotateY(this.t * (24 + i * 3)); m.position.x = lado * .45; m.scale.setScalar(1.1 * s); } else { const a = i * 1.9 + this.t * 6; m.position.set(-lado * (.55 + (i % 3) * .3), Math.sin(a) * .34, Math.cos(a) * .34); m.scale.set(1.3 + (i % 2) * .5, .07, 1); } }); if (this.sorte() < .7) this.folhas(1, e.g.position.x - lado * .3, p.y, p.z, lado * 4, .5, .6); });
    this.onda(p.x + lado * .15, p.y, p.z, .5, .3, false); return e;
  }
  estoura(x, y, z = 0) { this.onda(x, y, z, .9, .3, false); this.folhas(12, x, y, z, 2.5, 2.5, .5); this.folhas(8, x, y, z, -2.5, 2, .5); }
  // Vento Catastrófico: pilar que cresce e fios de vento que cruzam a tela inteira
  vendaval(xf, dur, larg = 1) {
    const pilar = this.poe(this.geo.pilar, dur, (e, k) => { const s = vida(k, .18, .16); e.g.position.set(xf(e.t), 0, 0); e.g.scale.set(s * larg, .35 + .65 * s, s * larg); e.g.children.forEach((m, i) => { m.rotation.y = -this.t * (11 - i * .7) + i; m.material.uniforms.a.value = .8 * s; }); const x = e.g.position.x, r = this.sorte;
      for (let i = 0; i < 2; i++) { const a = r() * 6.28, d = .5 + r() * 1.2; this.ef.gota(x + Math.cos(a) * d, .1 + r() * 2.8, Math.sin(a) * d, -Math.sin(a) * 6, 1.5 + r() * 2, Math.cos(a) * 6, .045, r() < .6 ? FOLHA : PALHA, .5, 0, true); } if (r() < .7) this.po(2, x, 0, 3); this.tremor = Math.max(this.tremor, .05 * s); }, .8);
    for (let i = 0; i < 26; i++) { const y = .25 + this.sorte() * 3.1, z = -2.4 + this.sorte() * 3.2, l = this.sorte() < .75 ? 1 : -1, at = this.sorte() * (dur - .45), c = 1.4 + this.sorte() * 1.8; const e = this.poe([this.geo.reta], dur, (e, k) => { const q = (e.t - at) / .5; e.g.visible = q > 0 && q < 1; e.g.position.set(l * (-5.5 + 11 * q), y + Math.sin(q * 6 + i) * .12, z); e.g.scale.set(c, .06 + (i % 3) * .035, 1); e.g.children[0].material.uniforms.a.value = .75 * Math.sin(Math.max(0, Math.min(1, q)) * 3.14); }); e.g.visible = false; }
    return pilar;
  }
  // ---------- ligação com a luta ----------
  // Rajada como projétil: quem move é a regra; aqui só se desenha em volta do ponto que ela manda
  projetil(s) {
    const g = new THREE.Group(), geos = [...this.geo.broca, ...Array(5).fill(this.geo.reta)]; geos.forEach(x => { const m = new THREE.Mesh(x, tinta(1)); m.material.uniforms.corre.value = 1; m.renderOrder = 4; m.frustumCulled = false; g.add(m); });
    return { g, passo: (e, p) => { const k = Math.min(1, .5 + p.idade / 12); g.children.forEach((m, i) => { m.material.uniforms.t.value = this.t;
      if (i < 3) { m.rotation.set(0, 0, s * Math.PI / 2); m.rotateY(this.t * (24 + i * 3)); m.position.x = -s * .5; m.scale.setScalar(1.1 * k); } else { const a = i * 1.9 + this.t * 6; m.position.set(-s * (.95 + (i % 3) * .3), Math.sin(a) * .34, Math.cos(a) * .34); m.scale.set(1.3 + (i % 2) * .5, .07, 1); } });
      if (this.sorte() < .5) this.folhas(1, g.position.x - s * .3, g.position.y, 0, s * 4, .5, .6); } };
  }
  // Chamado a cada quadro com o Saci já na pose: vê em que quadro do golpe ele está e solta o vento na hora certa
  saci(m, c, rival) {
    const n = c.golpe ? c.nomeGolpe : '', u = m.vento ??= { q: 0, id: '' }, id = n + c.conta, L = c.lado, q = c.q; if (id !== u.id) { u.id = id; u.q = 0; }
    const antes = u.q, passou = k => antes < k && q >= k, P = o => m.nome[o].getWorldPosition(V()), mao = (l, k) => { const a = P('middle_03_' + l), b = P('hand_' + l); return [a, b.clone().lerp(a, k)]; }; u.q = q;
    if (this.tufao && n !== 'forte') { this.tufao.dur = Math.min(this.tufao.dur, this.tufao.t + .2); this.tufao = null; }   // apanhou no meio: o vento morre junto
    if (c.escondido) return;
    if (n === 'soco') { if (q >= 3 && q < 12) this.rastro('mao', ...mao('l', -.6), .13); if (passou(5)) this.lamina(P('hand_l').add(V(L * .05, .05, .1)), L, .8); }
    else if (n === 'chute') { const pe = P('foot_l'), b = P('ball_l'); if (q >= 5 && q < 18) this.rastro('pe', b.clone().add(b.clone().sub(pe).multiplyScalar(.9)), pe.clone().lerp(P('calf_l'), .35), .17); if (passou(10)) this.espiral(b.x + L * .12, .05, .55, 1.5); }
    // os elos dos combos: os mesmos efeitos do vídeo aprovado
    else if (/^(soco|chute)[23]$/.test(n)) {
      const pe = P('foot_l'), b = P('ball_l'), rpe = k => this.rastro('pe' + n, b.clone().add(b.clone().sub(pe).multiplyScalar(k)), pe.clone().lerp(P('calf_l'), .06), .11);
      if (n === 'soco2') { if (q > 4 && q < 17) rpe(.9); if (passou(3)) { this.onda(c.x, .1, 0, 1.1, .35); this.po(12, c.x, 0, 1.8); } }
      else if (n === 'soco3') { if (q > 4 && q < 12) this.rastro('punho', ...mao('r', -.7), .13); if (passou(3)) this.onda(c.x, .2, 0, .9, .3); if (passou(10)) this.rajada(P('hand_r').add(V(L * .5, 0, 0)), L, .9); }
      else if (n === 'chute2') { if (q > 5 && q < 18) rpe(.9); if (passou(3)) { this.onda(c.x, .08, 0, 1.2, .35); this.po(10, c.x, 0, 1.8); } }
      else { if (q > 8 && q < 22) rpe(1); if (passou(7)) { this.onda(c.x, .06, 0, 1.5, .4); this.po(18, c.x, 0, 2.4); } if (passou(12)) this.espiral(c.x + L * 1.2, -.25, .7, 2.3); if (passou(33)) { this.onda(c.x, .06, 0, 1, .3); this.po(10, c.x, 0, 1.6); } }
    }
    else if (n === 'voadora') { if (q >= 6) { const b = P('foot_l'); this.broca(b, b.clone().sub(P('calf_l')).normalize(), 1.05); } u.ar = true; }
    else if (n === 'especial1' || n === 'sumico') { const a = n === 'sumico' ? 26 : 12; if (q >= a && q < 40) { for (const l of 'lr') this.rastro('g' + l, ...mao(l, -1.4), .14); if (this.sorte() < .6) this.folhas(2, c.x, c.y + 1.2, 0, (this.sorte() - .5) * 6, 1.6, 1.2); if (q % 5 === 0 && antes !== q) this.po(6, c.x, 0, 1.8); } if (passou(a + 1)) this.onda(c.x, .5, 0, 1.25, .45); if (passou(a + 9)) this.onda(c.x, 1.15, 0, 1.3, .4); }
    else if (n === 'especial2') { if (passou(14)) { const p = P('hand_l').lerp(P('hand_r'), .5); this.onda(p.x + L * .15, p.y, p.z, .5, .3, false); } }
    else if (n === 'forte' && q >= 35 && q < 80) for (const l of 'lr') this.rastro('f' + l, ...mao(l, -.8), .16);
    if (u.ar && n !== 'voadora') { u.ar = false; if (c.y <= .05) { this.onda(c.x, .08, 0, 1.3, .35); this.po(14, c.x, 0, 2.2); } }
  }
  // um desenho de vento fica guardado: assim a tinta já está pronta quando o primeiro golpe sair
  ensaia() { this.guardado = this.projetil(1); this.guardado.g.position.set(0, 1, 0); this.cena.add(this.guardado.g); }
  fimDoEnsaio() { this.cena.remove(this.guardado.g); }
  passo(dt) {
    this.t += dt; for (const e of this.vivos) { e.t += dt; e.g.children.forEach(m => { m.material.uniforms.t.value = this.t; m.material.uniforms.a.value = e.a; }); const k = Math.min(1, e.t / e.dur); if (!e.broca) e.g.children.forEach(m => m.material.uniforms.a.value = e.a * vida(k)); e.passo(e, k); }
    this.vivos = this.vivos.filter(e => e.t < e.dur || (this.cena.remove(e.g), e.g.children.forEach(m => m.material.dispose()), false));
    for (const [n, r] of Object.entries(this.rastros)) { r.l = r.l.filter(q => this.t - q.t < r.dura); r.m.visible = r.l.length > 2; if (r.m.visible) { // curva suave entre os pontos gravados
        const A = new THREE.CatmullRomCurve3(r.l.map(q => q.a)), B = new THREE.CatmullRomCurve3(r.l.map(q => q.b)), N = Math.min(48, r.l.length * 4); r.m.geometry.dispose(); r.m.geometry = malhaFita(Array.from({ length: N + 1 }, (_, i) => [A.getPoint(i / N).toArray(), B.getPoint(i / N).toArray()])); r.m.material.uniforms.t.value = this.t; } }
  }
}
