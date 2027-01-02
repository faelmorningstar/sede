/* global fundo -- criado dentro da página do jogo */
// node ferramentas/capa.mjs : recorta cada lutador em pose de luta com fundo transparente (foto no preto e no branco; a diferença é a transparência)
import {abre,trazChefe,FOTOS} from './navegador.mjs';import {execFileSync} from 'child_process';
const T=[['iara','soco2',14,.6,2.6],['iara','soco',9,.8,2.6],['iara','especial1',20,.8,2.6],['saci','soco3',12,.8,2.8],['saci','especial2',14,.8,2.8],['saci','soco2',12,.8,2.8],['mula','soco3',17,.8,4.8],['boitata','parado',30,.8,4],['boitata','chute',12,.8,4.4],['boitata','especial1',12,.8,4.2],['elecutror','forte',90,0,4],['elecutror','parado',30,.3,3]].filter(t=>!process.argv[2]||t[0]===process.argv[2]);
const {p,fim}=await abre({viewport:{width:1100,height:1100}},{chefe:T.some(t=>t[0]==='elecutror')});
if(T.some(t=>t[0]==='elecutror')){await trazChefe(p)}
for(const [quem,g,q,rot,alt] of T){await p.evaluate(async([quem,g,q,rot,alt])=>{const L=__luta,P=L.palco,o=L.op,{FICHAS}=await import('./js/luta/regras.js');o.modo='sozinho';o.quem=quem==='elecutror'?'saci':quem;o.rival=quem==='iara'?'saci':'iara';L.desenhaOpcoes();if(P.cenario3d.nome!=='floresta')await P.cenario('floresta');o.quem=quem;o.modo='dois';L.comeca();document.querySelectorAll('body>div').forEach(e=>e.style.visibility='hidden');
 for(let i=0;i<150;i++){L.umPasso([{},{}]);P.atualiza(L.l,1/60,{alfa:1})}const[a,b]=L.l.lutadores;a.x=0;b.x=2.4;for(let i=0;i<60;i++){L.umPasso([{},{}]);P.atualiza(L.l,1/60,{alfa:1})}a.x=0;
 if(g!=='parado'){const f=FICHAS[quem].golpes[g];Object.assign(a,{estado:'golpe',anim:f.anim,nomeGolpe:g,golpe:f,dur:f.total,q:0,conta:a.conta+1,mira:1.5});if(quem==='iara')P.efeitos.golpeIara(g,a,P.bonecos[0]);for(let i=0;i<q;i++){a.q++;a.ax=a.x;P.atualiza(L.l,1/60,{alfa:1})}}
 P.bonecos[1].grupo.visible=false;P.cenario3d.grupo.visible=false;P.sombras.concat(P.estrelas).forEach(s=>s.visible=false);P.bonecos[0].grupo.rotation.y=rot;P.r.setPixelRatio(1.4);P.tamanho?.();
 const d=alt*1.25/(2*Math.tan(.2793));P.cam.position.set(.5,alt*.45+.2,d);P.cam.lookAt(.5,alt*.45,0);P.contorno.visible=false;window.fundo=c=>{P.r.setClearColor(c);P.r.clear();P.r.render(P.cena,P.cam)}},[quem,g,q,rot,alt]);
 for(const [n,c] of [['p',0],['b',0xffffff]]){const u=await p.evaluate(c=>{fundo(c);return __luta.palco.r.domElement.toDataURL('image/png')},c);(await import('fs')).writeFileSync(`${FOTOS}capa_${quem}_${g}_${n}.png`,Buffer.from(u.split(',')[1],'base64'))}}
await fim();
execFileSync('python3',['-c',`
import sys,numpy as np
from PIL import Image
for f in sys.argv[1:]:
    p,b=[np.asarray(Image.open(f+x+'.png').convert('RGB')).astype('f4') for x in('_p','_b')]
    a=np.clip(255-(b-p).mean(2),0,255);c=np.where(a[...,None]>2,p*255/np.maximum(a[...,None],1),0).clip(0,255)
    Image.fromarray(np.dstack([c,a]).astype('u1'),'RGBA').save(f+'.png')`,...T.map(t=>`${FOTOS}capa_${t[0]}_${t[1]}`)]);
