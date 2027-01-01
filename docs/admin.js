const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const clone=x=>JSON.parse(JSON.stringify(x));
let archive,overrides={},state,revision,session=null,posts=[],notes=[],page=0,busy=false,selected=new Set();
const PAGE=12,KEY='yushiOwnerSessionV1';
let noticeTimer;
function status(s=''){clearTimeout(noticeTimer);$('#status').textContent=s;if(s.startsWith('已儲存')||s==='留言已更新。')noticeTimer=setTimeout(()=>status(),3500)}
const dstatus=(s='')=>$('#dialogStatus').textContent=s;
const request=(path,options)=>Yushi.request(archive,path,options);
const DEVICE='yushi-zip.owner.device.v1',LIFETIME=30*86400000;
let rememberedUntil=0,refreshing=null,epoch=0;
function deviceSession(){
 try{
  const data=JSON.parse(localStorage.getItem(DEVICE)||'null');
  if(data?.until>Date.now()&&data.refresh_token)return data;
  if(data)localStorage.removeItem(DEVICE);
 }catch{}
 return null;
}
function remember(data){
 if(!rememberedUntil)return;
 try{
  if(!data.refresh_token)throw Error();
  localStorage.setItem(DEVICE,JSON.stringify({refresh_token:data.refresh_token,until:rememberedUntil}));
 }catch{
  rememberedUntil=0;status('這個瀏覽器無法保持登入，這次只在此分頁登入。');
 }
}
function keepSession(data){
 session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:data.expires_at||Math.floor(Date.now()/1000)+(data.expires_in||3600)};
 remember(session);
 try{sessionStorage.setItem(KEY,JSON.stringify({...session,until:rememberedUntil}))}catch{}
}
function clearSession(forget=true){
 epoch++;session=null;refreshing=null;rememberedUntil=0;
 try{sessionStorage.removeItem(KEY)}catch{}
 try{if(forget)localStorage.removeItem(DEVICE)}catch{}
}
window.addEventListener('storage',e=>{
 if(rememberedUntil&&e.key===DEVICE&&!e.newValue){leave(false);status('這台裝置已登出。')}
});
async function authToken(){
 if(rememberedUntil&&rememberedUntil<=Date.now()){clearSession();throw Error('保持登入已到期，請重新登入。')}
 if(session?.access_token&&(!session.expires_at||session.expires_at*1000>Date.now()+45000))return session.access_token;
 if(!session?.refresh_token)throw Error('請重新登入');
 if(refreshing)return refreshing;
 const current=epoch;
 const refresh=async()=>{
  if(epoch!==current)throw Error('請重新登入');
  const token=rememberedUntil?deviceSession()?.refresh_token:session.refresh_token;
  if(!token)throw Error('請重新登入');
  const data=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:token}});
  if(epoch!==current)throw Error('請重新登入');
  keepSession(data);return session.access_token;
 };
 refreshing=rememberedUntil&&navigator.locks?navigator.locks.request(DEVICE,refresh):refresh();
 try{return await refreshing}finally{if(current===epoch)refreshing=null}
}
const ownerRequest=async(path,options={})=>request(path,{...options,token:await authToken()});
async function enter(){
 const allowed=await ownerRequest('/rest/v1/rpc/yushi_owner_access',{method:'POST',body:{}});
 if(allowed!==true)throw Error('此帳號尚未取得站主管理權限，請確認已完成帳號綁定。');
 try{archive.approvedText=(await Yushi.inbox(archive)).map(x=>x.item)}catch{archive.approvedText=[]}
 const saved=await Yushi.load(archive);state=saved.state;revision=saved.revision;
 Composer.usage(true);$('#login').hidden=true;$('#workspace').hidden=false;status('');render();
 if(location.hash==='#history'||location.hash==='#stats'||location.hash==='#pins')$('[data-tab="'+location.hash.slice(1)+'"]').click();
 if(location.hash==='#inbox')$('[data-tab="inbox"]').click();
 if(location.hash.startsWith('#edit=')||location.hash.startsWith('#thumb=')){
  try{openRequestedPost()}catch{status('無法開啟這篇貼文，請重新整理再試。')}
 }
}
// Resolve the original against current membership only after owner verification.
function openRequestedPost(){
 const params=new URLSearchParams(location.hash.slice(1))
 const solo=params.has('thumb'),id=params.get(solo?'thumb':'edit')
 const target=posts.find(p=>String(p.id)===id||p.members?.some(member=>String(member)===id))
 if(!target){status('找不到這篇貼文，可能已移到回收桶或尚未同步。');return}
 $('#search').value='';$('#category').value='';$('#visibility').value='all'
 page=Math.floor(posts.indexOf(target)/PAGE)
 render(false)
 const button=Array.from($('#postList').querySelectorAll('[data-edit]')).find(el=>el.dataset.edit===String(target.id))
 button?.closest('article')?.scrollIntoView({block:'center'})
 if(solo){
  editOriginalThumbnail(target,id,Number(params.get('slot')))
  history.replaceState(null,'',location.pathname+location.search)
  return
 }
 editDialog(target)
 if(target.members){
  const index=target.members.findIndex(member=>String(member)===id)
  const part=document.querySelectorAll('#storyBlocks .storyBlock')[index]
  if(part){
   part.style.outline='2px solid #99c1de'
   part.style.borderRadius='10px'
   $('#dialogTitle').textContent='編輯合併貼文 · 第 '+(index+1)+' 篇'
   part.scrollIntoView({block:'center'})
  }
 }
 history.replaceState(null,'',location.pathname+location.search)
}
function leave(forget=true){clearDeskData();Backup.reset();inboxRows=[];$('#reviewItems').replaceChildren();clearSession(forget);$('#editor').close();$('#notesList').replaceChildren();binSelection.clear();notes=[];$('#workspace').hidden=true;$('#login').hidden=false;selected.clear();$('#loginForm').reset()}
$('#loginForm').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;status('登入中…');
 const email=f.elements.email.value.trim(),stay=!!f.elements.remember?.checked;
 try{
  const data=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password:f.elements.password.value}});
  clearSession();keepSession(data);await enter();
  if(stay){
   rememberedUntil=Date.now()+LIFETIME;keepSession(session);
   if(window.PasswordCredential&&navigator.credentials?.store){
    try{navigator.credentials.store(new PasswordCredential(f)).catch(()=>{})}catch{}
   }
  }
  f.elements.password.value='';
 }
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
function media(p){
 const still=!p.poster&&!p.cover&&Yushi.coverThumbs(p)[0];
 return Yushi.preview(still?{...p,poster:still}:p)||'<div class="thumb placeholder" aria-hidden="true">☁</div>'}
