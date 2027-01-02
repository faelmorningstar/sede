/* global foto -- criado dentro da página do jogo */
// Retratos dos lutadores (fundo transparente) e fotos dos cenários para o menu, tirados dos nossos modelos 3D.
// node ferramentas/retratos.mjs <quem|cenario> ... O transparente sai de duas fotos iguais, uma em fundo preto e outra em branco.
import {abre,trazChefe,FOTOS} from './navegador.mjs';import {execFileSync} from 'child_process';const [,,tipo,nome,dx='0',dy='0',dz='0',mx='0',my='0']=process.argv;
const ret=tipo==='quem';const {p,fim}=await abre({viewport:ret?{width:512,height:512}:{width:640,height:360}},{chefe:nome==='elecutror'});
if(nome==='elecutror'){await trazChefe(p)}
await p.evaluate(async([ret,nome,dx,dy,dz,mx,my])=>{const L=__luta,P=L.palco,o=L.op;o.modo=nome==='elecutror'?'sozinho':'dois';
 if(ret){if(nome==='elecutror'){o.quem='iara';o.rival=nome}else{o.quem=nome;o.rival=nome==='iara'?'saci':'iara'}}L.desenhaOpcoes();await P.cenario(ret?'floresta':nome);L.comeca();
 document.querySelectorAll('body>div').forEach(e=>e.style.visibility='hidden');for(let i=0;i<140;i++){L.umPasso([{},{}]);P.atualiza(L.l,1/60,{alfa:1,menu:!ret,rodape:0})}
 const some=()=>{P.sombras.forEach(s=>s.visible=false);P.estrelas.forEach(s=>s.visible=false)};
 if(!ret){P.bonecos.forEach(b=>b.grupo.visible=false);some();P.magma&&(P.magma.grupo&&(P.magma.grupo.visible=false));window.foto=()=>P.desenha();foto();return}
 const B=L.bonecos[nome],outro=P.bonecos.find(b=>b!==B);outro.grupo.visible=false;some();P.cenario3d.grupo.visible=false;
 const osso=nome==='mula'?'fogo1':'cabeca';let c;try{c=B.posicaoOsso(osso,P.v.clone())}catch{c=P.v.clone().set(B.grupo.position.x,1.6,0)}
 const s=nome==='elecutror'?-1:1;P.cam.position.set(c.x+s*dx,c.y+dy,c.z+dz);P.cam.lookAt(c.x+s*mx,c.y+my,c.z);
 window.foto=cor=>{P.fundo.set(cor);P.desenha()}},[ret,nome,+dx,+dy,+dz,+mx,+my]);
if(ret){for(const [k,c] of [['p','#000000'],['b','#ffffff']]){await p.evaluate(c=>foto(c),c);await p.screenshot({path:`${FOTOS}r_${nome}_${k}.png`})}
 execFileSync('python3',['-c',`
import numpy as np,sys
from PIL import Image
n,F=sys.argv[1:3];p,b=[np.asarray(Image.open(f'{F}r_{n}_{k}.png').convert('RGB')).astype('f4')/255 for k in 'pb']
a=np.clip(1-(b-p).max(2),0,1);c=np.clip(p/np.maximum(a,.02)[...,None],0,1)
Image.fromarray((np.dstack([c,a])*255).round().astype('u1'),'RGBA').save(f'{F}r_{n}.png')`,nome,FOTOS])}
else await p.screenshot({path:`${FOTOS}r_${nome}.png`});await fim();
