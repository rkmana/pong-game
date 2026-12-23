export const W=480,H=600,R=7,STEP=1/120;
export const POWERS={wide:{name:'Wide paddle',seconds:12,color:'#9af5d5',letter:'W'},slow:{name:'Slow ball',seconds:8,color:'#9ccaff',letter:'S'},shield:{name:'Shield',seconds:12,color:'#ffd485',letter:'+'},shrink:{name:'Narrow paddle',seconds:9,color:'#ff6b7e',letter:'−',bad:true},rush:{name:'Fast ball',seconds:7,color:'#ff876b',letter:'!',bad:true}};
const POWER_KEYS=Object.keys(POWERS),DROP_ORDER=['wide','slow','shrink','shield','rush'],DROP_RADIUS=11,SHIELD_Y=H-18;
const emptyPowers=()=>Object.fromEntries(POWER_KEYS.map(k=>[k,0]));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const shape=(name,colors,rows)=>({name,colors,rows});
export const levels=[
 shape('Heart',['#f73e78','#ff7696','#ff9bb5'],[
  '..##.....##..','.####...####.','.#####.#####.','.###########.','..#########..','...#######...','....#####....','.....###.....','......#......']),
 shape('Star',['#ffe17b','#ffac4f','#fff3bf'],[
  '......#......','.....###.....','.....###.....','#############','.###########.','...#######...','...#######...','..###...###..','..##.....##..']),
 shape('Butterfly',['#62e1ca','#65b7f1','#b89aff'],[
  '##.........##','####.....####','######.######','#############','..#########..','...#######...','..#########..','.#####.#####.','.###.....###.','..#.......#..']),
 shape('Rocket',['#d7e8fa','#83c2ff','#ff9e64'],[
  '......#......','.....###.....','....#####....','....##.##....','....#####....','....#####....','...#######...','..###.#.###..','..##..#..##..','.....###.....']),
 shape('Lotus',['#ee9bff','#f36cba','#8fe7c5'],[
  '......#......','.#...###...#.','###..###..###','####.###.####','#############','.###########.','..#########..','...#######...','....#####....','.....###.....']),
 shape('Space invader',['#b3ff87','#66d8c9','#9aaaff'],[
  '..#.......#..','...#.....#...','..#########..','.###########.','###.#####.###','#############','##.#######.##','##.#.....#.##','...##...##...']),
 shape('Lightning',['#f4f576','#ffd065','#ffa16b'],[
  '......######.','.....######..','....######...','...######....','..##########.','.....######..','....######...','...######....','..#####......','..##.........']),
 shape('Pixel skull',['#c6d4ff','#7c9ff4','#d9b9ff'],[
  '....#####....','..#########..','.###########.','#############','###...#...###','###...#...###','.#####.#####.','..#########..','...#.#.#.#...','...#.#.#.#...']),
 shape('Dragon',['#87f6b7','#44d1ac','#b4ffdf'],[
  '...###....##.','..####...###.','.##.########.','#############','..#####..####','...###....###','....###..###.','.....######..','..########...','.####........']),
 shape('Crown',['#ffe094','#ffb66f','#f5a0e0'],[
  '#.....#.....#','##...###...##','###..###..###','####.###.####','#############','#############','#############','#############','.###########.','.###########.'])
];
export function makeBricks(level,width=W){
 const map=levels[level-1].rows,cell=Math.min(46,(width-36)/13),gap=Math.max(2,Math.min(5,cell*.1)),rowHeight=Math.min(33,cell*.87);
 const left=(width-13*cell)/2,out=[];
 for(let r=0;r<map.length;r++)for(let c=0;c<13;c++)if(map[r][c]==='#'){
  const hp=level>=8&&((r+c)%3===0||c===6)?3:(level>=4&&(r%2===0||(r+c)%3===0)||level===3&&(r+c)%5===0||level===2&&(r+c)%11===0)?2:1;
  out.push({x:left+c*cell+gap/2,y:46+r*rowHeight,w:cell-gap,h:rowHeight-gap,hp,max:hp,row:r,col:c});
 }return out;
}
function paddleWidth(level,width){return Math.min(width*.31,Math.max(43,(98-4.3*(level-1))*Math.pow(width/480,.42)))}
function classicWidth(width){return Math.min(width*.26,Math.max(45,84*Math.pow(width/480,.42)))}
function actualWidth(g){const base=paddleWidth(g.level,g.width);return g.powers.wide>0?Math.min(g.width*.46,base*1.55):g.powers.shrink>0?Math.max(30,base*.65):base}
function updatePaddle(g){const center=g.paddle.x+g.paddle.w/2;g.paddle.w=actualWidth(g);g.paddle.x=clamp(center-g.paddle.w/2,0,g.width-g.paddle.w)}
function clearPowers(g){if(g.mode!=='bricks')return;g.drops=[];g.powers=emptyPowers();updatePaddle(g)}
function dropPower(g,brick){
 g.broken++;if(g.broken!==4&&!(g.broken>4&&(g.broken-4)%5===0))return;
 const kind=DROP_ORDER[g.powerCursor++%DROP_ORDER.length];
 g.drops.push({kind,x:brick.x+brick.w/2,y:brick.y+brick.h/2});
}
function powerTick(g,dt){
 if(g.mode!=='bricks')return;
 const oldWidth=actualWidth(g);
 for(const kind of POWER_KEYS)g.powers[kind]=Math.max(0,g.powers[kind]-dt);
 if(oldWidth!==actualWidth(g))updatePaddle(g);
 const active=[];
 for(const d of g.drops){const last=d.y;d.y+=145*dt;
  if(last+DROP_RADIUS<=g.paddle.y+.03&&d.y+DROP_RADIUS>=g.paddle.y&&d.x+DROP_RADIUS>=g.paddle.x&&d.x-DROP_RADIUS<=g.paddle.x+g.paddle.w){
   const opposite={wide:'shrink',shrink:'wide',slow:'rush',rush:'slow'}[d.kind];
   if(opposite)g.powers[opposite]=0;
   g.powers[d.kind]=POWERS[d.kind].seconds;
   if(d.kind==='wide'||d.kind==='shrink')updatePaddle(g);
   g.event={kind:'power',power:d.kind,x:d.x,y:g.paddle.y};
  }else if(d.y-DROP_RADIUS<=H)active.push(d);
 }
 g.drops=active;
}
export function createGame(mode='bricks',level=1,width=W){
 const g={mode,level:clamp(Math.floor(level)||1,1,10),width,phase:'ready',score:0,lives:3,player:0,cpu:0,paddle:{x:0,y:558,w:0,h:12},ai:{x:0,y:26,w:84,h:12},ball:{x:width/2,y:532,vx:0,vy:0},bricks:[],serveCount:0,event:null,drops:[],powers:emptyPowers(),broken:0,powerCursor:0};
 g.paddle.w=mode==='bricks'?paddleWidth(g.level,width):classicWidth(width);g.ai.w=classicWidth(width);g.paddle.x=(width-g.paddle.w)/2;g.ai.x=(width-g.ai.w)/2;
 if(mode==='bricks')g.bricks=makeBricks(g.level,width);
 resetServe(g);return g;
}
export function resizeGame(g,width){
 if(!Number.isFinite(width)||width<200||Math.abs(width-g.width)<.5)return;
 const ratio=width/g.width,center=(g.paddle.x+g.paddle.w/2)*ratio;
 g.width=width;g.paddle.w=g.mode==='bricks'?actualWidth(g):classicWidth(width);const aiCenter=(g.ai.x+g.ai.w/2)*ratio;g.ai.w=classicWidth(width);
 g.paddle.x=clamp(center-g.paddle.w/2,0,width-g.paddle.w);
 g.ai.x=clamp(aiCenter-g.ai.w/2,0,width-g.ai.w);for(const d of g.drops)d.x=clamp(d.x*ratio,DROP_RADIUS,width-DROP_RADIUS);
 g.ball.x=clamp(g.ball.x*ratio,R,width-R);
 if(g.mode==='bricks'){const old=g.bricks;g.bricks=makeBricks(g.level,width).map((q,i)=>({...q,hp:old[i]?.hp??q.hp}));}
 if(g.phase==='ready')g.ball.x=g.paddle.x+g.paddle.w/2;
}
function resetServe(g){
 g.phase='ready';g.ball.vx=0;g.ball.vy=0;g.ball.x=g.paddle.x+g.paddle.w/2;g.ball.y=g.paddle.y-R-2;
}
export function start(g){
 if(g.phase==='paused'){g.phase='running';return;}
 if(g.phase!=='ready')return;
 const speed=g.mode==='classic'?295:245+g.level*20,sign=g.serveCount++%2?-1:1;
 g.ball.vx=sign*speed*.48;g.ball.vy=-Math.sqrt(speed*speed-g.ball.vx*g.ball.vx);g.phase='running';
}
export function advance(g){
 if(g.phase!=='level-clear'||g.level===10)return false;
 g.level++;g.bricks=makeBricks(g.level,g.width);g.broken=0;clearPowers(g);g.lives=Math.min(3,g.lives+1);resetServe(g);return true;
}
export function pause(g){if(g.phase==='running')g.phase='paused';}
export function move(g,x){
 g.paddle.x=clamp(x-g.paddle.w/2,0,g.width-g.paddle.w);
 if(g.phase==='ready')g.ball.x=g.paddle.x+g.paddle.w/2;
}
function bounce(g,p,dir){
 const b=g.ball,t=clamp((b.x-(p.x+p.w/2))/(p.w/2),-1,1);
 const speed=Math.min(g.mode==='classic'?450:585,Math.max(270,Math.hypot(b.vx,b.vy)*1.035));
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
  if(axis)move(g,g.paddle.x+g.paddle.w/2+axis*510*Math.sqrt(g.width/480)*dt);
 }
 if(g.phase!=='running')return;
 powerTick(g,dt);const b=g.ball,prevX=b.x,prevY=b.y;
 if(g.mode==='classic'){
  const goal=b.vy<0?b.x:g.width/2,center=g.ai.x+g.ai.w/2;
  g.ai.x=clamp(g.ai.x+clamp(goal-center,-190*Math.sqrt(g.width/480)*dt,190*Math.sqrt(g.width/480)*dt),0,g.width-g.ai.w);
 }
 const ballDt=g.mode==='bricks'?(g.powers.slow>0?dt*.66:g.powers.rush>0?dt*1.25:dt):dt;b.x+=b.vx*ballDt;b.y+=b.vy*ballDt;
 if(b.x<=R){b.x=R;b.vx=Math.abs(b.vx);}if(b.x>=g.width-R){b.x=g.width-R;b.vx=-Math.abs(b.vx);}
 if(g.mode==='bricks'&&b.y<=R){b.y=R;b.vy=Math.abs(b.vy);}
 const p=g.paddle,a=g.ai;
 if(b.vy>0&&prevY+R<=p.y+.05&&b.y+R>=p.y&&b.x+R>=p.x&&b.x-R<=p.x+p.w)bounce(g,p,-1);
 else if(g.mode==='classic'&&b.vy<0&&prevY-R>=a.y+a.h-.05&&b.y-R<=a.y+a.h&&b.x+R>=a.x&&b.x-R<=a.x+a.w)bounce(g,a,1);
 if(g.mode==='bricks'){
  const hit=g.bricks.find(q=>q.hp>0&&overlaps(b,q));
  if(hit){
   hitBrick(b,hit,prevX,prevY);hit.hp--;g.score+=hit.hp===0?100:25;if(hit.hp===0)dropPower(g,hit);g.event={kind:hit.hp?'hit':'break',x:hit.x+hit.w/2,y:hit.y+hit.h/2,row:hit.row};
   if(g.bricks.every(q=>q.hp===0)){g.score+=g.level*250;clearPowers(g);g.phase=g.level===10?'won':'level-clear';return;}
  }
  if(g.powers.shield>0&&b.vy>0&&b.y+R>=SHIELD_Y){b.y=SHIELD_Y-R-.15;b.vy=-Math.abs(b.vy);g.powers.shield=0;g.event={kind:'shield',x:b.x,y:SHIELD_Y};}
  if(b.y-R>H){clearPowers(g);g.lives--;if(g.lives<=0){g.lives=0;g.phase='lost';}else resetServe(g);}
 }else if(b.y-R>H||b.y+R<0){
  if(b.y<0)g.player++;else g.cpu++;
  if(g.player>=7||g.cpu>=7)g.phase=g.player>=7?'won':'lost';else resetServe(g);
 }
}
