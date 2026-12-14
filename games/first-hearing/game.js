const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
let autoDoc=null,demoVisit=false
let mode='title',idx=0,records={},historyRows=[],demo=false,manualSound=true,ctxAudio,timer,markTime,chosenAt=0,seatError=false
const key='court-judgment-5',panel=$('panel')
function saved(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function warm(){
 if(!manualSound)return
 try{ctxAudio??=new (window.AudioContext||window.webkitAudioContext)();if(ctxAudio.state==='suspended')ctxAudio.resume().catch(()=>{})}catch{}
}
function tick(freq=650,len=.055,vol=.03,delay=0,grain=0){
 if(!ctxAudio||!manualSound||document.hidden)return
 let a=ctxAudio,t=a.currentTime+delay,g=a.createGain(),n
 if(grain){
   let buff=a.createBuffer(1,Math.floor(a.sampleRate*len),a.sampleRate),b=buff.getChannelData(0)
   for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1
   n=a.createBufferSource();n.buffer=buff
   let f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=grain;n.connect(f);f.connect(g)
 }else{n=a.createOscillator();n.frequency.setValueAtTime(freq,t);n.frequency.exponentialRampToValueAtTime(freq*.57,t+len);n.connect(g)}
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 g.connect(a.destination);n.start(t);n.stop(t+len)
}
function paperSound(){tick(2300,.32,.065,0,.5);tick(1250,.2,.065,.14,.6)}
function steps(n){for(let i=0;i<n;i++){let when=i*.368;tick(160+i%2*19,.23,.066,when);tick(700,.19,.08,when,.65)}}
function sounds(s){
 if(s.walk||s===script[0])steps(s.walk?8:5)
 else if(s.place==='entry'){tick(720,.17,.09,0,1);tick(136,.21,.08,.21);steps(3)}
 else if(s.who==='R')paperSound()
 else if(s.place==='room'){
 for(let t=.34;t<Math.min(3,s.line.length*.088);t+=.085+Math.random()*.19){
  tick(1900+Math.random()*900,.066,.018,t,1.3);tick(380,.04,.012,t)
 }}
}
$('audio').onclick=()=>{manualSound=!manualSound;$('audio').innerHTML=icon(manualSound?'sound':'mute');$('audio').ariaLabel=manualSound?'關閉音效':'開啟音效';warm();tick()}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}}
function autoLabel(){
 $('auto').innerHTML=icon(demo?'pause':'play')+(demo?'暫停':'自動');$('auto').classList.toggle('on',demo)
}
function head(name){
 return '<div class="paneltop">'+name+'<button aria-label="關閉" onclick="panel.close()">'+icon('close')+'</button></div>'
}
let afterClose=null
function modal(body,close=null){
 clearTimeout(timer);afterClose=close
 $('paper').innerHTML=body;if(!panel.open)panel.showModal()
}
function docs(id=0,initial=false,present=false){
 paperSound()
 let a=papers[id]
 modal(head('隨身卷證')+'<div id="tabs">'+papers.slice(0,a.chatRead?9:8).map((p,i)=>'<button class="'+(i===id?'sel':'')+'" onclick="docs('+i+','+initial+')">'+p[0]+'</button>').join('')+'</div><div class="sheet"><small>'+a[2]+'</small><h2>'+a[1]+'</h2><hr>'+a[3]+'</div><div class="pair"><small>教學用模擬文件</small><button class="dark" onclick="panel.close()">'+(initial?'前往報到':'收起卷證')+'</button></div>',initial||present?next:null)
}
$('files').onclick=()=>docs(current.exhibit||0);$('shown').onclick=$('files').onclick
function journal(end=false){
 modal(head('對話回顧')+'<div class="history">'+historyRows.map(([w,t])=>'<b>'+w+'</b><p>'+t+'</p>').join('')+'</div><div class="pair">'+(end?'<small>模擬對話，非正式筆錄</small>':'<button id="home">回標題畫面</button>')+'<button class="dark" onclick="panel.close()">'+(end?'回到評語':'繼續庭訊')+'</button></div>')
 let h=panel.querySelector('.history');h.scrollTop=h.scrollHeight
 if(!end)$('home').onclick=()=>{panel.close();title()}
}
$('menu').onclick=()=>journal()
panel.addEventListener('close',()=>{clearTimeout(timer);let f=afterClose;afterClose=null;autoDoc=null;if(f)f();else timing()})
panel.addEventListener('click',e=>{if(e.target===panel)panel.close()})
document.addEventListener('visibilitychange',timing)

