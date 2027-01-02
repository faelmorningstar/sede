// PALCO: cenário, luz, câmera lateral e contorno dos personagens.
// Ele só LÊ o que as regras decidiram; nunca muda vida, dano ou posição.
import * as THREE from 'three';
import { Calma } from './calma.js';
import { Efeitos } from './efeitos.js';
import { Serpente } from './serpente.js';
import { Magma } from './magma.js';
import PEDRAS from './pedras.js';
import { Cenario } from './cenarios.js';
import { Elecutrica } from './raios.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Vento } from './vento.js';
import { FICHAS } from '../luta/regras.js';
const PAPEL = 0xefe0c0, TINTA = 0x1a1512, ABERTURA = 32, TAN = Math.tan(ABERTURA / 2 * Math.PI / 180);
// Lutadores grandes: sombra maior e câmera mais longe (em metros), conforme o golpe
const CABECA = { boitata: .55, mula: .8, elecutror: .5 };   // quanto o desenho passa do osso da cabeça (chama, chifre de fogo, auréola)
const GRANDES = { boitata: { sombra: 2.3, camera: 1.25, menu: .7, golpe: { especial2: 2.3, forte: 1.8, voadora: 1.5 }, vitoria: [8, 3.4], estrela: .8 }, mula: { sombra: 1.7, camera: 1.1, menu: .5, golpe: { especial2: 1.7, forte: 2.4, especial1: 1.3 }, vitoria: [7.6, 3.2], estrela: .7 }, elecutror: { sombra: 1.25, camera: .75, menu: .45, golpe: { forte: 2.2, especial3: 1.3, voadora: 1.3 }, vitoria: [7, 3], estrela: .5 } };

