const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const clone=x=>JSON.parse(JSON.stringify(x));
let archive,overrides={},state,revision,session=null,posts=[],notes=[],page=0,busy=false,selected=new Set();
const PAGE=12,KEY='yushiOwnerSessionV1';
let noticeTimer;
function status(s=''){clearTimeout(noticeTimer);$('#status').textContent=s;if(s.startsWith('已儲存')||s==='留言已更新。')noticeTimer=setTimeout(()=>status(),3500)}
const dstatus=(s='')=>$('#dialogStatus').textContent=s;
const request=(path,options)=>Yushi.request(archive,path,options);
function keepSession(data){session=data;try{sessionStorage.setItem(KEY,JSON.stringify(data))}catch{}}
function clearSession(){session=null;try{sessionStorage.removeItem(KEY)}catch{}}
async function authToken(){
 if(!session?.access_token)throw Error('請重新登入');
 if(session.expires_at && session.expires_at*1000<Date.now()+45000){
  if(!session.refresh_token)throw Error('請重新登入');
  keepSession(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}));
 }
 return session.access_token;
}
const ownerRequest=async(path,options={})=>request(path,{...options,token:await authToken()});
async function enter(){
 const allowed=await ownerRequest('/rest/v1/rpc/yushi_owner_access',{method:'POST',body:{}});
 if(allowed!==true)throw Error('此帳號尚未取得站主管理權限，請確認已完成帳號綁定。');
 try{archive.approvedText=(await Yushi.inbox(archive)).map(x=>x.item)}catch{archive.approvedText=[]}
 const saved=await Yushi.load(archive);state=saved.state;revision=saved.revision;
 Composer.usage(true);$('#login').hidden=true;$('#workspace').hidden=false;status('');render();
}
function leave(){Backup.reset();inboxRows=[];$('#reviewItems').replaceChildren();clearSession();$('#editor').close();$('#notesList').replaceChildren();binSelection.clear();notes=[];$('#workspace').hidden=true;$('#login').hidden=false;selected.clear();$('#loginForm').reset()}
$('#loginForm').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;status('登入中…');
 try{keepSession(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:f.elements.email.value.trim(),password:f.elements.password.value}}));f.elements.password.value='';await enter()}
 catch(e){leave();status(/invalid login|invalid credentials/i.test(e.message)?'Email 或密碼不正確。':e.message)}
 finally{b.disabled=false}
};
$('#logout').onclick=async()=>{try{await ownerRequest('/auth/v1/logout',{method:'POST'})}catch{}leave();status('已登出。')};
async function save(next){
 if(busy)throw Error('正在儲存，請稍候');
 busy=true;try{
  const updated=await ownerRequest('/rest/v1/yushi_archive_edits?id=eq.1&revision=eq.'+encodeURIComponent(revision),{method:'PATCH',headers:{Prefer:'return=representation'},body:{state:next,revision:Number(revision)+1}});
  if(!Array.isArray(updated)||updated.length!==1)throw Error('儲存未完成：可能同時在其他裝置編輯，請重新整理後再試。');
  const previous=state;state=updated[0].state;Composer.tidy(previous,state);revision=updated[0].revision;status('已儲存，公開網站重新整理後即可看到。');render();
 }finally{busy=false}
}
function media(p){return Yushi.preview(p)||'<div class="thumb placeholder" aria-hidden="true">☁</div>'}
function matches(){
 const q=$('#search').value.trim().toLowerCase(),cat=$('#category').value,v=$('#visibility').value;
 return posts.filter(p=>(!cat||p.categoryId===cat)&&(v==='all'||v==='hidden'&&p.hidden||v==='visible'&&!p.hidden||v==='merged'&&p.groupId||v==='manual'&&p.manual&&!p.groupId)&&(!q||Yushi.match(p,q)));
}
function folderOptions(id,filter=false){
 const empty={...Yushi.blank,name:filter?'未分類':'留白（不分類）'};
 return [empty,...Yushi.folders(state)].map(f=>'<option value="'+esc(f.id)+'" '+(id===f.id?'selected':'')+'>'+esc(f.name)+'</option>').join('');
}
const binSelection=new Set();
let binPosts=[];
function tagForm(tags=[]){
 const hints=Yushi.tags(posts.flatMap(x=>x.tags)).slice(0,60);
 return '<label>子分類標籤<input name="keywords" maxlength="2000" placeholder="#簽售 #直播 #東京" value="'+esc(tags.map(t=>'#'+t).join(' '))+'"></label>'+
  '<small>用空格、逗號或 # 分隔。下方可點選已有標籤。</small>'+
  (hints.length?'<div class="tagHints">'+hints.map(t=>'<button type="button" data-suggest="'+esc(t)+'">#'+esc(t)+'</button>').join('')+'</div>':'');
}
$('#dialogContent').addEventListener('click',e=>{
 const b=e.target.closest('[data-suggest]');if(!b)return;
 const field=b.form.elements.keywords,tags=Yushi.parseTags(field.value),tag=b.dataset.suggest;
 const i=tags.findIndex(t=>Yushi.key(t)===Yushi.key(tag));
 if(i===-1)tags.push(tag);else tags.splice(i,1);
 field.value=tags.map(t=>'#'+t).join(' ');
});
function selectedPosts(){return posts.filter(p=>selected.has(String(p.id)))}
$('#batchTags').onclick=()=>{
 const items=selectedPosts();if(!items.length)return;
 settingsForm('為 '+items.length+' 篇貼文加標籤',tagForm(),'加入標籤',(next,f)=>{
  const tags=Yushi.parseTags(f.keywords.value);
  if(!tags.length)throw Error('請輸入至少一個標籤。');
  for(const p of items)editFor(next,p).tags=Yushi.tags([...p.tags,...tags]);
  return ()=>{selected.clear();render()};
 });
};
function dateForm(p){
 const value=Yushi.localTime(p);
 return '<fieldset class="editDate"><legend>存檔日期與時間（台灣時間）</legend><div class="row">'+
  '<label>日期<input type="date" name="archiveDate" required min="1900-01-01" max="9999-12-31" value="'+esc(value.slice(0,10))+'"></label>'+
  '<label>時間<input type="time" name="archiveClock" step="60" required value="'+esc(value.slice(11))+'"></label></div>'+
  '<small>補檔可改成素材發布日，首頁排序與日期篩選會跟著調整。</small>'+
  '<button type="button" id="originalDate">還原原始時間</button></fieldset>';
}
function showBin(){
 const bin=state.trash||{};
 binPosts=Object.keys(bin).length?Yushi.build(archive,overrides,state,{includeHidden:true,includeTrash:true}).filter(p=>bin[p.id]).sort((a,b)=>bin[a.id].expires.localeCompare(bin[b.id].expires)):[];
 const available=new Set(binPosts.map(p=>String(p.id)));
 for(const id of binSelection)if(!available.has(id))binSelection.delete(id);
 $('#trashList').innerHTML=binPosts.map(p=>{
  const end=new Date(bin[p.id].expires).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  return '<article class="panel binCard"><input type="checkbox" data-bin="'+esc(p.id)+'" aria-label="選取垃圾桶貼文" '+(binSelection.has(String(p.id))?'checked':'')+'><div><h3>'+esc(p.title)+'</h3><small>'+esc(p.date)+(p.groupId?' · 合併 '+p.members.length+' 篇':'')+'<br>還原期限（台灣時間） '+esc(end)+'</small><div class="row"><button data-restore="'+esc(p.id)+'">還原</button><button data-purge="'+esc(p.id)+'" class="danger">永久刪除</button></div></div></article>';
 }).join('')||'<p class="muted">垃圾桶是空的。</p>';
 updateBinSelection();
}
function updateBinSelection(){
 $('#checkTrash').disabled=!binPosts.length;
 $('#checkTrash').textContent=binSelection.size&&binSelection.size===binPosts.length?'取消全選':'全選';
 $('#restoreMany').disabled=$('#purgeMany').disabled=!binSelection.size;
}
function binAction(items,action){
 if(!items.length||busy)return;
 if(action==='trash'&&items.some(p=>archive.approvedText?.some(t=>(p.members||[p.id]).includes(t.id)))){status('純文字貼文請先拆開合併，再從「純文字待審」的「已通過」刪除。');return}
 const count=items.reduce((sum,p)=>sum+(p.members?.length||1),0);
 const label=action==='restore'?'還原':action==='purge'?'永久刪除':'移入垃圾桶';
 const note=action==='restore'?'還原後會回到原本的分類和顯示狀態。':action==='purge'?
 '永久刪除後無法還原。同步存檔將由排程清除。未共用的上傳檔案會在刪除或下次登入時清理。歷史版本可能保留副本。':'30 天內可從垃圾桶還原，逾期自動永久刪除。';
 const summary=items.slice(0,6).map(p=>'<li>'+esc(p.title)+(p.members?'（合併 '+p.members.length+' 篇）':'')+'</li>').join('');
 settingsForm(label+' · 共 '+count+' 篇原文',
  '<ul class="binNames">'+summary+(items.length>6?'<li>另有 '+(items.length-6)+' 筆</li>':'')+'</ul><div>'+note+'</div>'+
  (count>items.length?'<strong>合併貼文會整組處理，包含所有原文。只想刪一篇，請先拆回原貼文。</strong>':'')+
  '<small>不影響 Threads 原文。站內留言另由「留言管理」處理。</small>'+
  (action==='purge'?'<label class="row"><input type="checkbox" required name="sure">我知道永久刪除無法復原</label>':''),
  '確認'+label,(next)=>{
   next.trash??={};
   for(const p of items){
    if(action==='restore')delete next.trash[p.id];
    else if(action==='purge')next.trash[p.id].purge=true;
    else next.trash[p.id]={};
   }
   return ()=>{selected.clear();binSelection.clear();render()};
  });
}
$('#trashSelected').onclick=()=>binAction(selectedPosts(),'trash');
$('#checkTrash').onclick=()=>{
 if(binSelection.size===binPosts.length)binSelection.clear();
 else for(const p of binPosts)binSelection.add(String(p.id));
 showBin();
};
$('#trashList').onchange=e=>{
 const id=e.target.dataset.bin;if(!id)return;
 if(e.target.checked)binSelection.add(id);else binSelection.delete(id);
 updateBinSelection();
};
$('#trashList').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const id=b.dataset.restore||b.dataset.purge;
 binAction(binPosts.filter(p=>String(p.id)===id),b.dataset.restore?'restore':'purge');
};
$('#restoreMany').onclick=()=>binAction(binPosts.filter(p=>binSelection.has(String(p.id))),'restore');
$('#purgeMany').onclick=()=>binAction(binPosts.filter(p=>binSelection.has(String(p.id))),'purge');

