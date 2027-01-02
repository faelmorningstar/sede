// node testes/queda.mjs : quem é jogado para cima pode levar MAIS UM acerto no ar, e só um.
// Também cobra que dê tempo: o botão precisa valer por pelo menos 10 quadros, senão ninguém consegue na mão
import assert from 'node:assert'; import test from 'node:test';
import * as R from '../js/luta/regras.js';
const N = R.semEntrada, LUTADORES = Object.keys(R.FICHAS);
// repete "botao" e solta "poder" no quadro q; devolve os acertos que pegaram o rival já caindo
function noAr(quem, rival, botao, poder, q) {
  const l = R.novaLuta(quem, rival); while (l.fase !== 'luta') R.passo(l, [N(), N()]);
  const [a, b] = l.lutadores; a.x = -1; b.x = a.x + R.distCorpos(a, b); const acertos = [];
  for (let i = 0; i < 220; i++) {
    const e = N(); if (i < q && i % 5 === 0) e[botao] = true; if (i >= q && i < q + 2) e[poder] = true;
    const caindo = b.estado === 'queda', altura = b.y; R.passo(l, [e, N()]);
    for (const v of l.eventos) if (v.tipo === 'acertou' && v.i === 0 && caindo) acertos.push({ altura, combo: v.combo });
  }
  return acertos;
}
// o combo de cada um que joga o rival para cima
const LEVANTA = { iara: ['soco', 'especial1'], saci: ['chute', 'especial2'], boitata: ['soco', 'especial1'], mula: ['chute', 'especial1'] };
for (const quem of Object.keys(LEVANTA)) test(`${quem} acerta o rival no ar, uma vez por queda`, () => {
  for (const rival of LUTADORES.filter(r => r !== quem)) {
    const [botao, poder] = LEVANTA[quem]; let janela = 0;
    for (let q = 20; q < 120; q++) {
      const t = noAr(quem, rival, botao, poder, q); janela += t.length > 0;
      assert(t.length <= 1, `${quem} x ${rival}: ${t.length} acertos na mesma queda`);
      for (const x of t) assert(x.altura > .05 && x.combo >= 3, 'só vale no ar e conta no combo');
    }
    assert(janela >= 10, `${quem} x ${rival}: só ${janela} quadros para apertar o botão`);
  }
});
