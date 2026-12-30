// One player across archive tabs. Load a song only after a listener asks for music.
(()=>{
 const tracks=[
  ['A','棉花雲',60],['D','雲朵打哈欠',36],['B','草莓貓掌',36],
  ['E','躲貓貓',36],['C','兔兔花園',36],['F','星星睡著了',60]
 ]
 const el=id=>document.getElementById(id)
 const root=el('bubbleMusic'),audio=el('mpAudio'),bubble=el('mpBubble'),panel=el('playlist')
 const play=el('mpPlay'),queue=el('mpQueue'),seek=el('mpSeek'),list=el('mpList')
 let current=0,started=false,request=0,failures=0
 const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 const duration=()=>Number.isFinite(audio.duration)?Math.round(audio.duration):tracks[current][2]
 function progress(){
  const pos=audio.currentTime||0
  seek.max=duration()
  seek.value=pos
  seek.style.setProperty("--pct",Math.min(100,pos*100/duration())+"%")
  seek.disabled=audio.readyState<1
  el('mpTime').textContent=fmt(pos)
  el('mpEnd').textContent=fmt(duration())
  seek.setAttribute('aria-valuetext',fmt(pos)+' / '+fmt(duration()))
 }
 function status(text){
  const on=!audio.paused&&!audio.ended&&!audio.error
  root.classList.toggle('playing',on)
  play.firstElementChild.toggleAttribute('hidden',on)
  play.lastElementChild.toggleAttribute('hidden',!on)
  play.setAttribute('aria-label',on?'暫停':'播放')
  el('trackDesc').textContent=text
  if(started)bubble.setAttribute('aria-label','開啟音樂播放器 · '+tracks[current][1])
 }
 function select(n){
  current=(n+tracks.length)%tracks.length
  el('trackTitle').textContent=tracks[current][1]
  Array.from(queue.children).forEach((button,i)=>button.setAttribute('aria-current',String(i===current)))
  progress()
 }
 async function listen(n=current){
  const token=++request
  const reload=!started||n!==current||audio.error||audio.ended
  started=true
  if(reload){
   select(n)
   audio.src='music/'+tracks[current][0]+'.mp3'
   progress()
  }
  try{
   const ready=audio.play()
   status('載入中…')
   await ready
  }catch(error){
   if(request!==token||error.name==='AbortError')return
   if(error.name==='NotAllowedError')status('點一下播放')
   else if(!audio.error)status('無法播放，請再試一次')
  }
 }
 function toggle(open,keyboard){
  panel.hidden=!open
  bubble.hidden=open
  bubble.setAttribute('aria-expanded',String(open))
  if(!open){queue.hidden=true;list.setAttribute('aria-expanded','false')}
  if(keyboard)(open?play:bubble).focus({preventScroll:true})
 }
 tracks.forEach((item,i)=>{
  const button=document.createElement('button')
  button.textContent=item[1]
  button.onclick=()=>listen(i)
  queue.append(button)
 })
 bubble.onclick=e=>{toggle(true,!e.detail);if(!started)listen()}
 el('mpClose').onclick=e=>toggle(false,!e.detail)
 list.onclick=()=>{
  queue.hidden=!queue.hidden
  list.setAttribute('aria-expanded',String(!queue.hidden))
  if(!queue.hidden)queue.children[current].scrollIntoView({block:'nearest'})
 }
 play.onclick=()=>audio.paused?listen():audio.pause()
 el('mpPrev').onclick=()=>listen(current-1)
 el('mpNext').onclick=()=>listen(current+1)
 seek.oninput=()=>{audio.currentTime=Number(seek.value);progress()}
 audio.ontimeupdate=audio.onloadedmetadata=progress
 audio.onplaying=()=>{failures=0;status('播放中 · 循環歌單')}
 audio.onpause=()=>{if(audio.paused&&!audio.error)status('已暫停')}
 audio.onended=()=>listen(current+1)
 audio.onerror=()=>{
  if(!audio.error)return
  const token=request
  if(++failures>=tracks.length){failures=0;status('無法播放，請稍後重試');return}
  status('載入失敗，將跳至下一首')
  setTimeout(()=>{if(token===request)listen(current+1)},1200)
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden&&!document.querySelector('dialog[open]'))toggle(false,true)
 })
 document.addEventListener('play',e=>{
  if(e.target instanceof HTMLVideoElement&&!e.target.muted&&!audio.paused)audio.pause()
 },true)
 select(0)
 status('純音樂 · 循環歌單')
})()