function updateSelection(){
 $('#selectionCount').textContent='已選取 '+selected.size+' 篇';
 $('#batchTags').disabled=$('#trashSelected').disabled=$('#assignSelected').disabled=!selected.size;
 $('#mergeSelected').disabled=selected.size<2||selected.size>30||selectedPosts().some(p=>p.groupId||p.hidden);
}
function renderFolders(){
 const filter=$('#category'),old=filter.value;
 filter.innerHTML='<option value="">全部分類</option>'+folderOptions(old,true);
 const counts=new Map();
 for(const p of posts)if(!p.hidden)counts.set(p.categoryId,(counts.get(p.categoryId)||0)+1);
 $('#folderList').innerHTML=Yushi.folders(state).map(f=>
  '<section class="panel"><div><h3>'+esc(f.name)+'</h3><small>公開 '+(counts.get(f.id)||0)+' 篇</small></div>'+
  '<button data-folder="'+esc(f.id)+'" aria-label="編輯 '+esc(f.name)+'">編輯</button>'+
  '<p>'+esc(f.description||'尚未填寫說明')+'</p></section>').join('');
 drawFonts();
 $('#noticePreview').textContent=state.boardNotice||'尚未設定公告。公告會顯示在留言板和每篇貼文的留言區。';
}
function settingsForm(title,fields,label,apply){
 open(title,'<form id="settingForm" class="editor-form">'+fields+'<button type="submit" class="primary">'+esc(label)+'</button></form>');
 const form=$('#settingForm');
 form.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const submit=form.querySelector('[type=submit]');submit.disabled=true;dstatus('儲存中…');
  try{
   const next=clone(state),done=apply(next,form.elements);
   await save(next);if(done)done();$('#editor').close();
  }catch(error){dstatus(error.message);submit.disabled=false}
 };
}
function folderDialog(id){
 const list=Yushi.folders(state),item=list.find(f=>f.id===id);
 const key=name=>name.normalize('NFKC').trim().toLowerCase();
 settingsForm(item?'編輯分類':'新增分類',
  '<label>分類名稱<input name="folderName" required maxlength="60" value="'+esc(item?.name)+'" placeholder="例如：簽售直播"></label>'+
  '<label>分類說明<textarea name="description" rows="5" maxlength="800" placeholder="可換行、加上標籤，或留空">'+esc(item?.description)+'</textarea></label>'+
  '<small>'+(item?'改名會一併更新原有貼文的分類名稱。':'儲存後會在首頁新增資料夾。請到「貼文整理」選取貼文，再按「改分類」。')+'</small>',
  item?'儲存修改':'建立分類',(next,f)=>{
   const name=f.folderName.value.trim(),description=f.description.value.trim();
   if(!name||key(name)==='全部'||list.some(x=>x.id!==id&&key(x.name)===key(name)))throw Error('請使用不重複的分類名稱，並避開「全部」。');
   next.folders=list.map(x=>x.id===id?{...x,name,description}:x);
   if(!item)next.folders.push({id:'folder-'+crypto.randomUUID(),name,description});
  });
}
$('#folderList').onclick=e=>{const b=e.target.closest('[data-folder]');if(b)folderDialog(b.dataset.folder)};
$('#addFolder').onclick=()=>folderDialog();
$('#assignSelected').onclick=()=>{
 const ids=[...selected];if(!ids.length)return;
 settingsForm('更改 '+ids.length+' 篇貼文的分類',
  '<label>分類<select required name="destination"><option value="">請選擇分類</option>'+folderOptions()+'</select></label><small>選擇留白後，貼文仍可在「全部」和搜尋結果中找到。</small>',
  '儲存分類',(next,f)=>{
   for(const id of ids){const edit=editFor(next,posts.find(p=>String(p.id)===id));edit.categoryId=f.destination.value;delete edit.category}
   return ()=>{selected.clear();render()};
  });
};
$('#editNotice').onclick=()=>settingsForm('編輯留言板文字與公告',
 Object.entries(Yushi.prompts).map(([k,v],i)=>'<label>'+['留言板名稱','留言提問','輸入框提示','分享區標題'][i]+'<input name="'+k+'" maxlength="'+[12,100,160,40][i]+'" placeholder="'+esc(v)+'" value="'+esc(state.boardWords?.[k]??v)+'"></label>').join('')+
 '<small>欄位留空會恢復預設文字。</small>'+
 '<label>公告內容<textarea name="announcement" maxlength="800" rows="5" placeholder="例如：更正翻譯時，請附上原句或影片時間。">'+esc(state.boardNotice)+'</textarea></label>'+
 '<small>一般留言板和單篇留言區都會顯示。清空後儲存即可撤下公告。留言仍須經你核准才會公開。</small>',
 '儲存文字與公告',(next,f)=>{next.boardWords=Object.fromEntries(Object.entries(Yushi.prompts).map(([k,v])=>[k,f[k].value.trim()||v]));next.boardNotice=f.announcement.value.trim()});