// Linha em volta dos personagens: desligada por decisão do Rafael (2026-12-27). Trocar para true traz as duas linhas de volta.
const CONTORNO = false;
export class Palco {
  constructor(tela) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); this.r.autoClear = false; this.r.info.autoReset = false;
    this.nitidez = Math.min(devicePixelRatio, 1.5); this.escala = 1; this.medidas = []; this.r.setPixelRatio(this.nitidez); this.r.setClearColor(PAPEL);
    this.cena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(ABERTURA, 1, .3, 60); this.fogo = new Serpente(this.cena); this.efeitos = new Efeitos(this.cena, this.fogo); this.vento = this.efeitos.vento = new Vento(this.cena, this.efeitos);
    this.r.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .02)];   // o que está debaixo da terra não aparece, nem no contorno
    this.cenario3d = new Cenario(this.cena, this.r); this.fundo = new THREE.Color(PAPEL); this.corSombra = { cor: { value: new THREE.Color(TINTA) }, forca: { value: 1 } };
    const ceu = new THREE.HemisphereLight(0xfff4dd, 0xb98c5a, 1.7); this.cena.add(ceu);
    const chave = new THREE.DirectionalLight(0xffffff, 2.6); chave.position.set(-3, 5, 6); const contra = new THREE.DirectionalLight(0xffe2b0, 1.8); contra.position.set(3, 4, -5); this.cena.add(chave, contra); this.luzes = { ceu, chave, contra };
    this.tremor = 0; this.foco = null; this.cx = 0; this.dist = 6.2; this.altura = 0; this.v = new THREE.Vector3(); this.bonecos = []; this.gorro = null;
    this.criaContorno(); new ResizeObserver(() => this.tamanho()).observe(tela); this.tamanho();
  }
  // A Mula empresta a pintura das pedras do lombo para as pedras que ela chuta
  ligaMula(boneco) { let mat; boneco.modelo.traverse(o => { if (o.material?.name === 'Mula_Pedra') mat = o.material; }); this.magma = this.efeitos.magma = new Magma(this.cena, PEDRAS, mat); this.tamanho(); }
  // A chefe só é baixada quando alguém a escolhe. Aqui ela ganha os raios, e as tintas deles são preparadas fora da luta
  ligaElecutror(boneco) {
    const amb = new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), .04).texture; this.raios = new Elecutrica(this.cena, this.efeitos, boneco, amb); this.tamanho();
    this.cena.add(boneco.grupo); this.raios.ensaia(); this.cam.position.set(0, 1.4, 9); this.cam.lookAt(0, 1.2, 0); this.desenha(); this.raios.fimDoEnsaio(); this.raios.mostra(false); this.cena.remove(boneco.grupo); this.medidas = [];
  }
  // Troca o lugar da luta. A luz dos lutadores muda junto, para eles parecerem estar lá e não colados por cima.
  async cenario(nome) {
    if (!await this.cenario3d.mostra(nome)) return; const f = this.cenario3d.ficha, { ceu, chave, contra } = this.luzes;
    ceu.color.set(f.ceu[0]); ceu.groundColor.set(f.ceu[1]); chave.color.set(f.chave[0]); contra.color.set(f.contra[0]); this.corSombra.cor.value.set(f.sombra[0]); this.corSombra.forca.value = f.sombra[1]; this.noite = null;   // null obriga a refazer a conta da noite
  }
  // Contorno duplo do guia visual: tinta por dentro, filete de papel por fora.
  // Por quê assim: desenha a silhueta como um carimbo e a engorda, em vez de riscar cada pérola.
  criaContorno() {
    this.carimbo = new THREE.WebGLRenderTarget(4, 4); this.branco = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.contorno = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, blending: THREE.CustomBlending, uniforms: { mapa: { value: this.carimbo.texture }, passo: { value: new THREE.Vector2() }, papel: { value: new THREE.Color(PAPEL) }, tinta: { value: new THREE.Color(TINTA) } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D mapa;uniform vec2 passo;uniform vec3 papel,tinta;
        float anel(float r){float m=texture2D(mapa,u).r;for(int i=0;i<16;i++){float a=float(i)*.3927;vec2 d=vec2(cos(a),sin(a))*r*passo;m=max(m,texture2D(mapa,u+d).r);m=max(m,texture2D(mapa,u+d*.55).r);}return m;}
        void main(){float f=anel(8.);if(f<.02)discard;gl_FragColor=vec4(mix(papel,tinta,smoothstep(.3,.7,anel(4.))),smoothstep(.2,.7,f));
        #include <colorspace_fragment>
        }` }));
    this.contorno.frustumCulled = false; this.contorno.renderOrder = -5; this.cena.add(this.contorno);
  }
  tamanho() {
    const c = this.r.domElement, w = c.clientWidth || 2, h = c.clientHeight || 2; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.fogo.altura(h * this.r.getPixelRatio()); this.magma?.altura(h * this.r.getPixelRatio()); this.raios?.altura(h * this.r.getPixelRatio()); const k = this.r.getPixelRatio() * .75; this.carimbo.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0)); this.contorno.material.uniforms.passo.value.set(h / w / 1080, 1 / 1080);
  }
  poeBonecos(lista) {                                          // lista na ordem dos jogadores
    this.bonecos.forEach(b => this.cena.remove(b.grupo)); this.sombras?.forEach(s => this.cena.remove(s)); this.bonecos = lista;
    this.sombras = lista.map(b => { this.cena.add(b.grupo); b.grupo.rotation.y = 0; b.rotY = null; const s = new THREE.Mesh(new THREE.CircleGeometry(.5, 28), this.materialSombra()); s.rotation.x = -Math.PI / 2; s.renderOrder = -8; this.cena.add(s); return s; });
    this.estrelas?.forEach(s => this.cena.remove(s)); this.estrelas = lista.map(() => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.055), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8a3fd1 : 0xffb81f })); m.position.set(Math.cos(i * 1.571) * .27, 0, Math.sin(i * 1.571) * .27); g.add(m); } this.cena.add(g); return g; });
    this.efeitos.limpa(); this.fogo.limpa(); this.gorro = null; if (this.magma) { this.magma.limpa(); this.magma.passo(1 / 60); this.magma.noite = 0; } this.temMula = lista.some(b => b.quem === 'mula'); this.temSaci = lista.some(b => b.quem === 'saci'); this.temBoitata = lista.some(b => b.quem === 'boitata');
    this.temChefe = !!this.raios && lista.some(b => b.quem === 'elecutror'); if (this.raios) { this.raios.limpa(); this.raios.passo(1 / 60); this.raios.mostra(this.temChefe); }
  }
  // Sombra no chão: mancha de tinta cheia no cordel, mancha macia e meio transparente nos outros lugares
  materialSombra() {
    return this.matSombra ??= new THREE.ShaderMaterial({ uniforms: this.corSombra, depthWrite: false, blending: THREE.CustomBlending, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform vec3 cor;uniform float forca;void main(){float r=length(u);gl_FragColor=vec4(cor,forca>.99?1.:forca*smoothstep(1.,.35,r));
        #include <colorspace_fragment>
        }` });
  }
  // Prepara todos os desenhos ainda na tela de carregar (ver efeitos.ensaia)
  ensaia() { this.efeitos.ensaia(); this.fogo.ensaia(); this.magma.ensaia(); this.estrelas.forEach(e => e.visible = true); this.cam.position.set(0, 1.4, 9); this.cam.lookAt(0, 1.2, 0); this.desenha(); this.efeitos.fimDoEnsaio(); this.fogo.fimDoEnsaio(); this.magma.fimDoEnsaio(); this.medidas = []; this.escala = 1; }
  // Se o computador não acompanha, baixa um pouco a nitidez em vez de deixar a luta engasgar.
  // Como diminuir a resolução de um vídeo quando a internet está lenta.
  regulaQualidade(dt) {
    const m = this.medidas; if (dt > 0 && dt < .1) m.push(dt); if (m.length < 50) return;
    const media = [...m].sort((a, b) => a - b)[m.length >> 1]; m.length = 0; this.fps = Math.round(1 / media);
    if (this.testando) { if (media > this.antesDe * .92 && ++this.semGanho >= 2) { this.escala = Math.min(1, this.escala / .8 / .8); this.desistiu = true; this.aplicaEscala(); } else if (media <= this.antesDe * .92) this.semGanho = 0; this.testando = false; }
    if (!this.desistiu && media > 1 / 52 && this.escala > .45) { this.antesDe = media; this.semGanho ??= 0; this.testando = true; this.escala *= .8; this.aplicaEscala(); }
  }
  aplicaEscala() { this.r.setPixelRatio(this.nitidez * this.escala); this.tamanho(); }
  resumo() { return this.fps ? `Desempenho: ${this.fps} quadros por segundo, nitidez em ${Math.round(this.escala * 100)}%.` : ''; }
  acontece(l, e) {                                             // transforma cada evento das regras em efeito
    const f = this.efeitos, a = l.lutadores[e.i], b = this.bonecos[e.i];
    // empurrões nas molas do corpo: quem apanha dobra, quem cai amassa, quem pula estica
    if (e.tipo === 'acertou') { const r = l.lutadores[1 - e.i]; this.bonecos[1 - e.i].empurrao(-(Math.sign(r.x - a.x) || 1) * Math.min(5, 1.6 + e.forca * .22), -.5); } else if (e.tipo === 'chao') b.empurrao(0, -1.5); else if (e.tipo === 'pulo') b.empurrao(0, .9); else if (e.tipo === 'defendeu') this.bonecos[1 - e.i].empurrao(a.lado * -1, -.3);
    if (a?.quem === 'boitata') { if (e.tipo === 'acertou') this.fogo.acerta(e, a.nomeGolpe); if (e.tipo === 'terra') this.tremor = Math.max(this.tremor, .05); if (e.tipo === 'soltou' && e.tipo2 === 'ciclone') this.tremor = .07; }
    if (a?.quem === 'iara' && e.tipo === 'golpe') f.golpeIara(e.nome, a, b);
    if (a?.quem === 'mula') { if (e.tipo === 'acertou') this.magma.explode({ x: e.x, y: Math.max(.5, e.y), z: .2 }, Math.min(1.6, .3 + e.forca * .07)); if (e.tipo === 'ceu' && e.entra) this.caiEm = e.i; if (e.tipo === 'soltou' && e.tipo2 === 'roda') (this.magma.apagaveis ??= {}).roda = [this.magma.roda(e.x, 0, 6.6, 1, 2), this.magma.roda(e.x, 0, 5.2, .95, 1.4, .22)]; }
    if (a?.quem === 'elecutror' && e.tipo === 'vendaval') return;   // a tempestade dela é desenhada em raios.js, não é vento
    if (e.tipo === 'acertou') { f.impacto(e.x, e.y, e.forca); this.tremor = Math.max(this.tremor, e.forca > 20 ? .16 : e.forca >= 10 ? .06 : .025); }
    else if (e.tipo === 'defendeu') f.defesa(e.x, e.y);
    else if (e.tipo === 'chao' || e.tipo === 'arrancada') f.poeira(a.x);
    else if (e.tipo === 'soltou') { if (e.tipo2 === 'agua') f.chicote(b.posicaoOsso('cabeca', this.v), a.lado); if (e.tipo2 === 'onda') this.tremor = .08; }
    else if (e.tipo === 'canto') f.canto(b.posicaoOsso('cabeca', new THREE.Vector3()), e.raio);
    else if (e.tipo === 'vendaval') { this.vento.tufao = this.vento.vendaval(() => a.x + a.lado * .9, e.dur / 60 + .15); this.vento.onda(a.x, .1, 0, 2.4, .5); this.tremor = .12; }
    else if (e.tipo === 'sumiu' || e.tipo === 'reapareceu') { f.sumico(a.x); this.vento.onda(a.x, .9, 0, .9, .3); this.vento.folhas(14, a.x, 1.2, 0, 0, 3, 1); }
    else if (e.tipo === 'estourou') e.anulado ? f.apaga(e.x, e.y, e.tipo2) : f.estoura(e.x, e.y, e.tipo2);
    else if (e.tipo === 'anulou') { f.choque(e.x, e.y); this.tremor = Math.max(this.tremor, .04); }
    else if (e.tipo === 'forteComeca') this.foco = { i: e.i, t: .4 };
    else if (e.tipo === 'gorro') { const p = b.nome.gorro.getWorldPosition(new THREE.Vector3()); this.gorro = { p, v: new THREE.Vector3(-a.lado * 1.6, 3.4, .5), giro: 0, i: e.i }; }
  }
  atualiza(l, dt, { menu = false, rodape = 0, lados = 0, topo = 0, perto = null, alfa = 1 } = {}) {
    // A luta anda em 60 passos por segundo, mas a tela pode mostrar 75, 120 ou 144. Aqui se desenha
    // o ponto intermediário entre o passo anterior e o atual, como os quadros do meio num desenho animado.
    const meio = (antes, agora) => antes === undefined || Math.abs(agora - antes) > .5 ? agora : antes + (agora - antes) * alfa;
    const vistos = l.lutadores.map(c => Object.assign(Object.create(c), { x: meio(c.ax, c.x), y: meio(c.ay, c.y) })), [a, b] = vistos, congelado = l.pausa > 0;
    vistos.forEach((c, i) => {
      const m = this.bonecos[i];
      if (c.quem === 'boitata' && c.golpe) { const r = vistos[1 - i], largo = (FICHAS[r.quem].raio || .375) - .375, d = Math.abs(r.x - c.x), ate = c.golpe.alcance + .28; c.chegaEm = d <= ate + largo ? Math.min(ate + largo, d - largo * .7 + (c.nomeGolpe === 'soco2' ? .6 : .25)) : ate - .1; }   // até onde a cabeça deve ir
      m.atualiza(c, dt, congelado, congelado ? 1 : alfa);
      const deFrente = c.quem === 'elecutror' && ['forte', 'vitoria'].includes(c.anim), alvo = c.lado * (menu ? .75 : deFrente ? .15 : c.quem === 'elecutror' ? .95 : 1.12); m.rotY = m.rotY === null ? alvo : m.rotY + (alvo - m.rotY) * Math.min(1, dt * (c.quem === 'elecutror' ? 7 : 14));   // ela vira para a câmera quando abre os braços
      m.grupo.rotation.y = m.rotY; m.grupo.position.set(c.x + (congelado && c.estado === 'dano' ? Math.sin(l.pausa * 2.6) * .025 : 0), c.y + (c.quem === 'saci' && c.nomeGolpe === 'chute3' ? .55 * Math.sin(Math.PI * Math.min(1, Math.max(0, (c.q / 60 - .12) / .42))) : 0), i * .02);   // no Chute ao Céu o corpo sobe junto com o pé
      m.grupo.visible = !c.escondido; m.grupo.updateMatrixWorld(true);
      if (dt > 0) { const u = m.ultimo, k = 1 - Math.exp(-dt * 30), salto = !u || Math.abs(c.x - u.x) > .5; m.vx = (m.vx || 0) + ((salto ? 0 : (c.x - u.x) / dt) - (m.vx || 0)) * k; m.vy = (m.vy || 0) + ((salto ? 0 : (c.y - u.y) / dt) - (m.vy || 0)) * k; m.ultimo = { x: c.x, y: c.y }; m.vida(c, m.vx, m.vy, congelado ? dt * .35 : dt); m.grupo.updateMatrixWorld(true); }
      const s = this.sombras[i], k = 1 - Math.min(.5, c.y * .3); const G = GRANDES[c.quem], largo = G?.sombra || 1; if (c.quem === 'boitata') this.fogo.corpo(m, c, vistos[1 - i], congelado ? 0 : dt);
      if (c.quem === 'mula') { m.regra = l.lutadores[i]; this.magma.corpo(m, c, vistos[1 - i], congelado ? 0 : dt); if (this.caiEm === i && c.q > 38 && c.sob) { this.caiEm = null; this.magma.sombra(c.x, 0, 26 / 60, 1.25); } }
      if (c.quem === 'iara') { this.efeitos.corpoIara(m, c, vistos[1 - i], congelado ? 0 : dt); this.tremor = Math.max(this.tremor, this.efeitos.treme || 0); this.efeitos.treme = 0; }
      if (this.temChefe && c.quem === 'elecutror') this.raios.corpo(m, c, vistos[1 - i], congelado ? 0 : dt);
      s.visible = !c.escondido && !c.sob && !(c.quem === 'boitata' && (c.nomeGolpe === 'especial2' || (c.nomeGolpe === 'voadora' && c.y <= 0))); s.position.set(c.x, .006 + i * .002, 0); s.scale.set(largo * (c.anim === 'queda' && c.y < .1 ? 1.5 : 1) * k, largo * k * .7, 1);
      if (c.quem === 'saci' && !congelado && dt > 0) this.vento.saci(m, c, vistos[1 - i]);
      const e = this.estrelas[i]; e.visible = c.estado === 'atordoado'; if (e.visible) { m.posicaoOsso('cabeca', e.position); e.position.y += G?.estrela || .36; e.rotation.y += dt * 6; }
      if (this.gorro?.i === i && m.nome.gorro) this.voaGorro(m, c, congelado ? 0 : dt);
    });
    this.efeitos.projeteis(l.projeteis.map(p => ({ ...p, x: meio(p.ax, p.x) }))); this.efeitos.passo(congelado ? dt * .25 : dt); this.fogo.passo(congelado ? dt * .25 : dt); this.tremor = Math.max(this.tremor, this.fogo.tremor); this.fogo.tremor = 0;
    if (this.temSaci) { this.vento.passo(congelado ? dt * .25 : dt); this.tremor = Math.max(this.tremor, this.vento.tremor); this.vento.tremor = 0; }
    if (this.temMula) { this.magma.passo(congelado ? dt * .25 : dt); this.tremor = Math.max(this.tremor, this.magma.tremor); this.magma.tremor = 0; }
    if (this.temChefe) { this.raios.passo(congelado ? dt * .25 : dt); this.tremor = Math.max(this.tremor, this.raios.tremor); this.raios.tremor = 0; }
    // Noite de Quinta e golpes da Elecutror: escurece só o cenário, para a chama ser a luz da cena
    const noite = Math.max(this.temMula ? this.magma.noite : 0, this.temBoitata ? this.fogo.noite : 0, this.temChefe ? this.raios.noite : 0); if (noite !== this.noite) { this.noite = noite; const f = this.cenario3d.ficha; for (const n of ['chave', 'contra']) this.luzes[n].intensity = f[n][1] * (1 - .35 * noite); this.luzes.ceu.intensity = f.ceu[2] * (1 - .35 * noite); const N = f.noite; this.fundo.set(f.fundo); this.fundo.setRGB(this.fundo.r * (1 + (N[0] ** 2.2 - 1) * noite), this.fundo.g * (1 + (N[1] ** 2.2 - 1) * noite), this.fundo.b * (1 + (N[2] ** 2.2 - 1) * noite)); }
    // câmera: segue o meio dos dois e se afasta quando eles se separam, como um cinegrafista de futebol
    const sep = Math.abs(a.x - b.x), asp = this.cam.aspect * (1 - lados); let cx = (a.x + b.x) / 2, grande = vistos.reduce((g, c) => { const G = GRANDES[c.quem]; return G ? Math.max(g, G.golpe[c.nomeGolpe] || (menu ? G.menu : G.camera)) : g; }, 0), d = grande + Math.max(menu ? 5 : 5.9, (menu ? (lados ? 1.42 : 1.75) : 1.3) / (1 - rodape) / TAN, (sep + 2.6 + (grande ? 1.3 : 0)) / (2 * TAN * asp)), alto = Math.max(0, Math.min(a.y, b.y) * .3 + Math.max(a.y, b.y) * .42);
    // CELULAR DEITADO: a tela é baixa, então a câmera chega mais perto. A largura que conta é só a do meio (perto.livre), entre o direcional e os botões;
    // e como os botões ocupam mais que o direcional, a cena anda um pouco para o lado dele (perto.lado).
    // Quando eles se afastam muito, a câmera usa a tela toda e o chão sobe, para ninguém ficar minúsculo atrás dos controles.
    if (perto) { const g = Math.min(1, Math.max(0, (sep - 3.4) / 3.2)), s = g * g * (3 - 2 * g), livre = perto.livre + (.74 - perto.livre) * s; rodape += .17 * s; d = Math.max(grande ? 5.6 + grande : 4.9, (sep + 1.3 + (grande ? 1.5 : 0)) / (2 * TAN * asp * livre)); cx += perto.lado * d * TAN * asp; }
    if (l.projeteis.some(p => p.tipo === 'peixe') || vistos.some(c => c.quem === 'iara' && c.nomeGolpe === 'voadora')) { d += 1.7; alto *= .3; }   // o pirarucu sai acima da cabeça dela
    if (this.foco) { this.foco.t -= dt; if (this.foco.t > 0) { cx = vistos[this.foco.i].x * .75 + cx * .25; if (!GRANDES[vistos[this.foco.i].quem]) d *= .84; } else this.foco = null; }
    if (l.fase === 'fim' && l.faseQ > 70 && l.vencedor >= 0) { cx = l.lutadores[l.vencedor].x; const [longe, vao] = GRANDES[l.lutadores[l.vencedor].quem]?.vitoria || [5.6, 2.2]; d = Math.max(longe, vao / (2 * TAN * asp)); alto += .1; }
    if (topo) d = Math.max(d, (grande ? 3.4 : 2.8) / (2 * TAN * Math.max(.2, 1 - rodape - topo)));   // fim de luta: quem venceu cabe entre as barras e a moldura do resultado
    if (this.calmo) { this.tremor = 0; if (this.foco) this.foco.t = 0; } this.passou = dt;
    // CELULAR DEITADO: ninguém pode passar por trás das barras de vida. A câmera olha onde está a cabeça mais alta; se ela for entrar no placar,
    // primeiro a imagem sobe (sem tirar do chão quem ficou embaixo) e, se não bastar, a câmera se afasta. Sobe depressa e volta devagar.
    let pressa = 0;
    if (perto && l.fase !== 'fim') {
      let cabeca = 0; vistos.forEach((c, i) => { if (c.sob || c.escondido) return; cabeca = Math.max(cabeca, this.bonecos[i].posicaoOsso('cabeca', this.v).y + (CABECA[c.quem] || .3) + Math.max(0, c.vy || 0) * 7); }); cabeca = Math.min(cabeca, 5.2);
      const cabe = 1 - perto.hud - .02, chao = .5, precisa = (cabeca + chao) / (2 * TAN * cabe); if (precisa > d) d = precisa;
      const m = d * TAN, falta = cabeca - m * (1 - 2 * (1 - cabe)) - (m * (1 - 2 * rodape) - .42); alto = Math.max(falta, Math.min(alto, Math.max(0, 2 * m * rodape + .07)));   // o segundo termo segura os pés do rival dentro da tela
      if (d > this.dist + .02 || alto > this.altura + .02) pressa = 22;
    }
    const k = 1 - Math.exp(-dt * Math.max(pressa, this.calmo ? 3 : this.foco ? 11 : perto ? 5 : 7)); this.cx += (cx - this.cx) * (pressa ? 1 - Math.exp(-dt * 7) : k); this.dist += (d - this.dist) * k; this.altura += (alto - this.altura) * k;
    this.tremor *= Math.exp(-dt * 9); const t = this.tremor, meia = this.dist * TAN, y = meia * (1 - 2 * rodape) - (menu ? .14 : .42) + this.altura;
    this.cam.position.set(this.cx + (Math.random() - .5) * t, y + .45 + (Math.random() - .5) * t, this.dist); this.cam.lookAt(this.cx, y, 0);
    this.cenario3d.passo(dt, this.cx, noite, this.cam.position.y);
  }
  voaGorro(m, c, dt) {
    const g = this.gorro, o = m.nome.gorro, volta = c.semGorro < 24, casa = o.getWorldPosition(new THREE.Vector3());
    if (volta) g.p.lerp(casa, Math.min(1, dt * 14)); else { g.v.y -= 9 * dt; g.p.addScaledVector(g.v, dt); if (g.p.y < .1) { g.p.y = .1; g.v.set(0, 0, 0); } else g.giro += dt * 9; }
    if (c.semGorro <= 0) { this.gorro = null; return; }
    o.position.copy(o.parent.worldToLocal(g.p.clone())); if (!volta) o.rotateZ(g.giro); o.updateMatrixWorld(true);
  }
  // Opção "Menos clarões": só existe quando alguém liga; desligada, não custa nada e o desenho é o de sempre.
  // Primeiro o cenário e os efeitos, já acalmados; depois os lutadores por cima, sempre nítidos, para ninguém perder o rival de vista.
  desenhaCalmo() {
    const corpos = this.bonecos.map(b => b.grupo), so = f => { const v = this.cena.children.map(o => o.visible); this.cena.children.forEach(o => { o.visible = o.visible && f(o); }); this.r.render(this.cena, this.cam); this.cena.children.forEach((o, i) => { o.visible = v[i]; }); };
    so(o => !corpos.includes(o)); (this.calma ??= new Calma()).aplica(this.r, this.passou || 0); so(o => o.isLight || corpos.includes(o));
  }
  poeCalmo(v) { this.calmo = v; this.calma?.recomeca(); }
  desenha() {
    this.r.info.reset();
    if (!CONTORNO) { this.contorno.visible = false; this.r.setClearColor(this.fundo); this.r.clear(); if (this.calmo) this.desenhaCalmo(); else this.r.render(this.cena, this.cam); return; }   // sem a linha, a cena é desenhada uma vez só, e não duas
    const fundo = this.contorno.visible; this.contorno.visible = false;
    this.cam.layers.set(1); this.cena.overrideMaterial = this.branco; this.r.setRenderTarget(this.carimbo); this.r.setClearColor(0x000000); this.r.clear(); this.r.render(this.cena, this.cam);
    this.cena.overrideMaterial = null; this.cam.layers.set(0); this.contorno.visible = fundo; this.r.setRenderTarget(null); this.r.setClearColor(this.fundo); this.r.clear(); this.r.render(this.cena, this.cam);
  }
}
