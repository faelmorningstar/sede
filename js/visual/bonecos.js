// BONECOS: carrega os modelos 3D e escolhe a pose de cada quadro.
// Por quê: as regras dizem "a Iara está no soco, quadro 7"; aqui isso vira corpo dobrado.
// É como um titereiro lendo o que o juiz anuncia.
//
// Se o arquivo GLB já tiver a animação com o nome certo (parado, andar, soco...), ela é usada.
// Se não tiver, entra um movimento PROVISÓRIO feito com as poses de teste do próprio arquivo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { acendeFogoVivo, acendeChamaMula } from './fogovivo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const LOOP = new Set(['parado', 'andar']);
const SEGURA = { agachar: .12, defender: .1, pular: .75, vitoria: .9 };   // segundos até chegar na pose e ficar nela
const FICHA = {
  iara: { arquivo: 'modelos/iara-jogo.glb', sem_contorno: [], osso: { quadril: 'quadris', c1: 'coluna1', c2: 'coluna2', peito: 'peito', cabeca: 'cabeca', bE: 'bracoL', aE: 'antebracoL', mE: 'maoL', bD: 'bracoR', aD: 'antebracoR', mD: 'maoR', cE: 'coxaL', kE: 'canelaL', pE: 'peL', cD: 'coxaR', kD: 'canelaR', pD: 'peR' } },
  saci: { arquivo: 'modelos/saci-completo.glb', sem_contorno: ['Saci_Redemoinho'], osso: { quadril: 'pelvis', c1: 'spine_01', c2: 'spine_02', peito: 'spine_03', cabeca: 'head', bE: 'upperarm_l', aE: 'lowerarm_l', mE: 'hand_l', bD: 'upperarm_r', aD: 'lowerarm_r', mD: 'hand_r', cE: 'thigh_l', kE: 'calf_l', pE: 'foot_l', cD: 'thigh_r' } },
  boitata: { arquivo: 'modelos/boitata-completo.glb', sem_contorno: ['Boitata_Fogo_Costas', 'Boitata_Fogo_Olhos'], osso: {} },
  mula: { arquivo: 'modelos/mula-completa.glb', sem_contorno: ['Mula_Fogo'], osso: { cabeca: 'fogo1' } },
  elecutror: { arquivo: 'modelos/elecutror-animada.glb', sem_contorno: [], osso: { quadril: 'pelvis', c1: 'spine_01', c2: 'spine_02', peito: 'spine_03', cabeca: 'head' } },
};

// A página do jogo só deixa abrir imagem embutida pelo caminho comum (<img>), não pelo atalho
// createImageBitmap. Sem o atalho, o carregador escolhe sozinho o caminho comum.
try { globalThis.createImageBitmap = undefined; } catch { /* segue com o padrão */ }

// Quão rápido cada parte alcança a pose pedida. Quadril chega antes, mão chega por último,
// como um chicote: é esse pequeno atraso que tira a cara de boneco duro.
const RITMO = [[/redemoinho|cabelo|fio|gorro|CTRL|ALVO|Root/, 0], [/coxa|canela|^pe|dedos|thigh|calf|foot|ball/, 60], [/quadris|pelvis/, 48], [/coluna|spine|peito/, 38], [/clavic|^braco|upperarm/, 32], [/antebraco|lowerarm/, 26], [/pescoco|cabeca|neck|head/, 22], [/./, 20]];

// Boitatá: até onde a ponta do golpe vai com o corpo na guarda e com o golpe inteiro, em metros
const BOTE = { soco: [1.42, 2.8], chute1: [1.53, 2.95], soco2: [1.35, 3.22, true] };
export async function carregaBoneco(quem, aoBaixar) {
  const gltf = await new GLTFLoader().loadAsync(FICHA[quem].arquivo, e => aoBaixar(e.loaded));
  return new Boneco(quem, gltf);
}

