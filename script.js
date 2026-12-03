(() => {
"use strict";
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const modal = document.getElementById("gameModal");
const title = document.getElementById("modalTitle");
const instructions = document.getElementById("gameInstructions");
const status = document.getElementById("gameStatus");
const W = canvas.width, H = canvas.height;
const keys = new Set();
let game = null, raf = 0, lastTime = 0, heldTouch = new Set();

const palettes = {
  bg:"#09090c", red:"#ff2945", pale:"#ffe5e9", muted:"#8c8588",
  green:"#68e39b", gold:"#ffd166", blue:"#79c8ff"
};
function rand(a,b){return Math.random()*(b-a)+a}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function text(str,x,y,size=18,color="#fff",align="left"){
  ctx.fillStyle=color;ctx.font=`600 ${size}px Rajdhani, sans-serif`;ctx.textAlign=align;ctx.fillText(str,x,y)
}
function background(titleText,sub){
  rect(0,0,W,H,palettes.bg);
  for(let x=0;x<W;x+=45)rect(x,0,1,H,"#ffffff09");
  for(let y=0;y<H;y+=45)rect(0,y,W,1,"#ffffff09");
  text(titleText,24,34,18,palettes.red);
  text(sub,W-24,34,14,"#aaa","right");
}
function panelMessage(lines){
  rect(0,0,W,H,"#050507d9");
  rect(W/2-190,H/2-92,380,184,"#171114");
  ctx.strokeStyle=palettes.red;ctx.strokeRect(W/2-190,H/2-92,380,184);
  text(lines[0],W/2,H/2-35,25,palettes.pale,"center");
  text(lines[1]||"Press RESTART to play again",W/2,H/2+10,17,"#c9bfc2","center");
  text("NEXUS GAMING",W/2,H/2+53,12,palettes.red,"center");
}
function setStatus(s){status.textContent=s.toUpperCase()}
function stopLoop(){cancelAnimationFrame(raf);raf=0}
function startLoop(){
  stopLoop();lastTime=performance.now();
  const frame=(now)=>{
    const dt=Math.min((now-lastTime)/1000,.04);lastTime=now;
    if(game){game.update(dt);game.draw()}
    raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
}
function openGame(id){
  modal.classList.remove("hidden");
  document.body.style.overflow="hidden";
  createGame(id);
}
function closeGame(){
  stopLoop();game=null;modal.classList.add("hidden");
  document.body.style.overflow="";
  keys.clear();heldTouch.clear();
}
function createGame(id){
  stopLoop();keys.clear();heldTouch.clear();
  const configs={
    shadow:["NEXUS SHADOW","Move: ← → or A/D · Jump: Space / ↑","Reach the glowing exit. Avoid red hazard blocks."],
    horror:["DARK HOUSE","Move: Arrow keys or WASD","Collect 3 keys, then reach the green exit. Avoid the roaming shadow."],
    racing:["NEXUS RUSH","Steer: ← → or A/D · Mobile: on-screen arrows","Dodge the traffic. Survive as long as you can."],
    zone:["LAST ZONE","Move: Arrow keys or WASD","Collect energy orbs and avoid the roaming rivals. Stay in the safe zone."],
    world:["LOST WORLD","Move: Arrow keys or WASD","Explore the island and collect all 8 crystals."]
  };
  const c=configs[id];title.textContent=c[0];instructions.textContent=c[1];setStatus("Playing");
  game=makeGame(id);startLoop();
}
function finish(message,detail){
  if(!game||game.over)return;
  game.over=true;game.result=[message,detail||"Press RESTART to try again"];setStatus("Complete");
}
function player(x,y,size=25){return {x,y,size,speed:220}}
function keyDown(e){
  const valid=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," ","Space","a","d","w","s","A","D","W","S"];
  if(valid.includes(e.key)){e.preventDefault();keys.add(e.key.toLowerCase()===" "?"Space":e.key)}
}
function keyUp(e){keys.delete(e.key.toLowerCase()===" "?"Space":e.key)}
function down(...k){return k.some(x=>keys.has(x)||heldTouch.has(x))}
function bindTouch(){
  document.querySelectorAll("[data-key]").forEach(b=>{
    const k=b.dataset.key;
    b.onpointerdown=e=>{e.preventDefault();heldTouch.add(k)};
    b.onpointerup=b.onpointercancel=b.onpointerleave=()=>heldTouch.delete(k);
  });
}
function makeGame(id){
  if(id==="shadow")return makeShadow();
  if(id==="horror")return makeHorror();
  if(id==="racing")return makeRacing();
  if(id==="zone")return makeZone();
  return makeWorld();
}

/* 01 - NEXUS SHADOW: a small original platform game */
function makeShadow(){
  const p=player(55,410,25);p.vy=0;p.grounded=false;
  const platforms=[{x:0,y:470,w:900,h:50},{x:170,y:385,w:145,h:16},{x:370,y:315,w:145,h:16},{x:580,y:245,w:130,h:16},{x:750,y:385,w:110,h:16}];
  const hazards=[{x:325,y:450,w:42,h:20},{x:535,y:450,w:55,h:20},{x:720,y:450,w:55,h:20}];
  let score=0;
  return {
    over:false,
    update(dt){
      if(this.over)return;
      if(down("ArrowLeft","a","A"))p.x-=p.speed*dt;
      if(down("ArrowRight","d","D"))p.x+=p.speed*dt;
      if(down("Space","ArrowUp","w","W")&&p.grounded){p.vy=-480;p.grounded=false}
      p.vy+=1050*dt;p.y+=p.vy*dt;p.x=clamp(p.x,0,W-p.size);
      p.grounded=false;
      for(const q of platforms){
        if(p.x+p.size>q.x&&p.x<q.x+q.w&&p.y+p.size>=q.y&&p.y+p.size-p.vy*dt<=q.y&&p.vy>=0){
          p.y=q.y-p.size;p.vy=0;p.grounded=true;
        }
      }
      if(p.y>H) {p.x=55;p.y=410;p.vy=0}
      for(const h of hazards)if(p.x+p.size>h.x&&p.x<h.x+h.w&&p.y+p.size>h.y&&p.y<h.y+h.h){p.x=55;p.y=410;p.vy=0}
      if(p.x>825&&p.y<460)finish("LEVEL COMPLETE!","You reached the NEXUS exit.");
    },
    draw(){
      background("NEXUS SHADOW","LEVEL 01");
      platforms.forEach(q=>{rect(q.x,q.y,q.w,q.h,"#5b3039");rect(q.x,q.y,q.w,3,palettes.red)});
      hazards.forEach(h=>rect(h.x,h.y,h.w,h.h,palettes.red));
      rect(842,410,28,60,palettes.green);text("EXIT",856,398,13,palettes.green,"center");
      rect(p.x,p.y,p.size,p.size,palettes.pale);rect(p.x+6,p.y+7,14,4,palettes.red);
      text("Reach the exit →",W-25,H-18,15,"#aaa","right");
      if(this.over)panelMessage(this.result);
    }
  };
}

/* 02 - DARK HOUSE: keys and a roaming shadow */
function makeHorror(){
  const p=player(65,80,20);p.speed=190;
  const walls=[
    {x:0,y:0,w:900,h:22},{x:0,y:0,w:22,h:520},{x:878,y:0,w:22,h:520},{x:0,y:498,w:900,h:22},
    {x:190,y:22,w:20,h:210},{x:190,y:300,w:20,h:198},{x:390,y:22,w:20,h:170},{x:390,y:260,w:20,h:238},
    {x:600,y:22,w:20,h:210},{x:600,y:300,w:20,h:198}
  ];
  const keysPos=[{x:115,y:420,got:false},{x:300,y:100,got:false},{x:720,y:420,got:false}];
  const ghost={x:760,y:100,dir:1};
  function hitWall(x,y){
    return walls.some(w=>x+20>w.x&&x<w.x+w.w&&y+20>w.y&&y<w.y+w.h);
  }
  return {
    over:false,
    update(dt){
      if(this.over)return;
      let nx=p.x,ny=p.y;
      if(down("ArrowLeft","a","A"))nx-=p.speed*dt;
      if(down("ArrowRight","d","D"))nx+=p.speed*dt;
      if(down("ArrowUp","w","W"))ny-=p.speed*dt;
      if(down("ArrowDown","s","S"))ny+=p.speed*dt;
      if(!hitWall(nx,p.y))p.x=clamp(nx,25,855);
      if(!hitWall(p.x,ny))p.y=clamp(ny,25,475);
      keysPos.forEach(k=>{if(!k.got&&Math.hypot(p.x-k.x,p.y-k.y)<25)k.got=true});
      ghost.y+=ghost.dir*95*dt;if(ghost.y>445||ghost.y<65)ghost.dir*=-1;
      if(Math.hypot(p.x-ghost.x,p.y-ghost.y)<24)finish("CAUGHT IN THE DARK","Try another route and avoid the shadow.");
      if(keysPos.every(k=>k.got)&&p.x>810&&p.y>420)finish("YOU ESCAPED!","All keys collected. The house is behind you.");
    },
    draw(){
      background("DARK HOUSE","FIND 3 KEYS");
      walls.forEach(w=>rect(w.x,w.y,w.w,w.h,"#57464b"));
      keysPos.forEach(k=>{if(!k.got){circle(k.x,k.y,9,palettes.gold);circle(k.x,k.y,3,"#fff2b8")}});
      circle(ghost.x,ghost.y,17,"#a52b45");circle(ghost.x-5,ghost.y-3,3,"#fff");
      rect(p.x,p.y,20,20,palettes.pale);
      rect(820,430,35,45,keysPos.every(k=>k.got)?palettes.green:"#555");
      const got=keysPos.filter(k=>k.got).length;
      text("KEYS: "+got+"/3",W-25,65,17,palettes.gold,"right");
      if(this.over)panelMessage(this.result);
    }
  };
}

/* 03 - NEXUS RUSH: dodge traffic and build distance */
function makeRacing(){
  const laneX=[300,450,600],car={x:450,y:420,w:38,h:65};
  let obstacles=[],spawn=0,score=0,speed=210,roadOffset=0;
  return {
    over:false,
    update(dt){
      if(this.over)return;
      if(down("ArrowLeft","a","A"))car.x-=300*dt;
      if(down("ArrowRight","d","D"))car.x+=300*dt;
      car.x=clamp(car.x,260,640);
      speed+=dt*3;score+=dt*10;roadOffset=(roadOffset+speed*dt)%70;
      spawn-=dt;
      if(spawn<=0){obstacles.push({x:laneX[Math.floor(rand(0,3))],y:-80,w:38,h:65});spawn=Math.max(.42,1.05-score/700)}
      obstacles.forEach(o=>o.y+=speed*dt);
      obstacles=obstacles.filter(o=>o.y<H+100);
      if(obstacles.some(o=>Math.abs(car.x-o.x)<34&&Math.abs(car.y-o.y)<58))finish("RACE OVER","Distance score: "+Math.floor(score));
    },
    draw(){
      rect(0,0,W,H,"#111");rect(245,0,410,H,"#242326");
      rect(245,0,5,H,palettes.red);rect(650,0,5,H,palettes.red);
      for(let y=-70;y<H;y+=70)for(const x of [380,515])rect(x,y+roadOffset,5,35,"#aaa8");
      for(const x of laneX)rect(x-19,car.y,38,65,"#ff2945");
      obstacles.forEach(o=>{rect(o.x-o.w/2,o.y,o.w,o.h,"#e3dce0");rect(o.x-10,o.y+8,20,12,"#333")});
      text("NEXUS RUSH",24,32,18,palettes.red);text("DISTANCE "+Math.floor(score),W-24,32,17,"#fff","right");
      if(this.over)panelMessage(this.result);
    }
  };
}

/* 04 - LAST ZONE: collect energy and avoid roaming rivals */
function makeZone(){
  const p=player(450,260,18);p.speed=205;
  let orbs=Array.from({length:6},()=>({x:rand(90,810),y:rand(90,430),got:false}));
  let rivals=Array.from({length:4},()=>({x:rand(100,800),y:rand(100,430),vx:rand(-75,75),vy:rand(-75,75)}));
  let score=0,zone=225,elapsed=0;
  return {
    over:false,
    update(dt){
      if(this.over)return;
      if(down("ArrowLeft","a","A"))p.x-=p.speed*dt;
      if(down("ArrowRight","d","D"))p.x+=p.speed*dt;
      if(down("ArrowUp","w","W"))p.y-=p.speed*dt;
      if(down("ArrowDown","s","S"))p.y+=p.speed*dt;
      p.x=clamp(p.x,25,875);p.y=clamp(p.y,45,495);
      elapsed+=dt;zone=Math.max(75,225-elapsed*2.2);
      orbs.forEach(o=>{if(!o.got&&Math.hypot(p.x-o.x,p.y-o.y)<23){o.got=true;score+=1}});
      rivals.forEach(r=>{
        r.x+=r.vx*dt;r.y+=r.vy*dt;
        if(r.x<30||r.x>870)r.vx*=-1;
        if(r.y<50||r.y>490)r.vy*=-1;
        if(Math.hypot(p.x-r.x,p.y-r.y)<23)finish("ELIMINATED","Energy collected: "+score);
      });
      if(Math.hypot(p.x-W/2,p.y-H/2)>zone)finish("OUTSIDE SAFE ZONE","Energy collected: "+score);
      if(score===6)finish("ARENA MASTER!","You collected every energy orb.");
    },
    draw(){
      background("LAST ZONE","ARENA SURVIVAL");
      ctx.strokeStyle=palettes.red;ctx.lineWidth=3;ctx.beginPath();ctx.arc(W/2,H/2,zone,0,Math.PI*2);ctx.stroke();
      orbs.forEach(o=>{if(!o.got){circle(o.x,o.y,8,palettes.gold);circle(o.x,o.y,3,"#fff")}});
      rivals.forEach(r=>{circle(r.x,r.y,13,"#b64a5c");circle(r.x-4,r.y-3,3,"#fff")});
      circle(p.x,p.y,12,palettes.green);
      text("ENERGY "+score+"/6",W-24,62,16,palettes.gold,"right");
      if(this.over)panelMessage(this.result);
    }
  };
}

/* 05 - LOST WORLD: explore and find eight crystals */
function makeWorld(){
  const p=player(450,260,19);p.speed=190;
  const crystals=Array.from({length:8},()=>({x:rand(65,835),y:rand(75,455),got:false}));
  const trees=Array.from({length:25},()=>({x:rand(35,865),y:rand(45,485),r:rand(9,17)}));
  return {
    over:false,
    update(dt){
      if(this.over)return;
      if(down("ArrowLeft","a","A"))p.x-=p.speed*dt;
      if(down("ArrowRight","d","D"))p.x+=p.speed*dt;
      if(down("ArrowUp","w","W"))p.y-=p.speed*dt;
      if(down("ArrowDown","s","S"))p.y+=p.speed*dt;
      p.x=clamp(p.x,20,880);p.y=clamp(p.y,45,500);
      crystals.forEach(c=>{if(!c.got&&Math.hypot(p.x-c.x,p.y-c.y)<23)c.got=true});
      if(crystals.every(c=>c.got))finish("ISLAND DISCOVERED!","You found all 8 ancient crystals.");
    },
    draw(){
      rect(0,0,W,H,"#14251b");
      for(let x=0;x<W;x+=45)rect(x,0,1,H,"#ffffff08");
      for(let y=0;y<H;y+=45)rect(0,y,W,1,"#ffffff08");
      trees.forEach(t=>{circle(t.x,t.y,t.r,"#244b31");circle(t.x-3,t.y-4,t.r*.45,"#386640")});
      crystals.forEach(c=>{if(!c.got){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.PI/4);rect(-7,-7,14,14,palettes.blue);ctx.restore()}});
      circle(p.x,p.y,11,palettes.pale);circle(p.x+3,p.y-3,3,palettes.red);
      text("LOST WORLD",24,32,18,palettes.gold);
      text("CRYSTALS "+crystals.filter(c=>c.got).length+"/8",W-24,32,16,palettes.blue,"right");
      if(this.over)panelMessage(this.result);
    }
  };
}

document.querySelectorAll(".launch-btn").forEach(b=>b.addEventListener("click",()=>openGame(b.dataset.game)));
document.getElementById("closeGame").addEventListener("click",closeGame);
let activeId="shadow";
const originalCreateGame=createGame;
function currentId(){return activeId}
function launch(id){activeId=id;originalCreateGame(id)}
document.querySelectorAll(".launch-btn").forEach(b=>{
  b.onclick=()=>launch(b.dataset.game);
});
document.getElementById("restartGame").addEventListener("click",()=>launch(activeId));
  const gameOrder = ["shadow", "horror", "racing", "zone", "world"];

document.getElementById("nextGame").addEventListener("click", () => {
  const currentIndex = gameOrder.indexOf(activeId);
  const nextIndex = (currentIndex + 1) % gameOrder.length;
  launch(gameOrder[nextIndex]);
});
document.getElementById("gameSearch").addEventListener("input",e=>{
  const q=e.target.value.toLowerCase().trim();let count=0;
  document.querySelectorAll(".game-card").forEach(card=>{
    const show=card.dataset.search.includes(q);card.classList.toggle("hidden",!show);if(show)count++;
  });
  document.getElementById("emptyState").classList.toggle("hidden",count!==0);
});
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("nav").classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("nav").classList.remove("open")));
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!modal.classList.contains("hidden"))closeGame();
  keyDown(e);
});
document.addEventListener("keyup",keyUp);
bindTouch();
})();
