// JOGO: junta tudo. A cada quadro: lê os botões -> as regras decidem -> o palco desenha.
import { novaLuta, passo, FICHAS, PODER, podeUsar } from './luta/regras.js';
import { novaCpu } from './luta/cpu.js';
import { Palco } from './visual/palco.js';
import { carregaBoneco } from './visual/bonecos.js';
import { le, ligaToque, LETRAS, guia, ativo, solta } from './entrada.js';
import { ligaSom, toca, trocaMudo } from './som.js';
import { criaJornada } from './jornada.js';
const $ = id => document.getElementById(id), corpo = document.body;
const op = { quem: 'mula', rival: 'saci', modo: 'sozinho', nivel: 'facil', arena: 'cordel' };
try { const s = JSON.parse(localStorage.getItem('luta-opcoes') || '{}'); for (const k in op) if (document.querySelector(`[data-op="${k}"][data-v="${s[k]}"]`)) op[k] = s[k]; } catch { /* sem memória, usa o padrão */ }
// A chefe só aparece depois que a pessoa vence os quatro (decisão do Rafael). As vitórias ficam guardadas neste navegador.
const HEROIS = ['iara', 'saci', 'boitata', 'mula']; let vencidos = [];
try { vencidos = JSON.parse(localStorage.getItem('luta-vencidos') || '[]').filter(q => HEROIS.includes(q)); } catch { /* sem memória, começa do zero */ }
const chefeLivre = () => HEROIS.every(q => vencidos.includes(q));
// CONFIGURAÇÕES DE ACESSIBILIDADE: ficam guardadas neste navegador. Tudo começa desligado ou no tamanho normal: o visual do jogo não muda para quem não mexe.
const cfg = { calmo: 'nao', numeros: 'nao', tam: 'medio', lado: 'direita' };
try { const s = JSON.parse(localStorage.getItem('luta-config') || '{}'); for (const k in cfg) if (document.querySelector(`[data-cfg="${k}"][data-v="${s[k]}"]`)) cfg[k] = s[k]; } catch { /* sem memória, usa o padrão */ }
function aplicaCfg() {
  corpo.classList.toggle('calmo', cfg.calmo === 'sim'); corpo.classList.toggle('numeros', cfg.numeros === 'sim'); corpo.classList.toggle('canhoto', cfg.lado === 'esquerda'); corpo.dataset.tam = cfg.tam;
  document.querySelectorAll('[data-cfg]').forEach(b => b.setAttribute('aria-pressed', cfg[b.dataset.cfg] === b.dataset.v)); palco?.poeCalmo(cfg.calmo === 'sim'); $('calmoJa').textContent = cfg.calmo === 'sim' ? 'Menos clarões: ligado' : 'Ligar menos clarões';
}
function mudaCfg(k, v) { cfg[k] = v; try { localStorage.setItem('luta-config', JSON.stringify(cfg)); } catch { /* tudo bem */ } aplicaCfg(); }
let palco, bonecos, luta, cpu, tela = 'carregando', acumulado = 0, antes = 0, pausado = false, avisoT = 0;

