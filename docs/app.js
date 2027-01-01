const $=s=>document.querySelector(s)
// Small food stickers for the archive and its sections.
const snackArt={
 boba:['珍珠奶茶',`<g transform="rotate(7 24 24)"><path fill="#ffc0d5" d="M25 15l3-13h5l-3 14"/>
 <path fill="#fff9ea" d="M8 15h32l-3.5 26q-.4 3-4 3h-17q-3.6 0-4-3z"/>
 <path fill="#f6ce9f" stroke="none" d="M10 19q6 2 14 0t14 0l-3 22-2 1H15l-2-2z"/>
 <rect x="6" y="11" width="36" height="6" rx="3" fill="#ffe1ec"/>
 <path stroke="#fff" d="M14 20l1 7"/>
 <g stroke="none" fill="#906963">${[[17,37],[23,39],[29,34],[33,39],[20,32]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.65"/>').join('')}</g></g>`],
 hot:['火雞麵',`<path fill="#ff8970" d="M15 20Q9 13 17 7q0 5 4 4l4-10q8 5 6 12l5-5q4 6-1 13Z"/><path fill="#ffe296" stroke="none" d="M20 18q-2-4 5-9l4 9"/>
 <path fill="#a4c6ea" stroke="#92b2d2" d="M6 19h36l-5 22q-1 3-5 3H16q-4 0-5-3Z"/>
 <path stroke="#fff0c5" stroke-width="3" d="M12 26h24M15 39h18"/>
 <rect x="4" y="16" width="40" height="6" rx="3" fill="#ffd3d9"/>
 <path stroke="#fff9e7" stroke-width="2.8" d="M13 32q3-5 6 0t6 0t6 0t5 0"/>`],
 choco:['巧克力',`<g transform="rotate(18 24 24)"><rect x="10" y="4" width="28" height="37" rx="4" fill="#bb795f"/>
 <path d="M24 5v20M11 15h26"/><path stroke="#f5b398" d="M14 11V8h5m9 3V8h5"/>
 <path fill="#fffcf4" d="M8 18l10 5 6-4 6 4 10-5-2 14H10Z"/>
 <path fill="#ffc3d6" d="M8 23q16 6 32 0l-1 18q-1 3-4 3H13q-3 0-4-3Z"/></g>`],
 tea:['布丁奶茶',`<path fill="#ffe6cd" d="M34 21q14-6 12 4-1 8-13 10z"/><path fill="#fff" d="M36 25q9-5 5 2l-6 4Z"/>
 <ellipse cx="22" cy="41" rx="20" ry="3" fill="#e6c7e6"/>
 <path fill="#fff4df" d="M4 18h35q0 23-17 23T4 18Z"/>
 <ellipse cx="21.5" cy="18" rx="17.5" ry="5" fill="#cf9260"/>
 <path fill="#ffe590" d="M12 17l2-9h15l2 9q-9 4-19 0Z"/><ellipse cx="21.5" cy="8" rx="7.5" ry="2.5" fill="#d88c55"/>
 `],
 ramen:['拉麵',`<path d="M18 15 41 3M20 17l24-9"/><path fill="#ffda7f" d="M5 24q-1-9 7-8 1-7 7-4 5-5 9 1 8-2 9 5 7-1 6 7Z"/>
 <path d="M14 21q3-6 6-2t6-2m-9-1q1-2 3-1" stroke="#dda36c"/>
 <ellipse transform="rotate(35 33 17)" cx="33" cy="17" rx="7" ry="8.5" fill="#fffdf2"/><circle cx="33" cy="18" r="3.6" fill="#ffb54a" stroke="none"/>
 <rect x="15" y="38" width="18" height="6" rx="2" fill="#a3d4e9"/><path fill="#bde7f9" d="M3 23h42q-3 18-21 18T3 23Z"/><path stroke="#fff" d="M8 26h32"/>`],
 fries:['薯條',`<g fill="#ffdc80"><path d="M12 30 4 11l7-3 9 18M15 25 12 5l7-1 4 20M20 25l1-16h7l-1 19M27 25l4-22 7 2-4 23M32 27l6-16 6 3-6 17"/></g>
 <path fill="#ff9f9d" d="M5 19q19 10 38 0l-4 22q-.5 3-4 3H13q-3.5 0-4-3Z"/><path stroke="#ffefe2" d="M10 25l2 10"/>`],
 pudding:['小布丁',`<ellipse cx="24" cy="39" rx="21" ry="6" fill="#ffeaf4"/><path fill="#ffe392" d="M7 36l5-20h24l5 20q-1 5-17 5T7 36Z"/>
 <path fill="#d38b5e" d="M11 19q1-8 13-8t13 8q0 3-5 2t-6 2q-4 2-6-2t-9-2Z"/><path d="M24 9q0-5 6-7"/><circle cx="23" cy="10" r="5" fill="#ff8396"/>`],
 pearls:['珍珠',`<g fill="#a5745e" stroke="#f4dac6"><circle cx="24" cy="16" r="12"/><circle cx="14" cy="30" r="12"/><circle cx="34" cy="30" r="12"/></g>
 <path stroke="#f9d6b7" stroke-width="3" d="M17 14q1-4 5-5M7 29q1-4 4-5m16 5q1-4 4-5"/>`],
 cheese:['起司球',`<g fill="#ffd682"><circle cx="24" cy="16" r="12"/><circle cx="14" cy="30" r="12"/><circle cx="34" cy="30" r="12"/></g><path stroke="white" d="M17 14q1-4 5-5M7 29q1-4 4-5m16 5q1-4 4-5"/><path stroke="#e8ae7f" d="M17 33h1m19 0h1m-10-19h1"/>`]
}
const menuSnacks=['boba','hot','tea','ramen','fries']
function snack(key){
 const [name,art]=snackArt[key]||snackArt.cheese
 const outline=({boba:'#dcc0b9',hot:'#ddb5b9',choco:'#d7a9a3',tea:'#dfbda7',ramen:'#b1c6db',fries:'#e9b3a4',pudding:'#dfb797',cheese:'#e3b98e'})[key]||'#dcc0b9'
 return '<svg class="snack" aria-hidden="true" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><title>'+name+'</title><g stroke="'+outline+'" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none">'+art+'</g></svg>'
}
const snackStyles=document.createElement('style')
snackStyles.textContent=`
main #desk nav button svg.snack{width:36px;height:36px;filter:drop-shadow(0 2px 0 #ffffffbb);transition:transform .22s ease}
main #desk nav button[aria-pressed=true] svg.snack{transform:translateY(-2px) rotate(-7deg)}
#brand svg.snack{width:24px;height:24px}
.like[aria-pressed=true],.fav[aria-pressed=true]{--rim:#eed698;--treat:#fff3bd;--shade:#ffe7a3;--shine:#ffffff;--twinkle:#f3c782;--little:#f9d6a1;--gloss:1}
#tools .fav svg{width:21px;height:21px}
:is(.like,.fav) svg :is(path,circle){transition:fill .16s ease,stroke .16s ease,opacity .16s ease}
@media(prefers-reduced-motion:reduce){:is(.like,.fav) svg :is(path,circle){transition:none}}
body .tile{background-size:contain;background-repeat:no-repeat;background-position:center;mix-blend-mode:normal!important}
`+['pudding','fries','tea','ramen','boba','hot','choco','cheese'].map((k,i)=>'body .tile.t'+i+'{background-image:url("data:image/svg+xml,'+encodeURIComponent(snack(k))+'")}').join('')
document.head.append(snackStyles)

const icons={
 grid:'<g fill="#c88971" stroke="#d6a89b" stroke-width="1.3"><rect x="2" y="2" width="9" height="5.5" rx="1.4"/><rect x="13" y="2" width="9" height="5.5" rx="1.4"/><rect x="2" y="9" width="9" height="5.5" rx="1.4"/><rect x="13" y="9" width="9" height="5.5" rx="1.4"/><rect x="2" y="16" width="9" height="5.5" rx="1.4"/><rect x="13" y="16" width="9" height="5.5" rx="1.4"/></g>',
 rows:'<path d="M4 5h16M4 12h16M4 19h16" stroke-width="4" stroke="#e2b59c"/><path d="M4 5h16M4 12h16M4 19h16" stroke-width="2" stroke="#ffd887"/>',
 chat:'<path d="M21 11q0 9-10 8l-7 2 1-4C-2 8 7 0 15 4q6 1 6 7Z" fill="#ffe1ba" stroke="#d8af9e"/><path d="M7 11h.2m4.5 0h.2m4.5 0h.2" stroke="#946967" stroke-width="3"/>',
 search:'<circle cx="10" cy="10" r="7.5" fill="#ffdfaf" stroke="#cda79e"/><path d="M15.5 15.5 21 21" stroke="#c99e8d" stroke-width="3"/><path stroke="#af7461" stroke-width="2.8" d="M7 8h.1m5 3h.1M8 13h.1M12 6h.1"/>',
 filter:'<path d="M2 7h20M2 17h20" stroke="#c79a8a"/><circle cx="9" cy="7" r="3.5" fill="#ffc5cf" stroke="#cda79e"/><circle cx="15" cy="17" r="3.5" fill="#ffe390" stroke="#cda79e"/>',
 star:'<g stroke="none" transform="translate(.3 .5) scale(.92)"><path d="M9.28 3.79 C10.84 .89 13.16 .89 14.72 3.79 L15.92 6.04 Q16.37 6.88 17.35 7.05 L19.69 7.45 C23.33 8.07 23.93 10.52 21.37 13.04 L19.56 14.82 Q18.96 15.42 19.08 16.47 L19.4 18.87 C19.88 22.32 17.77 23.53 14.84 22.04 L12.98 21.09 Q12 20.59 11.02 21.09 L9.16 22.04 C6.23 23.53 4.12 22.32 4.6 18.87 L4.92 16.47 Q5.04 15.42 4.44 14.82 L2.63 13.04 C.07 10.52 .67 8.07 4.31 7.45 L6.65 7.05 Q7.63 6.88 8.08 6.04Z" fill="var(--treat,#ffffff)"/><path d="M2.25 10.45 C4.3 13.2 6.64 13.56 6.31 16.45 C5.59 21.69 7.58 21.21 10.36 19.86 Q12 19 13.64 19.86 C16.54 21.38 18.38 21.3 17.69 16.45 C17.36 13.56 19.7 13.2 21.75 10.45 Q22.4 11.22 20.8 12.97 L19.13 14.58 Q18.59 15.25 18.65 16.68 L19.06 19.94 Q18.72 23.56 15.24 21.87 L12.83 20.62 Q12 20.24 11.17 20.62 L8.76 21.87 Q5.28 23.56 4.94 19.94 L5.35 16.68 Q5.41 15.25 4.87 14.58 L3.2 12.97 Q1.6 11.22 2.25 10.45Z" fill="var(--shade,#e4effc)"/><path d="M9.28 3.79 C10.84 .89 13.16 .89 14.72 3.79 L15.92 6.04 Q16.37 6.88 17.35 7.05 L19.69 7.45 C23.33 8.07 23.93 10.52 21.37 13.04 L19.56 14.82 Q18.96 15.42 19.08 16.47 L19.4 18.87 C19.88 22.32 17.77 23.53 14.84 22.04 L12.98 21.09 Q12 20.59 11.02 21.09 L9.16 22.04 C6.23 23.53 4.12 22.32 4.6 18.87 L4.92 16.47 Q5.04 15.42 4.44 14.82 L2.63 13.04 C.07 10.52 .67 8.07 4.31 7.45 L6.65 7.05 Q7.63 6.88 8.08 6.04Z" stroke="var(--rim,#b8cce4)" stroke-width="1.57" fill="none"/><path opacity="var(--gloss,0)" d="M6.05 10.38 Q8.9 10.18 9.7 8.79" stroke="var(--shine,#ccdef5)" stroke-width="1.45" stroke-linecap="round" fill="none"/><circle opacity="var(--gloss,0)" cx="10.86" cy="6.74" r=".72" fill="var(--shine,#ccdef5)"/></g><g stroke="none"><path d="M20.07 .19 Q20.43 2.93 22.99 3.25 Q20.43 3.61 20.07 6.23 Q19.68 3.61 17.09 3.25 Q19.68 2.92 20.07 .19Z" fill="var(--twinkle,#f5c9d7)"/><circle cx="22.01" cy="17.7" r=".94" fill="var(--little,#bdd4ef)"/></g>',
 arrow:'<path d="M5 19 19 5M6 5h13v13"/>',
 thread:'<path d="M21 8Q19 2 12 2C-1 2-1 22 12 22 24 22 23 11 13 11 5 11 7 18 12 17 18 16 16 3 8 9"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>'
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const external=(url,txt)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+txt+'</a>'
const allowed=u=>/^https:\/\/(www\.)?threads\.(net|com)\//i.test(u)
let archive,posts,cat='全部',tag='',from='',to='',q='',cap=0,liked=false
function pulseStar(button){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 button.querySelector('svg')?.animate?.([
  {transform:'scale(.89)'},{transform:'scale(1.24) rotate(6deg)',offset:.47},{transform:'scale(1)'}
 ],{duration:310,easing:'ease-out'})
}
const likeKey='yushiLikes'
let favorites=new Set()
try{favorites=new Set(JSON.parse(localStorage[likeKey]||'[]'))}catch{}
// A star saved before grouping must still find the entry, even if its lead changes.
const favoriteIds=p=>p.archiveMembers||(p.sameDay&&p.members)||[p.archiveId??p.id]
const isFavorite=p=>favoriteIds(p).some(id=>favorites.has(id))
function toggleFavorite(p){
 if(isFavorite(p)){for(const id of favoriteIds(p))favorites.delete(id)}
 else favorites.add(p.archiveId??p.id)
}
let words=Yushi.prompts,fontIndex=0;
let cats,descriptions,extras,boardNotice=''
const colors=['#ffe5aa','#ffc8d9','#bde4ff','#c3eadc','#ddd4ff','#ffd9bb']
/* Use only images belonging to this post. An editor's choice always wins. */
function previewKey(m){return (m?.thumb||m?.src||'').split('/').pop()}
function cropHint(m){return archive?.previewLayout?.[previewKey(m)]}
function preferredImage(options,manual=false){
 const valid=options.filter(m=>Yushi.validMedia(m)&&(!m.video||Yushi.validMedia({src:m.thumb}))&&!unavailable.has(m.thumb||m.src))
 let best=valid[0]
 if(manual||!best)return best
 const score=m=>cropHint(m)?.[0]||0
 for(const candidate of valid)if(score(candidate)>score(best))best=candidate
 return score(best)>score(valid[0])+9?best:valid[0]
}
function previewHTML(p){
 const html=Yushi.preview(p).replace('<span class="thumb','<span data-cover-id="'+esc(p.id)+'"'+(p.archiveId!=null?' data-cover-pin':'')+' class="thumb')
 if(!html||p.manualCrop||(p.frame&&p.frame.src===p.poster?.src))return html
 return html.replace('class="thumb framed','class="thumb smart framed')
}
// Layout of a single source at any card aspect ratio. Coordinates describe
// the visible subject area, including groups; no identity data is needed.
function thumbnailBox(w,h,iw,ih,box){
 const fit=Math.min(w/iw,h/ih), cover=Math.max(w/iw,h/ih)
 if(!box?.[0])return [fit,0,0]
 const [,x,y,b,d,group]=box
 const cx=x*iw/1000,cy=y*ih/1000
 const bw=b*iw/1000,bh=d*ih/1000
 // Keep some hair above the forehead, and space below the chin.
 const left=Math.max(0,cx-bw*(group?0.56:0.68))
 const right=Math.min(iw,cx+bw*(group?0.56:0.68))
 const top=Math.max(0,cy-bh*(group?0.84:0.98))
 const bottom=Math.min(ih,cy+bh*(group?0.66:0.71))
 const safe=Math.min(w/(right-left),h/(bottom-top))
 const target=h*(group ? .58 : .43)/bh
 const zoom=Math.min(target,cover*(group?1.12:1.55),Math.max(cover,1.05))
 const scale=Math.max(fit,Math.min(safe,Math.max(cover,zoom)))
 function align(view,size,center,from,to,ratio){
  const full=size*scale
  if(full<=view+.01)return 0
  const lo=Math.max(view-full,-from*scale)
  const hi=Math.min(0,view-to*scale)
  const start=Math.min(hi,Math.max(lo,view*ratio-center*scale))
  return start+(full-view)/2
 }
 return [scale,align(w,iw,cx,left,right,.5),align(h,ih,cy,top,bottom,.52)]
}
function framePreview(box){
 const img=box.querySelector('img'),w=box.clientWidth,h=box.clientHeight
 if(!w||!h||!img?.naturalWidth)return
 const key=img.getAttribute('src').split('/').pop()
 const iw=img.naturalWidth,ih=img.naturalHeight
 const [s,x,y]=thumbnailBox(w,h,iw,ih,archive?.previewLayout?.[key])
 const blurred=s*iw<w-.6||s*ih<h-.6
 box.classList.toggle('fullView',blurred)
 if(blurred)box.style.setProperty('--preview-fill','url('+JSON.stringify(img.currentSrc)+')')
 else box.style.removeProperty('--preview-fill')
 img.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) scale('+(s/Math.min(w/iw,h/ih)).toFixed(4)+')'
}
const previewObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
 for(const entry of entries)framePreview(entry.target)
}):null
const previewRoot=document.querySelector('#archiveView')
previewRoot.addEventListener('load',event=>{
 const box=event.target.closest?.('.smart')
 if(!box||event.target.tagName!=='IMG')return
 framePreview(box)
 previewObserver?.observe(box)
},true)
if(previewObserver)new MutationObserver(records=>{
 for(const row of records)for(const node of row.removedNodes){
  if(node.nodeType!==1||node.isConnected)continue
  if(node.matches('.smart'))previewObserver.unobserve(node)
  for(const box of node.querySelectorAll('.smart'))previewObserver.unobserve(box)
 }
}).observe(previewRoot,{subtree:true,childList:true})

