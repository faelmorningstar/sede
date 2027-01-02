// node ferramentas/claroes.mjs quem arena [calmo] : mede os clarões de cada golpe, quadro a quadro, pela regra internacional (WCAG 2.3.1).
// Clarão = a luz de um ponto sobe e desce (ou o contrário) pelo menos 10% do máximo, com o lado escuro abaixo de 80%.
// Passa do limite quando mais de 3 clarões em 1 segundo cobrem 25% de um pedaço de 1/3 x 1/3 da tela. Vermelho forte é contado à parte.
import {abre,trazChefe} from './navegador.mjs';const [,,q,ar='earthcorp',calmo]=process.argv;const r=q==='saci'?'iara':'saci';
const {p,fim}=await abre({viewport:{width:320,height:180}},{chefe:q==='elecutror'});
if(q==='elecutror'){await trazChefe(p)}
const R=await p.evaluate(async([q,r,ar,calmo])=>{const L=__luta,P=L.palco,o=L.op;if(calmo)L.mudaCfg('calmo','sim');const chefe=q==='elecutror';o.quem=chefe?r:q;o.rival=chefe?q:r;o.arena=ar;L.desenhaOpcoes();await P.cenario(ar);
 P.regulaQualidade=()=>{};P.r.setPixelRatio(1);if(calmo==='fundo'){P.desenha();const R=P.r.render.bind(P.r),A=P.calma.aplica.bind(P.calma);let pula=0;P.r.render=(c,k)=>{if(pula&&c===P.cena){pula=0;return}R(c,k)};P.calma.aplica=(r,d)=>{A(r,d);pula=1}}const gl=P.r.getContext(),out={};
 const mede=(passos,ent,prep)=>{L.comeca();for(let i=0;i<130;i++){L.umPasso([{},{}])}prep(L.l);for(let i=0;i<30;i++)P.atualiza(L.l,1/60,{alfa:1});
  const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,C=4,cw=W/C|0,ch=H/C|0,N=cw*ch,buf=new Uint8Array(W*H*4),lin=Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
  const S=[0,1].map(()=>({ext:new Float32Array(N).fill(-1),dir:new Int8Array(N),ev:Array.from({length:N},()=>[])}));let pior=[0,0],quando=[0,0];
  for(let k=0;k<passos;k++){L.umPasso([chefe?{}:ent(k,L.l),chefe?ent(k,L.l):{}]);P.atualiza(L.l,1/60,{alfa:1});P.desenha();gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buf);
   for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){let l=0,v=0;for(let j=0;j<C;j+=1)for(let i=0;i<C;i+=1){const n=((y*C+j)*W+x*C+i)*4,a=lin[buf[n]],b=lin[buf[n+1]],c=lin[buf[n+2]];l+=.2126*a+.7152*b+.0722*c;if(a/(a+b+c+1e-6)>=.8)v+=Math.max(0,a-b-c)}l/=C*C;v/=C*C;const c=y*cw+x;
    [l,v].forEach((z,t)=>{const s=S[t],lim=t?20/320:.1;if(s.ext[c]<0){s.ext[c]=z;return}const d=z-s.ext[c];if(s.dir[c]===0){if(Math.abs(d)>=lim&&Math.min(z,s.ext[c])<.8){s.dir[c]=Math.sign(d);s.ext[c]=z;s.ev[c].push(k)}}else if(s.dir[c]*d>0)s.ext[c]=z;else if(Math.abs(d)>=lim&&Math.min(z,s.ext[c])<.8){s.dir[c]*=-1;s.ext[c]=z;s.ev[c].push(k)}})}
   // o olho reage quando uma área grande muda JUNTA: conta só se 25% do pedaço muda para o mesmo lado em até 5 quadros (chama miúda, cada ponto numa hora, não soma)
   S.forEach((s,t)=>{const jw=cw/3|0,jh=ch/3|0;let w=0;for(let y=0;y+jh<=ch;y+=3)for(let x=0;x+jw<=cw;x+=3,w++){let sobe=0,desce=0;for(let j=0;j<jh;j++)for(let i=0;i<jw;i++){const c=(y+j)*cw+x+i,e=s.ev[c],u=e[e.length-1];if(u>k-5)s.dir[c]>0?sobe++:desce++}
     const J=(s.jan??=[])[w]??={d:0,e:[]},n=jw*jh*.25,v=sobe>=n&&sobe>desce?1:desce>=n?-1:0;if(v&&v!==J.d){J.d=v;J.e.push(k)}while(J.e.length&&J.e[0]<=k-60)J.e.shift();const u=J.e.length/2;if(u>pior[t]){pior[t]=u;quando[t]=k}}})}
  return {luz:pior[0],vermelho:pior[1],quadro:quando}};
 const eu=chefe?1:0,G=Object.keys(P.bonecos&&(L.l.lutadores[eu],(await import('./js/luta/regras.js')).FICHAS[q].golpes));
 for(const g of G){if(g==='sumico')continue;out[g]=mede(g==='forte'?230:130,(k,l)=>{const a=l.lutadores[eu];if(k===4)return g==='voadora'?{cima:true}:g==='especial3'?{[a.lado>0?'dir':'esq']:true,especial2:true}:g==='fase2'?{baixo:true,especial2:true}:{[g]:true};if(g==='voadora'&&k===20)return{soco:true};if(g==='especial3'&&k<4&&k>1)return{[a.lado>0?'dir':'esq']:true};return{}},l=>{const[a,b]=l.lutadores;a.x=-.8;b.x=.8;l.lutadores[eu].poder=100;l.lutadores[eu].vida=100;if(g==='fase2'){l.lutadores[eu].vida=40;l.lutadores[eu].fase2=true}l.lutadores[eu].recarga={}});out[g].saiu=L.l.lutadores[eu].conta}
 return out},[q,r,ar,calmo]);
if(process.env.RESUMO){const f=Object.entries(R).filter(([,v])=>v.luz>3||v.vermelho>3);console.log(q,ar,calmo||"normal",f.length?"PASSAM: "+f.map(([g,v])=>`${g} ${v.luz}/${v.vermelho}`).join(", "):"todos dentro do limite",JSON.stringify(R).replace(/"|quadro:\[[^\]]*\],|saiu:\d+/g,""))}else for(const g in R)console.log(q,ar,calmo||'normal',g.padEnd(9),'luz',R[g].luz,'vermelho',R[g].vermelho,(R[g].luz>3||R[g].vermelho>3)?'<<< PASSA DO LIMITE':'');await fim();
