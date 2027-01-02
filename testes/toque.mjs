/* global __t:writable -- criado dentro da página do jogo */
// node testes/toque.mjs : joga com dedos simulados (vários ao mesmo tempo), gira o celular e abre pausa e comandos. Uma luta com o Saci e outra com a Mula.
import {abre,FOTOS} from '../ferramentas/navegador.mjs';import assert from 'assert';
const {p,erros,fim}=await abre({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});const cdp=await p.context().newCDPSession(p);
const anda=n=>p.evaluate(n=>{const L=__luta,d=L.palco.desenha;window.__t??=performance.now();L.palco.desenha=()=>{};for(let i=0;i<n;i++)L.quadro(__t+=1000/60);L.palco.desenha=d},n);
const t=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
const meio=async(s,dx=0,dy=0)=>{const b=await p.locator(s).boundingBox();return[b.x+b.width/2+dx,b.y+b.height/2+dy]};
const eu=()=>p.evaluate(()=>{const a=__luta.l.lutadores[0];return{g:a.nomeGolpe,e:a.estado,an:a.anim,x:a.x,y:a.y,fase:__luta.l.fase}});const livre=async()=>{for(let i=0;i<60&&(await eu()).e!=='livre';i++)await anda(6)};
const zera=()=>p.evaluate(()=>{const[a,b]=__luta.l.lutadores;a.recarga={};a.vida=b.vida=100;a.semGorro=0;a.x=-1.6;b.x=1.6;__luta.l.projeteis.length=0;a.noAr=false});
await p.evaluate(()=>{Math.random=()=>.999});
for(const [quem,rival,ladoEsp,ladoNome] of [['saci','iara','especial1','sumico'],['mula','iara','especial2','especial3']]){
 await p.evaluate(([q,r])=>{const o=__luta.op;o.quem=q;o.rival=r;__luta.desenhaOpcoes();__luta.menu()},[quem,rival]);await p.tap('#lutar');await anda(130);
 for(const b of ['soco','chute','especial1','especial2']){await livre();await zera();const c=await meio(`[data-b=${b}]`);await t('touchStart',[c]);await anda(3);const e=await eu();assert.equal(e.g,b,quem+' '+b);await t('touchEnd',[]);await anda(3)}
 // passou raspando: 10 pontos fora da borda do botão grande ainda vale
 await livre();await zera();const s=await meio('[data-b=soco]'),r=(await p.locator('[data-b=soco]').boundingBox()).width/2;await t('touchStart',[[s[0]+r+4,s[1]+r*.3]]);await anda(3);assert.equal((await eu()).g,'soco','raspando');await t('touchEnd',[]);
 // direcional para o lado + poder, com dois dedos
 await livre();await zera();const d=await meio('#direcional',45,0);await t('touchStart',[d]);await anda(8);const e1=await eu();assert(e1.x>-1.6,'andou');assert.equal(await p.locator(`[data-b=${ladoEsp}]`).evaluate(e=>e.style.getPropertyValue('--n')),ladoNome==='sumico'?'4':'6');
 await t('touchStart',[d,await meio(`[data-b=${ladoEsp}]`)]);await anda(3);assert.equal((await eu()).g,ladoNome);await t('touchEnd',[]);await anda(3);
 // pular e bater no ar
 await livre();await zera();const u=await meio('#direcional',0,-50);await t('touchStart',[u]);await anda(14);const ar=await eu();assert(ar.y>.15,'pulou');assert.equal(await p.locator('[data-b=soco]').evaluate(e=>e.style.getPropertyValue('--n')),'2');await t('touchStart',[u,await meio('[data-b=soco]')]);await anda(3);assert.equal((await eu()).g,'voadora');await t('touchEnd',[]);await anda(40);
 // agachar; e golpe forte só com a barra cheia
 await livre();await zera();await t('touchStart',[await meio('#direcional',0,50)]);await anda(5);assert.equal((await eu()).an,'agachar');await t('touchEnd',[]);await livre();await p.evaluate(()=>__luta.l.lutadores[0].poder=100);await t('touchStart',[await meio('[data-b=forte]')]);await anda(3);assert.equal((await eu()).g,'forte');await t('touchEnd',[]);await anda(90);
 console.log(quem,'golpes certos');
}
// girar no meio da luta: para o tempo, mostra o aviso e volta pela pausa
await livre();const tempo=()=>p.evaluate(()=>__luta.l.tempo);await p.setViewportSize({width:390,height:844});await p.waitForTimeout(200);const v=await tempo();await anda(30);assert.equal(await tempo(),v,'em pé: relógio parado');assert(await p.isVisible('#virar'));
await p.setViewportSize({width:844,height:390});await p.waitForTimeout(200);await anda(5);assert(await p.isVisible('#pausa')&&!await p.isVisible('#virar'));assert(!await p.isVisible('#verTeclas'));await p.screenshot({path:FOTOS+'toque-pausa.png'});
await p.tap('#ajudaPausa');await p.waitForTimeout(300);await p.screenshot({path:FOTOS+'toque-ajuda-1.png'});await p.locator('#comandos').evaluate(e=>e.scrollIntoView());await p.waitForTimeout(300);await p.screenshot({path:FOTOS+'toque-ajuda-2.png'});await p.tap('#fechaAjuda');await p.tap('#continuar');await anda(5);assert(await tempo()<v,'voltou a andar');
await p.tap('#pausar');await p.tap('#sair');await p.screenshot({path:FOTOS+'toque-menu.png'});assert(!await p.isVisible('#modos'));assert.deepEqual(erros,[]);console.log('giro, pausa e menu certos');await fim();
