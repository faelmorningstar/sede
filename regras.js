// REGRAS DA LUTA. Este arquivo não sabe nada de 3D, tela ou som.
// Por quê: é o "juiz". O juiz vale em qualquer estádio; se um dia o jogo for para
// Unity, Godot ou Unreal, estas regras são traduzidas e só a parte visual muda.
// O tempo é contado em quadros: 60 quadros = 1 segundo. Distâncias em metros.

export const ARENA = 5.6;            // metade da largura da arena
export const VIDA = 100, PODER = 100;
const GRAVIDADE = 0.0058, IMPULSO = 0.13;
const DIST_CORPOS = 0.75;            // os corpos não se atravessam
const GUARDA_COMANDO = 12;           // quadros em que um botão apertado cedo demais ainda vale
const ACELERA = 0.3, FREIA = 0.24;    // quanto da diferença de velocidade se vence por quadro: arranca e para como gente, não como peça de xadrez
const ARRANCADA = { quadros: 17, frente: 0.125, tras: 0.115, janela: 14 };   // toque duplo numa direção
const LIVRA = 0.55;                  // depois de 55% da volta do golpe, já dá para andar, pular ou bater de novo
const MAX_COMBO = 5;                 // depois disso o rival cai, para ninguém ficar preso
// GOLPE REPETIDO: como piada contada muitas vezes, perde a graça. Os dois primeiros iguais valem tudo;
// do terceiro em diante tiram menos, prendem menos e não enchem a barra. Usar outro golpe zera a conta.
const REPETIDO = [1, 1, .55, .35, .2], ESQUECE = 240;   // 240 quadros (4 s) sem atacar também zeram
export const forca = a => REPETIDO[Math.min(a.repete, REPETIDO.length - 1)];

// Cada golpe: total = duração; ini/fim = quadros em que acerta; alcance = metros à frente.
// "trava" = quadros em que o rival não reage. "empurra" = velocidade do empurrão.
const COMUNS = {
  soco:    { anim: 'soco',  total: 19, ini: 5, fim: 8,  alcance: 1.15, y: 1.25, dano: 6,  trava: 17, empurra: .055, segue: ['soco', 'chute', 'especial1', 'especial2', 'forte'], passo: .03 },
  chute:   { anim: 'chute', total: 30, ini: 10, fim: 14, alcance: 1.4, y: .94, dano: 10, trava: 21, empurra: .085, segue: ['especial1', 'especial2', 'forte'], passo: .045 },
  voadora: { anim: 'chute', total: 30, ini: 6, fim: 99, alcance: 1.05, y: .3, dano: 10, trava: 22, empurra: .06, ar: true },
};
export const FICHAS = {
  iara: {
    nome: 'Iara', couro: 1.1, velocidade: .044, altura: 1.65,
    golpes: { ...COMUNS,
      soco:    { ...COMUNS.soco, nome: "Lâmina d'Água", curto: 'Lâmina', anim: 'soco', total: 24, ini: 7, fim: 10, alcance: 1.2 },
      // TESTE, Rafael ainda não aprovou. "mergulha" = no quadro em que solta, escolhe um ponto do chão (entre min e max metros);
      // o peixe cai ali entre os quadros ini e fim da vida dele, mesmo que o rival já tenha saído
      voadora: { nome: 'Bote do Pirarucu', curto: 'Pirarucu', anim: 'aereo', total: 36, ar: true, solta: 13, projetil: { tipo: 'peixe', v: 0, y: 1.3, raio: .2, dano: 8, trava: 16, empurra: .07, sai: 0, dur: 32, mergulha: { min: .9, max: 2.7, ini: 16, fim: 24 } }, recarga: 240 },
      especial1: { nome: 'Chicote de Cabelo', anim: 'especial1', total: 50, solta: 17, projetil: { tipo: 'agua', v: .1, y: 1.15, raio: .28, dano: 11, trava: 22, empurra: .09 }, recarga: 150 },
      especial2: { nome: 'Canto', anim: 'especial2', total: 60, solta: 21, canto: { raio: 3, dano: 3, atordoa: 48 }, recarga: 720 },
      forte:     { nome: 'Onda Gigante', anim: 'forte', total: 102, solta: 41, projetil: { tipo: 'onda', passa: true, v: .13, y: .5, raio: .6, dano: 26, trava: 30, empurra: .15, derruba: true, forte: true } },
    } },
  saci: {
    nome: 'Saci', couro: 1.1, velocidade: .052, altura: 1.95,
    golpes: { ...COMUNS,
      soco:      { ...COMUNS.soco, nome: 'Sopro Cortante', curto: 'Sopro' },
      chute:     { ...COMUNS.chute, nome: 'Rasteira de Vento', curto: 'Rasteira', y: .3 },   // vai rente ao chão: pega quem agacha, e pular escapa
      voadora:   { ...COMUNS.voadora, nome: 'Pé de Vento', anim: 'aereo', total: 36, ini: 9, dano: 8, recarga: 180 },
      especial1: { nome: 'Rodopio', anim: 'especial1', total: 52, ini: 12, fim: 38, alcance: 1.2, y: 1, dano: 14, trava: 24, empurra: .12, derruba: true, volta: true, recarga: 110 },
      sumico:    { nome: 'Sumiço', anim: 'sumico', total: 52, ini: 26, fim: 38, alcance: 1.2, y: 1, dano: 13, trava: 24, empurra: .12, derruba: true, volta: true, some: 12, volta_em: 24, recarga: 170 },
      especial2: { nome: 'Rajada', anim: 'especial2', total: 40, solta: 14, projetil: { tipo: 'vento', v: .145, y: 1.15, raio: .3, dano: 10, trava: 20, empurra: .17 }, recarga: 150 },
      forte:     { nome: 'Vento Catastrófico', anim: 'forte', total: 108, vendaval: { ini: 34, fim: 83, puxa: 0.1, raio: 2.5, dano: 7.5, cada: 10 } },
    } },
};
// BOITATÁ: corpo largo, lento e de alcance longo. O leve e o médio dele são só dele (mordida e rabada).
FICHAS.boitata = {
  nome: 'Boitatá', couro: .95, velocidade: .039, altura: 2.1, raio: .95,
  golpes: {
    soco:    { nome: 'Mordida', anim: 'soco', total: 27, ini: 8, fim: 12, alcance: 1.62, y: 1.25, dano: 7, trava: 18, empurra: .05, segue: ['soco', 'chute', 'especial1', 'especial2', 'forte'], passo: .02 },
    chute:   { nome: 'Rabada', anim: 'chute', total: 44, ini: 13, fim: 20, alcance: 1.95, y: .8, dano: 11, trava: 23, empurra: .085, segue: ['especial1', 'especial2', 'forte'], passo: .02 },
    voadora: { nome: 'Cabeçada', anim: 'aereo', total: 30, ini: 9, fim: 99, alcance: 1.55, y: .5, dano: 10, trava: 22, empurra: .06, ar: true },
    // três bolas: "soltas" são as primeiras, "solta" é a última
    especial1: { nome: 'Cuspe de Fogo', anim: 'especial1', total: 35, solta: 14, pula: [17, 27, 62], projetil: { tipo: 'fogo', v: .115, y: 1.2, raio: .26, dano: 13, trava: 17, empurra: .045, sai: 1.35 }, recarga: 170 },
    // "sob" = quadros debaixo da terra: ninguém acerta. No quadro "anda.q" ele vai até perto do rival, no máximo "anda.max" metros
    especial2: { nome: 'Subida em Espiral', anim: 'especial2', total: 120, ini: 31, fim: 56, alcance: .75, y: 1, volta: true, dano: 16, trava: 26, empurra: .11, derruba: true, sob: [20, 30], anda: { q: 25, max: 2.4 }, recarga: 180 },
    especial3: { nome: 'Mergulho na Terra', anim: 'especial3', total: 132, ini: 32, fim: 50, alcance: 2.2, y: .8, dano: 16, trava: 26, empurra: .1, derruba: true, sob: [70, 76], sai_em: { q: 73, dist: 2.2 }, recarga: 200 },
    // ciclones: os dois primeiros seguram o rival, o último derruba
    forte: { nome: 'Ciclone de Fogo', anim: 'forte', total: 132, soltas: [52, 64], solta: 76, projetil: { tipo: 'ciclone', v: .08, y: 1.2, raio: .5, dano: 11, trava: 34, empurra: .02, forte: true, passa: true, alto: 2.6, sai: 1.5 } },
  } };