function render(){
 posts=Yushi.build(archive,overrides,state,{includeHidden:true});
 renderFolders();showBin();
 const available=new Set(posts.map(p=>String(p.id)));selected=new Set([...selected].filter(id=>available.has(id)));
 $('#total').textContent='目前存檔 '+posts.length+' 篇';$('#merged').textContent='合併 '+posts.filter(x=>x.groupId).length+' 組';$('#hiddenCount').textContent='隱藏 '+posts.filter(p=>p.hidden).length+' 篇';
 const r=matches(),max=Math.max(1,Math.ceil(r.length/PAGE));page=Math.min(page,max-1);
 const visible=r.slice(page*PAGE,(page+1)*PAGE);
 $('#postList').innerHTML=visible.map(p=>'<article class="post'+(p.hidden?' hidden-post':'')+'">'+media(p)+'<div class="post-main">'+'<input type="checkbox" aria-label="選取貼文" data-select="'+esc(p.id)+'" '+(selected.has(String(p.id))?'checked':'')+'>'+'<div><small>'+esc(Yushi.localTime(p).replace('T',' '))+'</small><h3>'+esc(p.title||'（未命名）')+'</h3><span class="pill">'+esc(p.category||'未分類')+(p.groupId?' · 合併 '+p.members.length+' 篇':'')+(p.manual&&!p.groupId?' · 手動':'')+(p.hidden?' · 已隱藏':'')+'</span></div></div><small class="post-tags">'+esc(p.tags.map(t=>'#'+t).join(' '))+'</small><p>'+esc(p.preview||p.text)+'</p><div class="row"><button data-body="'+esc(p.id)+'">改內文</button><button data-edit="'+esc(p.id)+'">編輯'+(p.groupId?'合併':'')+'</button><button data-hide="'+esc(p.id)+'">'+(p.hidden?'恢復':'隱藏')+'</button><button class="danger" data-trash="'+esc(p.id)+'">刪除</button></div>'+(p.groupId?'<button data-split="'+esc(p.id)+'">拆回原貼文</button>':'')+'</article>').join('')||'<p class="muted">沒有符合的貼文。</p>';
 const go=n=>{page=n-1;render();$('#adminJump').scrollIntoView({block:'start'})};
 pagePicker($('#adminJump'),page+1,max,go);
 pagePicker($('#pager'),page+1,max,go);

 updateSelection();
}
$('#search').oninput=$('#category').onchange=$('#visibility').onchange=()=>{page=0;render()};
Moments.player($('#notesList'),ownerRequest);
$('#postList').onchange=e=>{if(e.target.dataset.select){e.target.checked?selected.add(e.target.dataset.select):selected.delete(e.target.dataset.select);updateSelection()}};
$('#selectVisible').onclick=()=>{matches().slice(page*PAGE,(page+1)*PAGE).forEach(p=>selected.add(String(p.id)));render()};
$('#clearSelection').onclick=()=>{selected.clear();render()};
function groupFor(next,p){return next.groups.find(g=>String(g.id)===String(p.groupId))}
function editFor(next,p){if(p.groupId){const g=groupFor(next,p);g.edit??={};return g.edit}next.edits[p.id]??={};return next.edits[p.id]}
$('#postList').onclick=async e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const id=b.dataset.body||b.dataset.edit||b.dataset.hide||b.dataset.split||b.dataset.trash,p=posts.find(x=>String(x.id)===id);if(!p)return;
 if(archive.approvedText?.some(t=>t.id===p.id)&&!p.groupId&&(b.dataset.trash||b.dataset.hide)){
  $('#reviewState').value='visible';$('#reviewQuery').value=p.date;$('[data-tab=inbox]').click();status('請在純文字待審區選擇隱藏或刪除。');return
 }
 if(b.dataset.trash){binAction([p],"trash");return}
 if(b.dataset.body){editBody(p);return}
 if(b.dataset.edit){editDialog(p);return}
 const next=clone(state);
 if(b.dataset.hide){editFor(next,p).hidden=!p.hidden}
 else if(b.dataset.split){if(!confirm('確定拆回 '+p.members.length+' 篇原始貼文？原貼文的手動修改會保留，合併專用文字與封面會移除。'))return;next.groups=next.groups.filter(g=>String(g.id)!==String(p.groupId))}
 try{b.disabled=true;await save(next)}catch(e){status(e.message);b.disabled=false}
};
let posting=false;
function open(title,content){$('#editor').scrollTop=0;$('#dialogTitle').textContent=title;$('#dialogContent').innerHTML=content;dstatus();$('#editor').showModal()}
$('#closeDialog').onclick=()=>{if(!busy&&!posting)$('#editor').close()};
$('#editor').addEventListener('cancel',e=>{if(busy||posting)e.preventDefault()});
function originals(ids){const all=Yushi.build(archive,overrides,{...state,groups:[]},{includeHidden:true});return ids.map(id=>all.find(p=>String(p.id)===String(id))).filter(Boolean)}
$('#newPost').onclick=()=>{
 const id='8'+Date.now()+Array.from(crypto.getRandomValues(new Uint8Array(15)),n=>n%10).join('');
 const clock=Yushi.localTime({timestamp:new Date().toISOString()});
 editDialog({id,title:'',text:'',manual:true,date:clock.slice(0,10),timestamp:clock+':00+08:00',sourceTime:clock,
  categoryId:$('#category').value||Yushi.blank.id,media:[],tags:[]},false,[],true);
};
function bodyFields(merged,auto){
 return '<label>完整內文<textarea name="text" maxlength="30000" rows="8" placeholder="寫下想放進存檔的內文"></textarea></label>'+
  (merged?'<label class="row"><input type="checkbox" name="autoText" '+(auto?'checked':'')+'> 依合併順序自動串接原文</label><small id="bodyMode" role="status"></small>':'')+
  '<label>一兩句預覽<textarea name="preview" maxlength="300" rows="2" placeholder="留空就會用內文自動產生預覽"></textarea></label>'+
  '<small>預覽留空會跟著內文更新。修改只會顯示在這個網站，不影響 Threads 原文。</small>';
}
function bindBody(f,p,ids){
 const {text,preview,autoText}=f.elements;
 text.value=(autoText&&!autoText.checked?groupFor(state,p)?.edit?.text:null)??p.text??'';
 preview.value=p.preview??'';
 if(!autoText)return;
 text.insertAdjacentHTML('beforebegin','<small>各篇之間用單獨一行 --- 分開，上下各留一空行。每段跟著對應的照片或影片。</small>');
 if(autoText.checked)text.value=originals(ids).map(x=>x.text||x.title).join('\n\n---\n\n');
 if(!autoText.checked&&!text.value.includes('\n\n---\n\n')&&text.value.split(/\n\n+/).length===ids.length)text.value=text.value.split(/\n\n+/).join('\n\n---\n\n');
 let draft=autoText.checked?null:text.value;
 const hint=()=>$('#bodyMode').textContent=autoText.checked?'可直接改內文，打字後會自動切換為手動編輯。':'正在使用手動內文，調整順序和後續同步都會保留你的文字。';
 text.oninput=()=>{draft=text.value;autoText.checked=false;hint()};
 autoText.onchange=()=>{
  if(autoText.checked){
   if(draft!==null&&!confirm('要改回自動串接原文嗎？儲存後會取代手動修改的內文。')){autoText.checked=false;return}
   text.value=originals(ids).map(x=>x.text||x.title||'').join('\n\n---\n\n');
  }else if(draft!==null)text.value=draft;
  hint();
 };
 hint();
}
function saveBody(f,edit,p,newGroup=false){
 const {preview,autoText,text}=f.elements;
 if(preview.value.trim()!==(p.preview||'')||newGroup)edit.preview=preview.value.trim();
 if(autoText?.checked)delete edit.text;
 else if(autoText||text.value!==(p.text??''))edit.text=text.value;
}
function editBody(p){
 const merged=!!p.groupId;
 open('修改內文','<form id="editorForm" class="editor-form"><strong style="overflow-wrap:anywhere">'+esc(p.title)+'</strong>'+
  bodyFields(merged,merged&&groupFor(state,p)?.edit?.text==null)+
  '<div class="dialog-actions"><button type="submit" class="primary">儲存修改</button></div></form>');
 const f=$('#editorForm');
 bindBody(f,p,p.members);
 f.onsubmit=async e=>{
  e.preventDefault();if(busy||posting)return;
  const next=clone(state);
  posting=true;f.inert=true;dstatus('儲存中…');
  try{saveBody(f,editFor(next,p),p);await save(next);$('#editor').close()}
  catch(err){dstatus(err.message)}
  finally{posting=false;f.inert=false}
 };
}
function editDialog(p,newGroup=false,order=[],creating=false){
 const merged=newGroup||!!p.groupId;
 const ids=merged?(newGroup?order:[...p.members]):[];
 const groupEdit=merged&&!newGroup?groupFor(state,p)?.edit||{}:{};
 const before=merged?groupEdit:state.edits[p.id]||{};
 open(creating?'新增貼文':newGroup?'合併貼文':merged?'編輯合併貼文':'編輯貼文',
  '<form id="editorForm" class="editor-form">'+(merged?'<div><label>原始貼文順序（使用 ↑ ↓ 排列）</label><div class="ordered" id="ordered"></div></div>':'')+
  '<label>標題<input name="title" maxlength="150" required value="'+esc(p.title||'')+'"></label><label>分類<select name="category">'+folderOptions(p.categoryId)+'</select></label>'+bodyFields(merged,groupEdit.text==null)+Composer.formMarkup+dateForm(p)+tagForm(p.tags)+
  '<div class="dialog-actions"><button type="submit" class="primary">'+(creating?'發布到網站':newGroup?'儲存合併':'儲存修改')+'</button>'+((creating||newGroup||p.manual&&!merged)?'':'<button type="button" id="resetEdit">還原自動內容</button>')+'</div></form>');
 const f=$('#editorForm');
 bindBody(f,p,ids);
 const writeMedia=Composer.attach(f,p,before,creating);
 const firstTime=Yushi.localTime(p);
 let restored=false;
 $('#originalDate').onclick=()=>{
  const original=merged?Yushi.localTime(originals(ids)[0]):p.sourceTime;
  f.elements.archiveDate.value=original.slice(0,10);f.elements.archiveClock.value=original.slice(11);restored=true;
 };
 f.elements.archiveDate.oninput=f.elements.archiveClock.oninput=()=>{restored=false};
 function drawOrder(){if(!merged)return;$('#ordered').innerHTML=originals(ids).map((x,i)=>'<div class="row"><span>'+esc(x.date)+'　'+esc(x.title)+'</span><button type="button" data-move="'+i+'" data-delta="-1" '+(!i?'disabled':'')+'>↑</button><button type="button" data-move="'+i+'" data-delta="1" '+(i===ids.length-1?'disabled':'')+'>↓</button></div>').join('');if(f.elements.autoText.checked)f.elements.text.value=originals(ids).map(x=>x.text||x.title).join('\n\n---\n\n')}
 if(merged){$('#ordered').onclick=e=>{const b=e.target.closest('[data-move]');if(!b)return;const i=Number(b.dataset.move),j=i+Number(b.dataset.delta);if(!f.elements.autoText.checked){
 const parts=f.elements.text.value.split('\n\n---\n\n');
 if(parts.length!==ids.length){dstatus('請先用空行、---、空行分隔各篇內文，再調整順序。');return}
 ;[parts[i],parts[j]]=[parts[j],parts[i]];f.elements.text.value=parts.join('\n\n---\n\n')
 }
 [ids[i],ids[j]]=[ids[j],ids[i]];drawOrder()};drawOrder()}
 f.onsubmit=async e=>{e.preventDefault();if(posting||busy)return;
  const btn=f.querySelector('[type=submit]');posting=true;f.inert=true;btn.disabled=true;$('#closeDialog').disabled=true;dstatus('儲存中…');try{
  const next=clone(state);let edit;
  if(newGroup){const g={id:String(ids[0]),members:ids,edit:{}};next.groups.push(g);edit=g.edit}
  else{edit=editFor(next,p);if(merged)groupFor(next,p).members=ids}
  const clock=f.elements.archiveDate.value+'T'+f.elements.archiveClock.value;
  if(creating){edit.created=clock+':00+08:00';edit.categoryId=f.elements.category.value;edit.tags=Yushi.parseTags(f.elements.keywords.value)}
  else if(restored)delete edit.archiveTime;
  else if(clock!==firstTime||newGroup)edit.archiveTime=clock;
  const labels=Yushi.parseTags(f.elements.keywords.value);
  if(f.elements.keywords.value!==p.tags.map(t=>'#'+t).join(' '))edit.tags=labels;
  const title=f.elements.title.value.trim();if(!title)throw Error('請輸入標題');
  if(title!==p.title||newGroup)edit.title=title;
  if(f.elements.category.value!==p.categoryId||newGroup){edit.categoryId=f.elements.category.value;delete edit.category}
  saveBody(f,edit,p,newGroup);
  await writeMedia(edit);
  dstatus('儲存中…');await save(next);
  if(creating){$('#search').value='';$('#category').value='';$('#visibility').value='all';page=0;status('已發布到網站。')}
  if(newGroup||creating){selected.clear();render()}$('#editor').close();
 }catch(e){dstatus(e.message);$('#dialogStatus').scrollIntoView({block:'nearest'})}
 finally{posting=false;f.inert=false;btn.disabled=false;$('#closeDialog').disabled=false}};
 const reset=$('#resetEdit');if(reset)reset.onclick=async()=>{if(!confirm('清除這篇的手動標題、內文、分類、標籤、時間、預覽與封面設定？'))return;const next=clone(state),edit=editFor(next,p);for(const k of ['title','text','preview','category','categoryId','cover','frame','poster','posterThumb','archiveTime','tags'])delete edit[k];try{await save(next);$('#editor').close()}catch(e){dstatus(e.message)}};
}
$('#mergeSelected').onclick=()=>{const ids=[...selected],members=originals(ids);if(members.length<2||members.length>30)return;const p={...members[0],text:members.map(x=>x.text||x.title).join('\n\n---\n\n'),tags:Yushi.tags(members.flatMap(x=>x.tags)),media:[...new Map(members.flatMap(x=>x.media).map(m=>[m.src,m])).values()]};editDialog(p,true,ids)};
async function getNotes(append=false){const data=await ownerRequest('/rest/v1/rpc/yushi_admin_notes',{method:'POST',body:{before_id:append?notes.at(-1)?.id||null:null}});notes=append?[...notes,...data]:data;$('#moreNotes').hidden=data.length<100;renderNotes()}
function renderNotes(){
 const v=$('#noteFilter').value;const rows=notes.filter(n=>v==='all'||v==='shares'&&n.kind==='分享'||v==='approved'&&n.approved||v==='pending'&&!n.approved);
 $('#notesList').innerHTML=rows.map(n=>'<article class="note" data-note="'+esc(n.id)+'"><small>'+esc(new Date(n.created_at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}))+' · '+esc(n.kind)+' · '+(n.approved?'已公開':'待確認／已隱藏')+'</small><h3>'+esc(n.nickname||'匿名')+'</h3><small>'+esc(n.post_title||'一般留言')+'</small><p>'+esc(n.message)+'</p>'+Moments.media(n)+'<label>站主回覆<textarea maxlength="500" rows="2">'+esc(n.reply||'')+'</textarea></label><div class="row"><button data-action="'+(n.approved?'hide':'approve')+'" class="'+(n.approved?'':'primary')+'">'+(n.approved?'隱藏':'核准公開')+'</button><button data-action="reply">儲存回覆</button><button data-action="delete" class="danger">刪除</button></div></article>').join('')||'<p class="muted">沒有符合的留言。</p>';
}
$('#notesList').onclick=async e=>{const b=e.target.closest('button[data-action]');if(!b)return;const root=b.closest('[data-note]'),a=b.dataset.action;if(a==='delete'&&!confirm('確定永久刪除這則留言？'))return;b.disabled=true;try{const ok=await ownerRequest('/rest/v1/rpc/yushi_moderate_note',{method:'POST',body:{note_id:Number(root.dataset.note),action:a,reply_text:root.querySelector('textarea').value}});if(!ok)throw Error('未能更新留言');const clip=notes.find(n=>String(n.id)===root.dataset.note)?.video_path;
 let info='留言已更新。';
 if(a==='delete'&&Moments.pathOK(clip)){
  try{await ownerRequest(Moments.bucket,{method:'DELETE',body:{prefixes:[clip]}})}
  catch{info='已刪除留言，影片已無法公開讀取，但儲存空間尚未釋放。'}
 }
 await getNotes();status(info)}catch(e){status(e.message);b.disabled=false}};