const soToque = () => matchMedia('(pointer:coarse)').matches, dedo = () => soToque() && op.modo === 'sozinho';
// ordem dos desenhos na tira golpes-<quem>.webp
const ORDEM = ['soco', 'chute', 'voadora', 'especial1', 'sumico', 'especial2', 'especial3', 'forte'];
const separa = mudou => { if (op.rival === 'elecutror' && (!chefeLivre() || op.modo === 'dois')) op.rival = HEROIS.find(q => q !== op.quem); if (op.quem === op.rival) op[mudou === 'rival' ? 'quem' : 'rival'] = ['iara', 'saci', 'boitata', 'mula'].find(q => q !== op[mudou === 'rival' ? 'rival' : 'quem']); };   // cada um tem um só corpo 3D, então os dois precisam ser diferentes
function mostra(t) { tela = t; corpo.dataset.tela = t; ativo.sim = t === 'luta' && !pausado; solta(); confereGiro(); }
function desenhaOpcoes() {
  if (soToque()) op.modo = 'sozinho'; $('modos').hidden = soToque();   // dois jogadores precisam de um teclado
  corpo.dataset.modo = op.modo; corpo.classList.toggle('toque', dedo());
  document.querySelectorAll('[data-op]').forEach(b => b.setAttribute('aria-pressed', op[b.dataset.op] === b.dataset.v)); $('niveis').hidden = op.modo === 'dois';
  $('chefe').hidden = op.modo === 'dois'; $('chefeBotao').disabled = !chefeLivre(); texto($('chefeAviso'), chefeLivre() ? '' : `Vença os quatro para liberar: ${vencidos.length}\u00a0de\u00a04`);
  $('rivalRotulo').textContent = op.modo === 'dois' ? 'Jogador 2 luta com' : 'Contra'; $('titulo').textContent = `${FICHAS[op.quem].nome} contra ${FICHAS[op.rival].nome}`;
  $('quemRotulo').textContent = op.modo === 'dois' ? 'Jogador 1 luta com' : 'Você luta com'; montaComandos();
}
// Baixa só o cenário escolhido. Enquanto ele não chega, o anterior continua na tela e o botão de lutar espera.
async function trocaCenario() {
  const qual = op.arena, aviso = $('arenaAviso'); trava('arena', true); aviso.textContent = 'Preparando o cenário…';
  try { await palco.cenario(qual); if (qual === op.arena) aviso.textContent = ''; }
  catch (e) { console.error(e); if (qual === op.arena) aviso.textContent = 'Não consegui baixar esse cenário. Toque nele de novo.'; }
  if (qual === op.arena) trava('arena', false);
}
// A chefe pesa 10 MB, então só é baixada quando alguém a escolhe. Enquanto isso, o rival anterior fica na tela.
// quem pediu (menu ou jornada) recebe a porcentagem em "contaChefe".
let baixandoChefe, contaChefe; const contaNoMenu = p => { if (op.rival === 'elecutror') texto($('chefeAviso'), `Baixando: ${p}%`); };
function trazChefe(conta = contaNoMenu) {
  contaChefe = conta;
  return baixandoChefe ??= (async () => { const b = await carregaBoneco('elecutror', n => contaChefe(Math.min(100, Math.round(n / 10.3e4)))); palco.ligaElecutror(b); bonecos.elecutror = b; })().catch(e => { baixandoChefe = null; throw e; });
}
async function escolheRival() {
  if (op.rival !== 'elecutror' || bonecos.elecutror) { trava('chefe', false); menu(); return; }
  trava('chefe', true);
  try { await trazChefe(); desenhaOpcoes(); trava('chefe', false); if (tela === 'menu') menu(); }
  catch (e) { console.error(e); baixandoChefe = null; texto($('chefeAviso'), 'Não consegui baixar a Elecutror. Toque nela de novo.'); if (op.rival !== 'elecutror') trava('chefe', false); }
}
// o botão de lutar espera por tudo o que ainda está chegando: cenário e chefe
const esperas = new Set(); function trava(o, v) { esperas[v ? 'add' : 'delete'](o); $('lutar').disabled = esperas.size > 0; }
function montaComandos() {
  const toque = dedo(), letras = LETRAS[op.modo], quem = [op.quem, op.rival];
  const cartao = (q, L, titulo) => {
    const g = FICHAS[q].golpes, li = (t, nome, texto) => `<li>${t[0] === '<' ? t : `<kbd>${t}</kbd>`}<span><b>${nome}</b> ${texto}</span></li>`;
    // no celular, no lugar da letra vai o desenho do botão
    // a sequência do mesmo botão, escrita a partir das regras: se um golpe mudar lá, o texto muda junto
    const combo = b => { const n = []; let x = g[b]; while (x.prox) n.push((x = g[x.prox]).nome); return n.length ? ` Aperte ${n.length > 1 ? 'três' : 'duas'} vezes para o combo: ${n.join(' e ')}.` : ''; };
    const ic = n => `<span class="golpe" style="--n:${ORDEM.indexOf(n)}"></span>`, k = b => toque ? ic(b) : L[b], pulo = toque ? ic('voadora') : 'No pulo', lado = (n, b) => toque ? ic(n) : 'Direção + ' + L[b], NP = toque ? 'No pulo. ' : '', DL = toque ? 'Com o direcional para o lado. ' : '';
    return `<section class="${q}"><h3>${titulo}</h3><ul>${li(toque ? 'Direcional' : L.mover, 'Mover', 'Para cima pula, para baixo agacha.')}${li(k('soco'), g.soco.nome || 'Soco', (q === 'mula' ? 'Racha o chão até o rival. Pega até quem está agachado; dá para pular.' : 'Rápido. Quem agacha escapa.') + combo('soco'))}${li(k('chute'), g.chute.nome || 'Chute', (q === 'mula' ? 'O solo derrete embaixo do rival e estoura em magma. Quem sai do lugar escapa.' : q === 'saci' ? 'Rente ao chão. Pega quem agacha; dá para pular.' : 'Mais longe e mais forte.') + combo('chute'))}` + (q === 'mula'
      ? li(pulo, g.voadora.nome, NP + 'Casco ou brasa no ar: atira o fogo para baixo, na diagonal.') + li(k('especial1'), g.especial1.nome, 'Um coice que atira três pedras de uma vez. Demora 3 segundos para voltar.') + li(k('especial2'), g.especial2.nome, 'Pula para fora do cenário e cai onde o rival estava. A sombra avisa.') + li(lado('especial3', 'especial2'), g.especial3.nome, DL + 'Investida em linha reta. Defesa ou parede fazem ela parar.') + li(k('forte'), g.forte.nome, 'Com a barra amarela cheia. Anoitece e uma roda de fogo se abre para os dois lados. Dá para pular.')
      : q === 'boitata'
      ? li(pulo, g.voadora.nome, NP + 'Mordida ou bote no ar: cai de cima sobre o rival, entra no chão e sai do outro lado. Demora 4 segundos para voltar.') + li(k('especial1'), g.especial1.nome, 'Uma bola de fogo forte, de longe. Demora 3 segundos para voltar.') + li(k('especial2'), g.especial2.nome, 'Entra na terra, sai perto do rival e sobe girando. Demora 5 segundos para voltar.') + li(k('forte'), g.forte.nome, 'Com a barra amarela cheia. Três colunas de fogo atravessam a arena.')
      : q === 'iara'
      ? li(pulo, g.voadora.nome, NP + 'Em teste. Lâmina ou chute no ar: a água vira um peixe gigante que cai onde o rival estava. Demora 4 segundos para voltar.') + li(k('especial1'), g.especial1.nome, 'Joga uma bolha de água de longe. Demora 2,5 segundos para voltar.') + li(k('especial2'), g.especial2.nome, 'Atordoa quem está perto, mesmo defendendo. Demora 12 segundos para voltar.') + li(k('forte'), g.forte.nome, 'Com a barra amarela cheia. Dá para pular por cima dela.')
      : li(pulo, g.voadora.nome, NP + 'Sopro ou rasteira no ar: desce com uma broca de vento no pé.') + li(k('especial1'), g.especial1.nome, 'Gira e acerta em volta.') + li(lado('sumico', 'especial1'), g.sumico.nome, DL + 'Some e reaparece atrás do rival, ou longe dele se for para trás. Precisa do gorro.') + li(k('especial2'), g.especial2.nome, 'Rajada que empurra de longe. Demora 2,5 segundos para voltar.') + li(k('forte'), g.forte.nome, 'Com a barra amarela cheia. Puxa o rival para o redemoinho.')) + '</ul></section>';
  };
  $('comandos').innerHTML = letras.map((L, i) => cartao(quem[i], L, (op.modo === 'dois' ? `Jogador ${i + 1}: ` : 'Você: ') + FICHAS[quem[i]].nome)).join('');
  if (op.rival === 'elecutror') { const g = FICHAS.elecutror.golpes, li = (n, t) => `<li><b>${g[n].nome}</b><span>${t}</span></li>`; $('comandos').innerHTML += `<section class="elecutror"><h3>Elecutror: como escapar</h3><ul>${li('especial1', 'Luz vermelha juntando na testa: agache, e o raio passa por cima.')}${li('especial2', 'Os cabos saem das costas: pule, defenda ou ande para trás.')}${li('especial3', 'Os sete monitores acendem: defenda, ou pule para fugir de parte dos tiros.')}${li('chute', 'Quatro descargas de perto, uma por mão: defenda ou se afaste.')}${li('fase2', 'Só com a vida pela metade. A água se espalha e depois dá choque: pule na hora ou saia das poças.')}${li('forte', 'Ela abre os braços, a arena escurece e puxa você: defenda até acabar e revide.')}</ul></section>`; }
}
function comeca() {
  ligaSom(); luta = novaLuta(op.quem, op.rival); cpu = op.modo === 'sozinho' ? novaCpu(op.nivel) : null; palco.poeBonecos([bonecos[op.quem], bonecos[op.rival]]); pausado = false; corpo.classList.remove('pausa');
  luta.lutadores.forEach((a, i) => { const p = $('l' + i); p.className = 'lado ' + a.quem; p.querySelector('.nome').textContent = a.quem === 'mula' && innerWidth < 481 ? 'Mula' : FICHAS[a.quem].nome; p.querySelector('.quem').textContent = cpu ? (i ? 'Computador' : 'Você') : 'Jogador ' + (i + 1); fantasma[i] = 100;
    // uma plaquinha por poder que recarrega: cheia = pronto
    const g = FICHAS[a.quem].golpes, gente = !cpu || i === 0; montaGuia(i, gente ? g : null, a.quem);
    recargas[i] = (gente && !dedo() ? [] : Object.keys(g)).filter(n => g[n].recarga).map(n => { const s = document.createElement('span'), f = document.createElement('i'), t = document.createElement('b'); t.textContent = g[n].nome; s.append(f, t); return { n, s, f, total: g[n].recarga }; }); p.querySelector('.recargas').replaceChildren(...recargas[i].map(r => r.s)); });
  mostra('luta'); acumulado = 0; montaBotoesToque();
}
// GUIA DE TECLAS: no pé da tela, cada golpe com a tecla dele. É como a legenda do controle remoto: ninguém decora, só olha.
// A plaquinha enche enquanto o poder recarrega e pisca quando o golpe sai, para a pessoa ligar a tecla ao que aconteceu.
const guias = [[], []];
function montaGuia(i, g, quem) {
  const caixa = $('guia' + i); caixa.className = 'guia ' + quem; caixa.hidden = !g; guias[i] = []; if (!g) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  guias[i] = guia(op.modo, i, g).map(r => { const s = el('span', 'tecla'), f = el('i'), k = el('kbd', '', r.tecla), pl = el('span', 'placa'); pl.append(f, el('b', '', r.nome)); if (r.mais) s.append(el('small', '', r.mais === 'pulo' ? 'no pulo' : 'lado +')); s.append(k, pl); return { ...r, s, f, b: pl.lastChild, total: g[r.n].recarga || 0 }; });
  const d = el('span', 'tecla defesa'); d.append(el('small', '', 'para trás'), el('b', '', 'Defender')); caixa.replaceChildren(...guias[i].map(r => r.s), d);
}
function atualizaGuia(a, i) {
  for (const r of guias[i]) { const cheio = r.n === 'forte' ? a.poder / PODER : r.total ? 1 - (a.recarga[r.n] || 0) / r.total : 1, falta = cheio < 1 || (r.n === 'sumico' && a.semGorro > 0); r.f.style.transform = `scaleX(${cheio})`; r.b.dataset.falta = cheio >= 1 ? '' : r.n === 'forte' ? Math.floor(cheio * 100) + '%' : Math.ceil(a.recarga[r.n] / 60) + ' s'; r.s.classList.toggle('espera', falta); r.s.classList.toggle('pronto', r.n === 'forte' && !falta); }
}
function piscaGuia(i, n) { const r = guias[i].find(r => r.n === n); if (!r) return; r.s.classList.remove('usou'); void r.s.offsetWidth; r.s.classList.add('usou'); }
// põe os dois lutadores parados, lado a lado, atrás do menu ou do texto da jornada
function posa() {
  luta = novaLuta(op.quem, op.rival); const afasta = [op.quem, op.rival].includes('boitata') ? 1.35 : [op.quem, op.rival].includes('mula') ? 1.25 : 1.05; luta.lutadores[0].x = -afasta; luta.lutadores[1].x = afasta;
  palco.poeBonecos([bonecos[op.quem], bonecos[op.rival]]); pausado = false; corpo.classList.remove('pausa');
}
function menu() {
  if (jornada.ativa) { jornada.sai(); Object.assign(op, soltas); desenhaOpcoes(); trocaCenario(); }   // devolve as escolhas que a pessoa tinha no menu
  if (!bonecos[op.rival]) { op.rival = HEROIS.find(q => q !== op.quem); desenhaOpcoes(); } posa(); mostra('menu');
}
// JORNADA: o que ela pode pedir ao jogo. As escolhas do menu ficam guardadas em "soltas" e voltam quando a jornada termina.
let soltas = null; const jornada = criaJornada({
  op, mostra, trazChefe, menu: () => menu(),
  entra() { soltas = { ...op }; op.modo = 'sozinho'; },
  async cena(quem, rival, arena, pose) { Object.assign(op, { quem, rival, arena }); desenhaOpcoes(); posa(); if (pose) luta.lutadores.forEach(a => { a.anim = pose; }); await palco.cenario(arena); },
  luta(quem, rival) { Object.assign(op, { quem, rival }); desenhaOpcoes(); comeca(); },
  comoLutar: () => soToque() ? 'O direcional anda, pula e agacha. Para defender, segure para o lado contrário ao rival. O desenho de cada botão mostra o golpe que vai sair.' : 'Ande com A e D, pule com W e agache com S. Para defender, segure para o lado contrário ao rival. As teclas dos golpes ficam no pé da tela.',
});
function pausa(v) { if (tela !== 'luta') return; pausado = v; corpo.classList.toggle('pausa', v); if (v) texto($('fps'), palco.resumo()); ativo.sim = !v; solta(); if (v) $('continuar').focus(); }