// MULA SEM CABEÇA: pesada. Bate de longe pelo chão, mas demora mais para bater.
FICHAS.mula = {
  nome: 'Mula sem cabeça', couro: .9, velocidade: .044, altura: 1.75, raio: .8,
  golpes: {
    soco:    { nome: 'Casco Rachador', curto: 'Casco', anim: 'soco', total: 28, ini: 13, fim: 17, alcance: 1.95, y: .3, dano: 7, trava: 19, empurra: .05, segue: ['soco', 'chute', 'especial1', 'especial2', 'forte'] },
    // "mira": no quadro q ela escolhe o ponto do chão; o magma estoura ali, mesmo que o rival já tenha saído
    chute:   { nome: 'Chão em Brasa', curto: 'Brasa', anim: 'chute', total: 46, ini: 28, fim: 34, alcance: 3, y: .3, dano: 11, trava: 23, empurra: .07, segue: ['especial1', 'especial2', 'forte'], mira: { q: 9, min: 1.3, max: 2.9, raio: .55, alto: 1.1 }, recarga: 90 },
    // no ar ela atira o fogo na diagonal; ao cair, ele se espalha no chão ("espalha" = metros)
    voadora: { nome: 'Labareda', anim: 'aereo', total: 34, ar: true, solta: 14, projetil: { tipo: 'labareda', v: .12, vy: -.11, y: 1.25, raio: .3, dano: 8, trava: 21, empurra: .07, sai: .6, espalha: .7 }, recarga: 120 },
    especial1: { nome: 'Coice de Pedra', anim: 'especial1', total: 70, soltas: [33, 36], solta: 39, projetil: { tipo: 'pedra', v: .16, ys: [1.15, 1.42, .8], raio: .2, dano: 5, trava: 18, empurra: .055, sai: .95 }, recarga: 200 },
    // "sob" + "ceu" = fora do cenário, lá em cima: ninguém acerta
    especial2: { nome: 'Esmagar', anim: 'especial2', total: 114, ini: 62, fim: 67, alcance: 1.15, y: .3, volta: true, dano: 16, trava: 28, empurra: .12, derruba: true, sob: [28, 57], ceu: true, anda: { q: 38, max: 11, antes: .5 }, recarga: 200 },
    // "corre" = investida. "freia" = quadro em que começa a parar, também quando bate em defesa ou parede
    especial3: { nome: 'Galope', anim: 'especial3', total: 84, ini: 18, fim: 60, alcance: 1.35, y: .5, dano: 14, trava: 26, empurra: .17, derruba: true, corre: { ini: 15, freia: 56, fim: 69, dist: 4.1 }, recarga: 170 },
    // roda de fogo que se abre para os dois lados; dá para pular
    forte: { nome: 'Noite de Quinta', anim: 'forte', total: 140, solta: 57, projetil: { tipo: 'roda', v: 0, y: .5, raio: 6.6, dur: 60, dano: 25, trava: 30, empurra: .16, derruba: true, forte: true, passa: true, alto: 1.05, sai: 0 } },
  } };
