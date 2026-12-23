const el = id => document.getElementById(id)
const photos = [
  [3,'Cake duty!'], [6,'The whole gang'], [5,'Out in the sunshine'],
  [0,'Corner office energy'], [4,'That side-eye…'], [1,'The window seat'],
  [7,'Deep focus mode'], [2,'Behind the scenes']
]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const colors = ['#ff5442','#354ef2','#ffbc12','#0e9974']
const hero = document.querySelector('.hero')
for(let i=0;i<32;i++){
  const piece = document.createElement('div')
  piece.className='fleck'
  piece.style.cssText = `left:${i%2 ? 98-(i*17%30):2+(i*17%30)}%;top:${(i*37)%96}%;width:7px;height:${i%3?16:7}px;background:${colors[i%4]};border-radius:6px;transform:rotate(${i*67}deg);animation-delay:-${i/10}s`
  hero.append(piece)
}
const strip = el('strip')
for(const index of [2,3,4,5,6,7,0,1]){
  const button = document.createElement('button')
  button.dataset.photo=index
  const image=new Image()
  image.alt=photos[index][1]
  image.src='photos/'+photos[index][0]+'.webp'
  button.append(image)
  strip.append(button)
}
for(const [id,dir] of [['prev',-1],['next',1]]){
  el(id).onclick=()=>{
    const end=strip.scrollWidth-strip.clientWidth
    let left=strip.scrollLeft+dir*(strip.firstChild.offsetWidth+16)
    if(dir===1 && strip.scrollLeft>=end-1) left=0
    if(dir===-1 && strip.scrollLeft<=1) left=end
    strip.scrollTo({left,behavior:reduced.matches?'instant':'smooth'})
  }
}
const viewer=el('viewer')
let current=0
function showPhoto(index){
  current=(index+photos.length)%photos.length
  const [id,name]=photos[current]
  el('large').src='photos/'+id+'.webp'
  el('large').alt=name
  el('caption').textContent=name+' · '+(current+1)+' / '+photos.length
  if(!viewer.open) viewer.showModal()
}
document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>showPhoto(+b.dataset.photo))
el('back').onclick=()=>showPhoto(current-1)
el('forward').onclick=()=>showPhoto(current+1)
viewer.onkeydown=e=>{
  if(e.key==='ArrowLeft') showPhoto(current-1)
  if(e.key==='ArrowRight') showPhoto(current+1)
}
let start
viewer.ontouchstart=e=>start=e.touches[0].clientX
viewer.ontouchend=e=>{
  const dx=start-e.changedTouches[0].clientX
  if(Math.abs(dx)>50) showPhoto(current+Math.sign(dx))
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.parentElement.close())
const wish=el('wish')
function celebrate(){
  for(let i=0;i<65;i++){
    const bit=document.createElement('span')
    bit.style.cssText=`position:absolute;pointer-events:none;left:${Math.random()*100}%;top:0;width:7px;height:13px;background:${colors[i%4]}`
    wish.append(bit)
    const frames=reduced.matches?[{opacity:1},{opacity:0}]:[
      {transform:'translateY(-15px)'},{transform:'translateY('+wish.clientHeight+'px) rotate(540deg)',opacity:0}
    ]
    bit.animate(frames,900+Math.random()*1500).onfinish=()=>bit.remove()
  }
}
el('openWish').onclick=()=>{wish.showModal();celebrate()}
el('more').onclick=celebrate
let audio
const music=el('music')
function stopMusic(){
  audio?.close()
  audio=null
  music.setAttribute('aria-pressed','false')
  music.lastChild.data=' Music off'
}
async function startMusic(){
  const ctx=audio ??= new AudioContext()
  try { await ctx.resume() } catch { return }
  if(ctx!==audio || ctx.state!=='running' || ctx.started) return
  ctx.started=true
  document.removeEventListener('click',retryMusic,true)
  document.removeEventListener('keydown',retryMusic,true)
  music.setAttribute('aria-pressed','true')
  music.lastChild.data=' Music on'
  let t=audio.currentTime
  const notes=[0,0,2,0,5,4,0,0,2,0,7,5,0,0,12,9,5,4,2,10,10,9,5,7,5]
  notes.forEach((pitch,i)=>{
    const duration=[0,6,12,19].includes(i) ? .32:[1,7,13,20].includes(i) ? .16:[5,11,18,24].includes(i) ? .96:.48
    const oscillator=audio.createOscillator()
    const gain=audio.createGain()
    oscillator.frequency.value=392*2**(pitch/12)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(.14,t+.015)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration+.18)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(t)
    t+=duration
    oscillator.stop(t+.2)
    if(i===notes.length-1) oscillator.onended=()=>{if(audio===oscillator.context) stopMusic()}
  })
}

function retryMusic(event){
  if(!music.contains(event.target)) startMusic()
}
if(window.AudioContext){
  music.onclick=()=>audio?.started ? stopMusic() : startMusic()
  document.addEventListener('click',retryMusic,true)
  document.addEventListener('keydown',retryMusic,true)
  startMusic()
}else{
  music.hidden=true
}

if(window.AudioContext){
  // Music closes its context after the last note. Keep taps independent.
  let effects
  let enabled=true
  const toggle=document.createElement('button')
  toggle.style.cssText='margin-left:auto;border:2px solid;border-radius:50%;width:42px;height:42px;background:#fffcf2;flex-shrink:0'
  music.before(toggle)
  function renderEffects(){
    toggle.title=enabled?'Mute click sounds':'Enable click sounds'
    toggle.setAttribute('aria-label','Click sounds')
    toggle.setAttribute('aria-pressed',String(enabled))
    toggle.innerHTML=`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="${enabled?'M16 9q3 3 0 6M19 6q6 6 0 12':'M16 9l6 6m0-6-6 6'}"/></svg>`
  }
  renderEffects()
  toggle.onclick=()=>{
    enabled=!enabled
    if(!enabled){
      effects?.close()
      effects=null
    }
    renderEffects()
  }
  document.addEventListener('click',async event=>{
    if(!enabled) return
    const button=event.target.closest('button')
    const notes=button===el('openWish') || button===el('more')
      ? [659,831,988] : [button?.dataset.photo!==undefined ? 880 : 620]
    const ctx=effects ??= new AudioContext()
    if(ctx.state!=='running'){
      try { await ctx.resume() } catch { return }
    }
    if(ctx!==effects || !enabled) return
    const now=ctx.currentTime
    notes.forEach((pitch,i)=>{
      const tone=ctx.createOscillator()
      const volume=ctx.createGain()
      const t=now+i*.066
      const end=t+(notes.length===1 ? .085 : .18)
      tone.frequency.setValueAtTime(pitch,t)
      if(notes.length===1) tone.frequency.exponentialRampToValueAtTime(pitch*.55,end)
      volume.gain.setValueAtTime(0,t)
      volume.gain.linearRampToValueAtTime(.085,t+.005)
      volume.gain.exponentialRampToValueAtTime(.0001,end)
      tone.connect(volume).connect(ctx.destination)
      tone.start(t)
      tone.stop(end)
    })
  })
}
