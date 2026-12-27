const Backup=(()=>{
 const max=1000000000,cut=850000000,mb=n=>(n/1e6).toFixed(1)+' MB';
 let config,dirty=false,pg=1,visible=[],rows=[],space=null;
 function reset(){config=null;dirty=false;pg=1;rows=[];visible=[];$('#backupRows').replaceChildren()}
 function meter(title,used,stop){
  if(!Number.isFinite(used))return '<p>'+title+' ・ 容量暫時無法讀取</p>';
  return '<div><strong>'+title+'</strong>　剩餘 '+mb(Math.max(0,max-used))+'<progress value="'+used+'" max="'+max+'"></progress><small>已用 '+mb(used)+' ／ '+mb(max)+'　'+(used>=stop?'已停止新增媒體':'自動備份還可用 '+mb(stop-used))+'</small></div>'
 }
 async function usage(){
  try{space=await ownerRequest('/rest/v1/rpc/yushi_space_owner',{method:'POST',body:{}})}catch{space=null}
  if(!Number.isFinite(space))space=null;
  const site=archive.siteBytes?archive.siteBytes+new Blob([JSON.stringify(archive,null,2)]).size:923247264;
  $('#spaceMeters').innerHTML=meter('GitHub Pages（約）',site,900000000)+meter('Supabase 共用空間',space,cut)+'<small>GitHub 只更新網站和貼文資料。雲端自動備份到 850 MB，手動上傳到 900 MB，剩下保留緩衝。</small>';
  if(config)summary()
 }
 function summary(){
  const paused=!config.enabled;
  $('#backupStatus').textContent=(paused?'已暫停自動備份':space===null?'已開啟，等待容量確認':space>=cut?'已達上限，暫停上傳':'已開啟，依排程補縮圖，完整媒體僅限指定項目')+' ・ '+Object.keys(config.skip).length+' 筆不備份 ・ '+Object.keys(config.pick).length+' 筆指定'+(dirty?' ・ 尚未儲存':'');
  $('#backupSave').disabled=!dirty;
  $('#backupToggle').textContent=paused?'儲存並開啟備份':'暫停自動備份'
 }
 function open(){
  if(!config||!dirty)config=clone({skip:{},pick:{},only:false,enabled:false,...state.backup});
  $('#backupMode').value=config.only?'only':'all';
  const titles=new Set(posts.filter(x=>x.categoryId==='habits').flatMap(x=>x.members||[x.id]));

  rows=[...archive.posts,...(archive.approvedText||[])].filter(p=>!state.removed?.[p.id]).map(p=>({...p,titlesOnly:titles.has(p.id),replies:(p.replies||[]).filter(r=>r.directAuthor===true&&r.media_type!=='TEXT_POST')})).filter(p=>p.media_type!=='TEXT_POST'||p.replies.length);
  draw();usage()
 }
 function choice(id,mode){
  delete config.pick[id];delete config.skip[id];
  if(mode!=='reset')config[mode][id]=true;
  dirty=true
 }
 function line(p,child=false,locked=false){
  const id=esc(p.id),url=Yushi.safeUrl(p.url);
  return '<div class="backupLine">'+(child?'作者補充　':p.linked&&!config.pick[p.id]?'Threads 連結・預設只留縮圖　':p.titlesOnly?'瑣事・預設不備份，指定後才備份　':'')+esc(p.date)+' ・ '+esc(({VIDEO:'影片',IMAGE:'照片',CAROUSEL_ALBUM:'多圖／影片',CAROUSEL:'多圖／影片',TEXT_POST:'文字'})[p.media_type]||'原文')+' ・ '+(p.pending?'未完整':p.media?.length?'已備份':'無媒體')+
   (url?'　<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">看原文 ↗</a>':'')+
   '<p>'+esc(String(p.text||p.title||'').slice(0,150))+'</p><div class="row">'+['skip','pick'].map((k,i)=>'<label><input type="checkbox" data-backup="'+id+'" data-rule="'+k+'" '+(locked?'disabled ':'')+((locked?k==='skip':config[k][p.id])?'checked':'')+'> '+(i?'指定備份':'不備份')+'</label>').join('')+'</div></div>'
 }
 function draw(){
  const linked=new Set(posts.filter(p=>Yushi.threadsFirst(p,config)).flatMap(p=>p.members||[p.id]));
  for(const row of rows)row.linked=linked.has(row.id);
  const q=Yushi.key($('#backupQuery').value.trim()),v=$('#backupFilter').value;
  const matches=rows.filter(p=>[p,...p.replies].some(x=>(!q||Yushi.key([x.text,x.date,x.title,...(x.tags||[])].join(' ')).includes(q))&&(v==='all'||v==='linked'&&p.linked&&!config.pick[p.id]||v==='pending'&&x.pending&&(config.pick[p.id]||config.pick[x.id])&&!config.skip[p.id]&&!config.skip[x.id]&&!state.trash?.[p.id]&&!state.edits?.[p.id]?.hidden||v==='skip'&&config.skip[x.id]||v==='pick'&&config.pick[x.id]||v==='video'&&x.media_type==='VIDEO'||v==='photo'&&x.media_type==='IMAGE'||v==='album'&&x.media_type?.startsWith('CAROUSEL'))));
  const pages=Math.max(1,Math.ceil(matches.length/12));pg=Math.min(pg,pages);visible=matches.slice((pg-1)*12,pg*12);
  $('#backupCount').textContent=matches.length+' 篇（每頁 12 篇）';
  for(const id of ['#backupPager','#backupBottom'])pagePicker($(id),pg,pages,n=>{pg=n;draw();$('#backupCount').scrollIntoView()});
  const expanded=new Set([...document.querySelectorAll('#backupRows details[open]')].map(x=>x.dataset.root));
  $('#backupRows').innerHTML=visible.map(p=>'<section class="panel">'+line(p)+(p.replies.length?'<details data-root="'+esc(p.id)+'" '+(expanded.has(String(p.id))?'open':'')+'><summary>作者補充媒體（'+p.replies.length+'）</summary>'+p.replies.map(r=>line(r,true,config.skip[p.id])).join('')+'</details>':'')+'</section>').join('');
  summary()
 }
 $('#backupRows').onchange=e=>{const x=e.target;if(!x.dataset.backup)return;choice(x.dataset.backup,x.checked?x.dataset.rule:'reset');draw()};
 $('#backupQuery').oninput=$('#backupFilter').onchange=()=>{pg=1;draw()};
 $('#backupMode').onchange=e=>{config.only=e.target.value==='only';dirty=true;summary()};
 document.querySelectorAll('[data-batch]').forEach(b=>b.onclick=()=>{for(const p of visible)choice(p.id,b.dataset.batch);draw()});
 async function persist(toggle){
  if(busy)return;
  const next=clone(config);
  if(toggle)next.enabled=!next.enabled;
  if(next.enabled&&next.only&&!Object.keys(next.pick).length){status('請先指定要備份的項目。');return}
  if(toggle&&next.enabled&&!confirm('確定開啟自動備份？選中的公開媒體會上傳到免費雲端，知道檔案連結的人可以查看。'))return;
  $('#backupPanel').inert=true;
  try{await save({...state,backup:next});config=next;dirty=false;summary();usage()}
  catch(e){status(e.message)}finally{$('#backupPanel').inert=false}
 }
 $('#backupSave').onclick=()=>persist(false);$('#backupToggle').onclick=()=>persist(true);$('#refreshSpace').onclick=usage;
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 return {open,reset}
})();