// ELECUTROR: a chefe final. Aguenta mais que os outros de propósito, mas todo golpe forte dela avisa antes e tem saída.
// Campos só dela: "vezes" = quadros em que o mesmo golpe volta a acertar; "agarra" = cabos que prendem e dão choque;
// "pocas" = água no chão que só machuca quem está pisando nela; "fase" = só vale com a vida pela metade.
FICHAS.elecutror = {
  nome: 'Elecutror', chefe: true, couro: .64, velocidade: .041, altura: 1.95, raio: .45,
  golpes: {
    soco:    { nome: 'Choque', anim: 'soco', total: 28, ini: 8, fim: 11, alcance: 1.3, y: 1.25, dano: 6, trava: 18, empurra: .05, segue: ['soco', 'chute', 'especial1', 'especial2', 'forte'], passo: .02 },
    chute:   { nome: 'Bênção Quádrupla', curto: 'Bênção', anim: 'chute', total: 63, ini: 16, fim: 39, vezes: [23, 29, 36], alcance: 1.9, y: .9, dano: 3.5, trava: 17, empurra: .09, segue: ['especial1', 'especial2', 'forte'], recarga: 90 },
    voadora: { nome: 'Ascensão', anim: 'aereo', total: 48, ini: 14, fim: 99, alcance: .95, volta: true, y: .3, dano: 9, trava: 22, empurra: .07, ar: true },
    // o raio sai da testa e cruza a arena na altura do peito: quem agacha escapa
    especial1: { nome: 'Raio da Testa', anim: 'especial1', total: 78, ini: 28, fim: 54, alcance: 11.5, y: 1.35, dano: 12, trava: 24, empurra: .1, derruba: true, recarga: 200 },
    // quem pula, defende ou está longe não é agarrado
    especial2: { nome: 'Manto de Cabos', anim: 'especial2', total: 114, fim: 88, agarra: { q: 43, alcance: 2.9, perto: 1.45, choques: [57, 67, 77, 87], dano: 4 }, recarga: 280 },
    // um tiro por monitor; quem está no alto do pulo escapa
    especial3: { nome: 'Vitral', anim: 'especial3', total: 126, ini: 47, fim: 92, vezes: [54, 61, 68, 76, 83, 90], seguidos: true, alcance: 4.6, y: .5, dano: 2.3, trava: 14, empurra: .09, recarga: 260 },
    forte: { nome: 'Tempestade Total', anim: 'forte', total: 204, vendaval: { ini: 62, fim: 145, puxa: .05, raio: 2.9, dano: 4.6, cada: 14 } },
    fase2: { nome: 'Poças Elétricas', anim: 'fase2', total: 132, ini: 69, fim: 104, fase: true, pocas: 34, dano: 14, trava: 26, empurra: .08, derruba: true, recarga: 540 },
  } };
export const FASE2 = 50;             // com esta vida ou menos, a chefe usa as poças
// tamanho da roda de fogo na idade dada: abre depressa e vai freando, como onda de pedra na água
const abreRoda = p => .3 + p.raio * (1 - Math.pow(1 - Math.min(1, p.idade / p.dur), 1.7));
// quanto da investida já foi percorrido (0 a 1): arranca, corre reto e escorrega até parar
const trecho = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const galope = t => (.06 * trecho(.28, .4, t) ** 2 + .6 * trecho(.4, 1, t) + .11 * (1 - (1 - trecho(1, 1.22, t)) ** 2)) / .77;
// quanto o corpo ocupa além do tamanho de uma pessoa (as medidas acima foram feitas para Iara e Saci)
const extra = a => (FICHAS[a.quem].raio || DIST_CORPOS / 2) - DIST_CORPOS / 2;
export const distCorpos = (a, b) => DIST_CORPOS + extra(a) + extra(b);
export const BOTOES = ['soco', 'chute', 'especial1', 'especial2', 'forte'];
export const semEntrada = () => ({ esq: false, dir: false, cima: false, baixo: false, soco: false, chute: false, especial1: false, especial2: false, forte: false });

function novoLutador(quem, x, lado) {
  return { quem, x, y: 0, vx: 0, vy: 0, lado, vida: VIDA, poder: 0, estado: 'livre', anim: 'parado',
    q: 0, dur: 0, golpe: null, nomeGolpe: '', acertou: false, tocou: false, recarga: {}, semGorro: 0, invencivel: 0, mira: 0, fase2: false, prendeu: false, pocas: [],
    combo: 0, buffer: null, bufferQ: 0, antes: semEntrada(), escondido: false, sob: false, defendendo: false, vitorias: 0,
    ultimo: '', repete: 0, repeteQ: 0, conta: 0, toqueDir: 0, toqueQ: 0, corre: 0, correDir: 0, socos: 0 };
}

