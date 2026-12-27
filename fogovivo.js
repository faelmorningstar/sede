// FOGO VIVO: faz a chama presa no corpo se mexer o tempo todo, quadro a quadro, em vez de ficar parada ou trocar de desenho.
// Por quê aqui, na placa de vídeo: são milhares de pontos. Mover cada um pelo programa principal pesaria; na placa sai quase de graça.
import * as THREE from 'three';
const RUIDO = `float hv(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float nv(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hv(i),hv(i+vec3(1,0,0)),f.x),mix(hv(i+vec3(0,1,0)),hv(i+vec3(1,1,0)),f.x),f.y),mix(mix(hv(i+vec3(0,0,1)),hv(i+vec3(1,0,1)),f.x),mix(hv(i+vec3(0,1,1)),hv(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

// ---------- Boitatá: olhos e costas ----------
// Cada língua de fogo é uma pecinha solta. Para ela lamber como vela, é preciso saber onde fica a raiz dela.
function raizes(geo) {
  const n = geo.attributes.position.count, pai = Int32Array.from({ length: n }, (_, i) => i), acha = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; }, ix = geo.index.array, P = geo.attributes.position, U = geo.attributes.uv;
  for (let i = 0; i < ix.length; i += 3) { const a = acha(ix[i]); pai[acha(ix[i + 1])] = a; pai[acha(ix[i + 2])] = a; }
  // pontos no mesmo lugar são da mesma língua, mesmo que o arquivo os guarde separados
  const lugar = new Map(); for (let i = 0; i < n; i++) { const c = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2e4)).join(); if (lugar.has(c)) pai[acha(i)] = acha(lugar.get(c)); else lugar.set(c, i); }
  const soma = new Map(); for (let i = 0; i < n; i++) if (U.getY(i) > .9) { const r = acha(i), s = soma.get(r) || [0, 0, 0, 0]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3]++; soma.set(r, s); }
  const saida = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = acha(i), s = soma.get(r); if (s) saida.set([s[0] / s[3], s[1] / s[3], s[2] / s[3], (r * .6180339) % 1], i * 4); else saida.set([P.getX(i), P.getY(i), P.getZ(i), 0], i * 4); }
  geo.setAttribute('raiz', new THREE.BufferAttribute(saida, 4)); return soma.size;
}
export function acendeFogoVivo(b) {
  const u = { t: { value: 0 } };
  // Olhos com mais fogo: uma segunda camada de línguas, maior e em outro ritmo, por trás da primeira.
  // Por quê duas camadas: esticar uma só deixaria buracos entre as línguas; duas se cobrem, como numa fogueira cheia.
  const olhos = b.chamas.find(m => /Olhos/.test(m.name)), extra = olhos.clone(); extra.geometry = olhos.geometry.clone(); extra.morphTargetInfluences = olhos.morphTargetInfluences; extra.userData = { camada: 1 }; extra.name = 'Boitata_Fogo_Olhos_2'; extra.renderOrder = 1.9; extra.frustumCulled = false; olhos.parent.add(extra);
  [...b.chamas, extra].forEach(m => {
    raizes(m.geometry); const fundo = !!m.userData.camada; const olho = /Olhos/.test(m.name), mat = m.material = m.material.clone(); mat.name = 'Boitata_Fogo';
    mat.onBeforeCompile = s => {
      s.uniforms.t = u.t;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 raiz;uniform float t;varying float vh,vsem;\n${RUIDO}`)
        // estica e encolhe a partir da raiz, e a ponta balança mais que a base
        .replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
          vh=1.-uv.y;vsem=raiz.w*40.+${fundo ? '17.3' : '0.'};vec3 ao=position-raiz.xyz;float tam=length(ao);
          float lambe=nv(vec3(vsem,t*5.5,1.))*.75+nv(vec3(vsem,t*13.,5.))*.35-.42;
          transformed+=ao*vh*(lambe*${olho ? '1.7' : '1.05'}+${fundo ? '1.25' : olho ? '.55' : '0.'});${olho ? `transformed.y+=vh*vh*tam*${fundo ? '1.15' : '.45'};` : ''}   // nos olhos, a chama cresce e sobe
          vec3 ond=vec3(sin(t*9.+vsem+vh*4.),sin(t*7.3+vsem*1.7+vh*3.),sin(t*11.+vsem*2.3+vh*5.));
          transformed+=ond*vh*vh*tam*${olho ? '.26' : '.20'};`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float t;varying float vh,vsem;\n${RUIDO}`)
        // o desenho da língua entorta e é comido por um ruído que sobe: é isso que dá a sensação de estar queimando
        .replace('#include <map_fragment>', `vec2 q=vMapUv;float r1=nv(vec3(q.x*2.5,q.y*3.+t*4.2,vsem)),r2=nv(vec3(q.x*6.,q.y*7.+t*7.5,vsem+9.));
          q.x+=(r1-.5)*.62*vh+(r2-.5)*.2*vh;q.y=clamp(q.y-(r1-.5)*.34*vh,.01,.99);vec4 cf=texture2D(map,q);
          cf.a*=smoothstep(-.12,.16,r1*.75+r2*.45-vh*.62);cf.rgb*=.86+.5*r2;cf.rgb+=vec3(.55,.34,.08)*smoothstep(.62,.9,r1)*(1.-vh);diffuseColor*=cf;`);
    }; mat.customProgramCacheKey = () => 'fogovivo' + olho + fundo; mat.needsUpdate = true;
  });
  // onde ficam os dois olhos, medidos a partir do osso da cabeça: dali saem as fagulhas
  const m = b.chamas.find(m => /Olhos/.test(m.name)), P = m.geometry.attributes.position, i = m.skeleton.bones.findIndex(o => o.name === 'cabeca'), inv = m.skeleton.boneInverses[i];
  b.olhos = [1, -1].map(l => { const c = new THREE.Vector3(), p = new THREE.Vector3(); let n = 0; for (let k = 0; k < P.count; k++) { p.fromBufferAttribute(P, k); if (p.x * l > 0) { c.add(p); n++; } } return c.divideScalar(n).applyMatrix4(m.bindMatrix).applyMatrix4(inv); });
  return u;
}

