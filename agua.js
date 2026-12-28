// ÁGUA DA IARA: Lâmina d'Água e Bote do Pirarucu. Só enfeite: não muda a luta.
// Analogia: o corpo do peixe é um trem e o caminho dele é o trilho. O focinho anda na frente
// e cada pedaço do corpo passa pelo mesmo ponto um pouco depois. Por isso ele curva ao mergulhar.
import * as THREE from 'three';
const AGUA = 0x1fb7b0, FUNDA = 0x07565f, ESPUMA = 0xf2fffb;
const RUIDO = `float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.6+n(p*2.1+3.)*.28+n(p*4.3+7.)*.12;}`;
const FIM = '\n#include <colorspace_fragment>\n', TRILHO = 48;
export const COMPRIMENTO = 2.9;                 // tamanho do peixe em metros

// ---------- Forma do pirarucu ----------
// medidas do focinho (0) até a base da cauda (1): meia largura, altura para cima, altura para baixo
const MEDIDAS = [[0, .035, .02, .03], [.04, .075, .05, .06], [.09, .105, .085, .085], [.16, .13, .125, .115], [.24, .15, .16, .145], [.36, .165, .185, .17], [.5, .155, .18, .165], [.64, .125, .15, .14], [.78, .085, .115, .11], [.9, .05, .08, .08], [1, .028, .06, .06]];
const medida = s => { let i = 0; while (i < MEDIDAS.length - 2 && MEDIDAS[i + 1][0] < s) i++; const a = MEDIDAS[i], b = MEDIDAS[i + 1], k = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))), t = k * k * (3 - 2 * k); return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * t); };
const BOCA = .15;                               // onde fica a dobradiça da boca
function peixe() {
  // tipo: 0 corpo, 1 dentro da boca, 2 nadadeira, 3 dente, 4 olho. queixo: 1 parte de cima, -1 parte de baixo, 0 não abre
  const P = [], N = [], T = [], ix = [];
  const ponto = (p, nn, tipo, queixo, u, v) => { P.push(...p); N.push(...nn); T.push(tipo, queixo, u, v); return P.length / 3 - 1; };
  const casca = (s0, s1, ns, a0, a1, na, queixo) => {
    const base = P.length / 3;
    for (let i = 0; i <= ns; i++) { const s = s0 + (s1 - s0) * i / ns, [w, c, b] = medida(s);
      for (let j = 0; j <= na; j++) { const a = a0 + (a1 - a0) * j / na, co = Math.cos(a), se = Math.sin(a), al = se > 0 ? c : b, q = .82; const y = Math.sign(se) * Math.pow(Math.abs(se), q) * al, z = Math.sign(co) * Math.pow(Math.abs(co), q) * w; ponto([s, y, z], [0, se / al, co / w], 0, queixo, s, a); } }
    for (let i = 0; i < ns; i++) for (let j = 0; j < na; j++) { const a = base + i * (na + 1) + j, b = a + na + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  };
  casca(BOCA, 1, 70, 0, Math.PI * 2, 40, 0); casca(0, BOCA, 14, 0, Math.PI, 20, 1); casca(-.02, BOCA, 14, Math.PI, Math.PI * 2, 20, -1);
  // céu da boca e língua: chapas escuras que fecham as duas metades
  for (const q of [1, -1]) { const base = P.length / 3, ns = 12; for (let i = 0; i <= ns; i++) { const s = BOCA * 1.12 * i / ns, [w] = medida(s); for (let j = 0; j <= 6; j++) { const z = (j / 3 - 1) * w * .97; ponto([s, q * (.004 + .028 * (1 - (j / 3 - 1) ** 2) * Math.min(1, i / 4)), z], [0, -q, 0], 1, q, s, z); } } for (let i = 0; i < ns; i++) for (let j = 0; j < 6; j++) { const a = base + i * 7 + j, b = a + 7; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  // dentes: miúdos no peixe de verdade, aqui um pouco maiores para dar medo
  for (const q of [1, -1]) for (const l of [1, -1]) for (let i = 0; i < 8; i++) { const s = .006 + i * .0155, [w] = medida(s), z = l * w * .93, alt = (.034 - i * .002) * (i % 2 ? .75 : 1), r = .0065; const topo = ponto([s, -q * alt, z * .97], [0, -q, 0], 3, q, 1, 0), c = [0, 1, 2, 3].map(k => ponto([s + Math.cos(k * 1.571) * r, 0, z + Math.sin(k * 1.571) * r], [Math.cos(k * 1.571), 0, Math.sin(k * 1.571)], 3, q, 0, 0)); for (let k = 0; k < 4; k++) ix.push(topo, c[k], c[(k + 1) % 4]); }
  // olhos
  for (const l of [1, -1]) { const s = .105, [w, c] = medida(s), base = P.length / 3; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 12; j++) { const a = i / 8 * Math.PI, b = j / 12 * Math.PI * 2, d = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]; ponto([s + d[0] * .017, c * .50 + d[1] * .017, l * w * .86 + d[2] * .017], d, 4, 1, d[0], d[1]); } for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { const a = base + i * 13 + j; ix.push(a, a + 13, a + 1, a + 13, a + 14, a + 1); } }
  // nadadeiras: as duas de trás ficam bem perto da cauda redonda, que é a marca do pirarucu
  const nad = (n, borda) => { const base = P.length / 3; for (let i = 0; i <= n; i++) { const k = i / n, [r, p] = borda(k); for (let j = 0; j <= 4; j++) { const e = j / 4; ponto([r[0] + (p[0] - r[0]) * e, r[1] + (p[1] - r[1]) * e, r[2] + (p[2] - r[2]) * e], [0, 0, 1], 2, 0, k, e); } } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = base + i * 5 + j, b = a + 5; ix.push(a, b, a + 1, b, b + 1, a + 1); } };
  for (const q of [1, -1]) nad(18, k => { const s = .66 + k * .29, m = medida(s), h = .115 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + k * .86)), .6); return [[s, q * m[q > 0 ? 1 : 2] * .85, 0], [s + .05, q * (m[q > 0 ? 1 : 2] + h), 0]]; });
  nad(20, k => { const a = (k - .5) * Math.PI * 1.15; return [[.975, Math.sin(a) * .05, 0], [.985 + Math.cos(a) * .125, Math.sin(a) * .135, 0]]; });
  for (const l of [1, -1]) { nad(10, k => { const m = medida(.23 + k * .05); return [[.23 + k * .05, -m[2] * .55, l * m[0] * .85], [.33 + k * .06, -m[2] * .8 - .10 * Math.sin(.5 + k * 2.2), l * (m[0] + .10 * Math.sin(.6 + k * 2))]]; }); nad(8, k => { const m = medida(.58 + k * .03); return [[.58 + k * .03, -m[2] * .8, l * m[0] * .5], [.64 + k * .03, -m[2] - .06, l * (m[0] * .5 + .05)]]; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(T, 4)); g.setIndex(ix); return g;
}
const matPeixe = () => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, depthWrite: true,
  uniforms: { t: { value: 0 }, a: { value: 1 }, anda: { value: 0 }, abre: { value: .3 }, L: { value: COMPRIMENTO }, passo: { value: .1 }, trilho: { value: Array.from({ length: TRILHO }, () => new THREE.Vector2()) }, engorda: { value: 0 } },
  vertexShader: `attribute vec4 d;uniform float t,anda,abre,L,passo,engorda;uniform vec2 trilho[${TRILHO}];varying vec4 e;varying vec3 nn,v,p,w;
  vec2 onde(float m){float k=m/passo;if(k<=0.)return trilho[0]+(trilho[1]-trilho[0])*k;float i=min(floor(k),float(${TRILHO - 2}));int j=int(i);return trilho[j]+(trilho[j+1]-trilho[j])*(k-i);}
  void main(){e=d;p=position;vec3 q=position,m=normalize(normal);
    if(d.y!=0.){float g=abre*(d.y>0.?.50:-.82),c=cos(g),s=sin(g);vec2 r=vec2(${BOCA}-q.x,q.y);r=vec2(r.x*c-r.y*s,r.x*s+r.y*c);q.x=${BOCA}-r.x;q.y=r.y;vec2 z=vec2(-m.x,m.y);z=vec2(z.x*c-z.y*s,z.x*s+z.y*c);m.x=-z.x;m.y=z.y;}
    // nado: a onda cresce em direção à cauda
    q.z+=sin(q.x*7.5-t*17.)*.085*q.x*q.x;if(d.x>1.5&&d.x<2.5){q.z+=sin(d.z*9.+q.x*20.-t*22.)*.018*d.w;}
    q.yz*=1.+.05*sin(q.x*16.-t*20.);
    float s=anda-q.x*L,f=smoothstep(-.05,.62,s);          // s = metros já andados por este pedaço; antes de sair da bola d'água ele está fino
    float s2=max(s,0.);vec2 o=onde(s2),dir=normalize(onde(s2+.09)-onde(s2-.09)),cima=vec2(-dir.y,dir.x)*(dir.x<-.0?-1.:1.);
    cima=vec2(-dir.y,dir.x);
    vec3 r=vec3(o+cima*q.y*L*f,q.z*L*f);w=(modelMatrix*vec4(r,1.)).xyz;vec4 k=viewMatrix*vec4(w,1.);
    vec3 nr=vec3(-dir*m.x+cima*m.y,m.z);nn=normalMatrix*nr;v=normalize(-k.xyz);gl_Position=projectionMatrix*k;if(s<-.02)e.x=9.;}`,
  fragmentShader: `uniform float t,a;varying vec4 e;varying vec3 nn,v,p,w;${RUIDO}
  void main(){if(w.y<.015||e.x>4.5)discard;vec3 m=normalize(nn);if(dot(m,v)<0.)m=-m;float f=1.-abs(dot(m,v));vec3 F=vec3(.002,.09,.115),A=vec3(.010,.40,.40),C=vec3(.11,.78,.72),E=vec3(.88,1.,.98),k;float al=a;
    if(e.x<.5){
      // escamas grandes, em fileiras desencontradas, só atrás da cabeça
      vec2 g=vec2(p.x*30.,e.w*5.1);float fila=floor(g.x);g.y+=mod(fila,2.)*.5;vec2 c=fract(g)-vec2(.0,.5);float arco=length(vec2((1.-c.x)*.85,c.y*1.25));float esc=smoothstep(.60,.70,arco)*(1.-smoothstep(.70,.86,arco));float tem=smoothstep(.23,.27,p.x)*(1.-smoothstep(.93,.99,p.x));
      float cor=fb(vec3(p.x*9.+t*5.,p.y*22.,p.z*22.+t));k=mix(A,C,smoothstep(.42,.72,cor+m.y*.22));k=mix(k,F,smoothstep(.45,.95,f));
      k=mix(k,F,tem*smoothstep(.45,.62,arco)*.55);k=mix(k,E,tem*esc*(.35+.5*cor));
      float guelra=abs(length(vec2((p.x-.125)*1.0,p.y*.75))-.095);k=mix(k,F,(1.-smoothstep(.003,.0075,guelra))*step(.15,p.x)*.9);
      float cr=fb(vec3(p.x*14.+t*8.,p.z*30.,t*2.));k=mix(k,E,smoothstep(.72,.95,m.y*.75+cr*.5)*.85);
      k=mix(k,E,smoothstep(.74,.80,fb(vec3(p.x*6.+t*9.,e.w*2.,3.)))*.55);
      if(e.y!=0.)k=mix(k,E,(1.-smoothstep(.0,.012,abs(p.y)))*.8);
      k+=vec3(1.)*pow(max(0.,dot(reflect(-v,m),normalize(vec3(-.35,.75,.55)))),26.)*.75;al*=.95;
    }else if(e.x<1.5){k=mix(vec3(.0,.03,.05),vec3(.0,.20,.24),smoothstep(.12,.0,p.x));}
    else if(e.x<2.5){float r=abs(fract(e.z*11.)-.5)*2.;float b=fb(vec3(e.z*6.,e.w*3.-t*4.,t));k=mix(A,C,b);k=mix(k,E,smoothstep(.72,.95,r)*.55);k=mix(k,E,smoothstep(.74,.96,e.w+b*.22));if(e.w>.80+b*.32)discard;al*=.88;}
    else if(e.x<3.5){k=mix(vec3(.6,.95,.93),vec3(1.),e.z);}
    else{float r=length(e.zw);k=mix(vec3(1.,.96,.78),vec3(.0,.03,.05),1.-smoothstep(.36,.46,r));}
    gl_FragColor=vec4(k,al);${FIM}}` });

