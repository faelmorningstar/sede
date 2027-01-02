// JORNADA INTEIRA no navegador: abertura, quatro lutas, chefe e final, lutando de verdade com as teclas, no fácil.
// Só o desenho em 3D é pulado durante as lutas, para o teste não levar minutos.
import assert from 'node:assert/strict';
import { abre } from '../ferramentas/navegador.mjs';
import { ABERTURA, CAPITULOS, FINAL } from '../js/historia.js';

const { p, erros, fim } = await abre({ viewport: { width: 1000, height: 600 } });
const tela = () => p.evaluate(() => document.body.dataset.tela), titulo = () => p.textContent('#hTitulo');
const segue = async () => { await p.waitForFunction(() => !document.getElementById('seguir').disabled, null, { timeout: 60000 }); await p.click('#seguir'); };
// aperta as teclas como uma pessoa animada: chega perto e varia os golpes
const luta = () => p.evaluate(() => {
  const L = __luta, tecla = (tipo, code) => dispatchEvent(new KeyboardEvent(tipo, { code })), desenha = L.palco.desenha, golpes = ['KeyJ', 'KeyK', 'KeyU', 'KeyI', 'KeyO'];
  L.palco.desenha = () => {}; L.palco.regulaQualidade = () => {}; window.__agora ??= performance.now();
  for (let q = 0; document.body.dataset.tela === 'luta' && q < 60000; q++) {
    const [a, b] = L.l.lutadores, frente = a.x < b.x ? 'KeyD' : 'KeyA', tras = a.x < b.x ? 'KeyA' : 'KeyD';
    tecla('keyup', tras); tecla(Math.abs(a.x - b.x) > 1.1 ? 'keydown' : 'keyup', frente);
    if (q % 14 === 0) { const g = golpes[q / 14 % 5]; tecla('keydown', g); tecla('keyup', g); }
    L.quadro(window.__agora += 1000 / 60);
  }
  L.palco.desenha = desenha; return { quem: L.op.quem, rival: L.op.rival, arena: L.op.arena, venceu: L.l.vencedor === 0 };
});

// quem estava em dois jogadores entra na jornada sozinho, e reencontra a escolha quando sai
await p.click('[data-op=modo][data-v=dois]'); await p.click('#jornada');
assert.equal(await tela(), 'historia'); assert.equal(await titulo(), ABERTURA[0].titulo);
await p.click('#sairHistoria'); assert.equal(await tela(), 'menu'); assert.equal(await p.evaluate(() => __luta.op.modo), 'dois', 'o modo de dois jogadores volta');
await p.click('#jornada'); for (const g of ABERTURA) { assert.equal(await titulo(), g.titulo); await segue(); }

let derrotas = 0;
for (const [i, c] of CAPITULOS.entries()) {
  assert.equal(await titulo(), c.nome); await segue();
  if (i === 0) { assert.equal(await titulo(), 'Como lutar'); await segue(); }
  if (c.escolhe) { await p.click('[data-heroi=iara]'); assert.equal(await p.evaluate(() => __luta.op.rival), 'saci', 'a chefe não aparece antes da luta'); await segue(); }
  for (;;) {
    assert.equal(await tela(), 'luta'); const r = await luta(); assert.equal(await tela(), 'fim');
    assert.deepEqual([r.quem, r.rival, r.arena], [c.quem || 'iara', c.rival, c.arena]);
    if (r.venceu) break;
    assert.equal(await p.textContent('#fimAviso'), 'Dica: ' + c.dica); assert(!await p.isVisible('#seguirJornada'), 'quem perde não avança');
    assert(++derrotas < 8, 'no fácil, a jornada precisa ser vencível'); await p.click('#revanche');
  }
  await p.click('#seguirJornada');
  for (const g of c.depois) { assert.equal(await titulo(), g.titulo); await segue(); }
  // fechar a página no meio do caminho não perde o progresso
  if (i === 0) { await p.reload(); await p.waitForFunction(() => window.__luta, null, { timeout: 120000 }); assert.equal(await p.textContent('#jornada'), 'Jornada 2/5'); await p.click('#jornada'); }
}
for (const g of FINAL) { assert.equal(await titulo(), g.titulo); await segue(); }
assert.equal(await tela(), 'menu', 'o final volta ao menu'); assert.equal(await p.textContent('#jornada'), 'Jornada', 'dá para começar de novo');
assert.equal(await p.evaluate(() => __luta.op.modo), 'dois'); await p.click('#lutar'); assert.equal(await tela(), 'luta');
assert.equal(await p.textContent('#l1 .quem'), 'Jogador 2', 'a luta de dois continua funcionando');
assert.deepEqual(erros, [], 'nenhum erro no navegador');
console.log('jornada completa, derrotas no caminho:', derrotas);
await fim();