export function novaLuta(quem1, quem2, { tempo = 60, paraVencer = 2 } = {}) {
  const l = { lutadores: [novoLutador(quem1, -1.6, 1), novoLutador(quem2, 1.6, -1)], projeteis: [], eventos: [],
    round: 1, fase: 'entrada', faseQ: 0, pausa: 0, tempo: tempo * 60, tempoMax: tempo * 60, paraVencer, vencedor: -1, proximoId: 1 };
  return l;
}
function novoRound(l) {
  l.round++; l.fase = 'entrada'; l.faseQ = 0; l.tempo = l.tempoMax; l.projeteis = []; l.vencedor = -1; l.pausa = 0;
  l.lutadores = l.lutadores.map((a, i) => ({ ...novoLutador(a.quem, i ? 1.6 : -1.6, i ? -1 : 1), vitorias: a.vitorias, poder: a.poder }));
}
const muda = (a, estado, anim, dur = 0) => { a.estado = estado; a.anim = anim; a.q = 0; a.dur = dur; a.golpe = null; a.nomeGolpe = ''; a.escondido = false; a.sob = false; };
const evento = (l, tipo, dados = {}) => l.eventos.push({ tipo, ...dados });

// Pode usar este golpe agora? (poder cheio, recarga, gorro na cabeça)
export function podeUsar(a, nome) {
  if (!FICHAS[a.quem].golpes[nome]) return false;
  if (a.recarga[nome] > 0) return false;
  if (FICHAS[a.quem].golpes[nome].projetil && nome !== 'forte' && a.noAr) return false;   // um projétil por vez
  if (FICHAS[a.quem].golpes[nome].fase && !a.fase2) return false;
  if (nome === 'forte') return a.poder >= PODER;
  if (nome === 'sumico') return a.semGorro <= 0;   // na lenda, a magia do Saci está no gorro
  return true;
}
function comeca(l, i, nome) {
  const a = l.lutadores[i], g = FICHAS[a.quem].golpes[nome];
  muda(a, 'golpe', g.anim, g.total); a.golpe = g; a.nomeGolpe = nome; a.acertou = false; a.tocou = false; a.prendeu = false; a.pocas = []; a.buffer = null;
  a.corre = 0; if (nome !== 'soco') a.socos = 0;
  if (a.y <= 0) a.vx = a.vx * .5 + (g.passo || 0) * a.lado;      // o corpo entra no golpe em vez de estacar
  if (g.recarga) a.recarga[nome] = g.recarga;
  a.repete = a.ultimo === nome ? a.repete + 1 : 0; a.ultimo = nome; a.repeteQ = ESQUECE; a.conta++;
  if (nome === 'forte') { a.poder = 0; l.pausa = 14; evento(l, 'forteComeca', { i }); }
  evento(l, 'golpe', { i, nome });
}

// Um golpe encostou no rival: decide se foi defendido e aplica dano, empurrão e queda.
function atinge(l, i, g, x, y) {
  const a = l.lutadores[i], d = l.lutadores[1 - i], f = g.forca ?? (g.forte ? 1 : forca(a));   // projétil leva a força da hora em que saiu
  if (d.invencivel > 0 || d.escondido || d.sob || d.estado === 'queda' || d.estado === 'nocaute') return false;
  const dir = Math.sign(d.x - a.x) || a.lado;
  if (d.defendendo) {
    d.vida = Math.max(1, d.vida - g.dano * .15 * f);          // defender desgasta, mas não nocauteia
    muda(d, 'defesa', 'defender', Math.round(g.trava * .75 * Math.max(.6, f))); d.defendendo = true; d.vx = dir * g.empurra * .9;
    a.poder = Math.min(PODER, a.poder + (f < 1 ? 0 : g.dano * .5)); d.poder = Math.min(PODER, d.poder + g.dano * .6);
    l.pausa = 2; evento(l, 'defendeu', { i, x, y }); return true;
  }
  d.combo = ['dano', 'atordoado'].includes(d.estado) ? d.combo + 1 : 1;
  const dano = g.dano * f * Math.max(.5, 1 - (d.combo - 1) * .12);   // golpes em sequência perdem força
  d.vida = Math.max(0, d.vida - dano * (FICHAS[d.quem].couro || 1));
  a.poder = g.forte || f < 1 ? a.poder : Math.min(PODER, a.poder + dano * 1.5); d.poder = Math.min(PODER, d.poder + dano * 1.1);
  const cai = g.derruba || d.vida <= 0 || d.y > .05 || d.combo >= MAX_COMBO;
  if (g.forte && d.quem === 'saci') { d.semGorro = 360; evento(l, 'gorro', { i: 1 - i }); }
  if (cai) { muda(d, 'queda', 'queda', 72); d.vy = Math.max(d.vy, .06); }
  else muda(d, 'dano', 'dano', Math.round(g.trava * Math.max(.6, f)));
  d.vx = dir * g.empurra; d.lado = -dir;
  if (f < 1 && !g.projetil && a.y <= 0) a.vx = -dir * .07;   // golpe repetido também joga quem bate para trás: acaba a sequência
  // rival encostado na parede: quem bate é que recua, senão o golpe repetiria para sempre
  if (Math.abs(d.x) > ARENA - .1 && !g.projetil && a.y <= 0 && (a.golpe === g || g.vezes)) a.vx = -dir * g.empurra;
  l.pausa = g.dano > 20 ? 9 : g.dano >= 8 ? 5 : 3;   // congelar no impacto dá peso, mas muito parece travamento
  evento(l, 'acertou', { i, x, y, dano, combo: d.combo, forca: g.dano });
  return true;
}
const topo = a => a.y + (a.estado === 'queda' ? .4 : a.agachado ? .85 : FICHAS[a.quem].altura);

