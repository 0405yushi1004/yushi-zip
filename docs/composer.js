/* Owner media editor. Files stay in memory until the owner publishes. */
const Composer=(()=>{
 const formats={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
 const MAX=50000000,BUCKET='/storage/v1/object/yushi-posts';
 const formMarkup=`
  <section class="compose-media">
   <div class="row split"><strong>照片與影片</strong><button type="button" id="pickFiles">＋ 加入媒體</button></div>
   <input hidden type="file" id="chooseFiles" multiple accept="${Object.keys(formats).join(',')}">
   <small>可多選，每個檔案最多 50 MB。影片建議使用 MP4。儲存後，知道檔案網址的人都能查看。</small>
   <div id="fileIssue" role="alert"></div>
   <div id="assets"></div>
   <div class="row split"><strong>預覽封面</strong><button type="button" id="pickPoster">另選封面圖</button></div>
   <input hidden type="file" id="choosePoster" accept="image/jpeg,image/png,image/webp,image/gif,image/avif">
   <div id="posterRow" hidden><small>這張圖片只作封面。</small><button type="button" id="removePoster">移除封面圖</button></div>
   <div id="cropArea" hidden>
    <div id="cropView" aria-label="拖曳調整封面位置" tabindex="0"></div>
    <small>用手指拖曳取景，讓人物對準十字。只調整預覽，原圖保持完整。</small>
    <div class="zoom-bar"><label for="zoom">縮放</label><input type="range" min="1" max="4" step=".01" id="zoom"><output id="scale"></output><button type="button" id="resetCrop">重設</button></div>
   </div>
   <small id="emptyCover">加入媒體後，點縮圖就能選擇封面。</small>
  </section>
  <section class="compose-source">
   <div class="row split"><strong>來源（選填）</strong><button id="addCredit" type="button">＋ 其他來源</button></div>
   <div id="creditList"></div>
  </section>`;
 function collect(s){
  const paths=new Set();
  for(const e of [...Object.values(s.edits||{}),...(s.groups||[]).map(g=>g.edit||{})]){
   for(const src of [e.poster,e.cover,...(e.uploads||[]).map(m=>m.src)])if(Yushi.isUpload(src))paths.add(src.slice(Yushi.fileBase.length));
  }
  return paths;
 }
 async function remove(paths){
  const safe=paths.filter(k=>Yushi.isUpload(Yushi.fileBase+k));
  for(let i=0;i<safe.length;i+=50)await ownerRequest(BUCKET,{method:'DELETE',body:{prefixes:safe.slice(i,i+50)}});
 }
 async function usage(sweep=false){
  try{
   const info=await ownerRequest('/rest/v1/rpc/yushi_media_info',{method:'POST',body:{}});
   if(!info||!Number.isFinite(info.bytes))return;
   $('#storageUsed').textContent='上傳空間已用 '+(info.bytes/1e6).toFixed(1)+' MB';
   if(sweep&&info.unused?.length)await remove(info.unused);
  }catch{/* The editor is also usable while the space indicator is unavailable. */}
 }
 async function tidy(previous,next){
  const remaining=collect(next),unused=[...collect(previous)].filter(path=>!remaining.has(path));
  try{await remove(unused)}catch{status('貼文已儲存，移除的媒體將在下次登入後再清理。')}
  if(unused.length||remaining.size!==collect(previous).size)await usage();
 }
 async function upload(entry,progress){
  const token=await authToken(),file=entry.file;
  if(!entry.key)entry.key='user/'+crypto.randomUUID()+'.'+formats[file.type];
  const origin=new URL(Yushi.fileBase).origin;
  if(new URL(archive.comments.url).origin!==origin)throw Error('儲存空間設定不符。');
  await new Promise((resolve,reject)=>{
   const xhr=new XMLHttpRequest();
   xhr.open('POST',origin+BUCKET+'/'+entry.key);
   xhr.timeout=300000;
   xhr.setRequestHeader('apikey',archive.comments.key);
   xhr.setRequestHeader('Authorization','Bearer '+token);
   xhr.setRequestHeader('Content-Type',file.type);
   xhr.setRequestHeader('x-upsert','false');
   xhr.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.round(e.loaded/e.total*100))};
   xhr.onload=()=>{
    if(xhr.status>=200&&xhr.status<300)return resolve();
    entry.key=null;
    reject(Error(xhr.status===413?'檔案太大，請換用 50 MB 以下的檔案。':xhr.status===401||xhr.status===403?'登入已過期或沒有上傳權限。':'上傳失敗（'+xhr.status+'），請檢查格式、容量或網路後重試。'));
   };
   xhr.onabort=xhr.onerror=xhr.ontimeout=()=>{entry.key=null;reject(Error('網路中斷，請保留頁面並再按一次儲存。'))};
   xhr.send(file);
  });
  entry.saved=Yushi.fileBase+entry.key;
 }
 function attach(form,p,edit,creating){
  const urls=[],own=(edit.uploads||[]).filter(m=>Yushi.isUpload(m.src)).map(m=>({...m}));
  const base=p.media.filter(m=>!own.some(x=>x.src===m.src));
  const all=()=>[...base,...own];
  let poster=Yushi.isUpload(edit.poster)?{src:edit.poster,video:false}:null;
  let chosen=poster||all().find(x=>x.src===p.cover)||all()[0];
  const positions=new Map();
  if(chosen&&chosen.src===p.frame?.src)positions.set(chosen.src,Yushi.framing(p.frame));
  const viewport=$('#cropView'), issue=$('#fileIssue');
  const pos=()=>positions.get(chosen?.src)||Yushi.framing();
  let changed=false;
  function apply(v,dirty=true){
   if(!chosen)return;
   const frame=Yushi.framing(v);positions.set(chosen.src,frame);
   const el=viewport.firstElementChild;
   if(el)el.style.cssText=Yushi.frameStyle(frame);
   $('#zoom').value=frame.zoom;$('#scale').textContent=Math.round(frame.zoom*100)+'%';
   if(dirty)changed=true;
  }
  function visual(m){
   return m.video?'<video muted playsinline preload="metadata" src="'+esc(m.src)+'#t=0.1"></video>':'<img alt="" draggable="false" src="'+esc(m.src)+'">';
  }
  function paint(){
   if(!chosen)chosen=all()[0];
   $('#assets').innerHTML=all().map((m,i)=>{
    const j=own.indexOf(m);
    return '<div class="asset"><button class="assetPick" type="button" data-choice="'+i+'" aria-pressed="'+(chosen===m)+'" aria-label="使用第 '+(i+1)+' 個媒體當封面">'+visual(m)+'<span>'+(chosen===m?'封面':m.video?'影片':i+1)+'</span></button>'+
      (j<0?'':'<div class="assetTools">'+(own.length>1?'<button type="button" aria-label="向前移" data-shift="-1" data-own="'+j+'" '+(!j?'disabled':'')+'>‹</button><button type="button" aria-label="向後移" data-shift="1" data-own="'+j+'" '+(j===own.length-1?'disabled':'')+'>›</button>':'')+'<button type="button" class="danger" data-remove="'+j+'">移除</button></div>')+'</div>';
   }).join('');
   $('#assets').hidden=!all().length;
   $('#posterRow').hidden=!poster;
   $('#cropArea').hidden=!chosen;$('#emptyCover').hidden=!!chosen;
   viewport.innerHTML=chosen?visual(chosen):'';
   if(chosen){
    viewport.firstElementChild.onerror=()=>{issue.textContent='這個媒體無法在此瀏覽器預覽。可另選封面圖，或改用支援的格式。'};
    apply(pos(),false);
   }
  }
  function addFile(file,coverOnly){
   if(!Object.hasOwn(formats,file.type)||(coverOnly&&!file.type.startsWith('image/')))throw Error('不支援這個格式，請改用 JPG、PNG、WebP、GIF、AVIF 或 MP4、MOV、WebM 影片。');
   if(!file.size||file.size>MAX)throw Error('有檔案為空或超過 50 MB，請重新選擇。');
   const src=URL.createObjectURL(file);urls.push(src);
   const m={src,video:file.type.startsWith('video/'),file};
   if(coverOnly)chosen=poster=m;else own.push(m);
   changed=true;
  }
  for(const [picker,input,only] of [['#pickFiles','#chooseFiles',false],['#pickPoster','#choosePoster',true]]){
   $(picker).onclick=()=>$(input).click();
   $(input).onchange=e=>{
    issue.textContent='';
    const problems=new Set();
    for(const file of e.target.files){try{addFile(file,only)}catch(err){problems.add(err.message)}}
    issue.textContent=[...problems].join(' ');e.target.value='';paint();
   };
  }
  $('#assets').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const d=b.dataset;issue.textContent='';
   if(d.choice!==undefined){poster=null;chosen=all()[Number(d.choice)]}
   if(d.remove!==undefined){const [removed]=own.splice(Number(d.remove),1);if(removed===chosen)chosen=null}
   if(d.shift){const i=Number(d.own),j=i+Number(d.shift);[own[i],own[j]]=[own[j],own[i]]}
   changed=true;paint();
  };
  $('#removePoster').onclick=()=>{poster=null;chosen=null;changed=true;issue.textContent='';paint()};
  $('#zoom').oninput=e=>apply({...pos(),zoom:Number(e.target.value)});
  $('#resetCrop').onclick=()=>apply(Yushi.framing());
  let drag;
  viewport.onpointerdown=e=>{
   if(!chosen||!e.isPrimary)return;
   const m=viewport.firstElementChild,w=m.naturalWidth||m.videoWidth,h=m.naturalHeight||m.videoHeight;
   if(!w||!h)return;
   const rect=viewport.getBoundingClientRect(),frame=pos(),k=Math.max(rect.width/w,rect.height/h)*frame.zoom;
   drag={id:e.pointerId,frame,x:e.clientX,y:e.clientY,dx:k*w-rect.width,dy:k*h-rect.height};
   viewport.setPointerCapture(e.pointerId);
  };
  viewport.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const {frame,x,y,dx,dy}=drag;
   apply({...frame,x:dx>.5?frame.x-100*(e.clientX-x)/dx:frame.x,y:dy>.5?frame.y-100*(e.clientY-y)/dy:frame.y});
  };
  viewport.onlostpointercapture=viewport.onpointercancel=viewport.onpointerup=()=>{drag=null};
  viewport.onkeydown=e=>{
   const dir={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!dir)return;
   e.preventDefault();const v=pos();apply({...v,x:v.x+dir[0]*4,y:v.y+dir[1]*4});
  };
  function creditRow(c={}){
   const row=document.createElement('div');row.className='creditRow';
   row.innerHTML='<label>來源名稱或帳號<input class="creditName" maxlength="120" placeholder="@帳號或出處" value="'+esc(c.name)+'"></label><label>原文網址<input class="creditUrl" inputmode="url" type="url" maxlength="2048" placeholder="https://…" value="'+esc(c.url)+'"></label><button type="button">移除來源</button>';
   row.querySelector('button').onclick=()=>row.remove();$('#creditList').append(row);
  }
  if(edit.credits?.length)edit.credits.forEach(creditRow);else creditRow();
  $('#addCredit').onclick=()=>{creditRow();$('#creditList').lastElementChild.querySelector('input').focus()};
  paint();
  $('#editor').addEventListener('close',()=>{for(const url of urls)URL.revokeObjectURL(url);form.remove()},{once:true});
  return async target=>{
   const credits=[];
   for(const row of form.querySelectorAll('.creditRow')){
    const name=row.querySelector('.creditName').value.trim(),value=row.querySelector('.creditUrl').value.trim(),url=Yushi.safeUrl(value);
    if(value&&!url)throw Error('來源網址需以 https:// 或 http:// 開頭，且不可含登入資料。');
    if(name||url)credits.push({name,url});
   }
   if(credits.length)target.credits=credits;else delete target.credits;
   if(!changed&&!creating)return;
   const tasks=[...own,poster].filter(m=>m?.file&&!m.saved);
   for(const [i,m] of tasks.entries()){
    const update=n=>dstatus('上傳媒體 '+(i+1)+' / '+tasks.length+'　'+n+'%');
    update(0);await upload(m,update);
   }
   if(own.length)target.uploads=own.map(m=>({src:m.saved||m.src,video:!!m.video}));else delete target.uploads;
   if(poster)target.poster=poster.saved||poster.src;else delete target.poster;
   if(chosen){
    target.cover=poster?'':chosen.saved||chosen.src;
    target.frame={src:chosen.saved||chosen.src,...pos()};
   }else{delete target.frame;delete target.cover}
  };
 }
 return {formMarkup,attach,usage,tidy};
})();
