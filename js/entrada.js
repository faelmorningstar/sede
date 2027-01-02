// CONTROLES: transforma teclas e toques nos "botões" que as regras entendem.
import { semEntrada } from './luta/regras.js';
const T1 = { KeyA: 'esq', KeyD: 'dir', KeyW: 'cima', KeyS: 'baixo' }, SETAS = { ArrowLeft: 'esq', ArrowRight: 'dir', ArrowUp: 'cima', ArrowDown: 'baixo' };
// Sozinho: qualquer mão serve. Em dois: cada um fica com metade do teclado, para não brigar por espaço.
export const MAPAS = {
  sozinho: [{ ...T1, ...SETAS, KeyJ: 'soco', KeyK: 'chute', KeyU: 'especial1', KeyI: 'especial2', KeyO: 'forte' }],
  dois: [{ ...T1, KeyF: 'soco', KeyG: 'chute', KeyR: 'especial1', KeyT: 'especial2', KeyY: 'forte' }, { ...SETAS, KeyK: 'soco', KeyL: 'chute', KeyI: 'especial1', KeyO: 'especial2', KeyP: 'forte' }],
};
export const LETRAS = {
  sozinho: [{ mover: 'W A S D ou setas', soco: 'J', chute: 'K', especial1: 'U', especial2: 'I', forte: 'O' }],
  dois: [{ mover: 'W A S D', soco: 'F', chute: 'G', especial1: 'R', especial2: 'T', forte: 'Y' }, { mover: 'Setas', soco: 'K', chute: 'L', especial1: 'I', especial2: 'O', forte: 'P' }],
};
// Quais teclas mostrar na tela durante a luta, golpe por golpe. "mais" = o que segurar junto.
export function guia(modo, i, golpes) {
  const L = LETRAS[modo][i], linha = (n, tecla, mais) => golpes[n] && { n, nome: golpes[n].nome || { soco: 'Soco', chute: 'Chute', voadora: 'Voadora' }[n], tecla, mais };
  return [linha('soco', L.soco), linha('chute', L.chute), linha('voadora', L.soco, 'pulo'), linha('especial1', L.especial1), linha('sumico', L.especial1, 'lado'), linha('especial2', L.especial2), linha('especial3', L.especial2, 'lado'), linha('forte', L.forte)].filter(Boolean);
}
const teclas = new Set(), novas = new Set(), toque = semEntrada(), toqueNovo = new Set();
export let ativo = { sim: false };
addEventListener('keydown', e => { if (!ativo.sim) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat) { teclas.add(e.code); novas.add(e.code); } });
addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => solta());
let soltaDedos = () => {};
export function solta() { teclas.clear(); novas.clear(); toqueNovo.clear(); Object.assign(toque, semEntrada()); soltaDedos(); }
// "novas" garante que um toque muito rápido, entre dois quadros, também conte
export function le(modo) {
  const r = MAPAS[modo].map(m => { const e = semEntrada(); for (const c in m) if (teclas.has(c) || novas.has(c)) e[m[c]] = true; return e; });
  for (const b in toque) if (toque[b] || toqueNovo.has(b)) r[0][b] = true;
  novas.clear(); toqueNovo.clear(); return r;
}
// CONTROLES DE TOQUE. Cada dedo na tela guarda o que está apertando; no fim, soma-se tudo.
export function ligaToque(direcional, botoes) {
  const dedos = new Map(), lista = [...botoes.querySelectorAll('button')], setas = [...direcional.querySelectorAll('i')];
  const aplica = () => {
    const antes = { ...toque }; Object.assign(toque, semEntrada());
    for (const s of dedos.values()) for (const b of s) { toque[b] = true; if (!antes[b]) toqueNovo.add(b); }
    direcional.dataset.lado = toque.dir || toque.esq ? 1 : 0; direcional.style.setProperty('--x', (toque.dir - toque.esq) * 16); direcional.style.setProperty('--y', (toque.baixo - toque.cima) * 16);
    setas.forEach(i => i.classList.toggle('on', toque[i.dataset.d])); lista.forEach(b => b.classList.toggle('ap', toque[b.dataset.b]));
  };
  // a posição do dedo vira direção. Pular exige empurrar bem para cima, para não pular sem querer ao andar.
  const direcao = e => { const r = direcional.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, s = []; if (x < -.28) s.push('esq'); if (x > .28) s.push('dir'); if (Math.abs(y) > Math.max(.42, Math.abs(x) * .55)) s.push(y < 0 ? 'cima' : 'baixo'); return s; };
  // vale o botão mais perto do dedo, com 14 pontos de folga: o polegar não precisa acertar em cheio
  const golpe = e => { let perto = 14, qual = null; for (const b of lista) { const r = b.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2; if (d < perto) { perto = d; qual = b; } } return qual ? [qual.dataset.b] : []; };
  direcional.addEventListener('pointerdown', e => { e.preventDefault(); direcional.setPointerCapture(e.pointerId); dedos.set(e.pointerId, direcao(e)); aplica(); });
  direcional.addEventListener('pointermove', e => { if (dedos.has(e.pointerId)) { dedos.set(e.pointerId, direcao(e)); aplica(); } });
  botoes.addEventListener('pointerdown', e => { e.preventDefault(); botoes.setPointerCapture(e.pointerId); dedos.set(e.pointerId, golpe(e)); aplica(); });
  for (const alvo of [direcional, botoes]) { for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) alvo.addEventListener(t, e => { dedos.delete(e.pointerId); aplica(); });
    alvo.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); }   // no iPhone, segurar o dedo abriria a lupa e dois toques dariam zoom
  soltaDedos = () => { dedos.clear(); aplica(); toqueNovo.clear(); };
}
