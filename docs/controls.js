// Public archive, owner's desk and visitor feed use the same 1-based page numbers.
function pagePicker(el,current,max,go,compact=false){
 el.hidden=max<=1;
 el.replaceChildren();
 if(el.hidden)return;
 const form=document.createElement('form');
 form.className='jump'+(compact?' compact':'');
 form.setAttribute('aria-label','跳頁');
 form.innerHTML=(compact?'':'<button type="button" data-page="-1" aria-label="上一頁" '+(current===1?'disabled':'')+'>‹ 上一頁</button>')+
  '<label><input aria-label="跳到第幾頁" inputmode="numeric" enterkeyhint="go" autocomplete="off" value="'+current+'"> / '+max+' 頁</label><button class="go" type="submit">前往</button>'+
  (compact?'':'<button type="button" data-page="1" aria-label="下一頁" '+(current===max?'disabled':'')+'>下一頁 ›</button>');
 const input=form.querySelector('input');
 input.onfocus=()=>input.select();
 input.oninput=()=>input.setCustomValidity('');
 form.onsubmit=e=>{
  e.preventDefault();
  const value=input.value.normalize('NFKC').trim();
  if(!/^\d+$/.test(value)||Number(value)<1||Number(value)>max){
   input.setCustomValidity('請輸入 1 到 '+max+' 之間的整數頁碼');
   input.reportValidity();return;
  }
  input.blur();go(Number(value));
 };
 form.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>go(current+Number(b.dataset.page)));
 el.append(form);
}
const Moments=(()=>{
 const bucket='/storage/v1/object/yushi-moments';
 const pathOK=s=>/^clips\/[a-f0-9-]{36}\.(mp4|mov|webm)$/.test(s);
 const linkOK=s=>/^https:\/\/([a-z0-9-]+\.)*(threads\.(com|net)|instagram\.com|youtu\.be|youtube\.com|x\.com|twitter\.com|tiktok\.com|weverse\.io)\/[^\s]+$/i.test(s)&&s.length<=1500;
 function media(n){
  if(n.video_link&&linkOK(n.video_link))return '<a class="clipLink" target="_blank" rel="noopener noreferrer nofollow ugc" href="'+esc(n.video_link)+'">▷ 開啟分享連結　'+esc(n.video_link.split("/")[2].replace(/^www\./,''))+' ↗</a>';
  if(pathOK(n.video_path))return '<button class="clipLink" type="button" data-clip="'+esc(n.video_path)+'">▷ 觀看影片</button>';
  return '';
 }
 function player(root,request){
  root.addEventListener('click',async e=>{
   const b=e.target.closest('[data-clip]');if(!b||!pathOK(b.dataset.clip))return;
   b.disabled=true;b.textContent='讀取影片中…';
   try{
    const {signedURL}=await request('/storage/v1/object/sign/yushi-moments/'+b.dataset.clip,{method:'POST',body:{expiresIn:300}});
    if(!signedURL?.startsWith('/object/sign/yushi-moments/'+b.dataset.clip+'?'))throw Error();
    const v=document.createElement('video');
    v.controls=true;v.playsInline=true;v.className='sharedClip';
    v.src=archive.comments.url.replace(/\/$/,'')+'/storage/v1'+signedURL;
    v.onerror=()=>{b.disabled=false;b.textContent='影片無法播放，點此重試';v.replaceWith(b)};
    b.replaceWith(v);v.play().catch(()=>{});
   }catch{b.textContent='影片尚未就緒，點此重試';b.disabled=false}
  });
 }
 return {bucket,media,linkOK,player,pathOK};
})();
