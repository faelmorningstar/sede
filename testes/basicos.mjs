// TESTES BÁSICOS DAS REGRAS. Cada um conta uma pequena história: prepara a cena, faz uma ação e confere o resultado.
// É como conferir uma receita: ingredientes na mesa, mão na massa, e provar no fim.
// Rodar só este arquivo: node --test testes/basicos.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { novaLuta, passo, semEntrada } from '../js/luta/regras.js';

// AJUDANTES (já prontos)

// Monta uma luta que já começou, com os dois a "distancia" metros um do outro. O primeiro fica à esquerda.
function preparaLuta(quem, rival, distancia) {
  const luta = novaLuta(quem, rival);
  while (luta.fase !== 'luta') passo(luta, [semEntrada(), semEntrada()]);   // espera o "Lutem!"
  luta.lutadores[0].x = -distancia / 2;
  luta.lutadores[1].x = distancia / 2;
  return luta;
}

// Deixa a luta andar. "jogador" e "rival" recebem o número do quadro e devolvem os botões apertados nele.
// Botões: esq, dir, cima, baixo, soco (leve), chute (médio), especial1, especial2, forte.
// Devolve a lista de tudo o que aconteceu, como { tipo: 'acertou', i: 0 } (i: 0 = jogador, 1 = rival).
function anda(luta, quadros, jogador, rival = () => ({})) {
  const aconteceu = [];
  for (let quadro = 0; quadro < quadros; quadro++) {
    passo(luta, [{ ...semEntrada(), ...jogador(quadro) }, { ...semEntrada(), ...rival(quadro) }]);
    aconteceu.push(...luta.eventos);
  }
  return aconteceu;
}

// EXEMPLO RESOLVIDO

test("a Lâmina d'Água tira vida de quem está perto", () => {
  // 1. prepara: Iara e Saci a 1 metro
  const luta = preparaLuta('iara', 'saci', 1);
  // 2. faz: a Iara aperta o leve no primeiro quadro, e a luta anda meio segundo (30 quadros)
  anda(luta, 30, quadro => ({ soco: quadro === 0 }));
  // 3. confere: o Saci começou com 100 de vida e agora tem menos
  assert(luta.lutadores[1].vida < 100);
});

// OS TRÊS DO RAFAEL. Para escrever um: apague ".todo" e acrescente a função, como no exemplo acima.

// Dica: o rival defende andando para trás. Ele está à direita, então "para trás" é o botão dir.
// Compare a vida de quem defendeu com a de quem não defendeu, em duas lutas.
test.todo('quem defende perde menos vida');

// Dica: o rival segura o botão baixo durante a luta inteira.
test.todo("quem agacha escapa da Lâmina d'Água");

// Dica: o Chicote de Cabelo é o especial1 da Iara e demora 2,5 segundos para voltar. Afaste os dois (uns 9 metros),
// aperte no quadro 0 e de novo no quadro 80. Depois conte, na lista que "anda" devolve, os eventos do tipo 'soltou'.
test.todo('o Chicote de Cabelo não sai de novo antes de recarregar');