let egg='',page=0
function switchMode(m){
 clearTimeout(timer);document.body.dataset.mode=mode=m
 $('result').hidden=m!=='result'
 $('desk').hidden=true;document.body.classList.remove('working')
}
function title(){
 switchMode('title');demo=false;point(null);$('stage').textContent='【開庭模擬遊戲】第一次開民事庭';$('resume').hidden=!saved()
}
function start(auto=false,save=null){
 warm();switchMode('play');demo=demoVisit=auto;autoLabel()
 a=save?.a||{sent:[],eggs:[]};historyRows=save?.historyRows||[]
 // Replay the witness portion of a pre-update save so old testimony cannot enter the new record.
 if(!a.asked&&a.witness){
   const boundary=historyRows.findIndex(([,t])=>t==='還有其他證據要聲請調查嗎？')
   historyRows=historyRows.slice(0,Math.max(0,boundary))
   a={sent:a.sent,eggs:a.eggs,claim:a.claim,origin:a.origin,term:a.term,cross:a.cross}
   save.id='witness'
 }
 a.asked??=[]
 build();show(Math.max(0,script.findIndex(s=>s.id===save?.id)))
}
function show(i,j=''){
 idx=i;egg=j;clearTimeout(timer)
 let s=script[i]
 if(j){
 const [who,line]=jokes[j]
 const back={hall:'拿好證件',seat:'退回走道',check:'回答法官',deal:'回到和解條件',bye:'回到原告席'}
 s={...s,place:who==='U'?'hall':'room',exhibit:null,who,line,buttons:[back[s.id]]}
 }
 if(s.id==='chatRead')a.chatRead=true
 if(!demoVisit)try{localStorage.setItem(key,JSON.stringify({a,historyRows,id:s.id}))}catch{}
 $('stage').textContent=parts[s.section];$('meter').style.width=(100*(i+1)/script.length)+'%'
 $('who').textContent=cast[s.who];$('words').textContent=s.line
 $('shown').hidden=s.exhibit==null;$('shown').textContent=s.exhibit==null?'':'查看'+papers[s.exhibit][0]
 $('hud').scrollTop=0;$('options').replaceChildren(...s.buttons.map((t,k)=>{
 let b=document.createElement('button')
 if(s.buttons.length>1)b.innerHTML='<span class="key">'+(k+1)+'</span>'
 b.append(t)
 if(a.eggs.includes(s.id+k)&&!j)b.append('　✓')
 b.onclick=()=>next(k)
 if(s.walk&&!reduced){b.disabled=true;setTimeout(()=>b.disabled=false,2800)}
 return b
 }))
 point(s);sounds(s);timing()
}
function next(k=0,submitted=false){
 if(mode!=='play'||panel.open||!$('desk').hidden||!current.buttons[k]||$('options').children[k].disabled)return
 let {id,who,line,buttons}=current
 clearTimeout(timer);tick()
 if(egg){historyRows.push([cast[who],line]);return show(idx)}
 if(id==='search'&&!k&&!submitted)return openPhone()
 historyRows.push([cast[who],line])
 if(id==='lateWitness'||buttons.length>1||/^(是，|五月|沒有，|本金)/.test(buttons[k]))historyRows.push(['你',buttons[k]])
 if(jokes[id+k]){
 if(!a.eggs.includes(id+k))a.eggs.push(id+k)
 return show(idx,id+k)
 }
 if(id==='leave')return finish()
 if(['claim','origin','term','cross'].includes(id))a[id]=k
 if(id==='witness')a.witness=k===0
 if(current.questions&&current.questions[k])a.asked.push(current.questions[k])
 if(id==='inspect')a.verified=k===0
 if(id==='deal')a.negotiated=k===1
 if(id==='terms')a.deal=k===0
 if(id==='search'&&a.sent.length)historyRows.push(['補提',selection()])
 build();show(script.findIndex(s=>s.id===id)+1)
}
function timing(){
 clearTimeout(timer)
 if(!demo||panel.open||document.hidden)return
 if(mode==='result'){if(page<2)timer=setTimeout(()=>report(page+1),page?8400:3300);return}
 if(mode!=='play')return
 if(!$('desk').hidden){timer=setTimeout(phoneDemo,3000);return}
 timer=setTimeout(()=>next(),Math.max(3400,current.line.length*130+current.buttons[0].length*74+900))
}
function toggleAuto(){demo=!demo;autoLabel();if(!$('desk').hidden)renderPhone();if(mode==='result')$('pauseResult').textContent=demo?'暫停展示':'繼續展示';timing()}
$('auto').onclick=toggleAuto
$('start').onclick=()=>start();$('demo').onclick=()=>start(true);$('resume').onclick=()=>start(false,saved())
c.onclick=()=>{if(mode==='play'&&performance.now()>blockTap&&current.buttons.length===1)next()}
document.addEventListener('keydown',e=>{
 if(mode!=='play'||panel.open||!$('desk').hidden||e.repeat)return
 if(/^[1234]$/.test(e.key))next(+e.key-1)
 if(e.key==='Enter'&&current.buttons.length===1&&e.target.tagName!=='BUTTON')next()
})
$('notes').onclick=()=>modal(head('我的庭訊筆記')+'<div class="sheet"><b>本金三十萬，七月一日起年息 5%</b><p>匯款能證明交付。再找找看，對方怎麼說這筆錢？有沒有答應哪一天還？</p><hr>補提資料　'+(selection()||'尚無')+a.sent.map(i=>thread(i)).join('')+'<p>前店長　'+(a.witness?'已聲請訊問':'未聲請訊問')+'</p>'+a.asked.map(q=>'<p>'+inquiries[q][2]+'</p>').join('')+(a.chatRead?'<blockquote>工作群組　'+workChat+'</blockquote>':'')+'</div>')
images.then(()=>{ready=true;title();$('loader').hidden=true;requestAnimationFrame(frame)}).catch(err=>{console.error(err);$('loader').textContent='畫面載入失敗，請重新整理。'})

