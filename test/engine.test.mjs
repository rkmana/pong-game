import test from 'node:test';
import assert from 'node:assert/strict';
import {W,H,R,STEP,levels,makeBricks,createGame,resizeGame,start,advance,pause,move,step} from '../engine.mjs';
test('ten unique, nonempty, in-bounds brick maps',()=>{
 assert.equal(levels.length,10);const maps=new Set();
 for(let i=1;i<=10;i++){const a=makeBricks(i);assert.ok(a.length>=20);maps.add(a.map(b=>b.x+':'+b.y).join(','));for(const b of a){assert.ok(b.x>=0&&b.x+b.w<=W&&b.y>0&&b.y+b.h<H-150);assert.ok(b.hp>=1&&b.hp<=3);}}
 assert.equal(maps.size,10);assert.ok(makeBricks(10).some(b=>b.hp===3));
});
test('paddle clamps at both edges and a ready ball follows it',()=>{
 const g=createGame();move(g,-100);assert.equal(g.paddle.x,0);assert.equal(g.ball.x,g.paddle.w/2);
 move(g,10000);assert.equal(g.paddle.x,W-g.paddle.w);assert.equal(g.ball.x,W-g.paddle.w/2);
});
test('launch moves in two dimensions without prior pointer movement',()=>{
 const g=createGame();const {x,y}=g.ball;start(g);step(g);assert.notEqual(g.ball.x,x);assert.ok(g.ball.y<y);
});
test('wall bounce respects the radius and stays in bounds',()=>{
 const g=createGame();start(g);Object.assign(g.ball,{x:R+.5,y:400,vx:-200,vy:100});step(g);assert.equal(g.ball.x,R);assert.ok(g.ball.vx>0);
 Object.assign(g.ball,{x:W-R-.5,y:400,vx:200,vy:100});step(g);assert.equal(g.ball.x,W-R);assert.ok(g.ball.vx<0);
 Object.assign(g.ball,{x:220,y:R+.5,vx:80,vy:-250});step(g);assert.equal(g.ball.y,R);assert.ok(g.ball.vy>0);
});
test('paddle only reflects incoming ball; edge bounce aims sideways',()=>{
 const g=createGame();start(g);Object.assign(g.ball,{x:g.paddle.x+g.paddle.w-5,y:g.paddle.y-R-1,vx:0,vy:350});step(g);
 assert.ok(g.ball.vx>0&&g.ball.vy<0);const vy=g.ball.vy;step(g);assert.equal(g.ball.vy,vy);
});
test('reinforced block takes exactly its required hits and never scores twice in one step',()=>{
 const g=createGame('bricks',4);const b=g.bricks.find(q=>q.hp===2);start(g);
 const hit=()=>{Object.assign(g.ball,{x:b.x+b.w/2,y:b.y+b.h+R+1,vx:0,vy:-300});step(g)};
 // Isolate this block to verify the contact and value directly.
 g.bricks=[b,{x:400,y:40,w:20,h:20,hp:1,max:1,row:0}];
 hit();assert.equal(b.hp,1);assert.equal(g.score,25);assert.ok(g.ball.vy>0);step(g);assert.equal(b.hp,1);
 hit();assert.equal(b.hp,0);assert.equal(g.score,125);assert.ok(g.ball.vy>0);
});
test('all ten boards clear and advance through the final victory, with bonus and life restoration',()=>{
 const g=createGame();for(let level=1;level<=10;level++){
  assert.equal(g.level,level);g.lives=2;start(g);const b=g.bricks[0];g.bricks.forEach(q=>q.hp=0);b.hp=1;const score=g.score;
  Object.assign(g.ball,{x:b.x+b.w/2,y:b.y+b.h+R+1,vx:0,vy:-300});step(g);
  assert.equal(g.score,score+100+level*250);assert.equal(g.phase,level===10?'won':'level-clear');
  if(level!==10){assert.ok(advance(g));assert.equal(g.phase,'ready');assert.equal(g.lives,3);}
 }assert.equal(advance(g),false);
});
test('losing each ball costs one life; third miss ends the run',()=>{
 const g=createGame();for(let i=2;i>=0;i--){start(g);Object.assign(g.ball,{x:0,y:H+R+1,vx:0,vy:300});step(g);assert.equal(g.lives,i);assert.equal(g.phase,i?'ready':'lost');}
});
test('pause freezes the ball and resume preserves the trajectory',()=>{
 const g=createGame();start(g);step(g);pause(g);const b={...g.ball};for(let i=0;i<60;i++)step(g);assert.deepEqual(g.ball,b);start(g);step(g);assert.notEqual(g.ball.y,b.y);
});
test('classic AI stays inside court and scores to exactly seven on misses',()=>{
 const g=createGame('classic');for(let i=1;i<=7;i++){start(g);Object.assign(g.ball,{x:-10,y:-R-1,vx:-200,vy:-200});step(g);assert.equal(g.player,i);assert.ok(g.ai.x>=0&&g.ai.x+g.ai.w<=W);}assert.equal(g.phase,'won');
 const h=createGame('classic');for(let i=1;i<=7;i++){start(h);Object.assign(h.ball,{x:0,y:H+R+1,vx:0,vy:300});step(h);assert.equal(h.cpu,i);}assert.equal(h.phase,'lost');
});
test('AI paddle bounces only toward the player',()=>{
 const g=createGame('classic');start(g);Object.assign(g.ball,{x:g.ai.x+g.ai.w/2,y:g.ai.y+g.ai.h+R+1,vx:0,vy:-300});step(g);assert.ok(g.ball.vy>0);
});
test('full-speed long simulation remains finite and inside walls in every board',()=>{
 for(let i=1;i<=10;i++){const g=createGame('bricks',i);start(g);for(let n=0;n<20000&&g.phase==='running';n++){move(g,g.ball.x);step(g,STEP);assert.ok(Number.isFinite(g.ball.vx)&&Number.isFinite(g.ball.vy));assert.ok(g.ball.x>=R-.001&&g.ball.x<=W-R+.001);}}
});

test('every portrait and landscape board keeps bricks clear of walls and paddle',()=>{
 for(const width of [240,300,480,1000,1600]){
  for(let i=1;i<=10;i++){const a=makeBricks(i,width);assert.ok(a.every(q=>q.x>=2*R&&q.x+q.w<=width-2*R&&q.y+q.h<380));}
  const g=createGame('bricks',10,width);start(g);for(let i=0;i<10000&&g.phase==='running';i++){move(g,g.ball.x);step(g);assert.ok(g.ball.x>=R-.001&&g.ball.x<=width-R+.001);}
 }
});
test('resize preserves brick damage, score and current level, and clamps paddle',()=>{
 const g=createGame('bricks',5,1000);g.bricks[0].hp=0;g.score=777;move(g,999);resizeGame(g,260);
 assert.equal(g.level,5);assert.equal(g.score,777);assert.equal(g.bricks[0].hp,0);assert.ok(g.paddle.x+g.paddle.w<=260);
 resizeGame(g,1380);assert.equal(g.bricks[0].hp,0);assert.equal(g.score,777);
});
test('launch speed rises and paddle narrows each successive level',()=>{
 let last=0,wide=Infinity;for(let i=1;i<=10;i++){const g=createGame('bricks',i,1000);start(g);const speed=Math.hypot(g.ball.vx,g.ball.vy);assert.ok(speed>last&&g.paddle.w<wide);last=speed;wide=g.paddle.w;}
});