const recargas = [[], []], fantasma = [100, 100], barras = [0, 1].map(i => { const p = $('l' + i); return { vida: p.querySelector('.vida i'), num: p.querySelector('.num'), dano: p.querySelector('.vida em'), poder: p.querySelector('.poder i'), caixa: p.querySelector('.poder'), pontos: p.querySelectorAll('.pontos span'), estado: p.querySelector('.estado') }; });
const texto = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function placar(dt) {
  luta.lutadores.forEach((a, i) => {
    const b = barras[i]; if (fantasma[i] < a.vida) fantasma[i] = a.vida; else if (a.estado === 'livre' || luta.fase !== 'luta') fantasma[i] += (a.vida - fantasma[i]) * Math.min(1, dt * 5);
    b.vida.style.transform = `scaleX(${a.vida / 100})`; if (cfg.numeros === 'sim') texto(b.num, String(Math.ceil(a.vida))); b.dano.style.transform = `scaleX(${fantasma[i] / 100})`; b.poder.style.transform = `scaleX(${a.poder / PODER})`; b.caixa.classList.toggle('cheio', a.poder >= PODER); b.pontos.forEach((p, n) => p.classList.toggle('ganho', a.vitorias > n));
    atualizaGuia(a, i);
    for (const r of recargas[i]) { const falta = a.recarga[r.n] || 0; if (r.n === 'fase2') r.s.hidden = !a.fase2; r.f.style.transform = `scaleX(${1 - falta / r.total})`; r.s.classList.toggle('espera', falta > 0); }
    texto(b.estado, a.repete > 1 ? 'Golpe repetido: mais fraco' : a.semGorro ? 'Sem gorro: não pode sumir' : a.estado === 'atordoado' ? 'Atordoado' : a.poder >= PODER ? 'Golpe forte pronto' : '');
  });
  texto($('tempo'), String(Math.ceil(luta.tempo / 60))); if (avisoT > 0 && (avisoT -= dt) <= 0) $('aviso').className = '';
  if (dedo()) atualizaBotoes(luta.lutadores[0], dt);
}
// BOTÕES DO CELULAR: o desenho mostra o golpe que vai sair agora, e muda quando a pessoa pula ou segura uma direção
let nomeT = 0;
function atualizaBotoes(a, dt) {
  const g = FICHAS[a.quem].golpes, noAr = a.y > .15, lado = $('direcional').dataset.lado === '1';
  if (nomeT > 0 && (nomeT -= dt) <= 0) $('nomeGolpe').className = '';
  for (const b of botoes) {
    const n = b.el.dataset.b, q = noAr && (n === 'soco' || n === 'chute') ? 'voadora' : lado && n === 'especial2' && g.especial3 ? 'especial3' : lado && n === 'especial1' && g.sumico && a.semGorro <= 0 ? 'sumico' : n;
    if (b.q !== q) { b.q = q; const nome = g[q].nome || { soco: 'Soco', chute: 'Chute', voadora: 'Voadora' }[q]; b.el.style.setProperty('--n', ORDEM.indexOf(q)); b.el.setAttribute('aria-label', nome); }
    const c = q === 'forte' ? a.poder / PODER : g[q].recarga ? 1 - (a.recarga[q] || 0) / g[q].recarga : 1, cheio = c >= 1;
    if (b.c !== c) { b.c = c; b.aceso.style.setProperty('--c', Math.max(0, Math.min(1, c))); }
    if (b.cheio !== cheio) { b.el.classList.toggle('carrega', !cheio); b.el.classList.toggle('volta', cheio && b.cheio === false); b.cheio = cheio; }
    if (cfg.numeros === 'sim') texto(b.conta, cheio ? '' : q === 'forte' ? Math.floor(c * 100) + '%' : String(Math.ceil(a.recarga[q] / 60)));
    b.el.classList.toggle('cheio', q === 'forte' && cheio);
    b.el.classList.toggle('fora', q !== 'forte' && cheio && !podeUsar(a, q));   // pronto, mas proibido agora (exemplo: segundo projétil antes de o primeiro sumir)
  }
}
function mostraNome(n) { const g = FICHAS[op.quem].golpes[n]; texto($('nomeGolpe'), g.nome || { soco: 'Soco', chute: 'Chute', voadora: 'Voadora' }[n]); $('nomeGolpe').className = 'on'; nomeT = .9; }
// as peças de madeira são buscadas já no menu: na hora da luta estão prontas, sem aparecer de repente
// eslint-disable-next-line no-unused-vars -- a lista segura as imagens na memória: sem ela, o navegador poderia descartá-las
const PECAS = ['barra', 'barra-elecutror', 'tecla', 'placa', 'anel', ...HEROIS.map(q => 'golpes-' + q), 'botao-aceso', 'botao-fundo', ...[...HEROIS, 'elecutror'].map(q => 'simbolo-' + q)].map(n => { const im = new Image(); im.src = `interface/${n}.webp`; return im; });
let botoes; function montaBotoesToque() {
  const quem = op.quem; $('botoes').className = quem; $('nomeGolpe').className = '';
  botoes = [...$('botoes').children].map(el => { el.className = ''; return { el, aceso: el.querySelector('.aceso'), conta: el.querySelector('.conta') }; });
}
// CELULAR EM PÉ: o jogo pede para virar já na tela inicial, e a luta espera. Se em 4 segundos a tela não girou,
// aparece a explicação da trava de rotação, com a saída para quem não consegue girar.
let emPe = false, travaT; function confereGiro() {
  folgas(); const v = soToque() && ['menu', 'historia', 'luta', 'fim'].includes(tela) && innerHeight > innerWidth && !emPe, antes = corpo.classList.contains('virar'); if (v === antes) return;
  corpo.classList.toggle('virar', v); ativo.sim = tela === 'luta' && !pausado && !v; solta(); clearTimeout(travaT); $('trava').className = ''; if (v) travaT = setTimeout(() => { $('trava').className = 'on'; }, 4000);
  if (!v && tela === 'luta' && luta.fase === 'luta' && !emPe) pausa(true);   // virou no meio da luta: volta pela pausa, sem susto
}
// Deitado, o Chrome do iPhone já tira o recorte da câmera e a barra lateral da página (sobra bem menos largura que a do aparelho), mas continua informando o recorte.
// Sem esta conta o espaço seria descontado duas vezes.
const regua = document.createElement('div'); regua.style.cssText = 'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)'; corpo.append(regua);
function folgas() {
  const e = getComputedStyle(regua), recorte = Math.max(parseFloat(e.paddingLeft), parseFloat(e.paddingRight)) || 0, sumiu = Math.max(screen.width, screen.height) - innerWidth, r = document.documentElement.style;
  if (recorte && innerWidth > innerHeight && sumiu >= recorte + 40) { r.setProperty('--sl', '0px'); r.setProperty('--sr', '0px'); } else { r.removeProperty('--sl'); r.removeProperty('--sr'); }
}
matchMedia('(orientation:portrait)').addEventListener('change', confereGiro);
addEventListener('resize', confereGiro);
function avisa(t, dur = 1.1, classe = '') { const a = $('aviso'); a.textContent = t; a.className = ''; void a.offsetWidth; a.className = 'on ' + classe; avisoT = dur; }
function anuncia(e) {
  const nome = i => FICHAS[luta.lutadores[i].quem].nome;
  if (e.tipo === 'round') avisa('Round ' + e.n, 1); else if (e.tipo === 'lutem') avisa('Lutem!', .7); else if (e.tipo === 'nocaute') avisa('Nocaute!', 1.4, 'forte'); else if (e.tipo === 'tempo') avisa(e.vencedor < 0 ? 'Empate' : 'Acabou o tempo', 1.4);
  else if (e.tipo === 'golpe') { piscaGuia(e.i, FICHAS[luta.lutadores[e.i].quem].golpes[e.nome].de || e.nome); if (e.i === 0 && dedo()) mostraNome(e.nome); }
  else if (e.tipo === 'forteComeca') avisa(FICHAS[luta.lutadores[e.i].quem].golpes.forte.nome, 1, luta.lutadores[e.i].quem);
  else if (e.tipo === 'fase2') avisa('Sobrecarga', 1.1, 'elecutror');
  else if (e.tipo === 'acertou' && e.combo > 1) { const c = $('combo' + e.i); c.textContent = e.combo + ' golpes'; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
  else if (e.tipo === 'acabou') { texto($('vencedor'), nome(e.vencedor) + ' venceu'); $('fim').className = 'painel moldura ' + luta.lutadores[e.vencedor].quem; $('fimAviso').textContent = '';
    if (cpu && e.vencedor === 0) { const antes = chefeLivre(), r = luta.lutadores[1].quem; if (HEROIS.includes(r) && !vencidos.includes(r)) { vencidos.push(r); try { localStorage.setItem('luta-vencidos', JSON.stringify(vencidos)); } catch { /* tudo bem */ } }
      if (r === 'elecutror') texto($('fimAviso'), 'A chefe da EarthCorp caiu.'); else if (!chefeLivre()) texto($('fimAviso'), `${vencidos.length} de 4 vencidos. Vença todos para chegar à chefe.`); else if (!antes) texto($('fimAviso'), 'Os quatro foram vencidos. A Elecutror despertou.'); }
    if (jornada.ativa) texto($('fimAviso'), jornada.acabou(e.vencedor === 0));
    $('irChefe').hidden = !(!jornada.ativa && cpu && e.vencedor === 0 && chefeLivre() && luta.lutadores[1].quem !== 'elecutror'); desenhaOpcoes(); mostra('fim'); ['irChefe', 'seguirJornada', 'revanche'].map($).find(b => !b.hidden).focus(); }
}
function umPasso(ent) {
  for (const o of [...luta.lutadores, ...luta.projeteis]) { o.ax = o.x; o.ay = o.y; }   // onde cada um estava, para desenhar o meio do caminho
  passo(luta, ent); for (const e of luta.eventos) { const d = e.i === undefined ? e : { ...e, quem: luta.lutadores[e.i].quem }; palco.acontece(luta, d); toca(d); anuncia(d); }
}
// quantos pixels de baixo estão cobertos (menu ou botões de toque): a câmera sobe os lutadores para não ficarem escondidos
let medida = 0, medidaEm = -1, lados = 0, topo = 0; function rodape() {
  const agora = performance.now(); if (agora - medidaEm > 250 || tela !== rodape.tela) { rodape.tela = tela; medidaEm = agora; const c = $('direcional').offsetHeight; const empe = tela === 'menu' && innerWidth <= 760 && innerHeight > innerWidth; lados = tela === 'menu' && !empe ? ($('ladoQuem').offsetWidth + $('ladoRival').offsetWidth + 60) / innerWidth : 0; topo = tela === 'fim' || tela === 'menu' ? (tela === 'menu' ? $('topo') : document.querySelector('#l0 .base')).getBoundingClientRect().bottom / innerHeight : 0;
    medida = tela === 'menu' ? innerHeight - (empe ? $('ladoQuem').getBoundingClientRect().top : $('mesa').getBoundingClientRect().top - Math.min(34, innerWidth * .025)) : tela === 'fim' ? $('fim').offsetHeight * .9 : tela === 'historia' ? $('historia').offsetHeight * .9 : c && tela === 'luta' ? (innerHeight > innerWidth ? $('botoes').offsetHeight + 20 : -innerHeight * .07) : $('guias').offsetHeight * .8; }
  return Math.min(.78, medida / innerHeight);
}
// celular deitado: quanto da largura sobra entre os controles, e para que lado a cena precisa andar (muda com o tamanho dos botões e com o lado)
let pertoEm = -1, pertoV = null; function perto() {
  if (tela !== 'luta' || !dedo() || innerWidth <= innerHeight) return null; const agora = performance.now(); if (pertoV && agora - pertoEm < 250) return pertoV; pertoEm = agora;
  const d = $('direcional').offsetWidth, b = $('botoes').offsetWidth; const hud = Math.max(...['#l0 .base', '#l0 .vida'].map(q => document.querySelector(q).getBoundingClientRect().bottom)) / innerHeight; return pertoV = { hud, livre: Math.max(.5, 1 - (d + b) / innerWidth + .07), lado: (b - d) / innerWidth * (cfg.lado === 'esquerda' ? -1 : 1) };
}
// o que a câmera precisa saber da tela neste instante
const camera = () => ({ alfa: tela === 'luta' ? Math.min(1, acumulado * 60) : 1, menu: tela === 'menu' || tela === 'historia', rodape: rodape(), lados, topo, perto: perto() });
function quadro(agora) {
  if (!window.__parado) requestAnimationFrame(quadro); const dt = Math.min(.1, (agora - antes) / 1000 || 0); antes = agora; if (tela === 'carregando') return;
  if (tela === 'luta' && !pausado && !corpo.classList.contains('virar')) {
    // relógio fixo de 60 passos por segundo: a luta anda igual em tela rápida ou lenta
    acumulado = Math.min(acumulado + dt, 5 / 60);
    while (acumulado >= 1 / 60 && tela === 'luta') { acumulado -= 1 / 60; const ent = le(op.modo); if (cpu) ent[1] = cpu(luta, 1); umPasso(ent); }
    placar(dt);
  }
  if (!pausado) { palco.atualiza(luta, dt, camera()); palco.desenha(); palco.regulaQualidade(dt); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-op]'); if (!b || b.disabled) return; op[b.dataset.op] = b.dataset.v; separa(b.dataset.op); if (b.dataset.v === 'elecutror' && op.arena !== 'earthcorp') { op.arena = 'earthcorp'; if (palco) trocaCenario(); }   // ela luta em casa; dá para trocar depois
  try { localStorage.setItem('luta-opcoes', JSON.stringify(op)); } catch { /* tudo bem */ } desenhaOpcoes(); if (tela === 'menu' && /quem|rival|modo/.test(b.dataset.op)) escolheRival(); if (b.dataset.op === 'arena' && palco) trocaCenario(); });
