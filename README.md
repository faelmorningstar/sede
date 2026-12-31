# SEDE: A Fúria do Folclore

Jogo de luta 3D com personagens do folclore brasileiro. A EarthCorp secou o mundo para alimentar suas máquinas, e agora Iara, Saci, Boitatá e Mula sem cabeça se unem contra a Elecutror, a IA que ganhou corpo.

**Jogar:** https://faelmorningstar.github.io/sede/

O jogo abre no navegador, sem instalar nada. Na primeira vez ele baixa cerca de 40 MB. Funciona melhor no computador, com teclado. No celular, jogue com a tela deitada.

## Como jogar
- As teclas de cada golpe aparecem no pé da tela durante a luta. A lista completa está em **Comandos e créditos**, no menu.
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
| `npm run testar` | As regras de cada golpe, os combos e lutas inteiras entre computadores |
| `npm run testar:navegador` | Uma partida do menu à revanche, nos dois modos, e os controles de toque |
| `npm run equilibrio` | Quem vence quem, em milhares de lutas simuladas |

O teste no navegador precisa, uma vez só, de `npm install` e `npx playwright install chromium`.

## Pastas
| Pasta | O que tem |
|---|---|
| `js/luta/` | As regras e o adversário automático, sem nada de tela |
| `js/visual/` | Personagens, câmera, cenários e efeitos em 3D |
| `js/` | O que junta tudo: jogo, controles e som |
| `modelos/`, `arena/`, `interface/` | Personagens, cenários e peças dos menus |
| `testes/`, `ferramentas/` | O que confere o jogo e ajuda a ajustá-lo |
| `docs/` | [Como mexer no jogo](docs/como-mexer.md) |

<!-- Aqui entram as duas partes do Rafael: "Arquitetura" e "Como a IA foi usada". -->

## Créditos
- **Corpo base da Iara:** ["Woman", de joudni (Sketchfab)](https://sketchfab.com/3d-models/woman-bc07f14a40a84236b0a9d4b3bcdb751a), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modificado: músculos, malha, short, cores, pintura própria de ondas, cabelo, conchas, pérolas, esqueleto e animações.
- **Peças dos cenários:** geradas com [Meshy](https://www.meshy.ai), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modificadas: mais leves, pintadas e iluminadas.
- **Corpo base do Saci e da Elecutror:** MakeHuman Community (CC0).
- **Desenho em 3D:** [three.js](https://threejs.org) (MIT).
- **Letras:** Saira e Saira Condensed, do Google Fonts (SIL Open Font License).