// ---------- Lâmina ----------
function crescente(n = 56) { const p = [], u = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++) { p.push(i / n, j / 8, 0); u.push(i / n, j / 8); if (i < n && j < 8) { const a = i * 9 + j; ix.push(a, a + 9, a + 1, a + 9, a + 10, a + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }
const matLamina = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, some: { value: 0 }, raio: { value: .8 }, esp: { value: .3 } },
  // u.x corre do alto para baixo; a lâmina é grossa no meio e fina nas pontas, como lua minguante
  vertexShader: `uniform float raio,esp,t;varying vec2 u;varying vec3 w;void main(){u=uv;float a=1.78-uv.x*2.6;float g=pow(max(0.,sin(3.1416*pow(uv.x,.8))),.75);float r=raio-(1.-uv.y)*esp*g+sin(uv.x*26.-t*26.)*.012*uv.y;vec3 q=vec3(cos(a)*r*1.06,sin(a)*r*.95,.34-.62*uv.x+(uv.y-.5)*.10);w=(modelMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `uniform float t,k,some;varying vec2 u;varying vec3 w;${RUIDO}void main(){float b=fb(vec3(u.x*9.-t*9.,u.y*3.,t*1.5)),fio=fb(vec3(u.x*5.-t*7.,u.y*13.,2.));if(u.x>k+.03*b||w.y<.015)discard;if(b*.75+u.y*.35<some*1.25)discard;
    vec3 F=vec3(.002,.10,.125),A=vec3(.010,.44,.43),C=vec3(.13,.82,.76),E=vec3(.92,1.,.99);vec3 c=mix(F,A,smoothstep(.02,.30,u.y));c=mix(c,C,smoothstep(.44,.62,fio+u.y*.18));c=mix(c,E,smoothstep(.60,.70,fio)*.6);c=mix(c,E,smoothstep(.76,.84,u.y+b*.12));c=mix(c,F,(1.-smoothstep(.0,.07,u.y)));
    gl_FragColor=vec4(c,mix(.62,.97,u.y)*smoothstep(0.,.05,u.x));${FIM}}` });
// bola d'água de onde o peixe sai
const matBola = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 } },
  vertexShader: `uniform float t;varying vec3 nn,v,p;${RUIDO}void main(){p=position;vec3 q=position*(1.+(fb(position*2.2+vec3(t*2.4,0.,t))-.5)*.55);vec4 w=modelViewMatrix*vec4(q,1.);nn=normalMatrix*normal;v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
  fragmentShader: `uniform float t,a;varying vec3 nn,v,p;${RUIDO}void main(){float f=1.-abs(dot(normalize(nn),v)),g=atan(p.y,p.x),r=length(p.xy);float s=fb(vec3(cos(g+r*3.-t*9.)*2.2,sin(g+r*3.-t*9.)*2.2,r*3.));vec3 k=mix(vec3(.010,.40,.40),vec3(.12,.80,.74),smoothstep(.42,.62,s));k=mix(k,vec3(.9,1.,.98),smoothstep(.64,.72,s));k=mix(k,vec3(.002,.09,.115),smoothstep(.55,.92,f));gl_FragColor=vec4(k,a*.94);${FIM}}` });
