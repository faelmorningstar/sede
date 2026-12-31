// node ferramentas/pessoas.mjs [N] [curto] : força de cada lutador na mão de gente comum (que aperta muito e defende pouco), e não de um robô que escolhe bem
const N=+process.argv[2]||300;const R=await import('../js/luta/regras.js'),{novaCpu}=await import('../js/luta/cpu.js');
let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};const qs=['iara','saci','boitata','mula'];
// estilos: quanto anda para a frente, recua (defende), pula, e o peso de cada botão
export const ESTILOS={
 apressado:{anda:.62,recua:.08,pula:.12,b:{soco:5,chute:3,especial1:2,especial2:2,forte:2},toque:9},
 poderes:{anda:.45,recua:.12,pula:.08,b:{soco:1,chute:1,especial1:4,especial2:4,forte:4},toque:12},
 cauteloso:{anda:.35,recua:.32,pula:.1,b:{soco:3,chute:3,especial1:3,especial2:2,forte:3},toque:16},
 leve:{anda:.75,recua:.05,pula:.05,b:{soco:9,chute:1,forte:1},toque:8}};
const pessoa=st=>{const S=ESTILOS[st];let ate=0,mov='',t=0,botao=null,seg=0;return(l,i)=>{const a=l.lutadores[i],r=l.lutadores[1-i],e=R.semEntrada(),f=a.lado>0?'dir':'esq',tr=a.lado>0?'esq':'dir';t++;
 if(t>ate){ate=t+12+rnd()*26;const x=rnd();mov=x<S.anda?'f':x<S.anda+S.recua?'t':x<S.anda+S.recua+S.pula?'c':''}
 if(mov==='f')e[f]=true;if(mov==='t')e[tr]=true;if(mov==='c'){e.cima=true;e[f]=true}
 if(seg>0){seg--;e[botao]=true}else if(t%S.toque===0&&rnd()<.75){const L=Object.entries(S.b).filter(([k])=>k!=='forte'||a.poder>=100),tot=L.reduce((x,y)=>x+y[1],0);let x=rnd()*tot;botao=L.find(([,p])=>(x-=p)<0)[0];
  const d=Math.abs(a.x-r.x)-(R.distCorpos(a,r)-.75);if(d>2.4&&/soco|chute/.test(botao)&&a.y<=0&&rnd()<.7)botao=null;else seg=2}
 return e}};
function luta(a,b,ca,cb){const l=R.novaLuta(a,b);let t=0;while(l.fase!=='acabou'&&t<40000){R.passo(l,[ca(l,0),cb(l,1)]);t++;for(const e of l.eventos)if(e.tipo==='acertou'&&l.lutadores[e.i]){const at=l.lutadores[e.i];const n=at.nomeGolpe&&!l.projeteis.length?at.nomeGolpe:'?';}}return l.fase!=='acabou'?-1:l.vencedor}
const linha={};for(const st in ESTILOS){console.log('\npessoa x pessoa,',st);for(const q of qs){const o=[];let S=0;for(const r of qs)if(r!==q){let w=0,m=0;for(let k=0;k<N;k++){const v=k%2?luta(r,q,pessoa(st),pessoa(st)):luta(q,r,pessoa(st),pessoa(st));if(v<0)continue;m++;if(v===(k%2))w++}o.push(r+' '+(100*w/m).toFixed(0)+'%');S+=100*w/m}console.log(' ',q,'média',(S/3).toFixed(0)+'%','|',o.join(' '))}}
if(process.argv[3]!=='curto')for(const nv of ['facil','normal','dificil']){console.log('\npessoa x computador',nv);for(const q of qs){const o=[];for(const st in ESTILOS){let w=0,m=0;for(const r of qs)if(r!==q)for(let k=0;k<N/2;k++){m++;if(luta(q,r,pessoa(st),novaCpu(nv,rnd))===0)w++}o.push(st+' '+(100*w/m).toFixed(0)+'%')}console.log(' ',q,o.join(' | '))}
 const o=[];for(const r of qs){let w=0,m=0;for(const st in ESTILOS)for(const q of qs)if(r!==q)for(let k=0;k<N/6;k++){m++;if(luta(q,r,pessoa(st),novaCpu(nv,rnd))===1)w++}o.push(r+' '+(100*w/m).toFixed(0)+'%')}console.log('  como rival do computador, vence a pessoa:',o.join(' | '))}