$('#dayMode').onchange=async e=>{
 const select=e.target,next=clone(state),old=Yushi.dayMode(state)
 if(busy||!confirm('要改用「'+select.selectedOptions[0].textContent+'」嗎？未手動編輯的自動合併會重新整理，已手動儲存的合併組不變。')){
  select.value=old;return
 }
 next.dayMode=select.value
 select.disabled=true
 try{page=0;await save(next)}catch(err){select.value=old;status(err.message)}
 finally{select.disabled=false}
}
let dayReviews=[];
function showDayReviews(){
 dayReviews=Yushi.reviewDays(archive,state).sort((a,b)=>b.autoDay.localeCompare(a.autoDay));
 const choices=$('#dayChoices'),prior=choices.value;
 $('#reviewDays').hidden=!dayReviews.length;
 $('#daySummary').textContent='同日未合併 · '+dayReviews.reduce((sum,g)=>sum+g.members.length,0)+' 篇';
 choices.innerHTML=dayReviews.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.autoDay)+' · '+g.members.length+' 篇</option>').join('');
 if(dayReviews.some(g=>g.id===prior))choices.value=prior;
}
$('#showDay').onclick=()=>{
 const group=dayReviews.find(g=>g.id===$('#dayChoices').value);
 if(!group||busy)return;
 if(selected.size&&!confirm('查看這一天會清除目前的勾選，要繼續嗎？'))return;
 selected.clear();
 $('#search').value='';$('#category').value='';$('#visibility').value='reviewDay';
 page=0;render(false);$('#postList').scrollIntoView({block:'start'});
};
$('#dayChoices').onchange=()=>{
 if($('#visibility').value==='reviewDay'){page=0;$('#visibility').value='all';render(false)}
};
function matches(){
 const q=$('#search').value.trim().toLowerCase(),cat=$('#category').value,v=$('#visibility').value;
 if(v==='reviewDay'){
  const ids=dayReviews.find(g=>g.id===$('#dayChoices').value)?.members||[];
  return posts.filter(p=>ids.includes(String(p.id))&&(!cat||Yushi.inFolder(p,cat))&&(!q||Yushi.match(p,q)));
 }
 return posts.filter(p=>(!cat||Yushi.inFolder(p,cat))&&(v==='all'||v==='hidden'&&p.hidden||v==='visible'&&!p.hidden||v==='autoDay'&&p.autoDay||v==='merged'&&p.groupId||v==='manual'&&p.manual&&!p.groupId)&&(!q||Yushi.match(p,q)));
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
 return '<fieldset class="editDate"><legend>存檔日期</legend><div class="row">'+
  '<label>日期<input type="date" name="archiveDate" required min="1900-01-01" max="9999-12-31" value="'+esc(value.slice(0,10))+'"></label>'+
  '</div>'+
  '<small>補檔可改成素材發布日，存檔排序與日期篩選會跟著調整。</small>'+
  '<button type="button" id="originalDate">還原原始日期</button></fieldset>';
}
function showBin(){
 const bin=state.trash||{};
 binPosts=Object.keys(bin).length?Yushi.build(archive,overrides,state,{includeHidden:true,includeTrash:true}).filter(p=>bin[p.id]).sort((a,b)=>bin[a.id].expires.localeCompare(bin[b.id].expires)):[];
 const available=new Set(binPosts.map(p=>String(p.id)));
 for(const id of binSelection)if(!available.has(id))binSelection.delete(id);
 $('#trashList').innerHTML=binPosts.map(p=>{
  const end=new Date(bin[p.id].expires).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  return '<article class="panel binCard"><input type="checkbox" data-bin="'+esc(p.id)+'" aria-label="選取垃圾桶貼文" '+(binSelection.has(String(p.id))?'checked':'')+'><div><h3>'+esc(p.title)+'</h3><small>'+esc(p.date)+(p.autoDay?' · 同日自動合併 '+p.members.length+' 篇 · '+esc(p.autoDay):p.groupId?' · 合併 '+p.members.length+' 篇':'')+'<br>還原期限（台灣時間） '+esc(end)+'</small><div class="row"><button data-restore="'+esc(p.id)+'">還原</button><button data-purge="'+esc(p.id)+'" class="danger">永久刪除</button></div></div></article>';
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
 if(action==='trash'&&items.some(p=>archive.approvedText?.some(t=>(p.members||[p.id]).includes(t.id)))){status('合併中的純文字可在「編輯合併貼文」勾選移除。獨立的純文字請從「純文字待審」的「已通過」刪除。');return}
 const count=items.reduce((sum,p)=>sum+(p.members?.length||1),0);
 const label=action==='restore'?'還原':action==='purge'?'永久刪除':'移入垃圾桶';
 const note=action==='restore'?'還原後會回到原本的分類和顯示狀態。':action==='purge'?
 '永久刪除後無法還原。同步存檔將由排程清除。未共用的上傳檔案會在刪除或下次登入時清理。歷史版本可能保留副本。':'30 天內可從垃圾桶還原，逾期自動永久刪除。';
 const summary=items.slice(0,6).map(p=>'<li>'+esc(p.title)+(p.members?'（合併 '+p.members.length+' 篇）':'')+'</li>').join('');
 settingsForm(label+' · 共 '+count+' 篇原文',
  '<ul class="binNames">'+summary+(items.length>6?'<li>另有 '+(items.length-6)+' 筆</li>':'')+'</ul><div>'+note+'</div>'+
  (count>items.length?'<strong>合併貼文會整組處理，包含所有原文。只想刪其中幾篇，請取消並到「編輯合併貼文」勾選。</strong>':'')+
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
 const plan=mergeItems();
 const merge=$('#mergeSelected');
 merge.disabled=selected.size<2||plan.ids.length>30||plan.items.some(p=>p.hidden);
 merge.textContent=plan.groups.length?'繼續合併':'合併貼文';
 if(plan.groups.length)$('#selectionCount').textContent+='（共 '+plan.ids.length+' 篇原文）';
 if(plan.ids.length>30)$('#selectionCount').textContent+='，最多 30 篇原文';
 else if(plan.items.some(p=>p.hidden))$('#selectionCount').textContent+='，請先恢復隱藏貼文';
}
function renderFolders(){
 const filter=$('#category'),old=filter.value;
 filter.innerHTML='<option value="">全部分類</option>'+folderOptions(old,true);
 const counts=new Map();
 for(const p of posts)if(!p.hidden)for(const id of p.dayFolders||[p.categoryId])counts.set(id,(counts.get(id)||0)+1);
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

function render(rebuild=true){
 if(rebuild){
  posts=Yushi.build(archive,overrides,state,{includeHidden:true});
  showDayReviews();
  const review=$('#visibility option[value="reviewDay"]');
  review.hidden=!dayReviews.length;
  if(review.hidden&&review.selected)$('#visibility').value='all';
 }
 $('#dayMode').value=Yushi.dayMode(state);
 renderFolders();showBin();
 const available=new Set(posts.map(p=>String(p.id)));selected=new Set([...selected].filter(id=>available.has(id)));
 $('#total').textContent='目前存檔 '+posts.length+' 篇';$('#merged').textContent='合併 '+posts.filter(x=>x.groupId).length+' 組';$('#hiddenCount').textContent='隱藏 '+posts.filter(p=>p.hidden).length+' 篇';
 const r=matches(),max=Math.max(1,Math.ceil(r.length/PAGE));page=Math.min(page,max-1);
 const visible=r.slice(page*PAGE,(page+1)*PAGE);
 $('#postList').innerHTML=visible.map(p=>'<article class="post'+(p.hidden?' hidden-post':'')+'"><button type="button" class="editThumb" data-thumb="'+esc(p.id)+'">'+media(p)+'<span>'+(p.groupId?'整組縮圖':'單篇縮圖')+'</span></button><div class="post-main">'+'<input type="checkbox" aria-label="選取貼文" data-select="'+esc(p.id)+'" '+(selected.has(String(p.id))?'checked':'')+'>'+'<div><small>'+esc(p.date)+'</small><h3>'+esc(p.title||'（未命名）')+'</h3><span class="pill">'+esc(p.category||'未分類')+(p.autoDay?' · 同日自動合併 '+p.members.length+' 篇 · '+esc(p.autoDay):p.groupId?' · 合併 '+p.members.length+' 篇':'')+(p.manual&&!p.groupId?' · 手動':'')+(p.hidden?' · 已隱藏':'')+'</span></div></div><small class="post-tags">'+esc(p.tags.map(t=>'#'+t).join(' '))+'</small><p>'+esc(displayText({text:p.preview})||(p.parts||[p]).map(x=>displayText(x)).filter(Boolean).join(' '))+'</p><div class="row">'+(p.groupId?'<button data-originals="'+esc(p.id)+'" aria-haspopup="dialog">單篇縮圖</button>':'')+'<button data-body="'+esc(p.id)+'">改內文</button><button data-edit="'+esc(p.id)+'">編輯'+(p.groupId?'合併':'')+'</button><button data-hide="'+esc(p.id)+'">'+(p.hidden?'恢復':'隱藏')+'</button><button class="danger" data-trash="'+esc(p.id)+'">刪除</button></div>'+(p.groupId?'<button data-split="'+esc(p.id)+'">拆回原貼文</button>':'')+'</article>').join('')||'<p class="muted">沒有符合的貼文。</p>';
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
 const id=b.dataset.originals||b.dataset.thumb||b.dataset.body||b.dataset.edit||b.dataset.hide||b.dataset.split||b.dataset.trash,p=posts.find(x=>String(x.id)===id);if(!p)return;
 if(archive.approvedText?.some(t=>t.id===p.id)&&!p.groupId&&(b.dataset.trash||b.dataset.hide)){
  $('#reviewState').value='visible';$('#reviewQuery').value=p.date;$('[data-tab=inbox]').click();status('請在純文字待審區選擇隱藏或刪除。');return
 }
 if(b.dataset.trash){binAction([p],"trash");return}
 if(b.dataset.body){editBody(p);return}
 if(b.dataset.originals&&p.groupId){
  Yushi.chooseThumbnail(p,originals(p.members),member=>{
   if(member&&session&&!busy)editOriginalThumbnail(p,member)
  })
  return
 }
 if(b.dataset.thumb){editOriginalThumbnail(p,id,undefined,!!p.groupId);return}
 if(b.dataset.edit){editDialog(p);return}
 const next=clone(state);
 if(b.dataset.hide){editFor(next,p).hidden=!p.hidden}
 else if(b.dataset.split){if(!confirm('確定拆回 '+p.members.length+' 篇原始貼文？原貼文的手動修改會保留，合併專用文字與封面會移除。這些原文之後不會再自動合併。'))return;for(const member of p.members)(next.daySeparate??={})[member]=true;
 next.groups=next.groups.filter(g=>String(g.id)!==String(p.groupId))}
 try{b.disabled=true;await save(next)}catch(e){status(e.message);b.disabled=false}
};
let posting=false;
function open(title,content){$('#editor').scrollTop=0;$('#dialogTitle').textContent=title;$('#dialogContent').innerHTML=content;dstatus();$('#editor').showModal()}
$('#closeDialog').onclick=()=>{if(!busy&&!posting)$('#editor').close()};
$('#editor').addEventListener('cancel',e=>{if(busy||posting)e.preventDefault()});
function originals(ids){return Yushi.unmerged(archive,overrides,state,ids)}
$('#newPost').onclick=()=>{
 const id='8'+Date.now()+Array.from(crypto.getRandomValues(new Uint8Array(15)),n=>n%10).join('');
 const clock=Yushi.localTime({timestamp:new Date().toISOString()});
 editDialog({id,title:'',text:'',manual:true,date:clock.slice(0,10),timestamp:clock+':00+08:00',sourceTime:clock,
  categoryId:$('#category').value||Yushi.blank.id,media:[],tags:[]},false,[],true);
};
function bodyFields(merged){
 return '<section class="fullStory"><strong>完整內文</strong>'+
  (merged?'<label class="row"><input type="checkbox" name="autoText"> 跟隨各篇原文</label><small id="bodyMode"></small>':'')+
  '<div id="storyBlocks"></div></section>'+
  '<label>一兩句預覽<textarea name="preview" maxlength="300" rows="2" placeholder="留空就會用內文自動產生預覽"></textarea></label>'+
  '<small>修改只會顯示在網站，不影響 Threads 原文。沒有修改過的段落會繼續同步。</small>';
}
function inlineMedia(part){
 const media=(part.media||[]).filter(Yushi.validMedia).map(m=>m.video?
  '<video controls playsinline preload="none" src="'+esc(m.src)+'"></video>':
  '<img loading="lazy" src="'+esc(m.src)+'" alt="">').join('');
 const link=part.pending&&/^https:\/\/(www\.)?threads\.(com|net)\//i.test(part.url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(part.url)+'">查看尚未備份的媒體 ↗</a>':'';
 return media||link?'<div class="inlineMedia">'+media+link+'</div>':'';
}
function displayText(part,collect){
 const text=part.text||''
 // Strip only URLs that can be recovered as safe source links.
 let found=false
 const result=text.replace(/(?:https?:\/\/|www\.|(?=\b(?:x\.com|twitter\.com|threads\.(?:com|net)|instagram\.com|youtu\.be|youtube\.com|xhslink\.com)\/))[\w.~-]+(?::\d+)?(?:[/?#](?:(?!https?:\/\/)[A-Za-z0-9_~.\-:/?#@!$&'()*+,;=%])*)?/gi,raw=>{
  const value=raw.replace(/[.,;:!?)']+$/,'')
  const href=Yushi.safeUrl(/^https?:\/\//i.test(value)?value:'https://'+value)
  if(!href)return raw
  found=true
  if(collect)collect(href)
  return raw.slice(value.length)
 })
 if(!found)return text
 return result.replace(/（\s*）|\(\s*\)|【\s*】|\[\s*\]/g,'')
  .replace(/^[ \t]*(?:[>＞↗🔗]+|(?:來源|出處|原址|原連結|cr)\s*[:：]?)\s*$/gim,'')
  .replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()
}
function bindBody(f,p,ids){
 const sources=new Map();
 function splitLinks(input,box,caption){
  const raw=input.value,urls=[];
  const clean=displayText({text:raw},u=>urls.push(u));
  if(!urls.length)return;
  input.value=clean;
  const rows=urls.map(url=>{
   const row=document.createElement('label'),field=document.createElement('input');
   row.textContent='來源 · '+caption;field.type='url';field.value=url;field.placeholder='移除網址請留白';
   row.append(field);box.append(row);return field;
  });
  sources.set(input,()=>{
   if(input.value===clean&&rows.every((el,i)=>el.value===urls[i]))return raw;
   const values=rows.map(el=>el.value.trim()).filter(Boolean);
   if(values.some(v=>!Yushi.safeUrl(v)))throw Error('請填入有效的 http 或 https 來源網址');
   return [input.value,...values].filter(Boolean).join('\\n');
  });
 }

 f.elements.preview.value=p.preview??'';
 const auto=f.elements.autoText, parents=auto?originals(ids):[p];
 const blocks=$('#storyBlocks'),edited=new Map((p.parts||[]).filter(b=>!b.reply&&b.id!=null).map(b=>[String(b.id),b.text]));
 const nodes=new Map(),fields=[],updates=[];
 for(const [index,parent] of parents.entries()){
  const id=String(parent.id),box=document.createElement('div');
  box.className='storyBlock';nodes.set(id,box);
  const parts=parent.parts||[{text:parent.text,media:parent.media}];
  for(const [j,part] of parts.entries()){
   const label=document.createElement('label');
   const caption=part.reply?'作者補充 '+j:auto?'第 '+(index+1)+' 篇':'內文';
   label.innerHTML='<span>'+caption+'</span>'+inlineMedia(part);
   const input=document.createElement('textarea');
   input.rows=part.reply?2:auto?4:6;input.maxLength=30000;
   input.placeholder='輸入內文';input.value=part.text??'';
   if(part.reply){
    input.dataset.reply=String(part.id);
    updates.push({input,id,key:String(part.id),initial:input.value,original:part.originalText??''});
   }else{
    input.name=index===0?'text':'text_'+id;
    const original=auto?(parent.text||parent.title||''):parent.text||'';
    input.value=auto?(edited.get(id)??original):original;
    fields.push({input,id,original,draft:input.value});
   }
   label.append(input);box.append(label);splitLinks(input,box,part.reply?'作者補充 '+j:'內文');
  }
  blocks.append(box);
 }
 if(auto){
  const hint=()=>$('#bodyMode').textContent=auto.checked?'可直接修改，補充會跟著原文移動。':'已修改的段落會保留，其他段落繼續同步。';
  auto.checked=fields.every(x=>x.input.value===displayText({text:x.original}));
  for(const field of fields)field.input.oninput=()=>{
   field.draft=field.input.value;auto.checked=fields.every(x=>x.input.value===displayText({text:x.original}));hint();
  };
  auto.onchange=()=>{
   if(auto.checked&&!confirm('要恢復各篇原文嗎？作者補充仍會保留。')){auto.checked=false;return}
   for(const x of fields)x.input.value=auto.checked?displayText({text:x.original}):displayText({text:x.draft});
   hint();
  };
  hint()
 }
 f.arrange=()=>ids.forEach((key,i)=>{
  const node=nodes.get(String(key));
  node.querySelector('span').textContent='第 '+(i+1)+' 篇';blocks.append(node);
 });
 f.writeStory=(edit,next)=>{
  const prior=Array.from(sources.keys(),el=>[el,el.value]);
  try{
   for(const [el,readValue] of sources)el.value=readValue();
  if(auto){
   delete edit.text;
   const caps=Object.fromEntries(fields.filter(x=>x.input.value!==x.original).map(x=>[x.id,x.input.value]));
   if(Object.keys(caps).length)edit.captions=caps;else delete edit.captions;
  }else if(fields[0].input.value!==fields[0].original)edit.text=fields[0].input.value;
  for(const x of updates){
   if(x.input.value===x.initial)continue;
   const owner=next.edits[x.id]??={};
   const replies=owner.replyText??={};
   if(x.input.value===x.original)delete replies[x.key];else replies[x.key]=x.input.value;
   if(!Object.keys(replies).length)delete owner.replyText;
  }
  }finally{for(const [el,v] of prior)el.value=v}
 };
}
function saveBody(f,edit,p,next,newGroup=false){
 const preview=f.elements.preview.value.trim();
 if(preview!==(p.preview||'')||newGroup)edit.preview=preview;
 f.writeStory(edit,next);
}
function editBody(p){
 const merged=!!p.groupId;
 open('修改內文','<form id="editorForm" class="editor-form"><strong style="overflow-wrap:anywhere">'+esc(p.title)+'</strong>'+
  bodyFields(merged)+
  '<div class="dialog-actions"><button type="submit" class="primary">儲存修改</button></div></form>');
 const f=$('#editorForm');
 bindBody(f,p,p.members);
 f.onsubmit=async e=>{
  e.preventDefault();if(busy||posting)return;
  const next=clone(state);
  posting=true;f.inert=true;dstatus('儲存中…');
  try{saveBody(f,editFor(next,p),p,next);await save(next);$('#editor').close()}
  catch(err){dstatus(err.message)}
  finally{posting=false;f.inert=false}
 };
}
function removeMembers(next,p,marked,trash,originalMap){
 const g=groupFor(next,p),e=g.edit,keep=g.members.map(String).filter(id=>!marked.has(id));
 if(!keep.length)throw Error('請至少保留一篇。');
 const single=keep.length===1;
 delete g.autoDay;
 for(const id of single?[...marked,...keep]:marked)(next.daySeparate??={})[id]=true;
 for(const id of marked){
  if(trash)(next.trash??={})[id]={};
  const old=originalMap.get(id);
  if(e.title===old.title)e.title=originalMap.get(keep[0]).title;
  if(e.preview&&e.preview===old.preview)delete e.preview;
 }
 for(const id of single?[...marked,keep[0]]:marked){
  if(e.captions?.[id]!=null){
   (next.edits[id]??={}).text=e.captions[id];delete e.captions[id];
  }
 }
 if(!Object.keys(e.captions||{}).length)delete e.captions;
 const media=new Set([...keep.flatMap(id=>originalMap.get(id).media),...(e.uploads||[])].map(m=>m.src));
 for(const id of keep)for(const m of Yushi.coverThumbs(originalMap.get(id)))media.add(m.src);
 if(e.cover&&!media.has(e.cover))delete e.cover;
 if(e.frame&&e.frame.src!==e.poster&&!media.has(e.frame.src))delete e.frame;
 g.members=keep;
 if(!keep.includes(String(g.id)))g.id=keep[0];
 if(!single)return;
 const id=keep[0],own=next.edits[id]||{},merged={...own,...e,hidden:!!p.hidden};
 const posters=[...(own.savedPosters||[]),...(e.savedPosters||[])];
 if(own.poster&&e.poster!==own.poster&&(e.poster||e.cover)){
  posters.push({src:own.poster,thumb:own.posterThumb,frame:own.frame});
  if(!e.poster){delete merged.poster;delete merged.posterThumb}
 }
 const unique=items=>[...new Map(items.map(m=>[m.src,m])).values()];
 if(posters.length)merged.savedPosters=unique(posters);
 if(e.uploads)merged.uploads=unique([...(own.uploads||[]),...e.uploads]);
 if(e.credits)merged.credits=[...e.credits,...(own.credits||[])];
 next.edits[id]=merged;
 next.groups=next.groups.filter(x=>x!==g);
}
// A group and its first original may share an ID. Keep their write targets explicit.
function editOriginalThumbnail(target,id,slot,whole=false){
 const p=whole?target:originals([id])[0]
 if(!p){status('找不到這篇原文。');return}
 const existing=(whole?groupFor(state,p)?.edit:state.edits?.[id])||{}
 if(!whole&&!p.frame&&!p.cover&&!p.poster){
  if(target.poster?.still&&target.poster.src===p.featureThumb)p.frame=target.frame
  else if(Number.isInteger(slot)&&p.media[slot])p.cover=p.media[slot].src
 }
 open(whole?'編輯整組縮圖':'編輯單篇縮圖','<form id="editorForm" class="editor-form"><small>'+esc(p.date)+' · '+esc(p.title||'首頁精選')+'</small>'+
  (!whole&&target.groupId?'<small>只調整這一篇，合併組的封面不變。</small>':'')+
  Composer.formMarkup+'<div class="dialog-actions"><button type="submit" class="primary">儲存縮圖</button></div></form>')
 const f=$('#editorForm')
 const write=Composer.attach(f,p,existing,false,true)
 f.onsubmit=async event=>{
  event.preventDefault()
  if(busy||posting)return
  posting=true;f.inert=true;$('#closeDialog').disabled=true;dstatus('儲存中…')
  try{
   const next=clone(state),edit=whole?editFor(next,p):(next.edits[id]??={})
   await write(edit)
   if(JSON.stringify(edit)===JSON.stringify(existing)){$('#editor').close();return}
   // A merged archive may inherit the first member's original default cover.
   if(!whole&&target.groupId&&edit.groupDefaultCover===undefined)edit.groupDefaultCover=existing.cover??p.cover??''
   await save(next)
   $('#editor').close();status(whole?'整組縮圖已儲存。':target.groupId?'單篇縮圖已儲存，整組封面不變。':'單篇縮圖已儲存。')
  }catch(e){dstatus(e.message||'無法儲存，請再試一次。')}
  finally{posting=false;f.inert=false;$('#closeDialog').disabled=false}
 }
}
function editDialog(p,newGroup=false,order=[],creating=false){
 const merged=newGroup||!!p.groupId;
 const ids=merged?(newGroup?order:[...p.members]):[];
 const groupEdit=newGroup?p.mergeDraft:merged?groupFor(state,p)?.edit||{}:{};
 const before=merged?groupEdit:state.edits[p.id]||{};
 open(creating?'新增貼文':newGroup?(p.priorGroups.length?'繼續合併':'合併貼文'):merged?'編輯合併貼文':'編輯貼文',
  '<form id="editorForm" class="editor-form">'+(merged?'<div><label>原始貼文順序（使用 ↑ ↓ 排列）</label>'+(newGroup&&p.priorGroups.length?'<p class="mergeHint">合併後共 '+ids.length+' 篇原文。日期採最早發文日，標題、分類和封面沿用第一組，可在下方調整。</p>':'')+'<div class="ordered" id="ordered"></div>'+ (newGroup?'':'<small>勾選想刪除或移出的原文，儲存時才會生效。</small><div id="partial" hidden><strong id="partCount" aria-live="polite"></strong><select id="partAction" aria-label="處理勾選的原文"><option value="trash">移入垃圾桶（保留 30 天）</option><option value="release">移出合併，保留為獨立貼文</option></select></div>')+'</div>':'')+
  '<label>標題<input name="title" maxlength="150" required value="'+esc(p.title||'')+'"></label><label>分類<select name="category">'+folderOptions(p.categoryId)+'</select></label>'+bodyFields(merged)+Composer.formMarkup+dateForm(p)+tagForm(p.tags)+
  '<div class="dialog-actions"><button type="button" id="jumpCover">編輯縮圖</button><button type="submit" class="primary">'+(creating?'發布到網站':newGroup?'儲存合併':'儲存修改')+'</button>'+((creating||newGroup||p.manual&&!merged)?'':'<button type="button" id="resetEdit">還原自動內容</button>')+'</div></form>');
 const f=$('#editorForm');
 bindBody(f,p,ids);
 const writeMedia=Composer.attach(f,p,before,creating);
 $('#jumpCover').onclick=()=>{
  $('#coverTools').scrollIntoView({block:'start'});
  ($('#cropArea').hidden?$('#pickPoster'):$('#cropView')).focus({preventScroll:true});
 };
 const firstTime=Yushi.localTime(p);
 let restored=false;
 $('#originalDate').onclick=()=>{
  const original=merged?Yushi.earliestPublication(originals(ids))?.date||firstTime:p.sourceTime;
  f.elements.archiveDate.value=original.slice(0,10);restored=true;
 };
 f.elements.archiveDate.oninput=()=>{restored=false};
 const originalMap=new Map((merged?originals(ids):[]).map(x=>[String(x.id),x]));
 const marked=new Set();
 function markRows(){
  const count=marked.size,trash=$('#partAction').value==='trash';
  $('#partial').hidden=!count;
  $('#partCount').textContent='已選 '+count+' 篇 ・ '+(count===ids.length?'請至少保留一篇':ids.length-count===1?'剩下的一篇會獨立顯示':'保留 '+(ids.length-count)+' 篇合併');
  f.querySelector('[type=submit]').textContent=count?'儲存並'+(trash?'移入垃圾桶':'移出合併')+'（'+count+' 篇）':'儲存修改';
  f.querySelectorAll('[data-member]').forEach((box,i)=>{
   const chosen=marked.has(box.dataset.member);box.checked=chosen;
   box.closest('.row').classList.toggle('partMarked',chosen);
   const block=$('#storyBlocks').children[i];
   block.classList.toggle('partMarked',chosen);
   block.querySelector('span').textContent='第 '+(i+1)+' 篇'+(chosen?(trash?' ・ 將移入垃圾桶':' ・ 將獨立顯示'):'');
  });
 }
 if(merged&&!newGroup){
  $('#ordered').onchange=event=>{
   const id=event.target.dataset.member;if(!id)return;
   if(event.target.checked)marked.add(id);else marked.delete(id);
   markRows()
  };
  $('#partAction').onchange=markRows;
 }
 function drawOrder(){if(!merged)return;$('#ordered').innerHTML=ids.map(id=>originalMap.get(String(id))).map((x,i)=>'<div class="row">'+(newGroup?'':'<input type="checkbox" data-member="'+esc(x.id)+'" aria-label="選取第 '+(i+1)+' 篇 '+esc(x.title)+'">')+'<span>'+esc(x.date)+'　'+esc(x.title)+'</span><button type="button" data-move="'+i+'" data-delta="-1" '+(!i?'disabled':'')+'>↑</button><button type="button" data-move="'+i+'" data-delta="1" '+(i===ids.length-1?'disabled':'')+'>↓</button></div>').join('');f.arrange();if(!newGroup)markRows()}
 if(merged){$('#ordered').onclick=e=>{
  const b=e.target.closest('[data-move]');if(!b)return;
  const i=Number(b.dataset.move),j=i+Number(b.dataset.delta);
  [ids[i],ids[j]]=[ids[j],ids[i]];drawOrder()
 };drawOrder()}
 f.onsubmit=async e=>{e.preventDefault();if(posting||busy)return;
  const trash=marked.size&&$('#partAction').value==='trash';
  if(marked.size){
   if(marked.size>=ids.length){dstatus('請至少保留一篇。整組刪除請回貼文列表操作。');$('#partial').scrollIntoView({block:'center'});return}
   const names=ids.map((id,i)=>marked.has(String(id))?'第 '+(i+1)+' 篇 ・ '+Yushi.clip(originalMap.get(String(id)).title,32):'').filter(Boolean);
   if(!confirm('確定將以下 '+marked.size+' 篇'+(trash?'移入垃圾桶？30 天內可還原為獨立貼文。':'移出合併？各篇將依原本的公開設定獨立顯示。')+'不影響 Threads 原文。\n\n'+names.join('\n')))return;
  }
  const btn=f.querySelector('[type=submit]');posting=true;f.inert=true;btn.disabled=true;$('#closeDialog').disabled=true;dstatus('儲存中…');try{
  const next=clone(state);let edit;
  if(newGroup){
   next.groups=next.groups.filter(g=>!p.priorGroups.includes(String(g.id)));
   const g={id:p.priorGroups[0]||String(ids[0]),members:[...ids],byPublication:true,edit:clone(p.mergeDraft)};
   next.groups.push(g);edit=g.edit
  }
  else{edit=editFor(next,p);if(merged){const g=groupFor(next,p);g.members=ids;delete g.autoDay}}
  const clock=f.elements.archiveDate.value + firstTime.slice(10);
  if(creating){edit.created=clock+':00+08:00';edit.categoryId=f.elements.category.value;edit.tags=Yushi.parseTags(f.elements.keywords.value)}
  else if(restored){delete edit.archiveTime;if(merged)groupFor(next,p).byPublication=true}
  else if(clock!==firstTime)edit.archiveTime=clock;
  const labels=Yushi.parseTags(f.elements.keywords.value);
  if(f.elements.keywords.value!==p.tags.map(t=>'#'+t).join(' '))edit.tags=labels;
  const title=f.elements.title.value.trim();if(!title)throw Error('請輸入標題');
  if(title!==p.title||newGroup)edit.title=title;
  if(f.elements.category.value!==p.categoryId||newGroup){edit.categoryId=f.elements.category.value;delete edit.category}
  saveBody(f,edit,p,next,newGroup);
  await writeMedia(edit);
  if(marked.size)removeMembers(next,p,marked,trash,originalMap);
  dstatus('儲存中…');await save(next);
  if(creating){$('#search').value='';$('#category').value='';$('#visibility').value='all';page=0;status('已發布到網站。')}
  if(newGroup||creating||marked.size){selected.clear();render()}$('#editor').close();
 }catch(e){dstatus(e.message);$('#dialogStatus').scrollIntoView({block:'nearest'})}
 finally{posting=false;f.inert=false;btn.disabled=false;$('#closeDialog').disabled=false}};
 const reset=$('#resetEdit');if(reset)reset.onclick=async()=>{if(!confirm('清除這篇的手動標題、內文、分類、標籤、日期、預覽與封面設定？'))return;const next=clone(state),edit=editFor(next,p);for(const k of ['title','text','captions','replyText','preview','category','categoryId','cover','frame','poster','posterThumb','archiveTime','tags'])delete edit[k];try{await save(next);$('#editor').close()}catch(e){dstatus(e.message)}};
}
function mergeItems(){
 const items=[...selected].map(id=>posts.find(x=>String(x.id)===id)).filter(Boolean);
 const groups=items.filter(x=>x.groupId);
 const ordered=[...groups,...items.filter(x=>!x.groupId)];
 const ids=[...new Set(ordered.flatMap(x=>x.members||[x.id]).map(String))];
 return {items,groups,ordered,ids};
}
$('#mergeSelected').onclick=()=>{
 const {items,groups,ordered,ids}=mergeItems();
 if(items.length<2||items.some(x=>x.hidden)||ids.length>30)return;
 const lead=ordered[0],draft=clone(groups.length?groupFor(state,lead).edit||{}:{});
 const unique=assets=>[...new Map(assets.map(x=>[x.src,x])).values()];
 const extraPosters=groups.flatMap((x,i)=>{
  const e=groupFor(state,x)?.edit||{};
  return [...(e.savedPosters||[]),...(i&&Yushi.isUpload(e.poster)?[{src:e.poster,thumb:e.posterThumb,frame:e.frame}]:[])];
 });
 if(extraPosters.length)draft.savedPosters=unique(extraPosters);
 const uploads=unique(groups.flatMap(x=>x.uploads||[]));
 const credits=groups.flatMap(x=>x.directCredits||[]);
 const tags=Yushi.tags(ordered.flatMap(x=>x.tags));
 if(uploads.length)draft.uploads=uploads;
 if(credits.length)draft.credits=credits;
 if(groups.length)draft.tags=tags;
 const media=unique(ordered.flatMap(x=>x.media));
 if(groups.length&&!draft.cover&&!draft.poster&&lead.media[0])draft.cover=lead.media[0].src;
 const sources=ordered.flatMap(x=>x.sources||[x]);
 const p={...lead,media,tags,sources,parts:ordered.flatMap(x=>x.groupId?x.parts.filter(part=>part.id!=null):[]),
  mergeDraft:draft,priorGroups:groups.map(x=>String(x.groupId))};
 delete draft.archiveTime;
 Object.assign(p,Yushi.earliestPublication(originals(ids)));
 editDialog(p,true,ids);
};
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
const trafficHistory=(()=>{
 let seq=0,records=[],byId=new Map();
 const names={thumb:'縮圖',image:'一般圖片',video:'影片分段',cover:'上傳圖片'};
 const pretty=n=>Number(n).toLocaleString('zh-TW');
 const sum=(list,f)=>list.reduce((n,r)=>n+f(r),0);
 const section=(headline,body)=>'<details><summary>'+headline+'</summary>'+body+'</details>';
 function table(cols,rows){
  const tr=(cells,tag)=>'<tr>'+cells.map(x=>'<'+tag+'>'+esc(x)+'</'+tag+'>').join('')+'</tr>';
  return '<div class="trafficScroll"><table><thead>'+tr(cols,'th')+'</thead><tbody>'+rows.map(a=>tr(a,'td')).join('')+'</tbody></table></div>';
 }
 function reset(){
  seq++;records=[];byId.clear();
  for(const id of ['histHead','histPosts','histCount','histStatus'])$('#'+id).replaceChildren();
  $('#histBody').hidden=true;$('#histFind').value='';$('#histKind').value=$('#histSite').value='all';
 }
 async function openHistory(){
  reset();const ticket=seq;
  $('#histStatus').textContent='讀取歷史流量中…';
  try{
   const {meta:m,chunks}=await ownerRequest('/rest/v1/rpc/yushi_traffic_history',{method:'POST',body:{}});
   if(ticket!==seq||!session)return;
   if(!m||!chunks?.length)throw Error('missing snapshot');
   records=chunks.flat();
   for(const p of [...posts,...(archive.approvedText||[]),...archive.posts])byId.set(String(p.id),p);
   const tile=(label,n,small)=>'<div><span>'+label+'</span><strong>'+pretty(n)+'</strong><small>'+small+'</small></div>';
   const known=sum(records,v=>v[3]+v[4]+v[5]+v[6]),unknown=sum(records,v=>v[7]);
   const homepage=sum(m.net,x=>x[1]),peak=Math.max(...m.net.map(x=>x[1]));
   const bars=m.net.map(([hr,n])=>'<div class="trafficBar"><span>'+hr+':00–'+(hr===14?'14:32':(hr+1)+':00')+'</span><div><i style="width:'+(100*n/peak)+'%"></i></div><b>'+n+'</b></div>').join('');
   const hours=new Map();
   const bucket=hr=>{if(!hours.has(hr))hours.set(hr,[0,0,0,0,0,0]);return hours.get(hr)};
   for(const [hr,origin,n,config] of m.hours){const a=bucket(hr),i=origin==='github'?0:1;a[i]+=n;a[i+2]+=config}
   for(const {hr,n} of m.unknown)bucket(hr)[4]+=n;
   for(const [hr,type] of m.site)if(type==='媒體')bucket(hr)[5]++;
   const perHour=[...hours].sort(([a],[b])=>a.localeCompare(b)).map(([key,row])=>[key.slice(5).replace('-','/')+':00',...row]);
   $('#histHead').innerHTML='<div class="trafficTiles">'+tile('新站首頁請求',homepage,'成功載入 · 含連結預覽')+tile('有來源的媒體請求',known,'含縮圖與影片分段')+tile('來源不明',unknown,'不列入預設排行')+'</div>'+
    '<h3>新站首頁時段</h3><p>1 月 1 日正式網址的首頁 GET 成功回應（200）。最後一段只有 32 分鐘。</p>'+bars+
    '<p>依 Netlify 分類，瀏覽器 '+m.categories[0]+'、連結預覽 '+m.categories[1]+'、其他 '+m.categories[2]+'、工具 '+m.categories[3]+' 次。</p>'+
    section('分時資料與舊站紀錄','<p>僅列有紀錄的時段。前四欄數字來自 Supabase 的媒體與設定檔請求，沒有舊站首頁瀏覽量。中繼站只剩部分紀錄。</p>'+
     table(['時段','舊站媒體','新站媒體','舊站設定','新站設定','不明媒體','中繼站媒體'],perHour)+
     '<p>另有 '+sum(records,r=>r[5])+' 次新站本機媒體請求，已納入下方排行。來源不明的請求中，1 月 1 日 02:00 至 03:00 有 '+pretty(m.unknown.find(x=>x.hr==='2027-01-01 02')?.n||0)+' 次。</p><button id="histHourly">匯出時段 CSV</button>')+
    section('新站請求來源與回應','<p>共 '+pretty(m.total)+' 次請求，傳輸約 '+(m.bytes/1e6).toFixed(1)+' MB，包含首頁、管理頁、素材及錯誤回應。來源表僅計成功的 GET 請求。</p>'+
     table(['來源','請求次數'],Object.entries(m.refs))+table(['回應狀態','請求次數'],m.status)+
     table(['時段','首頁成功','全部請求'],m.net.map(([h,n,t])=>[h+':00',n,t])))+
    section('資料涵蓋範圍','<p>可辨識來源包含舊站及新站的 Supabase 媒體、新站本機媒體與中繼站樣本。依檔名和已儲存的封面設定配對至原文。計入成功回應、分段回應和快取驗證（200、206、304）。網址來源未傳送、過期或平台未保存的紀錄無法完整還原。舊站最早可見請求約為 12 月 31 日 14:52。</p>');
   $('#histHourly').onclick=()=>download('yushi-hours',[['台灣時間（小時）','舊站媒體','新站雲端媒體','舊站設定','新站設定','不明媒體','中繼站媒體','新站首頁成功','新站全部請求'],...[...hours].sort(([a],[b])=>a.localeCompare(b)).map(([hr,row])=>[hr+':00',...row,...(m.net.find(x=>hr==='2027-01-01 '+x[0])?.slice(1)||['',''])])]);
   $('#histStatus').textContent='';$('#histBody').hidden=false;draw();
  }catch(err){if(ticket===seq)$('#histStatus').textContent='無法讀取歷史資料，請重新讀取或重新登入。'}
 }
 function draw(page=0){
  const site=$('#histSite').value,kind=$('#histKind').value,q=$('#histFind').value.trim().normalize('NFKC').toLowerCase();
  const scores=new Map();
  for(const [id,file,type,legacy,cloud,local,sample,unknown] of records){
   const n={all:legacy+cloud+local+sample,github:legacy,netlify:cloud+local,site:sample,unknown}[site];
   if(!n||kind!=='all'&&kind!==type)continue;
   if(!scores.has(id))scores.set(id,{id,n:0,types:{},p:byId.get(id)});
   const row=scores.get(id);row.n+=n;row.types[type]=(row.types[type]||0)+n;
  }
  const sorted=[...scores.values()].filter(({id,p})=>!q||[p?.date,p?.date?.replaceAll('-','').slice(2),id,p?.title,p?.text,...(p?.tags||[])].join(' ').normalize('NFKC').toLowerCase().includes(q)).sort((a,b)=>b.n-a.n||a.id.localeCompare(b.id));
  $('#histCount').textContent=pretty(sorted.length)+' 篇 · '+pretty(sum(sorted,r=>r.n))+' 次媒體請求';
  const list=$('#histPosts'),size=20;
  list.innerHTML=sorted.slice(page*size,page*size+size).map(({p,id,n,types})=>{
   const link=Yushi.safeUrl(p?.url),label=esc(Yushi.clip(p?.title||p?.text||'原文 '+id,60));
   return '<div class="readRow"><div><small>'+esc(p?.date||'')+'</small><div>'+(link?'<a href="'+esc(link)+'" rel="noopener noreferrer" target="_blank">'+label+' ↗</a>':label)+'</div><small>'+Object.entries(types).map(([k,v])=>names[k]+' '+v).join(' · ')+'</small></div><strong>'+n+' 次</strong></div>';
  }).join('');
  if(sorted.length>size)pageButtons(list,page,Math.ceil(sorted.length/size),draw);
 }
 function download(name,rows){
  const cell=value=>{const s=String(value??'');return '"'+(/^[\s\uFEFF]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
  const csv=rows.map(row=>row.map(cell).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download=name+'-20270101.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 }
 $('#histCSV').onclick=()=>download('yushi-media',[['原文 ID','日期','標題','原文網址','檔名','類型','舊站雲端','新站雲端','新站本機','中繼站樣本','不明來源（另列）'],...records.map(([id,file,kind,...counts])=>{const p=byId.get(id);return ['ID '+id,p?.date,p?.title||p?.text,Yushi.safeUrl(p?.url),file,names[kind],...counts]})]);
 $('#histRetry').onclick=openHistory;
 $('#histFind').oninput=$('#histSite').onchange=$('#histKind').onchange=()=>draw();
 $('#openHistory').onclick=()=>$('[data-tab=history]').click();
 return {reset,openHistory};
})();

let readData=null,readPage=0,readTab='activity',readSeq=0,pinSeq=0,pinPage=0,pinItems=[];
const pct=(n,d)=>d?Number((100*n/d).toFixed(1))+'%':'—';
function clearDeskData(){
 trafficHistory.reset();
 readSeq++;pinSeq++;readData=null;pinItems=[];readPage=pinPage=0;
 for(const k of ['readList','readSummary','readStatus','pinList','pinCount','pinPager'])$('#'+k).replaceChildren();
 $('#pinQuery').value='';$('#pinCustom').checked=false;
}
async function loadReading(page=0){
 const ticket=++readSeq;
 $('#readStatus').textContent='整理統計中…';$('#readList').replaceChildren();$('#readSummary').replaceChildren();readData=null;
 try{
  const data=await ownerRequest('/rest/v1/rpc/yushi_reading_stats',{method:'POST',body:{days:Number($('#readDays').value),skip_rows:page*40}});
  if(!session||ticket!==readSeq)return;
  readPage=page;readData=data;drawReading();
 }catch(e){if(ticket===readSeq)$('#readStatus').textContent='無法讀取統計，請重新整理。'+e.message}
}
function drawReading(){
 const d=readData;if(!d)return;
 const tile=(name,val,hint)=>'<div><span>'+name+'</span><strong>'+val+'</strong><small>'+hint+'</small></div>';
 $('#readSummary').innerHTML=[
  tile('造訪次數',d.visits,d.seekers+' 次使用搜尋'),
  tile('查找率',pct(d.seekers,d.visits),d.searches+' 次查找'),
  tile('搜尋後點開率',pct(d.converted,d.searches),d.misses+' 次查無結果'),
  tile('貼文點擊率',pct(d.clicks,d.shown),d.clicks+' 次點開 / '+d.shown+' 次曝光')
 ].join('');
 const lookup=new Map();
 for(const p of [...archive.posts,...(archive.approvedText||[]),...posts])lookup.set(String(p.id),p);
 function title(id){
  const p=lookup.get(String(id));
  if(!p)return '已移除或未收錄';
  const text=Yushi.clip((p.title||p.text||'未命名貼文').trim(),46);
  const label=esc((p.date||'')+'　'+text);
  return Yushi.safeUrl(p.url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'">'+label+' ↗</a>':label
 }
 const view=$('#readList'),rows=d[readTab]||[];
 const stamp=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
 const msg={activity:'每列代表一次搜尋或瀏覽。同一代號可對照該次造訪的查找與點擊。',words:'依查找次數取前 100 名，每個詞列出常點的前 5 篇。',ranks:'依點開次數取前 100 篇。點標題可開啟原文。',daily:'只列出有造訪的日期。',empty:'前 50 個沒有符合貼文的查找條件。'};
 $('#readStatus').textContent=!d.visits?'這段期間還沒有同意統計的造訪。':!rows.length?'這段期間沒有符合的紀錄。':msg[readTab];
 for(const b of document.querySelectorAll('[data-read]'))b.setAttribute('aria-pressed',b.dataset.read===readTab);
 const line=(lead,body,trail='')=>'<div class="readRow"><div><b>'+lead+'</b><div>'+body+'</div></div><strong>'+trail+'</strong></div>';
 const top=Math.max(1,...rows.map(r=>r.clicks||r.n||r.visits||0));
 view.innerHTML=rows.map(r=>{
  if(readTab==='activity')return line(esc(r.term||'直接瀏覽')+(r.term?' · '+r.hits+' 篇符合':''),'<small>'+stamp.format(new Date(r.created))+'　訪客 '+esc(r.visitor)+'</small>'+(r.opened.length?'<div>'+r.opened.map(title).join('<br>')+'</div>':'<div>未點開貼文</div>'),r.opened.length+' 篇');
  if(readTab==='words')return line(esc(r.term)+' · '+r.n+' 次','<small>'+r.visitors+' 次造訪 · '+r.misses+' 次查無結果 · 點開率 '+pct(r.converted,r.n)+'</small>'+(r.best||[]).map(x=>'<div>'+title(x.id)+'　× '+x.n+'</div>').join(''));
  if(readTab==='empty')return line(esc(r.term),'',r.n+' 次');
  if(readTab==='daily')return line(esc(r.day),'<meter aria-label="點開次數" min="0" max="'+top+'" value="'+r.clicks+'"></meter> '+r.visits+' 次造訪 · '+r.searches+' 次查找',r.clicks+' 次點開');
  return line(title(r.id),'<small>'+r.shown+' 次曝光 · '+r.clicks+' 次點開 · '+r.visitors+' 次造訪點開 · '+r.via_search+' 次來自搜尋</small>',pct(r.clicks,r.shown));
 }).join('');
 if(readTab==='activity'&&d.records>40)pageButtons(view,readPage,Math.ceil(d.records/40),loadReading);
}
function pageButtons(root,page,total,move){
 const bar=document.createElement('div');bar.className='row reportPages';
 const button=(label,n)=>{const b=document.createElement('button');b.textContent=label;b.disabled=n<0||n>=total;b.onclick=()=>{move(n);root.scrollIntoView({block:'start'})};return b};
 bar.append(button('上一頁',page-1),' '+(page+1)+' / '+total+' ',button('下一頁',page+1));root.append(bar);
}
$('#readDays').onchange=$('#readRefresh').onclick=()=>loadReading();
$('#readMenu').onclick=e=>{if(e.target.dataset.read){readTab=e.target.dataset.read;drawReading()}};
async function loadPins(){
 const ticket=++pinSeq;$('#pinCount').textContent='讀取置頂貼文中…';$('#pinList').replaceChildren();$('#pinPager').replaceChildren();
 try{
  const res=await fetch('popular.json',{cache:'no-store'});if(!res.ok)throw Error();
  const {ids}=await res.json();if(!session||ticket!==pinSeq)return;
  const hidden=new Set((archive.dayHidden||[]).map(String));
  const visible=new Set(posts.filter(p=>!p.hidden).flatMap(p=>p.members||[p.id]).map(String));
  pinItems=originals([...new Set(ids.map(String))]).filter(p=>!p.hidden&&visible.has(String(p.id))&&!hidden.has(String(p.id))&&!hidden.has(String(p.api_id))).sort((a,b)=>b.date.localeCompare(a.date));
  drawPins(0);
 }catch{if(ticket===pinSeq)$('#pinCount').textContent='置頂清單讀取失敗，請重新整理。'}
}
function drawPins(page=0){
 const term=$('#pinQuery').value.trim().normalize('NFKC').toLowerCase();
 const matches=pinItems.filter(p=>(!$('#pinCustom').checked||state.pinCovers?.[p.id]||state.pinSchedule?.[p.id])&&[p.date,p.date.replaceAll('-','').slice(2),p.title,p.text,...(p.tags||[])].join(' ').normalize('NFKC').toLowerCase().includes(term));
 const max=Math.ceil(matches.length/12);pinPage=Math.max(0,Math.min(page,max-1));
 $('#pinCount').textContent=matches.length+' 篇符合 · 共 '+pinItems.length+' 篇';
 $('#pinList').innerHTML=matches.slice(pinPage*12,pinPage*12+12).map(p=>{
  const custom=Yushi.pinCover(state,p.id),model=Yushi.pinModel(p,custom),schedule=state.pinSchedule?.[p.id];
  return '<div class="pinItem"><div>'+(Yushi.preview(model)||'尚無封面')+'</div><div><small>'+esc(p.date)+(schedule?.at>Date.now()?' · 排程 '+taipeiInput(schedule.at).replace('T',' '):custom?' · 已設定':' · 預設')+'</small><div>'+esc(Yushi.clip(p.title||p.text||'未命名貼文',55))+'</div></div><button data-pin-edit="'+esc(p.id)+'">編輯縮圖</button></div>';
 }).join('');
 $('#pinPager').replaceChildren();if(max>1)pageButtons($('#pinPager'),pinPage,max,n=>{drawPins(n);$('#pinCount').scrollIntoView()});
}
$('#pinRefresh').onclick=loadPins;
$('#pinQuery').oninput=$('#pinCustom').onchange=()=>drawPins();
function taipeiInput(at){return new Date(at+28800000).toISOString().slice(0,16)}
$('#pinList').onclick=e=>{
 const id=e.target.dataset.pinEdit,p=pinItems.find(x=>String(x.id)===id);if(!p||busy||posting)return;
 const pending=state.pinSchedule?.[id]?.at>Date.now()?state.pinSchedule[id]:null;
 const existing=pending?.edit||Yushi.pinCover(state,id);
 const model=Yushi.pinModel(p,existing);
 open('編輯置頂縮圖','<form id="editorForm" class="editor-form"><small>'+esc(p.date)+' · '+esc(p.title||'未命名')+'<br>只套用於這篇原文的置頂與精選卡片。</small>'+Composer.formMarkup+'<label>排程套用（台灣時間）<input type="datetime-local" id="pinAt" value="'+(pending?taipeiInput(pending.at):'')+'"></label><small>留空立即套用。圖片會先上傳至公開空間，排程只控制首頁顯示。'+(pending?'目前編輯的是下次要顯示的縮圖。':'')+'</small><div class="dialog-actions">'+(existing?'<button type="button" id="undoPin">'+(pending?'取消排程':'還原預設封面')+'</button>':'')+'<button class="primary" type="submit">儲存置頂縮圖</button></div></form>');
 const f=$('#editorForm'),write=Composer.attach(f,model,Yushi.pinEdit(model,existing),false,true);
 const persist=async reset=>{
  if(posting||busy)return;
  posting=true;f.inert=true;$('#closeDialog').disabled=true;dstatus('儲存中…');
  try{
   const next=clone(state);
   const edit=clone(existing||{});
   const value=$('#pinAt').value,at=value?Date.parse(value+':00+08:00'):0;
   if(pending&&pending.at<=Date.now())throw Error('排程已生效，請重新開啟編輯。');
   if(!reset&&value&&!(at>Date.now()))throw Error('請選未來的台灣時間，或留空立即套用。');
   if(!reset)await write(edit);
   if(!reset&&at&&!(at>Date.now()))throw Error('已過預定時間，請選新時間。');
   if(!reset&&at&&!edit.poster&&!edit.cover)throw Error('請先選擇縮圖再排程。');
   if(!reset&&JSON.stringify(edit)===JSON.stringify(existing||{})&&at===(pending?.at||0)){$('#editor').close();return}
   if(reset&&pending)delete next.pinSchedule[id];
   else Yushi.setPin(next,id,reset?null:edit,reset?0:at);
   await save(next);$('#editor').close();drawPins(pinPage);status(reset?(pending?'已取消排程，保留目前封面。':'已還原置頂封面。'):at?'已排程於 '+value.replace('T',' ')+' 套用置頂縮圖。':'已儲存置頂縮圖。');
  }catch(err){dstatus(err.message||'儲存失敗，請重試。')}
  finally{posting=false;f.inert=false;$('#closeDialog').disabled=false}
 };
 if($('#undoPin'))$('#undoPin').onclick=()=>persist(true);
 f.onsubmit=ev=>{ev.preventDefault();persist(false)};
};

document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));for(const k of ['posts','notes','folders','trash','inbox','backup','stats','pins','history'])$('#'+k+'Panel').hidden=b.dataset.tab!==k;status();if(b.dataset.tab==='history')trafficHistory.openHistory();if(b.dataset.tab==='stats')loadReading();if(b.dataset.tab==='pins')loadPins();if(b.dataset.tab==='backup')Backup.open();if(b.dataset.tab==='inbox')loadInbox();if(b.dataset.tab==='notes')getNotes().catch(e=>status(e.message))});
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
const reviewLabels={pending:'待審',hidden:'已隱藏',visible:'已公開'};
function inboxCopy(row){
 const e=state.edits?.[row.id]||{},post={...row.item};
 for(const key of ['title','text','preview'])if(typeof e[key]==='string')post[key]=e[key];
 post.tags=Yushi.tags(Array.isArray(e.tags)?e.tags:post.tags||[]);
 return post;
}
function refreshApproved(){
 archive.approvedText=inboxRows.filter(r=>!state.trash?.[r.id]&&!state.removed?.[r.id]&&r.status==='visible').map(r=>r.item);
 state=Yushi.groupDays(archive,state);drawInbox();render();
}
function editInboxCopy(row,tagsOnly=false){
 const group=posts.find(p=>p.members?.some(id=>String(id)===row.id));
 if(group&&!tagsOnly){editDialog(group);$('#editor').addEventListener('close',drawInbox,{once:true});return}
 const x=inboxCopy(row),before=revision;
 const copy='<label>標題<input name="title" maxlength="150" required></label>'+
  '<label>內文<textarea name="text" rows="10" maxlength="30000" required></textarea></label>'+
  '<label>預覽文字（留空自動擷取）<textarea name="preview" rows="3" maxlength="300"></textarea></label>';
 open(tagsOnly?'編輯單篇標籤':'編輯純文字貼文','<form id="editorForm" class="editor-form">'+
  '<small>'+esc(x.date)+' · '+esc(reviewLabels[row.status])+'　儲存後狀態不變，Threads 原文不變。</small>'+
  (tagsOnly?'<strong>'+esc(x.title)+'</strong>':copy)+tagForm(x.tags)+
  (group?'<small>只修改這篇原文。合併組若已另設標籤，請用「編輯合併組」修改整組標籤。</small>':'')+
  '<div class="dialog-actions"><button type="submit" class="primary">'+(tagsOnly?'儲存標籤':'儲存修改')+'</button></div></form>');
 const f=$('#editorForm'),field=f.elements.keywords,initial=field.value;
 if(!tagsOnly)for(const key of ['title','text','preview'])f.elements[key].value=x[key]??'';
 else field.focus();
 f.onsubmit=async event=>{
  event.preventDefault();if(busy||posting)return;
  const title=tagsOnly?x.title:f.elements.title.value.trim(),text=tagsOnly?x.text:f.elements.text.value,preview=tagsOnly?x.preview:f.elements.preview.value.trim();
  const copyChanged=!tagsOnly&&(title!==x.title||text!==x.text||preview!==(x.preview||''));
  if(copyChanged&&(!title||!text.trim())){dstatus('請填寫標題與內文。');return}
  const tags=Yushi.parseTags(field.value),tagsChanged=field.value!==initial&&JSON.stringify(tags)!==JSON.stringify(x.tags);
  if(tagsChanged&&(field.value.length>2000||tags.length>300)){dstatus('標籤請控制在 300 個、共 2,000 字以內。');return}
  if(!copyChanged&&!tagsChanged){$('#editor').close();return}
  busy=posting=true;f.inert=true;$('#closeDialog').disabled=true;dstatus('儲存中…');
  try{
   const result=await ownerRequest('/rest/v1/rpc/yushi_save_inbox_entry',{method:'POST',body:{
    post_id:row.id,expected_version:row.copy_version,expected_revision:before,
    new_title:copyChanged?title:null,new_text:copyChanged?text:null,new_preview:copyChanged?preview:null,new_tags:tagsChanged?tags:null
   }});
   if(result?.copy_version==null||result.revision==null)throw Error('無法確認儲存結果，請保留草稿並重新讀取。');
   if(!session)return;
   revision=result.revision;row.copy_version=result.copy_version;
   const edit=state.edits?.[row.id];
   if(copyChanged){
    if(edit)for(const k of ['title','text','preview'])delete edit[k];
    row.item={...row.item,title,text,preview};
   }
   if(tagsChanged){
    if(edit)delete edit.tags;
    row.site_tags=tags;row.item={...row.item,tags,inboxTags:true};
   }
   $('#editor').close();refreshApproved();status('已儲存'+(tagsChanged?(copyChanged?'文字和標籤':'標籤'):'文字')+'，狀態仍為「'+reviewLabels[row.status]+'」。');
  }catch(err){dstatus(err.message||'未能儲存，請保留草稿。')}
  finally{busy=posting=false;f.inert=false;$('#closeDialog').disabled=false}
 };
}
function drawInbox(){
 const q=Yushi.key($('#reviewQuery').value.trim());
 const rows=inboxRows.filter(r=>!state.trash?.[r.id]&&!state.removed?.[r.id]&&($('#reviewState').value==='all'||r.status===$('#reviewState').value)&&
  (!q||inboxCopy(r).tags.some(t=>('#'+Yushi.key(t)).includes(q))||['date','title','text','preview'].some(k=>Yushi.key(inboxCopy(r)[k]||'').includes(q))));
 const pages=Math.max(1,Math.ceil(rows.length/12));
 reviewPage=Math.min(pages,reviewPage);
 $('#reviewCount').textContent=rows.length+' 篇';
 pagePicker($('#reviewPages'),reviewPage,pages,n=>{reviewPage=n;drawInbox()});
 $('#reviewItems').innerHTML=rows.slice((reviewPage-1)*12,reviewPage*12).map(row=>{
  const {id,status:s}=row,x=inboxCopy(row),merged=posts.some(p=>p.members?.some(k=>String(k)===id));
  const labels=x.tags.length?'<div class="tagHints" aria-label="標籤">'+x.tags.map(t=>'<button type="button" data-review-tag="'+esc(t)+'">#'+esc(t)+'</button>').join('')+'</div>':'';
  return '<div class="panel"><small>'+esc(x.date)+' · '+esc(reviewLabels[s])+'</small><h3 style="overflow-wrap:anywhere">'+esc(x.title)+'</h3>'+labels+'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.text)+'</p>'+(x.replies||[]).map(r=>'<p>作者補充 ・ '+esc(r.text||'附有媒體')+'</p>').join('')+'<div class="row" data-review="'+esc(id)+'"><button data-choice="edit">'+(merged?'編輯合併組':'編輯文字')+'</button><button data-choice="tags">'+(x.tags.length?'編輯標籤':'加標籤')+'</button>'+(s==='visible'?'':'<button class="primary" data-choice="visible">公開</button>')+(s==='hidden'?'':'<button data-choice="hidden">隱藏</button>')+'<button class="danger" data-choice="deleted">刪除</button></div></div>'}).join('')||'<p>這個狀態下沒有符合的貼文。</p>';
}
$('#reviewQuery').oninput=$('#reviewState').onchange=()=>{reviewPage=1;drawInbox()};
$('#reloadInbox').onclick=loadInbox;
$('#reviewItems').onclick=async e=>{
 const tag=e.target.closest('[data-review-tag]');
 if(tag){const input=$('#reviewQuery'),value='#'+tag.dataset.reviewTag;input.value=input.value===value?'':value;input.oninput();return}
 const b=e.target.closest('[data-choice]');if(!b||busy)return;
 const id=b.parentElement.dataset.review,choice=b.dataset.choice,row=inboxRows.find(r=>r.id===id);
 if(state.trash?.[id]||state.removed?.[id]){drawInbox();return}
 if(!row)return;
 if(choice==='edit'||choice==='tags'){editInboxCopy(row,choice==='tags');return}
 if(state.groups.some(g=>g.members.includes(id))){status('請先在貼文整理拆開合併貼文。');return}
 if(choice==='deleted'&&!confirm('永久刪除這篇文字存檔並停止再次匯入？Threads 原文會保留。'))return;
 b.parentElement.inert=true;
 try{
 const result=await ownerRequest('/rest/v1/yushi_inbox?id=eq.'+encodeURIComponent(id)+'&status=eq.'+row.status+'&copy_version=eq.'+row.copy_version,{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:choice}});
 if(result?.length!==1)throw Error('請重新讀取後再試');
 row.copy_version=result[0].copy_version;row.status=choice;if(choice==='deleted')inboxRows=inboxRows.filter(x=>x.id!==id);
 refreshApproved();status('已儲存審核結果。')
 }catch(err){status(err.message);b.parentElement.inert=false}
};

async function start(){
 archive=await (await fetch('archive.json',{cache:'no-store'})).json();overrides=await (await fetch('overrides.json',{cache:'no-store'})).json();

 archive.dayOverrides=overrides;
 archive.dayHidden=await (await fetch('visibility.json',{cache:'no-store'})).json();
 const device=deviceSession();
 let old=null;
 try{old=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{}
 if(!device&&(!old?.access_token||old.until))return;
 const btn=$('#loginForm button');btn.disabled=true;status('正在恢復登入…');
 try{
  rememberedUntil=device?.until||0;
  session=device?(old?.until===device.until?old:device):old;
  await enter();
 }catch(e){
  if(/invalid refresh|refresh.token.not.found|expired|revoked|請重新登入|尚未取得站主/i.test(e.message))leave();
  else{session=null;rememberedUntil=0}
  status('無法恢復登入，請重新整理或再次登入。')
 }finally{btn.disabled=false}
}
start().catch(e=>status('無法讀取存檔：'+e.message));

