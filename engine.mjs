export const W=480,H=600,R=7,STEP=1/120;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const levels=[
 ['01','First light','A clean opening wall.',(r,c)=>r<3],
 ['02','Switchback','Break through alternating gaps.',(r,c)=>r<5&&(r%2===0?c<8:c>1)],
 ['03','Pyramid','Find the edges of the triangle.',(r,c)=>r<6&&Math.abs(c-4.5)<=r],
 ['04','Twin towers','Two stacks, reinforced tops.',(r,c)=>r<5&&(c<3||c>6)],
 ['05','Diamond','Work around the hard center.',(r,c)=>Math.abs(c-4.5)+Math.abs(r-2.5)<=4],
 ['06','Circuit','Open lanes through the circuit.',(r,c)=>r===0||r===5||c===0||c===9||(r===2&&c>1&&c<8)],
 ['07','Checkerboard','Every other block is a target.',(r,c)=>(r+c)%2===0],
 ['08','Fortress','Crack the reinforced outer walls.',(r,c)=>r<6&&(r<2||r===5||c<2||c>7)],
 ['09','Crossfire','Aim for the four wings.',(r,c)=>r<6&&(c===4||c===5||r===2||r===3||((r+c)%3===0))],
 ['10','Final orbit','Three-hit cores guard the final board.',(r,c)=>r<6&&(r===0||r===5||c===0||c===9||(c>=3&&c<=6))]
];
export function makeBricks(level){
 const pattern=levels[level-1][3],out=[];
 for(let r=0;r<6;r++)for(let c=0;c<10;c++)if(pattern(r,c)){
  const hp=level>=8&&((r+c)%4===0||c===4||c===5)?3:level>=4&&(r===0||(r+c)%3===0)?2:1;
  out.push({x:18+c*45,y:64+r*28,w:39,h:21,hp,max:hp,row:r});
 }return out;
}
export function createGame(mode='bricks',level=1){
 const g={mode,level:clamp(Math.floor(level)||1,1,10),phase:'ready',score:0,lives:3,player:0,cpu:0,paddle:{x:198,y:554,w:84,h:12},ai:{x:198,y:26,w:84,h:12},ball:{x:240,y:532,vx:0,vy:0},bricks:[],serveCount:0,event:null};
 if(mode==='bricks'){g.bricks=makeBricks(g.level);g.paddle.w=Math.max(62,96-3*(g.level-1));}
 resetServe(g);return g;
}
function resetServe(g){
 g.phase='ready';g.ball.vx=0;g.ball.vy=0;g.ball.x=g.paddle.x+g.paddle.w/2;g.ball.y=g.paddle.y-R-2;
}
export function start(g){
 if(g.phase==='paused'){g.phase='running';return;}
 if(g.phase!=='ready')return;
 const speed=g.mode==='classic'?295:275+g.level*17,sign=g.serveCount++%2?-1:1;
 g.ball.vx=sign*speed*.38;g.ball.vy=-Math.sqrt(speed*speed-g.ball.vx*g.ball.vx);g.phase='running';
}
export function advance(g){
 if(g.phase!=='level-clear'||g.level===10)return false;
 g.level++;g.bricks=makeBricks(g.level);g.paddle.w=Math.max(62,96-3*(g.level-1));g.paddle.x=clamp(g.paddle.x,0,W-g.paddle.w);g.lives=Math.min(3,g.lives+1);resetServe(g);return true;
}
export function pause(g){if(g.phase==='running')g.phase='paused';}
export function move(g,x){
 g.paddle.x=clamp(x-g.paddle.w/2,0,W-g.paddle.w);
 if(g.phase==='ready')g.ball.x=g.paddle.x+g.paddle.w/2;
}
function bounce(g,p,dir){
 const b=g.ball,t=clamp((b.x-(p.x+p.w/2))/(p.w/2),-1,1);
 const speed=Math.min(g.mode==='classic'?450:510,Math.max(270,Math.hypot(b.vx,b.vy)*1.035));
 let angle=t*1.05;if(Math.abs(angle)<.12)angle=(b.vx<0?-1:1)*.12;
 b.vx=speed*Math.sin(angle);b.vy=dir*speed*Math.cos(angle);b.y=dir<0?p.y-R-.2:p.y+p.h+R+.2;g.event={kind:'paddle',x:b.x,y:b.y};
}
function overlaps(b,q){const x=clamp(b.x,q.x,q.x+q.w),y=clamp(b.y,q.y,q.y+q.h);return (b.x-x)**2+(b.y-y)**2<=R*R;}
function hitBrick(b,q,px,py){
 if(py+R<=q.y+.05){b.y=q.y-R-.15;b.vy=-Math.abs(b.vy);}
 else if(py-R>=q.y+q.h-.05){b.y=q.y+q.h+R+.15;b.vy=Math.abs(b.vy);}
 else if(px+R<=q.x+.05){b.x=q.x-R-.15;b.vx=-Math.abs(b.vx);}
 else if(px-R>=q.x+q.w-.05){b.x=q.x+q.w+R+.15;b.vx=Math.abs(b.vx);}
 else {
  const edges=[{d:Math.abs(b.x-(q.x-R)),axis:'x',value:q.x-R-.15,v:-Math.abs(b.vx)},{d:Math.abs(b.x-(q.x+q.w+R)),axis:'x',value:q.x+q.w+R+.15,v:Math.abs(b.vx)},{d:Math.abs(b.y-(q.y-R)),axis:'y',value:q.y-R-.15,v:-Math.abs(b.vy)},{d:Math.abs(b.y-(q.y+q.h+R)),axis:'y',value:q.y+q.h+R+.15,v:Math.abs(b.vy)}].sort((a,b)=>a.d-b.d);
  const n=edges[0];b[n.axis]=n.value;b['v'+n.axis]=n.v;
 }
 // Avoid a near-horizontal or vertical lock after corner contacts.
 if(Math.abs(b.vy)<35)b.vy=(b.vy<0?-1:1)*35;
}
export function step(g,dt=STEP,axis=0){
 g.event=null;
 if(g.phase==='running'||g.phase==='ready'){
  if(axis)move(g,g.paddle.x+g.paddle.w/2+axis*510*dt);
 }
 if(g.phase!=='running')return;
 const b=g.ball,prevX=b.x,prevY=b.y;
 if(g.mode==='classic'){
  const goal=b.vy<0?b.x:W/2,center=g.ai.x+g.ai.w/2;
  g.ai.x=clamp(g.ai.x+clamp(goal-center,-190*dt,190*dt),0,W-g.ai.w);
 }
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.x<=R){b.x=R;b.vx=Math.abs(b.vx);}if(b.x>=W-R){b.x=W-R;b.vx=-Math.abs(b.vx);}
 if(g.mode==='bricks'&&b.y<=R){b.y=R;b.vy=Math.abs(b.vy);}
 const p=g.paddle,a=g.ai;
 if(b.vy>0&&prevY+R<=p.y+.05&&b.y+R>=p.y&&b.x+R>=p.x&&b.x-R<=p.x+p.w)bounce(g,p,-1);
 else if(g.mode==='classic'&&b.vy<0&&prevY-R>=a.y+a.h-.05&&b.y-R<=a.y+a.h&&b.x+R>=a.x&&b.x-R<=a.x+a.w)bounce(g,a,1);
 if(g.mode==='bricks'){
  const hit=g.bricks.find(q=>q.hp>0&&overlaps(b,q));
  if(hit){
   hitBrick(b,hit,prevX,prevY);hit.hp--;g.score+=hit.hp===0?100:25;g.event={kind:hit.hp?'hit':'break',x:hit.x+hit.w/2,y:hit.y+hit.h/2,row:hit.row};
   if(g.bricks.every(q=>q.hp===0)){g.score+=g.level*250;g.phase=g.level===10?'won':'level-clear';return;}
  }
  if(b.y-R>H){g.lives--;if(g.lives<=0){g.lives=0;g.phase='lost';}else resetServe(g);}
 }else if(b.y-R>H||b.y+R<0){
  if(b.y<0)g.player++;else g.cpu++;
  if(g.player>=7||g.cpu>=7)g.phase=g.player>=7?'won':'lost';else resetServe(g);
 }
}
