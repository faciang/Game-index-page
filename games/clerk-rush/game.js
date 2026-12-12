'use strict';
const $=v=>document.querySelector(v), cv=$('canvas'), g=cv.getContext('2d',{alpha:false}), img={}, PI=Math.PI;
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a)),rand=(a,b)=>a+Math.random()*(b-a), ease=t=>t*t*(3-2*t), approach=(v,target,rate)=>v+clamp(target-v,-rate,rate);
let W,H,U,mobile,portrait,ratio,loaded=false;
const fit=()=>{
 const r=cv.getBoundingClientRect();ratio=r.width/r.height;portrait=ratio<1.04;mobile=matchMedia('(pointer:coarse)').matches||r.width<960;
 H=720;W=ratio*H;U=portrait?clamp(W/530,.68,1):clamp(920/r.width,1,1.32);
 const k=Math.min(1.6,devicePixelRatio*r.height/H,1600/Math.max(W,H),Math.sqrt(1228800/(W*H)));
 cv.width=Math.round(W*k);cv.height=Math.round(H*k);g.setTransform(cv.width/W,0,0,cv.height/H,0,0);g.imageSmoothingQuality='low';
};fit();window.addEventListener('resize',fit);
let ac,output,noise,muted=false,beat=0,next=0;
function audioInit(){
 try{
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();output=ac.createGain();output.connect(ac.destination);output.gain.value=muted?0:.55;noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let b=noise.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=rand(-1,1)}
 if(ac.state==='suspended')ac.resume()
 }catch{}
}
function tone(hz,end,d=.15,vol=.2,kind='sine',delay=0){
 if(!ac||muted)return;
 const s=kind==='noise'?ac.createBufferSource():ac.createOscillator(),a=ac.createGain(),t=ac.currentTime+delay;
 if(kind==='noise'){s.buffer=noise;let f=ac.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+d);s.connect(f);f.connect(a)}
 else {s.type=kind;s.frequency.setValueAtTime(hz,t);s.frequency.exponentialRampToValueAtTime(end,t+d);s.connect(a)}
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(vol,t+.006);a.gain.exponentialRampToValueAtTime(.0001,t+d);a.connect(output);s.start(t);s.stop(t+d+.02);
}
function hitSound(strong=false){tone(168,35,.22,strong?.8:.55);tone(2200,180,.14,.82,'noise');tone(520,61,.1,.25,'triangle');if(strong)tone(750,90,.5,.66,'noise',.06)}
function ring(){tone(988,988,.42,.15);tone(740,740,.65,.18,'sine',.19)}
function track(dt){
 if(!ac||muted||['ready','win','lose'].includes(mode))return;
 next-=dt;if(next>0)return;next+=mode==='chase'||mode==='boss'?.118:.137;
 let n=beat++%32,f=[55,55,65.41,49][n>>3];
 if([0,3,6].includes(n%8)){tone(138,34,.19,.38);tone(f,f,.27,.19,'triangle')}
 if(n%8===4){tone(1600,500,.18,.24,'noise');tone(190,65,.13,.14)}
 if(n%2===0)tone(8900,4200,.065,.075,'noise');
 if([0,6,10,14,18,22,24,27,30].includes(n))tone(f*(n%3===0?4:6),f*(n%3===0?4:6),.19,.04,'triangle');
}
function sound(){muted=!muted;audioInit();if(output)output.gain.value=muted?0:.55;$('#wave').setAttribute('d',muted?'M15 9l6 6m0-6-6 6':'M15 8q4 4 0 8M18 5q7 7 0 14');if(!muted)ring()}
$('#sound').onclick=sound;const main=$('main');
if(!main.requestFullscreen)$('#full').style.display='none';
$('#full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():main.requestFullscreen()).catch(()=>{})};
let mode,paused=false,t,elapsed,age,hp,energy,score,kills,combo,best,comboTime,stars,dir,step,walk,atk,move,holdTime,hitstop,dodge,guard,ult,shake,hurt,flash,hero,foes,papers,messages,warnings,stage,cam,threat,attackIndex,pending,transition,run,runProgress,lastStep,burst,card,original,clearTimer;
let holds=new Set(),pointers=new Map(),keys=new Set(),drag=0,buttons=[];
const labels=['插隊大叔','拍桌大嬸','直播鬧場王','百頁書狀王'];
const lines=['我只問一句啦！','叫法官出來！','各位網友你們看！','這一疊只是目錄！'];
function spawn(id,x,z,life,first=false){
 let e={id,x,z,life,max:life,hit:0,down:0,wind:0,cool:first?1:rand(.5,1.3),phase:rand(0,6),talk:1.55,charge:0,side:Math.sign(x)||1,offset:0};
 foes.push(e);return e
}
function inputsOff(){holds.clear();keys.clear();pointers.clear();drag=0;pending=0}
let demo=false,lead=0,looping=false;
function syncControls(){
 main.classList.toggle('showing',demo);
 main.classList.toggle('stopped',paused);
 $('#demo').hidden=demo||paused||mode!=='ready';
 $('#stop').hidden=!demo||!paused;
 $('#pause').hidden=demo;
}
function beginDemo(replay=false){
 demo=true;looping=replay;lead=replay?2:5;
 reset();beat=next=0;sparks=[];buttons=[];
 if(!replay){audioInit();cv.focus({preventScroll:true})}
}
function leaveDemo(){
 demo=false;lead=0;looping=false;reset();sparks=[];buttons=[];cv.focus({preventScroll:true})
}
$('#demo').onclick=()=>beginDemo();
$('#resume').onclick=()=>{pause();cv.focus({preventScroll:true})};
$('#again').onclick=()=>beginDemo();
$('#leave').onclick=leaveDemo;
// Feed the existing move, combo and skill handlers, keeping ordinary hit checks.
function playDemo(dt){
 if(mode==='ready'){
  lead-=dt;
  if(lead<=0)start();
  return
 }
 if(mode==='win'||mode==='lose'){
  if(age>=4.5)beginDemo(true);
  return
 }
 if(mode==='chase'){
  if(guard<=0&&warnings.some(w=>!w.done&&w.time<.39))dodgeTo(threat%2?-1:1);
  return
 }
 if(!combat())return;
 const e=target();
 if(!e||ult>0)return;
 if(mode==='boss'&&e.wind>0){
  if(e.wind<.38&&guard<=0)dodgeTo(0);
  return
 }
 if(dodge>0||atk>0||age<.36)return;
 const finishWave=stage===2&&kills===4&&e.z<1.85;
 const finishBoss=mode==='boss'&&e.life<=5&&e.z<1.7;
 if(energy===100&&(finishWave||finishBoss)){special();return}
 if(e.z<1.85)attack();
}
function demoOverlay(){
 if(mode==='ready'){
  if(lead>2){
   rect(0,0,W,H,'#090b0d91');
   text('自動展示',W/2,223,30*U,'#ffdb8f');
   text(String(Math.ceil(lead-2)),W/2,333,100*U);
   text('點一下畫面可暫停或退出',W/2,442,Math.min(W/15,21*U));
  }else if(looping&&lead>1.55)rect(0,0,W,H,'rgba(0,0,0,'+clamp((lead-1.55)/.45,0,1)+')')
 }
 if((mode==='win'||mode==='lose')&&age>4)rect(0,0,W,H,'rgba(0,0,0,'+clamp((age-4)*2,0,1)+')')
}
function reset(){
 mode='ready';paused=false;t=elapsed=age=energy=score=kills=combo=best=comboTime=stars=step=walk=atk=move=holdTime=hitstop=dodge=guard=ult=shake=hurt=flash=stage=cam=threat=attackIndex=transition=run=runProgress=burst=clearTimer=0;
 hp=100;dir=1;hero=0;foes=[];papers=[];messages=[];warnings=[];lastStep=0;card='';inputsOff();spawn(0,.34,1.18,3,true);updatePause()
}
const go=m=>{age=0;mode=m};
function start(){audioInit();go('jump');syncControls();ring();tone(380,1250,.62,.29,'noise');transition=.8}
function updatePause(){syncControls();$('#pause path').setAttribute('d',paused?'M6 3l14 9-14 9z':'M5 4h5v16H5zm9 0h5v16h-5z')}
function pause(){if(!loaded)return;if(!demo&&(mode==='win'||mode==='lose'))return;paused=!paused;inputsOff();updatePause();if(!paused)audioInit()}
$('#pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&(demo||mode!=='ready'))pause()});
window.addEventListener('blur',inputsOff);
function msg(str,x,y,color='#ffda78',size=31,life=.87){messages.push({str,x:x/W,y,color,size,life,max:life})}
function notice(str,d=1.85){card=str;burst=d}
function confetti(x,y,n=6,force=1){
 for(let i=0;i<n;i++)papers.push({x,y,vx:rand(-345,345)*force,vy:rand(-460,-75)*force,r:rand(-3,3),spin:rand(-8,8),size:rand(25,56),life:rand(.85,1.6),hue:Math.random()})
}
const combat=()=>mode==='fight'||mode==='boss';
function target(){return foes.filter(e=>!e.down).sort((a,b)=>(a.z+Math.abs(a.x-hero)*.6)-(b.z+Math.abs(b.x-hero)*.6))[0]}
function dodgeTo(side){
 if(!combat()&&mode!=='chase'||dodge>.04||ult>.35)return;
 dodge=.44;guard=.52;move=side||((target()?.x||0)>hero?-1:1);if(mode!=='chase'&&Math.abs(hero+move*.86)>1.48)move=-move;
 tone(320,2200,.2,.32,'noise');atk=0;pending=0
}
function attack(){
 if(!combat()||atk>0||dodge>.18||ult>.1||!target()||target().z>2.65)return;
 let e=target();if(e&&e.z<2.7){dir=e.x>=hero?1:-1;if(Math.abs(hero-e.x)<.24)dir=hero>1?-1:1}
 attackIndex=combo%3;atk=.355;pending=0;holdTime=1;tone(470,1800,.166,.23,'noise')
}
function bash(e,damage,heavy){
 let pt=project(e);e.life-=damage;e.hit=.27;e.wind=0;if(e.id!==3)e.cool=Math.max(e.cool,.45);
 e.z+=heavy?.49:.14;combo++;comboTime=1.75;best=Math.max(best,combo);score+=50;
 energy=Math.min(100,energy+(ult>0?0:10));shake=heavy?12:5;flash=heavy?.13:.065;hitstop=heavy?.078:.038;
 hitSound(heavy);confetti(pt.x,pt.y+pt.h*.23,heavy?9:3);impact(pt.x,pt.y+pt.h*.20);
 if(e.life<=0){
 e.down=.001;kills++;stars=Math.min(5,kills);let pts=[200,300,350,1000][e.id];score+=pts;
 if(ult<=0||e.id===3)msg(['請回隊尾','拍桌無效','直播中斷','全數退回'][e.id]+'  +'+pts,clamp(pt.x,.27*W,.73*W),245,'#ffe198',33,1.2);confetti(pt.x,pt.y+pt.h*.17,13,1.4);if(e.id===3)hitstop=.22
 }
}
let sparks=[];
function impact(x,y){for(let i=0;i<12;i++){let a=rand(0,6.28),v=rand(190,620);sparks.push({x,y,u:Math.cos(a)*v,v:Math.sin(a)*v,life:.15})}}
function contact(){
 let e=target();if(!e||e.z>2.24||Math.abs(e.x-hero)>1.38)return;
 if(e.id===3&&e.charge>0&&e.wind>0){tone(195,63,.14,.3,'triangle');if(!messages.some(m=>m.str==='快閃！'))msg('快閃！',W*.5,286,'#ffab76',27,.5);return}
 bash(e,1,attackIndex===2||e.life===1);
}
function special(){
 if(!combat()||energy<100||ult>0||!target())return;
 ult=.97;guard=1.3;energy=0;atk=0;dodge=0;flash=.21;shake=15;notice('異議駁回！',1.12);
 tone(85,450,.55,.55,'triangle');tone(140,1300,.82,.5,'noise');for(let e of foes)if(!e.down){e.charge=0;bash(e,5,true)}confetti(W*.5,400,24,1.65)
}
function damage(n){
 if(guard>0||ult>0)return false;
 hp=Math.max(0,hp-n);hurt=.42;shake=15;guard=.79;combo=0;atk=0;energy=Math.min(100,energy+15);tone(146,33,.38,.5,'triangle');tone(460,90,.3,.48,'noise');msg('−'+n,W*.38,345,'#ff8b78',36,.66);
 if(!hp)finish(false);return true
}
function finish(win){
 go(win?'win':'lose');inputsOff();if(win)score+=hp*10;
 let notes=win?[330,415,494,659,988]:[294,233,196,147];notes.forEach((f,i)=>tone(f,f,.62,.25,'triangle',i*.14));
 if(!demo)try{localStorage.clerkBest=Math.max(+localStorage.clerkBest||0,score)}catch{}
}
function nextWave(){
 stage++;clearTimer=0;hero=clamp(hero,-1,1);
 if(stage===1){spawn(1,-1.1,4.3,4);spawn(2,1.38,7.25,3);notice('「'+lines[1]+'」')}
 if(stage===2){spawn(2,-1.45,5.4,3);spawn(0,1.1,4,4);spawn(1,.05,8.3,4);notice('「'+lines[2]+'」',1.55)}
 if(stage===3){go('pursuit');hp=Math.min(100,hp+20);ring();atk=0;foes=[];spawn(3,0,6,16);notice('「'+lines[3]+'」',2.2)}
}
function tickFight(dt,ax){
 let e=target(),old=atk;
 atk=Math.max(0,atk-dt);if(old>.23&&atk<=.23)contact();
 if(!e){clearTimer+=dt;if(clearTimer>1.16){if(mode==='boss'){go('outro');ring()}else nextWave()}return}
 if((holds.size||pending>0)&&!atk)attack();
 if(!ax&&dodge<=0&&e.z<3){
 let desired=e.x-(e.x<-1.14?-1:1)*.48;
 hero=approach(hero,desired,dt*(atk?3.7:1.35));
 }
 if(!atk)dir=e.x>=hero?1:-1;
 for(let b of foes){
 if(b.down)continue;
 const boss=b.id===3,dif=hero-b.x;
 b.hit=Math.max(0,b.hit-dt);b.cool-=dt;b.talk-=dt;
 if(ult>.18)continue;if(boss&&b.cool<=0&&b.wind<=0&&b.z<2.6){b.hit=0;b.wind=.98;b.charge=1;tone(350,610,.18,.11,'square')}if(b.hit>0)continue;
 if(b.wind>0){
 b.wind-=dt;
 if(b.wind<=0){
 b.wind=0;
 if(guard>0||Math.abs(dif)>(boss?1.05:.88)){
 if(dodge>0||guard>0){score+=100;energy=Math.min(100,energy+18);msg('閃避  +100',W*.48,340,'#b1fff0',28,.7)}
 }else{damage(boss?19:b.id===2?9:13);if(mode==='lose')return}
 if(boss||b.id===2)confetti(project(b).x,315,11);
 b.charge=0;b.cool=boss?1.28:1.7;b.z+=.48
 }
 }else{
 const goalZ=b===e?.63:1.18;
 b.z=approach(b.z,goalZ,dt*(boss?2.5:b===e?1.94:1.35));
 let dest=clamp(hero+(b===e?(dir>0?.48:-.48):b.side*.9),-1.62,1.62);
 if(b.z>1.22||Math.abs(dif)>.71)b.x=approach(b.x,dest,dt*(boss?1.92:1.12));
 if(b.z<1.65&&b.cool<0&&Math.abs(dif)<1){
 b.wind=boss?.93:.81;b.charge=boss?1:0;tone(350,610,.18,.11,'square')
 }
 }
 }
}
function tickRun(dt,ax){
 run+=dt;runProgress=clamp(run/13,0,1);let e=foes[0];e.x=.7*Math.sin(run*1.13);e.z=7.5-5.7*runProgress;
 if(!ax&&dodge<=0)hero=approach(hero,0,dt*.67);
 if(threat<5&&run>1.05+threat*2.28){
 let x=hero;warnings.push({x,time:1.08});threat++;tone(610,360,.28,.11,'square');
 }
 for(let w of warnings){w.time-=dt;if(w.time<=0&&!w.done){
 w.done=true;confetti(W*.5+(w.x-hero)*150,400,12);
 if(Math.abs(hero-w.x)<.63&&guard<=0){damage(14);if(mode==='lose')return}
 else{msg('完美閃避  +150',W*.5,250,'#9fffee',30,.81);score+=150;energy=Math.min(100,energy+10);tone(780,1150,.17,.19)}
 }}
 warnings=warnings.filter(w=>!w.done);
 if(run>=13){go('boss');clearTimer=0;foes=[];spawn(3,.35,2,16,true);if(!demo)notice('紅色警示時，閃開書狀！');hitSound(true);shake=8}
}
function update(dt){
 if(paused)return;t+=dt;
 if(hitstop>0){hitstop-=dt;return}
 age+=dt;shake=Math.max(0,shake-dt*39);hurt-=dt;flash-=dt;guard-=dt;dodge=Math.max(0,dodge-dt);ult=Math.max(0,ult-dt);comboTime-=dt;if(comboTime<=0)combo=0;
 burst-=dt;holdTime-=dt;pending-=dt;transition-=dt;
 for(let e of foes)if(e.down)e.down+=dt;
 foes=foes.filter(e=>e.down<.96);
 for(let p of papers){p.life-=dt;p.r+=p.spin*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-.87*dt);p.vy+=dt*625}
 papers=papers.filter(p=>p.life>0&&p.y<810);messages=messages.filter(m=>(m.life-=dt)>0);sparks=sparks.filter(p=>(p.life-=dt)>0);
 if(demo)playDemo(dt);
 if(mode==='ready'||mode==='lose'||mode==='win')return;
 elapsed+=dt;track(dt);
 let ax=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0)||drag;
 if(mode==='jump'){
 if(age>.81){go('fight');shake=9;hitSound();if(!demo)notice(mobile?'按住畫面連擊，左右滑動閃避':'按住滑鼠或 J 連擊，空白鍵閃避',2.8)}
 }else if(mode==='pursuit'){
 hero=approach(hero,0,dt*1.8);
 if(age>2.55){go('chase');if(!demo)notice(mobile?'左右滑動，閃開飛來的書狀':'按 A、D 或左右方向鍵閃開書狀',2.4)}
 }else if(mode==='outro'){
 if(age>1.65)finish(true);
 }else{
 hero=clamp(hero+dt*(dodge>0?move*3.28:ax*2.83),-1.52,1.52);
 if(combat())tickFight(dt,ax);else if(mode==='chase')tickRun(dt,ax);
 }
 let running=mode==='chase'||mode==='pursuit'||(combat()&&(Math.abs(ax)>.1||target()?.z>2.35)&&!atk);
 walk=approach(walk,running?1:0,dt*8);
 if(walk>.1){step+=dt*(mode==='chase'?15:12);if(Math.floor(step/PI)!==lastStep){lastStep=Math.floor(step/PI);tone(112,52,.11,.22);tone(1040,100,.1,.13,'noise')}}
 cam=approach(cam,hero,dt*4.6);
}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function fade(y,y2,start,end){let a=g.createLinearGradient(0,y,0,y2);a.addColorStop(0,start);a.addColorStop(1,end);rect(0,y,W,y2-y,a)}
function box(x,y,w,h,r,c,outline='',sw=1){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill();if(outline){g.strokeStyle=outline;g.lineWidth=sw;g.stroke()}}
function circle(x,y,r,c,b='',s=1){g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill();if(b){g.strokeStyle=b;g.lineWidth=s;g.stroke()}}
function text(str,x,y,sz,c='#fff',align='center',weight=700,stroke=0){
 g.save();g.font=weight+' '+sz+'px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';g.textAlign=align;g.textBaseline='middle';g.shadowColor='#000b';g.shadowBlur=1.4;g.shadowOffsetY=1.3;g.lineJoin='round';if(stroke){g.lineWidth=stroke;g.strokeStyle='#151414db';g.strokeText(str,x,y)}g.fillStyle=c;g.fillText(str,x,y);g.restore()
}
function poly(coords,col,stroke='',lw=1){g.beginPath();for(let i=0;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);g.closePath();g.fillStyle=col;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
const heroFrames=[[110,5,198,459,100],[514,5,215,457,110],[931,6,213,460,115],[1327,12,280,454,124],[45,480,318,455,162],[443,479,360,454,180],[848,482,403,456,210],[1309,480,338,458,102]];
const peopleFrames=[[137,0,232,478,111],[495,0,258,480,130],[914,0,250,478,124],[1288,0,304,479,147],[42,485,325,456,170],[454,482,316,457,157],[860,486,315,454,148],[1271,484,361,456,179]];
const crowdFrames=[[124,0,214,475,104],[520,0,200,475,105],[964,0,166,474,83],[1372,0,197,474,96],[57,478,336,463,173],[435,478,336,462,189],[827,478,445,463,220],[1365,475,198,466,100]];
function sprite(group,n,x,y,h,flip=1,angle=0,alpha=1,anchor=.55,width=1){
 const f=(group==='clerk'?heroFrames:group==='crowd'?crowdFrames:peopleFrames)[n],w=f[2]*h/f[3];
 g.save();g.translate(x,y+anchor*h);g.rotate(angle);g.scale(flip*width,1);g.globalAlpha*=alpha;g.drawImage(img[group],f[0],f[1],f[2],f[3],-f[4]*h/f[3],-anchor*h,w,h);g.restore()
}
function shadow(x,y,w,a=.42){
 g.save();g.translate(x,y);g.scale(w,w*.174);let grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba(24,14,10,'+a+')');grad.addColorStop(1,'#17100b00');circle(0,0,1,grad);g.restore()
}
function scene(){
 let jump=mode==='jump'?ease(Math.min(age/.81,1)):mode==='ready'?0:1;
 const hall2=['chase','boss','outro','win'].includes(mode)||mode==='lose'&&stage===3;
 let zoom=1.036+.13*jump+Math.abs(cam)*.115+(mode==='chase'?.56*runProgress:hall2?.57:.028*stage)+(mode==='pursuit'?.64*Math.pow(age/2.55,3):0);
 let h=Math.max(H,W/1.777)*zoom,w=h*1.777,sway=Math.sin(step)*walk;
 let left=(W-w)/2-clamp(cam*82,-(w-W)/2+6,(w-W)/2-6)+sway*3;
 let by=(720-h)*.448+Math.min((h-720)*.42,47*jump);
 if(!hall2&&ratio<=1.79)by=Math.max(by,54-0.095*h);if(hall2&&ratio<=1.79)by=Math.max(by,64-.156*h);
 g.drawImage(hall2?img.court:img.hall,left,Math.min(-7,by)+walk*4*Math.sin(step*2)+3*Math.sin(t*.83),w,h);
 rect(0,0,W,720,'#25314212');
 if(!hall2){
 for(let i=8;i>=0;i--){
 let z=1.1+i*1.24+Math.sin(i*27)*.17;
 let hh=(portrait?455:550)/(1+.19*z),x=W*.5+(-.93-.47*jump-.32*cam-.21*Math.sin(i*51))*hh*.59;
 if(i>3)x+=hh*.15;if(x < -hh*.3)continue;
 let y=302-hh*.225+Math.sin(t*2+i)*1.35;
 shadow(x,y+hh,hh*.27);sprite('crowd',[0,2,1,3,2,0,1,3,2][i],x,y,hh,i%2?1:-1,Math.sin(t+i)*.006)
 }
 }
 if(mode==='outro'||mode==='win')sprite('crowd',7,W*.83,208,544,1,0,mode==='win'?1:clamp(age*2,0,1));
}
function project(e){
 let ready=mode==='ready'||mode==='jump',j=mode==='jump'?ease(clamp(age/.81,0,1)):ready?0:1;
 let h=(portrait?459:606)/(1+.2*e.z)*(e.id===3?1.11:1);
 let dx=(e.x-cam)*h*.52;let x=W*.5+dx;
 if(ready)x=W*(portrait?.61:.551)*(1-j)+x*j;
 else if(mode==='chase'||mode==='pursuit')x=W*.58+(e.x-cam*.58)*h*.28;
 x=clamp(x,.13*W,.87*W);
 let yy=309-h*.243+(e.id===3?-17:0);
 if(mode==='chase'||mode==='pursuit')yy=303-h*.16;
 return {x,y:yy,h}
}
function person(e){
 let {x,y,h}=project(e),boss=e.id===3,flee=boss&&['chase','pursuit'].includes(mode),q=e.down;
 let walkBob=flee?Math.sin(step*1.21):Math.sin(t*9+e.phase);
 let walking=e.z>1.05&&combat()||flee,angle=walking?.023*walkBob:.007*Math.sin(t*2+e.phase);
 if(walking)x+=walkBob*h*.021;
 y+=walking?Math.abs(walkBob)*h*.025:1.8*Math.cos(t*2+e.phase);
 let hit=e.hit>0;
 if(hit){x+=Math.sin(e.hit*12)*dir*16;angle+=dir*.085}
 if(e.wind>0){let l=Math.pow(1-e.wind,4);h*=1+l*.21;y-=l*29;angle-=.045}
 if(q){
 let b=Math.min(1,q*1.76);x+=e.side*120*b;y+=h*(.12*b-.23*Math.sin(b*PI));angle+=e.side*b*1.48;h*=1-.28*b
 }
 shadow(x,y+h,h*.32,.53);
 if(y+h<690&&!q){
 g.save();g.translate(0,2*(y+h));g.scale(1,-1);sprite(flee?'crowd':'people',flee?4:e.id,x,y,h,1,angle,.085);g.restore()
 }
 let kind=flee?'crowd':boss&&e.wind>0?'crowd':'people';
 let frame=flee?4+(walkBob>0?1:0):boss&&e.wind>0?6:e.id+(hit||q?4:0);
 sprite(kind,frame,x,y,h,1,angle,q?clamp((.92-q)*3,0,1):1,.65);
 if(!q&&e.wind>0&&e!==target())text("！",x,y-17,35*U,"#ff5f43","center",900,4);if(!q&&e===target()&&!['outro','win'].includes(mode))tag(e,x,y-25*U);
}
function tag(e,x,y){
 const label=e.wind>0?'閃避！':labels[e.id],boss=e.id===3;
 let size=21*U,w=size*(label.length+1.38),h=36*U;
 x=clamp(x,w/2+6,W-w/2-6);y=Math.max(109*U,y);
 const c=e.wind>0?'#ff6549':boss?'#ffd078':'#fff8e8';
 box(x-w/2,y-h/2,w,h,8*U,e.wind>0?'#a91d10e8':'#101318eb',c,1.45*U);
 text(label,x,y-1,size,'#fff');
 poly([x-7*U,y+h/2,x+7*U,y+h/2,x,y+h/2+8*U],'#111419');
 if(combat()){rect(x-w*.46,y+h/2-4*U,w*.92,4*U,'#39251b');rect(x-w*.46,y+h/2-4*U,w*.92*e.life/e.max,4*U,e.wind>0?'#ff4c33':'#f6c968')}
}
function desk(){
 const j=mode==='ready'?0:mode==='jump'?clamp(age/.81,0,1):1;
 const k=Math.max(W/2172,portrait?.44:.653)*(1+.16*j),y=435+317*ease(j);
 g.drawImage(img.desk,(W-2172*k)*.5,y-303*Math.max(.69,k),2172*k,724*Math.max(.69,k))
}
function player(){
 let idle=mode==='ready',jump=mode==='jump',q=jump?clamp(age/.81,0,1):idle?0:1;
 let x=W*(portrait?.315:.383)+(hero-cam)*70+cam*24;
 let y=247+2*Math.sin(t*2.3),h=portrait?590:710,n=0,a=0,flip=1;
 const chasing=['pursuit','chase'].includes(mode);
 if(!idle){
 h-=(chasing?238:102)*q;if(portrait)h+=q*35;
 y+=q*(chasing?-9:-32);x+=chasing?(W*.055+cam*(portrait?46:95)):0;
 if(jump){
 n=q<.17?0:q<.57?1:2;y-=Math.sin(q*PI)*148;a=.19*Math.sin(q*PI);x+=Math.sin(q*PI)*43
 }else if(mode==='outro'||mode==='win'||mode==='lose'){n=0}
 else if(ult>.02){
 n=ult>.73?4:7;a=ult>.73?-.15:-.12;x+=51;y-=31*Math.sin(ult*3)
 }else if(dodge>.01){
 n=3;flip=-move;a=.34*move;x+=move*W*.112*Math.sin(dodge/.44*PI);y+=57*Math.sin(dodge/.44*PI)
 }else if(atk>0){
 const p=1-atk/.355;flip=dir;
 n=p<.23?4:p<.79?[5,6,7][attackIndex]:3;
 x+=dir*(14+48*Math.sin(p*PI));a=dir*(p<.23?-.115:.038);y+=17*Math.sin(p*PI);if(n===6)y-=15
 }else if(walk>.4){n=Math.floor(step/PI)%2?1:2;flip=n===2?-1:1;y+=Math.sin(step*2)*7;x+=Math.sin(step)*7;a=Math.sin(step)*.035}
 else{n=3;flip=dir;y+=Math.sin(t*5)*3}
 if(hurt>.1){a=-.21*dir;y+=25}
 }
 if(!chasing&&flip<0)x+=W*(portrait?.34:.23);
 if(!jump&&combat()&&target()){
 let dest=project(target()).x-dir*(portrait?120:167);
 x=x*.38+dest*.62+dir*(atk>.06&&atk<.27?26:0)
 }
 x=clamp(x,.105*W,.895*W);
 shadow(x,y+h,h*.3);
 sprite('clerk',n,x,y,h,flip,a,1,.36);
}
function paper(x,y,s,r,c=.7){
 g.save();g.translate(x,y);g.rotate(r);g.scale(.58+.42*Math.cos(r*1.7),1);
 rect(-s*.35+2,-s*.5+2,s*.7,s,'#22190c36');rect(-s*.35,-s*.5,s*.7,s,c<.14?'#c6e3cd':'#faf9f0');
 rect(-s*.17,-s*.38,s*.34,s*.048,'#534b45');for(let j=0;j<6;j++)rect(-s*.26,(-.25+j*.091)*s,s*(j%3===2?.32:.51),s*.018,'#aaa69d');
 if(c>.66)rect(s*.11,s*.19,s*.15,s*.15,'#b846388a');g.restore()
}
function effects(){
 for(let p of papers){g.globalAlpha=clamp(p.life*3,0,1);paper(p.x,p.y,p.size,p.r,p.hue)}g.globalAlpha=1;
 for(let p of sparks){let a=.15-p.life,x=p.x+a*p.u,y=p.y+a*p.v;
 poly([x,y,x+p.u*.06,y+p.v*.06,x+3,y+4],'#fff3b3')}
 for(let w of warnings){
 let end=W*.435+cam*(portrait?70:119)+(w.x-hero)*(portrait?105:210),p=1-w.time/1.08;
 poly([W*.5-16,348,W*.5+16,348,end+W*.125,720,end-W*.125,720],'rgba(228,42,16,'+(.17+.1*Math.sin(t*18))+')','#ff633eaf',2);
 for(let i=-1;i<2;i++)paper(W*.5+(end-W*.5)*p+i*42*p,343+195*p*p,34+p*p*143,p*6+i*.68);
 text(Math.abs(w.x-hero)<.63?'快閃！':'閃開了',W*.5,171,34*U,Math.abs(w.x-hero)<.63?'#ff6b46':'#baffcd','center',900,4)
 }
 if(flash>0)rect(0,0,W,H,'rgba(255,235,173,'+(flash*1.22)+')');
}
function star(x,y,r,on){
 let p=[];for(let i=0;i<10;i++){let a=i*PI/5-PI/2,d=i%2?r*.48:r;p.push(x+Math.cos(a)*d,y+Math.sin(a)*d)}
 const grad=g.createLinearGradient(0,y-r,0,y+r);grad.addColorStop(0,on?'#fff3a2':'#45423e');grad.addColorStop(1,on?'#ff9d00':'#211f1c');
 g.save();g.shadowColor=on?'#ed9e35':'#0006';g.shadowBlur=on?10:3;poly(p,grad,on?'#7b471d':'#151411',1.65);g.restore()
}
function radar(){
 const r=(portrait?49:68)*U,x=r+19*U,y=H-r-20*U;
 g.save();g.translate(x,y);
 circle(0,0,r,'#19181793','#111b',5);g.save();g.beginPath();g.arc(0,0,r-2,0,2*PI);g.clip();
 rect(-r,-r,2*r,2*r,'#b9b9b3a8');
 let cx=-hero*18*U;
 rect(cx-r*.64,-r,r*1.28,2*r,'#f0eee5a5');
 for(let i=-3;i<3;i++){let v=(i*.54+(runProgress*8)%.54)*r;rect(cx-r,v,r*.36,r*.46,'#45474690');rect(cx+r*.64,v,r*.36,r*.46,'#45474690')}
 if(stage<3){rect(cx-r*.65,mode==='ready'?r*.05:r*.61,r*1.3,r*.115,'#555657ba');circle(cx-r*.42,-r*.26,r*.063,'#5888a5','#334454')}
 for(let e of foes)if(!e.down)circle((e.x-hero)*16*U,r*.21-e.z*r*.14,r*.077,'#ed5035','#731e11',1.4);
 let v=r*.28;poly([-r*.13,v+r*.13,0,v-r*.15,r*.13,v+r*.13,0,v+r*.08],'#ffc64e','#303030',1.6);
 let grad=g.createRadialGradient(0,0,r*.48,0,0,r);grad.addColorStop(0,'#17171700');grad.addColorStop(1,'#1616156b');circle(0,0,r,grad);g.restore();
 circle(0,-r,9*U,'#121313');text('N',0,-r,12*U);g.restore();
 const xx=x+r+6*U,ww=Math.min((portrait?89:179)*U,W*.22);
 g.save();g.translate(xx,H-34*U);g.transform(1,0,-.31,1,0,0);
 rect(0,0,ww,14*U,'#141a1cdd');rect(3,3,(ww-6)*hp/100,14*U-6,hp>28?'#68ca68':'#fc5635');rect(ww/2,2,1.6,14*U-4,'#12131676');g.restore();
 if(combat()){text('體力',xx+3,H-50*U,16*U,'#fff','left',700,2)}
}
function act(id,x,y,r,label,key,bright){
 if(demo)return;
 buttons.push({id,x,y,r:r+5*U});
 g.save();g.translate(x,y);
 circle(0,0,r,'#111719a6',bright?'#ffe091':'#ffffffbc',2*U);
 circle(0,0,r-4*U,bright?'#ffbb3e38':'#14171820','#fff3',1.2);
 if(id==='ult'){g.beginPath();g.arc(0,0,r-1,-PI*.5,PI*(2*energy/100-.5));g.lineWidth=4*U;g.strokeStyle='#ffc75f';g.stroke()}
 text(label,0,mobile?0:-6*U,(id==='attack'?22:18)*U,bright?'#ffda80':'#fff');
 if(!mobile)text(key,0,16*U,13*U,'#f0e5d5');
 g.restore()
}
let vignette;
function hud(){
 buttons=[];
 if(!vignette||vignette.r!==ratio){
 vignette=document.createElement('canvas');vignette.width=320;vignette.height=200;vignette.r=ratio;
 const v=vignette.getContext('2d');v.scale(320/W,200/720);
 let shade=v.createRadialGradient(W*.5,342,Math.min(W,H)*.32,W*.5,350,Math.hypot(W,H)*.59);
 shade.addColorStop(0,'#08080d00');shade.addColorStop(1,'#08080d89');v.fillStyle=shade;v.fillRect(0,0,W,H)
 }
 g.drawImage(vignette,0,0,W,H);
 if(hurt>0){let grad=g.createRadialGradient(W*.5,342,Math.min(W,H)*.32,W*.5,350,Math.hypot(W,H)*.59);
 grad.addColorStop(0,'#08080d00');grad.addColorStop(1,'rgba(179,15,0,'+hurt*2+')');rect(0,0,W,H,grad)}
 fade(0,126,'#090b0f75','#090b0f00');fade(720,565,'#02071167','#04050b00');
 if(mode==='win'||mode==='lose'){result();return}
 const task=mode==='pursuit'||mode==='chase'?'追上百頁書狀王':mode==='boss'?'擊退百頁書狀王':mode==='outro'?'恢復秩序':'撐到下班';
 let yy=portrait?54:34*U,tx=ratio>1.79?W*.281:W*.5;if(ratio>1.79&&cv.clientWidth<760){tx=W*.5;yy=104*U}
 let band=g.createLinearGradient(tx-166*U,0,tx+166*U,0);
 band.addColorStop(0,'#12141700');band.addColorStop(.3,'#12141795');band.addColorStop(.7,'#12141795');band.addColorStop(1,'#12141700');
 rect(tx-166*U,yy-19*U,332*U,38*U,band);
 text('任務：'+task,tx,yy,(ratio>1.79?20:22)*U,'#fffdf6','center',600);
 let r=(portrait?15:19)*U;
 for(let i=0;i<5;i++)star(W-(5-i)*r*1.98-5,portrait?24:35*U,r,stars>i);
 if(mode!=='ready'&&mode!=='jump'){
 text(String(score).padStart(6,'0'),W-24*U,portrait?46:73*U,23*U,'#fff8e9','right',800,2);
 }
 radar();
 if(mode==='jump'&&age<.68)text('「'+lines[0]+'」',W*.5,559,25*U,'#fff','center',700,4);
 if(mode==='ready'&&!demo){
 let c=mobile?'點擊畫面':'點擊或按空白鍵',w=(mobile?233:316)*U,y=portrait?541:606,x=W/2;
 if(!portrait&&W<997)x=W*.56;
 g.save();g.translate(x,y);
 let b=g.createLinearGradient(-w*.58,0,w*.58,0);b.addColorStop(0,'#1112');b.addColorStop(.16,'#121314dc');b.addColorStop(.84,'#121314dc');b.addColorStop(1,'#1112');
 rect(-w*.58,-28*U,w*1.16,56*U,b);
 let kw=(mobile?91:145)*U;
 box(-w*.5+8*U,-16*U,kw,32*U,5*U,'#f9edcf');g.font='bold '+17*U+'px system-ui,sans-serif';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#141414';g.fillText(c,-w*.5+8*U+kw/2,0);
 text('翻越櫃台',-w*.5+kw+23*U,0,25*U,'#fff','left',800);
 rect(-w*.34,27*U,w*.68,2*U,'rgba(255,209,106,'+(.62+.31*Math.sin(t*3))+')');g.restore();
 }else if(combat()||mode==='chase'){
 let R=U*(portrait?38:44),ay=720-73*U;
 if(combat()){
 let charging=energy>=100;
 act('attack',W-R-24*U,ay,R,'連擊','J',!!holds.size);
 act('dodge',W-R*2.93-25*U,ay-6*U,R*.83,'閃避','空白鍵',!!target()?.wind);
 act('ult',W-R-20*U,ay-R*2.07,R*.83,'大絕','K',charging);
 if(!demo&&charging&&burst<=0)text(mobile?'大絕就緒！':'按 K 發動大絕',W*.5,portrait?480:569,23*U,'#ffd374','center',900,3);
 if((demo||energy<100)&&!portrait){let bw=257*U;rect(W/2-bw/2,629,bw,10*U,'#211e1cbc');rect(W/2-bw/2+2,631,(bw-4)*energy/100,10*U-4,'#fe9d44');text('怒氣值',W/2,612,18*U,'#ffe3b2','center',700,2)}
 }else{
 act('left',W-3.26*R,ay,R*.89,'左閃','A',false);act('right',W-1.2*R,ay,R*.89,'右閃','D',false);
 let len=W*.34;rect(W/2-len/2,117*U,len,6,'#13131289');rect(W/2-len/2,117*U,len*runProgress,6,'#f7b84b')
 }
 if(combo>1&&comboTime>0&&ult<=0){let k=clamp(comboTime*4,0,1);g.globalAlpha=k;text('連擊 × '+combo,W*(portrait?.5:.68),portrait?203:319,(31+Math.max(comboTime-1.5,0)*33)*U,'#fff1c5','center',900,3);g.globalAlpha=1}
 }
 if(burst>0&&mode!=='outro'){
 let size=Math.min(23*U,W*.89/card.length),y=portrait?513:527;
 if(ult>.1)text(card,W*.5,342,50*U,'#ffc75e','center',900,6);
 else{g.globalAlpha=clamp(burst*3,0,1);let w=size*(card.length+1.3);box((W-w)/2,y-size*.84,w,size*1.68,5,'#0a0f13b8');text(card,W/2,y,size);g.globalAlpha=1}
 }
 for(let m of messages){g.globalAlpha=Math.min(1,m.life*3);text(m.str,clamp(m.x*W,W*.32,W*.68),m.y-(m.max-m.life)*51,m.size*U,m.color,'center',800,3);g.globalAlpha=1}
 if(mode==='pursuit'&&age>2.26||mode==='chase'&&age<.28)rect(0,0,W,H,'rgba(11,12,12,'+(mode==='chase'?1-age/.28:(age-2.26)/.29)+')');
}
function result(){
 let good=mode==='win',k=Math.min(1,age*3);g.globalAlpha=k;rect(0,0,W,720,'#090b0e8a');rect(0,213,W,238,'#0a0c0e8a');
 text(good?'準時下班！':'體力耗盡',W/2,269,Math.min(W*.135,65),good?'#ffce62':'#ff7757','center',900,3);
 text(good?'服務台恢復秩序，法警剛好趕到。':'服務台失守，明天還得繼續值班。',W/2,336,Math.min(W/18,23),'#fff');
 text('擊退 '+kills+' 人    ｜    最高 '+best+' 連擊    ｜    得分 '+score,W/2,404,Math.min(W/23,24),'#ffe6b0');
 if(!demo)text(mobile?'點擊再玩一次':'點擊或按空白鍵再玩一次',W/2,526,23*U);g.globalAlpha=1
}
function help(){
 rect(0,0,W,720,'#0a0d10bd');let x=W/2;const s=Math.min(W/21,24*U);
 text('暫停值班',x,160,42*U,'#ffd175');
 const list=mobile?['按住畫面連擊，會自動接近對手','左右滑動閃避，避開紅色警示','怒氣滿時，點「大絕」擊退全場','追逐時左右滑動，閃開書狀']:['按住滑鼠左鍵或 J 連擊，自動接近對手','A、D 或左右鍵移動，空白鍵閃避','怒氣滿時按 K，擊退全場','追逐時左右移動，閃開紅色路線'];
 list.forEach((str,i)=>text(str,x,260+i*52,s,'#fff'));text(mobile?'點擊畫面繼續':'點擊或按 P 繼續',x,554,s*1.1,'#ffdc89')
}
function render(){
 g.save();if(shake>0)g.translate(rand(-1,1)*shake,rand(-.65,.65)*shake);
 scene();[...foes].sort((a,b)=>b.z-a.z).forEach(person);
 let front=mode==='jump'&&age>.45;
 if(!front&&['ready','jump'].includes(mode))desk();
 player();if(front)desk();effects();g.restore();hud();if(demo)demoOverlay();else if(paused)help()
}
function press(action,src){
 if(!loaded)return;audioInit();
 if(paused){pause();return}
 if(mode==='win'||mode==='lose'){if(age>.58){reset();start()}return}
 if(mode==='ready'){start();if(action==='attack')holds.add(src);return}
 if(action==='ult'){if(energy>=100)special();else if(combat())notice('怒氣不足，連擊累積怒氣',1.25);return}
 if(action==='left'||action==='right'||action==='dodge'){dodgeTo(action==='left'?-1:action==='right'?1:mode==='chase'?(hero>0?-1:1):0);return}
 if(mode==='chase'){if(action==='dodge')dodgeTo(0);return}
 holds.add(src);pending=.19;attack()
}
cv.onpointerdown=e=>{
 e.preventDefault();cv.focus({preventScroll:true});if(demo){pause();return}cv.setPointerCapture(e.pointerId);
 let r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*720/r.height;
 let b=buttons.find(b=>Math.hypot(b.x-x,b.y-y)<b.r);
 let action=b?.id||(mode==='chase'?'swipe':'attack');
 pointers.set(e.pointerId,{x,y,action,swiped:false});if(action!=='swipe'||paused)press(action,e.pointerId)
};
cv.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p||p.swiped||paused)return;
 let r=cv.getBoundingClientRect(),dx=(e.clientX-r.left)*W/r.width-p.x;
 if(Math.abs(dx)>Math.min(55,W*.085)){
 p.swiped=true;dodgeTo(Math.sign(dx));holds.delete(e.pointerId)
 }
};
cv.onpointerup=e=>{const p=pointers.get(e.pointerId);if(p&&!p.swiped&&p.action==='swipe')dodgeTo(p.x>W/2?1:-1);pointers.delete(e.pointerId);holds.delete(e.pointerId)};
cv.onpointercancel=cv.onlostpointercapture=e=>{pointers.delete(e.pointerId);holds.delete(e.pointerId)};
cv.oncontextmenu=e=>e.preventDefault();
window.addEventListener('keydown',e=>{
 let c=e.code;
 if((c==='Space'||c==='Enter')&&e.target?.tagName==='BUTTON')return;
 if(c==='KeyB'&&loaded&&!e.repeat&&!demo&&mode==='ready'){e.preventDefault();beginDemo();return}
 if(demo){
  if(!['Escape','Space','KeyP','KeyM','KeyR','KeyJ','KeyK','ArrowLeft','ArrowRight'].includes(c))return;
  e.preventDefault();if(e.repeat)return;
  if(c==='Escape')leaveDemo();
  else if(c==='Space'||c==='KeyP')pause();
  else if(c==='KeyM')sound();
  else if(c==='KeyR')beginDemo();
  return
 }
 if(!['ArrowLeft','ArrowRight','KeyA','KeyD','KeyP','Escape','KeyM','KeyK','KeyJ','Space','Enter','KeyL'].includes(c))return;
 e.preventDefault();if(e.repeat)return;
 if(c==='KeyM')return sound();if(c==='KeyP'||c==='Escape')return pause();
 keys.add(c);
 if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(c)){if(mode==='chase')dodgeTo(c==='ArrowLeft'||c==='KeyA'?-1:1);return}
 press(c==='Space'||c==='KeyL'?'dodge':c==='KeyK'?'ult':'attack',c)
});
window.addEventListener('keyup',e=>{keys.delete(e.code);holds.delete(e.code)});
let last=0;
function loop(now){
 let dt=last?Math.min(.2,(now-last)*.001):0;last=now;
 do{let d=Math.min(dt,1/60);update(d);dt-=d}while(dt>.000001);
 render();requestAnimationFrame(loop)
}
Promise.all(['hall','court','clerk','people','crowd','desk'].map(async name=>{let i=img[name]=new Image();i.src=name+'.webp';await i.decode();$('progress').value++})).then(()=>{reset();loaded=true;$('#loading').remove();requestAnimationFrame(loop)}).catch(()=>{$('#loading').textContent='場景載入失敗，請重新整理。'});
