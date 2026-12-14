const $=id=>document.getElementById(id), c=$('scene'), ctx=c.getContext('2d',{alpha:false}),pic={}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let wide=false,dragFrom=null,blockTap=0
let viewHeight=0,originHeight=0,resizeAt=0
let W,H,dpr,free,ready=false,current=null,scene='title',began=0,fromX=0,focus=0,toX=0,atPan=0,panDuration=0,lastT=-1,active=false
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),ease=n=>n*n*(3-2*n)
const images=Promise.all(['room','hall','entry','cast','walking','leave','staff','other','female','desk','witness'].map(async k=>{
 let a=pic[k]=new Image();a.src='photo/'+k+'.webp';await a.decode()
}))
function layout(){
 W=c.clientWidth;H=c.clientHeight;dpr=Math.min(2,devicePixelRatio,2800/W)
 c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)
 originHeight=viewHeight||free
 resizeAt=performance.now()
 free=scene==='title'?H:Math.max(80,$('hud').getBoundingClientRect().top)
 if(scene==='room'){
    const controls=$('angles')
    controls.classList.remove('compact')
    const compact=controls.getBoundingClientRect().bottom>free-6
    controls.classList.toggle('compact',compact)
    $('turn').hidden=compact
 }
 $('shade').style.setProperty('--stop',(H-free-12)+'px')
 if(ready)draw(performance.now())
}
window.addEventListener('resize',layout)
function point(obj){
 const old=scene
 current=obj;scene=obj?.place||'title'
 began=performance.now()
 wide=false
 fromX=focus;toX=obj?.who==='D'?1:0
 if(scene==='room'&&old==='entry'&&!reduced)focus=fromX=1
 cameraUI()
 if(old!==scene){
   viewHeight=0;free=0
   if(!reduced&&ready)$('cut').animate([{opacity:.94},{opacity:0}],{duration:470})
   if(old!=='entry'||scene!=='room'||reduced)focus=fromX=toX
 }
 if(reduced||lastT<0||began-lastT>220)focus=fromX=toX
 atPan=began;panDuration=reduced?1:old==='entry'?950:505
 layout()
}
const portraits=[[0,24,440,420],[443,24,441,420],[887,24,443,420],[1334,24,440,420],
[0,464,448,423],[450,464,445,423],[914,464,414,423],[1329,464,445,423]]
const faces=[[1,2,378,338],[387,2,378,338],[772,2,378,338],[1161,2,374,338],
[2,347,377,333],[391,347,374,333],[785,347,363,333],[1169,347,364,333],
[0,689,384,335],[388,689,392,335],[784,689,368,335],[1158,689,377,335]]
function actor(frame,x,y,h,mirror=false){
 let original=frame>=4&&frame<=7
 let box=original?faces[frame]:portraits[frame<4?frame:frame-4],w=h*box[2]/box[3]
 ctx.save();ctx.translate(x,y);if(mirror)ctx.scale(-1,1)
 ctx.drawImage(original?pic.cast:pic.female,...box,-w/2,-h,w,h+.4)
 ctx.restore()
}
const walks=[[132,3,154,455],[549,3,161,459],[959,3,182,455],[1385,2,159,460],[258,9,251,710],[1601,9,451,710],[951,9,240,710],[280,9,321,1010]]
function walk(f,x,y,h,fade=1){
 let box=walks[f],w=h*box[2]/box[3]
 ctx.save();ctx.globalAlpha=fade
 ctx.translate(x,y)
 let shadow=ctx.createRadialGradient(0,0,0,0,0,h*.22)
 shadow.addColorStop(0,'#1e120fb0');shadow.addColorStop(1,'#24130800')
 ctx.save();ctx.scale(1,.22);ctx.fillStyle=shadow;ctx.fillRect(-h*.24,-h*.22,h*.48,h*.44);ctx.restore()
 ctx.drawImage(f===7?pic.other:f>=4?pic.staff:pic.walking,...box,f===5?-w*.27:-w*.5,-h,w,h)
 ctx.restore()
}
function cover(img,cx,cy,z=1){
 let u=Math.max(W/1672,H/941)*z
 ctx.translate(clamp(W/2-cx*u,W-1672*u,0),clamp(H/2-cy*u,H-941*u,0))
 ctx.scale(u,u);ctx.drawImage(img,0,0,1672,941)
}
function courtroom(now,elapsed){
 const title=scene==='title',vertical=W<=H
 let unit,tx,ty
 if(title){
   unit=Math.max(W/1270,vertical?Math.min(H/440,W/165):H/265)
   tx=W*(vertical?.55:.733)-unit*976
   ty=(vertical?H*.184:H*.292)-159*unit
 }else{
   focus=reduced?toX:fromX+(toX-fromX)*ease(clamp((now-atPan)/panDuration,0,1))
   let base=Math.min(free,H*.69)
   viewHeight=originHeight&&!reduced?originHeight+(base-originHeight)*ease(clamp((now-resizeAt)/540,0,1)):base
   const attention=reduced?1:1+.046*ease(clamp(elapsed/4600,0,1))
   unit=Math.max(W/1260,Math.min(W/168,viewHeight/(214-10*focus)))*attention
   const shift=current?.who==='C'?1-focus:0;unit*=1+.22*shift;const fx=967-653*focus-32*shift,fy=201+31*focus+46*shift
   tx=W*(W<H?.54:.50)-unit*fx
   ty=(viewHeight+Math.min(75,H*.125))*.5-unit*fy
 }
 tx=clamp(tx,W-unit*1300,0);ty=clamp(ty,Math.min(0,(title?H*.75:free+12)-433*unit),0)
 ctx.translate(tx,ty);ctx.scale(unit,unit)
 ctx.drawImage(pic.room,0,0,1300,433)
 let w=current?.who,reading=w==='R',speaking=elapsed>0&&elapsed<(current?.line.length||0)*151+550
 if(reduced)now=2400 // Only the idle poses use a frozen clock.
 let breath=reduced?0:Math.sin(now/630)*.46
 let slow=now%10800,judge=title?(slow<2100?2:slow<4900?0:1):reading?2:w==='B'||w==='D'?3:w==='J'&&speaking&&elapsed%3600<2100?0:1
 if(!title&&w==='J'&&current.exhibit&&elapsed<550)judge=2
 if(!title&&w==='B'&&elapsed>2400&&elapsed%5000>3800)judge=2
 let clerk=(now%6800)<4200?4:(now%6800)<5600?5:w==='D'||title?6:7
 if(w==='C')clerk=6; if(title&&slow<2800)clerk=6
 if(w==='B'&&elapsed>900)clerk=7
 let defendant=w==='D'?(speaking&&elapsed%2020<1260?9:10):w==='B'?10:reading?11:now%8500<3900?8:now%8500<6600?10:11
 if(!title){
   inset(toX?judge:defendant,!!toX)
   if(wide){ctx.restore();ctx.save();gallery(now,judge,clerk);return}
 }
 actor(judge,982,217.6,78+breath,judge===3)
 actor(clerk,935,300.2,95-breath)
 actor(defendant,314,284,116+breath)
 // Keep the desktop equipment in front of the actors.
 ctx.save();ctx.beginPath()
 ctx.moveTo(805,237);ctx.lineTo(884,238);ctx.lineTo(887,292);ctx.lineTo(906,295);ctx.lineTo(906,309);ctx.lineTo(803,308);ctx.closePath()
 ctx.rect(1022,187,57,31);ctx.moveTo(361.7,241)
 ctx.ellipse(358.55,240.8,3.37,1.87,.84,0,Math.PI*2);ctx.closePath()
 ctx.moveTo(360,243);ctx.bezierCurveTo(370,255,375,261,380,266);ctx.quadraticCurveTo(386,272,386.5,280)
 ctx.lineTo(387.5,280);ctx.quadraticCurveTo(387,272,381,265);ctx.bezierCurveTo(376,260,371,254,361,242);ctx.closePath()
 ctx.clip();ctx.drawImage(pic.room,0,0,1300,433);ctx.restore()
}
function draw(now){
 let elapsed=now-began
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#19140f';ctx.fillRect(0,0,W,H)
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 if(scene==='room'||scene==='title')courtroom(now,elapsed)
 else if(scene==='witness'){cover(pic.witness,836,470)}else if(scene==='entry'){
   gallery(now,2,now%4300<2800?4:6)
 }else if(scene==='leave'){
   let p=reduced?1:clamp(elapsed/2950,0,1),z=1+.08*p
   cover(pic.leave,836,472,z)
   let a=1-(1-p)**1.35
   walk(p===1?0:[1,0,3,0][Math.floor(elapsed/184)%4],836+Math.sin(p*19)*6,1100-488*a,900-544*a,clamp((1.04-p)*5,0,1))
 }else{
   let out=scene==='outside',intro=current===script[0]
   let progress=reduced?1:clamp(elapsed/(out?2600:1800),0,1)
   cover(pic.hall,836,470,1+(intro?.045*progress:0))
   let fl=progress===1?0:[1,0,3,0][Math.floor(elapsed/190)%4]
   if(out)walk(fl,836,765-155*progress,564-214*progress)
   else{
     let gap=Math.min(190,110+W/H*65)
     let slim=W/H<.78
     walk(7,slim?836-133:836-gap*1.72,628,364)
     walk(current?.call?6:current===script[1]?4:6,836+gap*.55,711,450)
     let a=intro?ease(progress):1
     walk(intro?fl:current?.call?2:0,836-gap*(slim?.24:.83),905-147*a,720-212*a)
   }
 }
 ctx.restore()
}
function frame(t){
 requestAnimationFrame(frame)
 if(ready&&$('desk').hidden&&!document.hidden&&!$('panel').open&&(t-lastT>65||t-atPan<800||scene==='leave')){
   draw(t);lastT=t
 }
}
// A backgrounded webview may stop delivering animation frames.
function refreshView(){
 if(!ready||!$('desk').hidden||$('panel').open)return
 const now=performance.now()
 if(now-lastT>220){draw(now);lastT=now}
}
setInterval(refreshView,250)
window.addEventListener('pageshow',refreshView)
document.addEventListener('visibilitychange',refreshView)

