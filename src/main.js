import './style.css'
import {stage} from './stage.js'
import {intro,saveId,legacySaveId,greetings,letter,townName,title} from './gift.js'
import * as audio from './audio.js'
import winter from './sounds/winter.mp3?inline'
import rails from './sounds/rails.mp3?inline'
import whistle from './sounds/whistle.mp3?inline'
audio.configure({winter,rails,whistle})

const $=id=>document.getElementById(id)
const icons={
  book:'<path d="M12 6Q6 2 2 5v15q4-3 10 0 6-3 10 0V5q-4-3-10 1v14"/><path d="M5 9l4 1m-4 3 4 1m7-5 3-1m-3 5 3-1"/>',
  sun:'<circle cx="12" cy="12" r="4.75"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
  dusk:'<path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 3v4M3 7l2.5 2.5M21 7l-2.5 2.5M2 13h1m18 0h1"/>',
  night:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12ZM17 2v6m-3-3h6"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM17 10l5 5m0-5-5 5"/>',
  gift:'<path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9Q4 9 5 4Q9 0 12 9Q15 0 19 4Q20 9 12 9Z"/>',
  ball:'<circle cx="12" cy="12" r="9.3"/><path d="M3.5 8Q10 15 21 15M9 6l-2 1"/>',
  letter:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
import {blank,restore,owned,drawGift,effects,complete,unlocked,festive,catalog,hiddenId} from './collection.js'
import {loadProgress,saveProgress} from './storage.js'

const paper=$('paper')
const progress = loadProgress(saveId) ?? (legacySaveId && loadProgress(legacySaveId))
let save=restore(progress),busy=false,bubbleTimer,infoTimer,letterTimer,celebrating=false
function persist(){
  saveProgress(saveId,save)
}
function info(s){
  $('info').textContent=s
  $('info').hidden=false
  clearTimeout(infoTimer)
  infoTimer=setTimeout(()=>$('info').hidden=true,2000)
}
function hideBubble(){
  clearInterval(bubbleTimer)
  $('bubble').hidden=true
}
function bubble(obj) {
  hideBubble()
  const b=$('bubble')
  b.textContent=obj.say
  b.hidden=false
  const start=performance.now()
  function move(){
    const [x,y]=world.project(obj)
    b.style.left=x+'px';b.style.top=y+'px'
    if(performance.now()-start>2400)hideBubble()
  }
  move()
  bubbleTimer=setInterval(move,30)
}
function button(id,k,label){
  $(id).innerHTML=icon(k)
  $(id).title=label
  $(id).setAttribute('aria-label',label)
}
const modes=['白天晴雪','暖黄傍晚','极光雪夜']
function sync(){
  $('light').hidden=!save.opened||!unlocked(save)&&!festive(save)
  world.effects(effects.map((_,i)=>i<unlocked(save)&&!save.off.includes(i)))
  $('camera').hidden=!save.opened||busy
}
function lights(mode,shouldPersist=true){
  save.mode=mode
  document.body.dataset.mode=mode
  button('light',['sun','dusk','night'][mode],'小镇光影与特效')
  world.lighting(mode)
  if(shouldPersist)persist()
}
function refresh(working=false){
  busy=working
  document.body.dataset.busy=busy
  document.body.dataset.phase=save.opened?'town':busy?'opening':'closed'
  $('action').disabled=$('book').disabled=$('light').disabled=busy
  $('subtitle').textContent=save.opened?townName:intro
  const finished=complete(save)
  $('action').innerHTML=!save.opened?icon('gift')+'拆开礼物':celebrating?icon('letter')+'读圣诞信':
    finished?icon('book')+'翻看图鉴':icon('ball')+'扭一颗'
  $('tip').textContent=!save.opened?'轻触礼盒，开启你的圣诞小镇':celebrating?'极光许愿球 · 烟花庆典':
    finished?'礼物已经全部送达':matchMedia('(pointer:coarse)').matches?'单指旋转 · 双指移动和缩放':'拖动摆件 · 拖空地旋转'
  button('sound',save.sound?'sound':'mute',save.sound?'关闭声音':'打开声音')
  sync()
}
function modal(html,exit){
  hideBubble()
  paper.innerHTML='<button class="close" aria-label="关闭">'+icon('close')+'</button>'+html
  paper.querySelector('.close').onclick=exit
  paper.oncancel=e=>{e.preventDefault();exit()}
  paper.onclick=e=>{
    if(e.target!==paper)return
    const b=paper.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)exit()
  }
  if(!paper.open)paper.showModal()
  paper.scrollTop=0
}
function dismiss(){
  paper.close()
  refresh()
}
function controls(){
  const lighting=modes.map((label,i)=>i===2&&!festive(save)?'':
    '<button class="switch" aria-pressed="'+(save.mode===i)+'" data-mode-id="'+i+'">'+icon(['sun','dusk','night'][i])+label+'</button>').join('')
  const options=effects.map((f,i)=>'<button class="switch" '+(unlocked(save)>i?'aria-pressed="'+!save.off.includes(i)+'"':'disabled')+' data-effect="'+i+'">'+f.name+
    '<span>'+(unlocked(save)<=i?'尚未解锁':save.off.includes(i)?'关':'开')+'</span></button>').join('')
  modal('<h2 id="panelTitle">小镇光影</h2><section class="palettes">'+lighting+'</section><section class="settings">'+options+
    '</section><button class="primary" id="done">回到小镇</button>',dismiss)
  for(const el of paper.querySelectorAll('[data-mode-id]'))el.onclick=()=>{lights(+el.dataset.modeId);controls()}
  for(const el of paper.querySelectorAll('[data-effect]'))el.onclick=()=>{
    const index=+el.dataset.effect
    if(save.off.includes(index))save.off=save.off.filter(i=>i!==index)
    else save.off.push(index)
    persist();sync();controls()
  }
  $('done').onclick=dismiss
}
function album(){
  const types=owned(save)
  const cells=types.map(id=>'<button class="cell" data-id="'+id+'"><img src="'+world.makePortrait(id)+'" alt="">'+esc(catalog.get(id).name)+'</button>').join('')
  const replay=festive(save)?'<div class="replay"><button id="again" class="link">重看庆典</button><button id="read" class="link">读圣诞信</button></div>':''
  modal('<h2 id="panelTitle">盲盒图鉴</h2>'+replay+
    (cells?'<div class="grid">'+cells+'</div>':'<p>去入口扭一颗，看看谁会来做客吧。</p>')+
    (save.opened?'<button id="reset" class="link">重新包装礼盒</button>':'<button id="back" class="link">返回礼盒</button>'),dismiss)
  paper.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>note(el.dataset.id))
  if($('reset'))$('reset').onclick=confirmReset
  if($('back'))$('back').onclick=dismiss
  if($('read'))$('read').onclick=read
  if($('again'))$('again').onclick=()=>{dismiss();audio.enable(save.sound);finale()}
}
function confirmReset(){
  modal('<h2 id="panelTitle">重新包装礼盒？</h2><p>本次收集进度会清空，回到拆礼物的那一刻。所有纸条都可以再次收集。</p><button class="primary" id="yes">确定重玩</button><br><button class="link" id="no">再逛逛</button>',album)
  $('no').onclick=album
  $('yes').onclick=()=>{
    save=blank(save.sound)
    audio.stopSong();persist();location.reload()
  }
}
function deliver(item){
  audio.enable(save.sound)
  paper.close()
  const before=unlocked({...save,items:save.items.filter(o=>o!==item)})
  const ok=world.land(item,true)
  save.pending=null
  persist()
  refresh()
  if(item.id===hiddenId&&!save.celebrated)finale()
  else if(!ok)info('请从图鉴取出这份礼物')
  else if(complete(save))info('所有礼物都到齐啦！')
  else if(unlocked(save)>before)info('已点亮「'+effects[before].name+'」')
  else if(item.id==='train')info('小火车出发啦！轻点车头可暂停')
}
function note(id,fresh){
  const {name,heading,text}=catalog.get(id)
  const item=fresh||save.items.find(o=>o.id===id)
  const close=()=>fresh?deliver(item):album()
  const label=id===hiddenId?'隐藏款':fresh?'遇见了':'来自'
  const extra=fresh?'':'<br><button class="link" id="store">'+(item.stored?'摆回小镇':'收进图鉴')+'</button>'
  modal('<small>'+label+' · '+esc(name)+'</small><img class="preview" alt="'+esc(name)+'" src="'+world.makePortrait(id)+'"><h2 id="panelTitle">'+esc(heading)+'</h2><p>'+esc(text)+'</p><button class="primary" id="accept">'+
    (fresh?'收下礼物':'回到图鉴')+'</button>'+extra,close)
  $('accept').onclick=close
  if($('store'))$('store').onclick=()=>{
    audio.enable(save.sound)
    if(item.stored)world.land(item,true)
    else {world.remove(item);item.stored=true;audio.pop('paper')}
    persist()
    dismiss()
    info(item.stored?'已收进图鉴':'已回到小镇')
  }
}
function read(){
  clearTimeout(letterTimer)
  celebrating=false
  modal('<div class="letter"><div class="script">'+esc(title)+'</div><h2 id="panelTitle">'+esc(greetings.letterTitle)+'</h2>'+letter.map(t=>'<p>'+esc(t)+'</p>').join('')+'<p class="sign">'+esc(greetings.signature)+'</p></div><button class="link" id="return">回到小镇</button>',dismiss)
  $('return').onclick=dismiss
}
function finale(){
  save.celebrated=true
  celebrating=true
  lights(2)
  world.showParty()
  audio.celebrate()
  refresh()
  info(greetings.celebration)
  clearTimeout(letterTimer)
  letterTimer=setTimeout(()=>{
    celebrating=false
    if(!paper.open&&!busy)read()
    else refresh(busy)
  },15500)
}
function act(){
  if(busy||paper.open)return
  audio.enable(save.sound)
  hideBubble()
  if(!save.opened){
    refresh(true)
    world.open(()=>{save.opened=true;persist();refresh()})
  }else if(celebrating)read()
  else if(complete(save))album()
  else {
    refresh(true)
    const id=drawGift(save)
    const item={id}
    save.pending=save.items.push(item)-1
    persist()
    world.draw(id,()=>{note(id,item);audio.pop('reveal')})
  }
}
function select(obj){
  if(busy||paper.open)return
  if(obj.id==='box'||obj.id==='machine'){act();return}
  audio.enable(save.sound)
  world.poke(obj);bubble(obj)
}
document.title=townName+' · '+title
document.querySelector('h1').textContent=title
document.querySelector('[data-icon]').innerHTML=icon('book')
let world
try{
  world=stage(select,kind=>{
    hideBubble();persist();audio.enable(save.sound);audio.pop(kind)
  },info,audio.pop,audio.trainPosition)
  window.addEventListener('pointerup',e=>{if(save.sound&&!e.target.closest('#sound'))audio.enable(true)},{capture:true})
  document.addEventListener('visibilitychange',()=>audio.visibility(save.sound))
  lights(save.mode,false)
  if(save.opened){
    world.open(()=>{},true)
    save.items.forEach((item,i)=>{if(!item.stored&&i!==save.pending)world.land(item)})
    persist()
  }
  $('action').onclick=act
  $('book').onclick=album
  $('light').onclick=controls
  $('closer').onclick=()=>world.zoomBy(1.32)
  $('farther').onclick=()=>world.zoomBy(1/1.32)
  $('recenter').onclick=()=>world.resetView()
  $('sound').onclick=()=>{
    save.sound=!save.sound
    audio.enable(save.sound)
    audio.pop();refresh(busy);persist()
  }
  refresh()
  if(save.pending!=null){
    const item=save.items[save.pending]
    refresh(true);note(item.id,item)
  }
}catch(error){
  $('action').textContent='重新加载'
  $('action').disabled=false
  $('action').onclick=()=>location.reload()
  $('tip').textContent='请使用支持 WebGL 2 的浏览器打开'
  console.error(error)
}
