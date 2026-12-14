
let messagePage=0,picks=[]
const label=i=>phone[i][0]+' '+phone[i][1]
function selection(){return a.sent.map(label).join('、')}
function thread(i){
 let [,net,d,p]=phone[i],left='<p>'+d+'</p>',right='<p class="me">'+p+'</p>'
 return '<div class="chat"><small>陳志宏　·　'+label(i)+'</small>'+(i===3?right+left:left+right)+'</div>'
}
function openPhone(){paperSound();picks=[];messagePage=demo?1:0;$('desk').hidden=false;document.body.classList.add('working');renderPhone();timing()}
$('desk').addEventListener('click',event=>{
 const date=event.target.closest('button[data-page]')
 if(!date)return
 messagePage=Number(date.dataset.page)
 renderPhone()
 $('desk').querySelector('[aria-pressed="true"]').focus({preventScroll:true})
})
function renderPhone(){
 $('desk').innerHTML='<div class="folio"><div class="pair"><small>原告席　／　對話列印本</small><button onclick="toggleAuto()">'+(demo?'暫停展示':'自動')+'</button></div><b>選要交給法院的對話，可複選。</b><div class="dates">'+phone.map((_,i)=>'<button class="'+(messagePage===i?'dark':'')+'" aria-pressed="'+(messagePage===i)+'" data-page="'+i+'">'+(picks.includes(i)?'✓ ':'')+label(i)+'</button>').join('')+'</div>'+thread(messagePage)+'<button class="mark" onclick="selectMessage()">'+(picks.includes(messagePage)?'✓ 已選這頁，點此取消':'＋ 選取這頁')+'</button><div class="pair"><small>'+(picks.map(label).join('、')||'尚未選取')+'</small><button class="dark" onclick="submitPhone()">'+(picks.length?'提出 '+picks.length+' 頁':'不補提')+'</button></div></div>'
}
function selectMessage(){tick();picks=picks.includes(messagePage)?picks.filter(i=>i!==messagePage):[...picks,messagePage];renderPhone()}
function submitPhone(){a.sent=picks.slice().sort();$('desk').hidden=true;document.body.classList.remove('working');paperSound();next(0,true)}
function phoneDemo(){
 if([1,2].includes(messagePage)&&!picks.includes(messagePage))selectMessage()
 let i=[1,2].find(i=>!picks.includes(i))
 if(i===undefined)return submitPhone()
 messagePage=i;renderPhone();timing()
}
function finish(){
 if(!demoVisit)try{localStorage.removeItem(key)}catch{}
 switchMode('result');point({place:'outside',who:'E',line:''});report(0)
}
function witnessReasons(){
 const heard=q=>a.asked.includes(q)
 let text='許柏凱與被告在離職後發生加班費爭議，仍須核對他親自見聞的內容。'
 text+=heard('words')?'經追問，他區分了老闆的原話與自己的理解。被告只說「之後再處理」，沒有明說返還。':'他所述「之後再處理」意義不明，不能單憑他的理解認定雙方約定還款。'
 if(heard('there'))text+='收銀員較晚到場，所知來自轉述，無從獨立印證。'
 if(a.verified){
   text+='</p><p>然而，匯款後十七分鐘，被告就在工作群組指示「整筆要還他」，也明說不列股金、不分紅。被告確認訊息無誤，文中未提以退出為條件。這段話早於薪資爭議，又與證人所述記帳方式相符，配合匯款及七月催討，足認雙方約定返還。'
 }else if(heard('books')){
   text+='證人雖說記在應付款，但被告否認那是欠款，庭上也未核對帳冊或群組原文。僅憑記帳人的分類，尚難推知雙方約定。'
 }
 return '<p>'+text+'</p>'
}
function lessonFor(r){
 if(r==='deal')return '你讓步六萬元及利息，換得明確的分期條件。記得核對每期日期和逾期條款。'
 if(r==='full')return '五月十三日的簡訊同時確認收款與還款日期。下次只提出五月十二日的 LINE，比較利息從哪天起算。'
 if(r==='part')return (a.verified?'你追到了被告自己寫的還款指示，但裡面沒有確切日期。':'五月十二日的 LINE 交代了借款，卻沒提哪天還。')+'本金全獲准許，少了七、八月的利息。再看看匯款當天的簡訊。'
 if(!a.witness)return '匯款能證明錢有交付。下次找匯款前後的對話，或問前店長當天怎麼記帳。'
 if(a.asked.includes('books'))return '你問出了工作群組，卻沒有請法院核對。下次試著讓被告對他收款當天寫的話表示意見。'
 if(a.asked.includes('there'))return '你查出收銀員沒有親耳聽見。再往下問，店裡是根據什麼把這筆錢記進帳的？'
 if(a.asked.includes('words'))return '你釐清了「要還」是證人的推測。下一步可以追問，他為什麼會這樣記帳？'
 return '你請了證人，但「之後再處理」也可能是指結算。試著追問他如何對帳，找能核對的紀錄。'
}
function report(n){
 page=n;paperSound()
 const r=outcome(a),deal=r==='deal',win=r==='full',loss=r==='loss',part=r==='part'
 const title=deal?'和解筆錄':'民事簡易判決'
 const verdict={deal:'和解成立',full:'全部勝訴',part:'一部勝訴',loss:'原告敗訴'}[r]
 let order=deal?'被告願給付原告新臺幣貳拾肆萬元，自民國一百十五年十二月起至一百十六年二月止，按月於十五日前各給付捌萬元。如有一期未按時給付，其餘未到期部分視為全部到期。<p>原告其餘請求拋棄。</p>訴訟費用各自負擔。':loss?'原告之訴駁回。<p>訴訟費用由原告負擔。</p>':'被告應給付原告新臺幣參拾萬元，及自民國一百十五年'+(win?'七':'九')+'月一日起至清償日止，按週年利率百分之五計算之利息。'+(part?'<p>原告其餘之訴駁回。</p>':'')+'<p>訴訟費用由被告負擔。</p>'+(part?'本判決第一項':'本判決')+'得假執行。'
 let reasons=deal?'雙方在庭上合意以二十四萬元分期解決紛爭，和解與確定判決有同一效力。法院沒有認定這三十萬元究竟是借款或出資。':'被告不爭執收受三十萬元。四月曾談入股，'+(a.cross===0?'但被告自承出資表由他單方製作，未經原告確認。':'出資表上也沒有原告的簽名。')+'七月所說的「算」可能是清償，也可能是結算。'
 if(!deal){
 if(a.sent.includes(1))reasons+='<p>五月十二日，被告明說「借我三十萬週轉」，把入股留待日後再談。原告答應，隔天如數匯出，時間與金額均相符。</p>'
 if(a.witness)reasons+=witnessReasons()
 if(win)reasons+='<p>五月十三日的簡訊緊接著匯款，被告確認收款，並重申六月三十日全數匯回。這與按比例分擔盈虧的說法不合，足認雙方合意借貸並定有清償期。屆期未還，自七月一日起負遲延責任。</p>'
 if(part)reasons+='<p>以上足認兩造有借貸合意，但不足以認定六月底到期。被告七月十日收到催告信，返還期限至八月三十一日，已逾一個月。故准許自九月一日起算遲延利息。原告僅有七、八月的利息請求未獲准許，訴訟費用仍由被告負擔。</p>'
 if(loss)reasons+='<p>通話紀錄沒有談話內容，催告信是原告單方所寫。縱使被告未證明投資成立，仍須由原告證明雙方約好返還。本件僅能確認交付，借貸合意尚未證明，請求無理由。</p>'
 }
 const lesson=lessonFor(r)
 const extraEvidence=[...a.sent.map(label),a.witness&&'前店長證言',a.verified&&'工作群組'].filter(Boolean).join('、')||'無'
 const intro='<small>教學模擬　／　115 年度簡字第 386 號</small>'
 const end='<div class="pair"><button onclick="report(1)">回看'+(deal?'條款':'主文')+'</button><button onclick="journal(true)">對話回顧</button><button class="dark" onclick="start()">再開一次庭</button><button onclick="title()">回首頁</button></div>'
 $('result').innerHTML=(n===0?'<div class="mail"><p>'+(deal?'散庭後　·　領取筆錄':'十二月四日　·　宣判三天後，法院來信了')+'</p><button onclick="report(1)"><small>民事簡易庭　　115 年度簡字第 386 號</small><strong>收件人　林佑安</strong><span>拆閱'+title+'正本</span></button></div>':'<article>'+intro+'<h2>'+(n===1?title+'（節錄）':verdict)+'</h2>'+(n===1?'<small>原告　林佑安　　被告　陳志宏</small><h3>'+(deal?'和解成立內容':'主　文')+'</h3>'+order+'<div class="pair"><b>'+verdict+'</b><button class="dark" onclick="report(2)">'+(deal?'查看和解效果':'翻看判決理由')+' →</button></div>':'<h3>'+(deal?'和解的效力':'理由摘要')+'</h3>'+reasons+'<hr><small>本局追加調查　'+extraEvidence+'</small><blockquote>'+lesson+'</blockquote><b>法庭花絮　'+a.eggs.length+' / '+Object.keys(jokes).length+'</b><p>'+(a.eggs.map(i=>jokes[i][2]).join('　·　')||'你從入座到離庭都很守規矩。')+'</p><small>虛構案例，簡化證據評價供練習。花絮不影響裁判。<br>延伸閱讀　<a target="_blank" href="https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001">民法第 478 條</a>　<a target="_blank" href="https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0010001">民事訴訟法第 277、380 條</a></small>'+end)+'</article>')+(n<2&&(demoVisit||demo)?'<button id="pauseResult" onclick="toggleAuto()">'+(demo?'暫停展示':'繼續展示')+'</button>':'')
 $('result').scrollTop=0;timing()
}
