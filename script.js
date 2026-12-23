import {W,H,R,STEP,levels,POWERS,createGame,resizeGame,start,advance,pause,move,step} from './engine.mjs?v=23f087d5245a';
const $=id=>document.getElementById(id),canvas=$('court'),ctx=canvas.getContext('2d'),overlay=$('overlay'),action=$('action'),pauseBtn=$('pause'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
let game=createGame(),keys=new Set(),particles=[],trail=[],lastPhase='',lastHUD='',lastPowers='',prev=0,acc=0,drag=null,hasPlayed=false,starting=false;
function readBest(){try{return Number(localStorage.getItem('rebound-v2-best'))||0}catch{return 0}}
let best=readBest();
const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S2 15 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 13-10 13z"/></svg>';
function updateHUD(){
 const classic=game.mode==='classic',signature=[game.mode,game.level,game.score,game.lives,game.player,game.cpu].join(':');
 if(signature!==lastHUD){lastHUD=signature;
  $('metric-one').textContent=classic?'YOU':'LEVEL';$('metric-two').textContent=classic?'COMPUTER':'SCORE';$('metric-three').textContent=classic?'TARGET':'LIVES';
  if(classic){$('level').textContent=String(game.player);$('score').textContent=String(game.cpu);$('lives').innerHTML='<strong>7</strong>';$('lives').setAttribute('aria-label','First to 7');}
  else{$('level').innerHTML=String(game.level).padStart(2,'0')+'<span>/10</span>';$('score').textContent=String(game.score).padStart(5,'0');
   $('lives').innerHTML=Array.from({length:3},(_,i)=>i<game.lives?heart:heart.replace('<svg','<svg class="empty"')).join('');$('lives').setAttribute('aria-label',game.lives+' '+(game.lives===1?'life':'lives'));}
 }
 const live=classic?[]:Object.entries(game.powers).filter(([,seconds])=>seconds>0).map(([kind,seconds])=>[kind,Math.ceil(seconds)]);
 const key=JSON.stringify(live);if(key===lastPowers)return;lastPowers=key;
 const hud=$('power-hud');hud.hidden=!live.length;hud.replaceChildren(...live.map(([kind,seconds])=>{
  const chip=document.createElement('span');chip.className='power-chip'+(POWERS[kind].bad?' nerf':'');chip.style.setProperty('--power',POWERS[kind].color);
  const timer=document.createElement('b');timer.textContent=seconds+'s';chip.append((POWERS[kind].bad?'− ':'')+POWERS[kind].name,timer);return chip;
 }));
}
function focusCourt(){canvas.focus({preventScroll:true})}
function sync(){
 if(game.mode==='bricks'&&game.score>best){best=game.score;try{localStorage.setItem('rebound-v2-best',String(best))}catch{}}
 updateHUD();const phase=game.phase;if(lastPhase===phase)return;lastPhase=phase;
 const classic=game.mode==='classic',menu=!hasPlayed;
 overlay.hidden=phase==='running';pauseBtn.hidden=phase!=='running';
 $('mode-choices').hidden=!menu;action.hidden=menu;$('back-modes').hidden=menu||!['paused','lost','won'].includes(phase);
 let data;
 if(phase==='ready')data=menu?['01 – 10','REBOUND','']:classic?['FIRST TO 7','Pong','Continue']:['LEVEL '+String(game.level).padStart(2,'0'),levels[game.level-1].name,'Continue'];
 else if(phase==='paused')data=[classic?'CLASSIC PONG':'LEVEL '+String(game.level).padStart(2,'0'),'Paused','Resume'];
 else if(phase==='level-clear')data=['LEVEL '+String(game.level).padStart(2,'0')+' COMPLETE',levels[game.level-1].name+' cleared!','Next level'];
 else if(phase==='won')data=[classic?'FINAL SCORE '+game.player+' – '+game.cpu:'ALL 10 LEVELS COMPLETE','Victory!','Play again'];
 else if(phase==='lost')data=[classic?'FINAL SCORE '+game.player+' – '+game.cpu:'SCORE '+game.score.toLocaleString()+' · BEST '+best.toLocaleString(),classic?'Computer wins':'Game over','Play again'];
 if(data){$('kicker').textContent=data[0];$('title').textContent=data[1];if(menu){const dot=document.createElement('span');dot.textContent='.';$('title').append(dot)}$('button-text').textContent=data[2];$('announce').textContent=data[0]+'. '+data[1];}
}
function resetRun(mode=game.mode){game=createGame(mode,1,game.width);keys.clear();particles=[];trail=[];lastPhase='';lastHUD='';lastPowers='';acc=0;}
async function beginMode(mode){
 if(starting||hasPlayed)return;starting=true;
 try{
  if(window.matchMedia('(min-width:820px) and (pointer:fine)').matches&&!document.fullscreenElement&&document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen()}catch{}}
  resetRun(mode);hasPlayed=true;resize();start(game);sync();focusCourt();
 }finally{starting=false}
}
function perform(){
 if(!hasPlayed||starting)return;
 if(game.phase==='level-clear'){if(advance(game)){particles=[];trail=[];start(game)}}
 else if(game.phase==='lost'||game.phase==='won'){resetRun();start(game)}
 else if(game.phase==='ready'||game.phase==='paused')start(game);
 lastPhase='';sync();focusCourt();
}
$('choose-bricks').onclick=()=>void beginMode('bricks');$('choose-classic').onclick=()=>void beginMode('classic');
$('back-modes').onclick=()=>{hasPlayed=false;resetRun('bricks');sync();$('choose-bricks').focus({preventScroll:true})};
action.onclick=perform;
function stop(){if(game.phase==='running'){pause(game);keys.clear();sync()}}
pauseBtn.onclick=stop;
const left=new Set(['ArrowLeft','ArrowUp','a','A']),right=new Set(['ArrowRight','ArrowDown','d','D']);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(left.has(e.key)||right.has(e.key)){if(e.target!==document.body&&e.target!==canvas)return;e.preventDefault();keys.add(e.key);}
 if((e.code==='Space'||e.key==='p'||e.key==='P')&&(e.target===document.body||e.target===canvas)){e.preventDefault();if(e.repeat)return;if(game.phase==='running')stop();else void perform();}
 if(e.key==='Escape'&&game.phase==='running')stop();
});
document.addEventListener('keyup',e=>keys.delete(e.key));
function stopFocus(){keys.clear();drag=null;stop()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFocus()});window.addEventListener('blur',stopFocus);
document.addEventListener('fullscreenchange',()=>{resize();if(!document.fullscreenElement)stop()});
function point(e){const rect=canvas.getBoundingClientRect();if(rect.width>0&&(game.phase==='running'||game.phase==='ready'))move(game,(e.clientX-rect.left)*game.width/rect.width)}
canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;drag=e.pointerId;try{canvas.setPointerCapture(e.pointerId)}catch{}point(e);focusCourt()});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerId===drag)point(e)});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag===e.pointerId)drag=null});
function resize(){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
 if(r.width>0&&r.height>0){
  canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
  const newWidth=Math.max(200,Math.round(r.width*H/r.height));
  if(Math.abs(newWidth-game.width)>1){resizeGame(game,newWidth);trail=[];particles=[];}
  draw();
 }
}
new ResizeObserver(resize).observe(canvas);
function roundRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,h/2,w/2));ctx.fill()}
function burst(event){
 if(reduced.matches||!['break','hit'].includes(event.kind))return;
 const color=levels[game.level-1].colors[event.row%3];for(let i=0;i<8;i++){const a=i*2.4;particles.push({x:event.x,y:event.y,vx:Math.cos(a)*90,vy:Math.sin(a)*90,t:.36,color});}
 if(particles.length>120)particles.splice(0,particles.length-120);
}
function draw(){
 if(!ctx)return;
 const w=game.width;ctx.setTransform(canvas.width/w,0,0,canvas.height/H,0,0);
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#101d2b');bg.addColorStop(1,'#060e17');ctx.fillStyle=bg;ctx.fillRect(0,0,w,H);
 ctx.strokeStyle='#30465b';ctx.lineWidth=.65;ctx.beginPath();for(let x=(w%30)/2;x<w;x+=30){ctx.moveTo(x,0);ctx.lineTo(x,H)}for(let y=0;y<H;y+=30){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.globalAlpha=.21;ctx.stroke();ctx.globalAlpha=1;
 if(game.mode==='classic'){
  ctx.strokeStyle='#4f6378';ctx.lineWidth=1.5;ctx.setLineDash([10,10]);ctx.beginPath();ctx.moveTo(0,H/2);ctx.lineTo(w,H/2);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#3c5063';ctx.beginPath();ctx.arc(w/2,H/2,48,0,Math.PI*2);ctx.stroke();
  ctx.shadowColor='#8acfff';ctx.shadowBlur=10;roundRect(game.ai.x,game.ai.y,game.ai.w,game.ai.h,5,'#8acfff');ctx.shadowBlur=0;
 }else{
 const colors=levels[game.level-1].colors;
 for(const q of game.bricks){
  if(!q.hp)continue;const color=colors[Math.min(2,Math.floor(q.row/3))],r=Math.min(5,q.h/3);
  ctx.shadowColor=color;ctx.shadowBlur=game.phase==='running'?0:6;roundRect(q.x,q.y,q.w,q.h,r,color);ctx.shadowBlur=0;
  roundRect(q.x+1,q.y+1,q.w-2,Math.max(1,q.h*.22),r/2,'#ffffff63');
  roundRect(q.x+1,q.y+q.h*.79,q.w-2,Math.max(1,q.h*.18),r/2,'#07101e40');
  if(q.max>1){const size=Math.min(3.5,q.w/8);ctx.fillStyle='#1018259c';for(let i=0;i<q.hp;i++){ctx.beginPath();ctx.arc(q.x+q.w/2+(i-(q.hp-1)/2)*(size*2.6),q.y+q.h*.53,size,0,Math.PI*2);ctx.fill()}}
 }
  for(const d of game.drops){
   const power=POWERS[d.kind];ctx.shadowColor=power.color;ctx.shadowBlur=reduced.matches?0:12;ctx.fillStyle=power.color;ctx.beginPath();if(power.bad){ctx.moveTo(d.x,d.y-13);ctx.lineTo(d.x+13,d.y);ctx.lineTo(d.x,d.y+13);ctx.lineTo(d.x-13,d.y);ctx.closePath()}else ctx.arc(d.x,d.y,11,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;
   ctx.fillStyle='#12212c';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(power.letter,d.x,d.y+.5);ctx.textBaseline='alphabetic';ctx.fillStyle=power.color;ctx.font='bold 10px monospace';ctx.fillText((power.bad?'− ':'')+power.name.toUpperCase(),d.x,d.y-16);
  }
  if(game.powers.shield>0){ctx.shadowColor=POWERS.shield.color;ctx.shadowBlur=12;roundRect(0,H-18,w,3,1,POWERS.shield.color);ctx.shadowBlur=0;}
 }
 if(!reduced.matches){for(let i=0;i<trail.length;i++){ctx.globalAlpha=(i+1)/trail.length*.27;ctx.fillStyle='#ddff88';ctx.beginPath();ctx.arc(trail[i].x,trail[i].y,3+(i+1)/trail.length*3,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;}
 for(const p of particles){ctx.globalAlpha=Math.min(1,p.t/.36);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1;
 const paddleColor=game.powers.shrink>0?POWERS.shrink.color:game.powers.wide>0?POWERS.wide.color:'#dfff79';ctx.shadowColor=paddleColor;ctx.shadowBlur=12;roundRect(game.paddle.x,game.paddle.y,game.paddle.w,game.paddle.h,5,paddleColor);ctx.shadowBlur=0;roundRect(game.paddle.x+4,game.paddle.y+2,game.paddle.w-8,2,1,'#ffffffa0');
 const ballColor=game.powers.rush>0?POWERS.rush.color:game.powers.slow>0?POWERS.slow.color:'#f3ffcc';ctx.shadowColor=ballColor;ctx.shadowBlur=12;ctx.fillStyle=ballColor;ctx.beginPath();ctx.arc(game.ball.x,game.ball.y,R,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;
}
function frame(now){
 if(!prev)prev=now;
 const elapsed=Math.min(.05,(now-prev)/1000);prev=now;acc+=elapsed;
 let axis=0;for(const key of keys){if(left.has(key))axis=-1;if(right.has(key))axis=1}
 while(acc>=STEP){step(game,STEP,axis);if(game.event)burst(game.event);acc-=STEP;}
 if(game.phase==='running'&&!reduced.matches){trail.push({x:game.ball.x,y:game.ball.y});if(trail.length>6)trail.shift()}else trail=[];
 for(const p of particles){p.x+=p.vx*elapsed;p.y+=p.vy*elapsed;p.t-=elapsed}particles=particles.filter(p=>p.t>0);
 sync();draw();requestAnimationFrame(frame);
}
resize();sync();requestAnimationFrame(frame);
