import {W,H,R,STEP,levels,createGame,start,advance,pause,move,step} from './engine.mjs?v=c4ef3df04f75';
const $=id=>document.getElementById(id),canvas=$('court'),ctx=canvas.getContext('2d'),overlay=$('overlay'),action=$('action'),pauseBtn=$('pause'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const palettes=['#91eed8','#a9deff','#e7ff85','#ffcf83','#edafdd','#b7b7ff'];
let game=createGame(),keys=new Set(),particles=[],trail=[],lastPhase='',lastHUD='',prev=0,acc=0,drag=null;
function read(key,otherwise){try{return JSON.parse(localStorage.getItem('rebound-v1-'+key))??otherwise}catch{return otherwise}}
function write(key,value){try{localStorage.setItem('rebound-v1-'+key,JSON.stringify(value))}catch{}}
let best=Number(read('best',0))||0,cleared=new Set((()=>{const x=read('cleared',[]);return Array.isArray(x)?x.filter(n=>Number.isInteger(n)&&n>=1&&n<=10):[]})());
const levelButtons=levels.map(([number,name],i)=>{const b=document.createElement('button');b.textContent=number;b.type='button';b.setAttribute('aria-label','Level '+(i+1)+': '+name);b.onclick=()=>{reset('bricks',i+1);if(matchMedia('(max-width:760px)').matches)$('court').closest('.cabinet').scrollIntoView({block:'start'});};$('levels').append(b);return b});
function focusCourt(){canvas.focus({preventScroll:true})}
function reset(mode=game.mode,level=1){
 game=createGame(mode,level);keys.clear();particles=[];trail=[];lastPhase='';lastHUD='';acc=0;
 $('brick-mode').setAttribute('aria-pressed',String(mode==='bricks'));$('classic-mode').setAttribute('aria-pressed',String(mode==='classic'));$('level-panel').hidden=mode!=='bricks';
 sync();draw();
}
function updateHUD(){
 const classic=game.mode==='classic',alive=game.bricks.filter(b=>b.hp>0).length,signature=[game.mode,game.level,game.score,game.lives,game.player,game.cpu,alive,best,...cleared].join(':');
 if(signature===lastHUD)return;lastHUD=signature;
 $('metric-one').textContent=classic?'YOU':'LEVEL';$('metric-two').textContent=classic?'COMPUTER':'SCORE';$('metric-three').textContent=classic?'TARGET':'LIVES';
 if(classic)$('value-one').textContent=game.player;else $('value-one').innerHTML=String(game.level).padStart(2,'0')+'<span>/10</span>';
 $('value-two').textContent=classic?game.cpu:String(game.score).padStart(5,'0');$('value-three').textContent=classic?'7':game.lives;
 $('remaining').textContent=classic?'First to 7 points wins':alive+' '+(alive===1?'brick':'bricks')+' remaining';
 $('mission-name').textContent=classic?'Classic Pong':levels[game.level-1][1];$('mission-description').textContent=classic?'Take on the computer in the original paddle duel.':levels[game.level-1][2];
 $('best').textContent=best.toLocaleString();$('best').parentElement.hidden=classic;
 for(let i=0;i<levelButtons.length;i++){const b=levelButtons[i];b.setAttribute('aria-pressed',String(i+1===game.level));b.classList.toggle('completed',cleared.has(i+1));}
}
function sync(){
 if(game.mode==='bricks'&&game.score>best){best=game.score;write('best',best)}
 if(game.mode==='bricks'&&(game.phase==='level-clear'||game.phase==='won')&&!cleared.has(game.level)){cleared.add(game.level);write('cleared',[...cleared])}
 updateHUD();
 if(lastPhase===game.phase)return;lastPhase=game.phase;
 const phase=game.phase,classic=game.mode==='classic',level=String(game.level).padStart(2,'0');
 overlay.hidden=phase==='running';pauseBtn.disabled=phase!=='running'&&phase!=='paused';pauseBtn.setAttribute('aria-label',phase==='paused'?'Resume game':'Pause game');pauseBtn.title=pauseBtn.getAttribute('aria-label');
 $('state-label').textContent=({ready:'READY TO SERVE',running:'IN PLAY',paused:'PAUSED','level-clear':'LEVEL COMPLETE',won:'VICTORY',lost:'GAME OVER'})[phase];
 $('overlay-restart').hidden=phase!=='paused'&&phase!=='level-clear';
 const data=phase==='ready'?{k:classic?'CLASSIC / FIRST TO 7':'READY / LEVEL '+level,t:classic?'Pong duel':levels[game.level-1][1],d:classic?'Move the paddle, launch the ball, and beat the computer.':game.lives<3?'Keep going. '+game.lives+' '+(game.lives===1?'life left.':'lives left.'):'Break every brick. Aim with the edges of your paddle.',a:'Launch ball'}:
 phase==='paused'?{k:'TAKE A BREATHER',t:'Paused',d:'Resume when you’re ready.',a:'Resume'}:
 phase==='level-clear'?{k:'LEVEL '+level+' COMPLETE',t:'Wall cleared!',d:'Score '+game.score.toLocaleString()+'. The next board is ready.',a:'Next level'}:
 phase==='won'?{k:'VICTORY',t:classic?'You win!':'Final wall cleared!',d:classic?'You defeated the computer.':'All remaining levels cleared. Score '+game.score.toLocaleString()+'.',a:'Play again'}:
 phase==='lost'?{k:'GAME OVER',t:classic?'Computer wins':'Out of lives',d:classic?'Try a new rally and aim for the corners.':'Final score '+game.score.toLocaleString()+'. Try that level again.',a:'Try again'}:null;
 if(data){$('overlay-kicker').textContent=data.k;$('overlay-title').textContent=data.t;$('overlay-text').textContent=data.d;action.textContent=data.a;$('announce').textContent=data.k+'. '+data.t;}
}
function perform(){
 if(game.phase==='ready'||game.phase==='paused'){start(game);focusCourt()}
 else if(game.phase==='level-clear'){advance(game);particles=[];trail=[];focusCourt()}
 else if(game.phase==='lost'){reset(game.mode,game.mode==='bricks'?game.level:1)}
 else if(game.phase==='won')reset(game.mode,1);
 sync();
}
action.onclick=perform;$('overlay-restart').onclick=$('restart').onclick=()=>{reset(game.mode,1);if(matchMedia('(max-width:760px)').matches)$('court').closest('.cabinet').scrollIntoView({block:'start'});};$('brick-mode').onclick=()=>{if(game.mode!=='bricks')reset('bricks')};$('classic-mode').onclick=()=>{if(game.mode!=='classic')reset('classic')};
pauseBtn.onclick=()=>{if(game.phase==='running')pause(game);else if(game.phase==='paused'){start(game);focusCourt()}sync()};
const left=new Set(['ArrowLeft','ArrowUp','a','A']),right=new Set(['ArrowRight','ArrowDown','d','D']);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement)return;
 if(left.has(e.key)||right.has(e.key)){if(e.target!==document.body&&e.target!==canvas)return;e.preventDefault();keys.add(e.key);}
 if(e.code==='Space'&&(e.target===document.body||e.target===canvas)){e.preventDefault();if(e.repeat)return;if(game.phase==='running'){pause(game);sync();}else perform();}
 if(e.key==='Escape'&&game.phase==='running'){pause(game);sync()}
});
document.addEventListener('keyup',e=>keys.delete(e.key));
function stopFocus(){keys.clear();drag=null;if(game.phase==='running'){pause(game);sync()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFocus()});window.addEventListener('blur',stopFocus);
function point(e){const rect=canvas.getBoundingClientRect();if(rect.width>0&&(game.phase==='running'||game.phase==='ready'))move(game,(e.clientX-rect.left)*W/rect.width);}
canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;drag=e.pointerId;canvas.setPointerCapture(e.pointerId);point(e);focusCourt()});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerId===drag)point(e)});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag===e.pointerId)drag=null});
function resize(){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
 if(r.width>0){canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);}
}
new ResizeObserver(resize).observe(canvas);resize();
function roundRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function burst(event){
 if(reduced.matches||!['break','hit'].includes(event.kind))return;
 const color=palettes[event.row%palettes.length];for(let i=0;i<7;i++){const a=i*2.4;particles.push({x:event.x,y:event.y,vx:Math.cos(a)*80,vy:Math.sin(a)*80,t:.36,color});}
 if(particles.length>100)particles.splice(0,particles.length-100);
}
function draw(){
 if(!ctx)return;
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 ctx.fillStyle='#10191f';ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='#304049';ctx.lineWidth=1;ctx.beginPath();for(let x=20;x<W;x+=22){ctx.moveTo(x,0);ctx.lineTo(x,H)}for(let y=20;y<H;y+=22){ctx.moveTo(0,y);ctx.lineTo(W,y)}ctx.globalAlpha=.34;ctx.stroke();ctx.globalAlpha=1;
 if(game.mode==='classic'){
  ctx.strokeStyle='#5e7375';ctx.setLineDash([8,11]);ctx.beginPath();ctx.moveTo(0,H/2);ctx.lineTo(W,H/2);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#46565c';ctx.beginPath();ctx.arc(W/2,H/2,54,0,2*Math.PI);ctx.stroke();roundRect(game.ai.x,game.ai.y,game.ai.w,game.ai.h,5,'#8bd8d9');
  ctx.fillStyle='#718682';ctx.font='11px monospace';ctx.textAlign='center';ctx.fillText('COMPUTER',W/2,15);
 }else{
  ctx.fillStyle='#9eadac';ctx.font='11px monospace';ctx.textAlign='left';ctx.fillText('SECTOR '+String(game.level).padStart(2,'0')+' / TARGET GRID',18,30);
  for(const q of game.bricks){if(!q.hp)continue;const color=q.max===3?'#ea93d6':q.max===2?'#ffc27d':palettes[q.row%palettes.length];roundRect(q.x,q.y,q.w,q.h,4,color);roundRect(q.x+1,q.y+q.h-5,q.w-2,4,2,'#09131d38');ctx.fillStyle='#142026';for(let i=0;i<q.hp;i++)ctx.fillRect(q.x+q.w/2-q.hp*4+i*8,q.y+8,5,5);}
 }
 if(!reduced.matches){for(let i=0;i<trail.length;i++){ctx.globalAlpha=(i+1)/trail.length*.24;ctx.fillStyle='#e7ff85';ctx.beginPath();ctx.arc(trail[i].x,trail[i].y,3+(i+1)/trail.length*3,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;}
 for(const p of particles){ctx.globalAlpha=Math.min(1,p.t/.36);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1;
 roundRect(game.paddle.x,game.paddle.y,game.paddle.w,game.paddle.h,5,'#e7ff85');roundRect(game.paddle.x+5,game.paddle.y+3,game.paddle.w-10,2,1,'#ffffffa0');
 ctx.fillStyle='#f3ffbc';ctx.beginPath();ctx.arc(game.ball.x,game.ball.y,R,0,2*Math.PI);ctx.fill();
 ctx.fillStyle='#869997';ctx.font='10px monospace';ctx.textAlign='center';ctx.fillText('PLAYER / PADDLE',W/2,H-14);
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
reset();requestAnimationFrame(frame);
