# SEDE: A Fúria do Folclore

[![Conferir](https://github.com/faelmorningstar/sede/actions/workflows/conferir.yml/badge.svg)](https://github.com/faelmorningstar/sede/actions/workflows/conferir.yml)

Jogo de luta 3D com personagens do folclore brasileiro. A EarthCorp secou o mundo para alimentar suas máquinas, e agora Iara, Saci, Boitatá e Mula sem cabeça se unem contra a Elecutror, a IA que ganhou corpo.

**Jogar:** https://faelmorningstar.github.io/sede/

O jogo abre no navegador, sem instalar nada. Na primeira vez ele baixa cerca de 40 MB. Funciona melhor no computador, com teclado. No celular, jogue com a tela deitada.

## Como jogar
- **Jornada** conta a história do começo ao fim: quatro lutas, a chefe e o final. O progresso fica guardado no seu navegador.
- **Lutar** é a luta solta, com o lutador, o rival e o cenário que você escolher.
- As teclas de cada golpe aparecem no pé da tela durante a luta. A lista completa está em **Comandos**, no menu, junto com os créditos.
- Dá para lutar contra o computador ou em dois no mesmo teclado.
- A Elecutror é a chefe final: vença os quatro lutadores contra o computador para liberá-la.

## Rodar no seu computador
É preciso ter o [Node.js](https://nodejs.org) instalado e internet, porque a biblioteca three.js e as letras vêm de fora. Na pasta do projeto:

```
npm run jogar
```

Depois abra http://localhost:8000. O navegador não deixa um jogo destes abrir com dois cliques no arquivo, e por isso existe esse pequeno servidor local.

## Testar
| Comando | O que confere |
|---|---|
| `npm run revisar` | Descuidos no código, com o ESLint |
| `npm run testar` | As regras de cada golpe, os combos e lutas inteiras entre computadores |
| `npm run testar:navegador` | Uma partida do menu à revanche, nos dois modos, a jornada do início ao final e os controles de toque |
| `npm run equilibrio` | Quem vence quem, em milhares de lutas simuladas |

Antes do primeiro uso, rode `npm install`. O teste no navegador precisa também, uma vez só, de `npx playwright install chromium`.

O GitHub roda a revisão e os testes sozinho a cada mudança enviada.

## Pastas
| Pasta | O que tem |
|---|---|
| `js/luta/` | As regras e o adversário automático, sem nada de tela |
| `js/visual/` | Personagens, câmera, cenários e efeitos em 3D |
| `js/` | O que junta tudo: jogo, jornada, textos da história, controles e som |
| `modelos/`, `arena/`, `interface/` | Personagens, cenários e peças dos menus |
| `testes/`, `ferramentas/` | O que confere o jogo e ajuda a ajustá-lo |
| `docs/` | [Como mexer no jogo](docs/como-mexer.md) |

## Arquitetura
Quando o jogador aperta um botão, o `entrada.js` lê o comando e passa para o `regras.js`, que decide se o golpe acerta. Cada golpe tem seu alcance, alguns são limitados, outros são à distância ou saem no pulo, e os golpes à distância se anulam quando se encontram. O 3D ambienta o espaço dos personagens na tela e dá vida aos ataques. As regras ficam separadas dele para eu poder mudar o visual sem quebrar a luta e testar o equilíbrio sem abrir o jogo, já que no início muitos ataques causavam dano demais.

## Como a IA foi usada
A história e a estética dos personagens são ideias minhas, misturando lendas do folclore brasileiro com cultura pop:
- **Mula sem cabeça:** inspirada nos monstros digitais de Pokémon e Digimon.
- **Iara:** inspirada na sereia do episódio "Jibaro", de Love, Death & Robots.
- **Saci:** nas lendas é um menino. Eu quis mostrá-lo como uma entidade que atravessa o tempo e acumula conhecimento e poder, por isso o corpo forte de lutador.
- **Boitatá:** os golpes lembram o Orochimaru, dos jogos de Naruto Shippuden do PlayStation 2.
- **Elecutror:** criação minha, inspirada nos androides de Blade Runner, com vitrais e braços extras. O ar religioso vem da história: a IA evolui e se coloca como uma entidade superior.

A IA (Claude) programou o jogo até aqui, a partir das minhas ideias e com a minha aprovação.

## Créditos
- **Corpo base da Iara:** ["Woman", de joudni (Sketchfab)](https://sketchfab.com/3d-models/woman-bc07f14a40a84236b0a9d4b3bcdb751a), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modificado: músculos, malha, short, cores, pintura própria de ondas, cabelo, conchas, pérolas, esqueleto e animações.
- **Peças dos cenários:** geradas com [Meshy](https://www.meshy.ai), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modificadas: mais leves, pintadas e iluminadas.
- **Corpo base do Saci e da Elecutror:** MakeHuman Community (CC0).
- **Desenho em 3D:** [three.js](https://threejs.org) (MIT).
- **Letras:** Saira e Saira Condensed, do Google Fonts (SIL Open Font License).