function passoLutador(l, i, e) {
  const a = l.lutadores[i], r = l.lutadores[1 - i], f = FICHAS[a.quem];
  a.q++; if (a.invencivel) a.invencivel--; if (a.semGorro) { a.semGorro--; if (!a.semGorro) evento(l, 'gorroVoltou', { i }); }
  for (const k in a.recarga) if (a.recarga[k] > 0) a.recarga[k]--;
  if (a.repeteQ > 0 && --a.repeteQ === 0) { a.repete = 0; a.ultimo = ''; }
  a.noAr = l.projeteis.some(p => p.dono === i && !p.passa);
  // guarda o último botão por alguns quadros, como quem deixa o pedido no balcão
  for (const b of BOTOES) if (e[b] && !a.antes[b]) { a.buffer = b; a.bufferQ = GUARDA_COMANDO; a.bufferDir = e.esq !== e.dir ? (e.dir ? 1 : -1) : 0; }
  if (a.bufferQ > 0 && --a.bufferQ === 0) a.buffer = null;
  // toque duplo na mesma direção = arrancada
  if (a.toqueQ > 0) a.toqueQ--;
  let arranca = 0;
  for (const [b, s] of [['dir', 1], ['esq', -1]]) if (e[b] && !a.antes[b]) { if (a.toqueQ > 0 && a.toqueDir === s) { arranca = s; a.toqueQ = 0; } else { a.toqueDir = s; a.toqueQ = ARRANCADA.janela; } }
  const cimaNovo = e.cima && !a.antes.cima; a.antes = { ...e };
  const eixo = (e.dir ? 1 : 0) - (e.esq ? 1 : 0), praTras = eixo !== 0 && eixo === -a.lado, noChao = a.y <= 0;
  let pedido = a.buffer;
  if (pedido === 'especial1' && a.quem === 'saci' && a.bufferDir && podeUsar(a, 'sumico')) pedido = 'sumico';

  if (pedido === 'especial2' && FICHAS[a.quem].golpes.especial3 && a.bufferDir) pedido = 'especial3';   // direção junto = mergulho ou galope
  if (a.buffer === 'especial2' && e.baixo && FICHAS[a.quem].golpes.fase2 && podeUsar(a, 'fase2')) pedido = 'fase2';
  if (!a.fase2 && FICHAS[a.quem].golpes.fase2 && a.vida <= FASE2 && a.vida > 0) { a.fase2 = true; evento(l, 'fase2', { i }); }

  // fim do golpe: se há outro comando, sai antes da volta completa. Se não há, a volta termina suave.
  if (a.estado === 'golpe' && !a.golpe.ar && a.y <= 0) {
    const g = a.golpe, ultimo = g.fim || g.solta || g.vendaval?.fim || 0;
    if (a.q >= ultimo + (g.total - ultimo) * LIVRA && (eixo || e.cima || (pedido && podeUsar(a, pedido)))) { muda(a, 'livre', 'parado'); a.q = 1; }
  }
  if (a.estado === 'livre') {
    a.lado = Math.sign(r.x - a.x) || a.lado; a.agachado = false;
    a.defendendo = praTras || (e.baixo && praTras);
    if (pedido && podeUsar(a, pedido)) { a.defendendo = false; comeca(l, i, pedido); }
    else if (e.cima && (cimaNovo || a.q > 6)) { muda(a, 'pulo', 'pular', 45); a.vy = IMPULSO; a.vx = a.corre > 0 ? a.vx * .9 : eixo * f.velocidade * 1.25; a.corre = 0; a.defendendo = false; evento(l, 'pulo', { i }); }
    else if (arranca && !e.baixo) { a.corre = ARRANCADA.quadros; a.correDir = arranca; a.vx = arranca * (arranca === a.lado ? ARRANCADA.frente : ARRANCADA.tras); a.anim = 'andar'; a.q = 0; a.defendendo = false; evento(l, 'arrancada', { i }); }
    else if (a.corre > 0 && !e.baixo) { a.corre--; a.defendendo = false; a.vx *= .93; if (a.correDir !== a.lado && a.corre > 9) a.invencivel = Math.max(a.invencivel, 1); }
    else if (e.baixo) { a.corre = 0; if (a.anim !== 'agachar') { a.anim = 'agachar'; a.q = 0; } a.vx *= 1 - FREIA; a.agachado = true; }
    else if (eixo) { if (a.anim !== 'andar') { a.anim = 'andar'; a.q = 0; } a.vx += (eixo * f.velocidade * (praTras ? .75 : 1) - a.vx) * ACELERA; }
    else { if (a.anim !== 'parado') { a.anim = 'parado'; a.q = 0; } a.vx *= 1 - FREIA; if (Math.abs(a.vx) < .001) a.vx = 0; }
  } else if (a.estado === 'pulo') {
    if (eixo) a.vx += (eixo * f.velocidade * 1.25 - a.vx) * .05;      // um pouco de controle no ar
    if ((a.buffer === 'soco' || a.buffer === 'chute') && a.y > .15 && podeUsar(a, 'voadora')) { const vx = a.vx; comeca(l, i, 'voadora'); a.vx = vx; }
  } else if (a.estado === 'golpe') {
    const g = a.golpe, q = a.q;
    // emendar: se o golpe encostou, o próximo pode sair antes de este terminar
    if (a.tocou && g.segue && g.segue.includes(a.buffer) && q > g.ini + 1 && podeUsar(a, pedido) && !(pedido === 'soco' && ++a.socos > 2)) { a.lado = Math.sign(r.x - a.x) || a.lado; return comeca(l, i, pedido); }
    if (g.some && q === g.some) { a.escondido = true; evento(l, 'sumiu', { i }); }
    if (g.volta_em && q === g.volta_em) {        // reaparece do outro lado do rival, ou longe se pediu para trás
      const praFrente = a.bufferDir === a.lado;
      const atras = distCorpos(a, r) + .2; a.x = praFrente ? r.x + a.lado * atras : a.x - a.lado * 2.6;
      if (Math.abs(a.x) > ARENA) a.x = praFrente ? r.x - a.lado * atras : Math.sign(a.x) * ARENA;
      a.x = Math.max(-ARENA, Math.min(ARENA, a.x));
      a.lado = Math.sign(r.x - a.x) || a.lado; a.escondido = false; evento(l, 'reapareceu', { i });
    }
    // debaixo da terra: some do alcance e pode sair em outro lugar
    if (g.sob) { const antes = a.sob; a.sob = q >= g.sob[0] && q <= g.sob[1]; if (antes !== a.sob) evento(l, g.ceu ? 'ceu' : 'terra', { i, x: a.x, entra: a.sob }); }
    if (g.anda && q === g.anda.q) { const d = r.x - a.x; a.lado = Math.sign(d) || a.lado; a.x += Math.sign(d) * Math.min(Math.max(0, Math.abs(d) - (g.anda.antes || 0)), g.anda.max); }
    if (g.mira && q === g.mira.q) a.mira = a.x + a.lado * Math.max(g.mira.min, Math.min(g.mira.max, (r.x - a.x) * a.lado));
    if (g.corre && q > g.corre.ini && q <= g.corre.fim) {
      const s = x => galope(x / g.total * 1.5), parede = c => Math.abs(c.x) >= ARENA - .01;
      a.x += a.lado * g.corre.dist * (s(q) - s(q - 1)); a.vx = 0;
      // parede na frente, ou rival prensado nela: freia em vez de galopar no lugar
      if (q < g.corre.freia && ((parede(a) && a.x * a.lado > 0) || (parede(r) && r.x * a.lado > 0 && Math.abs(r.x - a.x) < distCorpos(a, r) + .05))) a.q = g.corre.freia;
    }
    if (g.sai_em && q === g.sai_em.q) {        // sai onde mergulhou, sem brotar em cima do rival
      a.x += a.lado * g.sai_em.dist; const perto = distCorpos(a, r) + .05, s = Math.sign(a.x - r.x) || a.lado;
      if (Math.abs(a.x - r.x) < perto) a.x = r.x + s * perto; if (Math.abs(a.x) > ARENA) { a.x = Math.sign(a.x) * ARENA; if (Math.abs(a.x - r.x) < perto) a.x = r.x - Math.sign(a.x) * perto; }
      a.lado = Math.sign(r.x - a.x) || a.lado;
    }
    if (g.vezes?.includes(q)) a.acertou = false;               // nova descarga do mesmo golpe
    if (g.alcance && !a.acertou && q >= g.ini && q <= g.fim) {
      const dx = (r.x - a.x) * a.lado, perto = g.volta ? Math.abs(dx) : dx, y = a.y + g.y;
      const pega = g.mira ? Math.abs(r.x - a.mira) <= g.mira.raio + extra(r) * .8 && r.y < g.mira.alto : perto > -.2 && perto <= g.alcance + .28 + extra(r) && y < topo(r) + .1 && y > r.y - .35;
      const fim = !g.vezes || q >= g.vezes.at(-1), bate = g.vezes ? { ...g, empurra: fim ? g.empurra : .012, derruba: g.seguidos && fim } : g;   // só a última descarga empurra
      if (pega && g.seguidos) r.combo = Math.min(r.combo, 1);
      if (pega)
        if (atinge(l, i, bate, r.x - Math.sign(r.x - a.x) * .25, Math.max(.4, y + (g.seguidos ? .6 : 0)))) { a.acertou = true; a.tocou = true; if (g.corre && r.estado === 'defesa' && a.q < g.corre.freia) a.q = g.corre.freia; }
    }
    // cabos: prendem no quadro certo, puxam o rival e dão um choque de cada vez; o último joga longe
    if (g.agarra) {
      const c = g.agarra, dx = (r.x - a.x) * a.lado;
      if (q === c.q && dx > 0 && dx <= c.alcance + extra(r) && r.y < .5 && r.estado !== 'nocaute') {
        if (r.defendendo) atinge(l, i, { dano: 8, trava: 18, empurra: .06 }, r.x - a.lado * .25, 1.1);
        else if (!r.invencivel && !r.escondido && !r.sob && r.estado !== 'queda') { a.prendeu = a.tocou = true; muda(r, 'dano', 'dano', 24); r.vx = 0; evento(l, 'agarrou', { i, x: r.x }); }
      }
      if (a.prendeu && r.estado !== 'dano') a.prendeu = false;
      if (a.prendeu) {
        const falta = a.x + a.lado * (c.perto + extra(r)) - r.x; r.x += Math.sign(falta) * Math.min(Math.abs(falta), .06);
        if (c.choques.includes(q)) { const ultimo = q === c.choques.at(-1); r.combo = Math.min(r.combo, 1); atinge(l, i, { dano: c.dano, trava: 16, empurra: ultimo ? .15 : 0, derruba: ultimo }, r.x, r.y + 1.1); l.pausa = ultimo ? 5 : 0; }
      }
    }
    // poças: a água se espalha, avisa, e só depois a corrente passa por ela. "pocas" guarda onde cada uma ficou
    if (g.pocas) {
      if (q === g.pocas) { a.pocas = [[a.x + a.lado * .5, .72], [a.x + a.lado * 1.35, .5], [a.x + a.lado * 2.05, .62], [r.x, .85], [a.x - a.lado * 1.1, .5]].map(([x, raio]) => ({ x, raio })); evento(l, 'pocas', { i }); }
      if (!a.acertou && q >= g.ini && q <= g.fim && r.y < .12 && a.pocas.some(p => Math.abs(p.x - r.x) < p.raio + .1 + extra(r) * .6)) if (atinge(l, i, g, r.x, r.y + .6)) a.acertou = a.tocou = true;
    }
    if (g.solta && (q === g.solta || g.soltas?.includes(q))) {
      if (g.projetil) {
        const vez = g.soltas ? (g.soltas.indexOf(q) + g.soltas.length + 1) % (g.soltas.length + 1) : 0;   // qual da sequência é este
        const p = p0 => p0.tipo === 'ciclone' && q === g.solta ? { ...p0, derruba: true, empurra: .15 } : p0, pj = p(g.projetil);
        l.projeteis.push({ id: l.proximoId++, dono: i, ...pj, golpe: { ...pj, forca: pj.forte ? 1 : forca(a) }, vez, y: (pj.ys ? pj.ys[vez] : pj.y) + (pj.vy ? a.y : 0), x: a.x + a.lado * (pj.sai ?? (pj.tipo === 'onda' ? .2 : .7)), vx: pj.v * a.lado, idade: 0, lado: a.lado });
        if (pj.mergulha) l.projeteis.at(-1).x = Math.max(-ARENA, Math.min(ARENA, a.x + a.lado * Math.max(pj.mergulha.min, Math.min(pj.mergulha.max, (r.x - a.x) * a.lado))));
        evento(l, 'soltou', { i, tipo2: pj.tipo, vez, x: a.x });
      } else if (g.canto) {
        evento(l, 'canto', { i, x: a.x, raio: g.canto.raio });
        // a voz passa pela guarda: é a resposta da Iara para quem só se defende
        if (Math.abs(r.x - a.x) <= g.canto.raio && !r.invencivel && !r.escondido && !r.sob && !['queda', 'nocaute', 'atordoado', 'dano'].includes(r.estado)) {
          r.vida = Math.max(1, r.vida - g.canto.dano); a.poder = Math.min(PODER, a.poder + 6);
          muda(r, 'atordoado', 'dano', g.canto.atordoa); r.combo = 0; r.defendendo = false; r.agachado = false; if (r.y <= 0) r.vx = 0; evento(l, 'atordoou', { i: 1 - i });
        }
      }
    }
    if (g.vendaval) {
      const v = g.vendaval;
      if (q === v.ini) evento(l, 'vendaval', { i, dur: v.fim - v.ini });
      if (q >= v.ini && q <= v.fim) {
        const dx = a.x + a.lado * (.9 + extra(r)) - r.x; if (Math.abs(dx) > .08 && !r.escondido && !r.sob) r.x += Math.sign(dx) * Math.min(Math.abs(dx), v.puxa * (r.defendendo ? .45 : 1));
        if ((q - v.ini) % v.cada === v.cada - 1 && Math.abs(r.x - a.x) < v.raio + extra(r) && r.y < 2.2) {
          const ultimo = q + v.cada > v.fim; r.combo = Math.min(r.combo, 1);
          atinge(l, i, { dano: v.dano, trava: 14, empurra: ultimo ? .16 : 0, derruba: ultimo, forte: true }, r.x, r.y + 1.1); l.pausa = 0;
        }
      }
    }
    if (g.ar ? noChao && q > 2 : q >= g.total) muda(a, g.ar || a.y <= 0 ? 'livre' : 'pulo', a.y <= 0 ? 'parado' : 'pular');
  } else if (a.estado === 'dano' || a.estado === 'atordoado' || a.estado === 'defesa') {
    if (a.estado === 'defesa') a.defendendo = praTras || a.q < a.dur;
    if (a.q >= a.dur) { a.combo = 0; muda(a, 'livre', 'parado'); }
  } else if (a.estado === 'queda' && a.q >= a.dur && noChao) {
    if (a.vida <= 0) muda(a, 'nocaute', 'queda'); else { muda(a, 'livre', 'parado'); a.invencivel = 22; a.combo = 0; }
  }
  if (!['livre', 'defesa'].includes(a.estado)) a.defendendo = false;
  if (a.estado !== 'livre' && a.estado !== 'defesa') a.agachado = false;
  if (a.estado === 'livre') a.socos = 0; else a.corre = 0;
}

