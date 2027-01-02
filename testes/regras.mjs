import * as R from '../js/luta/regras.js'; import {novaCpu} from '../js/luta/cpu.js'; import assert from 'node:assert';
const N=R.semEntrada; const E=o=>({...N(),...o});
const pronta=(a='iara',b='saci',d=1)=>{const l=R.novaLuta(a,b);while(l.fase!=='luta')R.passo(l,[N(),N()]);l.lutadores[0].x=-d/2;l.lutadores[1].x=d/2;return l};
const roda=(l,n,f)=>{const ev=[];for(let q=0;q<n;q++){R.passo(l,f(q));ev.push(...l.eventos.map(e=>({...e,q})))}return ev};
// a tabela de danos abaixo é conferida sem o "couro" do Saci (ele apanha 10% mais); as lutas CPU x CPU usam o valor de verdade
const couroSaci=R.FICHAS.saci.couro;assert.equal(couroSaci,1.1);R.FICHAS.saci.couro=1;
let l=pronta();roda(l,30,q=>[E({soco:q==0}),N()]);assert.equal(l.lutadores[1].vida,94);
l=pronta();roda(l,30,q=>[E({soco:q==0}),E({dir:true})]);assert(l.lutadores[1].vida>99,'defesa');
l=pronta();roda(l,40,q=>[E({soco:q==0}),E({baixo:true})]);assert.equal(l.lutadores[1].vida,100,'agachar escapa do soco');
l=pronta();let ev=roda(l,200,q=>[E({soco:q==0,chute:q==12,especial1:q==30}),N()]);console.log('combo',ev.filter(e=>e.tipo=='acertou').map(e=>e.combo+':'+e.dano.toFixed(1)));
l=pronta('iara','saci',2);ev=roda(l,120,q=>[E({especial2:q==0}),E({dir:true})]);assert(ev.some(e=>e.tipo=='atordoou'));
for(const quem of ['iara','saci']){l=pronta(quem,quem=='iara'?'saci':'iara',4);l.lutadores[0].poder=100;ev=roda(l,260,q=>[E({forte:q==0}),N()]);console.log(quem,'forte',100-l.lutadores[1].vida,ev.map(e=>e.tipo).join(' '))}
l=pronta('iara','saci',3);l.lutadores[0].poder=100;ev=roda(l,150,q=>[E({forte:q==0}),E({cima:q==58})]);console.log('pular a onda, vida:',l.lutadores[1].vida);
l=pronta('saci','iara',3);ev=roda(l,90,q=>[E({especial1:q==0,dir:q<3}),N()]);assert(ev.some(e=>e.tipo=='sumiu'));console.log('sumico x',l.lutadores[0].x,l.lutadores[1].x,l.lutadores[1].vida);
l=pronta('saci','iara',3);l.lutadores[0].semGorro=300;ev=roda(l,90,q=>[E({especial1:q==0,dir:q<3}),N()]);assert(!ev.some(e=>e.tipo=='sumiu'),'sem gorro');
// soco repetido no canto nao prende para sempre
l=pronta('iara','saci',1);l.lutadores[1].x=5.6;l.lutadores[0].x=4.7;ev=roda(l,300,q=>[E({soco:q%6==0,dir:q%6==3}),N()]);console.log('canto combo max',Math.max(...ev.filter(e=>e.tipo=='acertou').map(e=>e.combo)));
// Iara: a lâmina bate de perto e não pega agachado; o pirarucu cai onde o rival estava, sai um só, dá para fugir, e não some no ar se ela pousar antes
{const bote=(d,r=()=>({}),n=120,q0=9,rival='mula')=>{const l=pronta('iara',rival,d);l.lutadores[0].x=-1;l.lutadores[1].x=-1+d;const ev=roda(l,n,q=>[E({cima:q<2,soco:q===q0}),E(r(q))]);return {vida:+(100-l.lutadores[1].vida).toFixed(1),soltou:ev.filter(e=>e.tipo==='soltou'&&e.i===0).length,acertou:ev.filter(e=>e.tipo==='acertou'&&e.i===0).length,defendeu:ev.filter(e=>e.tipo==='defendeu').length,sobra:l.projeteis.length}};
 for(const d of [1,2,2.7]){const r=bote(d);console.log('pirarucu a',d,JSON.stringify(r));assert(r.acertou===1&&r.soltou===1&&!r.sobra)}
 assert.equal(bote(4.5).acertou,0,'longe demais');assert.equal(bote(2.4,()=>({dir:true})).acertou,0,'andar para trás defende ou escapa');assert.equal(bote(2,q=>({dir:(q>20&&q<23)||(q>24&&q<40)})).acertou,0,'arrancada escapa');assert.equal(bote(2,()=>({}),120,40).soltou,0,'pousou antes: a água não solta');
 let l=pronta('iara','saci',2);let ev=roda(l,900,q=>[E({cima:l.lutadores[0].y<=0&&q%3<2,soco:l.lutadores[0].y>.3&&q%4<2}),N()]);const us=ev.filter(e=>e.tipo==='golpe'&&e.nome==='voadora').map(e=>e.q);console.log('pirarucu, usos segurando',us.join());for(let k=1;k<us.length;k++)assert(us[k]-us[k-1]>=240);
 l=pronta('iara','saci',1);roda(l,40,q=>[E({soco:q==0}),E({baixo:true})]);assert.equal(l.lutadores[1].vida,100)}
