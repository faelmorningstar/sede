/* global anda -- criado dentro da página do jogo */
// Desenho de cada golpe para os botões do celular: foto do nosso modelo 3D no meio do golpe, em fundo escuro.
// node ferramentas/icones.mjs quem saida golpe:quadros[:dx:dy:dist] ...   (golpe = soco chute voadora especial1 especial2 especial3 sumico forte)
import {abre,FOTOS} from './navegador.mjs';import {execFileSync} from 'child_process';const [,,quem,saida,...gs]=process.argv;
const {p,fim}=await abre({viewport:{width:360,height:360}});const fs=[];
for(const g of gs){const [n,qs,dx='.9',dy='1.1',dist='6']=g.split(':');
 await p.evaluate(async([quem,n])=>{const L=__luta,P=L.palco,o=L.op;if(!P.semEstrela){const f=P.acontece.bind(P);P.acontece=(l,e)=>e.tipo==='acertou'||e.tipo==='defendeu'?0:f(l,e);P.semEstrela=1}o.quem=quem;o.rival=quem==='iara'?'saci':'iara';o.modo='dois';L.desenhaOpcoes();if(P.cenario3d.nome!=='floresta')await P.cenario('floresta');L.comeca();document.querySelectorAll('body>div').forEach(e=>e.style.visibility='hidden');
  window.anda=(k,e={})=>{for(let i=0;i<k;i++){L.umPasso([{...e},{}]);P.atualiza(L.l,1/60,{alfa:1,menu:false,rodape:0})}};anda(150);const[a,b]=L.l.lutadores;a.x=0;b.x=n==='soco'||n==='chute'?3.4:3;a.poder=100;anda(12);window.x0=a.x;
  const bot={voadora:'soco',sumico:'especial1',especial3:'especial2'}[n]||n;if(n==='voadora'){anda(1,{cima:true});anda(13);anda(1,{[bot]:true})}else anda(1,{[bot]:true,...(n==='sumico'||n==='especial3'?{dir:true}:{})})},[quem,n]);
 let a=1;for(const q of qs.split(',').map(Number)){await p.evaluate(([k,dx,dy,dist])=>{anda(k);const P=__luta.palco,x=__luta.l.lutadores[0].x;P.bonecos[1].grupo.visible=false;P.cenario3d.grupo.visible=false;P.sombras.forEach(s=>s.visible=false);P.estrelas.forEach(s=>s.visible=false);
   P.cam.position.set(x+dx,dy+.3,dist);P.cam.lookAt(x+dx,dy,0);P.fundo.set({iara:'#3a2350',saci:'#4d1c20',boitata:'#1d3b2e',mula:'#2b2058'}[P.bonecos[0].quem]);P.desenha();P.bonecos[1].grupo.visible=true},[q-a,+dx,+dy,+dist]);a=q;const f=`${FOTOS}i_${quem}_${n}_${q}.png`;await p.screenshot({path:f});fs.push(f)}}
if(saida!=='-')execFileSync('python3',['-c',`
import sys
from PIL import Image,ImageDraw
fs=sys.argv[2:];c=6;r=-(-len(fs)//c);o=Image.new('RGB',(220*c,220*r));d=ImageDraw.Draw(o)
for i,f in enumerate(fs):
    x,y=220*(i%c),220*(i//c);o.paste(Image.open(f).convert('RGB').resize((216,216)),(x,y));d.text((x+4,y+3),f.split('/')[-1][2:-4],fill='white')
o.save(sys.argv[1],quality=85)`,`${FOTOS}ic_${saida}.jpg`,...fs]);await fim();
