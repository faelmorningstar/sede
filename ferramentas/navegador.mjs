// ABRE O JOGO num navegador de verdade, controlado por código, para testar e tirar fotos.
// Precisa, uma vez só: npm install  e depois  npx playwright install chromium
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { ligaServidor } from './servidor.mjs';

export const FOTOS = fileURLToPath(new URL('../fotos/', import.meta.url));   // assim funciona também no Windows e em pastas com acento
fs.mkdirSync(FOTOS, { recursive: true });

// tela = opções da janela; chefe = já começa com a Elecutror liberada, porque no jogo ela só abre depois dos quatro
export async function abre(tela = {}, { chefe = false } = {}) {
  const servidor = await ligaServidor(0);   // 0 = qualquer porta livre, para dois testes rodarem juntos
  const navegador = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 720 }, ...tela });
  const p = await contexto.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => m.type() === 'error' && erros.push(m.text()));
  p.on('response', r => r.status() >= 400 && erros.push(`${r.status()} ${r.url()}`));
  // a three.js e as letras vêm de fora; no teste, a three.js sai de node_modules e as letras são dispensadas
  await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/**', r => r.fulfill({
    path: fileURLToPath(new URL('../node_modules/three/' + new URL(r.request().url()).pathname.split('three@0.180.0/')[1], import.meta.url)),
    contentType: 'text/javascript',
  }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.addInitScript(chefe => {
    window.__parado = true;   // o jogo não anda sozinho: o teste manda cada quadro, e o resultado não depende da velocidade da máquina
    if (chefe) localStorage.setItem('luta-vencidos', '["iara","saci","boitata","mula"]');
  }, chefe);
  await p.goto(`http://127.0.0.1:${servidor.address().port}/`);
  await p.waitForFunction(() => window.__luta || document.getElementById('cargaTexto').textContent.includes('Não consegui'), null, { timeout: 120000 });
  return { p, erros, fim: async () => { await navegador.close(); servidor.close(); } };
}

// escolhe a chefe e espera o modelo dela chegar
export async function trazChefe(p) {
  await p.evaluate(() => document.getElementById('chefeBotao').click());
  await p.waitForFunction(() => __luta.bonecos.elecutror && !document.getElementById('lutar').disabled, null, { timeout: 60000 });
}
