# Como mexer no jogo

Guia curto para mudar golpes, lutadores e cenários sem precisar ler tudo.

## Como as partes conversam
A luta é como uma partida de futebol: o **juiz** decide, os **jogadores** pedem, e a **transmissão** só mostra. Sessenta vezes por segundo:

1. `js/entrada.js` lê teclas e toques, ou `js/luta/cpu.js` escolhe os botões do computador.
2. `js/luta/regras.js` decide o que acontece: quem acertou, quanto de vida saiu, quem venceu.
3. `js/visual/palco.js` desenha o resultado, `js/som.js` toca os sons e `js/jogo.js` atualiza o placar.

`js/luta/` não sabe nada de tela. Por isso dá para simular centenas de lutas sem abrir o jogo.

## Mudar um golpe
Cada lutador tem uma ficha em `FICHAS`, no começo de `js/luta/regras.js`. O tempo é contado em quadros (60 = 1 segundo) e a distância, em metros.

| Campo | O que é |
|---|---|
| `total` | duração do golpe |
| `ini`, `fim` | quadros em que ele acerta |
| `alcance`, `y` | distância à frente e altura |
| `dano` | vida que tira |
| `trava`, `empurra` | tempo em que o rival não reage e força do empurrão |
| `sobe`, `flutua` | força que joga o rival para cima e quanto da gravidade vale na queda (0,6 = cai devagar). No ar, ele ainda leva mais um acerto por queda, com 70% do dano |
| `recarga` | espera para usar de novo |
| `segue` | golpes que podem emendar neste |
| `prox`, `liga` | próximo golpe do combo e quadro em que ele pode entrar |
| `couro` (do lutador) | multiplica o dano recebido: 1,1 apanha 10% mais |

Depois de mudar qualquer número:

```
npm run testar
npm run equilibrio -- 200 normal
```

A meta é cada par de heróis ficar entre 40% e 60% de vitórias no fácil e no normal. A Elecutror é a chefe e ganha mais de propósito.

Se mudar o `alcance` da Mordida, do Bote de Lado ou da Caudada do Boitatá, o desenho acompanha sozinho: a cabeça para onde o golpe acerta (`encurta`, em `js/visual/bonecos.js`).

## Trocar o modelo de um lutador
1. Substitua o `.glb` em `modelos/`, com o mesmo nome e as mesmas animações.
2. Refaça as fotos dele: `ferramentas/retratos.mjs` (menu), `icones.mjs` (botões do celular) e `capa.mjs` (abertura). As opções estão no começo de cada arquivo, e as fotos saem na pasta `fotos/`.
3. Na Mula, a chama tem dados extras gravados no modelo. Sem eles, ela anda aos trancos.

## Mudar a história da jornada
Os textos, a ordem das lutas e as dicas de quem perde ficam em `js/historia.js`. É como o roteiro de uma novela: dá para trocar uma fala sem mexer no resto. Quem vira as páginas e guarda o progresso é o `js/jornada.js`. Textos com mais de 190 letras não cabem bem no celular deitado, e o teste `testes/basicos.mjs` avisa.

## Mudar um cenário
As cores, a luz e a sombra ficam na tabela `ARENAS`, em `js/visual/cenarios.js`. Só o cenário escolhido é baixado.

## Medir os clarões
Golpes brilhantes podem fazer mal a quem tem epilepsia fotossensível. `node ferramentas/claroes.mjs saci cordel` conta os clarões por segundo de cada golpe. É uma medida aproximada e não substitui um teste oficial.