// Boitatá: cada golpe acerta na distância certa, bolas emendam, debaixo da terra ninguém acerta
{const vida=(d,f,n=170,rival='saci',r=()=>N())=>{const l=pronta('boitata',rival,d);l.lutadores[0].poder=100;const ev=roda(l,n,q=>[E(f(q)),r(q)]);return {perdeu:+(100-l.lutadores[1].vida).toFixed(1),golpes:ev.filter(e=>e.tipo=='acertou').length,x:l.lutadores.map(a=>+a.x.toFixed(2)),nomes:[...new Set(ev.filter(e=>e.tipo=='golpe'&&e.i==0).map(e=>e.nome))]}};
 const mostra=(n,...a)=>{const r=vida(...a);console.log('boitata',n,JSON.stringify(r));return r};
 assert(mostra('mordida',1.6,q=>({soco:q==0})).perdeu==7);assert(mostra('bote de lado',1.7,q=>({chute:q==0})).perdeu==11);
 assert(mostra('mordida+rabada+cuspe',1.6,q=>({soco:q==0,chute:q==12,especial1:q==34})).golpes>=3);
 assert(mostra('cuspe longe',4,q=>({especial1:q==0})).golpes==1);assert(mostra('subida longe',3,q=>({especial2:q==0})).perdeu==12);
 // o mergulho é o golpe do pulo: acerta, toca o chão e volta a ficar livre, não importa em que ponto do pulo se aperte; direção + poder 2 agora é só a Subida
 let r;for(const ap of [6,14,24,34,40]){r=mostra('mergulho, aperta no quadro '+ap,2.3,q=>({cima:q<3,soco:q===ap}));assert(r.nomes[0]=='voadora'&&r.perdeu==12);const l=pronta('boitata','iara',9);let fim=0;for(let q=0;q<220;q++){R.passo(l,[E({cima:q<3,soco:q===ap}),E()]);const a=l.lutadores[0];assert(a.y>=0&&a.y<1.7);if(a.nomeGolpe==='voadora'&&a.q>=42)assert.equal(a.y,0);if(q>60&&a.estado==='livre')fim||=q}assert(fim&&fim<190)}
 assert.equal(mostra('direção + poder 2',2.3,q=>({especial2:q==0,dir:q<3})).nomes[0],'especial2');
 r=mostra('ciclone',3.5,q=>({forte:q==0}),260);assert(r.golpes==3);mostra('ciclone defendido',3.5,q=>({forte:q==0}),260,'iara',()=>E({dir:true}));
 const l=pronta('boitata','iara',1.4);l.lutadores[0].x=0;l.lutadores[1].x=1.4;let sob=0,bateu=0;for(let q=0;q<60;q++){R.passo(l,[E({especial2:q==0}),E({soco:q>16&&q%4==0})]);if(l.lutadores[0].sob){sob++;bateu+=l.eventos.filter(e=>e.tipo=='acertou'&&e.i==1).length}}assert(sob>5&&!bateu,'intocavel na terra')}
