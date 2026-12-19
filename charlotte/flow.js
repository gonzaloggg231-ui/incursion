'use strict';
const $=id=>document.getElementById(id), box=$('app'), ui=$('controls'), frame=$('game'), video=$('player'), cover=$('backdrop'), news=$('news')
const media=n=>/^(home|wheel|dance|locker|grid)0$/.test(n)?'m/':'../media/'
const profiles=['GILDED CHARLOTTE-SENSEI','CYCLOPS','DOCTOR DOOM']
const prizes=['Doctor Doom','Doctor Doom • LEGO','Doctor Doom’s Book of Spells','Cyclops','Cyclops • LEGO','Scorched Sentinel Head','Latverian Magic','Sliced Sentinel Arm','Stormbreaker Block']
const key='incursion.lobby.charlotte.v1', initial={owned:false,skin:0,gear:{},saved:[],fav:[],cleared:false}
let state=initial
try{state={...initial,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
if(!state.owned||!profiles[state.skin])state.skin=0
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
let page='home',seq=0,timer,toastTimer,hintTimer,card=0,focusSkin=state.skin,choice=0,origin='home',sound=false,backTo,menuBack,prizeEquip={},unlocking=false
const pos=(el,x,y,w,h)=>Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
const add=(parent,tag,cls,txt)=>{const el=document.createElement(tag);el.className=cls||'';if(txt)el.textContent=txt;parent.append(el);return el}
function hit(label,x,y,w,h,fn){const btn=add(ui,'button','hit');pos(btn,x,y,w,h);btn.setAttribute('aria-label',label);btn.onclick=e=>{e.stopPropagation();fn()};return btn}
function mask(name,x,y,w,h){
 const layer=add(ui,'div','mask');layer.style.backgroundImage='url('+media(name)+name+'.jpg)'
 layer.style.clipPath='inset('+y+'% '+(100-x-w)+'% '+(100-y-h)+'% '+x+'%)'
 return layer
}
function crop(el,n,x,y,w,h){
 el.style.backgroundImage='url('+media(n)+n+'.jpg)'
 el.style.backgroundSize=10000/w+'% '+10000/h+'%'
 el.style.backgroundPosition=(x/(100-w)*100)+'% '+(y/(100-h)*100)+'%'
 el.style.backgroundRepeat='no-repeat'
}
function notice(text,msec=1450){
 clearTimeout(toastTimer);$('status').textContent=text;$('status').hidden=false
 toastTimer=setTimeout(()=>$('status').hidden=true,msec)
}
function later(fn,ms){clearTimeout(timer);const n=seq;timer=setTimeout(()=>{if(seq===n)fn()},ms)}
function change(next){
 ++seq;clearTimeout(timer);clearTimeout(hintTimer);clearTimeout(toastTimer)
 $('status').hidden=true;menuBack=null;page=box.dataset.scene=next;ui.replaceChildren()
 video.onloadeddata=video.onplaying=video.onerror=video.onended=null;video.pause()
 return seq
}
function poster(n,intro=false){
 cover.style.backgroundImage='url("'+media(n)+n+(intro&&/^(r\d|grid|locker|wear|claim)/.test(n)?'-in.webp':'.jpg')+'")'
}
function show(next,n,ended,loopFrom=null,still=false){
 const ticket=change(next)
 box.dataset.clip=n
 video.style.opacity='0'
 poster(n,!still)
 const finish=()=>{
  if(ticket!==seq)return
  if(ended){ended();return}
  if(loopFrom!==null&&Number.isFinite(video.duration)&&loopFrom<video.duration-.18){
    video.currentTime=loopFrom;video.play().catch(()=>{})
  }
 }
 if(still)return
 let visible=false
 const reveal=()=>{
   if(seq!==ticket||video.readyState<2||visible)return
   visible=true;video.style.opacity='1'
 }
 const fallback=()=>{
   if(seq!==ticket)return
   poster(n)
   video.style.opacity='0'
   if(ended)later(finish,next==='dance'?4300:1150)
 }
 video.loop=loopFrom===0;video.playsInline=true;video.muted=!sound;video.preload='auto'
 if(video.getAttribute('src')!==media(n)+n+'.mp4')video.src=media(n)+n+'.mp4'
 else video.currentTime=0
 video.onplaying=()=>{if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(reveal);requestAnimationFrame(reveal)}
 video.onerror=fallback;video.onended=finish
 const start=video.play()
 if(start)start.catch(()=>{if(ticket===seq){video.muted=true;video.play().catch(fallback)}})
}
function nextCard(n){
 card=n%3;news.dataset.n=card
 ;[...news.querySelectorAll('i')].forEach((v,i)=>v.classList.toggle('active',i===card))
}
setInterval(()=>{if(!document.hidden&&(page==='home'||page==='dance'))nextCard(card+1)},4600)
window.addEventListener('pointerdown',()=>{sound=true;if(page!=='arena')video.muted=false},{capture:true})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){video.dataset.resume=video.paused?'0':'1';video.pause()}
 else if(video.dataset.resume==='1'&&page!=='arena')video.play().catch(()=>{})
})
function topBar(){
 hit('Play',12,0,6,10,home)
 hit('Locker',32,0,6,10,locker)
}
function home(){
 show('home','home'+state.skin,null,0)
 nextCard(0);news.classList.add('hint');hintTimer=setTimeout(()=>news.classList.remove('hint'),1400)
 topBar();hit('Emote',83,89,8.4,10,wheel);hit('Character emote',40,19,21,64,wheel)
 hit('Open Incursion',1.6,65,15.6,30,launch)
 hit('Music and emotes',93.1,82.2,5.6,7.5,wheel)
}
news.onclick=launch
let armTimeout,readyTimer
function launch(){
 if(!['home','dance'].includes(page))return
 change('arena');video.removeAttribute('src');video.load();video.style.opacity=0
 $('loading').hidden=false;frame.hidden=false;unlocking=false
 frame.src='arena.html';frame.focus()
 clearTimeout(armTimeout);armTimeout=setTimeout(()=>{
   if(page==='arena'){leaveArena(false);notice('RELOAD TO RETRY')}
 },45000)
}
function leaveArena(victory){
 clearTimeout(armTimeout);clearTimeout(readyTimer)
 frame.hidden=true;frame.removeAttribute('src');frame.blur()
 $('loading').hidden=true
 if(victory){prizeEquip={};reward(0)}else home()
}
window.addEventListener('message',e=>{
 if(page!=='arena'||e.source!==frame.contentWindow||e.data?.game!=='incursion765'||(location.protocol!=='file:'&&e.origin!==location.origin))return
 switch(e.data.step){
  case 'ready':clearTimeout(armTimeout);$('loading').hidden=true;break
  case 'exit':if(!unlocking)leaveArena(false);break
  case 'prepare':{
   unlocking=true
   const im=new Image();im.src='../media/r0-in.webp'
   video.preload='auto';video.src='../media/r0.mp4';video.load()
   break
  }
  case 'victory':if(unlocking)leaveArena(true);break
 }
})
function wheel(){
 origin='home';show('wheel','wheel'+state.skin,null,null)
 if(state.skin&&state.gear.emote===8){
   const icon=add(ui,'div','mask')
   pos(icon,47.85,33.2,4.35,6.8);crop(icon,'r0',71.25,75.3,4.59,8.9)
   icon.style.borderRadius='.54cqw'
   const label=add(ui,'div','tag','Stormbreaker Block')
   pos(label,42.7,29.4,14.6,3.1)
   label.style.cssText+=';background:#08132cdb;text-align:center;border-radius:.5cqw;line-height:3.1cqh'
 }
 hit('Close',90,88,10,12,home)
 hit('Play emote',43,29,14,27,dance)
 hit('View collection',34,84,32,16,()=>collection('wheel'))
 hit('Previous emotes',3,37,10,17,()=>collection('wheel'))
 hit('Next emotes',87,37,10,17,()=>collection('wheel'))
 hit('Jam tracks',47.5,0,14,9,()=>notice('NO JAM TRACKS'))
}
function dance(){
 show('dance','dance'+state.skin,home);topBar()
 hit('Stop emote',70,89,13,10,home);hit('Emote',83,89,8.4,10,wheel)
 hit('Stop',27,10,47,75,home);hit('Back',92,89,8,11,home)
}
function collection(from){
 origin=from
 if(!state.skin){
  show('collection','collection1',null,null,true)
  const shade=add(ui,'div','plate')
  shade.style.backgroundImage='linear-gradient(#2a2a2bb0,#2a2a2bb0),url(m/home0.jpg)'
  shade.style.clipPath='polygon(0 0,39% 0,39% 7%,50.5% 7%,50.5% 39%,62% 39%,62% 100%,0 100%)'
  shade.style.maskImage='radial-gradient(ellipse 12% 40% at 50% 51%,black 72%,transparent 100%)'
  shade.style.webkitMaskImage=shade.style.maskImage
  if(!state.owned){
    const middle=add(ui,'div','plate')
    middle.style.backgroundImage=shade.style.backgroundImage
    middle.style.clipPath='inset(13.8% 38.4% 75.8% 56.1%)'
    const final=add(ui,'div','mask')
    pos(final,56.28,14.35,5.1,9.65)
    crop(final,'collection1',61.72,14.35,5.1,9.65)
    const blank=add(ui,'div','plate')
    blank.style.backgroundImage=shade.style.backgroundImage
    blank.style.clipPath='inset(13.8% 33% 75.8% 61.61%)'
    const count=add(ui,'div','tag','Emotes (2)');pos(count,50.65,12.12,6.2,2.14)
    count.style.cssText+=';background:#545052;font:1.03cqw Arial'
  }
 }else show('collection','collection'+state.skin)
 const exit=()=>from==='locker'?locker():home()
 hit('View emote wheel',37,0,26,6,()=>from==='locker'?locker():wheel())
 hit('Close',89,89,11,11,exit)
 const playEmote=()=>{
  if(from==='locker'){state.gear.emote=state.skin?8:0;save();locker();notice('EMOTE EQUIPPED');return}
  dance()
 }
 hit('Jump',state.owned?61.6:56.1,14,5.4,10.5,()=>!state.skin?playEmote():notice('JUMP  •  GILDED CHARLOTTE-SENSEI'))
 if(state.owned)hit('Stormbreaker Block',56.1,14,5.5,10.5,()=>{
   if(from==='locker'){state.gear.emote=8;save();locker();notice('EMOTE EQUIPPED')}
  else if(state.skin)dance()
   else preview(8,()=>collection(from))
 })
 hit('Captain X Revealed',50.4,14,5.7,10.5,()=>notice('CAPTAIN X REVEALED'))
 hit('Spray 1',50.3,27,5.8,10.5,()=>spray(0,exit))
 hit('Spray 2',56.1,27,5.6,10.5,()=>spray(1,exit))
 const actions=[['JUMP',()=>state.skin?notice('JUMP  •  GILDED CHARLOTTE-SENSEI'):playEmote()]]
 if(state.owned)actions.push(['STORMBREAKER BLOCK',()=>state.skin?playEmote():preview(8,()=>collection(from))])
 const sprays=[['SPRAY 1',()=>spray(0,exit)],['SPRAY 2',()=>spray(1,exit)]]
 hit('Search emotes',50,6.4,12.6,5.5,()=>choose('EMOTES',[...actions,...sprays],true))
 hit('Favorite emotes',62.6,6.4,3.6,5.5,()=>choose('EQUIPPED',[[state.skin?'STORMBREAKER BLOCK':'JUMP',playEmote]]))
 hit('Sort emotes',68,6.4,10.6,5.5,()=>choose('EMOTES • A–Z',[...actions,...sprays].sort((a,b)=>a[0].localeCompare(b[0]))))
 hit('Filter emotes',78.8,6.4,5.4,5.5,()=>choose('CATEGORIES',[['EMOTES',()=>choose('EMOTES',actions)],['SPRAYS',()=>choose('SPRAYS',sprays)]]))
}
function spray(i,exit){
 exit()
 const el=add(ui,'div','plate');pos(el,31,56,10,18)
 crop(el,'collection1',50.8+5.6*i,27.8,4.92,9.11)
 el.animate([{opacity:0,transform:'scale(.5)'},{opacity:1,offset:.13,transform:'scale(1)'},{opacity:1,offset:.8},{opacity:0}],{duration:2400}).onfinish=()=>el.remove()
}
const groups=['skin','skin','back','skin','skin','back','pick','pick','emote']
const actor=[2,2,null,1,1]
function fit(item,where){
 if(groups[item]==='skin')where.skin=actor[item]
 else where[groups[item]]=item
}
function equipped(item,source){
 return groups[item]==='skin'?source.skin===actor[item]:source[groups[item]]===item
}
function equipLabel(txt='EQUIPPED'){
 const el=add(ui,'div','equipCheck',txt);pos(el,3.17,88.26,8.08,5.73);return el
}
function reward(item){
 choice=item
 show('reward','r'+item,null,item===8?1.15:Math.min(2.2,[1,1,1,1.5,.6,1.5,1.3,1.4,1][item]))
 prizes.forEach((name,i)=>hit(name,23.32+i*5.94,73.1,5.93,12.7,()=>reward(i)))
 hit('Replay item animation',31,7,35,65,()=>reward(item))
 const already=equipped(item,prizeEquip)
 if(already)equipLabel()
 hit('Equip',2,87,9.6,9,()=>{
   if(!equipped(item,prizeEquip)){fit(item,prizeEquip);equipLabel()}
 })
 hit('Claim all',11.8,87,13.1,9,claim)
}
function claim(){
 if(page!=='reward')return
 state.owned=true
 const {skin,...gear}=prizeEquip
 if(skin!==undefined)state.skin=skin
 Object.assign(state.gear,gear);save()
 if(choice===8){
  show('collected','claim',locker)
  later(locker,2150)
 }else{
  const keep=video.currentTime
  change('collected')
  mask('claim',0,86.6,100,13.4)
  if(keep<.45||video.readyState<2)video.style.opacity=0
  else video.play().catch(()=>{})
  later(locker,1210)
 }
}
function choose(title,options,field){
 if(menuBack)menuBack()
 const layer=add(ui,'div','menu'),panel=add(layer,'div','sheet')
 const close=()=>{layer.remove();menuBack=null}
 menuBack=close;layer.onclick=e=>{if(e.target===layer)close()}
 add(panel,'h2','',title)
 let input
 if(field){
  input=add(panel,'input');input.placeholder='Search';input.type='search';input.setAttribute('aria-label','Search '+title)
  input.oninput=()=>{for(let btn of panel.querySelectorAll('.option'))btn.hidden=!btn.textContent.toLowerCase().includes(input.value.toLowerCase())}
  input.focus()
 }
 for(const [name,fn,pressed]of options){
  const item=add(panel,'button','option',name)
  if(pressed!==undefined)item.setAttribute('aria-pressed',String(pressed))
  item.onclick=()=>{close();fn()}
 }
 add(panel,'button','close','BACK').onclick=close
}
function showGear(slot,items){
 if(!state.owned){notice('DEFEAT DOOM TO UNLOCK');return}
 choose(slot,items.map(i=>[prizes[i].toUpperCase(),()=>preview(i,locker),equipped(i,state.gear)]))
}
function preview(i,back){
 backTo=back
 show('preview','r'+i,null,1.5)
 mask('claim',0,86,100,14).style.clipPath='inset(86% 73% 0 0)'
 const bottom=add(ui,'div','mask')
 pos(bottom,27,86,46,14)
 crop(bottom,'r0',27,86,46,14)
 const b=hit('Equip item',3.2,88.25,8,5.7,()=>{
   if(groups[i]==='skin')state.skin=actor[i]
   else fit(i,state.gear)
   save();locker()
 })
 b.textContent=equipped(i,{...state.gear,skin:state.skin})?'EQUIPPED':'EQUIP'
 b.classList.add('equipCheck')
 const exit=hit('Back',12.5,88.25,11,5.7,back)
 exit.classList.add('equipCheck');exit.textContent='BACK'
 hit('Replay preview',30,7,35,65,()=>preview(i,back))
 prizes.forEach((name,k)=>hit(name,23.32+k*5.94,73.1,5.93,12.7,()=>preview(k,back)))
}
function locker(){
 show('locker','locker'+state.skin,null,state.skin===0?.7:null);topBar()
 const open=()=>grid(state.skin)
 hit('Character',1.5,10,15.5,5.5,open)
 hit('Outfit',20,20,6.9,10,open)
 hit('Character preview',65,14,23,64,open)
 hit('Back bling',27,20,6,10,()=>showGear('BACK BLING',[2,5]))
 hit('Pickaxe',33.2,20,6.7,10,()=>showGear('PICKAXE',[6,7]))
 hit('Emotes',1.5,15.6,15.5,5.4,()=>collection('locker'))
 hit('Emote slots',20,41,23,43,()=>collection('locker'))
 hit('Character emote',33.15,30.4,6,8.8,()=>collection('locker'))
 hit('Lobby',1.6,31.6,15.8,6.1,home)
 hit('Save loadout',55.5,89,13.3,6.5,saveLoadout)
 hit('View all loadouts',69,89,16.5,6.5,loadouts)
 hit('More',43.1,12,4.8,7,()=>choose('CHARACTER',[['SAVE LOADOUT',saveLoadout],['VIEW ALL LOADOUTS',loadouts],['RESET LOADOUT',()=>{state.skin=0;state.gear={};save();locker()}]]))
 hit('Clear badges',1.6,48.3,16.9,5.2,()=>{state.cleared=true;save();locker()})
 if((state.cleared||!state.owned)&&!(state.skin===0&&true)){
   for(const [x,y,w,h] of [[24.2,21,1.97,2.8],[15.1,10.55,1.3,2.2],[15.1,15.9,1.3,2.2],[15,27,1.3,2.2],[31,21,1.3,2.2],[37.25,21,1.3,2.2],[43.53,21,1.3,2.2]]){
    const patch=add(ui,'div','mask');pos(patch,x,y,w,h)
    crop(patch,'locker'+state.skin,x-2.1,y,w,h);patch.style.borderRadius='50%'
   }
 }
 for(const [g,x,y] of [['back',27.13,21.04],['pick',33.45,21.04],['emote',33.45,30.55]]){
  if(state.gear[g]===undefined)continue
  const icon=add(ui,'div','tile mask');pos(icon,x,y,5.36,8.2)
  crop(icon,'r0',23.6+5.93*state.gear[g],74.9,5.31,9.81)
 }
}
function saveLoadout(){
 const snapshot={skin:state.skin,gear:{...state.gear}}
 state.saved=state.saved.filter(l=>l.skin!==state.skin)
 state.saved.unshift(snapshot);save();notice('LOADOUT SAVED')
}
function loadouts(){
 choose('MY LOCKER LOADOUTS',state.saved.length?state.saved.map(l=>[profiles[l.skin],()=>{state.skin=l.skin;state.gear={...l.gear};save();locker()},state.skin===l.skin]):[['SAVE LOADOUT',saveLoadout]])
}
const slotXY=[[72.29,45.22],[72.29,23.84],[77.85,23.84]]
const available=()=>state.owned?[0,1,2]:[0]
function grid(id,wear=false){
 if(!state.owned&&id!==0){notice('DEFEAT DOOM TO UNLOCK');return}
 focusSkin=id
 const n=wear&&id?'wear'+id:'grid'+id
 show('outfits',n,null,wear?null:id===0?.93:1.95)
 // Match the highlighted outfit to the saved selection on each locker background.
 
 if(id===0&&profiles[0]==='MONIKA'){
  mask('wear1',60,22.24,36.5,34.8).style.maskImage='linear-gradient(black 53%,transparent 57%)'
  mask('wear1',60,19.9,10,2.4)
 }
 for(let i=0;i<3;i++){
  const [x,y]=slotXY[i]
  const source=i===state.skin?(i?'wear'+i:'grid0'):(i===1?'wear2':'wear1')
  mask(source,x-.36,y-.64,5.6,10.42)
  if(i&&!state.owned){
   const icon=add(ui,'div','mask');pos(icon,x,y,4.87,9.15);crop(icon,'grid0base',x,y,4.87,9.15)
   icon.style.cssText+=';filter:brightness(.42) saturate(.4);border-radius:.7cqw'
  }
  const btn=hit(profiles[i],x-.21,y-.35,5.29,9.9,()=>grid(i))
  if(i===focusSkin&&i!==state.skin&&!wear){
   if(i!==0)mask('grid'+id,x-.48,y-.86,5.87,10.93)
   else btn.style.boxShadow='0 0 0 .2cqw white'
  }
  if(state.fav.includes(i)){const star=add(ui,'div','tag','♥');pos(star,x+.2,y+.2,2,2)}
 }
 const equip=()=>{
  if(state.skin===id||!id){state.skin=id;save();locker();return}
  state.skin=id;save();grid(id,true)
  later(locker,1220)
 }
 hit('Equip outfit',62.4,91.5,7.7,7.7,equip)
 hit('Back',85.7,91,7.7,8,locker)
 hit('Character animation',7,12,30,64,()=>grid(id))
 hit('Outfit tab',63,7.8,8,7.6,()=>grid(state.skin))
 hit('Back bling',71.1,7.8,10,7.6,()=>showGear('BACK BLING',[2,5]))
 hit('Pickaxe',81.2,7.8,9.2,7.6,()=>showGear('PICKAXE',[6,7]))
 hit('Previous category',60.5,8,2.8,8,()=>showGear('PICKAXE',[6,7]))
 hit('Next category',91.2,8,4.6,8,()=>showGear('BACK BLING',[2,5]))
 hit('Random outfit',66.8,23,5.1,10,()=>grid(state.owned?(focusSkin+1+Math.floor(Math.random()*2))%3:0))
 hit('Loadouts',61,23,5.3,10,loadouts)
 const list=(title,items,field=false)=>choose(title,items.map(i=>[profiles[i],()=>grid(i),i===state.skin]),field)
 hit('Search',60.8,16.1,12.4,4.7,()=>list('OUTFIT',available(),true))
 hit('Favorites',73.5,16.1,3.1,4.7,()=>state.fav.length?list('FAVORITES',state.fav):notice('NO FAVORITES'))
 hit('Sort',77,15,12.4,6,()=>list('OUTFIT • A–Z',available().sort((a,b)=>profiles[a].localeCompare(profiles[b]))))
 hit('Filter',89.6,15,5.7,6,()=>list('OUTFIT',available()))
 hit('Options',76.1,91.5,9.4,7.7,()=>choose(profiles[id],[
 [state.fav.includes(id)?'REMOVE FAVORITE':'ADD FAVORITE',()=>{state.fav=state.fav.includes(id)?state.fav.filter(x=>x!==id):[...state.fav,id];save();grid(id)}],
 ['EQUIP',equip],['VIEW ALL LOADOUTS',loadouts]]))
 hit('Edit',70.6,91,5.2,8,()=>id?preview(id===1?4:1,()=>grid(id)):notice('GILDED CHARLOTTE-SENSEI'))
}
function back(){
 if(menuBack){menuBack();return}
 if(page==='outfits')locker()
 else if(page==='preview')backTo()
 else if(page==='collection')origin==='locker'?locker():wheel()
 else if(['locker','dance','wheel'].includes(page))home()
}
addEventListener('keydown',e=>{
 if(e.key==='Escape')back()
 if(e.target.tagName==='INPUT'||menuBack)return
 if(page==='home'&&e.code==='KeyB')wheel()
 if(page==='home'&&e.code==='KeyL')locker()
 if(page==='reward'&&['ArrowLeft','ArrowRight'].includes(e.key))reward((choice+(e.key==='ArrowLeft'?8:1))%9)
})
let startY=0
addEventListener('pointerdown',e=>startY=e.clientY)
addEventListener('pointerup',e=>{
 const dy=e.clientY-startY
 if(Math.abs(dy)<box.clientHeight*.13||menuBack)return
 if(page==='wheel'&&dy<0)collection('wheel')
 else if(page==='collection'&&dy>0)origin==='locker'?locker():wheel()
})
home()

