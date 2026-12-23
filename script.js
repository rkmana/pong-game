import {W,H,R,STEP,levels,POWERS,createGame,resizeGame,start,advance,pause,move,step} from './engine.mjs?v=23f087d5245a';
const $=id=>document.getElementById(id),canvas=$('court'),ctx=canvas.getContext('2d'),overlay=$('overlay'),action=$('action'),pauseBtn=$('pause'),playerPaddle=$('player-paddle'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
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
// The player's paddle is a compositor-friendly element: pointer events move
// it directly, without waiting for the canvas to repaint the whole brick field.
let courtRect=null,paddleLayout='',paddleX=NaN;
function syncPaddle(){
 if(!courtRect||!courtRect.width)return;
 const p=game.paddle,scale=courtRect.width/game.width;
 const accent=game.powers.shrink>0?POWERS.shrink.color:game.powers.wide>0?POWERS.wide.color:'#dfff79';
 const layout=[p.w*scale,p.y/H*100,p.h/H*100,accent].join('|');
 if(layout!==paddleLayout){
  playerPaddle.style.width=p.w*scale+'px';
  playerPaddle.style.top=p.y/H*100+'%';playerPaddle.style.height=p.h/H*100+'%';
  playerPaddle.style.setProperty('--paddle-accent',accent);paddleLayout=layout;
 }
 const x=p.x*scale;if(x!==paddleX){playerPaddle.style.transform='translate3d('+x+'px,0,0)';paddleX=x;}
}
function focusCourt(){canvas.focus({preventScroll:true})}
function sync(){
 if(game.mode==='bricks'&&game.score>best){best=game.score;try{localStorage.setItem('rebound-v2-best',String(best))}catch{}}
 updateHUD();const phase=game.phase;if(lastPhase===phase)return;lastPhase=phase;
 const classic=game.mode==='classic',menu=!hasPlayed;
 overlay.hidden=phase==='running';pauseBtn.hidden=phase!=='running';canvas.classList.toggle('playing',phase==='running');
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
function beginMode(mode){
 if(starting||hasPlayed)return;starting=true;
 try{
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
function point(e){
 const rect=courtRect;
 if(rect&&rect.width>0&&game.phase==='running'){
  move(game,(e.clientX-rect.left)*game.width/rect.width);syncPaddle();
 }
}
canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;drag=e.pointerId;try{canvas.setPointerCapture(e.pointerId)}catch{}point(e);focusCourt()});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerId===drag)point(e)});
canvas.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')point(e)});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag===e.pointerId)drag=null});
function resize(){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
 if(r.width>0&&r.height>0){
  courtRect=r;
  canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
  const newWidth=Math.max(200,Math.round(r.width*H/r.height));
  if(Math.abs(newWidth-game.width)>1){resizeGame(game,newWidth);brickTiles.clear();trail=[];particles=[];}
  syncPaddle();draw();
 }
}
new ResizeObserver(resize).observe(canvas);
function roundRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,h/2,w/2));ctx.fill()}
// Material sprites are painted once, then reused at game speed. No external
// images, WebGL, or per-frame texture generation are needed.
const brickTiles=new Map();
function shade(hex,amount){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const target=amount<0?0:255,t=Math.abs(amount);
 return 'rgb('+rgb.map(v=>Math.round(v+(target-v)*t)).join(',')+')';
}
function gradient(c,y0,y1,stops){
 const g=c.createLinearGradient(0,y0,0,y1);
 for(const [p,color] of stops)g.addColorStop(p,color);return g;
}
function tile(q,color){
 const variant=(q.row*13+q.col)%5,key=[q.w.toFixed(2),q.h.toFixed(2),color,q.max,q.hp,variant].join('|');
 if(brickTiles.has(key))return brickTiles.get(key);
 const w=q.w,h=q.h,d=3,bitmap=document.createElement('canvas');
 bitmap.width=Math.ceil(w*d);bitmap.height=Math.ceil(h*d);
 const c=bitmap.getContext('2d');c.scale(d,d);
 const r=Math.min(2.8,h*.16),b=Math.min(3.5,h*.20,w*.15);
 const base=shade(color,-.28),edge=shade(color,-.52);
 c.beginPath();c.roundRect(.3,.3,w-.6,h-.6,r);c.clip();
 c.fillStyle=edge;c.fillRect(0,0,w,h);
 // Deep masonry sides and a chamfer lit from above left.
 const bevel=gradient(c,0,h,[[0,shade(color,.46)],[.17,shade(color,.09)],[.60,base],[1,shade(color,-.69)]]);
 c.fillStyle=bevel;c.fillRect(.5,.5,w-1,h-1);
 const faceBottom=h-b-1;
 c.beginPath();c.roundRect(b,b*.66,w-2*b,faceBottom-b*.66,Math.min(1.5,b/2));
 c.fillStyle=gradient(c,b*.66,faceBottom,[[0,shade(color,-.06)],[.42,shade(color,-.18)],[1,shade(color,-.35)]]);c.fill();
 // Deterministic pores and granular ceramic variation, baked into the sprite.
 c.save();c.clip();let seed=variant*997+q.max*71+q.hp*17+421;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const grains=Math.round(w*h*1.25);
 for(let i=0;i<grains;i++){
  const x=rand()*w,y=rand()*h,a=rand(),size=.18+rand()*.85;
  c.fillStyle=a>.50?'rgba(255,245,225,'+(.05+rand()*.16)+')':'rgba(28,18,24,'+(.06+rand()*.25)+')';
  c.fillRect(x,y,size,size*.67);
 }
 // Surface scratches, stronger wear after a hit.
 c.lineWidth=.55;c.strokeStyle='rgba(255,249,229,.14)';
 for(let i=0;i<4;i++){const x=rand()*w,y=rand()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+2+rand()*4,y-.8);c.stroke()}
 if(q.hp<q.max){
  const damage=q.max-q.hp;
  for(let j=0;j<damage;j++){
   const x=w*(.25+j*.30)+variant*.25;
   const path=()=>{c.beginPath();c.moveTo(x,0);c.lineTo(x+w*.09,h*.32);c.lineTo(x-w*.01,h*.55);c.lineTo(x+w*.16,h);c.moveTo(x-w*.01,h*.55);c.lineTo(x-w*.19,h*.65);};
   path();c.strokeStyle='rgba(22,12,17,.82)';c.lineWidth=1.1;c.stroke();c.translate(.6,.6);path();c.strokeStyle='rgba(255,238,205,.30)';c.lineWidth=.55;c.stroke();c.translate(-.6,-.6);
  }
 }
 c.restore();
 // Small inset metal rivets retain the original visible hit-point count.
 if(q.max>1){const size=Math.min(2.7,w/9);for(let i=0;i<q.hp;i++){
  const x=w/2+(i-(q.hp-1)/2)*size*2.8,y=h*.52;
  const stud=c.createRadialGradient(x-size*.3,y-size*.4,.15,x,y,size);
  stud.addColorStop(0,'#f5e8d1');stud.addColorStop(.35,'#9c8c78');stud.addColorStop(.76,'#463e39');stud.addColorStop(1,'#201d20');
  c.fillStyle=stud;c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill();
 }}
 if(brickTiles.size>=512)brickTiles.clear();brickTiles.set(key,bitmap);return bitmap;
}
function drawPaddle(p,accent){
 const {x,y,w,h}=p;
 const r=Math.min(4,h/3);
 ctx.save();
 ctx.shadowColor='#000b';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
 roundRect(x,y,w,h,r,gradient(ctx,y,y+h,[[0,'#f3f8ff'],[.18,'#8b9aa7'],[.35,'#4c5b6a'],[.58,'#b7c5d0'],[.78,'#53606a'],[1,'#17222b']]));
 ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 // Brushed steel rail, black rubber grip, and powered status strip.
 roundRect(x+2,y+1,w-4,h*.22,1,'#eef5f7');
 const inset=Math.min(5,w*.12),gripW=w-inset*2;
 roundRect(x+inset,y+h*.27,gripW,h*.45,1,gradient(ctx,y+h*.27,y+h*.72,[[0,'#1d2832'],[.5,'#35424d'],[1,'#111921']]));
 ctx.strokeStyle='#ffffff20';ctx.lineWidth=.55;
 ctx.beginPath();for(let i=x+inset+2;i<x+w-inset-1;i+=3){ctx.moveTo(i,y+h*.34);ctx.lineTo(i,y+h*.63);}ctx.stroke();
 roundRect(x+inset,y+h*.73,gripW,Math.max(1,h*.11),1,accent);
 ctx.restore();
}
function drawBall(ball,accent){
 const x=ball.x,y=ball.y;
 const metal=ctx.createRadialGradient(x-R*.37,y-R*.46,R*.08,x,y,R);
 metal.addColorStop(0,'#fff');metal.addColorStop(.22,'#e9f1f7');metal.addColorStop(.49,'#90a4b4');metal.addColorStop(.72,shade(accent,-.20));metal.addColorStop(1,'#253744');
 ctx.save();ctx.shadowColor=accent;ctx.shadowBlur=5;ctx.fillStyle=metal;ctx.beginPath();ctx.arc(x,y,R,0,2*Math.PI);ctx.fill();ctx.restore();
}
function burst(event){
 if(reduced.matches||!['break','hit'].includes(event.kind))return;
 const color=levels[game.level-1].colors[Math.min(2,Math.floor(event.row/3))];
 for(let i=0;i<(event.kind==='break'?12:5);i++){const a=i*2.4,s=2+(i%4)*.75;particles.push({x:event.x,y:event.y,vx:Math.cos(a)*(55+i*6),vy:Math.sin(a)*(55+i*6),t:.46,color,s,angle:a,spin:(i%2?-1:1)*(2+i*.3)});}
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
  drawPaddle(game.ai,'#8acfff');
 }else{
 const colors=levels[game.level-1].colors;
 for(const q of game.bricks){
  if(!q.hp)continue;
  const color=colors[Math.min(2,Math.floor(q.row/3))];
  // A tiny inset contact shadow fits inside the existing collision shape.
  ctx.fillStyle='#03090d99';ctx.fillRect(q.x+.5,q.y+1.5,q.w,q.h);
  ctx.drawImage(tile(q,color),q.x,q.y,q.w,q.h);
 }
  for(const d of game.drops){
   const power=POWERS[d.kind];ctx.shadowColor=power.color;ctx.shadowBlur=reduced.matches?0:12;ctx.fillStyle=power.color;ctx.beginPath();if(power.bad){ctx.moveTo(d.x,d.y-13);ctx.lineTo(d.x+13,d.y);ctx.lineTo(d.x,d.y+13);ctx.lineTo(d.x-13,d.y);ctx.closePath()}else ctx.arc(d.x,d.y,11,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;
   ctx.fillStyle='#12212c';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(power.letter,d.x,d.y+.5);ctx.textBaseline='alphabetic';ctx.fillStyle=power.color;ctx.font='bold 10px monospace';ctx.fillText((power.bad?'− ':'')+power.name.toUpperCase(),d.x,d.y-16);
  }
  if(game.powers.shield>0){ctx.shadowColor=POWERS.shield.color;ctx.shadowBlur=12;roundRect(0,H-18,w,3,1,POWERS.shield.color);ctx.shadowBlur=0;}
 }
 if(!reduced.matches){for(let i=0;i<trail.length;i++){ctx.globalAlpha=(i+1)/trail.length*.27;ctx.fillStyle='#ddff88';ctx.beginPath();ctx.arc(trail[i].x,trail[i].y,3+(i+1)/trail.length*3,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;}
 for(const p of particles){
  ctx.save();ctx.globalAlpha=Math.min(1,p.t/.3);ctx.translate(p.x,p.y);ctx.rotate(p.angle);
  ctx.fillStyle=shade(p.color,-.35);ctx.beginPath();ctx.moveTo(-p.s,-p.s*.5);ctx.lineTo(p.s,-p.s);ctx.lineTo(p.s*.5,p.s);ctx.closePath();ctx.fill();
  ctx.strokeStyle=shade(p.color,.35);ctx.lineWidth=.55;ctx.stroke();ctx.restore();
 }
 const ballColor=game.powers.rush>0?POWERS.rush.color:game.powers.slow>0?POWERS.slow.color:'#d9e9f1';
 drawBall(game.ball,ballColor);
}
function frame(now){
 if(!prev)prev=now;
 const elapsed=Math.min(.05,(now-prev)/1000);prev=now;acc+=elapsed;
 let axis=0;for(const key of keys){if(left.has(key))axis=-1;if(right.has(key))axis=1}
 while(acc>=STEP){step(game,STEP,axis);if(game.event)burst(game.event);acc-=STEP;}
 if(game.phase==='running'&&!reduced.matches){trail.push({x:game.ball.x,y:game.ball.y});if(trail.length>6)trail.shift()}else trail=[];
 for(const p of particles){p.x+=p.vx*elapsed;p.y+=p.vy*elapsed;p.vy+=130*elapsed;p.angle+=p.spin*elapsed;p.t-=elapsed}particles=particles.filter(p=>p.t>0);
 sync();syncPaddle();draw();requestAnimationFrame(frame);
}
resize();sync();requestAnimationFrame(frame);
