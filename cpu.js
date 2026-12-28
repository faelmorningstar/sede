// ADVERSÁRIO AUTOMÁTICO. Ele aperta os mesmos botões que uma pessoa apertaria.
// Por quê: assim ele obedece às mesmas regras e não trapaceia. A dificuldade muda
// só o tempo de reação e a chance de escolher bem, como um parceiro de treino que alivia.
import { semEntrada, podeUsar, distCorpos } from './regras.js';

export const NIVEIS = {
  facil:   { aprende: .06, revida: .1, reacao: 34, defende: .22, ataca: .38, emenda: .1 },
  normal:  { aprende: .14, revida: .35, reacao: 20, defende: .5,  ataca: .62, emenda: .45 },
  dificil: { aprende: .2, revida: .7, reacao: 10, defende: .8,  ataca: .85, emenda: .85 },
};

export function novaCpu(nivel, sorte = Math.random) {
  const n = NIVEIS[nivel]; let espera = 0, plano = semEntrada(), viu = null, defesa = 0, duplo = 0, visto = '', vezes = 0, revide = 0, revida = false;
  return function decide(l, i) {
    const a = l.lutadores[i], r = l.lutadores[1 - i], frente = a.lado > 0 ? 'dir' : 'esq', tras = a.lado > 0 ? 'esq' : 'dir';
    const folga = distCorpos(a, r) - .75, dist = Math.abs(r.x - a.x) - folga, e = semEntrada();   // folga: o Boitatá é largo, então "perto" dele é mais longe
    // 1) perigo novo? decide UMA vez se vai defender, depois do tempo de reação
    const vindo = l.projeteis.find(p => p.dono !== i && (p.tipo === 'roda' || Math.sign(a.x - p.x) === Math.sign(p.vx)) && Math.abs(a.x - p.x) < 3);
    const perigo = vindo ? 'p' + vindo.id : r.estado === 'golpe' && (dist < 1.9 || r.golpe.vendaval || (r.golpe.sob && dist < 3) || (r.golpe.corre && dist < 4) || (r.golpe.mira && dist < 3.2) || (r.golpe.projetil?.mergulha && dist < 3.2) || r.golpe.ceu || (r.golpe.alcance > 2.5 && dist < r.golpe.alcance) || (r.golpe.agarra && dist < 3.2) || (r.golpe.pocas && dist < 4)) ? r.nomeGolpe + r.conta : null;
    if (perigo !== viu) { viu = perigo;
      // quem vê o mesmo golpe várias vezes seguidas aprende a esperar por ele
      if (perigo) { const nome = vindo ? vindo.tipo : r.nomeGolpe; vezes = nome === visto ? vezes + 1 : 0; visto = nome; }
      defesa = perigo && sorte() < n.defende + Math.max(0, vezes - 1) * n.aprende ? (vindo && sorte() < .35 ? 'pula' : 'defende') : 0; espera = perigo ? Math.min(espera, n.reacao >> 1) : espera; }
    // golpe do rival já passou e ele ainda está voltando: hora de revidar
    if (perigo && !vindo && a.estado === 'livre' && dist < 1.65 && r.q > (r.golpe.fim || r.golpe.solta || 99) && !r.golpe.ar) {
      if (revide !== r.conta) { revide = r.conta; revida = sorte() < n.revida + Math.max(0, vezes - 1) * n.aprende; }
      if (revida) { revida = false; e[dist < 1.25 ? 'soco' : 'chute'] = true; return e; }
    }
    if (perigo && defesa) {
      if (defesa === 'pula') { if (Math.abs(a.x - vindo?.x) < 1.6) { e.cima = true; e[frente] = true; } return e; }
      e[tras] = true; return e;
    }
    // 2) emendar golpes quando o anterior encostou
    if (a.estado === 'golpe' && a.tocou) {
      // combo: decide uma vez por golpe se continua a sequência no mesmo botão
      if (a.golpe.prox) { if (a.pensou !== a.conta) { a.pensou = a.conta; a.continua = sorte() < n.emenda * .75; } if (a.continua) { e[a.golpe.de || a.nomeGolpe] = l.faseQ % 2 === 0; return e; } }
      if (a.sorteou !== a.q - 1 && !a.jaTentou) { a.jaTentou = true; if (sorte() < n.emenda) { const s = podeUsar(a, 'forte') ? 'forte' : a.nomeGolpe === 'soco' ? 'chute' : 'especial1'; e[s] = true; } }
      return e;
    }
    a.jaTentou = false;
    if (['mula', 'iara', 'saci', 'elecutror', 'boitata'].includes(a.quem)) { if (a.estado !== 'pulo') a.jaPulou = false; else if (!a.jaPulou && a.y > .3) { a.jaPulou = true; e.soco = sorte() < .4; return e; } }   // no pulo, a Mula atira fogo, a Iara chama o pirarucu o Saci desce com o pé e o Boitatá mergulha
    if (a.estado !== 'livre') { duplo = 0; return e; }
    if (duplo > 0) { duplo--; e[frente] = duplo > 5 || duplo < 3; return e; }        // aperta, solta e aperta: arrancada
    // 3) senão, escolhe um plano novo de tempos em tempos
    if (--espera > 0) return plano;
    espera = Math.round(n.reacao * (.6 + sorte() * .9)); plano = semEntrada();
    const s = sorte();
    if (sorte() > n.ataca) { if (s < .45) plano[frente] = true; else if (s < .7) plano[tras] = true; return plano; }
    const aperta = b => { plano[b] = true; const p = plano; plano = semEntrada(); return p; };  // toque rápido no botão
    if (podeUsar(a, 'forte') && (dist < (a.quem === 'elecutror' ? 1.7 : 3.2) || r.estado === 'atordoado') && s < .7) return aperta('forte');
    if (a.quem === 'elecutror') {                             // a chefe: poças na fase 2, cabos de perto, raio e vitral de longe
      if (podeUsar(a, 'fase2') && dist < 3.5 && r.y <= 0 && s < .6) { plano.baixo = true; return aperta('especial2'); }
      if (dist > .9 && dist < 2.7 && s < .22 && podeUsar(a, 'especial2')) return aperta('especial2');
      if (dist > 1.3 && dist < 1.9 && s < .5 && podeUsar(a, 'chute')) return aperta('chute');
      if (dist > 1.8 && dist < 4.2 && s < .4 && podeUsar(a, 'especial3')) { plano[frente] = true; return aperta('especial2'); }
    }
    if (dist < 1.4) {
      if (a.quem === 'iara' && podeUsar(a, 'especial2') && s < .15) return aperta('especial2');
      if (a.quem === 'saci' && podeUsar(a, 'especial1') && s < .15) return aperta('especial1');
      if (a.quem === 'boitata' && podeUsar(a, 'especial2') && s < .12) return aperta('especial2');
      return aperta(s < .62 ? 'soco' : 'chute');
    }
    if (dist < 2.6 && a.quem === 'iara' && podeUsar(a, 'especial2') && s < .35) return aperta('especial2');
    if (a.quem === 'boitata' && dist > 1 && dist < 2.8 && s < .3) { if (s < .1 && podeUsar(a, 'voadora')) { plano.cima = true; return aperta(frente); } if (podeUsar(a, 'especial2')) return aperta('especial2'); }
    if (a.quem === 'mula' && dist > .9 && dist < 3) { if (s < .12 && podeUsar(a, 'especial3')) { plano[frente] = true; return aperta('especial2'); } if (s < .2 && podeUsar(a, 'especial2')) return aperta('especial2'); if (s < .5 && dist < 2.2) return aperta('chute'); }
    if (dist > 2) {
      if (dist > 2.6 && s > .72) { duplo = 8; return e; }
      if (a.quem === 'saci' && podeUsar(a, 'sumico') && s < .2) { plano[frente] = true; return aperta('especial1'); }
      if (s < .45) return aperta(a.quem === 'saci' ? 'especial2' : 'especial1');
      if (s < .58) { plano[frente] = true; plano.cima = true; return plano; }
    }
    plano[frente] = true; return plano;
  };
}