// Mula: alcance de cada golpe, fuga possível, pedras, investida, queda do céu e roda de fogo
{const vida=(d,f,n=170,rival='saci',r=()=>N(),x0)=>{const l=pronta('mula',rival,d);if(x0!==undefined){l.lutadores[0].x=x0;l.lutadores[1].x=x0+d}l.lutadores[0].poder=100;const ev=roda(l,n,q=>[E(f(q)),E(r(q))]);return {perdeu:+(100-l.lutadores[1].vida).toFixed(1),golpes:ev.filter(e=>e.tipo=='acertou'&&e.i==0).length,defesas:ev.filter(e=>e.tipo=='defendeu').length,x:l.lutadores.map(a=>+a.x.toFixed(2)),nomes:[...new Set(ev.filter(e=>e.tipo=='golpe'&&e.i==0).map(e=>e.nome))]}};
 const mostra=(n,...a)=>{const r=vida(...a);console.log('mula',n,JSON.stringify(r));return r};
 assert.equal(mostra('casco',1.8,q=>({soco:q==0})).perdeu,6);assert.equal(mostra('casco longe demais',2.6,q=>({soco:q==0})).perdeu,0);assert.equal(mostra('casco em agachado',1.8,q=>({soco:q==0}),60,'saci',()=>({baixo:true})).perdeu,6);
 assert.equal(mostra('casco pulado',1.8,q=>({soco:q==5}),60,'saci',q=>({cima:q==3})).perdeu,0);assert(mostra('casco+casco',1.6,q=>({soco:q==0||q==16})).golpes==2);
 assert.equal(mostra('brasa',2.8,q=>({chute:q==0})).perdeu,10);assert.equal(mostra('brasa, rival anda para tras',2.8,q=>({chute:q==0}),60,'saci',q=>({dir:q>2})).golpes,0);assert.equal(mostra('brasa pulada',2.8,q=>({chute:q==0}),60,'saci',q=>({cima:q==10})).perdeu,0);
 for(const d of [2,3,3.6])mostra('labareda a '+d,d,q=>({cima:q<2,dir:q<2,soco:q==6}),90);assert(mostra('labareda',3,q=>({cima:q<2,soco:q==6}),90).golpes==1);
 for(const d of [1.2,3,6])assert.equal(mostra('coice a '+d,d,q=>({especial1:q==0})).golpes,3);
 for(const d of [1.2,4,9])assert.equal(mostra('esmagar a '+d,d,q=>({especial2:q==0})).perdeu,16);assert.equal(mostra('esmagar, rival corre',4,q=>({especial2:q==0}),170,'saci',q=>({dir:q>30&&q%6!=0})).golpes,0);
 let r=mostra('galope',3.6,q=>({especial2:q==0,dir:q<3}));assert(r.nomes[0]=='especial3'&&r.perdeu==14);assert.equal(mostra('galope defendido',2.4,q=>({especial2:q==0,dir:q<3}),100,'iara',()=>({dir:true})).defesas,1);assert(mostra('galope com rival na parede',2.6,q=>({especial2:q==0,dir:q<3}),100,'iara',()=>N(),3).perdeu==15.4);assert.equal(mostra('galope pulado',3.6,q=>({especial2:q==0,dir:q<3}),60,'saci',q=>({cima:q==20,esq:q>=20&&q<24})).perdeu,0);
 for(const d of [1.2,4,6])assert.equal(mostra('noite a '+d,d,q=>({forte:q==0}),200).perdeu,25);assert([...Array(40).keys()].some(k=>vida(3.5,q=>({forte:q==0}),200,'saci',q=>({cima:q==50+k})).golpes==0),'a roda tem de poder ser pulada');
 const l=pronta('mula','iara',1.6);l.lutadores[0].x=0;l.lutadores[1].x=1.6;let sob=0,bateu=0;for(let q=0;q<60;q++){R.passo(l,[E({especial2:q==0}),E({soco:q>24&&q%4==0})]);if(l.lutadores[0].sob){sob++;bateu+=l.eventos.filter(e=>e.tipo=='acertou'&&e.i==1).length}}assert(sob>5&&!bateu,'intocavel no ceu')}
