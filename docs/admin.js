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
 const saved=await Yushi.load(archive);state=saved.state;revision=saved.revision;
 $('#login').hidden=true;$('#workspace').hidden=false;status('');render();
}
function leave(){clearSession();$('#editor').close();$('#notesList').replaceChildren();notes=[];$('#workspace').hidden=true;$('#login').hidden=false;selected.clear();$('#loginForm').reset()}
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
  state=updated[0].state;revision=updated[0].revision;status('已儲存，公開網站重新整理後即可看到。');render();
 }finally{busy=false}
}
function media(p){const m=p.media?.find(x=>x.src===p.cover)||p.media?.[0];return Yushi.validMedia(m)?m.video?'<video class="thumb" muted playsinline preload="metadata" src="'+esc(m.src)+'#t=0.1"></video>':'<img class="thumb" loading="lazy" src="'+esc(m.src)+'" alt="">':'<div class="thumb placeholder" aria-hidden="true">☁</div>'}
function matches(){
 const q=$('#search').value.trim().toLowerCase(),cat=$('#category').value,v=$('#visibility').value;
 return posts.filter(p=>(!cat||p.categoryId===cat)&&(v==='all'||v==='hidden'&&p.hidden||v==='visible'&&!p.hidden||v==='merged'&&p.groupId)&&(!q||[p.title,p.text,p.date,p.category,...p.tags].join(' ').toLowerCase().includes(q)));
}
function folderOptions(id){
 return Yushi.folders(state).map(f=>'<option value="'+esc(f.id)+'" '+(id===f.id?'selected':'')+'>'+esc(f.name)+'</option>').join('');
}
function updateSelection(){
 $('#selectionCount').textContent='已選取 '+selected.size+' 篇';
 $('#assignSelected').disabled=!selected.size;
 $('#mergeSelected').disabled=selected.size<2||selected.size>30;
}
function renderFolders(){
 const filter=$('#category'),old=filter.value;
 filter.innerHTML='<option value="">全部分類</option>'+folderOptions(old);
 const counts=new Map();
 for(const p of posts)if(!p.hidden)counts.set(p.categoryId,(counts.get(p.categoryId)||0)+1);
 $('#folderList').innerHTML=Yushi.folders(state).map(f=>
  '<section class="panel"><div><h3>'+esc(f.name)+'</h3><small>公開 '+(counts.get(f.id)||0)+' 篇</small></div>'+
  '<button data-folder="'+esc(f.id)+'" aria-label="編輯 '+esc(f.name)+'">編輯</button>'+
  '<p>'+esc(f.description||'尚未填寫說明')+'</p></section>').join('');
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
  '<label>移到資料夾<select required name="destination"><option value="">請選擇分類</option>'+folderOptions()+'</select></label><small>只會變更分類，保留原有文字、圖片和影片。</small>',
  '儲存分類',(next,f)=>{
   for(const id of ids){const edit=next.edits[id]??={};edit.categoryId=f.destination.value;delete edit.category}
   return ()=>{selected.clear();render()};
  });
};
$('#editNotice').onclick=()=>settingsForm('編輯留言板公告',
 '<label>公告內容<textarea name="announcement" maxlength="800" rows="5" placeholder="例如：更正翻譯時，請附上原句或影片時間。">'+esc(state.boardNotice)+'</textarea></label>'+
 '<small>一般留言板和單篇留言區都會顯示。清空後儲存即可撤下公告。留言仍須經你核准才會公開。</small>',
 '儲存公告',(next,f)=>{next.boardNotice=f.announcement.value.trim()});