function mover(l) {
  for (const a of l.lutadores) {
    a.x += a.vx;
    if (a.y > 0 || a.vy > 0) {
      a.y += a.vy; a.vy -= GRAVIDADE;
      if (a.y <= 0) { a.y = 0; a.vy = 0; if (a.estado === 'pulo' || (a.golpe && a.golpe.ar)) { muda(a, 'livre', 'parado'); a.vx *= .6; } evento(l, 'chao', { i: l.lutadores.indexOf(a) }); }
    }
    if (a.y <= 0 && !['livre'].includes(a.estado)) a.vx *= .86;   // atrito
  }
  const [a, b] = l.lutadores, junto = !a.escondido && !b.escondido && !a.sob && !b.sob && Math.abs(a.y - b.y) < 1.1 && a.estado !== 'nocaute' && b.estado !== 'nocaute';
  if (junto) {
    const s = Math.sign(b.x - a.x) || a.lado, falta = Math.min(.24, distCorpos(a, b) - Math.abs(b.x - a.x));   // afasta aos poucos, sem salto
    if (falta > 0) { a.x -= s * falta / 2; b.x += s * falta / 2; }
  }
  for (const c of l.lutadores) c.x = Math.max(-ARENA, Math.min(ARENA, c.x));
  if (junto) {                                                // quem está no canto não é empurrado para fora
    const s = Math.sign(b.x - a.x) || a.lado, falta = Math.min(.24, distCorpos(a, b) - Math.abs(b.x - a.x));
    if (falta > 0) { if (Math.abs(a.x) >= ARENA) b.x += s * falta; else a.x -= s * falta; }
  }
  for (const c of l.lutadores) c.x = Math.max(-ARENA, Math.min(ARENA, c.x));
}

