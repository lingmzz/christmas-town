import './style.css'
import {stage} from './stage.js'
import {intro,saveId,legacySaveId,greetings,letter,townName,title,gateLabel,friend,gifts,presetId,getDefaultGift} from './gift.js'
import {presetList,buildPreset,savePreviewConfig,clearPreviewConfig,hasPreviewConfig,encodeShareUrl,canExportSingleHtml,exportStandaloneHtml} from './custom.js'
import {getTimeMode} from './winter.js'
import {blank,restore,owned,drawGift,effects,complete,unlocked,festive,catalog,hiddenId} from './collection.js'
import {loadProgress,saveProgress} from './storage.js'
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
  camera:'<path d="M4 8h3l1.6-2.5h6.8L17 8h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13.5" r="3.5"/>',
  train:'<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 17l-2 3m10-3 2 3M8.5 14h.01M15.5 14h.01"/>',
  play:'<polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const escAttr=s=>esc(s).replaceAll('"','&quot;')
const modes=['白天晴雪','暖黄傍晚','极光雪夜'], supportsClosedBy='closedBy' in HTMLDialogElement.prototype

const paper=$('paper')
let save=restore(loadProgress(saveId)??(legacySaveId&&loadProgress(legacySaveId)))
let busy=false, infoTimer, letterTimer, celebrating=false, following=null, outsideDown=false, onModalExit=null, world