function gallery(now,jud,cl){
   const elapsed=now-began
   const scale=Math.min(W/1190,Math.max(W/1672,free/755))*(1+(reduced?0:.04*clamp(elapsed/2000,0,1)))
   const offset=Math.min(0,(free-638*scale)*.8)
   if(scale*941<free+90){
     ctx.save();cover(pic.entry,836,480);ctx.fillStyle='#100b09ba';ctx.fillRect(0,0,1672,941);ctx.restore()
   }
   ctx.translate((W-1672*scale)/2,Math.max(offset,free*.52-485*scale))
   ctx.scale(scale,scale);ctx.drawImage(pic.entry,0,0,1672,941)
   if(scale<.75&&scene==='entry'){
     for(let [x,label] of [[377,'被告'],[1305,'原告']]){
       ctx.fillStyle='#25180e';ctx.fillRect(x-117,553,234,110);ctx.strokeStyle='#e7c990';ctx.lineWidth=3;ctx.strokeRect(x-111,560,222,96)
       ctx.font='60px Court,serif';ctx.textAlign='center';ctx.fillStyle='#ffdfa2';ctx.fillText(label,x,630)
     }
   }
   actor(jud,838,451,96,jud===3);actor(cl,875,538,112)
   ctx.save()
   ctx.beginPath();ctx.moveTo(65,240);ctx.lineTo(354,240);ctx.lineTo(354,551);ctx.lineTo(301,552);ctx.lineTo(300,497);ctx.lineTo(225,495);ctx.lineTo(218,573);ctx.lineTo(95,602);ctx.lineTo(65,602);ctx.closePath();ctx.clip()
   ctx.drawImage(pic.other,836,199,449,820,109,368,216,395);ctx.restore()
   ctx.save();ctx.beginPath();ctx.rect(749,477,79,60);ctx.clip();ctx.drawImage(pic.entry,0,0);ctx.restore()
   walk(scene==='entry'?5:4,604,848,453)
}