function passoProjeteis(l) {
  for (const p of l.projeteis) {
    p.x += p.vx; p.idade++; if (p.vy) p.y += p.vy;
    const r = l.lutadores[1 - p.dono], caiu = p.vy && p.y < .3, pega = p.mergulha ? p.idade >= p.mergulha.ini && p.idade <= p.mergulha.fim && Math.abs(p.x - r.x) < p.raio + .3 + extra(r) * .6 : p.tipo === 'roda' ? Math.abs(Math.abs(p.x - r.x) - abreRoda(p)) < .35 + extra(r) * .5 && r.y < p.alto
      : caiu ? Math.abs(p.x - r.x) < p.espalha + .3 + extra(r) * .6 && r.y < .6 : Math.abs(p.x - r.x) < p.raio + .3 + extra(r) * .6 && (p.passa ? r.y < (p.alto || 1.05) : p.y - p.raio < topo(r) && p.y + p.raio > r.y);
    if (!p.bateu && pega && atinge(l, p.dono, { ...p.golpe, projetil: true }, p.tipo === 'roda' ? r.x : p.x, p.passa ? r.y + 1 : p.y)) {
      p.bateu = true; if (!p.passa && !p.mergulha) { p.fim = true; evento(l, 'estourou', { x: p.x, y: p.y, tipo2: p.tipo }); }
    }
    if (caiu && !p.fim) { p.fim = true; evento(l, 'estourou', { x: p.x, y: .3, tipo2: p.tipo }); }
    if (Math.abs(p.x) > ARENA + 2.5 || p.idade >= p.dur) p.fim = true;
  }
  // dois poderes que se cruzam se anulam; a onda passa por cima dos pequenos
  for (const p of l.projeteis) for (const o of l.projeteis) if (p.dono < o.dono && !p.fim && !o.fim && !p.mergulha && !o.mergulha && Math.abs(p.x - o.x) < .5) {
    for (const z of [p, o]) if (!z.passa) { z.fim = true; evento(l, 'estourou', { x: z.x, y: z.y, tipo2: z.tipo }); }
  }
  l.projeteis = l.projeteis.filter(p => !p.fim);
}

