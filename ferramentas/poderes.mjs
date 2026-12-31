// node ferramentas/poderes.mjs : todo poder contra todo poder. Mede o que cada lado perde de vida quando os dois se encontram no meio do caminho
const R=await import('../js/luta/regras.js'),E=(o={})=>({...R.semEntrada(),...o});
// [quem, nome, botões por quadro, quadro em que o poder fica "vivo" depois de apertar]
const A={bolha:['iara',q=>({especial1:q===0}),17],onda:['iara',q=>({forte:q===0}),41],vento:['saci',q=>({especial2:q===0}),14],fogo:['boitata',q=>({especial1:q===0}),14],ciclones:['boitata',q=>({forte:q===0}),76],pedras:['mula',q=>({especial1:q===0}),39],roda:['mula',q=>({forte:q===0}),57],lava:['mula',q=>({chute:q===0}),18],raio:['elecutror',q=>({especial1:q===0}),28],vitral:['elecutror',q=>({especial3:0,especial2:q===0,dir:q<3,esq:0}),41]};
const forte=new Set(['onda','ciclones','roda']);let casos=0;
function caso(a,b,dist,atraso=0){const [qa,ea,ta]=A[a],[qb,eb,tb]=A[b],l=R.novaLuta(qa,qb);for(let i=0;i<80;i++)R.passo(l,[E(),E()]);const[x,y]=l.lutadores;x.x=-dist/2;y.x=dist/2;x.poder=y.poder=100;x.fase2=false;
 const m=Math.max(ta,tb+atraso),ia=m-ta,ib=m-tb-0,ev=[];let q=0,ga=0,gb=0;for(let k=0;k<320;k++){const pausa=l.pausa>0;const za=q-ia,zb=q-ib;const e0=za>=0?ea(za):{},e1=zb>=0?eb(zb):{};if(a==='vitral'&&za>=0&&za<3){e0.dir=true}if(b==='vitral'){e1.dir=false;e1.esq=zb>=0&&zb<3}R.passo(l,[E(e0),E(e1)]);if(!pausa)q++;for(const e of l.eventos)if(e.tipo==='anulou')ev.push([e.a,e.b].join('+'))}
 return{perdeA:Math.round(100-x.vida),perdeB:Math.round(100-y.vida),ev}}
const nomes=Object.keys(A);for(let i=0;i<nomes.length;i++)for(let j=i+1;j<nomes.length;j++){const a=nomes[i],b=nomes[j];if(A[a][0]===A[b][0])continue;const lava=a==='lava'||b==='lava',raio=/raio|vitral/.test(a+b);for(const d of lava?[2.6,4.6]:[/vitral/.test(a+b)?4:a==='roda'||b==='roda'?5:4.6]){const r=caso(a,b,d);casos++;
 console.log((a+' x '+b).padEnd(20),'dist',d,'| perde',a,r.perdeA,'| perde',b,r.perdeB,'|',r.ev.join(' ')||'NÃO SE ENCONTRARAM')}}