// coroa de água que se levanta onde o peixe entra no chão
const matCoroa = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 } },
  vertexShader: `uniform float t,k;varying vec2 u;${RUIDO}void main(){u=uv;float g=uv.x*6.2832,alto=n(vec3(cos(g)*3.1,sin(g)*3.1,1.))*.75+n(vec3(cos(g)*8.,sin(g)*8.,2.))*.45;float s=sin(3.1416*min(1.,k*1.05));float r=.32+k*.75+uv.y*uv.y*(.25+.55*k);vec3 q=vec3(cos(g)*r,uv.y*s*(.45+alto*1.05),sin(g)*r*.75);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader: `uniform float t,k;varying vec2 u;${RUIDO}void main(){float g=u.x*6.2832;float b=fb(vec3(cos(g)*3.,sin(g)*3.,u.y*2.5-t*3.));if(b+.42-u.y*.42<k*.95)discard;vec3 c=mix(vec3(.004,.20,.23),vec3(.02,.56,.54),smoothstep(.0,.5,u.y));c=mix(c,vec3(.13,.82,.76),smoothstep(.48,.62,b));c=mix(c,vec3(.92,1.,.99),smoothstep(.66,.86,u.y+b*.2));gl_FragColor=vec4(c,.93);${FIM}}` });

export class Agua {
  constructor(cena, efeitos, sorte = Math.random) {
    this.cena = cena; this.ef = efeitos; this.sorte = sorte; this.t = 0; this.vivos = [];
    this.geo = { peixe: peixe(), lamina: crescente(), bola: new THREE.IcosahedronGeometry(1, 5), coroa: new THREE.CylinderGeometry(1, 1, 1, 96, 14, true) };
  }
  poe(m, dur, passo) { m.frustumCulled = false; this.cena.add(m); const e = { m, dur, t: 0, passo }; this.vivos.push(e); passo(e, 0); return e; }
  limpa() { this.vivos.forEach(e => this.tira(e)); this.vivos = []; }
  tira(e) { this.cena.remove(e.m); e.m.material.dispose(); }
  gotas(n, x, y, z, vx, vy, abre, tam = .04, vida = .5) { const s = this.sorte; for (let i = 0; i < n; i++) this.ef.gota(x + (s() - .5) * abre * .15, y + (s() - .5) * abre * .15, z + (s() - .5) * .2, vx * (.5 + s()) + (s() - .5) * abre, vy * (.5 + s()) + (s() - .5) * abre, (s() - .5) * abre, tam * (.4 + s()), [AGUA, ESPUMA, FUNDA][i % 3], vida * (.6 + s() * .6), 8); }
  // x, y = ombro da Iara. dur em segundos
  // pega() devolve [x, y] do ombro; espera = segundos até a mão começar o corte
  lamina(pega, lado, espera = 0, dur = .34) {
    let [x, y] = pega();
    const m = new THREE.Mesh(this.geo.lamina, matLamina()); m.scale.x = lado; m.renderOrder = 4; const u = m.material.uniforms;
    return this.poe(m, dur + espera, e => { if (e.t < espera) { [x, y] = pega(); m.visible = false; return; } m.visible = true; const k = (e.t - espera) / dur; u.t.value = this.t; u.k.value = Math.min(1.1, k * 3.6); const q = Math.max(0, (k - .28) / .72); u.some.value = q * q; const v = 1 - (1 - q) ** 2; u.raio.value = .84 + v * .30; u.esp.value = .36 - v * .10; m.position.set(x + lado * v * .16, y, .12);
      const a = 1.78 - Math.min(1, k * 3.6) * 2.6, r = u.raio.value; if (k > 0 && k < .32) this.gotas(4, x + lado * Math.cos(a) * r, y + Math.sin(a) * r, .2, lado * 1.6, Math.sin(a) * 1.5, 1.3, .035, .45); else if (k > .4 && k < .8) { const b = 1.3 - this.sorte() * 2; this.gotas(1, x + lado * (Math.cos(b) * r + v * .16), y + Math.sin(b) * r, .1, lado * 1.2, .4, .9, .035, .4); } });
  }
  // o cenário de partida (sx, sy) é a bola de água acima das mãos; ax = onde o rival está
  bola(pega, dur, junta) { const m = new THREE.Mesh(this.geo.bola, matBola()); m.renderOrder = 3; return this.poe(m, dur, (e, k) => { const p = pega(); if (!p) { e.t = 99; m.visible = false; return; } m.material.uniforms.t.value = this.t; const s = Math.min(1, e.t / junta), f = Math.min(1, (1 - k) * 4), c = (.06 + .36 * s * s * (3 - 2 * s)) * f; m.scale.setScalar(Math.max(.001, c)); m.position.copy(p); if (e.t < junta) for (let i = 0; i < 2; i++) { const a = this.sorte() * 6.28, r = .75 + this.sorte() * .5; this.ef.gota(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z, -Math.cos(a) * r * 5 + Math.sin(a) * 2, -Math.sin(a) * r * 5 - Math.cos(a) * 2, 0, .045, [AGUA, ESPUMA][i], .2, 0); } }); }
  // ate = segundos até a boca chegar ao rival; depois disso o corpo escorre a 8,5 metros por segundo
  pirarucu(sx, sy, ax, lado, ate = .26, aoBater = null) {
    // trilho: sai da bola, faz um arco por cima e desce de boca aberta até entrar no chão
    const d = Math.max(1, (ax - sx) * lado), pts = [[0, 0], [d * .22, .16], [d * .55, .06], [d * .86, -(sy - 2.05)], [d + .02, -(sy - 1.1)], [d + .12, -sy], [d + .15, -sy - 1.2], [d + .15, -sy - 4.2]].map(([x, y]) => new THREE.Vector3(x, y, 0));
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 400; const total = c.getLength(), lista = c.getSpacedPoints(TRILHO - 1);
    const m = new THREE.Mesh(this.geo.peixe, matPeixe()), u = m.material.uniforms; u.passo.value = total / (TRILHO - 1); lista.forEach((p, i) => u.trilho.value[i].set(p.x, p.y)); m.position.set(sx, sy, .05); m.scale.x = lado; m.renderOrder = 4;
    let alvo = 0, chao = 0; for (let i = 0; i < TRILHO; i++) { if (!alvo && lista[i].y <= -(sy - 1.72)) alvo = i * u.passo.value; if (!chao && lista[i].y <= -sy) chao = i * u.passo.value; }
    let bateu = false, entrou = false; const VEL = 8.5, dur = ate + (chao - alvo + COMPRIMENTO * 1.15) / VEL;
    const e = this.poe(m, dur, (e) => { const s = e.t < ate ? e.t / ate * alvo : alvo + (e.t - ate) * VEL; u.t.value = this.t; u.anda.value = s; u.abre.value = s < alvo ? .25 + .75 * Math.min(1, s / (alvo * .6)) : Math.max(.15, 1 - Math.max(0, s - alvo - .45) / .4);
      const i = Math.min(TRILHO - 1, Math.round(s / u.passo.value)), p = lista[i]; if (s < chao) this.gotas(3, sx + lado * p.x, sy + p.y, 0, -lado * 1.0, .8, 2.2, .045, .4);
      if (!bateu && s >= alvo) { bateu = true; this.gotas(26, ax - lado * .2, 1.25, .25, lado * 1.4, 1.6, 4.6, .06, .55); aoBater?.(); }
      if (!entrou && s >= chao) { entrou = true; this.coroa(sx + lado * lista[Math.round(chao / u.passo.value)].x); }
      if (entrou && e.t < dur - .1) this.gotas(3, sx + lado * d * 1.1, .1, 0, 0, 2.6, 2.4, .05, .5); });
    return e;
  }
  coroa(x) { const m = new THREE.Mesh(this.geo.coroa, matCoroa()); m.position.set(x, 0, 0); m.renderOrder = 5; const u = m.material.uniforms; this.gotas(34, x, .15, 0, 0, 3.4, 3.4, .06, .75); return this.poe(m, .62, (e, k) => { u.t.value = this.t; u.k.value = k; }); }
  // desenha cada material uma vez antes da luta e guarda: sem isso o navegador pararia no meio do golpe para preparar a tinta
  geoMat() { return matLamina(); }   // a tinta da lâmina, emprestada para os combos (agua2.js)
  ensaia() { const g = this.guarda = new THREE.Group(); [[this.geo.peixe, matPeixe()], [this.geo.lamina, matLamina()], [this.geo.bola, matBola()], [this.geo.coroa, matCoroa()]].forEach(([q, m], i) => { const o = new THREE.Mesh(q, m); o.frustumCulled = false; o.position.set(i - 1.5, 1, 0); g.add(o); }); this.cena.add(g); }
  fimDoEnsaio() { this.cena.remove(this.guarda); }
  passo(dt) { this.t += dt; for (const e of [...this.vivos]) { e.t += dt; if (e.t < e.dur) e.passo(e, e.t / e.dur); } this.vivos = this.vivos.filter(e => e.t < e.dur || (this.tira(e), false)); }
}