// Avança UM quadro. entradas = [botões do jogador 1, botões do jogador 2]
export function passo(l, entradas) {
  l.eventos = [];
  if (l.pausa > 0) {                                          // congela no impacto, mas sem perder botões apertados
    l.pausa--;
    l.lutadores.forEach((a, i) => { for (const b of BOTOES) if (entradas[i][b] && !a.antes[b]) { a.buffer = b; a.bufferQ = GUARDA_COMANDO; a.bufferDir = (entradas[i].dir ? 1 : 0) - (entradas[i].esq ? 1 : 0); a.antes[b] = true; } });
    return l;
  }
  l.faseQ++;
  const lutando = l.fase === 'luta', nada = semEntrada();
  l.lutadores.forEach((_, i) => passoLutador(l, i, lutando ? entradas[i] : nada));
  mover(l); passoProjeteis(l);
  if (l.fase === 'entrada') { if (l.faseQ === 1) evento(l, 'round', { n: l.round }); if (l.faseQ === 80) { l.fase = 'luta'; l.faseQ = 0; evento(l, 'lutem'); } }
  else if (lutando) {
    l.tempo--;
    const [a, b] = l.lutadores, ko = a.vida <= 0 || b.vida <= 0;
    if (ko || l.tempo <= 0) {
      l.fase = 'fim'; l.faseQ = 0; l.vencedor = Math.abs(a.vida - b.vida) < .01 ? -1 : a.vida > b.vida ? 0 : 1;
      if (l.vencedor >= 0) l.lutadores[l.vencedor].vitorias++;
      l.projeteis = l.projeteis.filter(p => p.passa); evento(l, ko ? 'nocaute' : 'tempo', { vencedor: l.vencedor });
    }
  } else if (l.fase === 'fim') {
    const v = l.lutadores[l.vencedor];
    if (l.faseQ >= 70 && v && v.estado === 'livre') { muda(v, 'vitoria', 'vitoria', 150); v.vx = 0; }
    if (l.faseQ >= 230) {
      if (v && v.vitorias >= l.paraVencer) { l.fase = 'acabou'; evento(l, 'acabou', { vencedor: l.vencedor }); }
      else novoRound(l);
    }
  }
  return l;
}