function render(){
 posts=Yushi.build(archive,overrides,state,{includeHidden:true});
 renderFolders();
 const available=new Set(posts.filter(p=>!p.groupId&&!p.hidden).map(p=>String(p.id)));selected=new Set([...selected].filter(id=>available.has(id)));
 $('#total').textContent='原始存檔 '+archive.posts.length+' 篇';$('#merged').textContent='合併 '+state.groups.length+' 組';$('#hiddenCount').textContent='隱藏 '+posts.filter(p=>p.hidden).length+' 篇';
 const r=matches(),max=Math.max(1,Math.ceil(r.length/PAGE));page=Math.min(page,max-1);
 const visible=r.slice(page*PAGE,(page+1)*PAGE);
 $('#postList').innerHTML=visible.map(p=>'<article class="post'+(p.hidden?' hidden-post':'')+'">'+media(p)+'<div class="post-main">'+(!p.groupId&&!p.hidden?'<input type="checkbox" aria-label="選取貼文" data-select="'+esc(p.id)+'" '+(selected.has(String(p.id))?'checked':'')+'>':'')+'<div><small>'+esc(p.date)+'</small><h3>'+esc(p.title||'（未命名）')+'</h3><span class="pill">'+esc(p.category)+(p.groupId?' · 合併 '+p.members.length+' 篇':'')+(p.hidden?' · 已隱藏':'')+'</span></div></div><p>'+esc(p.preview||p.text)+'</p><div class="row"><button data-edit="'+esc(p.id)+'">編輯'+(p.groupId?'合併':'')+'</button><button data-hide="'+esc(p.id)+'">'+(p.hidden?'恢復':'隱藏')+'</button></div>'+(p.groupId?'<button data-split="'+esc(p.id)+'">拆回原貼文</button>':'')+'</article>').join('')||'<p class="muted">沒有符合的貼文。</p>';
 $('#pager').innerHTML=max>1?'<button data-page="-1" '+(page===0?'disabled':'')+'>上一頁</button><span>'+(page+1)+' / '+max+'</span><button data-page="1" '+(page>=max-1?'disabled':'')+'>下一頁</button>':'';
 updateSelection();
}
$('#search').oninput=$('#category').onchange=$('#visibility').onchange=()=>{page=0;render()};
$('#pager').onclick=e=>{if(e.target.dataset.page){page+=Number(e.target.dataset.page);render();$('#postsPanel').scrollIntoView({block:'start'})}};
$('#postList').onchange=e=>{if(e.target.dataset.select){e.target.checked?selected.add(e.target.dataset.select):selected.delete(e.target.dataset.select);updateSelection()}};
$('#selectVisible').onclick=()=>{matches().slice(page*PAGE,(page+1)*PAGE).filter(p=>!p.groupId&&!p.hidden).forEach(p=>selected.add(String(p.id)));render()};
$('#clearSelection').onclick=()=>{selected.clear();render()};
function groupFor(next,p){return next.groups.find(g=>String(g.id)===String(p.groupId))}
function editFor(next,p){if(p.groupId){const g=groupFor(next,p);g.edit??={};return g.edit}next.edits[p.id]??={};return next.edits[p.id]}
$('#postList').onclick=async e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const id=b.dataset.edit||b.dataset.hide||b.dataset.split,p=posts.find(x=>String(x.id)===id);if(!p)return;
 if(b.dataset.edit){editDialog(p);return}
 const next=clone(state);
 if(b.dataset.hide){editFor(next,p).hidden=!p.hidden}
 else if(b.dataset.split){if(!confirm('確定拆回 '+p.members.length+' 篇原始貼文？原貼文的手動修改會保留，合併專用文字與封面會移除。'))return;next.groups=next.groups.filter(g=>String(g.id)!==String(p.groupId))}
 try{b.disabled=true;await save(next)}catch(e){status(e.message);b.disabled=false}
};
function open(title,content){$('#dialogTitle').textContent=title;$('#dialogContent').innerHTML=content;dstatus();$('#editor').showModal()}
$('#closeDialog').onclick=()=>{if(!busy)$('#editor').close()};
$('#editor').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
function originals(ids){const all=Yushi.build(archive,overrides,{...state,groups:[]},{includeHidden:true});return ids.map(id=>all.find(p=>String(p.id)===String(id))).filter(Boolean)}
function editDialog(p,newGroup=false,order=[]){
 const merged=newGroup||!!p.groupId;
 const ids=merged?(newGroup?order:[...p.members]):[];
 const groupEdit=merged&&!newGroup?groupFor(state,p)?.edit||{}:{};
 const mediaOptions=p.media||[];
 open(newGroup?'合併貼文':merged?'編輯合併貼文':'編輯貼文',
  '<form id="editorForm" class="editor-form">'+(merged?'<div><label>原始貼文順序（使用 ↑ ↓ 排列）</label><div class="ordered" id="ordered"></div></div>':'')+
  '<label>標題<input name="title" maxlength="150" required value="'+esc(p.title||'')+'"></label><label>分類<select name="category">'+folderOptions(p.categoryId)+'</select></label><label>一兩句預覽<textarea name="preview" maxlength="300" rows="2" placeholder="留空則自動取內文預覽">'+esc(p.preview||'')+'</textarea></label><label>完整內文<textarea name="text" maxlength="30000" rows="8">'+esc(merged?(groupEdit.text??p.text):p.text)+'</textarea></label>'+
  (merged?'<label class="row"><input type="checkbox" name="autoText" '+(groupEdit.text==null?'checked':'')+'> 自動依合併順序串接原文（保留未來同步的內文更新）</label>':'')+
  '<label>選擇預覽封面</label><div class="covers"><label><input type="radio" name="cover" value="" '+(!p.cover?'checked':'')+'>自動封面</label>'+mediaOptions.map(m=>'<label>'+ (m.video?'<video muted playsinline preload="metadata" src="'+esc(m.src)+'#t=0.1"></video>':'<img loading="lazy" src="'+esc(m.src)+'" alt="">')+'<input type="radio" name="cover" value="'+esc(m.src)+'" '+(m.src===p.cover?'checked':'')+'></label>').join('')+'</div><div class="dialog-actions"><button type="submit" class="primary">儲存'+(newGroup?'合併':'修改')+'</button>'+(newGroup?'':'<button type="button" id="resetEdit">還原自動內容</button>')+'</div></form>');
 const f=$('#editorForm');
 function drawOrder(){if(!merged)return;$('#ordered').innerHTML=originals(ids).map((x,i)=>'<div class="row"><span>'+esc(x.date)+'　'+esc(x.title)+'</span><button type="button" data-move="'+i+'" data-delta="-1" '+(!i?'disabled':'')+'>↑</button><button type="button" data-move="'+i+'" data-delta="1" '+(i===ids.length-1?'disabled':'')+'>↓</button></div>').join('');if(f.elements.autoText.checked)f.elements.text.value=originals(ids).map(x=>x.text||x.title).join('\n\n')}
 if(merged){f.elements.autoText.onchange=()=>{f.elements.text.readOnly=f.elements.autoText.checked;drawOrder()};f.elements.text.readOnly=f.elements.autoText.checked;$('#ordered').onclick=e=>{const b=e.target.closest('[data-move]');if(!b)return;const i=Number(b.dataset.move),j=i+Number(b.dataset.delta);[ids[i],ids[j]]=[ids[j],ids[i]];drawOrder()};drawOrder()}
 f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('[type=submit]');btn.disabled=true;dstatus('儲存中…');try{
  const next=clone(state);let edit;
  if(newGroup){const g={id:String(ids[0]),members:ids,edit:{}};next.groups.push(g);edit=g.edit}
  else{edit=editFor(next,p);if(merged)groupFor(next,p).members=ids}
  edit.title=f.elements.title.value.trim();if(!edit.title)throw Error('請輸入標題');edit.categoryId=f.elements.category.value;delete edit.category;
  edit.preview=f.elements.preview.value.trim();edit.cover=f.elements.cover.value;
  if(merged&&f.elements.autoText.checked)delete edit.text;else edit.text=f.elements.text.value;
  await save(next);if(newGroup){selected.clear();render()}$('#editor').close();
 }catch(e){dstatus(e.message);btn.disabled=false}};
 const reset=$('#resetEdit');if(reset)reset.onclick=async()=>{if(!confirm('清除這篇的手動標題、內文、分類、預覽與封面設定？'))return;const next=clone(state),edit=editFor(next,p);for(const k of ['title','text','preview','category','categoryId','cover'])delete edit[k];try{await save(next);$('#editor').close()}catch(e){dstatus(e.message)}};
}
$('#mergeSelected').onclick=()=>{const ids=[...selected],members=originals(ids);if(members.length<2||members.length>30)return;const p={...members[0],text:members.map(x=>x.text||x.title).join('\n\n'),media:[...new Map(members.flatMap(x=>x.media).map(m=>[m.src,m])).values()]};editDialog(p,true,ids)};
async function getNotes(append=false){const data=await ownerRequest('/rest/v1/rpc/yushi_admin_notes',{method:'POST',body:{before_id:append?notes.at(-1)?.id||null:null}});notes=append?[...notes,...data]:data;$('#moreNotes').hidden=data.length<100;renderNotes()}
function renderNotes(){
 const v=$('#noteFilter').value;const rows=notes.filter(n=>v==='all'||v==='approved'&&n.approved||v==='pending'&&!n.approved);
 $('#notesList').innerHTML=rows.map(n=>'<article class="note" data-note="'+esc(n.id)+'"><small>'+esc(new Date(n.created_at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}))+' · '+esc(n.kind)+' · '+(n.approved?'已公開':'待確認／已隱藏')+'</small><h3>'+esc(n.nickname||'匿名')+'</h3><small>'+esc(n.post_title||'一般留言')+'</small><p>'+esc(n.message)+'</p><label>站主回覆<textarea maxlength="500" rows="2">'+esc(n.reply||'')+'</textarea></label><div class="row"><button data-action="'+(n.approved?'hide':'approve')+'" class="'+(n.approved?'':'primary')+'">'+(n.approved?'隱藏':'核准公開')+'</button><button data-action="reply">儲存回覆</button><button data-action="delete" class="danger">刪除</button></div></article>').join('')||'<p class="muted">沒有符合的留言。</p>';
}
$('#notesList').onclick=async e=>{const b=e.target.closest('button[data-action]');if(!b)return;const root=b.closest('[data-note]'),a=b.dataset.action;if(a==='delete'&&!confirm('確定永久刪除這則留言？'))return;b.disabled=true;try{const ok=await ownerRequest('/rest/v1/rpc/yushi_moderate_note',{method:'POST',body:{note_id:Number(root.dataset.note),action:a,reply_text:root.querySelector('textarea').value}});if(!ok)throw Error('未能更新留言');await getNotes();status('留言已更新。')}catch(e){status(e.message);b.disabled=false}};
$('#noteFilter').onchange=renderNotes;$('#refreshNotes').onclick=()=>getNotes().catch(e=>status(e.message));$('#moreNotes').onclick=()=>getNotes(true).catch(e=>status(e.message));
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));for(const k of ['posts','notes','folders'])$('#'+k+'Panel').hidden=b.dataset.tab!==k;status();if(b.dataset.tab==='notes')getNotes().catch(e=>status(e.message))});
async function start(){
 archive=await (await fetch('archive.json',{cache:'no-store'})).json();overrides=await (await fetch('overrides.json',{cache:'no-store'})).json();

 try{const old=JSON.parse(sessionStorage.getItem(KEY)||'null');if(old?.access_token){session=old;await enter()}}catch(e){leave();status(e.message)}
}
start().catch(e=>status('無法讀取存檔：'+e.message));
