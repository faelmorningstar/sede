// REVISOR DO CÓDIGO. Procura descuidos, como nomes que não existem ou que ninguém usa.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'fotos/'] },
  js.configs.recommended,
  { rules: { 'no-unused-vars': ['error', { args: 'none' }] } },   // argumento sem uso pode ficar: ele mostra o que a função recebe
  // o jogo só conhece o navegador, mas as regras da luta não conhecem nem isso: assim o servidor poderá usá-las
  { files: ['js/**/*.js'], ignores: ['js/luta/**'], languageOptions: { globals: globals.browser } },
  // testes e ferramentas rodam no Node e conversam com a página do jogo
  { files: ['testes/**/*.mjs', 'ferramentas/**/*.mjs', '*.js'], languageOptions: { globals: { ...globals.node, ...globals.browser, __luta: 'readonly' } } },
];
