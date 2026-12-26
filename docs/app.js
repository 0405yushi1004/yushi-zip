const $=s=>document.querySelector(s)
const icons={
 grid:'<path fill="currentColor" stroke="none" d="M3 2h8v5H3zm10 0h8v5h-8zM3 9.5h8v5H3zm10 0h8v5h-8zM3 17h8v5H3zm10 0h8v5h-8z"/>',
 rows:'<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12" stroke-width="2.4"/>',
 chat:'<path d="M20.8 11c0 5-4 8.5-9 8.5-1.6 0-2.8-.2-4.3-.9L3 20l1.1-4A8.3 8.3 0 0 1 3 11c0-4.8 4-8.4 9-8.4S20.8 6.2 20.8 11Z"/><path d="M8 10.8h.2m3.7 0h.2m3.5 0h.2"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 filter:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
 heart:'<path d="M12 21 3 12Q-1 5 6 3 10 2 12 6 14 2 18 3 25 5 21 12Z"/>',
 arrow:'<path d="M5 19 19 5M6 5h13v13"/>',
 folder:'<path fill="var(--folder,#ffe486)" stroke-linejoin="miter" d="M2 6h2V4h6v2h10v2h2v12H2z"/><path d="M2 10h8V8h12"/>',
 thread:'<path d="M21 8Q19 2 12 2C-1 2-1 22 12 22 24 22 23 11 13 11 5 11 7 18 12 17 18 16 16 3 8 9"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>'
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const external=(url,txt)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+txt+'</a>'
const allowed=u=>/^https:\/\/(www\.)?threads\.(net|com)\//i.test(u)
let archive,posts,cat='全部',tag='',from='',to='',q='',cap=0,liked=false
const likeKey='yushiLikes'
let favorites=new Set()
try{favorites=new Set(JSON.parse(localStorage[likeKey]||'[]'))}catch{}
let cats,descriptions,extras,boardNotice=''
const colors=['#ffe29a','#ffc0d7','#a5dafa','#b4e5cd','#d0c4ff','#ffceac']
function picture(p){
 if(archive.demo&&p.photo!=null)return '<div class="thumb photo photo'+Number(p.photo)+'"></div>'
 const thumb=Yushi.preview(p)
 if(thumb)return thumb
 return '<div class="thumb paper"><div class="tile t'+(p.icon??extras[p.category]??1)+'"></div></div>'
}
function ui(){
 $('#brand').innerHTML=icon('folder')+' yushi.zip'
 const profile=archive.account?external('https://www.threads.com/@'+encodeURIComponent(archive.account),icon('thread')+' @'+esc(archive.account)+' '+icon('arrow')):'<button id="example">'+icon('thread')+' @'+esc(archive.account)+' '+icon('arrow')+'</button>'
 $('#tools').innerHTML='<button class="fav" aria-label="只看收藏" aria-pressed="'+liked+'">'+icon('heart')+'</button>'+profile
 if($('#example'))$('#example').onclick=()=>openDialog('<h2>Threads</h2><p>帳號尚未連結。設定完成後，這裡會直接開啟你的 Threads 個人頁。</p>')
 $('.fav').onclick=()=>{liked=!liked;$('.fav').setAttribute('aria-pressed',liked);render()}
 $('#hero').innerHTML='<h1 style="font-size:clamp(16px,4.5vw,30px);overflow-wrap:anywhere">ꕤꔛ‬꒰猫に関するすべて꒱ꔛ‬ꕤ‬</h1><div class="sub">Yushi.zip　 /　 0405</div><div class="tile t0"></div><div class="tile t1"></div><em>✦</em><em>✧</em>'
 $('.search').innerHTML='<label>'+icon('search')+'<input type="search" placeholder="搜尋貼文、關鍵字、標籤" aria-label="搜尋"></label><button class="filter" aria-label="日期與標籤" aria-expanded="'+!$('#options').hidden+'">'+icon('filter')+'</button>'
 $('input').value=q
 $('input').oninput=e=>{q=e.target.value;render()}
 $('.filter').onclick=()=>{$('#options').hidden=!$('#options').hidden;$('.filter').setAttribute('aria-expanded',!$('#options').hidden)}
 $('nav').innerHTML=[...new Set([...cats,...posts.map(p=>p.category)])].map((c,i)=>'<button data-cat="'+esc(c)+'" style="--folder:'+colors[i%6]+'">'+icon('folder')+'<span>'+esc(c)+'</span></button>').join('')
 document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;tag='';$('#options select').value='';render();$('#tagShelf').scrollLeft=0})
 const tags=Yushi.tags(posts.flatMap(p=>p.tags))
 $('#options').innerHTML='<label>起日<input type="date" value="'+from+'"></label><label>迄日<input type="date" value="'+to+'"></label><select aria-label="標籤"><option value="">全部標籤</option>'+tags.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select><button id="reset">清除篩選</button>'
 $('select').value=tag
 $('#options').onchange=()=>{const d=document.querySelectorAll('input[type=date]');from=d[0].value;to=d[1].value;tag=$('select').value;render()}
 $('#reset').onclick=reset
 render()
}
function reset(){tag=q=from=to='';cat='全部';liked=false;ui();$('#tagShelf').scrollLeft=0}
let layout='grid'
try{if(localStorage.yushiLayout==='rows')layout='rows'}catch{}
function tagLink(x){return '<button class="tag-link" data-tag="'+esc(x)+'" aria-pressed="'+(Yushi.key(tag)===Yushi.key(x))+'">#'+esc(x)+'</button>'}
function chooseTag(x){
 if($('dialog').open)$('dialog').close()
 tag=Yushi.key(tag)===Yushi.key(x)?'':x
 const select=$('#options select')
 select.value=[...select.options].find(o=>Yushi.key(o.value)===Yushi.key(tag))?.value||''
 render();$('#tagShelf').scrollLeft=0;$('#tagShelf').scrollIntoView({block:'nearest'})
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tag]');if(b)chooseTag(b.dataset.tag)})
function render(page=0){
 document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===cat))
 const result=posts.filter(p=>(!liked||favorites.has(p.id))&&(cat==='全部'||cat===p.category)&&(!tag||p.tags.some(x=>Yushi.key(x)===Yushi.key(tag)))&&(!from||p.date>=from)&&(!to||p.date<=to)&&Yushi.match(p,q))
 const shelf=$('#tagShelf')
 const visibleTags=Yushi.tags(posts.filter(x=>cat==='全部'||x.category===cat).flatMap(x=>x.tags))
 shelf.hidden=!visibleTags.length&&!tag
 shelf.innerHTML=(tag?'<button class="tag-link" data-tag="">清除篩選 ×</button>':'')+Yushi.tags([...(tag?[tag]:[]),...visibleTags]).map(tagLink).join('')
 const heading=liked?'我的收藏':cat!=='全部'?esc(cat):(cat==='全部'&&!q&&!tag&&!from&&!to?'最新更新':'篩選結果')
 const description=$('#folderDescription')
 description.textContent=descriptions[cat]||''
 description.hidden=!description.textContent
 $('#count').innerHTML='<strong>'+heading+'<i class="tile t'+(extras[cat]??4)+'"></i></strong><span>'+(archive.demo?'示範 ・ ':'')+result.length+' 篇</span><button class="board">'+icon('chat')+' 留言板</button>'
 $('#count').insertAdjacentHTML('beforeend','<div class="modes"><button aria-label="六宮格" data-mode="grid">'+icon('grid')+'</button><button aria-label="橫向清單" data-mode="rows">'+icon('rows')+'</button></div>')
 document.querySelectorAll('[data-mode]').forEach(b=>{
   b.setAttribute('aria-pressed',b.dataset.mode===layout)
   b.onclick=()=>{layout=b.dataset.mode;try{localStorage.yushiLayout=layout}catch{}render(page)}
 })
 $('.board').onclick=()=>board()
 const size=6, max=Math.max(1,Math.ceil(result.length/size))
 cap=Math.min(max-1,Math.max(0,page))
 const start=size*cap
 $('#list').className=layout
 $('#list').innerHTML=result.slice(start,start+size).map((p,k)=>{
 const i=start+k
 const preview=p.text?.trim()||''
 const autoTitle=preview && Array.from(preview.split(/\r?\n/)[0]).slice(0,42).join('')===p.title
 const body=autoTitle && (preview===p.title || Array.from(p.title).length>16)
 const title=body?'':p.title
 const shortText=(p.preview||(title && preview.startsWith(title)?preview.slice(title.length).trim():preview)).replace(/\s+/g,' ')
 const excerpt=shortText.match(/^(?:[^。！？!?]*[。！？!?]+[」』”’"]*){2}/u)?.[0]||shortText
 const info=excerpt?'<div class="excerpt">'+esc(excerpt)+'</div>':''
 return '<section class="entry" style="--tint:'+colors[Math.max(0,cats.indexOf(p.category))%6]+'"><button class="post" data-n="'+i+'">'+picture(p)+(p.media?.length>1?'<span class="multi">▧ '+p.media.length+'</span>':'')+'<div class="info"><small><b>'+esc(p.category)+'</b>　'+esc(p.date).replaceAll('-','.')+'</small>'+(title?'<h3>'+esc(title)+'</h3>':'')+info+'</div></button><div class="foot"><div class="tags">'+p.tags.map(tagLink).join('')+'</div><button class="respond" data-n="'+i+'">'+icon('chat')+'更正／補充</button></div><button class="like" aria-label="收藏貼文" aria-pressed="'+favorites.has(p.id)+'" data-n="'+i+'">'+icon('heart')+'</button></section>'}).join('')||(posts.length?'<div class="empty">沒有符合的貼文。<br><button onclick="reset()">查看全部</button></div>':'<div class="empty"><div class="tile t1" style="width:65px;margin:auto"></div>正在整理勇志的存檔。<br>'+external('https://www.threads.com/@'+encodeURIComponent(archive.account),'先到 Threads 看最新貼文 ↗')+'</div>')
 $('#list').onclick=e=>{const b=e.target.closest('button[data-n]');if(!b)return;const p=result[b.dataset.n];if(b.classList.contains('like')){favorites.has(p.id)?favorites.delete(p.id):favorites.add(p.id);try{localStorage[likeKey]=JSON.stringify([...favorites])}catch{}render(cap)}else if(b.classList.contains('respond'))board(p);else detail(p)}
 const pager=$('#pager')
 pager.hidden=max<=1
 pager.innerHTML='<button aria-label="上一頁" '+(!cap?'disabled':'')+'>‹ 上一頁</button><span>'+(cap+1)+' / '+max+'</span><button aria-label="下一頁" '+(cap>=max-1?'disabled':'')+'>下一頁 ›</button>'
 pager.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{render(cap+(i?1:-1));$('#count').scrollIntoView({block:'start'})})
}
function openDialog(html){$('article').innerHTML=html;if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0}
$('.close').onclick=()=>$('dialog').close()
$('dialog').onclose=()=>{$('article').replaceChildren()}
function sourceLinks(p){
 const credits=(p.credits||[]).map(c=>c.url?external(c.url,esc(c.name||new URL(c.url).hostname)+' ↗'):'<span>'+esc(c.name)+'</span>');
 const originals=(p.sources||[p]).filter(x=>allowed(x.url)).map((x,i)=>external(x.url,p.sources?esc((i+1)+'. '+(x.title||'Threads 原文'))+' ↗':'前往 Threads 原文 ↗'));
 return (credits.length?'<div class="source-links credits"><h3>來源</h3>'+[...new Set(credits)].join('')+'</div>':'')+
 (originals.length?'<div class="source-links">'+(p.sources?'<h3>收錄的原文</h3>':'')+originals.join('')+'</div>':'');
}
function detail(p){
 const media=(p.media||[]).filter(Yushi.validMedia).map(m=>m.video?'<video controls playsinline preload="metadata" src="'+m.src+'"></video>':'<img alt="'+esc(m.alt||'')+'" src="'+m.src+'">').join('')
 openDialog('<small>'+esc(Yushi.localTime(p).replace('T',' '))+'（台灣時間）　/　'+esc(p.category)+'</small><h2>'+esc(p.title)+'</h2><div class="detail-tags">'+p.tags.map(tagLink).join('')+'</div>'+(p.photo!=null?picture(p):media)+'<p>'+esc(p.text)+'</p>'+(p.pending?'<p>部分媒體尚未備份</p>':'')+sourceLinks(p)+'<button class="detail-board">'+icon('chat')+' 留言更正或補充</button>')
 $('.detail-board').onclick=()=>board(p)
}
const demoKey='yushiBoardV1'
let localNotes=[]
const boardUrl=()=>archive.comments?.url?.replace(/\/$/,'')||''
function configured(){
 return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(boardUrl()) && /^sb_publishable_[\w-]+$/.test(archive.comments?.key||'')
}
async function rpc(method, data){
 const res=await fetch(boardUrl()+'/rest/v1/rpc/'+method,{
  method:'POST',headers:{apikey:archive.comments.key,'Content-Type':'application/json'},
  body:JSON.stringify(data),signal:AbortSignal.timeout(14000)})
 if(!res.ok)throw Error('request failed')
 return res.json()
}
function board(p=null){
 const demo=archive.demo
 const live=configured()
 const local=demo?'<div class="notice">試用留言只保留在這部裝置，不會公開。</div>':
   live?'<div class="notice">暱稱可留空。留言經站主確認後公開，請勿填寫個人聯絡資料。</div>':
   '<div class="notice">站內留言尚未開通。可以先到 Threads 原文留言。</div>'
 const compose='<form id="compose"><div class="write-head"><div class="kinds"><label><input type="radio" name="kind" value="更正" checked><span>更正</span></label><label><input type="radio" name="kind" value="補充"><span>補充</span></label></div><input name="nickname" maxlength="24" placeholder="暱稱（選填）" aria-label="暱稱"></div><textarea name="message" maxlength="500" rows="3" required aria-label="留言內容" placeholder="哪裡需要修改？可以附上原句或影片時間。"></textarea><div class="sendrow"><small id="length">0 / 500</small><button class="send" type="submit">'+(demo?'試留一則':'送出留言')+'</button></div></form>'
 const subject=p?'<button class="subject" id="source">‹　'+esc(p.title)+'</button>':'<label class="choose">關聯貼文<select id="subject"><option value="">一般留言</option>'+posts.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.date)+' ・ '+esc(x.title)+'</option>').join('')+'</select></label>'
 openDialog('<section id="board"><h2>'+icon('chat')+(p?'更正與補充':'留言板')+'</h2>'+(boardNotice?'<p class="board-notice">'+esc(boardNotice)+'</p>':'')+subject+local+(demo||live?compose:'<div id="fallback"></div>')+'<div role="status" id="feedback"></div><div class="notes"></div></section>')
 if(p)$('#source').onclick=()=>detail(p)
 const root=$('#board'),form=$('#compose'),status=$('#feedback'),list=$('.notes')
 const which=()=>p||posts.find(x=>x.id===$('#subject').value)
 let request=0
 async function load(){
  const item=which()
  const id=item?.id||null
  if(!demo&&!live){
   $('#fallback').innerHTML=allowed(item?.url)?external(item.url,'到 Threads 原文留言 ↗'):external('https://www.threads.com/@'+encodeURIComponent(archive.account),'開啟 Threads 帳號 ↗')
   return
  }
  const seq=++request
  list.innerHTML='<small>正在讀取留言…</small>'
  try{
   const ids=item?.members||[id]; const received=demo?localNotes.filter(n=>!id||ids.includes(n.post_id)):(await Promise.all(ids.map(target=>rpc('yushi_read',{target})))).flat().sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,50)
   const notes=received.filter(n=>!n.post_id||posts.some(x=>x.id===n.post_id||x.members?.includes(n.post_id)))
   if(seq!==request||!root.isConnected)return
   list.innerHTML='<h3>'+(id?'這篇的留言':'近期留言')+'</h3>'+ (notes.map((n,i)=>{
    const target=posts.find(x=>x.id===n.post_id||x.members?.includes(n.post_id))
    return '<section class="note"><div><b>'+esc(n.kind)+'</b> '+esc(n.nickname||'匿名')+'<small>'+esc(new Date(n.created_at).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'}))+'</small></div>'+(!id&&target?'<button class="ref" data-ref="'+i+'">'+esc(target.title)+' ↗</button>':'')+'<p>'+esc(n.message)+'</p>'+(n.reply?'<p class="reply">站主回覆　'+esc(n.reply)+'</p>':'')+'</section>'
   }).join('')||'<small>還沒有留言。</small>')
   list.querySelectorAll('.ref').forEach(b=>b.onclick=()=>detail(posts.find(x=>x.id===notes[b.dataset.ref].post_id||x.members?.includes(notes[b.dataset.ref].post_id))))
  }catch{if(seq===request)list.innerHTML='<small>留言讀取失敗，請稍後再試。</small>'}
 }
 if(!p)$('#subject').onchange=()=>{status.textContent='';load()}
 if(form){
  const msg=form.elements.message,send=form.querySelector('.send')
  msg.oninput=()=>{$('#length').textContent=msg.value.length+' / 500';status.textContent=''}
  form.onchange=()=>{msg.placeholder=form.elements.kind.value==='更正'?'哪裡需要修改？可以附上原句或影片時間。':'想補充什麼？歡迎附上來源。'}
  form.onsubmit=async e=>{
   e.preventDefault()
   if(send.disabled)return
   const target=which()
   const note={post_id:target?.id||null,kind:form.elements.kind.value,nickname:form.elements.nickname.value.trim(),message:msg.value.trim()}
   if(!note.message){status.textContent='請先輸入留言內容。';return}
   send.disabled=true
   if(!p)$('#subject').disabled=true
   try{
    let saved=false
    if(demo){
     localNotes.unshift({...note,created_at:new Date().toISOString()})
     try{localStorage.setItem(demoKey,JSON.stringify(localNotes));saved=true}catch{}
    }else{
     const ok=await rpc('yushi_submit',{target:note.post_id,title:target?.title||'',display_name:note.nickname,category:note.kind,body_text:note.message})
     if(!ok){status.textContent='內容重複或送出太頻繁，請稍後再試。';return}
    }
    if(!root.isConnected)return
    msg.value='';msg.oninput()
    status.textContent=demo?(saved?'已保存在這部裝置。':'已試留，僅本次開啟有效。'):'已送出，待站主確認後公開。'
    await load()
   }catch{status.textContent='無法確認送出結果，內容已保留，請稍後再試。'}
   finally{send.disabled=false;if(!p&&root.isConnected)$('#subject').disabled=false}
  }
 }
 load()
}

async function start(){
 archive=await (await fetch('archive.json',{cache:'no-store'})).json()
 const edits=archive.demo?{}:await (await fetch('overrides.json',{cache:'no-store'})).json()
 let state=Yushi.clean; let offline=false; if(!archive.demo&&configured()){try{state=(await Yushi.load(archive)).state}catch{offline=true}}
 const list=Yushi.folders(state)
 cats=['全部',...list.map(f=>f.name)]
 descriptions=Object.assign(Object.create(null),Object.fromEntries(list.map(f=>[f.name,f.description])))
 extras=Object.assign(Object.create(null),Object.fromEntries(list.map((f,i)=>[f.name,[4,0,5,2,3,1][i%6]])))
 boardNotice=typeof state.boardNotice==='string'?state.boardNotice:''
 if(offline){$('#count').innerHTML='無法讀取最新存檔設定。<button onclick="location.reload()">重新載入</button>';return}
 posts=Yushi.build(archive,edits,state)
 ui()
}
start().catch(()=>$('#count').textContent='無法讀取存檔，請在網站開啟或稍後重試。')