$('#noteFilter').onchange=renderNotes;$('#refreshNotes').onclick=()=>getNotes().catch(e=>status(e.message));$('#moreNotes').onclick=()=>getNotes(true).catch(e=>status(e.message));
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));for(const k of ['posts','notes','folders','trash','inbox','backup'])$('#'+k+'Panel').hidden=b.dataset.tab!==k;status();if(b.dataset.tab==='backup')Backup.open();if(b.dataset.tab==='inbox')loadInbox();if(b.dataset.tab==='notes')getNotes().catch(e=>status(e.message))});
function drawFonts(){
 $('#fontChoices').innerHTML=Yushi.fonts.map((name,i)=>'<label class="fontDemo"><span><input type="radio" name="jpFont" value="'+i+'" '+(Number(state.headingFont||0)===i?'checked':'')+'> '+(name||'原字體 · 加寬間距')+'</span><b style="font-family:'+name+'">ꕤꔛ꒰猫に関するすべて꒱ꔛꕤ</b></label>').join('')
}
$('#saveFont').onclick=()=>save({...state,headingFont:Number($('[name=jpFont]:checked').value)}).catch(e=>status(e.message));
let inboxRows=[],reviewPage=1;
async function loadInbox(){
 $('#reviewItems').replaceChildren();$('#reviewCount').textContent='讀取中…';
 try{const data=await Yushi.inbox(archive,await authToken(),'status=neq.deleted');if(!session)return;inboxRows=data;reviewPage=1;drawInbox()}
 catch(e){$('#reviewCount').textContent='讀取失敗，請重試。'}
}
function drawInbox(){
 const q=Yushi.key($('#reviewQuery').value.trim());
 const rows=inboxRows.filter(r=>r.status===$('#reviewState').value&&Yushi.key(r.item.date+' '+r.item.text).includes(q));
 const pages=Math.max(1,Math.ceil(rows.length/12));
 reviewPage=Math.min(pages,reviewPage);
 $('#reviewCount').textContent=rows.length+' 篇';
 pagePicker($('#reviewPages'),reviewPage,pages,n=>{reviewPage=n;drawInbox()});
 $('#reviewItems').innerHTML=rows.slice((reviewPage-1)*12,reviewPage*12).map(({item:x,id,status:s})=>'<div class="panel"><small>'+esc(x.date)+'</small><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.text)+'</p>'+(x.replies||[]).map(r=>'<p>作者補充 ・ '+esc(r.text||'附有媒體')+'</p>').join('')+'<div class="row" data-review="'+esc(id)+'">'+(s==='visible'?'':'<button class="primary" data-choice="visible">公開</button>')+(s==='hidden'?'':'<button data-choice="hidden">隱藏</button>')+'<button class="danger" data-choice="deleted">刪除</button></div></div>').join('')||'<p>這個狀態下沒有符合的貼文。</p>';
}
$('#reviewQuery').oninput=$('#reviewState').onchange=()=>{reviewPage=1;drawInbox()};
$('#reloadInbox').onclick=loadInbox;
$('#reviewItems').onclick=async e=>{
 const b=e.target.closest('[data-choice]');if(!b||busy)return;
 const id=b.parentElement.dataset.review,choice=b.dataset.choice,row=inboxRows.find(r=>r.id===id);
 if(state.groups.some(g=>g.members.includes(id))){status('請先在貼文整理拆開合併貼文。');return}
 if(choice==='deleted'&&!confirm('永久刪除這篇文字存檔並停止再次匯入？Threads 原文會保留。'))return;
 b.parentElement.inert=true;
 try{
 const result=await ownerRequest('/rest/v1/yushi_inbox?id=eq.'+id+'&status=eq.'+row.status,{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:choice}});
 if(result?.length!==1)throw Error('請重新讀取後再試');
 row.status=choice;if(choice==='deleted')inboxRows=inboxRows.filter(x=>x.id!==id);
 archive.approvedText=inboxRows.filter(r=>r.status==='visible').map(r=>r.item);
 drawInbox();render();status('已儲存審核結果。')
 }catch(err){status(err.message);b.parentElement.inert=false}
};

async function start(){
 archive=await (await fetch('archive.json',{cache:'no-store'})).json();overrides=await (await fetch('overrides.json',{cache:'no-store'})).json();

 try{const old=JSON.parse(sessionStorage.getItem(KEY)||'null');if(old?.access_token){session=old;await enter()}}catch(e){leave();status(e.message)}
}
start().catch(e=>status('無法讀取存檔：'+e.message));
