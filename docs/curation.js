/* Shared, non-destructive archive curation. IDs remain the original post IDs. */
const Yushi = (() => {
 const cats=['𝗥𝗈𝗇𝗋𝗈𝗇𝗇𝖾𝗋','𝖧ä𝗋𝗆𝖺𝗍𝗂𝗌','𝖪𝖺𝗍𝗍𝖾𝗻𝖻𝖾𝗅𝗅𝖾𝗍𝗃𝖾'];
 const category=p=>{if(cats.includes(p.category))return p.category;const t=[p.text,p.title,...(p.tags||[])].join(' ');if(/윳냥블|貓說過的|泡泡|採訪|翻譯|中字|字幕/i.test(t)||p.category==='翻譯')return cats[0];if(/貓的瑣事|小習慣|\bTMI\b/i.test(t))return cats[2];if(/記錄貓的身影|飯拍|官拍|reels|fancam|直拍|紅毯/i.test(t)||p.category==='飯拍'||p.media?.length)return cats[1];return cats[2]};
 const defaults=cats.map((name,i)=>({
  id:['voice','photos','habits'][i],name,
  description:['貓的呼嚕聲\n泡泡翻譯 #윳냥블🐈🫧  ·  採訪 #貓說過的ᯓ★ ･･･','🔍（ # 記錄貓的身影 ）\n飯拍、官拍、Reels','🔍（ # 貓的瑣事 ）\nTMI 和小習慣'][i]
 }));
 function folders(state){
  const saved=Array.isArray(state?.folders)?state.folders:[];
  const list=defaults.map(d=>({...d})),seen=new Set();
  for(const f of saved){
   if(!f||typeof f.name!=='string'||!f.name.trim()||typeof f.id!=='string'||seen.has(f.id))continue;
   const item={id:f.id,name:f.name.trim(),description:typeof f.description==='string'?f.description:''};
   const idx=list.findIndex(d=>d.id===item.id);
   if(idx>=0)list[idx]=item;
   else if(/^folder-[a-z0-9-]+$/.test(item.id))list.push(item);
   seen.add(item.id);
  }
  return list;
 }
 const fileBase='https://celnrhxknhpprixkrztm.supabase.co/storage/v1/object/public/yushi-posts/';
 const isUpload=src=>typeof src==='string'&&src.startsWith(fileBase)&&/^user\/[a-f0-9-]{36}\.(jpg|png|gif|webp|avif|mp4|webm|mov)$/.test(src.slice(fileBase.length));
 const cached=src=>typeof src==='string'&&src.startsWith(fileBase)&&/^archive\/[0-9]{1,32}(-sm)?\.(webp|mp4)$/.test(src.slice(fileBase.length));
 const validMedia=m=>m&&typeof m.src==='string'&&(/^media\/[a-zA-Z0-9_.-]+$/.test(m.src)||isUpload(m.src)||cached(m.src));
 function safeUrl(input){
  try{const u=new URL(input);if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)return u.href}catch{}
  return '';
 }
 const limit=(n,min,max,fallback)=>Number.isFinite(n)?Math.max(min,Math.min(n,max)):fallback;
 function framing(input={}){
  return {x:limit(input?.x,0,100,50),y:limit(input?.y,0,100,50),zoom:limit(input?.zoom,1,4,1)};
 }
 function frameStyle(input){
  const {x,y,zoom}=framing(input);
  return 'object-position:'+x+'% '+y+'%;transform-origin:'+x+'% '+y+'%;transform:scale('+zoom+')';
 }
 // Cached stills are cover candidates only. Never insert them into the story.
 function coverThumbs(p){
  const seen=new Set(),out=[];
  for(const [i,item] of (p.sources||[p]).entries()){
   const src=item.featureThumb;
   if(!src||seen.has(src)||!validMedia({src})||!/[.](webp|jpg|jpeg|png|gif|avif)$/i.test(src))continue;
   seen.add(src);out.push({src,video:false,still:true,number:i+1});
  }
  return out;
 }
 function preview(p){
  const m=p.poster||p.media?.find(x=>x.src===p.cover)||p.media?.[0];
  if(!validMedia(m))return '';
  const style=frameStyle(p.frame?.src===m.src?p.frame:null);
  const small=cached(m.thumb)||isUpload(m.thumb)||/^media\/\d+_tile\.webp$/.test(m.thumb)?m.thumb:null;
  const img=small?'<img decoding="async" loading="lazy" alt="" src="'+small+'" style="'+style+'">':m.video?'<video muted playsinline preload="metadata" src="'+m.src+'#t=0.1" style="'+style+'"></video>':'<img decoding="async" loading="lazy" alt="" src="'+m.src+'" style="'+style+'">';
  return '<span class="thumb framed'+(m.video?' clip':'')+'">'+img+'</span>';
 }
 const key=x=>String(x).normalize('NFKC').toLowerCase();
 function tags(values){
  const seen=new Set(),out=[];
  for(const x of values){
   const tag=String(x).trim().replace(/^[#＃]+/u,'');
   if(tag&&key(tag)!=="yushi"&&!seen.has(key(tag))){seen.add(key(tag));out.push(tag)}
  }
  return out;
 }
 const parseTags=value=>tags(value.split(/[\s,，、#＃]+/u));
 const searchIndex=new WeakMap();
 function match(p,q){
  if(!q)return true;
  const body=searchIndex.get(p)??key([p.text,...(p.parts||[]).map(x=>x.text),...(p.sources||[]).map(x=>x.title),p.title,p.preview,p.category,p.date,...(p.credits||[]).map(c=>c.name),...p.tags].join(' '));
  if(Object.isFrozen(p))searchIndex.set(p,body);
  return key(q).trim().split(/\s+/).every(w=>w.startsWith('#')?p.tags.some(t=>key(t)===w.slice(1)):body.includes(w));
 }
 function localTime(p){
  const ms=Date.parse(p.timestamp);
  return Number.isFinite(ms)?new Date(ms+8*3600000).toISOString().slice(0,16):p.date+'T00:00';
 }
 // A deliberate blank is distinct from missing data (automatic classification).
 const blank=Object.freeze({id:'uncategorized',name:''});
 const clean={edits:{},groups:[]};
 // Members may be reordered or carry individual archive-date overrides.
 // Keep the original instant (including seconds) and derive its Taipei date.
 function earliestPublication(rows){
  let first=Infinity;
  for(const p of rows){
   const t=Date.parse(p.publicationTime||p.timestamp);
   if(Number.isFinite(t)&&t<first)first=t;
  }
  if(!Number.isFinite(first))return null;
  const timestamp=new Date(first).toISOString();
  return {timestamp,date:localTime({timestamp}).slice(0,10)};
 }
 function patch(post,edit={},list) {
  const p={...post}; for(const k of ['title','text','preview','category'])if(typeof edit[k]==='string')p[k]=edit[k];
  const previous=cats.indexOf(edit.category);
  const resolve=id=>id===blank.id?blank:list.find(f=>f.id===id);
  const folder=resolve(edit.categoryId)
    ||(previous>=0?list[previous]:null)
    ||resolve(post.categoryId)
    ||blank;
  p.category=folder.name;p.categoryId=folder.id;
  if(typeof edit.hidden==='boolean')p.hidden=edit.hidden;
  p.uploads=(edit.uploads||[]).filter(m=>isUpload(m.src));
  p.media=[...(p.media||[]),...p.uploads].filter(validMedia);
  p.directCredits=(edit.credits||[]).map(c=>({name:String(c.name||''),url:safeUrl(c.url)}));
  p.credits=[...p.directCredits,...(post.inheritedCredits||[])];
  p.poster=isUpload(edit.poster)?{src:edit.poster,video:false,thumb:edit.posterThumb}:null;
  p.frame=edit.frame||null;
  p.tags=tags(Array.isArray(edit.tags)?edit.tags:p.tags||[]);
  p.sourceTime=localTime(post);
  if(typeof edit.archiveTime==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(edit.archiveTime)&&Number.isFinite(Date.parse(edit.archiveTime+':00+08:00'))){
   p.timestamp=edit.archiveTime+':00+08:00';p.date=edit.archiveTime.slice(0,10);
  }
  if(typeof edit.cover==='string'){
   const still=edit.cover&&coverThumbs(p).find(m=>m.src===edit.cover);
   p.cover=still?.src||p.media.find(m=>m.src===edit.cover)?.src||null;
   if(still&&!p.poster)p.poster=still;
  }
  if(!post.groupId){
   p.parts=[{id:p.id,text:p.text,media:p.media,url:p.url,pending:p.pending},...(post.replies||[]).filter(r=>r.directAuthor===true).map(r=>({id:r.id,originalText:r.text||'',text:edit.replyText?.[r.id]??r.text,media:(r.media||[]).filter(validMedia),reply:true,url:r.url,pending:r.pending}))];
   p.media=p.parts.flatMap(x=>x.media);
   p.pending=p.pending||p.parts.some(x=>x.pending);
  }
  if(!Array.isArray(edit.tags)&&!post.inboxTags){
   const text=[p.title,p.preview,p.text,...(p.parts||[]).map(part=>part.text)].join(' ').normalize('NFKC').replace(/(?:https?:\/\/|www\.)[^\s\u3000-\u9fff]+/gi,'');
   const extra=[];
   if(/(?:^|[^a-z])(?:yuru|yulu|toilo|toiro)(?![a-z])/i.test(text))extra.push('寵物');
   if(/機場|机场|空港|공항|\bairport\b|順飛|送機|接機|登機門|入境飯拍|出境飯拍/i.test(text))extra.push('機場');
   p.tags=tags([...p.tags,...extra]);
  }
  return p;
 }
 function build(archive,overrides={},state=clean,{includeHidden=false,includeTrash=false}={}){
  const list=folders(state);
  const gone=new Set(Object.keys(state.removed||{}));
  if(!includeTrash)for(const item of Object.values(state.trash||{}))for(const id of item.members)gone.add(String(id));
  const manual=Object.entries(state.edits||{}).filter(([id,e])=>/^8[0-9]{28}$/.test(id)&&e.created&&Number.isFinite(Date.parse(e.created))).map(([id,e])=>({
   id,manual:true,title:'',text:'',timestamp:e.created,date:e.created.slice(0,10),tags:[],media:[],pending:false
  }));
  const source=[...(archive.posts||[]),...(archive.approvedText||[]),...manual].filter(p=>!gone.has(String(p.id))&&!gone.has(String(p.api_id))).map(p=>patch({...p,...overrides[p.id],publicationTime:p.timestamp},state.edits?.[p.id],list));
  const byId=new Map(source.map(p=>[String(p.id),p])),used=new Set(),groups=[];
  for(const g of state.groups||[]){
   if(!Array.isArray(g.members))continue;
   const members=[...new Set(g.members.map(String))].map(id=>byId.get(id)).filter(p=>p&&!used.has(String(p.id)));
   if(members.length<2)continue;
   members.forEach(p=>used.add(String(p.id)));
   const lead=members[0],media=[...new Map(members.flatMap(p=>p.media).map(m=>[m.src,m])).values()];
   const first=g.byPublication?earliestPublication(members):null;
   const item=patch({...lead,...first,byPublication:g.byPublication,id:members.find(p=>String(p.id)===String(g.id))?.id||lead.id,media,cover:state.edits?.[lead.id]?.groupDefaultCover??lead.cover,inheritedCredits:members.flatMap(p=>p.credits),hidden:false,text:members.map(p=>p.text||p.title||'').join('\n\n'),tags:[...new Set(members.flatMap(p=>p.tags))],pending:members.some(p=>p.pending),sources:members.map(p=>({id:p.id,title:p.title,url:p.url,featureThumb:p.featureThumb})),members:members.map(p=>p.id),groupId:g.id,autoDay:g.autoDay},g.edit,list);
   if(g.sameDay){
    item.sameDay=true;
    item.sources.forEach((source,i)=>{source.published=localTime({timestamp:members[i].publicationTime}).slice(11)});
    // A daily entry belongs in each original folder until the owner moves the whole group.
    if(!g.edit?.categoryId&&!g.edit?.category){
     item.dayFolders=[...new Set(members.map(p=>p.categoryId))];
     item.sources.forEach((source,i)=>{source.categoryId=members[i].categoryId});
     const regular=members.find(p=>p.categoryId!=='habits'&&p.categoryId!==blank.id)
      ||members.find(p=>p.categoryId!=='habits');
     if(regular&&(item.categoryId==='habits'||item.categoryId===blank.id)){
      item.categoryId=regular.categoryId;item.category=regular.category;
     }
    }
   }
   const manualBody=g.edit?.text;
   const fragments=typeof manualBody==='string'?manualBody.split(/\n\n---\n\n/):[];
   const paragraphs=manualBody?.split(/\n\n+/)||[];
   const captions=fragments.length===members.length?fragments:paragraphs.length===members.length?paragraphs:[manualBody];
   if(manualBody!=null)item.text=captions.join('\n\n');
   item.parts=members.flatMap((m,i)=>m.parts.map((part,j)=>j?part:{...part,text:g.edit?.captions?.[m.id]??(manualBody==null?(part.text||m.title):(captions[i]??''))}));
   // Keep each caption and reply. Shared files need only one player per merged post.
   const displayed=new Set();
   for(const part of item.parts){
    part.media=(part.media||[]).filter(m=>{
     if(displayed.has(m.src))return false;
     displayed.add(m.src);return true;
    });
   }
   item.text=item.parts.filter(x=>!x.reply).map(x=>x.text).join('\n\n');
   if(item.uploads.length)item.parts.push({media:item.uploads});
   item.pending=members.some(m=>m.pending);
   if(!item.featureThumb&&!item.media.length)item.featureThumb=members.find(m=>validMedia({src:m.featureThumb}))?.featureThumb;
   groups.push(item);
  }
  return [...source.filter(p=>!used.has(String(p.id))),...groups].filter(p=>includeHidden||!p.hidden).sort((a,b)=>Date.parse(b.timestamp||b.date)-Date.parse(a.timestamp||a.date));
 }
 // Historical and new Threads originals use the same Taipei calendar.
 function inFolder(p,id){return p.categoryId===id||!!p.dayFolders?.includes(id)}
 function dayMode(state){
  return ['event','topic','day','off'].includes(state.dayMode)?state.dayMode:'day';
 }
 function eventDate(text,posted){
  const dates=new Set();
  const rest=text.replace(/(?<![0-9])((?:20)?[0-9]{2})(?:[年./-](\d{1,2})[月./-](\d{1,2})日?|(\d{2})(\d{2}))(?!\d)/gu,(...m)=>{
   const y=2000+Number(m[1].slice(-2)),mo=Number(m[2]||m[4]),d=Number(m[3]||m[5]);
   const dt=new Date(Date.UTC(y,mo-1,d));
   dates.add(dt.getUTCFullYear()!==y||dt.getUTCMonth()+1!==mo||dt.getUTCDate()!==d?null:dt.toISOString().slice(0,10));
   return ' ';
  });
  for(const m of rest.matchAll(/(?<!\d)(\d{1,2})[月/](\d{1,2})日?(?!\d)/gu)){
   const year=Number(posted.slice(0,4)),month=Number(m[1]),day=Number(m[2]);
   const choices=[year-1,year,year+1].map(y=>new Date(Date.UTC(y,month-1,day)))
    .filter(dt=>dt.getUTCMonth()+1===month&&dt.getUTCDate()===day&&Math.abs(dt-Date.parse(posted))<=45*86400000);
   if(choices.length!==1)return null;
   dates.add(choices[0].toISOString().slice(0,10));
  }
  if(dates.size>1)return null;
  if(dates.size)return [...dates][0];
  if(/去年|上週|上周|上個月|明天|回顧|回憶|補檔|考古|以前/u.test(text))return null;
  if(/昨天|昨日|昨晚|前天/.test(text)){
   if(/今天|今日|今晚/.test(text)||/前天/.test(text)&&/昨天|昨日|昨晚/.test(text))return null;
   return new Date(Date.parse(posted)-(text.includes('前天')?2:1)*86400000).toISOString().slice(0,10);
  }
  return posted;
 }
 const events=[
  ['機場',/機場|机场|空港|공항|\bairport\b|送機|接機|順飛/],
  ['簽售',/簽售|签售|簽名會|팬싸|팬사인회|fansign/],
  ['直播',/直播|라방|weverse\s*live/],['泡泡',/윳냥블|泡泡|bubble/],
  ['紅毯',/紅毯|红毯|red\s*carpet/],['見面會',/見面會|飯咪|fan\s*meeting/],
  ['演唱會',/演唱會|巡演|콘서트|concert/],['跨年倒數',/跨年|倒數完|倒數的時候/],
  ['音樂銀行',/音樂銀行|music\s*bank/],['人氣歌謠',/人氣歌謠|inkigayo/],
  ['金唱片',/金唱片|golden\s*dis[ck]/],['歌謠大戰',/歌謠大戰|歌谣大战/],
  ['偶運會',/偶運會|偶运会/],['MAMA',/\bmama\b/],['MMA',/\bmma\b/]
 ];
 function dayKey(p,edit,mode){
  const posted=localTime(p).slice(0,10);
  if(mode==='day')return [posted,''];
  const labels=tags(edit.tags||p.tags||[]).map(key);
  const text=key([edit.text??p.text,edit.title??p.title,...labels].join(' ')).replace(/https?:\/\/\S+/gu,' ').replaceAll('臺北','台北');
  const date=mode==='topic'?posted:eventDate(text,posted);
  if(!date)return null;
  const hits=events.filter(([,re])=>re.test(text)).map(([name])=>name);
  if(hits.length>1)return null;
  // A unique named event tag can also serve as the subject. Ignore appearance,
  // generic fan tags and dates by themselves.
  const named=labels.filter(t=>/(?:末場|首場|中場|安可|festival|awards|expo|smtown|mcountdown|musicwave|mama|演唱會|見面會|簽售|飯咪|直播|紅毯)/i.test(t))
   .map(t=>t.replace(/^(?:20)?\d{6}/,'')).filter(t=>t&&!hits.some(name=>key(name)===t));
  if(named.length>1||!hits.length&&!named.length)return null;
  const stages=[...new Set(text.match(/首場|中場|末場|午場|晚場|線上|線下|入境|出境|出發|抵達|返程|彩排|安可|d[1-9](?!\d)|台北|臺北|高雄|東京|大阪|首爾|香港|曼谷|新加坡/g)||[])].sort();
  const subject=[...hits,...named,...stages].join(' · ');
  return [date,subject];
 }
 function isVirtual(g){return g.autoDay&&Object.keys(g.edit||{}).length===0}
 // Virtual groups join the normal editor, but saving an unrelated change must
 // not freeze them. Store only deliberate edits and groups moved to the bin.
 function dayStorage(state){
  const groups=[];
  for(const g of state.groups||[]){
   if(!g.autoDay){groups.push(g);continue}
   if(isVirtual(g)&&!state.trash?.[g.id])continue;
   const {autoDay,...manual}=g;
   groups.push(manual);
  }
  return {...state,groups};
 }
 function groupDays(a,input){
  const state=dayStorage(input),mode=dayMode(state);
  if(mode==='off'||a.demo)return state;
  const locked=new Set([...(a.dayHidden||[]),...Object.keys(state.removed||{}),...Object.keys(state.trash||{}),
   ...Object.keys(state.daySeparate||{})].map(String));
  for(const g of state.groups)for(const id of g.members)locked.add(String(id));
  for(const entry of Object.values(state.trash||{}))for(const id of entry.members||[])locked.add(String(id));
  const buckets=new Map();
  for(const original of [...(a.posts||[]),...(a.approvedText||[])]){
   const id=String(original.id),stamp=Date.parse(original.timestamp);
   if(!Number.isFinite(stamp)||locked.has(id)||locked.has(String(original.api_id))||!/^\d{1,32}$/.test(id))continue;
   const p={...original,...a.dayOverrides?.[id],timestamp:original.timestamp},edit=state.edits?.[id]||{};
   // A member-only thumbnail must not remove its original from an automatic day group.
   const separateCover=edit.groupDefaultCover===undefined&&(edit.poster||edit.frame||edit.cover);
   if(!threadsFirst(p)||p.hidden||edit.hidden||p.reply||p.directAuthor||edit.archiveTime||separateCover||edit.uploads?.length)continue;
   const topic=dayKey(p,edit,mode);
   if(!topic)continue;
   locked.add(id);
   const k=JSON.stringify([...topic,mode==='day'?'':edit.categoryId||p.categoryId||'']);
   if(!buckets.has(k))buckets.set(k,{topic,rows:[]});
   buckets.get(k).rows.push({id,stamp});
  }
  for(const {topic,rows} of buckets.values()){
   rows.sort((a,b)=>a.stamp-b.stamp||a.id.localeCompare(b.id));
   for(let i=0;i+1<rows.length;){
    // Leave two together when a full batch would strand one final post.
    const count=rows.length-i===31?29:30;
    const members=rows.slice(i,i+count).map(r=>r.id);
    state.groups.push({id:members[0],members,byPublication:true,sameDay:true,edit:{},autoDay:topic.join(' ').trim()});
    i+=count;
   }
  }
  return state;
 }
 // Surface same-day singles without changing the public grouping or owner selections.
 function reviewDays(a,state){
  if(['day','off'].includes(dayMode(state)))return [];
  const fixed={...state,groups:state.groups.map(g=>({id:g.id,members:g.members,edit:g.edit})),dayMode:'day'};
  return groupDays(a,fixed).groups.slice(fixed.groups.length);
 }
 function configured(a){return /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(a.comments?.url||'')&&/^sb_publishable_[\w-]+$/.test(a.comments?.key||'')}
 async function request(a,path,{method='GET',body,token,headers={}}={}){
  if(!configured(a))throw Error('資料庫尚未連線');
  const saving=method==='PATCH'&&path.startsWith('/rest/v1/yushi_archive_edits?')&&body?.state;
  if(saving)body={...body,state:dayStorage(body.state)};
  const res=await fetch(a.comments.url.replace(/\/$/,'')+path,{method,headers:{apikey:a.comments.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
  const txt=await res.text();let data;try{data=JSON.parse(txt)}catch{data=txt}
  if(!res.ok)throw Error(data?.msg||data?.message||data?.error_description||'連線失敗（'+res.status+'）');
  if(saving&&Array.isArray(data))for(const row of data)if(row.state)row.state=groupDays(a,row.state);
  return data;
 }
 async function load(a){const rows=await request(a,'/rest/v1/yushi_archive_edits?id=eq.1&select=revision,state');if(!rows?.length)throw Error('管理資料尚未建立');return {...rows[0],state:groupDays(a,rows[0].state)}}
 const prompts={boardName:'留言板',question:'今天發現勇志的哪個可愛瞬間？',hint:'是某個小動作，還是讓你重播了好多次的片段？',feed:'大家的分享'};
 const fonts=['','Zen Maru Gothic','Yomogi','Hachi Maru Pop','Mochiy Pop One'];
 async function inbox(a,token,filter='status=eq.visible'){
  const rows=[];
  for(let i=0;;i+=500){
   const more=await request(a,'/rest/v1/yushi_inbox?select=id,item,status,site_title,site_text,site_preview,site_tags,copy_version&'+filter+'&order=id.desc&limit=500&offset='+i,{token});
   if(!Array.isArray(more))break;
   rows.push(...more);if(more.length<500)break;
  }
  for(const r of rows){
   if(!r.item)continue;
   const item={...r.item};
   for(const k of ['title','text','preview'])if(typeof r['site_'+k]==='string')item[k]=r['site_'+k];
   if(Array.isArray(r.site_tags)){item.tags=tags(r.site_tags);item.inboxTags=true}
   r.item=item;
  }
  return rows.filter(r=>r.item).sort((a,b)=>b.item.timestamp.localeCompare(a.item.timestamp));
 }
 function threadsFirst(p){
  return !p.manual && /^https:\/\/(www\.)?threads\.(net|com)\/@[\w.]+\/post\/[\w-]+\/?(?:[?#].*)?$/i.test(p.url||'');
 }
 // Only the featured copy gets these overrides. Never patch the source or its group.
 function pinCover(s,id,now=Date.now()){
  const schedule=s.pinSchedule?.[id];
  return schedule&&schedule.at<=now?schedule.edit:s.pinCovers?.[id];
 }
 function setPin(s,id,edit,at=0){
  const active=pinCover(s,id);
  s.pinSchedule??={};s.pinCovers??={};
  if(at>Date.now()){
   if(active)s.pinCovers[id]=active;else delete s.pinCovers[id];
   s.pinSchedule[id]={at,edit};
  }else{
   delete s.pinSchedule[id];
   if(edit?.poster||edit?.cover)s.pinCovers[id]=edit;else delete s.pinCovers[id];
  }
 }
 function pinModel(p,override){
  const candidates=[...coverThumbs(p),...(p.media||[])];
  const chosen=isUpload(override?.poster)?{src:override.poster,thumb:override.posterThumb,video:false}:
    candidates.find(m=>m.src===override?.cover);
  if(!chosen){
   const def=p.poster||candidates.find(m=>m.src===(p.frame?.src||p.cover))||candidates[0];
   return {...p,poster:def,cover:def?.src};
  }
  return {...p,poster:chosen,cover:chosen.src,manualCrop:true,frame:override.frame?.src===chosen.src?override.frame:null};
 }
 function pinEdit(model,override){
  if(override)return override;
  const src=model.poster?.src;
  return isUpload(src)&&!model.media.some(m=>m.src===src)?{poster:src,posterThumb:model.poster.thumb}:{};
 }
 // Treat a joined emoji as one glyph, including in previews and animated titles.
 const splitter=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
 const flag=/\p{Regional_Indicator}/u;
 function* clusters(text){
  if(splitter){
   for(const item of splitter.segment(text))yield item.segment;
   return;
  }
  let current='',join=false,pair=false;
  for(const c of text){
   if(current&&!join&&!(pair&&flag.test(c))&&!/[\p{M}\p{Emoji_Modifier}\u200D\u{E0020}-\u{E007F}]/u.test(c)){
    yield current;
    current='';
   }
   pair=!current&&flag.test(c);
   join=c==='\u200D';
   current+=c;
  }
  if(current)yield current;
 }
 function graphemes(text){return Array.from(clusters(text))}
 function clip(text,count,maxUnits=Infinity){
  let result='';
  for(const glyph of clusters(text)){
   if(count--<=0||result.length+glyph.length>maxUnits)break;
   result+=glyph;
  }
  return result;
 }
 const pictograph=/[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\u20E3]/u;
 const colorful=/[\p{Emoji_Presentation}\uFE0F\u20E3\p{Emoji_Modifier}]/u;
 function watchEmoji(root){
  if(!root?.ownerDocument||typeof MutationObserver!=='function')return;
  const doc=root.ownerDocument,style=doc.createElement('style');
  style.id='native-emoji';
  style.textContent='yushi-emoji.nativeEmoji{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",emoji,system-ui,sans-serif!important;font-weight:400!important;font-style:normal!important;font-synthesis:none!important;font-variant:normal!important;letter-spacing:normal!important;text-shadow:none!important;-webkit-text-stroke:0!important;pointer-events:none!important}yushi-emoji.nativeEmoji.nativeText{font-family:system-ui,sans-serif!important}';
  (root.host?root:doc.head).append(style);
  const skip='yushi-emoji,script,style,textarea,input,select,option,svg,[contenteditable]';
  function isolate(node){
   const text=node.data;
   if(!pictograph.test(text)||!node.parentElement||node.parentElement.closest(skip))return;
   const output=doc.createDocumentFragment();
   let cursor=0,end=0;
   for(const glyph of clusters(text)){
    const start=end;
    end+=glyph.length;
    if(!pictograph.test(glyph))continue;
    if(cursor<start)output.append(text.slice(cursor,start));
    const mark=doc.createElement('yushi-emoji');
    mark.className=colorful.test(glyph)&&!glyph.includes('\uFE0E')?'nativeEmoji':'nativeEmoji nativeText';
    mark.textContent=glyph;
    output.append(mark);
    cursor=end;
   }
   if(!cursor)return;
   if(cursor<text.length)output.append(text.slice(cursor));
   node.replaceWith(output);
  }
  function scan(node){
   if(node.nodeType===3)return isolate(node);
   if(node.nodeType!==11&&(node.nodeType!==1||node.closest(skip)))return;
   const walk=doc.createTreeWalker(node,4),pending=[];
   while(walk.nextNode())if(pictograph.test(walk.currentNode.data))pending.push(walk.currentNode);
   pending.forEach(isolate);
  }
  scan(root);
  new MutationObserver(records=>{
   for(const record of records){
    if(record.type==='characterData')isolate(record.target);
    else for(const node of record.addedNodes)if(root.contains(node))scan(node);
   }
  }).observe(root,{childList:true,subtree:true,characterData:true});
 }
 if(typeof document!=='undefined')watchEmoji(document.body);
 // Resolve a member against its own media, even when it is also the group lead.
 function unmerged(archive,overrides,state,ids){
  const wanted=new Set(ids.map(String)),include=p=>wanted.has(String(p.id));
  const subset={posts:archive.posts.filter(include),approvedText:(archive.approvedText||[]).filter(include)};
  const rows=build(subset,overrides,{...state,groups:[]},{includeHidden:true});
  const map=new Map(rows.map(p=>[String(p.id),p]));
  return ids.map(id=>map.get(String(id))).filter(Boolean);
 }
 function chooseThumbnail(group,rows,onPick){
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
  root.innerHTML='<style>'+
   'dialog{box-sizing:border-box;width:min(460px,94vw);max-height:82vh;overflow:auto;overscroll-behavior:contain;padding:0;border:0;border-radius:22px;background:#f5faff;color:#304e6e;font:15px/1.45 system-ui,sans-serif;box-shadow:0 18px 70px #243d582e}dialog::backdrop{background:#273d5966}'+
   'header{position:sticky;top:0;z-index:1;background:#f5faff;padding:16px 16px 8px}h2{font-size:18px;margin:0 0 4px}small{font-size:13px;color:#516c87}button{font:inherit;color:inherit;border:1px solid #d5e6f4;cursor:pointer;border-radius:14px;background:white;padding:9px}button:hover,button:focus-visible{border-color:#72a9d4;background:#eaf5ff}header button{float:right;padding:5px 11px;font-size:14px}'+
   'main{display:grid;gap:7px;padding:6px 12px 16px}main button{display:grid;align-items:center;gap:10px;text-align:left;grid-template-columns:58px minmax(0,1fr) auto}b{font-weight:600;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.thumb{display:grid;place-items:center;border-radius:11px;overflow:hidden;background:#eff1fc;width:58px;height:58px;font-size:13px}.thumb>*{width:58px;height:58px;object-fit:cover}i{font-style:normal;color:#527ba3;font-size:19px}'+
   '</style><dialog aria-labelledby="chooseTitle"><header><button type="button">取消</button><h2 id="chooseTitle">選擇單篇縮圖</h2><small>只改選中的原文，整組封面不變。</small></header><main></main></dialog>';
  const dialog=root.querySelector('dialog'),list=root.querySelector('main');
  let picked;
  root.querySelector('header button').onclick=()=>dialog.close();
  const order=group.members.map(String);
  for(const p of rows){
   const button=document.createElement('button'),id=String(p.id);
   const still=!p.poster&&!p.cover&&coverThumbs(p)[0];
   const tile=preview(still?{...p,poster:still}:p);
   button.type='button';
   button.innerHTML=(tile||'<span class="thumb">無圖</span>')+'<span><small></small><b></b></span><i aria-hidden="true">›</i>';
   button.querySelector('small').textContent='第 '+(order.indexOf(id)+1)+' 篇 · '+localTime(p).replace('T',' ');
   button.querySelector('b').textContent=clip((p.title||p.text||'未命名貼文').trim(),55);
   button.onclick=()=>{picked=id;dialog.close()};
   list.append(button);
  }
  if(!rows.length)list.textContent='暫時找不到可編輯的原文。';
  document.body.append(host);
  watchEmoji(root);
  dialog.onclose=()=>{host.remove();onPick(picked)};
  dialog.showModal();
  return dialog;
 }
 return {unmerged,chooseThumbnail,graphemes,clip,watchEmoji,pinModel,pinEdit,pinCover,setPin,inFolder,earliestPublication,groupDays,dayMode,dayStorage,reviewDays,coverThumbs,threadsFirst,prompts,fonts,inbox,blank,fileBase,isUpload,safeUrl,framing,frameStyle,preview,key,tags,parseTags,match,localTime,folders,cats,category,validMedia,clean,build,request,load};
})();


if(typeof module!=='undefined'&&module.exports)module.exports=Yushi;

