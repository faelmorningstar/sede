// CENÁRIOS: os três lugares da luta. Só o escolhido é baixado, porque os lutadores já pesam cerca de 30 MB.
// Na floresta e na sala do tanque a luz já vem pintada nas peças (feita antes, no Blender): o jogo só mostra a cor pronta.
// É como uma maquete com as sombras pintadas à mão: bonita e sem precisar de lâmpadas ligadas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const cor = h => new THREE.Color(h);
// véu: mistura com o que está atrás, mas continua na fila de pintura que nós escolhemos (os 'transparent' do three.js iriam por cima dos lutadores)
const VEU = { blending: THREE.CustomBlending };
// fundo: cor atrás de tudo | sombra: cor e força da sombra dos lutadores | luz: céu, chão, luz da frente e luz de trás (cor, força)
export const ARENAS = {
  cordel: { nome: 'Deserto de cordel', fundo: 0xefe0c0, sombra: [0x1a1512, 1], ceu: [0xfff4dd, 0xb98c5a, 1.7], chave: [0xffffff, 2.6], contra: [0xffe2b0, 1.8], noite: [.20, .13, .34] },
  floresta: { nome: 'Rio das vitórias-régias', fundo: 0x6b8a85, nevoa: [0x5f7f7a, 10, 46, .93], sombra: [0x0b1210, .72], ceu: [0xd6ece4, 0x6d7a5e, 1.45], chave: [0xfff0d8, 2.35], contra: [0xbfe6d8, 1.9], noite: [.32, .26, .5] },
  earthcorp: { nome: 'Sala do tanque', fundo: 0x0b1518, nevoa: [0x16292e, 9, 34, .8], sombra: [0x020506, .88], ceu: [0xcfe8ee, 0x4a5a60, 1.4], chave: [0xf2f8ff, 2.3], contra: [0x7fdcf0, 2.3], noite: [.42, .3, .5] }
};
const RUIDO = `float sorteio(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(sorteio(i),sorteio(i+vec3(1,0,0)),f.x),mix(sorteio(i+vec3(0,1,0)),sorteio(i+vec3(1,1,0)),f.x),f.y),mix(mix(sorteio(i+vec3(0,0,1)),sorteio(i+vec3(1,0,1)),f.x),mix(sorteio(i+vec3(0,1,1)),sorteio(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export class Cenario {
  constructor(cena, renderizador) { this.cena = cena; this.nitidezTextura = renderizador.capabilities.getMaxAnisotropy(); this.prontos = {}; this.nome = null; this.geral = { hora: { value: 0 }, tinta: { value: cor(0xffffff) }, corNevoa: { value: cor(0) }, nevoa: { value: new THREE.Vector3(1, 2, 0) } }; }
  get ficha() { return ARENAS[this.nome] || ARENAS.cordel; }
  // Baixa uma vez e guarda: trocar de volta para um cenário já visto é na hora
  carrega(nome) { return this.prontos[nome] ??= this.monta(nome).catch(e => { delete this.prontos[nome]; throw e; }); }
  async mostra(nome) {
    this.pedido = nome; const grupo = await this.carrega(nome); if (this.pedido !== nome) return false;   // a pessoa já escolheu outro enquanto este baixava
    if (this.grupo) this.cena.remove(this.grupo); this.grupo = grupo; this.nome = nome; this.cena.add(grupo);
    const n = this.ficha.nevoa; if (n) { this.geral.corNevoa.value.copyLinearToSRGB(cor(n[0])); this.geral.nevoa.value.set(n[1], n[2], n[3]); } return true;
  }
  async textura(arq, dados = false) { const t = await new THREE.TextureLoader().loadAsync('arena/' + arq); t.anisotropy = this.nitidezTextura; if (dados) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  // As cores das peças já são as da tela, por isso saem direto, sem outra conversão
  tinta(vertice, pedaco, extra = {}, ligadas = {}) {
    return new THREE.ShaderMaterial({ uniforms: { ...this.geral, ...ligadas }, ...extra,
      vertexShader: `varying vec3 lugar;varying float longe;${vertice.fora || ''}void main(){vec4 m=modelMatrix*vec4(position,1.);lugar=m.xyz;vec4 v=viewMatrix*m;longe=-v.z;${vertice.dentro || ''}gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float hora;uniform vec3 tinta,corNevoa,nevoa;varying vec3 lugar;varying float longe;${pedaco.fora || ''}
        vec3 enevoa(vec3 c){return mix(c,corNevoa,smoothstep(nevoa.x,nevoa.y,longe)*nevoa.z);}void main(){${pedaco.dentro}}` });
  }
  async monta(nome) {
    const g = new THREE.Group(), [glb, ...tex] = await Promise.all([new GLTFLoader().loadAsync(`arena/${nome}.glb`), ...({ cordel: ['cordel-ceu.png', 'chao.png'], floresta: ['floresta-margem.jpg', 'floresta-rio.jpg'], earthcorp: ['earthcorp-piso.jpg'] })[nome].map(a => this.textura(a))]);
    const pecas = []; glb.scene.updateMatrixWorld(true); glb.scene.traverse(o => { if (o.isMesh) pecas.push(o); });
    const pinta = { ...this.comuns(), ...this[nome](g, tex) };
    for (const o of pecas) { const p = pinta[o.name]; if (!p) continue; o.material.dispose(); o.material = p.m; o.renderOrder = p.ordem; o.frustumCulled = false; g.add(o); }
    g.userData.chao = ['piso', 'margem', 'rio'].map(n => pinta[n]?.m).filter(Boolean); return g;
  }
  comuns() {
    // alfa da cor = recado de cada peça: 255 parada, até 150 luzinha que pisca, 200 alarme, 230 faísca
    const cor4 = { fora: 'attribute vec4 color;varying vec4 c;', dentro: 'c=color;' };
    return {
      fixo: { ordem: -30, m: this.tinta(cor4, { fora: 'varying vec4 c;', dentro: `float k=c.a*255.,b=1.;vec3 q=c.rgb;
        if(k<150.5){q=max(vec3(0.),mix(vec3(dot(q,vec3(.33))),q,2.6));b=step(.28,fract(sin(floor(hora*(1.+mod(k,5.)*.6)+k*3.7)*12.9898+k)*437.58))*.75+.35;}
        else if(k<215.){q=vec3(.95,.13,.08);b=.4+.6*pow(.5+.5*sin(hora*3.4),2.);}
        else if(k<240.)b=step(.72,fract(sin(floor(hora*13.)*7.13+floor(lugar.x*3.))*917.3))*1.2;
        gl_FragColor=vec4(enevoa(q*b)*tinta,1.);` }, { side: THREE.DoubleSide }) },
      vidro: { ordem: -12, m: this.tinta({ fora: 'varying vec3 nn,vv;', dentro: 'vv=cameraPosition-m.xyz;' }, { fora: 'varying vec3 vv;', dentro: `vec3 n=normalize(cross(dFdx(lugar),dFdy(lugar)));float f=pow(1.-abs(dot(n,normalize(vv))),3.);
        float brilho=smoothstep(.06,.0,abs(fract(lugar.x*.55+lugar.y*.32)-.5)-.05)*.05;gl_FragColor=vec4(vec3(.55,.85,.9)*tinta,.05+f*.42+brilho);` }, { ...VEU, depthWrite: false, side: THREE.DoubleSide }) },
      tela: { ordem: -29, m: this.tinta({ fora: 'attribute vec4 color;varying vec2 p;', dentro: 'p=color.rg*2.-1.;' }, { fora: 'varying vec2 p;', dentro: `float y=abs(p.y-sin(p.x*9.+hora*2.2)*.38*(.6+.4*sin(hora*.7+p.x*3.)));float l=.6+.4*sin(p.y*85.);
        gl_FragColor=vec4(enevoa(vec3(.2,.85,.72)*(.16+smoothstep(.16,.03,y)*.9)*l)*tinta,1.);` }, { side: THREE.DoubleSide }) },
      facho: { ordem: -11, m: this.tinta({ fora: 'attribute vec4 color;varying vec2 p;', dentro: 'p=color.rg*2.-1.;' }, { fora: 'varying vec2 p;', dentro: `gl_FragColor=vec4(vec3(1.,.9,.68)*tinta,smoothstep(1.,.1,abs(p.x))*smoothstep(-.95,.3,p.y)*(.10+.025*sin(hora*.5+lugar.x)));` }, { ...VEU, depthWrite: false, side: THREE.DoubleSide }) }
    };
  }
  // Deserto: o risco da goiva é desenhado na hora. Onde bate sol a goiva tira mais madeira e aparece o papel.
  cordel(g, [ceu, chao]) {
    for (const t of [ceu, chao]) t.colorSpace = THREE.NoColorSpace; const liso = map => this.tinta({ fora: 'varying vec2 u;', dentro: 'u=uv;' }, { fora: 'varying vec2 u;uniform sampler2D mapa;', dentro: 'gl_FragColor=vec4(texture2D(mapa,u).rgb*tinta,1.);' }, { depthWrite: false }, { mapa: { value: map } });
    const papelTinta = this.tinta({ fora: 'varying vec2 u;', dentro: 'u=uv;' }, { fora: 'varying vec2 u;uniform sampler2D mapa;', dentro: 'gl_FragColor=vec4(mix(vec3(.102,.082,.071),vec3(.937,.878,.753),smoothstep(.08,.88,texture2D(mapa,u).r))*tinta,1.);' }, { depthWrite: false }, { mapa: { value: ceu } });
    const c = new THREE.Mesh(new THREE.PlaneGeometry(64, 32).translate(0, 16, 0), papelTinta); c.position.set(0, -6.9, -34); c.renderOrder = -40; g.userData.ceu = c; g.add(c);
    for (const [w, h, y, z, o] of [[120, 32, -.01, -25.2, -39], [30, 16.25, 0, -1.125, -38]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), liso(chao)); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.renderOrder = o; g.add(m); }
    const chapado = (r, v, b) => `gl_FragColor=vec4(vec3(${r},${v},${b})*tinta,1.);`, PAPEL = chapado('.937', '.878', '.753'), TINTA = chapado('.102', '.082', '.071');
    return {
      sombra: { ordem: -37, m: this.tinta({}, { dentro: TINTA }, { depthTest: false, depthWrite: false, side: THREE.DoubleSide }) },
      halo: { ordem: -36, m: this.tinta({}, { dentro: PAPEL }, { side: THREE.BackSide }) }, risco: { ordem: -36, m: this.tinta({}, { dentro: TINTA }, { side: THREE.BackSide }) },
      tinta: { ordem: -35, m: this.tinta({}, { dentro: TINTA }, { side: THREE.DoubleSide }) }, fenda: { ordem: -34, m: this.tinta({}, { dentro: PAPEL }, { side: THREE.DoubleSide }) },
      gravura: { ordem: -35, m: this.tinta({ fora: 'attribute vec4 _traco;attribute float _tom;varying vec4 t;varying float s;', dentro: 't=_traco;s=_tom;' }, { fora: 'varying vec4 t;varying float s;' + RUIDO, dentro: `
        float u=t.x+t.y*.62+ruido(t.xyz*.12+3.)*2.2,onda=abs(fract(u)*2.-1.),tom=s*smoothstep(t.w+.12,t.w+.32,ruido(t.xyz*vec3(.9,.9,.13)));
        float fino=clamp(fwidth(u)*2.,.02,1.),claro=smoothstep(-fino,fino,tom-onda);claro=mix(claro,tom,smoothstep(.5,1.2,fino))*smoothstep(.0,.08,tom);   // risco menor que um pixel vira a média, para não cintilar
        gl_FragColor=vec4(mix(vec3(.102,.082,.071),vec3(.937,.878,.753),claro)*tinta,1.);` }) }
    };
  }
  // Chão e rio: foto da luz vista de cima, encaixada pela posição no mundo (x, z)
  chapa(mapa, x0, x1, perto, fundo, ordem, extra = '', brilho = 1) {
    mapa.colorSpace = THREE.NoColorSpace; return { ordem, m: this.tinta({}, { fora: 'uniform sampler2D mapa;' + RUIDO, dentro: `vec2 u=vec2((lugar.x-(${x0.toFixed(2)}))/${(x1 - x0).toFixed(2)},(-lugar.z-(${perto.toFixed(2)}))/${(fundo - perto).toFixed(2)});${extra}
      gl_FragColor=vec4(enevoa(texture2D(mapa,clamp(u,.002,.998)).rgb*${brilho.toFixed(2)})*tinta,1.);` }, { side: THREE.DoubleSide }, { mapa: { value: mapa } }) };
  }
  floresta(g, [margem, rio]) {
    return { margem: this.chapa(margem, -13, 13, -3.5, 2.6, -31, '', .72), rio: this.chapa(rio, -20, 20, 1, 13.5, -32, 'u+=vec2(ruido(vec3(lugar.x*1.6,lugar.z*5.,hora*.55))-.5,ruido(vec3(lugar.x*1.3+9.,lugar.z*4.,hora*.5))-.5)*vec2(.006,.022);') };
  }
  earthcorp(g, [piso]) { return { piso: this.chapa(piso, -13, 13, -3.5, 14.5, -31) }; }
  passo(dt, cx, noite, altura) {
    this.geral.hora.value = (this.geral.hora.value + dt) % 600; const n = this.ficha.noite; this.geral.tinta.value.setRGB(1 + (n[0] - 1) * noite, 1 + (n[1] - 1) * noite, 1 + (n[2] - 1) * noite);
    this.grupo?.userData.chao.forEach(m => { m.depthWrite = altura > .05; });                    // no menu do celular em pé a câmera desce abaixo do chão: ali ele não pode tapar os lutadores
    const c = this.grupo?.userData.ceu; if (c) c.position.x = cx * .82;                        // o horizonte acompanha a câmera, porque coisa muito longe parece não sair do lugar
  }
}