// Saci novo: rasteira pega agachado e pode ser pulada; sopro não pega agachado; pé de vento acerta no pulo
{const v=(d,f,r)=>{const l=pronta('saci','iara',d);roda(l,90,q=>[E(f(q)),E(r?r(q):{})]);return +(100-l.lutadores[1].vida).toFixed(1)};
 assert.equal(v(1.2,q=>({chute:q==0})),11);assert.equal(v(1.2,q=>({chute:q==0}),()=>({baixo:true})),11);assert.equal(v(1.2,q=>({chute:q==4}),q=>({cima:q==0})),0);
 assert.equal(v(1,q=>({soco:q==0})),6.6);assert.equal(v(1,q=>({soco:q==0}),()=>({baixo:true})),0);const p=v(2.4,q=>({cima:q<3,dir:q<30,soco:q==18}));console.log('saci pé de vento',p);assert.equal(p,8.8)}
// Repetição: um projétil por vez, recarga, golpe repetido enfraquece, variar devolve a força
for(const [q,b,rec] of [['iara','especial1',150],['saci','especial2',150],['boitata','especial1',170],['mula','especial1',200]]){const l=pronta(q,q=='iara'?'saci':'iara',9);const ev=roda(l,700,k=>[E({[b]:k%4<2}),N()]),us=ev.filter(e=>e.tipo=='golpe'&&e.i==0).map(e=>e.q);console.log(q,'segurando o projétil sai em',us.join());for(let k=1;k<us.length;k++)assert(us[k]-us[k-1]>=rec,'recarga')}
{const l=pronta('iara','saci',1),d=[];const bate=b=>{l.lutadores[0].x=-.5;l.lutadores[1].x=.5;const v=l.lutadores[1].vida;roda(l,60,q=>[E({[b]:q==0}),N()]);d.push(+(v-l.lutadores[1].vida).toFixed(2))};for(const b of ['soco','soco','soco','soco','chute','soco'])bate(b);console.log('soco soco soco soco chute soco',d.join());assert.deepEqual(d,[6,6,3.3,2.1,10,6])}
// CPU x CPU, todos os pares
// Elecutror, a chefe: cada golpe acerta na distância certa e todo golpe forte tem saída
{const caso=(d,f,{n=150,rival='mula',r=()=>({}),vida=100}={})=>{const l=pronta('elecutror',rival,d);l.lutadores[0].poder=100;l.lutadores[0].vida=vida;const ev=roda(l,n,q=>[E(f(q)),E(r(q))]);return {perdeu:+(100-l.lutadores[1].vida).toFixed(1),acertos:ev.filter(e=>e.tipo==='acertou'&&e.i===0).length,defesas:ev.filter(e=>e.tipo==='defendeu').length,golpe:ev.find(e=>e.tipo==='golpe'&&e.i===0)?.nome}},um=b=>q=>({[b]:q===0}),vitral=q=>({especial2:q===0,dir:q<3}),pocas=q=>({especial2:q===1,baixo:q===1});
 for(const rival of ['iara','saci','boitata','mula']){const R=(n,...a)=>{const r=caso(...a);console.log('elecutror x',rival,n,JSON.stringify(r));return r},o=x=>({rival,...x});
  assert.equal(R('choque',1.3,um('soco'),o({n:50})).acertos,1);assert.equal(R('bênção',1.7,um('chute'),o()).acertos,4);
  assert.equal(R('raio de longe',7,um('especial1'),o()).acertos,1);assert.equal(R('raio, agachado',4,um('especial1'),o({r:()=>({baixo:true})})).acertos,0);assert.equal(R('raio defendido',4,um('especial1'),o({r:()=>({dir:true})})).defesas,1);
  assert.equal(R('cabos',2.5,um('especial2'),o()).acertos,4);assert.equal(R('cabos de longe',4.2,um('especial2'),o()).acertos,0);assert.equal(R('cabos, pulou',2.5,um('especial2'),o({r:q=>({cima:q===25})})).acertos,0);assert.equal(R('cabos, defendeu',2,um('especial2'),o({r:()=>({dir:true})})).acertos,0);
  let r=R('vitral',3.5,vitral,o());assert(r.golpe==='especial3'&&r.acertos===7);r=R('vitral defendido',3.5,vitral,o({r:()=>({dir:true})}));assert.equal(r.acertos,0);
  r=R('tempestade',2,um('forte'),o({n:240}));assert(r.acertos===6&&r.perdeu<32);assert.equal(R('tempestade defendida',2,um('forte'),o({n:240,r:()=>({dir:true})})).acertos,0);
  r=R('poças na fase 2',2.5,pocas,o({vida:50}));assert(r.golpe==='fase2'&&r.acertos===1);assert.equal(R('poças com vida cheia',2.5,pocas,o()).golpe,'especial2');assert([...Array(40).keys()].some(k=>caso(2.5,pocas,o({vida:50,r:q=>({cima:q===45+k})})).acertos===0),'as poças têm de poder ser puladas');
  const l=pronta('elecutror',rival,2.4);l.lutadores[0].vida=60;let ev=roda(l,60,q=>[E({especial2:q===0}),N()]);assert(l.lutadores[0].prendeu&&!ev.some(e=>e.tipo==='fase2'));l.lutadores[0].vida=40;ev=roda(l,30,()=>[N(),N()]);assert.equal(ev.filter(e=>e.tipo==='fase2').length,1,'a fase 2 é anunciada uma vez')}}
