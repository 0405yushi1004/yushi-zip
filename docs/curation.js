/* Shared, non-destructive archive curation. IDs remain the original post IDs. */
const Yushi = (() => {
 const cats=['𝗥𝗈𝗇𝗋𝗈𝗇𝗇𝖾𝗋','𝖧ä𝗋𝗆𝖺𝗍𝗂𝗌','𝖪𝖺𝗍𝗍𝖾𝗻𝖻𝖾𝗅𝗅𝖾𝗍𝗃𝖾'];
 const category=p=>{if(cats.includes(p.category))return p.category;const t=[p.text,p.title,...(p.tags||[])].join(' ');if(/윳냥블|貓說過的|泡泡|採訪|翻譯|中字|字幕/i.test(t)||p.category==='翻譯')return cats[0];if(/記錄貓的身影|飯拍|官拍|reels|fancam|直拍|紅毯/i.test(t)||p.category==='飯拍'||p.media?.length)return cats[1];return cats[2]};
 const validMedia=m=>m&&/^media\/[a-zA-Z0-9_.-]+$/.test(m.src);
 const clean={edits:{},groups:[]};
 function patch(post,edit={}) {
  const p={...post}; for(const k of ['title','text','preview','category'])if(typeof edit[k]==='string')p[k]=edit[k];
  p.category=category(p);if(typeof edit.hidden==='boolean')p.hidden=edit.hidden;
  p.media=(p.media||[]).filter(validMedia);
  p.tags=Array.isArray(p.tags)?p.tags:[];
  if(typeof edit.cover==='string'){p.cover=p.media.find(m=>m.src===edit.cover)?.src||null}
  return p;
 }
 function build(archive,overrides={},state=clean,{includeHidden=false}={}){
  const source=(archive.posts||[]).map(p=>patch({...p,...overrides[p.id]},state.edits?.[p.id]));
  const byId=new Map(source.map(p=>[String(p.id),p])),used=new Set(),groups=[];
  for(const g of state.groups||[]){
   if(!Array.isArray(g.members))continue;
   const members=[...new Set(g.members.map(String))].map(id=>byId.get(id)).filter(p=>p&&!used.has(String(p.id)));
   if(members.length<2)continue;
   members.forEach(p=>used.add(String(p.id)));
   const lead=members[0],media=[...new Map(members.flatMap(p=>p.media).map(m=>[m.src,m])).values()];
   const item=patch({...lead,id:members.find(p=>String(p.id)===String(g.id))?.id||lead.id,media,cover:lead.cover,hidden:false,text:members.map(p=>p.text||p.title||'').join('\n\n'),tags:[...new Set(members.flatMap(p=>p.tags))],pending:members.some(p=>p.pending),sources:members.map(p=>({id:p.id,title:p.title,url:p.url})),members:members.map(p=>p.id),groupId:g.id},g.edit);
   groups.push(item);
  }
  return [...source.filter(p=>!used.has(String(p.id))),...groups].filter(p=>includeHidden||!p.hidden).sort((a,b)=>String(b.timestamp||b.date).localeCompare(String(a.timestamp||a.date)));
 }
 function configured(a){return /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(a.comments?.url||'')&&/^sb_publishable_[\w-]+$/.test(a.comments?.key||'')}
 async function request(a,path,{method='GET',body,token,headers={}}={}){
  if(!configured(a))throw Error('資料庫尚未連線');
  const res=await fetch(a.comments.url.replace(/\/$/,'')+path,{method,headers:{apikey:a.comments.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
  const txt=await res.text();let data;try{data=JSON.parse(txt)}catch{data=txt}
  if(!res.ok)throw Error(data?.msg||data?.message||data?.error_description||'連線失敗（'+res.status+'）');
  return data;
 }
 async function load(a){const rows=await request(a,'/rest/v1/yushi_archive_edits?id=eq.1&select=revision,state');if(!rows?.length)throw Error('管理資料尚未建立');return rows[0]}
 return {cats,category,validMedia,clean,build,request,load};
})();
