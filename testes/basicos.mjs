// TESTES BÁSICOS DAS REGRAS. Cada um conta uma pequena história: prepara a cena, faz uma ação e confere o resultado.
// É como conferir uma receita: ingredientes na mesa, mão na massa, e provar no fim.
// Rodar só este arquivo: node --test testes/basicos.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { FICHAS, novaLuta, passo, semEntrada } from '../js/luta/regras.js';
import { ABERTURA, CAPITULOS, FINAL } from '../js/historia.js';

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

// OS TESTES

test("a Lâmina d'Água tira vida de quem está perto", () => {
  // 1. prepara: Iara e Saci a 1 metro
  const luta = preparaLuta('iara', 'saci', 1);
  // 2. faz: a Iara aperta o leve no primeiro quadro, e a luta anda meio segundo (30 quadros)
  anda(luta, 30, quadro => ({ soco: quadro === 0 }));
  // 3. confere: o Saci começou com 100 de vida e agora tem menos
  assert(luta.lutadores[1].vida < 100);
});

test('quem defende perde menos vida', () => {
  // duas lutas iguais; só na segunda o rival defende, andando para trás (ele está à direita, então é "dir")
  const semDefesa = preparaLuta('iara', 'saci', 1);
  const comDefesa = preparaLuta('iara', 'saci', 1);
  const ataque = quadro => ({ soco: quadro === 0 });
  anda(semDefesa, 30, ataque);
  const aconteceu = anda(comDefesa, 30, ataque, () => ({ dir: true }));
  // o golpe precisa ter chegado nele: fugir andando não conta como defesa
  assert(aconteceu.some(evento => evento.tipo === 'defendeu'));
  assert(comDefesa.lutadores[1].vida > semDefesa.lutadores[1].vida);
});

test("quem agacha escapa da Lâmina d'Água", () => {
  const luta = preparaLuta('iara', 'saci', 1);
  anda(luta, 30, quadro => ({ soco: quadro === 0 }), () => ({ baixo: true }));
  assert.equal(luta.lutadores[1].vida, 100);
});

test('o Chicote de Cabelo só sai de novo depois de recarregar', () => {
  // conta quantos chicotes saem ao apertar no começo e outra vez no quadro "segundo"
  const quantosSaem = segundo => {
    const luta = preparaLuta('iara', 'saci', 9);
    const aconteceu = anda(luta, 260, quadro => ({ especial1: quadro === 0 || quadro === segundo }));
    return aconteceu.filter(evento => evento.tipo === 'soltou').length;
  };
  assert.equal(quantosSaem(80), 1);    // cedo demais: a recarga é de 2,5 segundos (150 quadros)
  assert.equal(quantosSaem(200), 2);   // já recarregou
});

test('a jornada tem quatro lutas e a chefe, e os textos cabem no celular', () => {
  assert.equal(CAPITULOS.length, 5);
  assert.deepEqual(CAPITULOS.map(c => c.rival).sort(), Object.keys(FICHAS).sort());   // cada lutador é rival uma vez, e a chefe abre no menu depois dos quatro
  assert.equal(CAPITULOS.at(-1).rival, 'elecutror');
  for (const c of CAPITULOS) assert(c.escolhe || (FICHAS[c.quem] && c.quem !== c.rival), c.nome);
  for (const g of [...ABERTURA, ...CAPITULOS.flatMap(c => [...c.antes, ...c.depois]), ...FINAL]) assert(g.texto.length <= 190, `texto longo demais: ${g.texto}`);
});