$('irChefe').onclick = () => { menu(); $('chefeBotao').click(); };
$('lutar').onclick = $('revanche').onclick = $('recomecar').onclick = comeca; $('trocar').onclick = $('sair').onclick = menu; $('continuar').onclick = () => pausa(false); $('pausar').onclick = () => pausa(true);
$('ajuda').onclick = () => { corpo.classList.add('ajuda'); $('fechaAjuda').focus(); }; $('ajudaPausa').onclick = $('ajuda').onclick; $('fechaAjuda').onclick = () => corpo.classList.remove('ajuda');
$('verTeclas').onclick = () => { const v = !corpo.classList.toggle('semGuia'); $('verTeclas').textContent = v ? 'Teclas na tela: sim' : 'Teclas na tela: não'; $('verTeclas').setAttribute('aria-pressed', v); };
document.addEventListener('click', e => { const b = e.target.closest('[data-cfg]'); if (b) mudaCfg(b.dataset.cfg, b.dataset.v); });
$('config').onclick = $('configPausa').onclick = () => { corpo.classList.add('config'); $('fechaConfig').focus(); }; $('fechaConfig').onclick = () => corpo.classList.remove('config'); $('calmoJa').onclick = () => mudaCfg('calmo', cfg.calmo === 'sim' ? 'nao' : 'sim');
$('assimMesmo').onclick = () => { emPe = true; confereGiro(); };
$('som').onclick = () => { const m = trocaMudo(); $('som').textContent = m ? 'Som desligado' : 'Som ligado'; $('som').setAttribute('aria-pressed', !m); };
addEventListener('keydown', e => { if (e.code === 'Escape') { if (corpo.classList.contains('config')) corpo.classList.remove('config'); else if (corpo.classList.contains('ajuda')) corpo.classList.remove('ajuda'); else pausa(!pausado); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); }); ligaToque($('direcional'), $('botoes')); separa('quem'); desenhaOpcoes(); aplicaCfg();

