/* Owner media editor. Files stay in memory until the owner publishes. */
function createMediaComposer({$,authToken,ownerRequest,dstatus,status}){
 const formats={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
 const MAX=50000000,BUCKET='/storage/v1/object/yushi-posts';
 const formMarkup=`
  <section class="compose-media">
   <div class="row split"><strong>照片與影片</strong><button type="button" id="pickFiles">＋ 加入媒體</button></div>
   <input hidden type="file" id="chooseFiles" multiple accept="${Object.keys(formats).join(',')}">
   <small>可多選，每個檔案最多 50 MB。照片轉 WebP，GIF 保留動畫。大影片會嘗試壓縮，請留在此頁。儲存後，知道檔案網址的人都能查看。</small>
   <div id="fileIssue" role="alert"></div>
   <div id="coverTools"><strong>編輯縮圖與封面</strong></div>
   <div class="coverActions">
    <button type="button" id="pickVideo" class="primary">
     <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 8.5V15.5L16 12Z" fill="currentColor" stroke-linejoin="round"/></svg>
     從影片選縮圖</button>
    <button type="button" id="pickPoster">另選封面圖</button>
   </div>
   <small id="stillHint"></small>
   <input hidden type="file" id="choosePoster" accept="image/jpeg,image/png,image/webp,image/gif,image/avif">
   <input type="file" id="frameFile" accept="video/*,.mp4,.mov,.webm" hidden>
   <div id="framePanel" hidden>
    <select id="videoSource" aria-label="選擇貼文影片" hidden></select>
    <video muted playsinline preload="auto" aria-label="影片畫面預覽"></video>
    <output for="frameRange" aria-live="off"></output>
    <input id="frameRange" type="range" min="0" step="1" aria-label="選擇影片畫面">
    <div class="frameSteps"><button type="button" id="prevFrame">‹ 上一幀</button><button type="button" id="playFrame">播放</button><button type="button" id="nextFrame">下一幀 ›</button></div>
    <div class="coverActions"><button type="button" id="takeFrame" class="primary">用這幀當縮圖</button><button type="button" id="cancelFrame">取消</button></div>
   </div>
   <div id="assets"></div>
   <button id="localFrame" type="button">從手機或電腦另選影片</button>
   <div id="posterRow" hidden><small>已選封面圖，可拖曳、縮放後儲存。</small><button type="button" id="removePoster">移除封面圖</button></div>
   <div id="cropArea" hidden>
    <div id="cropView" aria-label="拖曳調整封面位置" tabindex="0"></div>
    <small>用手指拖曳取景，讓人物對準十字。只調整預覽，原圖保持完整。</small>
    <div class="zoom-bar"><label for="zoom">縮放</label><input type="range" min="1" max="4" step=".01" id="zoom"><output id="scale"></output><button type="button" id="resetCrop">重設</button></div>
   </div>
   <small id="emptyCover">這篇還沒有可用的縮圖。可從影片選畫面或另選封面圖。</small>
  </section>
  <section class="compose-source">
   <div class="row split"><strong>來源（選填）</strong><button id="addCredit" type="button">＋ 其他來源</button></div>
   <div id="creditList"></div>
  </section>`;
 function collect(s){
  const paths=new Set();
  for(const e of [...Object.values(s.pinSchedule||{}).map(row=>row.edit||{}),...Object.values(s.pinCovers||{}),...Object.values(s.edits||{}),...(s.groups||[]).map(g=>g.edit||{})]){
   for(const src of [e.poster,e.posterThumb,e.cover,...[...(e.uploads||[]),...(e.savedPosters||[])].flatMap(m=>[m.src,m.thumb])])if(Yushi.isUpload(src))paths.add(src.slice(Yushi.fileBase.length));
  }
  return paths;
 }
 async function remove(paths){
  const safe=paths.filter(k=>Yushi.isUpload(Yushi.fileBase+k));
  for(let i=0;i<safe.length;i+=50)await ownerRequest(BUCKET,{method:'DELETE',body:{prefixes:safe.slice(i,i+50)}});
 }
 async function usage(sweep=false){
  try{
   const used=await ownerRequest('/rest/v1/rpc/yushi_space_owner',{method:'POST',body:{}});if(Number.isFinite(used)&&$('#storageUsed'))$('#storageUsed').textContent='共用空間剩餘 '+(Math.max(0,1e9-used)/1e6).toFixed(1)+' MB';
   const info=await ownerRequest('/rest/v1/rpc/yushi_media_info',{method:'POST',body:{}});
   if(!info||!Number.isFinite(info.bytes))return;

   if(sweep&&info.unused?.length)await remove(info.unused);
  }catch{/* The editor is also usable while the space indicator is unavailable. */}
 }
 async function tidy(previous,next){
  const remaining=collect(next),unused=[...collect(previous)].filter(path=>!remaining.has(path));
  try{await remove(unused)}catch{status('貼文已儲存，移除的媒體將在下次登入後再清理。')}
  if(unused.length||remaining.size!==collect(previous).size)await usage();
 }
 async function optimize(entry){
  const file=entry.file;
  if(!file||entry.prepared)return;
  const el=document.createElement(entry.video?'video':'img'),url=URL.createObjectURL(file);
  el.muted=true;el.playsInline=true;
  const canvas=(size)=>{
   const w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight;
   const c=document.createElement('canvas'),k=Math.min(1,size/Math.max(w,h));
   c.width=Math.max(2,2*Math.round(w*k/2));c.height=Math.max(2,2*Math.round(h*k/2));
   c.getContext('2d').drawImage(el,0,0,c.width,c.height);return c;
  };
  const imageBlob=async size=>{
   const c=canvas(size);
   const encode=type=>new Promise(ok=>c.toBlob(ok,type,.8));
   const b=await encode('image/webp');
   if(b?.type==='image/webp')return b;
   // Some mobile browsers decode WebP but only export PNG or JPEG.
   if(entry.captured){
    const jpg=await encode('image/jpeg');
    if(jpg?.type==='image/jpeg')return jpg;
   }
   throw Error('瀏覽器無法轉 WebP');
  };
  try{
   await new Promise((ok,fail)=>{
    const t=setTimeout(()=>fail(Error('媒體讀取逾時')),18000);
    el[entry.video?'onloadeddata':'onload']=()=>{clearTimeout(t);ok()};
    el.onerror=()=>{clearTimeout(t);fail(Error('瀏覽器無法解碼這個檔案'))};el.src=url;
   });
   entry.small={file:await imageBlob(420)};
   if(!entry.video){
    if(file.type!=='image/gif')entry.file=await imageBlob(1800);
   }else if(Math.max(el.videoWidth,el.videoHeight)>1280||file.size>3000000){
    if(!el.captureStream||!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error('此瀏覽器不支援影片壓縮');
    const c=canvas(1280),stream=c.captureStream(30),tracks=el.captureStream().getAudioTracks();
    if(!tracks.length)throw Error('無法確認影片音軌');
    for(const t of tracks)stream.addTrack(t);
    const type=['video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!type)throw Error('此瀏覽器不支援影片編碼');
    const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:1500000,audioBitsPerSecond:96000});
    const chunks=[];
    await new Promise((ok,fail)=>{
     let frame;
     const stop=()=>{clearTimeout(timer);cancelAnimationFrame(frame);if(rec.state!=='inactive')rec.stop()};
     const timer=setTimeout(()=>{fail(Error('壓縮逾時'));stop()},(el.duration+25)*1000);
     const draw=()=>{if(document.hidden){fail(Error('壓縮時請留在此頁'));stop();return}
      c.getContext('2d').drawImage(el,0,0,c.width,c.height);frame=requestAnimationFrame(draw)};
     rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=ok;rec.onerror=()=>{fail(Error('編碼失敗'));stop()};
     el.onended=stop;rec.start();draw();el.play().catch(e=>{fail(e);stop()});
    });
    const out=new Blob(chunks,{type});
    if(!out.size)throw Error('編碼失敗');
    if(out.size<file.size)entry.file=out;
   }
  }catch(e){
   if(!confirm((e.message||'壓縮失敗')+'。要改用原檔上傳嗎？'))throw Error('已停止上傳，請換檔案或瀏覽器再試。');
  }finally{if(entry.video)el.pause();URL.revokeObjectURL(url)}
  entry.prepared=true;
 }
 async function upload(entry,progress){
  const token=await authToken(),file=entry.file;
  const used=await ownerRequest('/rest/v1/rpc/yushi_space_owner',{method:'POST',body:{}});
  if(!Number.isFinite(used)||used+file.size>900000000)throw Error('容量無法確認或將超過 900 MB，已暫停上傳。');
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
 // Read presentation times rather than assuming every video is 30 fps.
 function frameTimes(buffer){
  const v=new DataView(buffer),u=i=>v.getUint32(i),s=i=>v.getInt32(i),b=i=>v.getUint8(i);
  const times=[],limit=300000;
  if(u(0)===0x1a45dfa3){
   let track=0,scale=1e6;
   function vint(at,id=false){
    let mask=128,n=1;
    while(mask&&!(b(at)&mask)){mask>>=1;n++}
    if(!mask)throw Error();
    let x=id?b(at):b(at)&(mask-1);
    for(let j=1;j<n;j++)x=x*256+b(at+j);
    return [x,at+n];
   }
   function elements(start,end,fn){
    for(let i=start;i<end;){
     const [id,k]=vint(i,true),[size,a]=vint(k),z=Math.min(end,a+size);
     fn(id,a,z);i=z;
    }
   }
   function num(a,z){let n=0;for(;a<z;a++)n=n*256+b(a);return n}
   function block(a,time){
    const [t,k]=vint(a);
    if(t===track&&track){
     if((b(k+2)&6)||times.length>=limit)throw Error();
     times.push((time+v.getInt16(k))*scale/1e9);
    }
   }
   elements(0,v.byteLength,(id,a,z)=>{
    if(id!==0x18538067)return;
    elements(a,z,(id,a,z)=>{
     if(id===0x1549a966)elements(a,z,(i,l,h)=>{if(i===0x2ad7b1)scale=num(l,h)});
     if(id===0x1654ae6b)elements(a,z,(i,l,h)=>{
      if(i!==174||track)return;
      let kind,n;elements(l,h,(i,l,h)=>{if(i===131)kind=num(l,h);if(i===215)n=num(l,h)});
      if(kind===1)track=n;
     });
     if(id===0x1f43b675){
      let t=0;elements(a,z,(i,l,h)=>{
       if(i===231)t=num(l,h);
       if(i===163)block(l,t);
       if(i===160)elements(l,h,(i,l)=>{if(i===161)block(l,t)});
      });
     }
    });
   });
  }else{
   function boxes([start,end],name){
    const list=[];
    for(let i=start;i+8<=end;){
     const code=String.fromCharCode(b(i+4),b(i+5),b(i+6),b(i+7));
     let size=u(i),head=8;
     if(size===1){size=u(i+8)*4294967296+u(i+12);head=16}
     if(size===0)size=end-i;
     if(size<head||i+size>end)throw Error();
     if(code===name)list.push([i+head,i+size]);
     i+=size;
    }
    return list;
   }
   const first=(a,n)=>boxes(a,n)[0];
   const root=[0,v.byteLength],moov=first(root,'moov');
   if(first(root,'moof'))throw Error();
   for(const tr of boxes(moov,'trak')){
    const md=first(tr,'mdia'),handler=first(md,'hdlr');
    if(!handler||u(handler[0]+8)!==0x76696465)continue;
    const m=first(md,'mdhd')[0],hz=u(m+(b(m)?20:12)),table=first(first(md,'minf'),'stbl');
    let t=0;
    function runs(key,fn){
     const r=first(table,key);if(!r)return;
     const [a,z]=r,n=u(a+4);if(a+8+n*8>z)throw Error();
     for(let j=a+8;j<a+8+n*8;j+=8)fn(u(j),b(a)?s(j+4):u(j+4));
    }
    runs('stts',(n,d)=>{if(times.length+n>limit||!d)throw Error();while(n--){times.push(t);t+=d}});
    let at=0;
    runs('ctts',(n,d)=>{if(at+n>times.length)throw Error();while(n--)times[at++]+=d});
    times.sort((a,b)=>a-b);
    let origin=times[0];
    const ed=first(tr,'edts'),el=ed&&first(ed,'elst');
    if(el){
     const k=el[0];if(u(k+4)!==1)throw Error();
     const off=b(k)?s(k+16)*4294967296+u(k+20):s(k+12);
     if(off>=0)origin=off;
    }
    for(let j=0;j<times.length;j++)times[j]=(times[j]-origin)/hz;
    break;
   }
  }
  if(!times.length||times.some(t=>!Number.isFinite(t)))throw Error();
  return times.sort((a,b)=>a-b);
 }
 function framePicker(form,onPick){
  const panel=form.querySelector('#framePanel'),player=panel.querySelector('video'),range=panel.querySelector('input');
  const prev=panel.querySelector('#prevFrame'),next=panel.querySelector('#nextFrame');
  const play=panel.querySelector('#playFrame'),take=panel.querySelector('#takeFrame'),note=panel.querySelector('output');
  let controller,stamp=0,url,times=[],approx=false;
  function stop(){
   stamp++;controller?.abort();player.onloadedmetadata=null;player.pause();play.textContent='播放';
   player.removeAttribute('src');player.load();
   if(url)URL.revokeObjectURL(url);url=null;panel.hidden=true;times=[];
  }
  const lock=()=>{prev.disabled=next.disabled=take.disabled=range.disabled=play.disabled=true};
  function ready(){
   if(!times.length||player.seeking||player.readyState<2)return;
   range.disabled=take.disabled=play.disabled=false;
   prev.disabled=+range.value===0;next.disabled=+range.value===times.length-1;
  }
  function show(i){
   range.value=i;prev.disabled=i===0;next.disabled=i===times.length-1;
   note.textContent=(approx?'時間微調':'第 '+(i+1)+' / '+times.length+' 幀')+'　'+times[i].toFixed(3)+' 秒';
   range.setAttribute('aria-valuetext',note.textContent);
  }
  function follow(){
   if(!times.length||player.seeking)return;
   let low=0,high=times.length;
   while(low+1<high){
    const mid=(low+high)>>1;
    if(times[mid]<=player.currentTime)low=mid;else high=mid;
   }
   show(low);
  }
  player.ontimeupdate=follow;
  player.onplay=()=>{play.textContent='暫停'};
  player.onpause=()=>{play.textContent='播放';follow()};
  play.onclick=async()=>{
   if(!player.paused){player.pause();return}
   const token=stamp;
   try{
    if(player.ended||+range.value===times.length-1)player.currentTime=0;
    await player.play();
   }catch(e){if(token===stamp&&e.name!=='AbortError')note.textContent='請拖曳時間軸選擇畫面。'}
  };
  function seek(index){
   if(!times.length)return;
   const i=Math.max(0,Math.min(times.length-1,index));
   player.pause();show(i);take.disabled=true;
   const end=times[i+1]??player.duration;
   player.currentTime=times[i]+(end-times[i])*.5;
   ready();
  }
  player.onseeked=player.onloadeddata=ready;
  player.onerror=()=>{if(player.hasAttribute('src')){lock();times=[];note.textContent='影片無法解碼，請改用可播放的 MP4 或另選封面。'}};
  range.oninput=()=>seek(+range.value);
  prev.onclick=()=>seek(+range.value-1);next.onclick=()=>seek(+range.value+1);
  panel.querySelector('#cancelFrame').onclick=()=>{stop();form.querySelector('#pickVideo').focus()};
  take.onclick=async()=>{
   if(!times.length||player.seeking||player.readyState<2)return;
   player.pause();const token=stamp;lock();
   try{
    const canvas=document.createElement('canvas'),k=Math.min(1,1800/Math.max(player.videoWidth,player.videoHeight));
    canvas.width=Math.round(player.videoWidth*k);canvas.height=Math.round(player.videoHeight*k);
    canvas.getContext('2d').drawImage(player,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92));
    if(token!==stamp)return;
    if(!blob)throw Error();
    onPick(blob);
   }catch{if(token===stamp){note.textContent='取圖失敗，請改選其他畫面或本機影片。';ready()}}
  };
  return {stop,open:async media=>{
   stop();const token=stamp;controller=new AbortController();
   panel.hidden=false;lock();range.value=0;range.removeAttribute('aria-valuetext');
   note.textContent='正在讀取影片…';panel.scrollIntoView({block:'center'});
   try{
    let file=media.file;
    if(!file){
     const response=await fetch(media.src,{signal:controller.signal,credentials:'omit'});
     if(!response.ok)throw Error();
     file=await response.blob();
    }
    if(token!==stamp)return;
    let points=[];
    if(file.size<=75000000)try{points=frameTimes(await file.arrayBuffer())}catch{}
    if(token!==stamp)return;
    player.onloadedmetadata=()=>{
     if(token!==stamp)return;
     const d=player.duration;
     if(!Number.isFinite(d)||d<=0){note.textContent='無法讀取片長，請換一支影片。';return}
     times=points.filter(t=>t>=0&&t<d);approx=!times.length;
     if(approx){const n=Math.min(300000,Math.ceil(d*30));times=Array.from({length:n},(_,i)=>i*d/n)}
     range.max=times.length-1;range.disabled=false;seek(0);
    };
    player.src=url=URL.createObjectURL(file);player.load();
   }catch{if(token===stamp)note.textContent='無法讀取這支影片，請從手機或電腦另選影片。'}
  }};
 }
 function attach(form,p,edit,creating,coverOnly=false){
  const urls=[],own=(edit.uploads||[]).filter(m=>Yushi.isUpload(m.src)).map(m=>({...m}));
  const base=p.media.filter(m=>!own.some(x=>x.src===m.src));
  const stills=Yushi.coverThumbs(p).filter(m=>!p.media.some(x=>x.src===m.src));
  const all=()=>[...stills,...base,...own];
  const isVideo=m=>m.video||/\.(mp4|mov|webm)$/i.test(m.src);
  const videos=()=>all().filter(isVideo);
  const source=form.querySelector('#videoSource');
  let lastVideo;
  function openVideo(media){
   issue.textContent='';
   const clips=videos();
   if(clips.includes(media))lastVideo=media;
   source.hidden=clips.length<2||!clips.includes(media);
   source.replaceChildren(...clips.map((m,i)=>new Option('影片 '+(i+1)+' ／ '+clips.length+'　·　第 '+(all().indexOf(m)+1)+' 個媒體',i)));
   source.selectedIndex=clips.indexOf(media);
   picker.open(media);
  }
  source.onchange=()=>openVideo(videos()[source.selectedIndex]);
  $('#pickVideo').onclick=()=>{
   const clips=videos();
   if(!clips.length){$('#frameFile').click();return}
   openVideo(clips.includes(lastVideo)?lastVideo:clips.includes(chosen)?chosen:clips[0]);
  };
  let poster=Yushi.isUpload(edit.poster)?{src:edit.poster,thumb:edit.posterThumb,video:false}:null;
  let chosen=poster||all().find(x=>x.src===(p.frame?.src||p.cover))||all()[0];
  const positions=new Map();
  if(chosen&&chosen.src===p.frame?.src)positions.set(chosen.src,Yushi.framing(p.frame));
  const viewport=$('#cropView'), issue=$('#fileIssue');
  const pos=()=>positions.get(chosen?.src)||Yushi.framing();
  let changed=false;
  const alternatives=(edit.savedPosters||[]).filter(x=>Yushi.isUpload(x.src));
  if(alternatives.length){
   const box=document.createElement('div');box.className='row';
   $('#posterRow').before(box);
   for(const [i,m] of alternatives.entries()){
    const b=document.createElement('button');b.type='button';b.textContent='使用其他組封面 '+(i+1);
    b.onclick=()=>{chosen=poster={...m,video:false};positions.set(m.src,Yushi.framing(m.frame));changed=true;paint()};
    box.append(b);
   }
  }
  function apply(v,dirty=true){
   if(!chosen)return;
   const frame=Yushi.framing(v);positions.set(chosen.src,frame);
   const el=viewport.firstElementChild;
   if(el)el.style.cssText=Yushi.frameStyle(frame);
   $('#zoom').value=frame.zoom;$('#scale').textContent=Math.round(frame.zoom*100)+'%';
   if(dirty)changed=true;
  }
  function visual(m){
   if(coverOnly&&Yushi.validMedia({src:m.thumb}))return '<img alt="" draggable="false" src="'+esc(m.thumb)+'">';
   return isVideo(m)?'<video muted playsinline preload="metadata" src="'+esc(m.src)+'#t=0.1"></video>':'<img alt="" draggable="false" src="'+esc(m.src)+'">';
  }
  const picker=framePicker(form,blob=>{
   addFile(blob,true);poster.captured=true;paint();$('#cropArea').scrollIntoView({block:'nearest'});
  });
  $('#localFrame').onclick=()=>$('#frameFile').click();
  $('#frameFile').onchange=e=>{
   const file=e.target.files[0];if(file)openVideo({file});e.target.value='';
  };
  function paint(){
   picker.stop();
   if(!chosen)chosen=all()[0];
   const clips=videos();
   $('#localFrame').hidden=!clips.length;
   $('#stillHint').textContent=clips.length?
    (clips.length>1?'可切換這篇的 '+clips.length+' 支影片。':'')+'播放或拖曳時間軸選畫面，再調整取景。另選的本機影片不會上傳。':
    (p.media_type==='VIDEO'||p.pending?'尚無可用影片，可到「媒體備份」指定備份，完成後再回來選。':'')+'從手機或電腦選影片時，只會儲存選取的畫面。';
   $('#assets').innerHTML=all().map((m,i)=>{
    const j=own.indexOf(m);
    const videoIndex=clips.indexOf(m);
    const label=m.still?(p.sources?'第 '+m.number+' 篇縮圖':'存檔縮圖'):videoIndex>=0?'影片 '+(videoIndex+1):i+1;
    return '<div class="asset"><button class="assetPick" type="button" data-choice="'+i+'" aria-pressed="'+(chosen===m)+'" aria-label="使用第 '+(i+1)+' 個媒體當封面">'+visual(m)+'<span>'+((chosen===m?'✓ ':'')+label)+'</span></button>'+
      (videoIndex>=0?'<button type="button" data-grab="'+i+'" aria-label="從影片 '+(videoIndex+1)+' 選縮圖">選這支影片</button>':'')+
      (j<0||coverOnly?'': '<div class="assetTools">'+(own.length>1?'<button type="button" aria-label="向前移" data-shift="-1" data-own="'+j+'" '+(!j?'disabled':'')+'>‹</button><button type="button" aria-label="向後移" data-shift="1" data-own="'+j+'" '+(j===own.length-1?'disabled':'')+'>›</button>':'')+'<button type="button" class="danger" data-remove="'+j+'">移除</button></div>')+'</div>';
   }).join('');
   $('#assets').hidden=!all().length;
   $('#posterRow').hidden=!poster;
   $('#cropArea').hidden=!chosen;$('#emptyCover').hidden=!!chosen;
   viewport.innerHTML=chosen?visual(chosen):'';
   if(chosen){
    viewport.firstElementChild.onerror=()=>{issue.textContent='這個媒體暫時無法預覽。請選其他縮圖、另選封面圖或從本機影片取幀。'};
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
   if(d.grab!==undefined){openVideo(all()[Number(d.grab)]);return}
   if(d.choice!==undefined){poster=null;lastVideo=null;chosen=all()[Number(d.choice)]}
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
  if(coverOnly){
   form.querySelector('.compose-source').hidden=true;
   $('#pickFiles').parentElement.hidden=true;
   $('#chooseFiles').nextElementSibling.hidden=true;
  }
  if(edit.credits?.length)edit.credits.forEach(creditRow);else creditRow();
  $('#addCredit').onclick=()=>{creditRow();$('#creditList').lastElementChild.querySelector('input').focus()};
  paint();
  $('#editor').addEventListener('close',()=>{picker.stop();for(const url of urls)URL.revokeObjectURL(url);form.remove()},{once:true});
  return async target=>{
   if(!form.querySelector('#framePanel').hidden)throw Error('請先按「用這幀當縮圖」或「取消」。');
   const credits=[];
   for(const row of form.querySelectorAll('.creditRow')){
    const name=row.querySelector('.creditName').value.trim(),value=row.querySelector('.creditUrl').value.trim(),url=Yushi.safeUrl(value);
    if(value&&!url)throw Error('來源網址需以 https:// 或 http:// 開頭，且不可含登入資料。');
    if(name||url)credits.push({name,url});
   }
   if(!coverOnly){if(credits.length)target.credits=credits;else delete target.credits}
   if(!changed&&!creating)return;
   const tasks=[...own,poster].filter(m=>m?.file&&!m.saved);
   for(const [i,m] of tasks.entries()){
    const update=n=>dstatus('上傳媒體 '+(i+1)+' / '+tasks.length+'　'+n+'%');
    dstatus('處理媒體 '+(i+1)+' / '+tasks.length+'，請留在此頁…');
    await optimize(m);
    if(m.small&&!m.small.saved)await upload(m.small,()=>{});
    if(m.small)m.thumb=m.small.saved;
    update(0);await upload(m,update);
   }
   if(!coverOnly){if(own.length)target.uploads=own.map(m=>({src:m.saved||m.src,video:!!m.video,thumb:m.thumb}));else delete target.uploads}
   if(poster?.thumb)target.posterThumb=poster.thumb;else delete target.posterThumb;
   if(poster)target.poster=poster.saved||poster.src;else delete target.poster;
   if(chosen){
    target.cover=poster?'':chosen.saved||chosen.src;
    target.frame={src:chosen.saved||chosen.src,...pos()};
   }else{delete target.frame;delete target.cover}
  };
 }
 return {formMarkup,attach,usage,tidy};
}
// The full admin page loads its session helpers after this script.
const Composer=createMediaComposer({
 $:s=>$(s),authToken:()=>authToken(),ownerRequest:(...args)=>ownerRequest(...args),
 dstatus:s=>dstatus(s),status:s=>status(s)
});