// ---------- Mula: a chama no lugar da cabeça ----------
// O arquivo traz, para cada ponto dos 8 desenhos, para onde ele vai no desenho seguinte (_vai) e de onde veio (_vem).
// É como pedir ao desenhista os quadros do meio: entre um desenho e outro há quantos quadros a tela aguentar.
export function acendeChamaMula(b) {
  const u = { t: { value: 0 }, fase: { value: 0 }, vento: { value: 0 } };
  b.modelo.traverse(m => {
    if (!m.isMesh || !m.geometry.attributes._vai) return;
    const S = m.geometry.attributes.skinIndex, qual = m.skeleton.bones.map(o => +(o.name.match(/^CTRL_fogo(\d)/)?.[1] ?? 0)), d = new Float32Array(S.count); for (let i = 0; i < S.count; i++) d[i] = qual[S.getX(i)];
    m.geometry.setAttribute('desenho', new THREE.BufferAttribute(d, 1));
    m.material.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 _vai,_vem;attribute float desenho;uniform float t,fase,vento;\n${RUIDO}`)
        .replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
          // dv: quanto falta (positivo) ou já passou (negativo) da vez deste desenho
          float dv=mod(desenho-fase+4.,8.)-4.,ad=abs(dv);transformed+=(dv>0.?_vem*dv:_vai*-dv)*.8;
          transformed${/Borda/.test(m.material.name) ? '+' : '-'}=normalize(normal)*.03*smoothstep(.42,.60,ad);   // na troca, um murcha por dentro enquanto o outro cresce
          float al=smoothstep(1.55,2.9,position.y);
          transformed.x+=(sin(position.y*5.-t*8.3)*.045+sin(position.y*11.-t*14.7+position.z*4.)*.020)*al;
          transformed.z+=(sin(position.y*4.3-t*7.1+1.7)*.055+sin(position.y*9.-t*12.9+position.x*5.)*.022)*al-vento*.085*al*(.4+.6*al);
          transformed.y+=(nv(vec3(position.x*3.,position.z*3.,t*3.1))-.42)*.24*al*al-abs(vento)*.02*al;`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nif(ad>.60)gl_Position=vec4(2.,2.,2.,1.);');   // os outros desenhos esperam fora da tela
    }; m.material.customProgramCacheKey = () => 'chama-mula' + m.material.name; m.material.needsUpdate = true;
  });
  return u;
}
