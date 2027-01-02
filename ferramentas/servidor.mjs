// SERVIDOR LOCAL: entrega os arquivos do jogo para o navegador deste computador.
// Por quê: o navegador se recusa a abrir módulos de JavaScript direto do disco. É como um garçom: leva o prato da cozinha até a mesa.
// Uso: npm run jogar   (outra porta: PORTA=9000 npm run jogar)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.glb': 'model/gltf-binary',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
};

export function ligaServidor(porta) {
  const servidor = http.createServer((pedido, resposta) => {
    const recusa = () => { resposta.writeHead(404); resposta.end('Arquivo não encontrado'); };
    let caminho;
    try { caminho = decodeURIComponent(pedido.url.split('?')[0]); } catch { return recusa(); }
    const arquivo = path.join(RAIZ, caminho === '/' ? 'index.html' : caminho);
    // só entrega o que está dentro da pasta do jogo e não é arquivo escondido (como .env)
    const dentro = path.relative(RAIZ, arquivo);
    if (dentro.split(path.sep).some(parte => parte.startsWith('.'))) return recusa();
    if (!fs.existsSync(arquivo) || !fs.statSync(arquivo).isFile()) return recusa();
    resposta.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(arquivo).pipe(resposta);
  });
  // 127.0.0.1 = só este computador consegue entrar
  return new Promise((pronto, erro) => servidor.once('error', erro).listen(porta, '127.0.0.1', () => pronto(servidor)));
}

// Só liga sozinho quando é chamado direto, e não quando os testes o importam.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const porta = Number(process.env.PORTA) || 8000;
  await ligaServidor(porta);
  console.log(`Jogo aberto em http://localhost:${porta} (Ctrl+C para fechar)`);
}
