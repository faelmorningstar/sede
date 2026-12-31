// PARTIDA INTEIRA no navegador, do menu à revanche, nos dois modos. Aperta teclas como uma pessoa.
// Só o desenho em 3D é pulado durante a luta, para o teste não levar minutos.
import assert from 'node:assert/strict';
import { abre } from '../ferramentas/navegador.mjs';

const GOLPES = { sozinho: ['KeyJ', 'KeyK', 'KeyU', 'KeyI', 'KeyO'], dois: ['KeyF', 'KeyG', 'KeyR', 'KeyT', 'KeyY'] };

for (const modo of ['sozinho', 'dois']) {
  const { p, erros, fim } = await abre({ viewport: { width: 1000, height: 600 } });
  const tela = () => p.evaluate(() => document.body.dataset.tela);
  assert.equal(await tela(), 'menu', 'o jogo carregou');
  if (modo === 'dois') await p.click('[data-op=modo][data-v=dois]');
  await p.click('#lutar');

  const luta = await p.evaluate(([modo, golpes]) => {
    const L = __luta, tecla = (tipo, code) => dispatchEvent(new KeyboardEvent(tipo, { code }));
    L.palco.desenha = () => {}; L.palco.regulaQualidade = () => {};
    let agora = performance.now(), quadros = 0, golpesDoSegundo = 0;
    while (document.body.dataset.tela === 'luta' && quadros < 60000) {
      const [a, b] = L.l.lutadores, frente = a.x < b.x ? 'KeyD' : 'KeyA', tras = a.x < b.x ? 'KeyA' : 'KeyD';
      tecla('keyup', tras); tecla(Math.abs(a.x - b.x) > 1.1 ? 'keydown' : 'keyup', frente);
      if (quadros % 14 === 0) { const g = golpes[quadros / 14 % 5]; tecla('keydown', g); tecla('keyup', g); }
      if (modo === 'dois' && quadros % 40 === 0) { const g = ['KeyK', 'KeyL', 'KeyP'][quadros / 40 % 3]; tecla('keydown', g); tecla('keyup', g); }
      L.quadro(agora += 1000 / 60); quadros++;
      golpesDoSegundo += L.l.eventos.filter(e => e.tipo === 'golpe' && e.i === 1).length;
    }
    return { golpesDoSegundo, vitorias: L.l.lutadores.map(x => x.vitorias), aviso: document.getElementById('vencedor').textContent };
  }, [modo, GOLPES[modo]]);

  assert.equal(await tela(), 'fim', 'a luta chega à tela final');
  assert.equal(Math.max(...luta.vitorias), 2, 'melhor de três');
  assert.match(luta.aviso, /venceu/);
  assert(luta.golpesDoSegundo > 0, 'o segundo lutador também luta');
  await p.click('#revanche'); assert.equal(await tela(), 'luta', 'revanche');
  await p.keyboard.press('Escape'); assert(await p.isVisible('#pausa'), 'pausa');
  await p.click('#sair'); assert.equal(await tela(), 'menu', 'volta ao menu');
  assert.deepEqual(erros, [], 'nenhum erro no navegador');
  console.log(modo, JSON.stringify(luta));
  await fim();
}
