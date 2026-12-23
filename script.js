import {W,H,R,STEP,levels,createGame,resizeGame,start,advance,pause,move,step} from './engine.mjs?v=b1fe0f205df0';
const $=id=>document.getElementById(id),canvas=$('court'),ctx=canvas.getContext('2d'),overlay=$('overlay'),action=$('action'),pauseBtn=$('pause'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
let game=createGame(),keys=new Set(),particles=[],trail=[],lastPhase='',lastHUD='',prev=0,acc=0,drag=null,hasPlayed=false,starting=false;
function readBest(){try{return Number(localStorage.getItem('rebound-v2-best'))||0}catch{return 0}}
let best=readBest();
const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S2 15 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 13-10 13z"/></svg>';
function updateHUD(){
 const signature=[game.level,game.score,game.lives].join(':');if(signature===lastHUD)return;lastHUD=signature;
 $('level').innerHTML=String(game.level).padStart(2,'0')+'<span>/10</span>';$('score').textContent=String(game.score).padStart(5,'0');
 $('lives').innerHTML=Array.from({length:3},(_,i)=>i<game.lives?heart:heart.replace('<svg','<svg class="empty"')).join('');$('lives').setAttribute('aria-label',game.lives+' '+(game.lives===1?'life':'lives'));
}
function focusCourt(){canvas.focus({preventScroll:true})}
function sync(){
 if(game.score>best){best=game.score;try{localStorage.setItem('rebound-v2-best',String(best))}catch{}}
 updateHUD();const phase=game.phase;if(lastPhase===phase)return;lastPhase=phase;
 overlay.hidden=phase==='running';pauseBtn.hidden=phase!=='running';$('credit').hidden=hasPlayed;
 let data;
 if(phase==='ready')data=!hasPlayed?['01 – 10','REBOUND','Play']:['LEVEL '+String(game.level).padStart(2,'0'),levels[game.level-1].name,'Continue'];
 else if(phase==='paused')data=['LEVEL '+String(game.level).padStart(2,'0'),'Paused','Resume'];
 else if(phase==='level-clear')data=['LEVEL '+String(game.level).padStart(2,'0')+' COMPLETE',levels[game.level-1].name+' cleared!','Next level'];
 else if(phase==='won')data=['ALL 10 LEVELS COMPLETE','Victory!','Play again'];
 else if(phase==='lost')data=['SCORE '+game.score.toLocaleString()+' · BEST '+best.toLocaleString(),'Game over','Play again'];
 if(data){$('kicker').textContent=data[0];$('title').textContent=data[1];if(!hasPlayed&&phase==='ready'){const dot=document.createElement('span');dot.textContent='.';$('title').append(dot)}$('button-text').textContent=data[2];$('announce').textContent=data[0]+'. '+data[1];}
}
function resetRun(){game=createGame('bricks',1,game.width);keys.clear();particles=[];trail=[];lastPhase='';lastHUD='';acc=0;}
async function perform(){
 if(starting)return;starting=true;
 try{
  if(!hasPlayed){
   // Full viewport remains available if the browser declines native fullscreen.
   if(window.matchMedia('(min-width:820px) and (pointer:fine)').matches&&!document.fullscreenElement&&document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen()}catch{}}
   hasPlayed=true;resize();start(game);
  }else if(game.phase==='level-clear'){if(advance(game)){particles=[];trail=[];start(game)}}
  else if(game.phase==='lost'||game.phase==='won'){resetRun();start(game)}
  else if(game.phase==='ready'||game.phase==='paused')start(game);
  lastPhase='';sync();focusCourt();
 }finally{starting=false}
}
action.onclick=()=>void perform();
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
 const colors=levels[game.level-1].colors;
 for(const q of game.bricks){
  if(!q.hp)continue;const color=colors[Math.min(2,Math.floor(q.row/3))],r=Math.min(5,q.h/3);
  ctx.shadowColor=color;ctx.shadowBlur=game.phase==='running'?0:6;roundRect(q.x,q.y,q.w,q.h,r,color);ctx.shadowBlur=0;
  roundRect(q.x+1,q.y+1,q.w-2,Math.max(1,q.h*.22),r/2,'#ffffff63');
  roundRect(q.x+1,q.y+q.h*.79,q.w-2,Math.max(1,q.h*.18),r/2,'#07101e40');
  if(q.max>1){const size=Math.min(3.5,q.w/8);ctx.fillStyle='#1018259c';for(let i=0;i<q.hp;i++){ctx.beginPath();ctx.arc(q.x+q.w/2+(i-(q.hp-1)/2)*(size*2.6),q.y+q.h*.53,size,0,Math.PI*2);ctx.fill()}}
 }
 if(!reduced.matches){for(let i=0;i<trail.length;i++){ctx.globalAlpha=(i+1)/trail.length*.27;ctx.fillStyle='#ddff88';ctx.beginPath();ctx.arc(trail[i].x,trail[i].y,3+(i+1)/trail.length*3,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;}
 for(const p of particles){ctx.globalAlpha=Math.min(1,p.t/.36);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1;
 ctx.shadowColor='#dfff79';ctx.shadowBlur=12;roundRect(game.paddle.x,game.paddle.y,game.paddle.w,game.paddle.h,5,'#dfff79');ctx.shadowBlur=0;roundRect(game.paddle.x+4,game.paddle.y+2,game.paddle.w-8,2,1,'#ffffffa0');
 ctx.shadowColor='#dcff86';ctx.shadowBlur=12;ctx.fillStyle='#f3ffcc';ctx.beginPath();ctx.arc(game.ball.x,game.ball.y,R,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;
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