// The small monitor and main view use the same pose at the same instant.
const reaction=$('reaction').getContext('2d')
function inset(f,isJudge){
 const g=reaction,box=portraits[isJudge?f:f-4]
 const x=isJudge?982:314,y=isJudge?178:219,h=isJudge?85:123
 g.drawImage(pic.room,(x-h*.684)*2172/1300,(y-h*.5)*724/433,h*1.368*2172/1300,h*724/433,0,0,390,285)
 g.save();g.translate(195,285);if(f===3)g.scale(-1,1)
 let height=isJudge?265:274,wd=box[2]/box[3]*height
 g.drawImage(pic.female,...box,-wd/2,-height,wd,height)
 g.restore()
}
function cameraUI(){
 $('angles').hidden=scene!=='room'
 $('turn').hidden=scene!=='room'||$('angles').classList.contains('compact')
 $('viewJudge').setAttribute('aria-pressed',!wide&&toX===0)
 $('viewDefendant').setAttribute('aria-pressed',!wide&&toX===1)
 $('viewAll').setAttribute('aria-pressed',wide)
 $('look').textContent=toX?'看法官':'看被告'
 $('viewAll').textContent=wide?'回座位':'全庭'
}
function paintSeat(){
 // Manual controls must paint even when no animation callback arrives.
 fromX=focus=toX
 atPan=performance.now()
 panDuration=1
 cameraUI()
 layout()
}
function turnTo(value){
 if(scene!=='room'||mode!=='play'||!$('desk').hidden||panel.open)return
 wide=false;toX=value
 paintSeat();tick(380,.06,.016)
}
$('turn').onclick=()=>turnTo(1-toX)
$('viewJudge').onclick=()=>turnTo(0)
$('viewDefendant').onclick=()=>turnTo(1)
$('viewAll').onclick=()=>{
 wide=!wide;paintSeat();tick(330,.08,.013)
}
c.addEventListener('pointerdown',e=>{
 if(scene==='room'){dragFrom=e.clientX;c.setPointerCapture(e.pointerId)}
})
c.addEventListener('pointercancel',()=>dragFrom=null)
c.addEventListener('pointerup',e=>{
 if(dragFrom===null)return
 const dist=e.clientX-dragFrom;dragFrom=null
 if(Math.abs(dist)>30){turnTo(dist>0?1:0);blockTap=performance.now()+380}
})
document.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft')turnTo(1)
 if(e.key==='ArrowRight')turnTo(0)
})

