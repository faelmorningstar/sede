// mede o equilíbrio: vitórias por confronto, dano por golpe, robô que repete um botão só
// node ferramentas/equilibrio.mjs [lutas por par] [facil,normal,dificil,robo]
const R=await import('../js/luta/regras.js'),{novaCpu}=await import('../js/luta/cpu.js');
let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};const N=+process.argv[2]||200;
const qs=Object.keys(R.FICHAS),tot={};
function luta(a,b,ca,cb){const l=R.novaLuta(a,b);let t=0;const jogou=[{},{}];while(l.fase!=='acabou'&&t<40000){R.passo(l,[ca(l,0),cb(l,1)]);t++;
 for(const e of l.eventos){if(e.tipo==='golpe'){const k=l.lutadores[e.i].quem;((tot[k]??={})[e.nome]??={usos:0,acertos:0,dano:0}).usos++;jogou[e.i].u=e.nome}
  if(e.tipo==='acertou'){const k=l.lutadores[e.i].quem;const n=e.golpe||jogou[e.i].u;if(tot[k]?.[n]){tot[k][n].acertos++;tot[k][n].dano+=e.dano}}}}
 return {v:l.vencedor<0||l.fase!=='acabou'?-1:l.vencedor,seg:t/60/l.round}}
for(const n of (process.argv[3]||'facil,normal,dificil').split(',').filter(x=>x!=='robo')){for(const [a,b] of qs.flatMap((x,i)=>qs.slice(i+1).map(y=>[x,y]))){let w=0,seg=0,m=0;for(let k=0;k<N;k++){const inv=k%2,r=inv?luta(b,a,novaCpu(n,rnd),novaCpu(n,rnd)):luta(a,b,novaCpu(n,rnd),novaCpu(n,rnd));if(r.v>=0){m++;if((r.v===0)!==!!inv)w++}seg+=r.seg}console.log(n,a,'x',b,(100*w/m).toFixed(0)+'%','s/round',(seg/N).toFixed(0))}}
for(const k of qs)console.log(k,Object.entries(tot[k]||{}).map(([n,o])=>`${n}: usos ${o.usos} dano/uso ${(o.dano/o.usos).toFixed(1)}`).join(' | '));
// robôs: apertam sempre o mesmo botão; "longe" anda para trás entre um e outro
if((process.argv[3]||'robo').includes('robo'))for(const q of qs){const out=[];for(const b of ['soco','chute','voadora','especial1','especial2','especial3','sumico']){if(!R.FICHAS[q].golpes[b])continue;let w=0;const M=N/2;for(let k=0;k<M;k++){const riv=qs.filter(x=>x!==q)[k%(qs.length-1)];let c=0;const robo=(l,i)=>{const a=l.lutadores[i],r=l.lutadores[1-i],e=R.semEntrada(),d=Math.abs(a.x-r.x)-(R.distCorpos?R.distCorpos(a,r)-.75:0);const f=a.lado>0?'dir':'esq';c++;
 const real={especial3:'especial2',sumico:'especial1'}[b]||b;
 if(b==='voadora'){if(a.estado==='livre'){e.cima=c%4<2;e[f]=true}else if(a.estado==='pulo'&&a.vy<0)e.chute=c%4<2;return e}
 const proj=R.FICHAS[q].golpes[b].projetil;const alc=R.FICHAS[q].golpes[b].alcance||2;
 if(!proj&&d>alc)e[f]=true;if((proj||d<=alc+.1)&&c%8<2)e[real]=true;if(b==='especial3'||b==='sumico')e[f]=true;return e};
 if(luta(q,riv,robo,novaCpu('normal',rnd)).v===0)w++}out.push(b+' '+(100*w/M).toFixed(0)+'%')}console.log('robô repetidor',q,out.join(' | '))}
