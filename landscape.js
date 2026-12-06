(() => {
'use strict';
const canvas = document.getElementById('landscape');
const button = document.getElementById('motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const ctx = canvas.getContext('2d');
if (!ctx) { button.hidden = true; return; }
let w=0,h=0,dpr=1,frame=0,paused=preference.matches,last=0,t=0,particles=[],trails=[],pointer={x:0,y:0},target={x:0,y:0};
const palette=['#69c9bc','#8468c9','#b6a0eb','#e8b86d','#e88d62'];

const scenes=['plant','math','mars','academic'];
const weights={plant:0,math:0,mars:0,academic:0};
let branches=[];
function buildBranches(){
 branches=[];let seed=1927;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 function grow(x,y,len,a,depth,side){if(depth<0||len<.012)return;const nx=x+Math.cos(a)*len,ny=y+Math.sin(a)*len;branches.push({x,y,nx,ny,depth,side});grow(nx,ny,len*(.67+rand()*.12),a+(rand()-.5)*.40,depth-1,side);if(depth>0){grow(nx,ny,len*(.49+rand()*.19),a+(.4+rand()*.55)*(rand()<.5?-1:1),depth-1,side);if(rand()<.35)grow(nx,ny,len*.54,a-.68,depth-1,side);}}
 grow(.93,1.1,.26,-1.75,7,0);grow(.07,1.1,.20,-1.35,6,1);grow(1.04,.35,.18,2.8,5,0);
}
const sceneSections = [...document.querySelectorAll('[data-scene]')];
const pageScene = document.querySelector('main[data-scene]')?.dataset.scene;

function updateScene(dt) {
 const center = innerHeight*.48;
 let active = pageScene;
 if (!active) {
  // Carry the latest subject through the whitespace and into its next transition.
  for (const section of sceneSections) {
   if (section.getBoundingClientRect().top > center) break;
   active = section.dataset.scene;
  }
 }
 const blend = dt ? 1 - Math.exp(-dt*1.9) : 1;
 for (const kind of scenes) {
  const goal = Number(kind === active);
  weights[kind] += (goal - weights[kind])*blend;
 }
}

function botanical(a){if(a<.005)return;ctx.save();ctx.lineCap='round';for(const b of branches){const sway=Math.sin(t*.35+b.y*5)*.007;const x=b.x*w,y=b.y*h,nx=(b.nx+sway)*w,ny=b.ny*h;ctx.strokeStyle=b.side?'#8468c9':'#69c9bc';ctx.globalAlpha=a*(.05+b.depth*.012);ctx.lineWidth=.65+b.depth*.12;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+nx)/2+Math.sin(b.depth)*7,(y+ny)/2,nx,ny);ctx.stroke();const q=(t*.18+b.x*7+b.y*3)%1;ctx.fillStyle='#e8b86d';ctx.globalAlpha=a*.25;ctx.beginPath();ctx.arc(x+(nx-x)*q,y+(ny-y)*q,.8,0,Math.PI*2);ctx.fill();}ctx.restore();}
function academic(a){if(a<.005)return;ctx.save();const scale=Math.min(w,h);for(let k=0;k<7;k++){ctx.beginPath();for(let j=0;j<=110;j++){const u=j/110*2*Math.PI,r=scale*(.13+k*.035),x=w*.88+r*Math.cos(u+t*.025)*(1+.10*Math.sin(3*u+k)),y=h*.57+r*.66*Math.sin(u+t*.025);j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.strokeStyle=k%2?'#e8b86d':'#b6a0eb';ctx.globalAlpha=a*.085;ctx.lineWidth=.7;ctx.stroke();const v=t*.12+k*1.2;ctx.globalAlpha=a*.40;ctx.fillStyle='#e8b86d';ctx.beginPath();ctx.arc(w*.88+scale*(.13+k*.035)*Math.cos(v)*(1+.10*Math.sin(3*v+k)),h*.57+scale*(.13+k*.035)*.66*Math.sin(v),1.4,0,Math.PI*2);ctx.fill();}ctx.restore();}
function geometry(a){if(a<.005)return;ctx.save();ctx.globalAlpha=a*.12;ctx.strokeStyle='#b6a0eb';ctx.lineWidth=.7;const r=Math.min(w,h)*.24;for(let k=0;k<12;k++){ctx.beginPath();for(let j=0;j<=100;j++){const u=j/100*2*Math.PI,v=k*.18+t*.035,x=w*.85+r*(Math.cos(u)+.18*Math.cos(3*u+v)),y=h*.45+r*.75*Math.sin(u+v);j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}ctx.restore();}
function planetary(a){if(a<.005)return;ctx.save();for(let i=0;i<55;i++){const x=((i*73.43)%101)/101*w,y=((i*39.17)%103)/103*h;ctx.globalAlpha=a*(.16+.35*(.5+.5*Math.sin(t*.8+i*1.7)));ctx.fillStyle=i%11===0?'#e8b86d':'#d2d9ee';ctx.beginPath();ctx.arc(x,y,i%7===0?1.3:.65,0,Math.PI*2);ctx.fill();}ctx.restore();}
buildBranches();

function seedParticle(){return {x:Math.random()*w,y:Math.random()*h,age:Math.random()*140,life:90+Math.random()*180,speed:0.35+Math.random()*0.65,c:Math.random()<.09?3:Math.floor(Math.random()*3),history:[]};}
function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.75);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);particles=Array.from({length:w<700?65:150},seedParticle);trails=[];draw(0);}
function glow(x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
function project(u,v,fade){const X=u*0.49*w,Y=v*.30*h;const z=Math.sin(u*2.8+v*2.1+t*.32)*.07*h+Math.cos(v*3.4-u*.8-t*.19)*.035*h;return [w*.72+X+Y*.55+pointer.x*12,h*.61+Y*.55-X*.16-z+pointer.y*10];}
function mesh(fade){if(fade<=.01)return;ctx.save();ctx.lineWidth=.7;const g=ctx.createLinearGradient(w*.15,h*.2,w,h*.9);g.addColorStop(0,'rgba(105,201,188,0)');g.addColorStop(.45,'rgba(105,201,188,'+.38*fade+')');g.addColorStop(.78,'rgba(132,104,201,'+.48*fade+')');g.addColorStop(1,'rgba(232,184,109,'+.35*fade+')');ctx.strokeStyle=g;for(let a=0;a<29;a++){const v=-1.4+a*.1;ctx.beginPath();for(let j=0;j<=80;j++){const p=project(-1.4+j*2.8/80,v,fade);j?ctx.lineTo(...p):ctx.moveTo(...p);}ctx.stroke();}for(let a=0;a<31;a++){const u=-1.4+a*2.8/30;ctx.beginPath();for(let j=0;j<=48;j++){const p=project(u,-1.4+j*2.8/48,fade);j?ctx.lineTo(...p):ctx.moveTo(...p);}ctx.stroke();}ctx.restore();}
function draw(dt){updateScene(dt);ctx.fillStyle='#090d1e';ctx.fillRect(0,0,w,h);glow(w*.82,h*.18,Math.max(w,h)*.64,'rgba(82,54,153,.26)');glow(w*.10,h*.86,Math.max(w,h)*.56,'rgba(21,102,115,.17)');glow(w*.95,h*.85,Math.max(w,h)*.30,'rgba(139,72,39,.09)');const fade=Math.max(0,1-scrollY/(h*1.1));mesh(fade);botanical(weights.plant);geometry(weights.math);planetary(weights.mars);academic(weights.academic);for(let i=0;i<particles.length;i++){let p=particles[i];if(dt){const a=1.9*Math.sin(p.x*.003+t*.11)+1.25*Math.cos(p.y*.005-t*.09);p.history.push([p.x,p.y]);if(p.history.length>16)p.history.shift();p.x+=Math.cos(a)*p.speed*dt*42;p.y+=Math.sin(a)*p.speed*dt*42;p.age+=dt*30;if(p.age>p.life||p.x<-20||p.y<-20||p.x>w+20||p.y>h+20){particles[i]=seedParticle();continue;}}ctx.strokeStyle=palette[p.c];ctx.globalAlpha=.16*(1-.5*weights.plant);ctx.lineWidth=.65;ctx.beginPath();for(let j=0;j<p.history.length;j++){j?ctx.lineTo(...p.history[j]):ctx.moveTo(...p.history[j]);}ctx.lineTo(p.x,p.y);ctx.stroke();ctx.globalAlpha=.35;ctx.fillStyle=palette[p.c];ctx.beginPath();ctx.arc(p.x,p.y,p.c===3?1.3:.8,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;if(dt&&Math.random()<dt*(.10+.24*weights.mars)){trails.push({x:w*(.35+Math.random()*.65),y:Math.random()*h*.65,age:0});}for(let i=trails.length-1;i>=0;i--){const p=trails[i];p.age+=dt;if(p.age>2.4){trails.splice(i,1);continue;}const x=p.x-p.age*110,y=p.y+p.age*48;const g=ctx.createLinearGradient(x+75,y-32,x,y);g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(232,184,109,'+Math.sin(p.age/2.4*Math.PI)*.8+')');ctx.strokeStyle=g;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+75,y-32);ctx.quadraticCurveTo(x+30,y-8,x,y);ctx.stroke();}ctx.globalAlpha=1;}
function loop(now){if(paused||document.hidden){frame=0;return;}const dt=last?Math.min((now-last)/1000,.04):0;last=now;t+=dt;pointer.x+=(target.x-pointer.x)*.025;pointer.y+=(target.y-pointer.y)*.025;draw(dt);frame=requestAnimationFrame(loop);}
function start(){if(!frame&&!paused&&!document.hidden){last=0;frame=requestAnimationFrame(loop);}}
function sync(){button.textContent=paused?'Resume motion':'Pause motion';button.setAttribute('aria-pressed',String(paused));if(paused){cancelAnimationFrame(frame);frame=0;draw(0);}else start();}
button.addEventListener('click',()=>{paused=!paused;sync();});preference.addEventListener('change',e=>{paused=e.matches;sync();});addEventListener('pointermove',e=>{target.x=e.clientX/w-.5;target.y=e.clientY/h-.5;},{passive:true});addEventListener('resize',resize,{passive:true});addEventListener('scroll',()=>{if(paused)draw(0);},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else start();});
const ns='http://www.w3.org/2000/svg';
function path(group,d,width,opacity){if(!group)return;const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('stroke-width',width);p.setAttribute('opacity',opacity);group.append(p);}
const curves=document.getElementById('curves'),contours=document.getElementById('contours');
if(curves)for(let i=0;i<22;i++){let d='';for(let j=0;j<=240;j++){const a=j/240*2*Math.PI,r=95+24*Math.cos(3*a+i*.16),x=250+r*Math.cos(a)+35*Math.cos(2*a+i*.13),y=175+(r*.72)*Math.sin(a)+30*Math.sin(2*a+i*.18);d+=(j?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)+' ';}path(curves,d+'Z',.9,.3+i*.025);}
if(contours)for(let k=0;k<4;k++){const cx=[145,310,385,215][k],cy=[120,90,245,250][k];for(let i=0;i<9;i++){let d='';for(let j=0;j<=100;j++){const a=j/100*2*Math.PI,r=8+i*7+2.5*Math.sin(a*5+k)+1.5*Math.cos(a*3+i*.3);d+=(j?'L':'M')+(cx+r*Math.cos(a)).toFixed(2)+' '+(cy+r*.74*Math.sin(a)).toFixed(2)+' ';}path(contours,d+'Z',.8,.22+i*.045);}}
resize();sync();
})();