class Boneco {
  constructor(quem, gltf) {
    this.quem = quem; this.modelo = gltf.scene; this.grupo = new THREE.Group(); this.ossos = []; this.nome = {};
    this.modelo.traverse(o => {
      if (o.isBone) { this.ossos.push(o); this.nome[o.name] = o; }
      if (o.isMesh) {
        o.frustumCulled = false;
        let p = o, fora = false; while (p) { if (FICHA[quem].sem_contorno.includes(p.name)) fora = true; p = p.parent; }
        if (!fora) o.layers.enable(1);                         // camada 1 = entra no contorno
      }
    });
    // chamas das costas e dos olhos: crescem e somem por um controle de 0 a 1 gravado em cada animação
    this.chamas = []; this.peles = {}; if (quem === 'boitata') this.modelo.traverse(o => { if (!o.isMesh) return; if (o.morphTargetInfluences) this.chamas.push(o); if (o.material.name === 'Boitata_Fogo') { o.renderOrder = 2; o.material.depthWrite = false; } else if (/Pele/.test(o.material.name)) this.peles[/Corpo/.test(o.material.name) ? 'corpo' : 'cabeca'] = o.material; });
    // fogo que se mexe sozinho: as línguas do Boitatá e a chama da Mula (ver fogovivo.js)
    this.vivoFogo = quem === 'boitata' ? acendeFogoVivo(this) : quem === 'mula' ? acendeChamaMula(this) : null;
    this.repouso = this.tira(); this.clipes = {}; this.provisorio = {};
    for (const c of gltf.animations) this.clipes[c.name] = c;
    if (this.clipes.Teste_Poses) this.criaProvisorios();
    this.poe(this.repouso); this.saida = this.tira(); this.rascunho = this.tira(); this.vivo = this.tira();
    this.ritmo = this.ossos.map(o => ['boitata', 'mula', 'elecutror'].includes(quem) ? 0 : RITMO.find(([r]) => r.test(o.name))[1]);
    this.qa = new THREE.Quaternion(); this.qb = new THREE.Quaternion(); this.va = V(0, 0, 0);
    this.balancoPronto = this.quem === 'iara' && !!this.clipes.parado;
    this.molas = { tronco: { x: 0, v: 0 }, achata: { x: 0, v: 0 } }; this.criaCorrentes(); this.mistura = 1; this.anim = ''; this.relogio = 0;
    this.grupo.add(this.modelo);
  }
  get faltam() { return Object.keys(this.provisorio).filter(n => !this.clipes[n]); }
  // uma "foto" do esqueleto: posição, giro e tamanho de cada osso
  tira() { return this.ossos.map(o => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() })); }
  // igual a tira(), mas reaproveita a mesma folha: criar centenas de objetos por quadro faz o navegador parar para a faxina
  tiraEm(f) { this.ossos.forEach((o, i) => { f[i].p.copy(o.position); f[i].q.copy(o.quaternion); f[i].s.copy(o.scale); }); return f; }
  poe(f) { this.ossos.forEach((o, i) => { o.position.copy(f[i].p); o.quaternion.copy(f[i].q); o.scale.copy(f[i].s); }); }
  entre(a, b, k) { this.ossos.forEach((o, i) => { o.position.lerpVectors(a[i].p, b[i].p, k); o.quaternion.slerpQuaternions(a[i].q, b[i].q, k); o.scale.lerpVectors(a[i].s, b[i].s, k); }); }
  // Lê a animação direto das curvas do arquivo. O "tocador" pronto do three.js pula ossos
  // quando o tempo não muda, e isso desmancharia as poses que ficam paradas (agachar, defender).
  amostraClipe(clipe, t) {
    const curvas = clipe.curvas ??= clipe.tracks.map(tr => { const [osso, prop] = tr.name.split('.'); return { alvo: this.nome[osso]?.[prop], ler: tr.createInterpolant() }; }).filter(c => c.alvo?.fromArray);
    this.poe(this.repouso); const q = Math.min(Math.max(t, 0), clipe.duration);
    for (const c of curvas) c.alvo.fromArray(c.ler.evaluate(q));
    if (this.chamas.length) { const f = clipe.fogo ??= this.chamas.map(m => clipe.tracks.find(tr => tr.name === m.name + '.morphTargetInfluences')?.createInterpolant()); this.alvoFogo = f.map(i => i ? i.evaluate(q)[0] : 0); }
    for (const c of curvas) if (c.alvo.isQuaternion) c.alvo.normalize();
  }

  // ---------- movimentos provisórios ----------
  criaProvisorios() {
    const N = FICHA[this.quem].osso, iara = this.quem === 'iara', teste = this.clipes.Teste_Poses, t0 = Math.min(...teste.tracks.map(t => t.times[0]));
    const q = new THREE.Quaternion(), qp = new THREE.Quaternion(), dir = V(0, 0, 0);
    const gira = (n, eixo, g) => { const o = this.nome[N[n]]; if (!o) return; o.updateWorldMatrix(true, false); o.parent.getWorldQuaternion(qp); o.getWorldQuaternion(q); q.premultiply(new THREE.Quaternion().setFromAxisAngle(eixo, g * Math.PI / 180)); o.quaternion.copy(qp.invert().multiply(q)); };
    const aponta = (n, x, y, z) => { const o = this.nome[N[n]]; if (!o) return; o.updateWorldMatrix(true, false); o.getWorldQuaternion(q); dir.set(0, 1, 0).applyQuaternion(q); const giro = new THREE.Quaternion().setFromUnitVectors(dir, V(x, y, z).normalize()); o.parent.getWorldQuaternion(qp); q.premultiply(giro); o.quaternion.copy(qp.invert().multiply(q)); };
    const desce = m => { const o = this.nome[N.quadril]; o.updateWorldMatrix(true, false); const p = o.getWorldPosition(V(0, 0, 0)); p.y += m; o.position.copy(o.parent.worldToLocal(p)); };
    const pose = (quadro, f, solto) => { this.amostraClipe(teste, t0 + (quadro - 1) / 24); this.modelo.updateMatrixWorld(true);
      // o cabelo pende para baixo mesmo quando o tronco inclina: guarda a direção dele antes e devolve depois
      const fios = this.ossos.filter(o => /^cabelo\d_1$/.test(o.name)).map(o => [o, o.getWorldQuaternion(new THREE.Quaternion())]);
      f?.(); if (f && !solto) for (const [o, w] of fios) { o.updateWorldMatrix(true, false); o.quaternion.copy(o.parent.getWorldQuaternion(qp).invert().multiply(w)); }
      return this.tira(); };
    const guarda = pose(20);
    // Andar e respirar em 16 fotos seguindo uma onda contínua. Com só duas poses, o corpo parava em cada ponta.
    const ciclo = (n, f) => { const l = Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2)); return [...l, l[0]].map((p, i) => [i / n, p]); };
    // altura do pé mais baixo; serve para o quadril descer ou subir até o pé encostar no chão, sem afundar
    const alturaPe = n => { const o = this.nome[n]; if (!o) return 9; o.updateWorldMatrix(true, false); return o.getWorldPosition(V(0, 0, 0)).y; };
    const base = {}; if (iara) pose(1, () => { for (const l of ['L', 'R']) for (const n of ['pe', 'dedos_pe']) base[n + l] = alturaPe(n + l); });
    const planta = () => desce(-Math.min(...Object.keys(base).map(n => alturaPe(n) - base[n])));
    const respirar = ciclo(16, w => pose(20, () => { const s = Math.sin(w), c = Math.cos(w); desce(-.012 * (1 + s)); gira('c1', X, 1.2 * c); gira('peito', X, -1.6 * s); gira('cabeca', X, 1.2 * s); gira('bE', X, 2.5 * c); gira('bD', X, 2.5 * s); }));
    const andando = ciclo(16, w => pose(20, () => {
      const s = Math.sin(w), c = Math.cos(w);
      if (!iara) { gira('quadril', X, 6 + 3 * s); desce(.02 * c); return; }
      gira('quadril', Y, -5 * s); gira('peito', Y, 8 * s); gira('c1', X, 5);
      // cada perna: vai à frente, planta, passa por baixo e dobra o joelho só quando volta pelo ar
      for (const [l, lado, sn, cs] of [['E', 1, s, c], ['D', -1, -s, -c]]) { const f = .52 * sn, dobra = Math.max(0, cs) * .75 + .12; aponta('c' + l, lado * .09, -1, f + dobra * .35); aponta('k' + l, lado * .03, -1, f - dobra); aponta('p' + l, lado * .1, -.62 - Math.max(0, -sn) * .45 + Math.max(0, sn) * .2, 1); }
      planta();
      gira('bE', X, 7 * s); gira('bD', X, -7 * s);
    }));
    const soco = pose(20, () => { gira('quadril', Y, 6); gira('peito', Y, 12); gira('c1', X, 8); gira('cabeca', Y, -14); aponta('bD', -.02, .02, 1); aponta('aD', .06, .06, 1); aponta('mD', .06, .06, 1); aponta('bE', .45, -.75, .3); aponta('aE', -.1, .55, .8); });
    const socoAlem = pose(20, () => { gira('quadril', Y, 14); gira('peito', Y, 24); gira('c1', X, 13); gira('cabeca', Y, -26); aponta('bD', .1, -.06, 1); aponta('aD', .2, -.02, 1); aponta('mD', .2, -.1, 1); aponta('bE', .55, -.7, .1); aponta('aE', 0, .5, .85); });
    const armaSoco = pose(20, () => { gira('peito', Y, -24); aponta('bD', -.5, -.5, -.55); });
    const chute = pose(40, () => { gira('quadril', Y, -46); aponta('cE', .02, .22, 1); aponta('kE', .02, .22, 1); });
    const chuteAlem = pose(40, () => { gira('quadril', Y, -58); gira('c1', X, -8); aponta('cE', -.12, .3, 1); aponta('kE', -.16, .12, 1); });
    const recolhe = pose(20, () => { gira('quadril', Y, -14); aponta('cE', 0, -.05, 1); aponta('kE', .05, -1, .25); });
    const armaChute = pose(20, () => { aponta('cE', .1, .1, 1); aponta('kE', .05, -1, .1); gira('c1', X, -8); });
    const alto = pose(60), baixo = iara ? pose(80) : pose(20, () => { desce(-.38); aponta('cE', .25, -.45, .85); aponta('kE', .02, -1, -.55); gira('c1', X, 14); });
    const altoAlem = pose(60, () => { gira('peito', X, 12); gira('c1', X, 9); for (const [l, s] of [['E', 1], ['D', -1]]) { aponta('b' + l, s * .75, .45, .55); aponta('a' + l, s * .4, .6, .85); } });
    const encolhe = pose(20, () => { aponta('cE', .2, -.2, 1); aponta('kE', .1, -1, -.25); aponta('cD', -.2, -.45, .9); aponta('kD', -.1, -1, -.35); });
    const defende = pose(20, () => { gira('c1', X, 6); for (const [l, s] of [['E', 1], ['D', -1]]) { aponta('b' + l, s * .28, -.05, .95); aponta('a' + l, -s * .3, .95, .1); aponta('m' + l, -s * .1, 1, 0); } });
    const dano = pose(20, () => { gira('c1', X, -16); gira('c2', X, -12); gira('cabeca', X, -22); aponta('bE', .7, -.4, .1); aponta('bD', -.7, -.4, .1); });
    const deitado = pose(1, () => { desce(iara ? -.72 : -.98); gira('quadril', X, -86); for (const [l, s] of [['E', 1], ['D', -1]]) { aponta('b' + l, s * .9, -.08, -.3); aponta('a' + l, s * .7, .02, -.6); } aponta('cE', .15, .12, 1); aponta('kE', .1, -.1, 1); aponta('cD', -.18, .2, 1); aponta('kD', -.1, -.3, 1); }, true);
    const noAr = pose(1, () => { gira('quadril', X, -45); aponta('bE', .5, .5, .8); aponta('bD', -.5, .5, .8); aponta('cE', .1, .2, 1); aponta('cD', -.1, .1, 1); }, true);
    const inclina = pose(20, () => { gira('c1', X, 26); gira('c2', X, 20); gira('cabeca', X, 30); aponta('bE', .7, -.5, -.5); aponta('bD', -.7, -.5, -.5); });
    const joga = pose(20, () => { gira('c1', X, -14); gira('cabeca', X, -26); aponta('bE', .8, .1, .5); aponta('bD', -.8, .1, .5); });
    const canta = pose(60, () => { gira('peito', X, -10); gira('cabeca', X, -10); for (const [l, s] of [['E', 1], ['D', -1]]) { aponta('b' + l, s * .8, -.25, .6); aponta('a' + l, s * .55, .3, .8); } });
    const empurra = pose(20, () => { gira('c1', X, 10); for (const [l, s] of [['E', 1], ['D', -1]]) { aponta('b' + l, s * .14, .02, 1); aponta('a' + l, s * .02, .08, 1); aponta('m' + l, 0, .7, .7); } });
    const cruz = pose(60, () => { for (const [l, s] of [['E', 1], ['D', -1]]) { aponta('b' + l, s, 0, .1); aponta('a' + l, s, .05, .1); } });
    const vence = pose(60, () => { aponta('bE', .3, .95, .1); aponta('aE', .05, 1, 0); aponta('bD', -.6, -.7, .1); aponta('aD', .7, -.35, .5); });
    this.provisorio = {
      parado: respirar, andar: andando,
      pular: [[0, baixo], [.25, encolhe], [1, encolhe]], agachar: [[0, guarda], [1, baixo]], defender: [[0, guarda], [1, defende]],
      soco: [[0, guarda], [.12, armaSoco], [.29, soco], [.5, socoAlem], [1, guarda]], chute: [[0, guarda], [.2, armaChute], [.35, chute], [.52, chuteAlem], [.74, recolhe], [1, guarda]],
      especial1: iara ? [[0, guarda], [.24, inclina], [.38, joga], [.62, canta], [1, guarda]] : [[0, guarda], [.2, cruz], [.75, cruz], [1, guarda]],
      especial2: iara ? [[0, guarda], [.33, canta], [.72, altoAlem], [1, guarda]] : [[0, guarda], [.25, armaSoco], [.36, empurra], [.65, empurra], [1, guarda]],
      forte: [[0, guarda], [.2, baixo], [.4, alto], [.75, altoAlem], [1, guarda]], dano: [[0, dano], [.4, dano], [1, guarda]],
      queda: [[0, dano], [.2, noAr], [.45, deitado], [.65, deitado], [.85, baixo], [1, guarda]], vitoria: [[0, guarda], [1, vence]],
    };
  }
  amostraProvisorio(quadros, t) {
    let i = 0; while (i < quadros.length - 2 && t > quadros[i + 1][0]) i++;
    const [ta, a] = quadros[i], [tb, b] = quadros[i + 1]; let k = Math.min(1, Math.max(0, (t - ta) / (tb - ta))); if (quadros.length < 10) k = k * k * (3 - 2 * k);   // golpes aceleram e freiam; ciclos são contínuos
    this.entre(a, b, k);
  }

  // Chamado a cada quadro desenhado: a = lutador das regras, dt = segundos
  atualiza(a, dt, parado, alfa = 1) {
    if (a.anim !== this.anim || a.q < this.ultimoQ || a.q > this.ultimoQ + 6) {   // pulo para a frente = a investida freou de repente 
      for (let i = 0; i < this.ossos.length; i++) { this.saida[i].p.copy(this.vivo[i].p); this.saida[i].q.copy(this.vivo[i].q); this.saida[i].s.copy(this.vivo[i].s); } this.mistura = 0;
      // entrar num golpe é rápido, para responder na hora; voltar dele é lento, para o corpo assentar
      this.tempoMistura = a.estado === 'dano' ? .05 : a.golpe ? .07 : a.anim === 'andar' ? .12 : a.anim === 'pular' ? .1 : .2;
      if (!(LOOP.has(a.anim) && LOOP.has(this.anim))) this.relogio = 0; this.anim = a.anim;
    }
    this.ultimoQ = a.q; if (!parado) { this.relogio += dt; this.giro = (this.giro || 0) + dt; }
    this.mistura = Math.min(1, this.mistura + dt / this.tempoMistura);
    const q = Math.max(0, a.q - 1 + alfa);
    const n = a.anim, clipe = this.clipes[n];
    let t;                                                     // fração do movimento, de 0 a 1
    if (LOOP.has(n)) { 
      // o passo acompanha a velocidade de verdade: se o corpo desacelera, as pernas também, e o pé não patina
      const d = clipe ? clipe.duration : n === 'andar' ? .6 : 2.2, v = n === 'andar' ? a.vx * a.lado / ({ iara: .044, saci: .052, boitata: .039, mula: .042, elecutror: .041 }[a.quem]) : 1;
      if (!parado) this.fase = ((this.fase || 0) + dt / d * Math.max(-1.7, Math.min(1.7, v))) % 1; t = (this.fase + 1) % 1; }
    else if (a.golpe?.ar) t = clipe && n === 'aereo' ? Math.min(1, q / a.dur) : Math.min(.45, q / 30);
    else if (a.estado === 'golpe' || a.estado === 'dano' || a.estado === 'queda') { t = q / a.dur;
      if (a.golpe?.pula) { const [de, salta, inteiro] = a.golpe.pula; t = (q > de ? q + salta : q) / inteiro; }   // usa só o começo e o fim da animação
      if (n === 'queda' && a.vida <= 0) t = Math.min(t, .55); }
    else if (a.estado === 'nocaute') t = .55;
    else if (n === 'pular' && a.quem === 'mula') t = Math.min(1, (.17 + q / 45 * .565) / .9);   // as regras já começam no ar: pula o agachamento da animação
    else if (n === 'pular' && a.quem === 'elecutror') t = Math.min(1, (.17 + q / 45 * .58) / .9);   // idem: ela sai do chão aos 0,17 s
    else if (a.estado === 'atordoado') t = .25 + .12 * Math.sin(this.relogio * 7);
    else t = Math.min(1, this.relogio / (clipe && n !== 'agachar' && n !== 'defender' ? Math.min(clipe.duration, n === 'pular' ? .75 : 9) : SEGURA[n] || .3));
    if (clipe) { this.amostraClipe(clipe, t * clipe.duration); if (this.quem === 'boitata' && BOTE[n] && a.golpe) this.encurta(a, q, BOTE[n]); } else if (this.provisorio[n]) this.amostraProvisorio(this.provisorio[n], t);
    this.fracao = t; this.acende(dt);
    if (this.mistura < 1 && this.saida) { const k = this.mistura; this.entre(this.saida, this.tiraEm(this.rascunho), 1 - (1 - k) * (1 - k)); }   // transição suave entre movimentos
    this.persegue(parado ? dt * .35 : dt, (a.estado === 'dano' || (a.golpe && t < .4) ? 1.7 : 1) * (this.balancoPronto ? 1.4 : 1));
    if (this.quem === 'mula') this.folheia(parado ? 0 : dt, a);
    if (this.quem === 'saci' && !clipe) for (const [i, v] of [[1, 9], [2, 7], [3, 5]]) this.nome['redemoinho_' + i]?.rotateY(-this.giro * v);
  }
  // A cabeça (ou a cauda) do Boitatá para onde o golpe acerta, em vez de atravessar o rival.
  // É como esticar o braço só até tocar: a pose fica no meio do caminho entre a guarda e o golpe inteiro.
  // a.chegaEm = metros até onde a ponta deve ir (palco.js calcula pela distância do rival)
  encurta(a, q, [perto, longe, cauda]) {
    if (q < a.golpe.ini || this.corte === undefined) this.corte = Math.max(0, Math.min(1, (a.chegaEm - perto) / (longe - perto)));
    const r = Math.max(0, Math.min(1, (q - a.golpe.ini + 5) / 4)), k = 1 - (1 - this.corte) * r;   // a preparação fica inteira; só a esticada encurta
    if (k > .995) return;
    if (cauda) {   // a cauda não pode voltar para a guarda (ela enrola): só encurta em linha reta, da borda do corpo até a ponta
      this.grupo.updateMatrixWorld(true); const raiz = this.nome.coluna_00.parent, giro = raiz.getWorldQuaternion(new THREE.Quaternion()).invert(), p = new THREE.Vector3(), f = 1 - (a.chegaEm - 1) / (longe - 1);
      for (let i = 0; i < 20; i++) { const o = this.nome['coluna_' + String(i).padStart(2, '0')], frente = (o.getWorldPosition(p).x - this.grupo.position.x) * a.lado - 1; if (frente > 0) o.position.add(p.set(-frente * Math.max(0, f) * r * a.lado, 0, 0).applyQuaternion(giro)); }
      return;
    }
    const golpe = this.tiraEm(this.rascunho); this.amostraClipe(this.clipes.parado, 0); const guarda = this.tiraEm(this.rascunho2 ??= this.tira()); this.entre(guarda, golpe, k);
    // o pescoço também desce, para a boca chegar na altura do rival: tudo na cabeça, nada na base
    this.grupo.updateMatrixWorld(true); const raiz = this.nome.cabeca.parent, N = 12, v = new THREE.Vector3(0, -.58 * (1 - k), 0).applyQuaternion(raiz.getWorldQuaternion(new THREE.Quaternion()).invert());
    this.nome.cabeca.position.add(v); for (let i = 0; i < N; i++) { const p = 1 - i / N; this.nome['coluna_' + (55 - i)].position.addScaledVector(v, p * p * (3 - 2 * p)); }
  }
  // A chama da Mula tem 8 desenhos. Antes eles trocavam de uma vez, como um livrinho de folhear, e dava tranco.
  // Agora cada desenho vai se transformando no seguinte (fogovivo.js); aqui só se diz em que ponto da volta ela está.
  folheia(dt, a) {
    for (let i = 0; i < 8; i++) for (const x of 'ab') this.nome[`CTRL_fogo${i}${x}`].scale.setScalar(1);
    const u = this.vivoFogo, v = Math.max(-5, Math.min(7, (this.vx || 0) * a.lado)); this.vento = (this.vento || 0) + (v - (this.vento || 0)) * (1 - Math.exp(-dt * 7));   // correndo, a chama deita para trás, com um pouco de atraso
    u.t.value = this.giro || 0; u.fase.value = (this.giro || 0) * 10 % 8; u.vento.value = this.vento;
  }
  // O fogo não liga como lâmpada: ele pega e apaga aos poucos, e as brasas do corpo acompanham
  acende(dt) {
    if (this.quem === 'boitata') this.vivoFogo.t.value = this.giro || 0;
    if (!this.chamas.length || !this.alvoFogo) return; const k = 1 - Math.exp(-dt * 20);
    this.chamas.forEach((m, i) => m.morphTargetInfluences[0] += (this.alvoFogo[i] - m.morphTargetInfluences[0]) * k);
    const b = this.brilho = Math.max(...this.chamas.map(m => m.morphTargetInfluences[0])), r = .1 + .1 * Math.sin((this.giro || 0) * 2.1), v = Math.max(b, r);
    if (this.peles.corpo) this.peles.corpo.emissiveIntensity = 2 + 2.5 * v; if (this.peles.cabeca) this.peles.cabeca.emissiveIntensity = 1.1 + .8 * v;
  }
  // Atraso natural: cada osso persegue a pose em vez de pular para ela
  persegue(dt, pressa) {
    // o cabelo pende pelo próprio peso: guarda a direção dele no mundo, senão herdaria o atraso da cabeça e viraria uma tábua
    const raizes = this.correntes.filter(c => c.ossos[0].name.startsWith('cabelo')).map(c => c.ossos[0]); for (const o of raizes) { o.updateWorldMatrix(true, false); o.getWorldQuaternion(o.userData.w ??= new THREE.Quaternion()); }
    this.ossos.forEach((o, i) => {
      const v = this.vivo[i], r = this.ritmo[i], k = r ? 1 - Math.exp(-dt * r * pressa) : 1;
      v.p.lerp(o.position, k); v.q.slerp(o.quaternion, k); v.s.lerp(o.scale, k); o.position.copy(v.p); o.quaternion.copy(v.q); o.scale.copy(v.s);
    });
    for (const o of raizes) { o.updateWorldMatrix(true, false); o.quaternion.copy(o.parent.getWorldQuaternion(this.qa).invert().multiply(o.userData.w)); }
  }
  // cabelo da Iara e ponta do gorro do Saci: fileiras de ossos que balançam
  criaCorrentes() {
    const grupos = {}; for (const o of this.ossos) { const m = o.name.match(/^(cabelo\d|gorro)_(\d)$/); if (m) (grupos[m[1]] ??= [])[m[2] - 1] = o; }
    this.correntes = Object.values(grupos).map((ossos, n) => ({ ossos, ang: ossos.map(() => ({ x: 0, v: 0 })), p: null, vx: 0, vy: 0, n }));
  }
  mola(m, alvo, forca, freio, dt) { m.v += ((alvo - m.x) * forca - m.v * freio) * dt; m.x += m.v * dt; }
  giraMundo(o, ang) { if (!o || Math.abs(ang) < 1e-4) return; o.parent.getWorldQuaternion(this.qa); this.qb.setFromAxisAngle(Z, ang); o.quaternion.premultiply(this.qa.clone().invert().multiply(this.qb).multiply(this.qa)); }
  empurrao(tronco, achata) { this.molas.tronco.v += tronco; this.molas.achata.v += achata; }
  // Camada de vida, por cima de qualquer animação: tronco inclina com a velocidade e passa um pouco
  // do ponto ao frear; o corpo estica no pulo e amassa ao cair; cabelo e gorro vêm atrás.
  vida(a, vx, vy, dt) {
    const N = FICHA[this.quem].osso, T = this.molas.tronco, E = this.molas.achata, no = a.estado === 'queda' || a.estado === 'nocaute';
    const passos = Math.max(1, Math.ceil(dt * 120)), h = dt / passos, lim = (v, m) => Math.max(-m, Math.min(m, v));
    for (let i = 0; i < passos; i++) { this.mola(T, no ? 0 : lim(-vx * .05, .26), 150, 13, h); this.mola(E, lim(vy * .012, .05), 260, 17, h); }
    if (!no) { const t = lim(T.x, .5); this.giraMundo(this.nome[N.c1], t * .4); this.giraMundo(this.nome[N.c2], t * .3); this.giraMundo(this.nome[N.peito], t * .3); this.giraMundo(this.nome[N.cabeca], -t * .55); }
    const e = lim(E.x, .11); this.modelo.scale.set(1 - e * .5, 1 + e, 1 - e * .5);
    this.tempo = (this.tempo || 0) + dt; const forca = this.quem === 'saci' ? 1.5 : this.balancoPronto ? .45 : 1;   // se o cabelo já balança na animação, aqui entra só um reforço
    for (const c of this.correntes) {
      const p = c.ossos[0].getWorldPosition(this.va); if (!c.p) c.p = p.clone(); const pulou = p.distanceTo(c.p) > .6;
      const k = 1 - Math.exp(-dt * 25), d = Math.max(dt, .004); c.vx += ((pulou ? 0 : (p.x - c.p.x) / d) - c.vx) * k; c.vy += ((pulou ? 0 : (p.y - c.p.y) / d) - c.vy) * k; c.p.copy(p);
      let alvo = lim(-c.vx * .085, .75) - Math.sign(c.vx || a.lado) * lim(Math.max(0, -c.vy) * .06, .3) + Math.sin(this.tempo * 1.7 + c.n * .8) * .035;
      if (no) alvo *= .2;
      c.ang.forEach((m, i) => { for (let j = 0; j < passos; j++) this.mola(m, alvo, 95 - i * 7, 9, h); alvo = m.x; this.giraMundo(c.ossos[i], lim(m.x, 1) / c.ossos.length * forca * (.6 + i * .16)); });
    }
  }
  posicaoOsso(n, alvo) { return this.nome[FICHA[this.quem].osso[n] || n].getWorldPosition(alvo); }
}
