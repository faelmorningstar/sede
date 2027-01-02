// JORNADA: abertura, quatro lutas, chefe e final, nessa ordem.
// Por quê aqui e não em jogo.js: a jornada só vira as páginas e pede as lutas, como um mestre de cerimônias.
// Quem monta a cena, luta e volta ao menu continua sendo o jogo.js, que entrega essas ações em "jogo".
import { ABERTURA, CAPITULOS, FINAL, olhoDe } from './historia.js';
const $ = id => document.getElementById(id), GUARDADO = 'luta-jornada', CHEFE = CAPITULOS.length - 1;

export function criaJornada(jogo) {
  let ativa = false, cap = 0, paginas = [], n = 0, depois = null, pedido = 0, pronto = true, falhou = false, baixado = '';
  try { const v = Number(localStorage.getItem(GUARDADO)); if (Number.isInteger(v) && v > 0 && v <= CHEFE) cap = v; } catch { /* sem memória, começa do zero */ }
  const guarda = v => { cap = v; try { localStorage.setItem(GUARDADO, String(v)); } catch { /* tudo bem */ } rotulo(); };
  const rotulo = () => { $('jornada').textContent = cap ? `Jornada ${cap + 1}/${CAPITULOS.length}` : 'Jornada'; $('jornada').setAttribute('aria-label', cap ? `Continuar a jornada no capítulo ${cap + 1} de ${CAPITULOS.length}` : 'Jornada'); };
  const ultima = () => n === paginas.length - 1;

  // ---- a página na tela
  function desenha() {
    const g = paginas[n], botao = $('seguir');
    $('historia').className = 'painel moldura'; document.body.classList.toggle('capa', !!g.capa);
    $('hOlho').textContent = g.olho; $('hTitulo').textContent = g.titulo; $('hTexto').textContent = g.texto;
    $('hVoz').textContent = g.voz ? `“${g.voz}”` : ''; $('hVoz').hidden = !g.voz;
    $('hEscolha').hidden = !g.escolhe; $('doComeco').hidden = !(g.inicio && cap > 0); $('pular').hidden = ultima();
    botao.textContent = !ultima() ? 'Continuar' : falhou ? 'Tentar de novo' : pronto ? g.botao || 'Continuar' : baixado || 'Preparando…';
    botao.disabled = ultima() && !pronto && !falhou;
    document.querySelectorAll('[data-heroi]').forEach(b => b.setAttribute('aria-pressed', b.dataset.heroi === jogo.op.quem));
  }
  function mostra(lista, aoFim) { paginas = lista; n = 0; depois = aoFim; $('sairHistoria').hidden = false; jogo.mostra('historia'); viraPara(0); }
  function viraPara(i) {
    n = i; const g = paginas[n]; desenha(); $('historia').scrollTop = 0; if (g.arena) cena(jogo.op.quem, jogo.op.rival, g.arena, g.pose); if (!$('seguir').disabled) $('seguir').focus();
  }
  // monta os lutadores e o cenário atrás do texto. O último botão espera tudo chegar; se a internet falhar, ele vira "Tentar de novo".
  async function cena(quem, rival, arena, pose, chefe = false) {
    const meu = ++pedido; pronto = falhou = false; baixado = ''; cena.repete = () => cena(quem, rival, arena, pose, chefe); desenha();
    try { await Promise.all([jogo.cena(quem, rival, arena, pose), chefe && jogo.trazChefe(p => { if (meu === pedido) { baixado = `Baixando: ${p}%`; desenha(); } })]); if (meu !== pedido) return; pronto = true; }
    catch (e) { console.error(e); if (meu !== pedido) return; falhou = true; }
    desenha(); if (ultima()) $('seguir').focus();
  }

  // ---- a ordem da história
  function capitulo() {
    const c = CAPITULOS[cap], lista = c.antes.map((g, i) => ({ olho: olhoDe(cap), titulo: c.nome, inicio: !i, ...g }));
    if (!cap) lista.push({ olho: 'Antes da luta', titulo: 'Como lutar', texto: jogo.comoLutar() });
    if (c.escolhe) lista.push({ olho: olhoDe(cap), titulo: 'Quem entra na sala?', texto: 'Escolha quem vai lutar por todos.', escolhe: true });
    lista.at(-1).botao = 'Lutar';
    mostra(cap ? lista : [...ABERTURA.map(g => ({ ...g, capa: true })), ...lista], luta);
    // na sala da chefe, quem aparece ao lado é outro herói: ela é surpresa até a luta começar
    if (c.escolhe) poeHeroi(jogo.op.quem); else cena(c.quem, c.rival, c.arena);
  }
  const poeHeroi = q => cena(q, q === 'iara' ? 'saci' : 'iara', CAPITULOS[CHEFE].arena, '', true);
  function luta() { const c = CAPITULOS[cap]; document.body.classList.remove('capa'); jogo.luta(c.escolhe ? jogo.op.quem : c.quem, c.rival); }

  // a luta acabou: devolve o recado da tela de resultado
  function acabou(venceu) {
    $('revanche').hidden = venceu; $('seguirJornada').hidden = !venceu; $('revanche').textContent = 'Tentar de novo'; $('trocar').textContent = 'Sair da jornada';
    if (!venceu) return `Dica: ${CAPITULOS[cap].dica}`;
    return cap === CHEFE ? 'A chefe da EarthCorp caiu.' : `${olhoDe(cap)} completo.`;
  }
  function segue() {
    const c = CAPITULOS[cap], quem = jogo.op.quem, rival = c.escolhe ? (quem === 'iara' ? 'saci' : 'iara') : c.rival;
    if (cap === CHEFE) { guarda(0); jogo.op.rival = rival; mostra(FINAL.map((g, i) => i === FINAL.length - 1 ? { ...g, botao: 'Fim' } : g), jogo.menu); return; }
    const feito = cap; guarda(cap + 1);   // guarda antes do texto: quem fechar a página aqui não perde a vitória
    mostra(c.depois.map(g => ({ olho: olhoDe(feito), ...g })), capitulo); cena(quem, rival, c.arena);
  }

  $('jornada').onclick = () => { ativa = true; jogo.entra(); capitulo(); };
  $('seguir').onclick = () => { if (ultima() && falhou) cena.repete(); else if (ultima()) depois(); else viraPara(n + 1); };
  $('pular').onclick = () => { const i = paginas.findIndex((g, k) => k > n && (g.escolhe || k === paginas.length - 1)); viraPara(i); };
  $('doComeco').onclick = () => { guarda(0); capitulo(); };
  $('sairHistoria').onclick = () => jogo.menu(); $('seguirJornada').onclick = segue;
  document.querySelectorAll('[data-heroi]').forEach(b => { b.onclick = () => poeHeroi(b.dataset.heroi); });
  rotulo();

  return {
    get ativa() { return ativa; }, acabou,
    // volta os botões da tela de resultado ao jeito da luta solta
    sai() { ativa = false; pedido++; document.body.classList.remove('capa'); $('revanche').hidden = false; $('seguirJornada').hidden = true; $('revanche').textContent = 'Revanche'; $('trocar').textContent = 'Trocar opções'; },
  };
}