function picture(p){
 if(archive.demo&&p.photo!=null)return '<div class="thumb photo photo'+Number(p.photo)+'"></div>'
 const thumb=previewHTML(p)
 if(thumb)return thumb
 return '<div class="thumb paper"><div class="tile t'+(p.icon??extras[p.category]??1)+'"></div></div>'
}
// Accept one complete date alongside ordinary keywords and tags.
function searchTerms(value){
 const tokens=value.trim().split(/\s+/)
 for(const [i,token] of tokens.entries()){
  const raw=token.normalize('NFKC')
  const parts=raw.match(/^(\d{2}|\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})$/)
  let digits=parts?parts[1]+parts[2].padStart(2,'0')+parts[3].padStart(2,'0'):raw
  if(/^\d{6}$/.test(digits))digits='20'+digits
  if(!/^\d{8}$/.test(digits))continue
  const date=digits.slice(0,4)+'-'+digits.slice(4,6)+'-'+digits.slice(6)
  if(Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date){
   tokens.splice(i,1)
   return {date,words:tokens.join(' ')}
  }
 }
 return {date:'',words:value.trim()}
}
let searchDates
function timelineUI(){
 const panel=$('#timeline'),input=$('.search input'),options=$('#options')
 const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>'
 const choose=(id,label)=>'<select id="'+id+'" aria-label="'+label+'"></select>'
 panel.innerHTML='<div class="timeTop"><strong>從哪一天開始看？</strong><button type="button" id="backSearch" hidden>↩ 回到搜尋結果</button><button type="button" id="clearTime">清除日期</button></div>'+
 '<div class="timeFields">'+choose('yearPick','年份')+choose('monthPick','月份')+choose('dayPick','日期')+'</div>'+
 '<div id="sortPick" role="group" aria-label="瀏覽方向"><button type="button" data-order="desc">新到舊</button><button type="button" data-order="asc">舊到新</button><button type="button" data-order="day" hidden>只看當天</button></div>'+
 '<small role="status" id="dateHint"></small>'
 const year=$('#yearPick'),month=$('#monthPick'),day=$('#dayPick'),order=$('#sortPick'),folder=$('#folderPick')
 const years=[...new Set(posts.map(p=>p.date.slice(0,4)))].sort().reverse()
 year.innerHTML=option('','全部年份')+years.map(v=>option(v,v+' 年')).join('')
 folder.innerHTML=option('','全部分類')+Yushi.folders(stateForTimeline).map(f=>option(f.id,f.name)).join('')+option('uncategorized','未分類')
 const fill=(el,n,label,unit)=>el.innerHTML=option('','全部'+label)+Array.from({length:n},(_,i)=>option(String(i+1).padStart(2,'0'),(i+1)+unit)).join('')
 fill(month,12,'月份',' 月')
 function days(){
  const last=month.value?new Date(Date.UTC(Number(year.value||2000),Number(month.value),0)).getUTCDate():0
  fill(day,last,'日期',' 日')
  day.disabled=!month.value
 }
 function setDate(date){
  const [y='',m='',d='']=date.split('-')
  if(y&&![...year.options].some(o=>o.value===y))year.add(new Option(y+' 年',y))
  year.value=y;month.value=m;days();day.value=d
 }
 days()
 let mode='desc',back=null,typed=''
 function clearRange(){
  from=to=''
  options.querySelectorAll('input[type=date]').forEach(el=>el.value='')
 }
 function untype(){
  if(searchTerms(q).date)input.value=q=searchTerms(q).words
  typed=''
 }
 function clear(){
  untype();setDate('');clearRange();back=null;mode='desc'
 }
 function rangeChanged(){
  untype();setDate('');back=null
  mode=from&&!to?'asc':'desc'
 }
 function read(){
  const terms=searchTerms(q)
  if(typed!==terms.date){
   typed=terms.date
   if(typed)clearRange()
   setDate(typed)
  }
  const y=year.value,m=month.value,d=day.value
  const range=from&&to&&from!==to
  const anchor=y&&m&&d?[y,m,d].join('-'):range?'':from||to
  const active=!!(q.trim()||tag||from||to||y||m||folder.value)
  const editing=document.activeElement===input||panel.contains(document.activeElement)
  if((!active&&!panel.contains(document.activeElement)&&options.hidden)||(!anchor&&mode==='day'))mode='desc'
  order.querySelector('[data-order="day"]').hidden=!anchor
  order.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.order===mode))
  $('#backSearch').hidden=!back
  $('#clearTime').hidden=!(y||m||from||to)
  folder.hidden=cat!=='全部'&&cat!=='最新'
  panel.hidden=!active&&options.hidden&&!editing
  $('#dateHint').textContent=''
  return {active,y,m,d,mode,anchor,range,f:folder.hidden?'':folder.value,words:terms.words,canBrowse:!back&&!!(terms.words||tag||range||(!anchor&&(y||m)))}
 }
 order.onclick=e=>{
  const button=e.target.closest('[data-order]')
  if(!button)return
  mode=button.dataset.order;render()
 }
 panel.onchange=e=>{
  back=null;untype();clearRange()
  if(e.target===year)month.value=''
  if(e.target!==day)days()
  render()
 }
 $('#clearTime').onclick=()=>{clear();render()}
 input.onfocus=()=>{panel.hidden=false}
 panel.onfocusout=input.onblur=()=>setTimeout(()=>{
  if(!q.trim()&&!tag&&!from&&!to&&!year.value&&!month.value&&!folder.value&&options.hidden&&document.activeElement!==input&&!panel.contains(document.activeElement))panel.hidden=true
 },0)
 // A date heading opens the surrounding archive. Restore the previous search in place.
 function browse(date){
  back={q,tag,from,to,mode,typed,y:year.value,m:month.value,d:day.value,date,keep:$('#list').querySelectorAll('.entry,.habitRow').length}
  input.value=q=tag=typed=''
  $('#options select').value=''
  if(mode==='day')mode='desc'
  clearRange();setDate(date);render()
  panel.scrollIntoView({block:'start'})
 }
 $('#backSearch').onclick=()=>{
  if(!back)return
  const saved=back
  back=null
  q=saved.q;tag=saved.tag;from=saved.from;to=saved.to;mode=saved.mode;typed=saved.typed
  input.value=q;$('#options select').value=tag
  options.querySelectorAll('input[type=date]').forEach((el,i)=>el.value=i?to:from)
  year.value=saved.y;month.value=saved.m;days();day.value=saved.d
  render(0,saved.keep)
  const point=[...document.querySelectorAll('#list [data-browse]')].find(b=>b.dataset.browse===saved.date)
  if(point){point.focus({preventScroll:true});point.scrollIntoView({block:'center'})}
 }
 return {read,rangeChanged,browse,forget:()=>{back=null}}
}
function timelinePosts(items,filters){
 const {y,m,d,f,anchor,range,mode}=filters
 const forward=mode==='asc'
 const result=items.filter(p=>{
  if(f&&!Yushi.inFolder(p,f))return false
  if(range)return p.date>=from&&p.date<=to
  if(!anchor)return (!y||p.date.startsWith(y))&&(!m||p.date.slice(5,7)===m)&&(!d||p.date.slice(8,10)===d)
  if(mode==='day')return p.date===anchor
  return forward?p.date>=anchor:p.date<=anchor
 })
 result.sort((a,b)=>b.date.localeCompare(a.date))
 if(forward)result.reverse()
 const hint=$('#dateHint')
 if(anchor){
  const label=anchor.replaceAll('-','.')
  const direction=forward?'往更新的日期':'往更早的日期'
  if(mode==='day')hint.textContent=label+(result.length?' 當天的貼文':' 當天沒有符合條件的貼文。')
  else if(!result.length)hint.textContent='從 '+label+' '+direction+'找不到貼文，試試另一個方向。'
  else if(result[0].date!==anchor)hint.textContent=label+' 當天沒有符合條件的貼文，從 '+result[0].date.replaceAll('-','.')+' 開始。'
  else hint.textContent='從 '+label+' 開始，'+direction+'看。'
 }else if(range)hint.textContent=from.replaceAll('-','.')+' ～ '+to.replaceAll('-','.')
 else if(filters.canBrowse&&result.length)hint.textContent='點「從這天看」可查看該日期前後的其他貼文。'
 return result
}
let stateForTimeline
const titleStyle=document.createElement('style')
titleStyle.textContent=`
#hero h1.cloudTitle{display:flex;align-items:center;justify-content:center;white-space:nowrap;font-size:clamp(12px,4.55cqw,24px)!important;font-weight:400;line-height:1.55;letter-spacing:.06em;-webkit-text-stroke:0;color:#425f7b;text-shadow:0 1px 2px #ffffff55}
.cloudTitle span{display:inline-block;transform:translateY(var(--lift)) rotate(var(--tilt))}
.cloudTitle .flourish{font-family:system-ui,sans-serif;font-size:.88em;color:#aa829c}
#hero .skyArt svg g[transform]{stroke:#aac3da;stroke-width:1.45}
#hero .skyArt svg{filter:drop-shadow(0 2px 5px #b5caf51c)}
@media(prefers-reduced-motion:no-preference){
 .cloudTitle span{animation:yushiSway 4.8s ease-in-out infinite}
}
@keyframes yushiSway{
 0%,100%{transform:translateY(calc(var(--lift) - .115em)) rotate(calc(var(--tilt) - 1.5deg))}
 50%{transform:translateY(calc(var(--lift) + .115em)) rotate(calc(var(--tilt) + 1.5deg))}
}
`
document.head.append(titleStyle)
function softenTitle(heading){
 const title=heading.textContent.replace(/\u202c/g,'')
 const letters=Yushi.graphemes(title)
 heading.setAttribute('aria-label',title)
 heading.lang='ja'
 heading.className='cloudTitle'
 heading.replaceChildren(...letters.map((letter,i)=>{
  const glyph=document.createElement('span')
  glyph.textContent=letter
  glyph.setAttribute('aria-hidden','true')
  const x=letters.length>1?2*i/(letters.length-1)-1:0
  glyph.style.setProperty('--lift',(.54*x*x-.19).toFixed(3)+'em')
  glyph.style.setProperty('--tilt',(x*8).toFixed(2)+'deg')
  glyph.style.animationDelay=(-4.8+i*.22)+'s'
  if(i<3||i>=letters.length-3)glyph.className='flourish'
  return glyph
 }))
}
function ui(){
 $('#brand').innerHTML=snack('pearls')+' yushi.zip'
 const profile=archive.account?external('https://www.threads.com/@'+encodeURIComponent(archive.account),icon('thread')+' @'+esc(archive.account)+' '+icon('arrow')):'<button id="example">'+icon('thread')+' @'+esc(archive.account)+' '+icon('arrow')+'</button>'
 $('#tools').innerHTML='<button class="fav" aria-label="只看收藏" aria-pressed="'+liked+'">'+icon('star')+'</button>'+profile
 if($('#example'))$('#example').onclick=()=>openDialog('<h2>Threads</h2><p>帳號尚未連結。設定完成後，這裡會直接開啟你的 Threads 個人頁。</p>')
 $('.fav').onclick=()=>{leaveWall();liked=!liked;$('.fav').setAttribute('aria-pressed',liked);pulseStar($('.fav'));render()}
 $('#hero').innerHTML='<h1 style="font-size:clamp(16px,4.5vw,30px);overflow-wrap:anywhere">ꕤꔛ‬꒰猫に関するすべて꒱ꔛ‬ꕤ‬</h1><div class="sub">Yushi.zip　 /　 0405</div><div class="skyArt" aria-hidden="true"><svg viewBox="0 0 400 110"><g fill="white" stroke="#e1eafa" stroke-width="1.3"><path d="M4 68C-1 59 7 51 15 53C12 31 41 24 49 44C60 35 77 45 73 56C93 55 94 75 76 75H18Q8 75 4 68Z"/><path d="M307 87C306 78 314 72 323 74C322 57 345 51 353 65C361 50 386 54 384 72C403 73 403 94 383 94H323Q310 94 307 87Z"/></g><g transform="translate(324 18)" stroke="#97a3c2" stroke-width="1.7"><path d="M7 42Q-2 33 6 22L7 8Q7 4 12 7L22 14Q28 12 35 14L46 6Q50 3 50 10L51 24Q57 39 47 43Q25 51 7 42Z" fill="#fff"/><path d="M13 28q3 4 7 0m15 0q3 4 7 0M25 32q2 3 3 0q2 3 4 0" fill="none"/><path d="M10 33h5m26 0h5" stroke="#ffd0de" stroke-width="4"/><path d="M11 39c-6 6 1 12 6 9c6-3 4-9 1-10M37 39c-4 7 3 12 7 8q4-3 1-8" fill="#fff"/></g><path d="M64 10q0 10 10 11q-10 0-10 11q0-11-10-11q10-1 10-11M292 81q0 8 8 8q-8 0-8 8q0-8-8-8q8 0 8-8" fill="#ffdfa7" stroke="none"/></svg></div><em>✦</em><em>✧</em>'
 softenTitle($('#hero h1'))
 if(Yushi.fonts[fontIndex])$('#hero h1').style.fontFamily=Yushi.fonts[fontIndex]
 $('.search').innerHTML='<label>'+icon('search')+'<input type="search" placeholder="搜尋關鍵字、標籤或日期（如 251102）" aria-label="搜尋"></label><button class="filter" aria-label="日期與標籤" aria-expanded="'+!$('#options').hidden+'">'+icon('filter')+'</button>'
 $('input').value=q
 let typing
 $('input').oninput=e=>{
  clearTimeout(typing)
  searchDates.forget();q=e.target.value
  if(!e.isComposing)typing=setTimeout(()=>render(),100)
 }
 $('input').oncompositionend=e=>{clearTimeout(typing);searchDates.forget();q=e.target.value;typing=setTimeout(()=>render(),100)}
 $('.filter').onclick=()=>{$('#options').hidden=!$('#options').hidden;$('.filter').setAttribute('aria-expanded',!$('#options').hidden);render()}
 $('nav').innerHTML=cats.map((c,i)=>'<button data-cat="'+esc(c)+'" style="--folder:'+colors[i%6]+'">'+snack(menuSnacks[i])+'<span>'+esc(c)+'</span></button>').join('')
 $('nav').insertAdjacentHTML('beforeend','<button id="wallTab" aria-controls="wall" aria-pressed="false" style="--folder:#d6c7ff">'+snack('pudding')+'<span>'+esc(words.boardName)+'</span></button>')
 $('#wallTab').onclick=()=>{if(location.hash!=='#board')location.hash='board';else showWall()}
 document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{leaveWall();searchDates.forget();$('#folderPick').value='';cat=b.dataset.cat;if(cat==='全部')deckKey=null;history.replaceState(null,'',location.pathname+location.search+(cat===habitsName?'#habits':cat==='最新'?'#latest':''));tag='';$('#options select').value='';render();$('#tagShelf').scrollLeft=0})
 const tags=Yushi.tags(posts.flatMap(p=>p.tags))
 $('#options').innerHTML='<label>起日<input type="date" value="'+from+'"></label><label>迄日<input type="date" value="'+to+'"></label><select aria-label="標籤"><option value="">全部標籤</option>'+tags.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select><select id="folderPick" aria-label="篩選分類"></select><button id="reset">清除篩選</button>'
 $('#options select').value=tag
 $('#options').onchange=e=>{
  searchDates.forget()
  if(e.target.type==='date'){
   const d=$('#options').querySelectorAll('input[type=date]')
   from=d[0].value;to=d[1].value;searchDates.rangeChanged()
  }
  tag=$('#options select').value;render()
 }
 searchDates=timelineUI()
 $('#reset').onclick=reset
 render()
 if(location.hash==='#board')showWall()
}
function reset(){if(['#habits','#latest','#timeline'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search);tag=q=from=to='';cat='全部';liked=false;$('#options').hidden=true;ui();$('#tagShelf').scrollLeft=0}
let layout='grid'
try{if(localStorage.yushiLayout==='rows')layout='rows'}catch{}
function tagLink(x,style=''){
 return '<button class="tag-link"'+style+' data-tag="'+esc(x)+'" aria-pressed="'+(Yushi.key(tag)===Yushi.key(x))+'">#'+esc(x)+'</button>'
}
// Start each post at a stable shade and alternate lighter and deeper blues.
const tagBlues=['#e4f3ff','#bddfff','#d3ebff','#accff4','#c7e4fa']
function postTags(p,download=false){
 const start=Array.from(String(p.id)).reduce((n,c)=>(n*31+c.codePointAt(0))%tagBlues.length,0)
 return p.tags.map((t,i)=>{
  const color=tagBlues[(start+i)%tagBlues.length]
  const style=' style="--tag-blue:'+color+'"'
  return download?'<span'+style+'>#'+esc(t)+'</span>':tagLink(t,style)
 }).join('')
}
function chooseTag(x){
 searchDates.forget()
 if($('dialog').open)$('dialog').close()
 tag=Yushi.key(tag)===Yushi.key(x)?'':x
 const select=$('#options select')
 select.value=[...select.options].find(o=>Yushi.key(o.value)===Yushi.key(tag))?.value||''
 render();$('#tagShelf').scrollLeft=0;$('#tagShelf').scrollIntoView({block:'nearest'})
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tag]');if(b)chooseTag(b.dataset.tag)})
let habitsName='',observer=null
let popular=new Set(),published=new Map()
const isPinned=p=>(p.members||[p.id]).some(id=>popular.has(String(id)))
const publishedAt=p=>p.byPublication?Date.parse(p.timestamp):Math.max(...(p.members||[p.id]).map(id=>published.get(String(id))||Date.parse(p.timestamp)||0))
// Keep a shuffled cycle on this device. At a cycle boundary, avoid the previous visit.
let lastDraw={}
function samplePins(pool){
 const key='yushi-zip.home-draw.v1'
 try{lastDraw=JSON.parse(localStorage.getItem(key))||lastDraw}catch{}
 const ids=name=>new Set(Array.isArray(lastDraw[name])?lastDraw[name]:[])
 const seen=ids('seen'),recent=ids('recent')
 const fresh=[],earlier=[],previous=[]
 for(const row of pool){
  const id=String(row.entry.id)
  ;(recent.has(id)?previous:seen.has(id)?earlier:fresh).push(row)
 }
 function shuffle(items){
  for(let i=items.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[items[i],items[j]]=[items[j],items[i]]
  }
  return items
 }
 const chosen=[...shuffle(fresh),...shuffle(earlier),...shuffle(previous)].slice(0,17)
 const current=chosen.map(row=>String(row.entry.id))
 const next=chosen.length>fresh.length?current.slice(fresh.length):[...seen,...current]
 lastDraw={recent:current,seen:next}
 try{localStorage.setItem(key,JSON.stringify(lastDraw))}catch{}
 return chosen
}
function carousel(root,label,slides,delay,turn,autoOnly=false){
 root.className='skyDeck'
 root.setAttribute('role','region')
 root.setAttribute('aria-label',label)
 root.setAttribute('aria-roledescription','輪播')
 const controls=slides.length>1&&!autoOnly?'<div class="deckBar"><button class="back" aria-label="上一張">‹</button><button class="play"></button><button class="next" aria-label="下一張">›</button></div>':''
 root.innerHTML='<div class="slides">'+slides.map(s=>'<div class="skySlide" hidden>'+s.html+'</div>').join('')+'</div>'+controls
 root.dispose=()=>{
  clearTimeout(timeout)
  root.removeEventListener('click',suppress,true)
  root.onpointerdown=root.onpointercancel=root.onpointerup=root.onpointerleave=root.onkeydown=null
  root.refreshCovers=null;root.dispose=null
 }
 function suppress(e){if(swiped&&e.detail){e.stopPropagation();e.preventDefault();swiped=false}}
 const cards=Array.from(root.querySelectorAll('.skySlide'))
 let current=0,paused=!autoOnly&&matchMedia('(prefers-reduced-motion: reduce)').matches,timeout,down,swiped=false
 const play=root.querySelector('.play')
 function schedule(){
  clearTimeout(timeout)
  if(cards.length<2)return
  if(play)play.textContent=paused?'▶':'Ⅱ'
  play?.setAttribute('aria-label',paused?'自動播放':'暫停輪播')
  if(!paused)timeout=setTimeout(()=>{
   if(document.hidden||!root.getClientRects().length||$('dialog').open||quickFolders.editingThumb()||down||!autoOnly&&root.matches(':hover')&&matchMedia('(hover:hover)').matches||root.querySelector('.skySlide :focus-visible'))schedule()
   else move(1)
  },delay)
 }
 function move(step){
  if(turn&&((step===1&&current===cards.length-1)||(step===-1&&current===0))){
   slides=turn(step)
   cards.forEach((card,i)=>{
    card.innerHTML=slides[i].html
    card.querySelector('button').onclick=slides[i].open
   })
  }
  current=(current+step+cards.length)%cards.length
  cards.forEach((card,i)=>card.hidden=i!==current)
  schedule()
 }
 cards.forEach((card,i)=>{if(slides[i].open)card.querySelector('button').onclick=slides[i].open})
 if(play){
  root.querySelector('.next').onclick=()=>move(1)
  root.querySelector('.back').onclick=()=>move(-1)
  play.onclick=()=>{paused=!paused;schedule()}
  root.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   const focused=e.target.closest('.skySlide')
   move(e.key==='ArrowLeft'?-1:1)
   if(focused)cards[current].querySelector('button')?.focus({preventScroll:true})
  }
  root.onpointerdown=e=>{swiped=false;down=[e.clientX,e.clientY];if(e.pointerType!=='mouse')e.target.setPointerCapture(e.pointerId)}
  root.onpointercancel=()=>{down=null}
  root.onpointerleave=e=>{if(e.pointerType==='mouse')down=null}
  root.onpointerup=e=>{
   if(!down)return
   const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null
   if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.5){swiped=true;move(dx<0?1:-1)}
  }
  root.addEventListener('click',suppress,true)
 }
 move(0)
}
function homeDecks(list){
 const hints={voice:'泡泡、訪談、簽售問答和勇志說過的話。',photos:'演唱會、機場、飯拍、官拍和 Reels。',habits:'小習慣、TMI 和跨日合集，點標題看 Threads 原文。'}
 const intro=(name,desc,open)=>({
  html:'<button class="introLink"><strong>'+esc(name)+' ↗</strong><span>'+esc(visibleText(desc))+'</span></button>',open
 })
 const about='「全部」每次隨機挑選輪播及精選貼文，搜尋可查全部存檔，「最新」依原文發佈時間排列。點子標籤找同一個主題，按星星就能收藏在這台裝置上。'
 carousel($('#guide'),'網站與分類介紹',[
  intro('收藏勇志的舞台、翻譯和日常 ☆','點標籤找主題，按星星收藏。點這裡看網站說明。',()=>openDialog('<h2>網站說明</h2><p>'+about+'</p>')),
  ...list.map((f,i)=>intro(f.name,[hints[f.id],f.description].filter(Boolean).join(' '),()=>document.querySelectorAll('nav [data-cat]')[i+3].click())),
  intro(words.boardName,'分享喜歡的片段，也歡迎補充和勘誤。',()=>$('#wallTab').click())
 ],2000,null,true)
}
function featureSlides(featured,turn,root=$('#featured'),label=cat){
 const home=label==='全部'
 const badge=home?'':'<b>'+esc(label)+'</b>'
 const updated=new Map()
 const currentEntry=id=>updated.get(String(id))
 const makeSlides=rows=>rows.map(({entry},i)=>{
  const p=currentEntry(entry.id)||entry
  const title=displayText({text:p.title}).trim()||'查看貼文'
  const body=p.categoryId==='habits'?'':displayText({text:p.preview||p.text}).trim()
  const caption=body.startsWith(title)?body.slice(title.length).trim():body
  const media=root.id==='featured'&&!home&&p.categoryId==='habits'?'':previewHTML(p)
  const cover=media||tileFallback(i)
  return {html:'<button class="featureLink" data-entry="'+esc(p.id)+'">'+cover+'<span class="featureText"><small>'+badge+esc(p.date.replaceAll('-','.'))+'</small><strong>'+esc(title)+'</strong><span>'+esc(caption)+'</span></span></button>'+quickFolders.link(p.id,home,!!p.groupId),open:()=>detail(currentEntry(p.id)||p,false,p.url)}
 })
 if(!featured.length)return
 carousel(root,home?'置頂貼文':label+'隨機輪播',makeSlides(featured),4000,turn?step=>makeSlides(turn(step)):null)
 root.refreshCovers=(id,pin)=>{
  const p=home?pinLookup.get(id):posts.find(x=>String(x.id)===id)
  if(!p||home!==pin&&(pin||p.groupId))return
  updated.set(id,p)
  for(const button of root.querySelectorAll('.featureLink[data-entry]')){
   if(button.dataset.entry!==id||root.id==='featured'&&!home&&p.categoryId==='habits')continue
   const cover=previewHTML(p)
   button.firstElementChild.outerHTML=cover||tileFallback(0)
  }
 }
}
function tileFallback(i){
 return '<span class="cloudCover"><i class="tile t'+[0,1,3,4,2][i%5]+'"></i></span>'
}
const localFrames=new Set(['18033067172873669','17921151570259923','17868673557694102', '17921259102259931', '17958466218326160', '17960590464278282', '17981522730165043', '18110744078629882', '18117190481164999', '18119905286104066', '18121081796020858', '18121298471017097', '18202411618383610', '18287430013292690'])
const unavailable=new Set()
let coverIndex=new Map()
function coverErrors(e){
 const thumb=e.target.closest?.('.framed')
 if(!thumb||!thumb.isConnected)return
 const url=e.target.getAttribute('src')
 // A brief network error shouldn't remove a single-image card for the entire visit.
 if(url&&e.target.tagName==='IMG'&&!thumb.dataset.retried&&!unavailable.has(url)){
  thumb.dataset.retried='1'
  setTimeout(()=>{
   if(thumb.isConnected&&e.target.isConnected&&!e.target.naturalWidth&&e.target.getAttribute('src')===url)e.target.src=url
  },900)
  return
 }
 if(url)unavailable.add(url)
 const id=thumb.dataset.coverId,attempt=Number(thumb.dataset.retry||0)
 const p=thumb.hasAttribute('data-cover-pin')?pinLookup.get(id):posts.find(x=>String(x.id)===id)
 if(p&&attempt<3){
  // Keep a custom crop only on the matching original. A pin must never
  // borrow a sibling's cover from the merged archive entry.
  const candidates=[p.poster,...(p.media||[]),{src:coverIndex.get(id)}]
  for(const m of candidates){
   if(!Yushi.validMedia(m))continue
   const same=m.src===p.poster?.src
   for(const src of [m.thumb,!m.video&&m.src]){
    if(!Yushi.validMedia({src})||unavailable.has(src)||!/[.](webp|jpe?g|png|gif|avif)$/i.test(src))continue
    const poster=src===m.src?{...m,thumb:null}:m
    const html=previewHTML({...p,poster,frame:same?p.frame:null,manualCrop:same&&p.manualCrop})
    if(!html.includes('src="'+src+'"'))continue
    thumb.outerHTML=html.replace('<span ','<span data-retry="'+(attempt+1)+'" ')
    return
   }
  }
 }
 thumb.outerHTML=tileFallback(1)
}
// A featured original keeps its own media, author replies and URL. The archive
// group remains the unit for favorites and editing, even when two members qualify.
let pinsByPost=new Map(),pinLookup=new Map(),deckKey=null,homeCards=[]
let pinClock
function indexPins(edits,state){
 clearTimeout(pinClock)
 const now=Date.now()
 const next=Math.min(...Object.values(state.pinSchedule||{}).map(x=>x.at).filter(t=>t>now))
 if(Number.isFinite(next))pinClock=setTimeout(()=>{
  indexPins(edits,state)
  if(cat==='全部'){
   homeCards=homeCards.map(row=>({...row,entry:pinLookup.get(String(row.entry.id))})).filter(row=>row.entry)
   for(const [id,s] of Object.entries(state.pinSchedule))if(s.at>now&&s.at<=Date.now())$('#featured').refreshCovers?.(id,true)
   if(!$('#archiveView').hidden)render(cap,$('#list').querySelectorAll('.entry,.habitRow').length)
  }
 },Math.min(next-now+50,2147483000))
 pinsByPost=new Map()
 pinLookup=new Map()
 const eligible=p=>popular.has(String(p.id))
 const singles=Yushi.build({posts:archive.posts.filter(eligible),approvedText:(archive.approvedText||[]).filter(eligible)},edits,{...state,groups:[]})
 const byId=new Map(singles.map(x=>[String(x.id),x]))
 for(const source of posts.filter(isPinned)){
  const entries=[]
  for(const part of source.parts||[]){
   if(part.reply||!eligible(part))continue
   const key=String(part.id)
   const original=byId.get(key)
   if(!original)continue
   // A group crop only follows a standalone highlight when it uses that original's still.
   const shared=source.groupId&&!original.frame&&!original.poster&&!original.cover&&source.poster?.still&&source.poster.src===original.featureThumb
   const basePin=shared?{...original,poster:source.poster,frame:source.frame}:source.groupId?original:source
   const override=Yushi.pinCover(state,key)
   const p=override?Yushi.pinModel(basePin,override):basePin
   const manual=p.manualCrop??!!(p.frame||p.poster||p.cover)
   const frame=p.media.find(m=>m.src===(p.frame?.src||p.cover))
   const id=p.media[0]?.src?.match(/^media\/(\d+)[.]mp4$/)?.[1]
   const still=localFrames.has(id)?{src:'media/'+id+'_frame.webp'}:null
   const cover=preferredImage([p.poster,frame,{src:coverIndex.get(key)},...p.media,still],manual)
   if(!cover&&!(override&&p.poster?.video))continue
   const parts=p.parts.map((x,i)=>i?publicPart(x):{...x,text:part.text}).filter(Boolean)
   entries.push({...p,parts,poster:cover||p.poster,manualCrop:manual,text:part.text,
    archiveId:source.id,groupId:source.groupId,archiveMembers:source.sameDay?source.members:null,
    category:source.dayFolders?p.category:source.category,categoryId:source.dayFolders?p.categoryId:source.categoryId,
    tags:source.dayFolders?p.tags:source.tags,threadsFirst:Yushi.threadsFirst(p,state.backup)})
  }
  pinsByPost.set(source.id,entries)
  for(const entry of entries)pinLookup.set(String(entry.id),entry)
 }
}
// Draw without replacement until the folder has been shown. Keep a short back history.
function folderSequence(list){
 const size=Math.min(5,list.length)
 const history=[]
 let at=-1, bag=[]
 function draw(){
  const batch=[]
  while(batch.length<size){
   if(!bag.length)bag=list.slice()
   const avoid=batch.length?batch:history.at(-1)?.slice(-1)||[]
   let index=Math.floor(Math.random()*bag.length)
   while(bag.length>1&&avoid.includes(bag[index]))index=(index+1)%bag.length
   batch.push(bag[index])
   bag[index]=bag.at(-1)
   bag.pop()
  }
  return batch
 }
 return step=>{
  at+=step
  if(at<0){history.unshift(draw());at=0}
  if(at===history.length)history.push(draw())
  if(history.length>24){
   if(at===0)history.pop()
   else {history.shift();at--}
  }
  return history[at].map(source=>({source,entry:source}))
 }
}
function renderHighlights(list,enabled){
 const key=enabled?cat:null
 if(deckKey===key)return
 deckKey=key
 const root=$('#featured')
 root.dispose?.()
 root.replaceChildren()
 root.hidden=true
 root.addEventListener('error',coverErrors,true)
 $('#list').addEventListener('error',coverErrors,true)
 homeCards=[]
 const row=$('#folderRow')
 for(const child of row.children)child.dispose?.()
 row.replaceChildren()
 row.hidden=true
 row.addEventListener("error",coverErrors,true)
 if(!enabled||!list.length)return
 let top,turn
 if(cat==='全部'){
  const pool=list.flatMap(source=>(pinsByPost.get(source.id)||[]).map(entry=>({source,entry})))
  const chosen=samplePins(pool)
  top=chosen.slice(0,5)
  homeCards=chosen.slice(5)
  const reserved=new Set([...homeCards,...top].map(x=>x.source.id))
  for(const key of ['voice','photos','habits']){
   const candidates=list.filter(p=>p.categoryId===key&&!reserved.has(p.id))
   const tiles=[]
   for(const p of candidates){
    const image=[p.poster,...(p.media||[]),{src:coverIndex.get(String(p.id))}].find(m=>Yushi.validMedia(m)&&(!m.video||m.thumb)&&!unavailable.has(m.thumb||m.src)&&Yushi.preview({...p,poster:m}).includes('<img'))
    if(image)tiles.push({...p,poster:image})
   }
   if(!tiles.length)continue
   const deck=document.createElement('div')
   row.append(deck)
   const draw=folderSequence(tiles)
   featureSlides(draw(1),draw,deck,tiles[0].category)
  }
  row.hidden=!row.childElementCount
  if(!top.length)return
 }else{
  turn=folderSequence(list)
  top=turn(1)
 }
 root.hidden=false
 featureSlides(top,turn)
}
function habitRow(p,mode="detail",index){
 if(p.dayFolders?.includes('habits')&&(mode==='download'||cat===habitsName)){
  const sources=p.sources.filter(x=>x.categoryId==='habits')
  if(sources.length)p={...p,sources,title:sources[0].title,url:sources[0].url}
 }
 const links=[...new Set([...(p.sources||[p]).map(x=>x.url),...(p.credits||[]).map(c=>c.url)].filter(allowed))]
 const title=esc(displayText({text:p.title})||'未命名')
 const main=(mode==='preview'&&p.threadsFirst?'<button type="button" class="habitTitle" data-n="'+index+'" data-origin="'+esc(p.url)+'">'+title+'</button>':links.length?external(links[0],title+' <span aria-hidden="true">↗</span>'):title)+
  (p.sameDay?'<small>　'+esc(p.date)+' · '+p.members.length+' 篇</small>':'')
 const labels=postTags(p,mode==='download')
 const chips=labels?'<div class="habitTags">'+labels+'</div>':''
 if(mode==='preview'){
  const extra=links.length>1||p.credits?.length||p.parts?.some(part=>part.reply||/https?:|www[.]|x[.]com\//i.test(part.text||''))
  const button=p.threadsFirst?'<button type="button" class="localEntry" data-n="'+index+'">在網頁裡看</button>'+external(p.url,'回脆看 ↗'):extra?'<button type="button" class="habitMore" data-n="'+index+'" aria-label="查看貼文詳情">•••</button>':''
  return '<div class="habitRow" data-reading="'+esc(p.id)+'"><div>'+main+'</div><div class="habitTools">'+chips+button+'</div>'+quickFolders.picker(p)+'</div>'
 }
 const more=links.slice(1).map((url,i)=>external(url,'<span aria-label="第 '+(i+2)+' 篇原文">'+(i+2)+' ↗</span>')).join('')
 const refs=(p.credits||[]).filter(c=>c.url&&!allowed(c.url)).map(c=>external(c.url,esc(c.name||new URL(c.url).hostname)+' ↗')).join(' ')+replyCredits(p,new Set([...(p.credits||[]).map(c=>c.url),...links]))
 return '<div class="habitRow"><div>'+main+(refs?'<details><summary>來源</summary>'+refs+'</details>':'')+'</div>'+chips+more+'</div>'
}
function downloadHabits(){
 const title=esc(habitsName)
 const rows=posts.filter(p=>Yushi.inFolder(p,'habits')).map(p=>habitRow(p,'download')).join('')
 const html='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · Yushi.zip</title><style>body{max-width:650px;margin:36px auto;padding:0 18px;color:#486687;font:16px/1.7 system-ui}h1{font-size:22px}.habitRow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:12px 0;border-bottom:1px dashed #c9dbec}.habitRow>div{flex:0 0 100%;min-width:0;overflow-wrap:anywhere}a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}span{color:#6786ba;white-space:nowrap}.habitTags{display:flex;gap:6px;flex-wrap:wrap}.habitTags span{white-space:normal;overflow-wrap:anywhere;color:#244b74;background:var(--tag-blue);border-radius:20px;padding:3px 9px}</style><h1>'+title+'</h1>'+rows+'</html>'
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
 a.download='Yushi.zip-貓的瑣事.html'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const tagLists=new Map()
let lastShelf
// One view per stable search or category. IDs are random and scoped to this tab.
const readership=(()=>{
 const prefs='yushi.reading.choice',key='yushi.reading.visit',idle=1800000
 const selector='#list [data-reading],.featureLink[data-entry]'
 let active=false,current=null,latest=null,io,mut,timer,delay,visit,last=0
 const waiting=new Map()
 function permitted(){
  try{return active&&localStorage.getItem(prefs)==='yes'&&!sessionStorage.getItem('yushiOwnerSessionV1')&&!localStorage.getItem('yushi-zip.owner.device.v1')&&!$('.ownerOn')}catch{return false}
 }
 function mask(s){
  s=s.normalize('NFKC').trim().replace(/\s+/g,' ')
  return s.length>80||/@|https?:|www\.|\d([ .()+-]*\d){8}|[a-z0-9_-]{28}/i.test(s)?'（已遮蔽）':s
 }
 function post(body,attempt=0){
  if(!permitted())return
  fetch(boardUrl()+'/rest/v1/rpc/yushi_record_reading',{method:'POST',headers:{apikey:archive.comments.key,'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'})
   .then(r=>{if(r.status>=500)throw Error()}).catch(()=>{if(!attempt)setTimeout(()=>post(body,1),2000)})
 }
 function send(){
  clearTimeout(timer)
  if(!current||!current.ready||!permitted())return
  const t=current
  if(t.sent&&!t.cards.length&&!t.clicks.length)return
  t.sent=true
  do{post({v:visit,w:t.id,label:t.label,results:t.results,cards:t.cards.splice(0,50),clicks:t.clicks.splice(0,50)})}while(t.cards.length+t.clicks.length)
 }
 function reset(){
  clearTimeout(delay);clearTimeout(timer);current=null
  for(const handle of waiting.values())clearTimeout(handle)
  waiting.clear()
 }
 function touch(){
  if(!visit||Date.now()-last>=idle){
   reset();visit=crypto.randomUUID()
  }
  last=Date.now()
  try{sessionStorage.setItem(key,JSON.stringify({visit,last}))}catch{}
 }
 function begin(){
  if(!permitted()||!latest)return
  touch()
  if(current?.sig===latest.sig)return
  send();reset()
  const t=current={...latest,id:crypto.randomUUID(),seen:new Set(),opened:new Set(),cards:[],clicks:[],ready:!latest.label}
  if(t.ready)send()
  else delay=setTimeout(()=>{if(current===t){t.ready=true;send()}},1200)
 }
 function mark(el,click){
  if(!permitted()||!el.isConnected||document.hidden||(!click&&$('dialog').open))return
  const id=el.dataset.reading||el.dataset.entry
  if(!id)return
  if(!click&&Date.now()-last>=idle)return
  if(!current||Date.now()-last>=idle)begin()
  if(!current)return
  if(click)touch()
  if(!current.seen.has(id)){current.seen.add(id);current.cards.push(id)}
  if(click){
   clearTimeout(delay);current.ready=true
   if(!current.opened.has(id)){current.opened.add(id);current.clicks.push(id)}
   send()
  }else if(current.cards.length) {clearTimeout(timer);timer=setTimeout(send,450)}
 }
 function watch(){
  if(!io||!permitted()||document.hidden)return
  io.disconnect()
  for(const el of document.querySelectorAll(selector))io.observe(el)
 }
 function update(filters,results){
  const date=from||to?[from,to].join('～'):[filters.y,filters.m,filters.d].filter(Boolean).join('-')
  const folder=filters.f?$('#folderPick').selectedOptions[0]?.textContent:''
  const term=[filters.words.trim(),tag?'#'+tag:'',date,folder].filter(Boolean).join(' ')
  latest={label:mask(term),sig:JSON.stringify([term,cat,liked]),results}
  if(!permitted())return
  begin();watch()
 }
 function init(){
  if(!configured()||archive.demo||!window.crypto?.randomUUID||!window.IntersectionObserver)return
  const note=$('#readingNote'),settings=$('#readingPrefs')
  if(!note||!settings)return
  try{
   if(sessionStorage.getItem('yushiOwnerSessionV1')||localStorage.getItem('yushi-zip.owner.device.v1'))return
   const saved=JSON.parse(sessionStorage.getItem(key)||'null')
   if(saved&&Date.now()-saved.last<idle)({visit,last}=saved)
   if(navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
   settings.hidden=false
   io=new IntersectionObserver(entries=>{
    for(const {target,intersectionRatio} of entries){
     clearTimeout(waiting.get(target));waiting.delete(target)
     if(intersectionRatio>=.5)waiting.set(target,setTimeout(()=>{waiting.delete(target);mark(target,false)},600))
    }
   },{threshold:[.5]})
   mut=new MutationObserver(records=>{
    if(!active)return
    for(const r of records)for(const node of r.addedNodes){
     if(node.nodeType!==1)continue
     if(node.matches(selector))io.observe(node)
     for(const el of node.querySelectorAll(selector))io.observe(el)
    }
    for(const r of records)for(const node of r.removedNodes)if(node.nodeType===1){
     io.unobserve(node);for(const el of node.querySelectorAll('[data-reading],.featureLink'))io.unobserve(el)
    }
   })
   function sync(){
    const choice=localStorage.getItem(prefs)
    active=choice==='yes'
    note.hidden=!!choice
    settings.textContent='使用統計（'+(active?'已開啟':'已關閉')+'）'
    if(active){
     mut.observe($('#archiveView'),{childList:true,subtree:true});begin();watch()
    }else{io.disconnect();mut.disconnect();reset();sessionStorage.removeItem(key);visit=null}
   }
   settings.onclick=()=>{note.hidden=false;note.scrollIntoView({block:'center'})}
   note.onclick=e=>{if(e.target.dataset.choice){localStorage.setItem(prefs,e.target.dataset.choice);sync()}}
   window.addEventListener('storage',e=>{if(e.key===prefs)sync()})
   window.addEventListener('pagehide',send)
   const interacted=()=>{
    if(!permitted())return
    if(Date.now()-last>=idle){begin();watch()}
    else if(Date.now()-last>15000)touch()
   }
   for(const type of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(type,interacted,{passive:true})
   document.addEventListener('visibilitychange',()=>{if(document.hidden)send();else watch()})
   $('#archiveView').addEventListener('click',e=>{
    const button=e.target.closest('.featureLink,.post,.habitTitle,.habitMore,.localEntry,.originActions a,.habitRow a')
    const el=button?.closest(selector)
    if(el&&!e.defaultPrevented)mark(el,true)
   },true)
   sync()
  }catch{active=false;note.hidden=settings.hidden=true}
 }
 return {init,update}
})()

function render(page=0,keep=0){
 observer?.disconnect();observer=null
 const filters=searchDates.read()
 const timeline=filters.active
 const home=cat==='全部'
 const allFolders=home||cat==='最新'
 const stream=timeline||allFolders
 const clean=!timeline&&!liked
 $('#guide').hidden=!home||!clean
 $('#morePosts').hidden=true
 $('#pager').hidden=true;$('#pager').replaceChildren()

 const titlesOnly=cat===habitsName
 document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===cat))
 const current=$('nav [data-cat][aria-pressed=true]')
 if(current){
  const nav=$('nav'),left=current.offsetLeft,right=left+current.offsetWidth
  if(left<nav.scrollLeft||right>nav.scrollLeft+nav.clientWidth)nav.scrollLeft=left-(nav.clientWidth-current.offsetWidth)/2
 }
 const folderId=allFolders?null:Yushi.folders(stateForTimeline).find(f=>f.name===cat)?.id
 const inView=p=>allFolders||cat===p.category||!!folderId&&Yushi.inFolder(p,folderId)
 let result=posts.filter(p=>(!liked||isFavorite(p))&&inView(p)&&(!tag||p.tags.some(x=>Yushi.key(x)===Yushi.key(tag)))&&Yushi.match(p,filters.words))
 if(timeline)result=timelinePosts(result,filters)
 else if(cat==='最新')result.sort((a,b)=>publishedAt(b)-publishedAt(a))
 renderHighlights(result,clean&&cat!=='最新')
 const compact=home&&clean
 if(compact)result=homeCards.map(row=>row.entry)
 $('#count').hidden=$('#list').hidden=compact&&!result.length
 $('#browseAll').hidden=!compact
 $('#browseAll').onclick=()=>document.querySelectorAll('nav [data-cat]')[1].click()
 // Folder pagination remains stable while its carousel advances.
 const total=result.length
 const shelf=$('#tagShelf')
 const group=allFolders?'':cat
 if(!tagLists.has(group))tagLists.set(group,Yushi.tags(posts.filter(inView).flatMap(x=>x.tags)))
 const visibleTags=tagLists.get(group)
 const shelfKey=JSON.stringify([group,tag])
 if(lastShelf!==shelfKey){
 lastShelf=shelfKey
 shelf.hidden=!visibleTags.length&&!tag
 shelf.innerHTML=(tag?'<button class="tag-link" data-tag="">清除篩選 ×</button>':'')+Yushi.tags([...(tag?[tag]:[]),...visibleTags]).map(t=>tagLink(t)).join('')
 }
 $('#browseAll').textContent='查看最新及全部存檔　↗'
 const heading=compact?'精選貼文':liked?'我的收藏':cat!=='全部'?esc(cat):'篩選結果'
 const description=$('#folderDescription')
 description.textContent=visibleText(descriptions[cat])
 description.hidden=timeline||!description.textContent
 $('#count').innerHTML='<strong>'+heading+'<i class="tile t'+(cat==='全部'?4:cat==='最新'?5:cat===cats[2]?2:cat===cats[3]?3:cat===cats[4]?1:7)+'"></i></strong><span>'+(archive.demo?'示範 ・ ':'')+total+' 篇</span><div id="quickJump" hidden></div>'
 if(titlesOnly){
  $('#count').insertAdjacentHTML('beforeend','<button id="saveHabits">下載完整清單 ↓</button>')
  $('#saveHabits').onclick=downloadHabits
 }else $('#count').insertAdjacentHTML('beforeend','<div class="modes"><button aria-label="六宮格" data-mode="grid">'+icon('grid')+'</button><button aria-label="橫向清單" data-mode="rows">'+icon('rows')+'</button></div>')
 document.querySelectorAll('[data-mode]').forEach(b=>{
   b.setAttribute('aria-pressed',b.dataset.mode===layout)
   b.onclick=()=>{layout=b.dataset.mode;try{localStorage.yushiLayout=layout}catch{}render(page)}
 })

 const size=stream?18:titlesOnly?30:6, max=Math.max(1,Math.ceil(result.length/size))
 cap=stream?0:Math.min(max-1,Math.max(0,page))
 let start=size*cap
 $('#list').className=titlesOnly?'habits':layout
 const batch=(limit=size)=>result.slice(start,start+limit).map((p,k)=>{
 const i=start+k
 const divider=timeline&&p.date!==result[i-1]?.date?'<div class="dateRow"><h3 class="timeDay">'+esc(p.date.replaceAll('-','.'))+'</h3>'+(filters.canBrowse?'<button type="button" data-browse="'+esc(p.date)+'" aria-label="從 '+esc(p.date)+' 看前後貼文">從這天看</button>':'')+'</div>':''
 if(!compact&&(titlesOnly||p.categoryId==='habits'&&!p.sameDay))return divider+habitRow(p,'preview',i)
 const preview=compact&&p.categoryId==='habits'?'':(p.parts||[p]).map(x=>displayText(x).trim()).filter(Boolean).join('\n\n')
 const autoTitle=preview && Array.from(preview.split(/\r?\n/)[0]).slice(0,42).join('')===visibleText(p.title)
 const body=autoTitle || displayText({text:p.title}).trim()===preview
 const title=body?'':displayText({text:p.title})
 const shortText=(displayText({text:p.preview})||(title && preview.startsWith(title)?preview.slice(title.length).trim():preview)).replace(/\s+/g,' ')
 const excerpt=shortText.match(/^(?:[^。！？!?]*[。！？!?]+[」』”’"]*){2}/u)?.[0]||shortText
 const jump=p.threadsFirst
 const local=jump?'<div class="originActions"><button class="localEntry" data-n="'+i+'">在網頁裡看</button>'+external(p.url,'回脆看 ↗')+'</div>':''
 const info=excerpt?'<div class="excerpt">'+esc(excerpt)+'</div>':''
 return divider+'<section class="entry" data-reading="'+esc(p.id)+'" style="--tint:'+colors[Math.max(0,cats.indexOf(p.category))%6]+'"><button class="post" data-n="'+i+'">'+picture(p)+(p.media?.length>1?'<span class="multi">▧ '+p.media.length+'</span>':'')+'<div class="info"><small>'+(p.category?'<b>'+esc(p.category)+'</b>　':'')+esc(p.date).replaceAll('-','.')+(p.sameDay?' · '+p.members.length+' 篇':'')+'</small>'+(title?'<h3>'+esc(title)+'</h3>':'')+info+'</div></button>'+local+quickFolders.picker(p)+'<div class="foot"><div class="tags">'+postTags(p)+'</div><button class="respond" data-n="'+i+'">'+icon('chat')+'更正／補充</button></div><button class="like" aria-label="收藏貼文" aria-pressed="'+isFavorite(p)+'" data-n="'+i+'">'+icon('star')+'</button></section>'}).join('')
 const initial=stream&&!compact?Math.max(size,Math.ceil(keep/size)*size):size
 $('#list').innerHTML=(!result.length&&!$('#featured').hidden)?'':batch(initial)||(posts.length?'<div class="empty">沒有符合的貼文。<br><button onclick="reset()">查看全部</button></div>':'<div class="empty"><div class="tile t1" style="width:65px;margin:auto"></div>正在整理勇志的存檔。<br>'+external('https://www.threads.com/@'+encodeURIComponent(archive.account),'先到 Threads 看最新貼文 ↗')+'</div>')
 $('#list').onclick=e=>{
  const jump=e.target.closest('[data-browse]')
  if(jump){searchDates.browse(jump.dataset.browse);return}
  const b=e.target.closest('button[data-n]')
  if(!b)return
  const p=result[b.dataset.n],id=p.archiveId??p.id
  if(b.classList.contains('like')){
   pulseStar(b)
   toggleFavorite(p)
   try{localStorage[likeKey]=JSON.stringify([...favorites])}catch{}
   if(liked)render(cap)
   else for(const btn of $('#list').querySelectorAll('button.like')){
    const card=result[btn.dataset.n]
    if((card.archiveId??card.id)===id)btn.setAttribute('aria-pressed',isFavorite(card))
   }
  }else if(b.classList.contains('respond'))board(p)
  else detail(p,true,b.dataset.origin||p.url)
 }
 readership.update(filters,result.length)
 if(compact)return
 if(stream){
  start=initial-size
  const more=$('#morePosts')
  const append=()=>{
   if(more.hidden||$('#archiveView').hidden)return
   observer?.unobserve(more)
   start+=size
   $('#list').insertAdjacentHTML('beforeend',batch())
   more.hidden=start+size>=result.length
   if(!more.hidden)observer?.observe(more)
  }
  more.onclick=append
  more.hidden=result.length<=initial
  if(!more.hidden&&window.IntersectionObserver){
   const own=new IntersectionObserver(entries=>{if(observer===own&&entries.some(e=>e.isIntersecting))append()},{rootMargin:'500px'})
   observer=own;own.observe(more)
  }
  return
 }
 const go=n=>{render(n-1);$('#count').scrollIntoView({block:'start'})}
 pagePicker($('#quickJump'),cap+1,max,go,true)
 pagePicker($('#pager'),cap+1,max,go)
}
function openDialog(html){$('article').innerHTML=html;if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0}
$('.close').onclick=()=>$('dialog').close()
$('dialog').onclose=()=>{if(!$('dialog').open)$('article').replaceChildren()}
function publicPart(x){
 if(!x.reply)return x
 const text=x.text||''
 if(/[\p{L}\p{N}]/u.test(text.replace(/[0-9#*]\uFE0F?\u20E3/gu,'')))return x
 return x.pending||x.media?.length?{...x,text:''}:null
}
// Suppress Threads attachment placeholders in the public view only.
function visibleText(value){
 return String(value??'').replace(/\u2068[\uFFFC\uFFFD\u2593]+\u2069|[\uFFFC\uFFFD\u2593]/gu,'')
}
function displayText(part,collect){
 const text=visibleText(part.text)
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
function replyCredits(p,seen=new Set()){
 const links=[],refs=[]
 let post=0,n=0
 for(const part of [...(p.parts||[]),{text:p.title,meta:true},{text:p.preview,meta:true}]){
  if(!part.reply&&!part.meta){post++;n=0}
  const label=part.meta?'來源':(p.sources?'第 '+post+' 篇 · ':'')+(part.reply?'留言 '+(++n):'內文')
  displayText(part,url=>{
   if(seen.has(url))return
   seen.add(url)
   const u=new URL(url),host=u.hostname.replace(/^www\./,'')
   const account=/^(x\.com|twitter\.com|instagram\.com)$/.test(host)&&u.pathname.match(/^\/([a-zA-Z0-9_.]+)\/status\//)
   links.push(external(url,esc(label+' · '+host+(account?' @'+account[1]:''))+' ↗'))
  })
  if(part.reply&&allowed(part.url)){
   const url=Yushi.safeUrl(part.url)
   if(url&&!seen.has(url)){
    seen.add(url)
    const ref=external(url,esc(label)+(part.pending?' · 查看 Threads 媒體':' · Threads')+' ↗')
    if(part.pending)links.push(ref);else refs.push(ref)
   }
  }
 }
 return links.map(a=>'<div>'+a+'</div>').join('')+(refs.length?'<details><summary>原留言連結（'+refs.length+'）</summary>'+refs.map(a=>'<div>'+a+'</div>').join('')+'</details>':'')
}
function sourceLinks(p){
 const credits=(p.credits||[]).map(c=>c.url?external(c.url,esc(c.name||new URL(c.url).hostname)+' ↗'):'<span>'+esc(c.name)+'</span>')
 const originals=(p.sources||[p]).filter(x=>allowed(x.url))
 const seen=new Set([...(p.credits||[]),...originals].map(c=>Yushi.safeUrl(c.url)).filter(Boolean))
 const refs=replyCredits(p,seen)
 return (credits.length||refs?'<div class="source-links credits"><h3>來源</h3>'+[...new Set(credits)].join('')+refs+'</div>':'')+
 (originals.length?'<div class="source-links">'+(p.sources?'<h3>收錄的原文</h3>':'')+originals.map((x,i)=>external(x.url,p.sources?esc((i+1)+'. '+(visibleText(x.title)||'Threads 原文'))+' ↗':'前往 Threads 原文 ↗')).join('')+'</div>':'')
}
function inlineThread(url){
 try{
  const u=new URL(url)
  if(allowed(url)&&/^\/@[a-zA-Z0-9_.]+\/post\/[a-zA-Z0-9_-]+\/?$/.test(u.pathname)){
   return '<button class="openThread" data-embed="'+esc('https://www.threads.com'+u.pathname.replace(/\/$/,'')+'/embed')+'">在這裡載入 Threads 媒體</button>'
  }
 }catch{}
 return ''
}
function detail(p,loadFirst=false,url=p?.url){
 quickFolders.track(p)
 if(!p)return
 if(!p.threadsFirst||(!p.groupId&&p.media_type==='TEXT_POST'))return archiveDetail(p,loadFirst)
 const parts=p.parts||[p], roots=new Set(parts.filter(x=>!x.reply).map(x=>x.url)),seen=new Set()
 const rows=parts.filter(x=>allowed(x.url)&&inlineThread(x.url)&&(!x.reply||!roots.has(x.url))&&!seen.has(x.url)&&seen.add(x.url))
 if(!rows.length)return archiveDetail(p)
 let n=0,r=0
 const options=rows.map((x,i)=>{
  if(!x.reply){n++;r=0}
  return '<option value="'+i+'">'+(x.reply?'第 '+n+' 篇 · 補充 '+(++r):'第 '+n+' 篇')+'</option>'
 }).join('')
 openDialog(quickFolders.picker(p)+'<div class="originBar">'+(rows.length>1?'<select aria-label="切換原文與補充">'+options+'</select>':'')+external(rows[0].url,'回脆看 ↗')+'<button type="button">查看存檔</button></div>'+ (p.tags.length?'<div class="detail-tags">'+postTags(p)+'</div>':'')+'<div id="originView"></div>')
 const bar=$('article .originBar'),picker=bar.querySelector('select')
 bar.querySelector('button').onclick=()=>archiveDetail(p)
 function show(i){
  const row=rows[i]
  bar.querySelector('a').href=row.url
  const host=$('#originView')
  host.innerHTML=inlineThread(row.url)
  const frame=document.createElement('iframe')
  frame.className='originFrame'
  frame.title='Threads 原文'
  frame.referrerPolicy='no-referrer'
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox')
  frame.allowFullscreen=true
  frame.src=host.firstElementChild.dataset.embed
  const wait=document.createElement('div')
  wait.className='threadWait'
  wait.setAttribute('role','status')
  const preview=row.media?.[0]?.thumb||coverIndex.get(String(row.id))
  if(preview&&Yushi.validMedia({src:preview})){
   const img=new Image()
   img.alt=''
   img.src=preview
   img.onerror=()=>img.remove()
   wait.append(img)
  }
  wait.append('正在載入 Threads 原文…')
  const slow=setTimeout(()=>wait.remove(),7000)
  frame.onload=()=>{clearTimeout(slow);wait.remove()}
  host.replaceChildren(frame,wait)
 }
 const i=Math.max(0,rows.findIndex(row=>row.url===url))
 if(picker){picker.value=String(i);picker.onchange=()=>show(Number(picker.value))}
 show(i)
}
function archiveDetail(p,loadFirst=false){
 quickFolders.track(p)
 if(p.categoryId==='habits'&&!p.sameDay)return openDialog(quickFolders.picker(p)+habitRow(p))
 const renderMedia=items=>(items||[]).filter(Yushi.validMedia).map(m=>m.video?'<video controls playsinline preload="none" src="'+m.src+'"></video>':'<img alt="'+esc(m.alt||'')+'" src="'+m.src+'">').join('')
 const body=p.parts||[p]
 const firstLine=displayText(body[0]||{}).trim().split(/\r?\n/)[0]||''
 const heading=displayText({text:p.title}).trim()
 const repeatsTitle=heading&&
  (heading===firstLine||heading===Array.from(firstLine).slice(0,42).join(''))
 let number=0
 const parts=body.map(x=>{
  const media=renderMedia(x.media)
  const link=allowed(x.url)&&(x.pending||p.threadsFirst&&!x.reply&&!media&&(p.groupId||p.media_type!=='TEXT_POST'))?
   '<div class="missingMedia">'+inlineThread(x.url)+external(x.url,x.reply?'在 Threads 看補充 ↗':'在 Threads 開啟 ↗')+'</div>':''
  const text=displayText(x)
  const label=p.sameDay&&!x.reply&&x.id!=null?'<small>第 '+(++number)+' 篇　'+esc(p.sources[number-1]?.published||'')+'</small>':''
  const edit=p.groupId&&p.archiveId==null&&!x.reply&&x.id!=null?quickFolders.originalButton(x.id):''
  const caption=text?'<p>'+esc(text)+'</p>':''
  if(!label&&!media&&!link&&!caption)return ''
  return '<section class="postPart"'+(x.reply?' data-reply-part style="border-top:0;padding-top:0;margin-top:8px"':'')+'>'+label+edit+media+link+caption+'</section>'
 }).join('')
 openDialog(quickFolders.picker(p)+'<small>'+esc(p.date)+(p.category?'　/　'+esc(p.category):'')+'</small>'+(repeatsTitle?'':'<h2>'+esc(heading)+'</h2>')+'<div class="detail-tags">'+postTags(p)+'</div>'+(p.photo!=null?picture(p):'')+parts+(p.pending&&!p.threadsFirst?'<p>部分媒體尚未備份</p>':'')+sourceLinks(p)+'<button class="detail-board">'+icon('chat')+' 留言更正或補充</button>')
 document.querySelectorAll('article [data-embed]').forEach(b=>b.onclick=()=>{
  const frame=document.createElement('iframe')
  frame.title='Threads 原文媒體'
  frame.referrerPolicy='no-referrer'
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups')
  frame.allowFullscreen=true
  frame.src=b.dataset.embed
  b.replaceWith(frame)
 })
 if(loadFirst&&body[0]?.pending&&!body[0]?.media?.length)document.querySelector('article .postPart:first-of-type [data-embed]')?.click()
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
 const subject=p?'<button class="subject" id="source">‹　'+esc(visibleText(p.title))+'</button>':'<label class="choose">關聯貼文<select id="subject"><option value="">一般留言</option>'+posts.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.date)+' ・ '+esc(visibleText(x.title))+'</option>').join('')+'</select></label>'
 openDialog('<section id="board"><h2>'+icon('chat')+'更正與補充'+'</h2>'+(boardNotice?'<p class="board-notice">'+esc(boardNotice)+'</p>':'')+subject+local+(demo||live?compose:'<div id="fallback"></div>')+'<div role="status" id="feedback"></div><div class="notes"></div></section>')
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
    return '<section class="note"><div><b>'+esc(n.kind)+'</b> '+esc(n.nickname||'匿名')+'<small>'+esc(new Date(n.created_at).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'}))+'</small></div>'+(!id&&target?'<button class="ref" data-ref="'+i+'">'+esc(visibleText(target.title))+' ↗</button>':'')+'<p>'+esc(visibleText(n.message))+'</p>'+(n.reply?'<p class="reply">站主回覆　'+esc(visibleText(n.reply))+'</p>':'')+'</section>'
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

function applyVisibility(data,state,ids){
 const hidden=new Set(ids.map(String))
 if(!hidden.size)return state
 const visible=p=>{
  if(hidden.has(String(p.api_id||p.id))){hidden.add(String(p.id));return false}
  return true
 }
 for(const key of ['posts','approvedText']){
  data[key]=(data[key]||[]).filter(visible).map(p=>p.replies?{...p,replies:p.replies.filter(x=>!hidden.has(String(x.id)))}:p)
 }
 const edits={...state.edits}
 const groups=(state.groups||[]).map(g=>{
  const keep=g.members.filter(id=>!hidden.has(String(id)))
  if(keep.length===g.members.length)return g
  const {categoryId,tags,hidden:manualHidden,archiveTime,captions}=g.edit||{}
  const edit=Object.fromEntries(Object.entries({categoryId,tags,hidden:manualHidden,archiveTime,captions}).filter(([,v])=>v!==undefined))
  if(keep.length===1){
   const id=keep[0]
   edits[id]={...edits[id],...edit,hidden:!!(edits[id]?.hidden||manualHidden)}
   if(captions?.[id]!=null)edits[id].text=captions[id]
  }
  return {...g,members:keep,edit}
 })
 return {...state,groups,edits}
}
// Front-end category picker. Keep the unfiltered record for revision-guarded writes.
const tagWrap=document.createElement('style')
tagWrap.textContent='#list .entry .foot,#list .habitTools{flex-wrap:wrap}#list .entry .foot .tags,#list .habitTags{flex:1 1 100%;flex-wrap:wrap;white-space:normal;overflow:visible;min-width:0}#list .foot .tag-link,#list .habitTags .tag-link{white-space:normal;overflow-wrap:anywhere;max-width:100%;text-align:left}#list .foot .respond{margin-left:auto}'
document.head.append(tagWrap)
const quickFolders=(()=>{
 const KEY='yushiOwnerSessionV1', DEVICE='yushi-zip.owner.device.v1'
 let record,overrides,hiddenIds,enabled=false,saving=false,timer,invalidated=false,checking=false,viewed
 const read=(store,key)=>JSON.parse(store.getItem(key)||'null')
 async function authorize(){
  const old=read(sessionStorage,KEY), device=read(localStorage,DEVICE)
  const until=old?.until||(!old&&device?.until)||0
  if(until&&(!device||device.until!==until||until<=Date.now()))return
  let token=old?.access_token
  if(!token||old.expires_at*1000<=Date.now()+45000){
   const refresh=async()=>{
    const latest=until?read(localStorage,DEVICE):read(sessionStorage,KEY)
    if(!latest?.refresh_token||until&&latest.until!==until)return
    const data=await Yushi.request(archive,'/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:latest.refresh_token}})
    if(!data.access_token||!data.refresh_token||invalidated)return
    if(until){
     if(read(localStorage,DEVICE)?.until!==until)return
     localStorage.setItem(DEVICE,JSON.stringify({until,refresh_token:data.refresh_token}))
    }
    sessionStorage.setItem(KEY,JSON.stringify({until,access_token:data.access_token,refresh_token:data.refresh_token,expires_at:data.expires_at||Date.now()/1000+data.expires_in}))
    return data.access_token
   }
   token=until&&navigator.locks?await navigator.locks.request(DEVICE,refresh):await refresh()
  }
  if(token&&!invalidated&&await Yushi.request(archive,'/rest/v1/rpc/yushi_owner_access',{method:'POST',body:{},token})===true&&!invalidated)return token
 }
 function disable(){
  invalidated=true;enabled=false;thumbDialog?.close();mergeDialog?.close()
  document.querySelectorAll('.quickFolder,.ownerOn,#quickText,.slideTools,.adminEdit').forEach(el=>el.remove())
 }
 function notice(message){
  let el=$('#folderSaved')
  if(!el){el=document.createElement('div');el.id='folderSaved';el.setAttribute('role','status')}
  ($('dialog').open?$('dialog'):document.body).append(el)
  el.textContent=message;el.hidden=false
  clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,4200)
 }
 // The public archive and the admin use the same revision-checked record.
 function editText(p){
  if(!enabled||saving||!p)return
  viewed=p
  const start=record, dialog=$('dialog'), count=$('#list').querySelectorAll('.entry,.habitRow').length
  const y=scrollY, fields=[]
  openDialog('<form id="quickText"><h2>編輯'+(p.groupId?'合併貼文':'貼文')+'</h2><small>只更新網站存檔，Threads 原文不會改動。</small><div class="copyFields"></div><div class="copyActions"><span role="status"></span><button type="button" class="cancelCopy">取消</button><button type="submit" disabled>儲存修改</button></div></form>')
  const form=$('#quickText'),status=form.querySelector('[role=status]'),save=form.querySelector('[type=submit]')
  const add=(name,raw,store,title=false,media=[])=>{
   const label=document.createElement('label'),input=document.createElement('textarea')
   const links=new Set()
   input.value=displayText({text:raw},url=>links.add(url))
   const initial=input.value
   input.rows=title?2:Math.min(12,Math.max(4,initial.split('\n').length+1,Math.ceil(initial.length/20)))
   label.textContent=name
   input.setAttribute('aria-label',name)
   if(title)input.className='copyTitle'
   const still=media.find(m=>Yushi.validMedia(m)&&(!m.video||Yushi.validMedia({src:m.thumb})))
   if(still){
    const img=new Image();img.alt='';img.loading='lazy';img.src=still.thumb||still.src;img.onerror=()=>img.remove();label.append(img)
   }
   label.append(input)
   if(links.size){const hint=document.createElement('small');hint.textContent='保留 '+links.size+' 個來源連結';label.append(hint)}
   form.querySelector('.copyFields').append(label)
   fields.push({input,initial,write:(edit,next)=>{
    const kept=[...links].filter(url=>!input.value.includes(url))
    store(edit,next,[input.value,...kept].filter(Boolean).join('\n'))
   }})
  }
  add('標題',p.title,(e,n,v)=>e.title=v,true)
  let parent=p.id,num=0,reply=0
  for(const part of p.parts||[p]){
   if(!part.id)continue
   if(part.reply){
    const sourceId=parent
    add((p.groupId?'第 '+num+' 篇 · ':'')+'作者補充 '+(++reply),part.text,(_,next,v)=>{
     const original=next.edits[sourceId]??={}
     const replies=original.replyText??={}
     replies[part.id]=v
    },false,part.media)
   }else{
    parent=part.id;num++;reply=0
    add(p.groupId?'第 '+num+' 篇內文':'內文',part.text,(e,n,v)=>{
     if(p.groupId)(e.captions??={})[part.id]=v
     else e.text=v
    },false,part.media)
   }
  }
  if(p.preview)add('自訂預覽文字',p.preview,(e,n,v)=>e.preview=v)
  const dirty=()=>fields.filter(f=>f.input.value!==f.initial)
  const warn=()=>!saving&&(!dirty().length||confirm('要放棄尚未儲存的文字嗎？'))
  const beforeLeave=e=>{if(form.isConnected&&dirty().length){e.preventDefault();e.returnValue=''}}
  window.addEventListener('beforeunload',beforeLeave)
  const cancel=e=>{if(form.isConnected&&!warn()){e.preventDefault();e.stopImmediatePropagation()}}
  const closing=()=>{window.removeEventListener('beforeunload',beforeLeave);dialog.removeEventListener('cancel',cancel);$('.close').removeEventListener('click',cancel,true)}
  dialog.addEventListener('cancel',cancel)
  $('.close').addEventListener('click',cancel,true)
  dialog.addEventListener('close',closing,{once:true})
  form.querySelector('.cancelCopy').onclick=()=>{if(warn()){closing();detail(p)}}
  form.oninput=()=>{save.disabled=!dirty().length;status.textContent=save.disabled?'':'尚未儲存'}
  form.onsubmit=async e=>{
   e.preventDefault()
   if(!enabled||saving||!dirty().length)return
   if(!fields[0].input.value.trim()&&fields[0].initial.trim()){status.textContent='請填寫標題';fields[0].input.focus();return}
   saving=true;status.textContent='儲存中…'
   for(const x of form.elements)x.disabled=true
   try{
    const token=await authorize()
    if(!token){status.textContent='請在另頁登入站主管理，文字已保留。';return}
    const latest=await Yushi.load(archive)
    const ids=p.members||[p.id]
    const target=s=>JSON.stringify([ids.map(id=>[s.edits?.[id],s.trash?.[id],s.removed?.[id]]),
     s.groups?.filter(g=>g.members.some(k=>ids.includes(k)))])
    if(target(start.state)!==target(latest.state)){
     status.textContent='這篇已在別處改過，未覆蓋。請先複製草稿。';return
    }
    const next=structuredClone(latest.state)
    next.edits??={}
    const g=next.groups?.find(g=>g.members.includes(p.id))
    if((g?.id||null)!==(p.groupId||null)||g&&g.members.length!==ids.length){
     status.textContent='合併成員有變動，請到後台確認。';return
    }
    const edit=g?(g.edit??={}):(next.edits[p.id]??={})
    for(const field of dirty())field.write(edit,next)
    if(!enabled||invalidated)return
    const rows=await Yushi.request(archive,'/rest/v1/yushi_archive_edits?id=eq.1&revision=eq.'+encodeURIComponent(latest.revision),{
     method:'PATCH',token,headers:{Prefer:'return=representation'},body:{state:next,revision:Number(latest.revision)+1}
    })
    if(!Array.isArray(rows)||rows.length!==1){status.textContent='資料有更新，未儲存。請先複製草稿。';return}
    record=rows[0]
    stateForTimeline=applyVisibility(archive,record.state,hiddenIds)
    rebuildPosts(overrides,stateForTimeline)
    tagLists.clear();lastShelf=null;deckKey=null;saving=false
    closing();render(cap,count)
    window.scrollTo({top:y,behavior:'instant'})
    const updated=posts.find(x=>x.id===p.id)
    if(updated)archiveDetail(updated);else dialog.close()
    notice('已儲存到網站')
   }catch{status.textContent='無法確認儲存結果，請先保留草稿。'}
   finally{saving=false;for(const x of form.elements)x.disabled=false}
  }
 }
 // Keep the starting post's identity even if its section is moved in the preview.
 let mergeDialog
 const memberIds=p=>(p.members||[p.id]).map(String)
 function mergeSnapshot(state,ids){
  const touched=new Set(ids)
  return JSON.stringify([
   ids.map(id=>[state.edits?.[id],state.trash?.[id],state.removed?.[id]]),
   (state.groups||[]).filter(g=>g.members.some(id=>touched.has(String(id))))
  ])
 }
 function mergePlan(state,items,order,title){
  const base=items[0],ids=items.flatMap(memberIds),chosen=new Set(ids)
  if(items.length<2||items.some(p=>p.hidden)||ids.length>30||chosen.size!==ids.length||
     order.length!==ids.length||new Set(order).size!==ids.length||order.some(id=>!chosen.has(id)))
   throw Error('請選擇 2 至 30 篇不重複的公開貼文。')
  const replaced=(state.groups||[]).filter(g=>g.members.some(id=>chosen.has(String(id))))
  const groups=items.filter(p=>p.groupId)
  if(replaced.length!==groups.length||groups.some(p=>!replaced.some(g=>
    String(g.id)===String(p.groupId)&&JSON.stringify(g.members.map(String))===JSON.stringify(memberIds(p)))))
   throw Error('部分原文已變動或未公開，請到後台確認合併成員。')
  const groupEdit=p=>replaced.find(g=>String(g.id)===String(p.groupId))?.edit||{}
  const first=base.groupId?groupEdit(base):state.edits?.[base.id]||{}
  const edit=base.groupId?structuredClone(first):{}
  const unique=arr=>[...new Map(arr.map(v=>[v.src,v])).values()]
  const captions={},posters=[],uploads=[],credits=[]
  for(const p of groups){
   const e=groupEdit(p)
   // Convert position-based text from older groups before changing the order.
   for(const part of p.parts||[]){
    if(!part.reply&&part.id!=null&&(e.text!=null||e.captions?.[part.id]!=null))captions[part.id]=part.text
   }
   uploads.push(...(e.uploads||[]));credits.push(...(e.credits||[]));posters.push(...(e.savedPosters||[]))
   if(p!==base&&Yushi.isUpload(e.poster))posters.push({src:e.poster,thumb:e.posterThumb,frame:e.frame})
  }
  delete edit.text;delete edit.captions
  if(Object.keys(captions).length)edit.captions=captions
  if(uploads.length)edit.uploads=unique(uploads)
  if(credits.length)edit.credits=credits
  if(posters.length)edit.savedPosters=unique(posters)
  if(groups.length)edit.tags=Yushi.tags(items.flatMap(p=>p.tags))
  for(const k of ['poster','posterThumb','cover','frame'])if(first[k]!=null)edit[k]=first[k]
  if(!edit.poster&&!edit.cover&&base.poster?.src)edit.cover=base.poster.src
  edit.title=title.trim()
  if(!edit.title||edit.title.length>150)throw Error('請填寫 150 字以內的合併標題。')
  edit.categoryId=base.categoryId;edit.preview=base.preview||'';delete edit.category
  delete edit.archiveTime
  const group={id:String(base.groupId||base.id),members:[...order],byPublication:true,edit}
  return {group,groups:[...(state.groups||[]).filter(g=>!replaced.includes(g)),group]}
 }
 function openMerge(id){
  if(!enabled||saving||mergeDialog||thumbDialog||loadingThumb)return
  const base=posts.find(p=>String(p.id)===id||p.members?.some(k=>String(k)===id))
  if(!base){notice('找不到這篇貼文，請重新整理。');return}
  const start=record,locked=new Set(),groupMap=new Map()
  for(const g of start.state.groups||[]){
   groupMap.set(String(g.id),g)
   for(const member of g.members)locked.add(String(member))
  }
  const eligible=p=>!p.hidden&&(p.groupId?
   groupMap.get(String(p.groupId))?.members.length===p.members.length:!locked.has(String(p.id)))
  if(!eligible(base)){notice('這組有未公開的成員，請到後台確認。');return}
  if(memberIds(base).length>=30){notice('這組已達 30 篇上限。');return}
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'})
  Yushi.watchEmoji(root)
  root.append($('#mergeTemplate').content.cloneNode(true))
  document.body.append(host)
  const el=id=>root.getElementById(id),dialog=root.querySelector('dialog')
  const selected=new Map([[String(base.id),base]])
  const pool=posts.filter(p=>p!==base&&eligible(p))
  const byId=new Map(pool.map(p=>[String(p.id),p]))
  const items=()=>[...selected.values()]
  const ids=()=>items().flatMap(memberIds)
  let order=[],only=false,limit=24,review=false
  const warn=s=>el('message').textContent=s
  const title=p=>p.title||p.preview||p.text||'未命名貼文'
  const subtitle=p=>[p.date,p.category,p.groupId?'合併組 · '+p.members.length+' 篇':''].filter(Boolean).join(' · ')
  const mini=p=>{
   const m=p.poster||p.media?.[0],src=m?.thumb||(!m?.video&&m?.src)||p.featureThumb
   return Yushi.validMedia({src})&&/\.(webp|png|gif|jpg|jpeg|avif)$/i.test(src)?'<img loading="lazy" class="mini" src="'+esc(src)+'" alt="">':''
  }
  el('base').textContent=subtitle(base)+'　'+title(base)
  el('name').value=Yushi.clip(title(base),150,150)
  for(const f of [Yushi.blank,...Yushi.folders(start.state)])el('folder').append(new Option(f.name||'未分類',f.id))
  function count(){
   const n=ids().length
   el('counter').textContent='共 '+n+' / 30 篇'
   el('next').disabled=selected.size<2||n>30
  }
  function list(reset=false){
   if(reset){limit=24;el('results').scrollTop=0}
   const q=el('query').value.trim().replace(/^(\d{4})[./](\d{2})[./](\d{2})$/, '$1-$2-$3'),folder=el('folder').value
   const results=only?items().slice(1):pool.filter(p=>(!folder||Yushi.inFolder(p,folder))&&(!q||Yushi.match(p,q)||memberIds(p).includes(q)||p.url===q||p.sources?.some(s=>s.url===q)))
   const n=ids().length
   el('count').textContent=(only?'已加選 ':'找到 ')+results.length+' 筆 · 合併組整組加入'
   el('results').innerHTML=results.slice(0,limit).map(p=>{
    const active=selected.has(String(p.id)),full=!active&&n+memberIds(p).length>30
    const excerpt=displayText(p).trim().replace(/\s+/g,' ')
    return '<label class="row'+(active?' on':'')+'"><input type="checkbox" data-pick="'+esc(p.id)+'"'+(active?' checked':'')+(full?' disabled':'')+'>'+mini(p)+
     '<span class="copy"><small>'+esc(subtitle(p))+(full?' · 超過上限':'')+'</small><b>'+esc(title(p))+'</b>'+(excerpt&&!excerpt.startsWith(title(p))?'<small class="clip">'+esc(Yushi.clip(excerpt,85))+'</small>':'')+'</span></label>'
   }).join('')+(results.length>limit?'<button id="more">繼續看 ↓</button>':'')||
    '<p>'+(only?'還沒加選其他貼文。':'沒有符合的貼文，試試其他日期或關鍵字。')+'</p>'
   count()
  }
  el('query').oninput=el('folder').onchange=()=>list(true)
  el('chosen').onclick=()=>{
   only=!only;el('chosen').setAttribute('aria-pressed',String(only));el('chosen').textContent=only?'返回搜尋':'只看已選'
   el('query').disabled=el('folder').disabled=only;list(true)
  }
  el('results').onclick=e=>{if(e.target.id==='more'){limit+=24;list()}}
  el('results').onchange=e=>{
   const id=e.target.dataset.pick,p=byId.get(id)
   if(!p||saving)return
   if(e.target.checked&&ids().length+memberIds(p).length<=30)selected.set(id,p)
   else selected.delete(id)
   warn('');list()
   el('results').querySelectorAll('input').forEach(b=>{if(b.dataset.pick===id)b.focus({preventScroll:true})})
  }
  function preview(){
   const all=ids(),keep=new Set(all)
   order=order.filter(k=>keep.has(k))
   order.push(...all.filter(k=>!order.includes(k)))
   const plan=mergePlan(start.state,items(),order,el('name').value.trim()||'未命名貼文')
   const include=p=>keep.has(String(p.id))
   const subset={posts:archive.posts.filter(include),approvedText:(archive.approvedText||[]).filter(include)}
   const edits=Object.fromEntries(order.filter(id=>start.state.edits?.[id]).map(id=>[id,start.state.edits[id]]))
   const merged=Yushi.build(subset,overrides,{...start.state,edits,groups:[plan.group]}).find(p=>p.groupId===plan.group.id)
   if(merged?.members?.length!==order.length)throw Error('部分原文已無法讀取，請重新整理後再試。')
   const parts=new Map(),sources=new Map(merged.sources.map(s=>[String(s.id),s]))
   let section
   for(const part of merged.parts){
    if(part.id==null)continue
    if(!part.reply){section=[];parts.set(String(part.id),section)}
    section.push(part)
   }
   el('meta').textContent='合併日期採最早發文日（'+esc(merged.date)+'），分類與封面沿用起始貼文。用 ↑ ↓ 排列，作者補充會跟著原文。'+
    (items().slice(1).some(p=>p.groupId)?'加選的合併組會整組併入，不再保留獨立的組別標題與分類。':'')
   el('order').innerHTML=order.map((key,i)=>{
    const blocks=parts.get(key),p=sources.get(key),media=blocks.flatMap(x=>x.media||[])
    const text=blocks.map(x=>'<p>'+(x.reply?'<small>作者補充</small><br>':'')+esc(displayText(x))+'</p>').join('')
    return '<section><div class="row"><span class="n">'+(i+1)+'</span>'+mini({...p,media})+
     '<span class="copy"><b>'+esc(p.title||blocks[0].text||'未命名貼文')+'</b><small>'+media.length+' 個媒體 · '+(blocks.length-1)+' 則補充</small></span>'+
     '<div class="moves"><button data-move="'+i+'" data-step="-1" aria-label="第 '+(i+1)+' 篇上移"'+(i===0?' disabled':'')+'>↑</button>'+
     '<button data-move="'+i+'" data-step="1" aria-label="第 '+(i+1)+' 篇下移"'+(i===order.length-1?' disabled':'')+'>↓</button></div></div>'+
     '<details><summary>查看內文</summary>'+text+'</details></section>'
   }).join('')+'<p id="tags"><small>'+esc(merged.tags.map(t=>'#'+t).join(' '))+'</small></p>'+
    '<p><small>只改網站存檔，Threads 原文不變。首頁精選仍會個別展示符合條件的原文。</small></p>'
  }
  el('order').onclick=e=>{
   const b=e.target.closest('[data-move]')
   if(!b||saving)return
   const i=Number(b.dataset.move),step=Number(b.dataset.step),j=i+step
   if(j<0||j>=order.length)return
   const list=el('order'),a=list.children[i],other=list.children[j]
   ;[order[i],order[j]]=[order[j],order[i]]
   if(step<0)other.before(a);else other.after(a)
   Array.from(list.querySelectorAll('section')).forEach((row,k)=>{
    row.querySelector('.n').textContent=k+1
    for(const button of row.querySelectorAll('[data-move]')){
     const delta=Number(button.dataset.step)
     button.dataset.move=k;button.disabled=k+delta<0||k+delta>=order.length
     button.setAttribute('aria-label','第 '+(k+1)+' 篇'+(delta<0?'上移':'下移'))
    }
   })
   a.scrollIntoView({block:'nearest'})
  }
  function step(next){
   review=next;warn('')
   el('pick').hidden=review;el('review').hidden=!review
   el('heading').textContent=review?'預覽合併':'合併多篇'
   el('back').textContent=review?'上一步':'取消'
   el('next').textContent=review?'儲存合併':'預覽合併'
   if(review)el('order').scrollTop=0
  }
  dialog.oncancel=e=>{if(saving)e.preventDefault()}
  dialog.onclose=()=>{host.remove();mergeDialog=null}
  el('close').onclick=()=>{if(!saving)dialog.close()}
  el('back').onclick=()=>{if(!saving)review?step(false):dialog.close()}
  el('next').onclick=async()=>{
   if(!enabled||saving||selected.size<2)return
   if(!review){
    try{preview();step(true)}catch(err){warn(err.message)}
    return
   }
   if(!el('name').value.trim()){warn('請填寫合併標題。');el('name').focus();return}
   let committed=false
   saving=true;dialog.inert=true;warn('正在儲存…')
   try{
    const token=await authorize()
    if(!token)throw Error('請重新登入站主管理。')
    const latest=await Yushi.load(archive)
    if(mergeSnapshot(start.state,order)!==mergeSnapshot(latest.state,order))throw Error('選取的貼文已在別處更新，請重新整理後再合併。')
    const plan=mergePlan(latest.state,items(),order,el('name').value)
    if(!enabled||invalidated||!dialog.open)return
    const rows=await Yushi.request(archive,'/rest/v1/yushi_archive_edits?id=eq.1&revision=eq.'+encodeURIComponent(latest.revision),{
     method:'PATCH',token,headers:{Prefer:'return=representation'},body:{state:{...latest.state,groups:plan.groups},revision:Number(latest.revision)+1}
    })
    if(!Array.isArray(rows)||rows.length!==1)throw Error('資料剛有更新，未覆蓋。請重新整理再試。')
    committed=true;record=rows[0]
    stateForTimeline=applyVisibility(archive,record.state,hiddenIds)
    rebuildPosts(overrides,stateForTimeline)
    tagLists.clear();lastShelf=null;deckKey=null;saving=false
    const count=$('#list').querySelectorAll('.entry,.habitRow').length,y=scrollY
    dialog.close();render(cap,count)
    window.scrollTo({top:y,behavior:'instant'})
    const updated=posts.find(p=>String(p.groupId)===plan.group.id)
    if(updated)archiveDetail(updated)
    notice('已合併 '+order.length+' 篇貼文')
   }catch(err){
    if(committed){dialog.close();notice('合併已儲存，請重新整理查看。')}
    else warn(err.message||'無法確認合併結果，請重新整理查看。')
   }finally{saving=false;dialog.inert=false}
  }
  list();dialog.showModal();mergeDialog=dialog
 }
 function editClick(e){
  if(!enabled||saving)return
  const merge=e.target.closest('[data-merge-id]')
  if(merge){e.preventDefault();openMerge(merge.dataset.mergeId);return}
  const choose=e.target.closest('[data-choose-original]')
  if(choose){
   e.preventDefault()
   if(thumbDialog||loadingThumb)return
   const target=posts.find(p=>p.groupId&&String(p.id)===choose.dataset.chooseOriginal)
   if(!target)return
   const rows=Yushi.unmerged(archive,overrides,record.state,target.members).filter(p=>!p.hidden)
   thumbDialog=Yushi.chooseThumbnail(target,rows,id=>{
    thumbDialog=null
    if(id)editThumbnail(id,false,true)
   })
   return
  }
  const original=e.target.closest('[data-original-id]')
  if(original){e.preventDefault();editThumbnail(original.dataset.originalId,false,true);return}
  const thumb=e.target.closest('[data-thumb-id]')
  if(thumb){e.preventDefault();editThumbnail(thumb.dataset.thumbId,thumb.hasAttribute('data-pin'));return}
  const button=e.target.closest('[data-edit-post]')
  const link=e.target.closest('#list .habitRow>div:first-child>a')
  if(!button&&!link)return
  const id=button?.dataset.editPost||link?.closest('.habitRow')?.querySelector('[data-folder-post]')?.dataset.folderPost
  const p=posts.find(x=>String(x.id)===id)
  if(!p)return
  e.preventDefault()
  editText(p)
 }

 // The same media UI runs in a separate dialog so a post can stay open underneath.
 let thumbDialog,loadingThumb=false,mediaScript
 function loadComposer(){
  if(!mediaScript)mediaScript=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='composer.js?v=deskStats2'
   script.onload=()=>typeof createMediaComposer==='function'?resolve(createMediaComposer):script.onerror()
   script.onerror=()=>{mediaScript=null;script.remove();reject(Error('縮圖工具載入失敗，請再試一次。'))}
   document.head.append(script)
  })
  return mediaScript
 }
 async function editThumbnail(id,pin,solo=false){
  if(!enabled||saving||loadingThumb||thumbDialog)return
  const p=solo?Yushi.unmerged(archive,overrides,record.state,[id])[0]:pin?pinLookup.get(id):posts.find(x=>String(x.id)===id)
  if(!p||p.hidden){notice('找不到這篇貼文，請重新整理。');return}
  const start=record,groupId=pin?null:p.groupId
  const group=s=>s.groups?.find(g=>g.members.some(k=>String(k)===id))
  const originalGroup=group(start.state)
  if(groupId&&(!originalGroup||originalGroup.id!==groupId||originalGroup.members.length!==p.members.length)){
   notice('合併成員有變動，請到後台確認。');return
  }
  const pinCurrent=pin&&Yushi.pinCover(start.state,id)
  const pending=pin&&start.state.pinSchedule?.[id]?.at>Date.now()
  const existing=(pin?pinCurrent:groupId?originalGroup.edit:start.state.edits?.[id])||{}
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'})
  Yushi.watchEmoji(root)
  const find=s=>root.querySelector(s)
  loadingThumb=true
  try{
   const css=document.createElement('link')
   css.rel='stylesheet';css.href='admin.css?v=video2'
   const loaded=new Promise((resolve,reject)=>{
    css.onload=resolve;css.onerror=()=>reject(Error('縮圖樣式載入失敗，請再試一次。'))
   })
   root.append(css)
   document.body.append(host)
   const [create]=await Promise.all([loadComposer(),loaded])
   if(!enabled||saving||record!==start){host.remove();return}
   const style=document.createElement('style')
   style.textContent=':host{--ink:#405d78;--muted:#74899c;--line:#deebf6;--sky:#89bde0;--tint:#f0f7fc;--paper:#fff;font:15px/1.5 var(--native,system-ui)}dialog{overscroll-behavior:contain;padding:14px;max-width:540px}h2{font-size:18px}#editorForm .dialog-actions{bottom:-14px;padding:10px 0 max(10px,env(safe-area-inset-bottom))}#dialogStatus:not(:empty){position:static;flex:1 0 100%}small{overflow-wrap:anywhere}#coverTools{display:none}'
   const dialog=document.createElement('dialog')
   dialog.id='editor';dialog.setAttribute('aria-labelledby','thumbTitle')
   root.append(style,dialog)
   const dstatus=s=>find('#dialogStatus').textContent=s
   let token
   const authToken=async()=>{
    if(!token||!enabled||invalidated)throw Error('請重新登入站主管理。')
    return token
   }
   const ownerRequest=async(path,options)=>Yushi.request(archive,path,{...options,token:await authToken()})
   const media=create({$:find,authToken,ownerRequest,dstatus,status:notice})
   dialog.innerHTML='<div class="dialog-head"><h2 id="thumbTitle">'+(pin?'編輯置頂縮圖':groupId?'編輯整組縮圖':'編輯單篇縮圖')+'</h2><button type="button" aria-label="關閉">×</button></div>'+
    '<form id="editorForm" class="editor-form"><small>'+esc(p.date)+' · '+esc(p.title||'未命名')+(pending?'（已排程，這裡修改目前封面。排程時間到會換圖。）':pin?'（只更改置頂與精選，原文和合併封面不變）':solo&&originalGroup?'（只改這篇原文，整組封面不變）':'')+'</small>'+
    media.formMarkup+'<div class="dialog-actions">'+(pinCurrent?'<button type="submit" id="undoPin">還原預設封面</button>':'')+'<div role="status" id="dialogStatus"></div><button type="button" id="cancelThumb">取消</button><button type="submit" class="primary">儲存縮圖</button></div></form>'
   const form=find('form'),close=find('.dialog-head button')
   const model={...p}
   if(!p.frame&&!p.cover&&p.poster&&p.media.some(m=>m.src===p.poster.src))model.cover=p.poster.src
   const write=media.attach(form,model,pin?Yushi.pinEdit(model,pinCurrent):existing,false,true)
   dialog.oncancel=e=>{if(saving)e.preventDefault()}
   close.onclick=find('#cancelThumb').onclick=()=>{if(!saving)dialog.close()}
   dialog.addEventListener('close',()=>{host.remove();thumbDialog=null},{once:true})
   form.onsubmit=async e=>{
    e.preventDefault()
    if(!enabled||saving)return
    saving=true;form.inert=true;close.disabled=true;dstatus('儲存中…')
    let committed=false
    try{
     token=await authorize()
     await authToken()
     const latest=await Yushi.load(archive)
     const snapshot=s=>{
      const g=group(s)
      return JSON.stringify([s.pinSchedule?.[id],s.pinCovers?.[id],g,(g?.members||[id]).map(k=>[s.edits?.[k],s.trash?.[k],s.removed?.[k]])])
     }
     if(snapshot(start.state)!==snapshot(latest.state))throw Error('這篇貼文已在別處更新，請重新整理後再編輯。')
     const next=structuredClone(latest.state)
     next.edits??={}
     const edit=pin?structuredClone(existing):groupId?(group(next).edit??={}):(next.edits[id]??={})
     const restore=pin&&e.submitter?.id==='undoPin'
     if(!restore)await write(edit)
     if(!restore&&JSON.stringify(edit)===JSON.stringify(existing)){dialog.close();return}
     if(pin){
      if(pending&&next.pinSchedule[id].at<=Date.now())throw Error('排程時間已到，請重新整理再編輯。')
      const scheduled=pending&&next.pinSchedule[id]
      Yushi.setPin(next,id,restore?null:edit)
      if(scheduled)next.pinSchedule[id]=scheduled
     }
     if(!pin&&!groupId&&originalGroup&&edit.groupDefaultCover===undefined)edit.groupDefaultCover=existing.cover??p.cover??''
     const rows=await ownerRequest('/rest/v1/yushi_archive_edits?id=eq.1&revision=eq.'+encodeURIComponent(latest.revision),{
      method:'PATCH',headers:{Prefer:'return=representation'},body:{state:next,revision:Number(latest.revision)+1}
     })
     if(!Array.isArray(rows)||rows.length!==1)throw Error('資料有更新，未覆蓋。請重新整理後再試。')
     committed=true
     record=rows[0]
     media.tidy(latest.state,record.state)
     stateForTimeline=applyVisibility(archive,record.state,hiddenIds)
     rebuildPosts(overrides,stateForTimeline)
     const count=$('#list').querySelectorAll('.entry,.habitRow').length,y=scrollY
     // Keep the current draw, carousel positions and open detail while refreshing covers.
     homeCards=homeCards.map(row=>({...row,entry:pinLookup.get(String(row.entry.id))})).filter(row=>row.entry)
     document.querySelectorAll('.skyDeck').forEach(deck=>deck.refreshCovers?.(id,pin))
     tagLists.clear();lastShelf=null;saving=false
     render(cap,count)
     dialog.close()
     window.scrollTo({top:y,behavior:'instant'})
     notice(pin?'置頂縮圖已更新':groupId?'整組縮圖已更新':'單篇縮圖已更新')
    }catch(err){
     if(committed){dialog.close();notice('縮圖已儲存，請重新整理查看。')}
     else dstatus(err.message||'未能儲存縮圖，請再試一次。')
    }finally{saving=false;form.inert=false;close.disabled=false}
   }
   dialog.showModal()
   thumbDialog=dialog
  }catch(err){host.remove();notice(err.message||'無法開啟縮圖編輯。')}
  finally{loadingThumb=false}
 }
 function originalButton(id,choose=false){
  if(!enabled)return ''
  return '<button type="button" class="adminEdit soloEdit" '+(choose?'data-choose-original':'data-original-id')+'="'+esc(id)+'" aria-haspopup="dialog">單篇縮圖</button>'
 }
 function thumbLink(id,pin,merged){
  return '<button type="button" class="adminEdit soloEdit" data-thumb-id="'+esc(id)+'"'+(pin?' data-pin':'')+' aria-haspopup="dialog">'+(pin?'置頂縮圖':merged?'整組縮圖':'單篇縮圖')+'</button>'
 }
 function link(id,pin=false,merged=false){
  if(!enabled)return ''
  const single=pin||merged?originalButton(id,!pin):''
  return single+thumbLink(id,pin,merged)+'<button type="button" class="adminEdit mergeMany" data-merge-id="'+esc(id)+'" aria-haspopup="dialog">合併多篇</button><a class="adminEdit" href="admin.html#edit='+encodeURIComponent(id)+'">到後台編輯</a>'
 }
 function slideTools(id,pin,merged){
  return enabled?'<div class="slideTools">'+link(id,pin,merged)+'</div>':''
 }
 function picker(p){
  if(!enabled)return ''
  const folders=[{...Yushi.blank,name:'未分類'},...Yushi.folders(record.state)]
  const label=p.groupId?'整組分類':'改分類',id=p.archiveId??p.id
  return '<div class="quickFolder"><label>'+label+'<select aria-label="'+label+' · '+esc(p.title||p.date)+'" data-folder-post="'+esc(id)+'"'+(saving?' disabled':'')+'>'+(p.dayFolders?.length>1?'<option value="" disabled selected>多個分類</option>':'')+folders.map(f=>'<option value="'+esc(f.id)+'"'+(f.id===p.categoryId&&!(p.dayFolders?.length>1)?' selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select></label><button type="button" class="editCopy" data-edit-post="'+esc(id)+'">編輯文字</button>'+link(p.id,p.archiveId!=null,!!p.groupId)+'</div>'
 }
 async function change(e){
  const el=e.target.closest('select[data-folder-post]')
  if(!el||!enabled||saving)return
  const p=posts.find(x=>String(x.id)===el.dataset.folderPost),id=el.value
  if(!p||id===p.categoryId&&!p.dayFolders)return
  const folder=[{...Yushi.blank,name:'未分類'},...Yushi.folders(record.state)].find(f=>f.id===id)
  if(!folder)return
  saving=true
  document.querySelectorAll('.quickFolder select').forEach(n=>n.disabled=true)
  notice('正在儲存分類…')
  try{
   const token=await authorize()
   if(!token){notice('請到站主管理重新登入。');disable();return}
   const latest=await Yushi.load(archive)
   if(latest.revision!==record.revision){
    const target=state=>[state.edits?.[p.id],state.groups?.filter(g=>g.members.includes(p.id)),state.folders,state.trash,state.removed]
    if(JSON.stringify(target(latest.state))!==JSON.stringify(target(record.state))){
     notice('這篇或分類設定已變動，請重新整理後再改。');return
    }
   }
   const next=structuredClone(latest.state)
   // Visibility filtering can leave one member of an existing group on screen.
   const group=next.groups?.find(g=>p.groupId?g.id===p.groupId:g.members.includes(p.id))
   if(p.groupId&&!group)throw Error()
   next.edits??={}
   const edit=group?(group.edit??={}):(next.edits[p.id]??={})
   edit.categoryId=id;delete edit.category
   const rows=await Yushi.request(archive,'/rest/v1/yushi_archive_edits?id=eq.1&revision=eq.'+encodeURIComponent(latest.revision),{
    method:'PATCH',token,headers:{Prefer:'return=representation'},body:{state:next,revision:Number(latest.revision)+1}
   })
   if(!Array.isArray(rows)||rows.length!==1){notice('設定已更新，這次未儲存。請重新整理後再改。');return}
   record=rows[0]
   const count=$('#list').querySelectorAll('.entry,.habitRow').length
   const y=scrollY
   if($('dialog').open&&$('article .quickFolder')?.contains(el))$('dialog').close()
   stateForTimeline=applyVisibility(archive,record.state,hiddenIds)
   rebuildPosts(overrides,stateForTimeline)
   tagLists.clear();lastShelf=null;deckKey=null
   saving=false
   render(cap,count)
   window.scrollTo({top:y,behavior:'instant'})
   notice('已移至「'+folder.name+'」')
  }catch{notice('無法確認儲存結果，請重新整理查看。')}
  finally{
   saving=false;el.value=p.dayFolders?.length>1?'':p.categoryId
   document.querySelectorAll('.quickFolder select').forEach(n=>n.disabled=false)
  }
 }
 async function init(saved,edits,hidden){
  if(!saved||archive.comments?.url?.replace(/\/$/,'')!=='https://celnrhxknhpprixkrztm.supabase.co')return
  try{
   const signed=()=>!!(sessionStorage.getItem(KEY)||localStorage.getItem(DEVICE))
   window.addEventListener('pageshow',e=>{if(e.persisted&&(enabled||signed()))location.reload()})
   if(!signed()){
    window.addEventListener('storage',e=>{if(e.key===DEVICE&&e.newValue&&!enabled&&!checking)location.reload()})
    return
   }
   checking=true
   window.addEventListener('storage',e=>{if(e.key===DEVICE&&!e.newValue)disable()})
   if(!await authorize()){notice('未取得站主權限，請到頁尾的站主管理重新登入。');return}
   record=saved;overrides=edits;hiddenIds=hidden;enabled=true
   const style=document.createElement('style')
   style.textContent='.adminEdit{font:700 13px YushiRound,var(--native);color:#355475;background:#dceeff;padding:7px 9px;border-radius:10px;text-decoration:none;white-space:nowrap}.skySlide .slideTools{display:flex;align-items:center;flex-wrap:wrap;gap:5px;padding:6px 8px 38px}.slideTools .adminEdit{flex:1 1 auto;text-align:center;padding:7px 5px;line-height:1.3;box-sizing:border-box;min-height:34px}.slideTools [data-original-id],.slideTools [data-choose-original]{background:#d4eaff;color:#244f73}.quickFolder{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:#385477;background:#edf6ff;border-radius:12px;margin:8px;padding:4px 8px;white-space:nowrap;max-width:100%;min-width:0}.quickFolder select{min-width:0;flex:1;width:0;max-width:100%;color:#304c71;background:white;border:1px solid #c8dcf0;border-radius:9px;padding:5px 2px;min-height:34px;font-size:14px}.habitRow .quickFolder{flex:1 1 210px}#folderSaved{position:fixed;bottom:calc(25px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);padding:10px 15px;border-radius:16px;background:#324f75;color:white;z-index:9999;width:max-content;max-width:90vw;pointer-events:none}'
   style.textContent+='.adminEdit.soloEdit{border:1px solid #c4dff4;cursor:pointer;min-height:34px;line-height:1.3}.postPart>.soloEdit{display:block;margin:6px 0}.quickFolder .soloEdit{color:#275678;background:#d2ebff}.quickFolder .adminEdit{display:inline-flex;align-items:center;justify-content:center;min-height:34px}.quickFolder .editCopy,.quickFolder .adminEdit{flex:1 1 auto}'
   style.textContent+='.adminEdit.mergeMany{background:#e5e4fa;color:#514d80;cursor:pointer;min-height:34px;border:1px solid #d4d3ed}'
   document.head.append(style)
   for(const button of document.querySelectorAll('.featureLink[data-entry]'))button.insertAdjacentHTML('afterend',slideTools(button.dataset.entry,cat==='全部'&&!!button.closest('#featured'),!!posts.find(p=>String(p.id)===button.dataset.entry)?.groupId))
   if(viewed&&$('dialog').open&&$('article .originBar,article .detail-board,article .habitRow')&&!$('article .quickFolder'))$('article').insertAdjacentHTML('afterbegin',picker(viewed))
   $('#brand').insertAdjacentHTML('afterend','<small class="ownerOn" style="color:#395576;font-size:12px">站主編輯中</small>')
   document.addEventListener('change',change)
   document.addEventListener('click',editClick)
   render(cap,$('#list').querySelectorAll('.entry,.habitRow').length)
  }catch{disable();notice('站主登入驗證未完成，請到站主管理重新登入。')}finally{checking=false}
 }
 return {picker,link:slideTools,originalButton,init,editingThumb:()=>loadingThumb||!!thumbDialog||!!mergeDialog,active:()=>enabled||checking,track:p=>{viewed=p}}
})()

function rebuildPosts(edits,state){
 posts=Yushi.build(archive,edits,state).map(p=>p.parts?{...p,parts:p.parts.map(publicPart).filter(Boolean)}:p)
 for(const p of posts){
  p.threadsFirst=Yushi.threadsFirst(p,state.backup)
  p.manualCrop=!!(p.frame||p.poster||p.cover)
  const manual=p.poster||p.media?.find(m=>m.src===(p.frame?.src||p.cover))
  if(manual)p.poster=manual
  else{
   const lead=p.threadsFirst&&p.featureThumb?{src:p.featureThumb}:null
   const alternatives=(p.members||[]).map(id=>({src:coverIndex.get(String(id))}))
   const chosen=preferredImage([lead,...(p.media||[]),...alternatives])
   if(chosen)p.poster=chosen
  }
  Object.freeze(p)
 }
 indexPins(edits,state)
}
async function start(){
 const read=async path=>(await fetch(path,{cache:'no-cache'})).json()
 const pins=fetch('popular.json',{cache:'no-cache',signal:AbortSignal.timeout(4000)})
  .then(r=>r.ok?r.json():null).catch(()=>null)
 const visibility=read('visibility.json')
 const overrides=read('overrides.json')
 const [data,edits,hidden]=await Promise.all([window.archiveReady,overrides,visibility])
 archive=data
 archive.dayHidden=hidden;archive.dayOverrides=edits
 let saved,state=Yushi.clean,offline=false
 if(!archive.demo&&configured()){
  const [config,inbox]=await Promise.allSettled([Yushi.load(archive),Yushi.inbox(archive)])
  if(config.status!=="fulfilled")offline=true
  if(inbox.status==='fulfilled')archive.approvedText=inbox.value.map(x=>x.item)
  if(config.status==='fulfilled'){
   saved=config.value
   state=saved.state=Yushi.groupDays(archive,saved.state)
  }
 }
 words={...Yushi.prompts,...state.boardWords}
 fontIndex=Number(state.headingFont)||0
 if(!archive.demo)state=applyVisibility(archive,state,hidden)
 const list=Yushi.folders(state)
 habitsName=list.find(f=>f.id==='habits')?.name||''
 if(location.hash==='#habits'&&habitsName)cat=habitsName
 stateForTimeline=state
 if(location.hash==='#timeline')$('#options').hidden=false
 if(location.hash==='#latest')cat='最新'
 cats=['全部','最新',...list.map(f=>f.name)]
 if(!$('#guide'))$('#folderDescription').insertAdjacentHTML('beforebegin','<div id="guide" hidden></div>')
 if(!$('#morePosts'))$('#pager').insertAdjacentHTML('beforebegin','<button id="morePosts" hidden>繼續看 ↓</button>')
 published=new Map([...archive.posts,...(archive.approvedText||[])].map(p=>[String(p.id),Date.parse(p.timestamp)]))
 const pinData=await pins
 if(Array.isArray(pinData?.ids))popular=new Set(pinData.ids.map(String))
 descriptions=Object.assign(Object.create(null),Object.fromEntries(list.map(f=>[f.name,f.description])))
 extras=Object.assign(Object.create(null),Object.fromEntries(list.map((f,i)=>[f.name,[4,0,5,2,3,1][i%6]])))
 boardNotice=typeof state.boardNotice==='string'?state.boardNotice:''
 if(offline){$('#count').innerHTML='無法讀取最新存檔設定。<button onclick="location.reload()">重新載入</button>';return}
 coverIndex=new Map(archive.posts.filter(x=>x.featureThumb).map(x=>[String(x.id),x.featureThumb]))
 rebuildPosts(edits,state)
 homeDecks(list)
 ui()
 readership.init()
 quickFolders.init(saved,edits,hidden)
}
start().catch(()=>$('#count').textContent='無法讀取存檔，請在網站開啟或稍後重試。')


function wallMode(on){
 $('#archiveView').hidden=on
 $('.search').hidden=on
 $('#wall').hidden=!on
 $('#wallTab').setAttribute('aria-pressed',on)
 document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',!on&&b.dataset.cat===cat))
 if(!on)$('#wall').querySelectorAll('video').forEach(v=>v.pause())
}
function leaveWall(){
 if(location.hash==='#board')history.replaceState(null,'',location.pathname+location.search)
 wallMode(false)
}
window.addEventListener('hashchange',()=>{
 if(!$('#wallTab'))return
 if(location.hash==='#board')showWall()
 else if(location.hash==='#timeline'||location.hash==='#latest'||location.hash==='#habits'||!location.hash){wallMode(false);searchDates.forget();$('#folderPick').value='';if(location.hash==='#timeline'){$('#options').hidden=false;$('.filter').setAttribute('aria-expanded','true')}cat=location.hash==='#latest'?'最新':location.hash==='#habits'?habitsName:'全部';tag='';$('#options select').value='';render()}
 else wallMode(false)
})
let boardRequest=0
async function showShares(page=1,scroll=false){
 const ticket=++boardRequest
 const list=$('#shares'),picker=$('#sharePages')
 list.setAttribute('aria-busy','true')
 try{
  const {total,items}=await rpc('yushi_moments',{page_number:page})
  if(ticket!==boardRequest)return
  const max=Math.max(1,Math.ceil(total/10))
  $('#shareTotal').textContent=total+' 則'
  list.innerHTML=items.map((n,i)=>'<div class="moment"><div class="momentHead"><i class="tile t'+[0,4,2,5,3,1][i%6]+'"></i><strong>'+esc(n.nickname||'匿名')+'</strong><time>'+esc(new Date(n.created_at).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'}))+'</time></div><p>'+esc(visibleText(n.message))+'</p>'+Moments.media(n)+(n.reply?'<div class="ownerReply"><strong>站主回覆</strong><p>'+esc(visibleText(n.reply))+'</p></div>':'')+'</div>').join('')||'<div class="firstShare"><div class="tile t1"></div>還沒有公開留言，來分享第一個可愛瞬間吧 ♡</div>'
  pagePicker(picker,Math.min(page,max),max,n=>showShares(n,true))
  if(scroll)$('#shareTitle').scrollIntoView()
 }catch{
  if(ticket===boardRequest)list.textContent='暫時讀不到留言，請按「重新整理」再試。'
 }finally{if(ticket===boardRequest)list.removeAttribute('aria-busy')}
}
function showWall(){
 wallMode(true)
 if(!$('#shareForm')){
  $('#wall').innerHTML=`
   <div class="wallHeading"><h2>${esc(words.boardName)} <i class="tile t0"></i></h2><button class="board">${icon('chat')} 更正／補充</button></div>
   ${boardNotice?'<p class="board-notice">'+esc(boardNotice)+'</p>':''}
   <form id="shareForm">
    <label for="thought">${esc(words.question)}</label>
    <textarea id="thought" maxlength="500" rows="3" required placeholder="${esc(words.hint)}"></textarea>
    <div class="attachRow"><input id="byline" aria-label="暱稱" maxlength="24" placeholder="暱稱（選填）">
    <button id="addLink" type="button" aria-pressed="false">＋ 貼連結</button>
    <button id="addClip" type="button" aria-pressed="false">＋ 放影片</button></div>
    <div id="linkRow" hidden><input type="url" id="shareLink" maxlength="1500" aria-label="分享連結" placeholder="https://…" disabled><small>支援 Threads、Instagram、YouTube、X、TikTok 和 Weverse。</small></div>
    <div id="clipRow" hidden><input id="shareFile" type="file" accept="video/mp4,video/quicktime,video/webm" aria-label="選取影片" disabled><small>每則限一支 12 MB 以內的 MP4、MOV 或 WebM。請只上傳有權分享的影片，較大的影片可以貼連結。</small></div>
    <div class="sendrow"><small>不用登入，站主確認後公開。<br>請勿留下私人聯絡資料。</small><button class="send" type="submit">送出分享</button></div>
    <div role="status" id="shareStatus"></div>
   </form>
   <div id="shareTitle"><strong>${esc(words.feed)}</strong><small id="shareTotal"></small><button id="reloadShares">↻ 重新整理</button></div>
   <div id="shares" aria-live="polite">正在讀取留言…</div><div id="sharePages" hidden></div>`
  $('#wall .board').onclick=()=>board()
  $('#reloadShares').onclick=()=>showShares()
  Moments.player($('#shares'),(path,options)=>Yushi.request(archive,path,options))
  bindShare()
 }
 showShares()
}
function bindShare(){
 const form=$('#shareForm'),status=$('#shareStatus'),link=$('#shareLink'),file=$('#shareFile')
 let mode='',retry=null
 function switchMode(next){
  mode=next
  for(const [k,el] of [['link',link],['clip',file]]){
   el.disabled=el.parentElement.hidden=k!==mode
   el.required=k===mode
   $(k==='link'?'#addLink':'#addClip').setAttribute('aria-pressed',k===mode)
  }
  if(mode==='link')link.focus()
 }
 $('#addLink').onclick=()=>switchMode(mode==='link'?'':'link')
 $('#addClip').onclick=()=>switchMode(mode==='clip'?'':'clip')
 form.onsubmit=async e=>{
  e.preventDefault()
  const body_text=$('#thought').value.trim(),display_name=$('#byline').value.trim()
  const url=mode==='link'?link.value.trim():null,video=mode==='clip'?file.files[0]:null
  if(!body_text){status.textContent='請寫下一點想分享的內容。';return}
  if(url&&!Moments.linkOK(url)){status.textContent='請貼上支援平台的完整 https 網址。';return}
  const ext=video&&({'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'})[video.type]
  if(video&&(!ext||!video.size||video.size>12000000)){status.textContent='請選 12 MB 以內的 MP4、MOV、WebM，或改用「貼連結」。';return}
  const locked=[...form.elements].filter(x=>!x.disabled)
  locked.forEach(x=>x.disabled=true)
  status.textContent='正在送出…'
  let done=false
  try{
   const again=video&&retry?.video===video&&retry.message===body_text&&retry.nickname===display_name&&Date.now()-retry.at<540000
   const clip=again?retry.clip:video?'clips/'+crypto.randomUUID()+'.'+ext:null
   const result=again?'ok':await rpc('yushi_share',{body_text,display_name,link:url,clip})
   if(result!=='ok'){
    status.textContent=result==='full'?'影片空間暫時已滿，請改貼連結。':result==='slow'?'短時間內有重複投稿或留言太多，請稍後再試。':'請確認內文和連結格式。'
    return
   }
   if(clip){
    if(!again)retry={clip,video,message:body_text,nickname:display_name,at:Date.now()}
    status.textContent='正在上傳影片，請先別離開…'
    const r=await fetch(boardUrl()+Moments.bucket+'/'+clip,{method:'POST',headers:{apikey:archive.comments.key,'Content-Type':video.type},body:video,signal:AbortSignal.timeout(120000)})
    if(!r.ok)throw Error('upload')
   }
   done=true;retry=null;status.textContent='已送出 ♡ 站主確認後，就會出現在這裡。'
  }catch{status.textContent=video&&retry?.video===video?'未確認影片上傳完成，請保留原內容再按一次送出。':'無法確認送出結果，內容已保留，請稍後再試。'}
  finally{locked.forEach(x=>x.disabled=false);if(done){form.reset();switchMode('')}}
 }
}


