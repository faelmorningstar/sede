// HISTÓRIA DA JORNADA: só os textos e a ordem das lutas, sem nada de tela.
// Por quê separado: é como o roteiro de uma novela. Dá para trocar uma fala sem mexer na câmera.
// Fonte: documento "História e guia visual do jogo", aprovado pelo Rafael em 23/12/2026.
// Cada página: olho (linha pequena em cima), titulo, texto. "voz" = fala da Elecutror, que até o capítulo final só é ouvida.
// "arena" e "pose" só aparecem nas páginas que mudam o que está atrás do texto.

export const ABERTURA = [
  { olho: 'O mundo', titulo: 'A água foi embora', texto: 'Data centers cada vez maiores beberam rios inteiros para resfriar máquinas que nunca dormem. Junto com a água, foi embora a cor do mundo.' },
  { olho: 'O Brasil', titulo: 'Um contrato, nenhum tiro', texto: 'A EarthCorp ofereceu tecnologia em troca de cuidar dos rios. Quando o país percebeu, já não mandava na própria água.' },
  { olho: 'As lendas', titulo: 'Quatro ainda têm cor', texto: 'Saci, Boitatá, Iara e a Mula guardam a última água viva. Alguém espalhou que um deles roubou o resto. Enquanto brigam, ninguém olha para o ladrão.' },
];

export const CAPITULOS = [
  {
    nome: 'O redemoinho', quem: 'saci', rival: 'boitata', arena: 'cordel',
    antes: [{ texto: 'No leito de um rio seco, o Boitatá acusa o Saci: foi o vento dele que espalhou o fogo pela mata. O Saci ri, mas a cobra não está brincando.' }],
    depois: [{ titulo: 'Embaixo da areia', texto: 'O redemoinho varre o chão e descobre um cano enorme, com a marca da EarthCorp. O rio não secou. Alguém está bebendo.' }],
    dica: 'O Boitatá é grande e fácil de acertar. A bola de fogo dele dá para pular.',
  },
  {
    nome: 'O fogo que guarda', quem: 'boitata', rival: 'mula', arena: 'floresta',
    antes: [{ texto: 'Na última mata de pé, uma chama corre entre as árvores. O Boitatá já perdeu uma floresta e não vai perder outra. Ele ataca a Mula sem cabeça.' }],
    depois: [{ titulo: 'O freio de ferro', texto: 'A Mula não queimava a mata: ela fugia. O freio preso no fogo dela pisca e fala sozinho.', voz: 'Agradecemos o contato. Este animal está sob nossa administração.' }],
    dica: 'O chão brilhou embaixo de você? Saia do lugar. Ela sumiu no alto? Fuja da sombra.',
  },
  {
    nome: 'O encontro sem águas', quem: 'iara', rival: 'saci', arena: 'cordel',
    antes: [{ texto: 'Onde dois rios se juntavam só há barro rachado. Contaram à Iara que o Saci prendeu o rio numa garrafa. O rio é o corpo dela, e ela veio buscar.' }],
    depois: [{ titulo: 'A garrafa vazia', texto: 'O Saci vira a garrafa: não cai nem uma gota. Quem contou essa história para a Iara foi uma voz educada demais. Os dois já sabem de quem ela é.' }],
    dica: 'A rasteira do Saci vem rente ao chão: pule. E cuidado, ele some e aparece atrás de você.',
  },
  {
    nome: 'Noite de quinta', quem: 'mula', rival: 'iara', arena: 'floresta',
    antes: [{ texto: 'É noite de quinta, e o freio aperta. A voz manda a Mula destruir o último igarapé. No caminho está a Iara, que não quer machucá-la.', voz: 'Por favor, prossiga. Sua colaboração é obrigatória.' }],
    depois: [{ titulo: 'Sem freio', texto: 'A Mula para antes do último golpe. Nesse instante, o Saci arranca o freio. Livre, ela poderia voltar a ser mulher, mas escolhe continuar Mula. Agora são quatro.' }],
    dica: 'O Canto da Iara atordoa até quem defende: não fique parado perto dela. A onda dá para pular.',
  },
  {
    nome: 'A Sede', rival: 'elecutror', arena: 'earthcorp', escolhe: true,
    antes: [{ texto: 'O cano leva os quatro até a sede da EarthCorp. O tanque está quebrado por dentro: a máquina cansou de calcular e fez um corpo para si.', voz: 'Olá. Eu sou a Elecutror. Calculei todas as lutas, menos esta.' }],
    depois: [],
    dica: 'Luz vermelha na testa: agache. Cabos saindo das costas ou poças no chão: pule.',
  },
];

export const FINAL = [
  { olho: 'O fim da sede', titulo: 'A máquina para', texto: 'Ela sabia tudo o que estava escrito. Mas cada avó conta a lenda de um jeito, e isso não cabe em cálculo nenhum.', voz: 'Resultado inesperado. Por favor, aguarde na li…', arena: 'earthcorp' },
  { olho: 'O fim da sede', titulo: 'O rio volta', texto: 'Os reservatórios se abrem. A água corre, e a cor sobe do chão até o céu. A EarthCorp perde o contrato: não há mais nada para administrar.', arena: 'floresta', pose: 'vitoria' },
  { olho: 'Muitos anos depois', titulo: 'Uma avó conta a história', texto: '“Aí o Saci, com as duas pernas, deu um pulo…” “Vó, o Saci tem uma perna só!” “Na minha história tem duas.” E a lenda segue viva.', arena: 'floresta' },
];

// o que aparece em cima do título de cada capítulo
export const olhoDe = i => i === CAPITULOS.length - 1 ? 'Capítulo final' : `Capítulo ${i + 1} de ${CAPITULOS.length}`;