const persist=()=>saveProgress(saveId,save)
const todayText=()=>{const d=new Date();return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`}
const info=s=>{const el=$('info');el.textContent=s;el.hidden=false;clearTimeout(infoTimer);infoTimer=setTimeout(()=>{el.hidden=true},2400)}
const hideBubble=()=>world?.setBubble(null,$('bubble'))
const bubble=obj=>{const el=$('bubble');el.textContent=obj.say;el.hidden=false;world.setBubble(obj,el,2400)}
const setBtn=(id,k,label)=>{const el=$(id);el.innerHTML=icon(k);el.title=label;el.setAttribute('aria-label',label)}
const downloadBlob=(blob,name)=>{const a=document.createElement('a'), url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function reloadClean(){
  const url=new URL(location.href);url.searchParams.delete('edit');if(/^#gift=/.test(url.hash))url.hash=''
  url.toString()===location.href?location.reload():(location.href=url.toString())
}
function sync(){
  $('light').hidden=!save.opened;$('photo').hidden=$('camera').hidden=!save.opened||busy
  world.effects(effects.map((_,i)=>i<unlocked(save)&&!save.off.includes(i)))
  const ride=$('ride'), show=save.opened&&!busy&&world?.hasTrain();ride.hidden=!show
  if(show){const on=following?.id==='train';ride.classList.toggle('active',on);ride.innerHTML=icon('train')+(on?'下车':'坐火车');ride.setAttribute('aria-label',on?'离开小火车视角':'坐上小火车兜风')}
}
function lights(mode,shouldPersist=true){save.mode=mode;document.body.dataset.mode=mode;setBtn('light',['sun','dusk','night'][mode],'小镇光影与音乐');world.lighting(mode);if(shouldPersist)persist()}
function refresh(working=false){
  busy=working;document.body.dataset.busy=busy;document.body.dataset.phase=save.opened?'town':busy?'opening':'closed'
  $('action').disabled=$('book').disabled=$('light').disabled=$('photo').disabled=busy
  $('subtitle').textContent=save.opened?townName:intro
  const fin=complete(save), coarse=matchMedia('(pointer:coarse)').matches
  $('action').innerHTML=!save.opened?icon('gift')+'拆开礼物':celebrating?icon('letter')+'读圣诞信':fin?icon('book')+'翻看图鉴':icon('ball')+'扭一颗'
  $('tip').textContent=!save.opened?'轻触礼盒，开启你的圣诞小镇':celebrating?'极光许愿球 · 烟花庆典':
    following?'正在兜风漫游 · 拖动画面或点「下车」恢复全景':
    save.mode===2?(coarse?'轻点夜空放烟花 · 拖动摆件 · 长按转向':'轻点夜空放烟花 · 拖动摆件 · 右键/长按转向'):
    fin?'所有礼物都到齐啦 · 可自由布置或拍明信片':coarse?'拖动摆件 · 长按转向 · 单指旋转':'拖动摆件 · 右键/长按转向 · 拖空地旋转'
  setBtn('sound',save.sound?'sound':'mute',save.sound?'关闭声音':'打开声音');setBtn('photo','camera','拍张拍立得明信片');sync()
}

// 统一弹窗：原生 closedby="any"/"closerequest"（含 Safari 坐标回退）+ 事件委托
const isOutside=e=>{const b=paper.getBoundingClientRect();return e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom}
function modal(html,exit,{wide=false,guardBackdrop=false,onClick}={}){
  hideBubble();world?.setModalOpen(true);onModalExit=exit
  paper.classList.toggle('wide',wide);paper.setAttribute('closedby',guardBackdrop?'closerequest':'any')
  paper.innerHTML=`<button class="close" type="button" data-close aria-label="关闭">${icon('close')}</button>${html}`
  paper.oncancel=e=>{e.preventDefault();exit()}
  paper.onclick=e=>{if(e.target.closest('[data-close]')){exit();return}onClick?.(e)}
  if(!supportsClosedBy){
    paper.onpointerdown=e=>{outsideDown=!guardBackdrop&&e.target===paper&&isOutside(e)}
    paper.onpointerup=e=>{if(outsideDown&&e.target===paper&&isOutside(e))exit();outsideDown=false}
  }
  if(!paper.open)paper.showModal();paper.scrollTop=0
}
paper.addEventListener('close',()=>{if(onModalExit&&world){const fn=onModalExit;onModalExit=null;fn()}})
function dismiss(){onModalExit=null;if(paper.open)paper.close();world?.setModalOpen(false);refresh()}

function controls(){
  const playing=audio.isPlayingSong()
  modal(
    `<h2 id="panelTitle">光影与音乐</h2>
    <div class="section-label">天色时段（雪夜轻点天空可放烟花）</div><section class="palettes">${modes.map((l,i)=>`<button class="switch" type="button" aria-pressed="${save.mode===i}" data-mode="${i}">${icon(['sun','dusk','night'][i])}${l}</button>`).join('')}</section>
    <section class="settings">
      <button class="switch" type="button" data-act="auto" aria-pressed="${save.autoTime}">跟随现实时间自动换天色<span>${save.autoTime?'开':'关'}</span></button>
      <button class="switch" type="button" data-act="chime" aria-pressed="${save.chime}">小镇叮咚琴（点建筑奏五声旋律）<span>${save.chime?'开':'关'}</span></button>
    </section>
    <div class="section-label">八音盒曲目</div>
    <section class="song-bar">${audio.songs.map((s,i)=>`<button class="song-pill" type="button" aria-pressed="${save.song===i}" data-song="${i}">${esc(s.name)}</button>`).join('')}<button class="song-play" type="button" data-act="play">${icon(playing?'stop':'play')}${playing?'停止':'试听'}</button></section>
    <div class="section-label">氛围特效</div><section class="settings">${effects.map((f,i)=>`<button class="switch" type="button" ${unlocked(save)>i?`aria-pressed="${!save.off.includes(i)}"`:'disabled'} data-fx="${i}">${f.name}<span>${unlocked(save)<=i?'需再收集 '+f.need+' 件建筑/摆件':save.off.includes(i)?'关':'开'}</span></button>`).join('')}</section>
    <button class="primary" type="button" data-close>回到小镇</button>`,
    dismiss,{onClick:e=>{
      const b=e.target.closest('button');if(!b)return
      if(b.dataset.mode!=null){save.autoTime=false;lights(+b.dataset.mode)}
      else if(b.dataset.song!=null){save.song=+b.dataset.song;persist();if(audio.isPlayingSong()){audio.enable(save.sound);audio.celebrate(save.song)}}
      else if(b.dataset.fx!=null){const i=+b.dataset.fx;save.off=save.off.includes(i)?save.off.filter(x=>x!==i):[...save.off,i];persist();sync()}
      else if(b.dataset.act==='auto'){save.autoTime=!save.autoTime;if(save.autoTime)lights(getTimeMode(),false);persist()}
      else if(b.dataset.act==='chime'){save.chime=!save.chime;audio.setChimeMode(save.chime);persist();if(save.chime){audio.enable(save.sound);audio.pop('lamp',5)}}
      else if(b.dataset.act==='play'){audio.isPlayingSong()?audio.stopSong():((save.sound||(save.sound=true,persist())),audio.enable(true),audio.celebrate(save.song))}
      else return
      controls()
    }}
  )
}
function wishBox(){
  const cards=save.wishes.length?save.wishes.map((w,i)=>`<div class="wish-card"><div><div class="wish-text">${esc(w.text)}</div><div class="wish-date">✦ ${esc(w.date)}</div></div><button class="wish-del" type="button" data-del="${i}" aria-label="删除心愿">×</button></div>`).join(''):'<p class="empty-hint">邮筒里还没有纸条，写下第一个愿望放飞到天空吧。</p>'
  modal(
    `<small>星星邮筒 · 寄往明年今天</small><h2 id="panelTitle">写下你的小愿望</h2>
    <form class="wish-form" id="wishForm"><textarea id="wishInput" rows="3" maxlength="120" placeholder="比如：希望明年能去海边看一次日落，或者每天都睡够八小时…"></textarea><button class="primary" type="submit">投入邮筒，放飞天灯</button></form>
    <div class="section-label">已收藏的心愿（${save.wishes.length}）</div><div class="wish-list">${cards}</div><button class="link" type="button" data-close>回到小镇</button>`,
    dismiss,{guardBackdrop:true,onClick:e=>{const d=e.target.closest('[data-del]');if(d){save.wishes.splice(+d.dataset.del,1);persist();wishBox()}}}
  )
  $('wishForm').onsubmit=e=>{
    e.preventDefault();const text=$('wishInput').value.trim();if(!text){$('wishInput').focus();return}
    save.wishes.unshift({text,date:todayText()});if(save.wishes.length>50)save.wishes.length=50
    persist();audio.enable(save.sound);audio.pop('wish');dismiss();world.launchWishLantern(text);info('心愿已寄出，抬头看专属天灯 ✨')
  }
}
function postcardModal(initialCaption=greetings.celebration){
  const dateText=todayText();let photo=world.capturePhoto(), caption=initialCaption
  modal(
    `<small>冬日拍立得</small><h2 id="panelTitle">小镇明信片</h2><canvas class="postcard-img" id="cardPreview" aria-label="小镇明信片预览"></canvas>
    <div class="caption-row"><input id="cardCaption" maxlength="36" value="${escAttr(caption)}" placeholder="写一句明信片寄语…"></div>
    <div class="modal-actions"><button class="primary" type="button" data-act="save">保存明信片</button><button class="secondary" type="button" data-act="retake">重新抓拍</button></div>`,
    dismiss,{wide:true,guardBackdrop:true,onClick:e=>{
      const a=e.target.closest('[data-act]')?.dataset.act
      if(a==='retake'){audio.pop('shutter');photo=world.capturePhoto();redraw()}
      else if(a==='save'){
        const cv=$('cardPreview'), name=(townName||'圣诞小镇')+'-明信片.png'
        if(cv.toBlob)cv.toBlob(b=>b&&downloadBlob(b,name),'image/png')
        else{const l=document.createElement('a');l.href=cv.toDataURL('image/png');l.download=name;l.click()}
        info('明信片已保存，可以发给朋友啦！')
      }
    }}
  )
  const redraw=()=>world.renderPostcard($('cardPreview'),photo,{townName,title,caption,dateText});redraw()
  $('cardCaption').oninput=e=>{caption=e.target.value.trim();redraw()}
}
function toDraft(preset,rec,ov=null){
  const b=buildPreset(preset,rec)||getDefaultGift(rec), gm=ov?.gifts
  return {
    preset,recipient:rec,title:ov?.title||b.title,townName:ov?.townName||b.townName,gateLabel:ov?.gateLabel||b.gateLabel,intro:ov?.intro||b.intro,
    signature:ov?.signature||b.greetings.signature,letterTitle:ov?.letterTitle||b.greetings.letterTitle,celebration:ov?.celebration||b.greetings.celebration,
    letter:Array.isArray(ov?.letter)&&ov.letter.length?[...ov.letter]:[...b.letter],
    gifts:b.gifts.map(g=>{const o=Array.isArray(gm)?gm.find(x=>x?.id===g.id):gm?.[g.id];return o?{...g,heading:o.heading||g.heading,text:o.text||g.text,say:o.say||g.say}:{...g}})
  }
}
function customizerModal(){
  let activePreset=presetId||'christmas'
  let draft={preset:activePreset,recipient:friend,title,townName,gateLabel,intro,signature:greetings.signature,letterTitle:greetings.letterTitle,celebration:greetings.celebration,letter:[...letter],gifts:gifts.map(g=>({...g}))}
  const collect=()=>{
    const rec=$('cRecipient').value.trim(), b=buildPreset(activePreset,rec)||getDefaultGift(rec)
    const lines=$('cLetter').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean), gm={}
    paper.querySelectorAll('.gift-item').forEach(r=>{
      const idx=+r.dataset.gidx, it=draft.gifts[idx], def=b.gifts[idx]
      for(const k of ['heading','text','say'])it[k]=r.querySelector(`[data-gfield="${k}"]`).value.trim()||it[k]
      if(!def||it.heading!==def.heading||it.text!==def.text||it.say!==def.say)gm[it.id]={heading:it.heading,text:it.text,say:it.say}
    })
    return {preset:activePreset,recipient:rec,title:$('cTitle').value.trim()||b.title,townName:$('cTown').value.trim()||b.townName,gateLabel:$('cGate').value.trim()||b.gateLabel,intro:$('cIntro').value.trim()||b.intro,signature:$('cSign').value.trim()||b.greetings.signature,letterTitle:b.greetings.letterTitle,celebration:b.greetings.celebration,letter:lines.length?lines:b.letter,...(Object.keys(gm).length?{gifts:gm}:{})}
  }
  function renderEditor(){
    const single=canExportSingleHtml()
    modal(
      `<small>零代码礼盒工坊</small><h2 id="panelTitle">制作专属礼盒</h2><div class="customizer">
        <div class="field"><label>一键套用节日主题</label><div class="preset-row">${presetList.map(p=>`<button class="preset-btn" type="button" aria-pressed="${activePreset===p.id}" data-preset="${p.id}">${esc(p.label)}</button>`).join('')}</div></div>
        <div class="field-grid">
          <div class="field"><label for="cRecipient">收件人名字（留空则不署名）</label><input id="cRecipient" value="${escAttr(draft.recipient)}" placeholder="例如：小雪"></div>
          <div class="field"><label for="cTitle">顶部艺术标题</label><input id="cTitle" value="${escAttr(draft.title)}"></div>
          <div class="field"><label for="cTown">小镇名称</label><input id="cTown" value="${escAttr(draft.townName)}"></div>
          <div class="field"><label for="cGate">入口门牌字</label><input id="cGate" value="${escAttr(draft.gateLabel)}"></div>
          <div class="field"><label for="cIntro">拆盒前副标题</label><input id="cIntro" value="${escAttr(draft.intro)}"></div>
          <div class="field"><label for="cSign">信件署名</label><input id="cSign" value="${escAttr(draft.signature)}"></div>
        </div>
        <div class="field"><label for="cLetter">最后的信（每行一段）</label><textarea id="cLetter" rows="4">${esc(draft.letter.join('\n'))}</textarea></div>
        <details class="gift-editor"><summary>编辑全部 20 张礼物纸条与气泡 <span>展开 ▾</span></summary><div class="gift-rows">${draft.gifts.map((g,i)=>`<div class="gift-item" data-gidx="${i}"><div class="gift-item-head"><span>${esc(g.name)}</span><span>#${i+1}</span></div><input data-gfield="heading" value="${escAttr(g.heading)}" placeholder="纸条标题"><textarea data-gfield="text" rows="2" placeholder="纸条正文">${esc(g.text)}</textarea><input data-gfield="say" value="${escAttr(g.say)}" placeholder="点击气泡"></div>`).join('')}</div></details>
        <p class="custom-hint">${single?'离线单文件模式已就绪：点击下方按钮即可直接导出全新的独立 HTML 礼盒文件发给朋友！':'当前为网页预览模式：可立即应用预览、复制专属分享链接，或在构建后的离线单页 HTML 中直接导出独立礼盒文件。'}</p>
        <div class="modal-actions">${single?'<button class="primary" type="button" data-act="html">导出单文件 HTML</button><button class="secondary" type="button" data-act="preview">当前页预览</button>':'<button class="primary" type="button" data-act="preview">保存并立即预览</button><button class="secondary" type="button" data-act="share">复制分享链接</button>'}<button class="secondary" type="button" data-act="expJson">导出配置</button><button class="secondary" type="button" data-act="impJson">导入配置</button></div>
        ${hasPreviewConfig()?'<button class="link" type="button" data-act="clear">恢复默认文案</button>':''}
      </div>`,
      dismiss,{wide:true,guardBackdrop:true,onClick:async e=>{
        const b=e.target.closest('button');if(!b)return
        if(b.dataset.preset){activePreset=b.dataset.preset;draft=toDraft(activePreset,$('cRecipient').value.trim());renderEditor();return}
        const a=b.dataset.act
        if(a==='html'){const cfg=collect(), html=exportStandaloneHtml(cfg);html?(downloadBlob(new Blob([html],{type:'text/html;charset=utf-8'}),(cfg.townName||'我的专属小镇')+'.html'),info('专属离线 HTML 礼盒已导出！')):info('请在离线单页 HTML 中使用导出')}
        else if(a==='preview'){savePreviewConfig(collect())?reloadClean():info('当前浏览器禁用了本地存储，请尝试直接导出或复制分享链接')}
        else if(a==='share'){const link=encodeShareUrl(collect());try{await navigator.clipboard.writeText(link);info('专属分享链接已复制！')}catch{prompt('请复制下方专属礼盒链接：',link)}}
        else if(a==='expJson'){const cfg=collect();downloadBlob(new Blob([JSON.stringify(cfg,null,2)],{type:'application/json;charset=utf-8'}),(cfg.townName||'礼盒配置')+'.json');info('配置文件已导出')}
        else if(a==='impJson'){
          const inp=Object.assign(document.createElement('input'),{type:'file',accept:'.json,application/json'})
          inp.onchange=async()=>{const f=inp.files?.[0];if(!f)return;try{const p=JSON.parse(await f.text());activePreset=presetList.some(item=>item.id===p.preset)?p.preset:'christmas';draft=toDraft(activePreset,String(p.recipient||'').trim(),p);renderEditor();info('已导入礼盒配置')}catch{info('配置文件格式有误')}}
          inp.click()
        }else if(a==='clear'){clearPreviewConfig();reloadClean()}
      }}
    )
  }
  renderEditor()
}
function album(){
  const cells=owned(save).map(id=>{const c=world.getPortrait(id);return `<button class="cell" type="button" data-id="${id}"><img ${c?`src="${c}"`:`data-portrait="${id}"`} alt="">${esc(catalog.get(id).name)}</button>`}).join('')
  modal(
    `<h2 id="panelTitle">盲盒图鉴</h2>${festive(save)?'<div class="replay"><button data-act="again" type="button" class="link">重看庆典</button><button data-act="read" type="button" class="link">读圣诞信</button></div>':''}
    ${cells?`<div class="grid">${cells}</div>`:'<p>去入口扭一颗，看看谁会来做客吧。</p>'}
    <div class="album-footer"><button data-act="customize" type="button" class="link">制作专属礼盒</button>${hasPreviewConfig()?'<button data-act="exitPreview" type="button" class="link">恢复默认文案</button>':''}${save.opened?'<button data-act="reset" type="button" class="link">重新包装礼盒</button>':'<button data-close type="button" class="link">返回礼盒</button>'}</div>`,
    dismiss,{onClick:e=>{
      const b=e.target.closest('button');if(!b)return
      if(b.dataset.id)note(b.dataset.id)
      else if(b.dataset.act==='customize')customizerModal()
      else if(b.dataset.act==='exitPreview'){clearPreviewConfig();reloadClean()}
      else if(b.dataset.act==='reset')modal('<h2 id="panelTitle">重新包装礼盒？</h2><p>本次收集进度会清空，回到拆礼物的那一刻。所有纸条都可以再次收集。</p><button class="primary" type="button" data-act="yes">确定重玩</button><br><button class="link" type="button" data-close>再逛逛</button>',album,{onClick:ev=>{if(ev.target.closest('[data-act="yes"]')){save=blank(save.sound);audio.stopSong();persist();location.reload()}}})
      else if(b.dataset.act==='read')read()
      else if(b.dataset.act==='again'){dismiss();audio.enable(save.sound);finale()}
    }}
  )
  const imgs=[...paper.querySelectorAll('img[data-portrait]')]
  const fill=()=>{if(!paper.open||!imgs.length)return;for(let k=0;k<4&&imgs.length;k++){const i=imgs.shift();if(i.isConnected)i.src=world.makePortrait(i.dataset.portrait)}if(imgs.length)requestAnimationFrame(fill)}
  if(imgs.length)requestAnimationFrame(fill)
}
function deliver(item){
  audio.enable(save.sound);dismiss()
  const before=unlocked({...save,items:save.items.filter(o=>o!==item)}), ok=world.land(item,true)
  save.pending=null;persist();refresh()
  if(item.id===hiddenId&&!save.celebrated)finale()
  else if(!ok)info('请从图鉴取出这份礼物')
  else if(complete(save))info('所有礼物都到齐啦！')
  else if(unlocked(save)>before)info('已点亮「'+effects[before].name+'」')
  else if(item.id==='train')info('小火车出发啦！点车头停靠，右下角可「坐火车」兜风')
  else if(item.id==='mail')info('点击星星邮筒，可以写下愿望放飞天灯！')
}
function note(id,fresh){
  const {name,heading,text}=catalog.get(id), item=fresh||save.items.find(o=>o.id===id);if(!item){album();return}
  let done=false;const close=()=>{if(done)return;done=true;fresh?deliver(item):album()}
  const extra=fresh?'':(id==='mail'?'<br><button class="link" type="button" data-act="wish">打开心愿邮筒</button>':'')+`<br><button class="link" type="button" data-act="store">${item.stored?'摆回小镇':'收进图鉴'}</button>`
  modal(
    `<small>${id===hiddenId?'隐藏款':fresh?'遇见了':'来自'} · ${esc(name)}</small><img class="preview" alt="${esc(name)}" src="${world.makePortrait(id)}"><h2 id="panelTitle">${esc(heading)}</h2><p>${esc(text)}</p><button class="primary" type="button" data-act="ok">${fresh?'收下礼物':'回到图鉴'}</button>${extra}`,
    close,{onClick:e=>{
      const a=e.target.closest('[data-act]')?.dataset.act
      if(a==='ok')close()
      else if(a==='wish')wishBox()
      else if(a==='store'){audio.enable(save.sound);item.stored?world.land(item,true):(world.remove(item),item.stored=true,audio.pop('paper'));persist();dismiss();info(item.stored?'已收进图鉴':'已回到小镇')}
    }}
  )
}
function read(){
  clearTimeout(letterTimer);celebrating=false
  modal(`<div class="letter"><div class="script">${esc(title)}</div><h2 id="panelTitle">${esc(greetings.letterTitle)}</h2>${letter.map(t=>`<p>${esc(t)}</p>`).join('')}<p class="sign">${esc(greetings.signature)}</p></div><button class="link" type="button" data-close>回到小镇</button>`,dismiss)
}
function finale(){
  save.celebrated=true;celebrating=true;save.autoTime=false;lights(2);world.showParty()
  const dur=audio.celebrate(save.song);refresh();info(greetings.celebration)
  clearTimeout(letterTimer);letterTimer=setTimeout(()=>{celebrating=false;!paper.open&&!busy?read():refresh(busy)},Math.max(12000,Math.round((dur||15.5)*1000)))
}
function act(){
  if(busy||paper.open)return
  audio.enable(save.sound);hideBubble()
  if(!save.opened){refresh(true);world.open(()=>{save.opened=true;persist();refresh()})}
  else if(celebrating)read()
  else if(complete(save))album()
  else{refresh(true);const id=drawGift(save), item={id};save.pending=save.items.push(item)-1;persist();world.draw(id,()=>{note(id,item);audio.pop('reveal')})}
}
function select(obj){
  if(busy||paper.open)return
  if(obj.id==='box'||obj.id==='machine'){act();return}
  audio.enable(save.sound);world.poke(obj);obj.id==='mail'?wishBox():bubble(obj)
}

document.title=townName+' · '+title;document.querySelector('h1').textContent=title;document.querySelector('[data-icon]').innerHTML=icon('book')
try{
  if(save.autoTime)save.mode=getTimeMode()
  audio.setChimeMode(save.chime)
  world=stage(select,k=>{hideBubble();persist();audio.enable(save.sound);audio.pop(k)},info,audio.pop,audio.trainPosition,tg=>{following=tg;refresh(busy)},{opened:save.opened,mode:save.mode})
  window.addEventListener('pointerup',e=>{if(save.sound&&!e.target.closest('#sound'))audio.enable(true)},{capture:true})
  document.addEventListener('visibilitychange',()=>audio.visibility(save.sound))
  lights(save.mode,false)
  setInterval(()=>{if(save.autoTime&&!celebrating){const m=getTimeMode();if(m!==save.mode)lights(m,false)}},60000)
  if(save.opened){world.open(()=>{},true);for(const [i,item] of save.items.entries())if(!item.stored&&i!==save.pending)world.land(item);persist()}
  $('action').onclick=act;$('book').onclick=album;$('light').onclick=controls
  $('photo').onclick=()=>{if(!busy&&!paper.open){audio.enable(save.sound);audio.pop('shutter');postcardModal()}}
  $('ride').onclick=()=>{if(!busy&&!paper.open){audio.enable(save.sound);if(world.toggleTrainRide())info('已登上糖果小火车，兜风出发！')}}
  $('closer').onclick=()=>world.zoomBy(1.32);$('farther').onclick=()=>world.zoomBy(1/1.32);$('recenter').onclick=()=>world.resetView()
  $('sound').onclick=()=>{save.sound=!save.sound;audio.enable(save.sound);audio.pop();refresh(busy);persist()}
  refresh()
  if(new URLSearchParams(location.search).get('edit')==='1')customizerModal()
  else if(save.opened&&save.pending!=null&&save.items[save.pending]){const item=save.items[save.pending];refresh(true);note(item.id,item)}
  else if(save.pending!=null){save.pending=null;persist()}
}catch(error){
  $('action').textContent='重新加载';$('action').disabled=false;$('action').onclick=()=>location.reload()
  $('tip').textContent='请使用支持 WebGL 2 的浏览器打开';console.error(error)
}