(async () => {
  try {
    const chegou = performance.now(); palco = new Palco($('tela')); aplicaCfg(); const baixado = {}, total = 31.1e6, conta = q => n => { baixado[q] = n; const s = Object.values(baixado).reduce((a, b) => a + b, 0); $('carga').style.transform = `scaleX(${Math.min(.97, s / total)})`; texto($('cargaTexto'), `Carregando os lutadores: ${(s / 1e6).toFixed(1).replace('.', ',')} MB`); };
    const [i, s, b, m] = await Promise.all([...['iara', 'saci', 'boitata', 'mula'].map(q => carregaBoneco(q, conta(q))), palco.cenario(op.arena)]); bonecos = { iara: i, saci: s, boitata: b, mula: m }; palco.ligaMula(m);
    palco.poeBonecos([i, s, b, m]); palco.ensaia();
    // na primeira visita, o aviso sobre clarões fica pelo menos 5 segundos na tela, mesmo se tudo carregar rápido
    if (!window.__parado && !localStorage.getItem('luta-avisado')) { await new Promise(r => setTimeout(r, Math.max(0, 5000 - (performance.now() - chegou)))); try { localStorage.setItem('luta-avisado', '1'); } catch { /* tudo bem */ } }
    if (op.rival === 'elecutror') { texto($('cargaTexto'), 'Carregando a Elecutror'); try { await trazChefe(); } catch (e) { console.error(e); } } menu(); desenhaOpcoes(); window.__luta = { get l() { return luta; }, palco, bonecos, umPasso, comeca, menu, placar, op, desenhaOpcoes, quadro, mudaCfg, perto, camera }; requestAnimationFrame(quadro);
  } catch (e) { console.error(e); $('cargaTexto').textContent = 'Não consegui abrir o jogo neste navegador. Recarregue a página ou tente no Chrome do computador. Detalhe: ' + e.message; }
})();