R.FICHAS.saci.couro=couroSaci;
let s=1;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
for(const par of [['iara','saci'],['boitata','saci'],['boitata','iara'],['mula','saci'],['mula','iara'],['mula','boitata'],['elecutror','iara'],['elecutror','saci'],['elecutror','boitata'],['elecutror','mula']])for(const [n1,n2] of [['normal','normal'],['dificil','dificil'],['facil','facil']]){let v={[par[0]]:0,[par[1]]:0},q=0,usos={},tempoEsg=0,salto=0;
 for(let k=0;k<80;k++){const o=k%2?par:[...par].reverse();const l=R.novaLuta(...o);const c=[novaCpu(n1,rnd),novaCpu(n2,rnd)];let t=0;while(l.fase!=='acabou'&&t<60000){const ax=l.lutadores.map(a=>a.x),f=l.fase,rd=l.round;R.passo(l,[c[0](l,0),c[1](l,1)]);t++;for(const e of l.eventos){if(e.tipo=='golpe')usos[l.lutadores[e.i].quem+'.'+e.nome]=(usos[l.lutadores[e.i].quem+'.'+e.nome]||0)+1;if(e.tipo=='tempo')tempoEsg++}l.lutadores.forEach((a,i)=>{assert(Number.isFinite(a.x)&&Math.abs(a.x)<=5.61);if(rd==l.round&&!a.sob&&!a.escondido&&!l.eventos.some(e=>e.tipo=='reapareceu'))salto=Math.max(salto,Math.abs(a.x-ax[i]))})}
  assert(l.fase=='acabou');v[l.lutadores[l.vencedor].quem]++;q+=t/l.round/60}
 console.log(n1,v,'s/round',(q/80).toFixed(1),'tempo esgotado',tempoEsg,'maior salto',salto.toFixed(2),JSON.stringify(usos))}
// sensação: arranca e para sem salto brusco; arrancada anda mais que o passo comum
{const mede=(f,n)=>{const l=pronta('iara','saci',6);const xs=[];roda(l,n,q=>{xs.push(l.lutadores[0].x);return [E(f(q)),N()]});return xs};
 const a=mede(q=>({dir:q<30}),60),v=a.slice(1).map((x,i)=>x-a[i]),salto=Math.max(...v.slice(1).map((x,i)=>Math.abs(x-v[i])));
 const d=mede(q=>({dir:q<3||(q>5&&q<8)}),30);console.log('maior salto de velocidade',salto.toFixed(4),'(antes: 0.0360)','andou',(a[30]-a[0]).toFixed(2),'arrancada',(d[29]-d[0]).toFixed(2));assert(salto<.016);assert(d[29]-d[0]>1);
 // quanto tempo do soco no vazio até poder andar
 for(const g of ['soco','chute','especial1']){const l=pronta('iara','saci',6);let q=0;roda(l,1,()=>[E({[g]:true}),N()]);while(l.lutadores[0].estado==='golpe'){roda(l,1,()=>[E({esq:true}),N()]);q++}console.log(g,'livre em',q,'quadros')}
 const l2=pronta('iara','saci',1);const ev2=roda(l2,60,q=>[E({soco:q%8==0&&q<40}),N()]);console.log('socos em sequência',ev2.filter(e=>e.tipo=='acertou').map(e=>e.combo+'@'+e.q))}
