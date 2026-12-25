// 音效和庆典共用总音量。只在用户操作之后建立音频上下文。
let ctx, bus, noise, muted=false, music=[], lastTap=-Infinity
const voices=new Set()
let clips,background,railGain,pan,whistle,horn,departure=-Infinity,rolling=false
export function configure(files){clips=files}
export function visibility(sound){
  if(!ctx||!sound)return
  if(document.hidden)ctx.suspend().catch(()=>{})
  else enable(true)
}
async function loadClip(key,url){
  const bytes=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
  const buffer=await ctx.decodeAudioData(bytes.buffer)
  if(key==='whistle'){
    whistle=buffer
    if(!muted&&rolling&&ctx.currentTime-departure<1)blow()
    return
  }
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.loop=true
  if(key==='winter')source.connect(background)
  else source.connect(railGain)
  source.start()
}
function startScene(){
  background=ctx.createGain()
  background.gain.value=0
  background.gain.setTargetAtTime(.62,ctx.currentTime,.4)
  background.connect(bus)
  railGain=ctx.createGain()
  railGain.gain.value=0
  pan=ctx.createStereoPanner?.()
  if(pan)pan.connect(bus)
  railGain.connect(pan||bus)
  for(const [key,url] of Object.entries(clips)){
    loadClip(key,url).catch(error=>console.warn('音频解码失败',key,error))
  }
}
export function trainPosition(x,near=0){
  if(!railGain||muted)return
  if(x===null&&!rolling)return
  rolling=x!==null
  const now=ctx.currentTime
  railGain.gain.setTargetAtTime(rolling ? .14+.34*near : 0,now,.12)
  if(rolling)pan?.pan.setTargetAtTime(x*.75,now,.08)
}
function blow(){
  if(!whistle||horn)return
  horn=ctx.createBufferSource()
  horn.buffer=whistle
  const level=ctx.createGain()
  level.gain.value=.32
  horn.level=level
  horn.connect(level).connect(pan||bus)
  const source=horn
  voices.add(source)
  source.onended=()=>{voices.delete(source);if(horn===source)horn=null}
  source.start(ctx.currentTime)
}
export function enable(on){
  if(!on)trainPosition(null)
  muted=!on
  if(on && !ctx){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    try{ctx=new Audio({latencyHint:'interactive'})}catch{return}
    bus=ctx.createGain()
    bus.gain.value=.52
    bus.connect(ctx.destination)
    if(clips)startScene()
  }
  if(!ctx)return
  const now=ctx.currentTime
  bus.gain.setTargetAtTime(on ? .52 : 0,now,.008)
  if(!on){
    // 清掉未出声的回弹和尾音，避免重新开声时突然冒出来。
    for(const source of voices)source.stop(now+.04)
    voices.clear()
    horn=null
    departure=-Infinity
    stopSong()
    lastTap=-Infinity
  }
  if(on && ['suspended','interrupted'].includes(ctx.state))ctx.resume().catch(()=>{})
}
function envelope(source,output,start,duration,volume,attack){
  const v=ctx.createGain()
  v.gain.setValueAtTime(0,start)
  v.gain.linearRampToValueAtTime(volume,start+attack)
  v.gain.exponentialRampToValueAtTime(.0001,start+duration)
  output.connect(v).connect(bus)
  voices.add(source)
  source.onended=()=>voices.delete(source)
  source.start(start)
  source.stop(start+duration+.01)
}
// 轻碰、弹跳和铃铛用不同的起音和衰减。所有时间单位为秒。
function tone(hz,end,duration,level,delay=0,attack=.005){
  const start=ctx.currentTime+delay,osc=ctx.createOscillator()
  osc.frequency.setValueAtTime(hz,start)
  osc.frequency.exponentialRampToValueAtTime(end,start+duration*.36)
  envelope(osc,osc,start,duration,level,attack)
}
// 一小段可复用的噪声，带通滤波后模拟纸张、雪和气流。
function brush(from,to,duration,level,delay=0,attack=.023){
  if(!noise){
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  const start=ctx.currentTime+delay
  source.buffer=noise
  filter.type='bandpass'
  filter.Q.value=.85
  filter.frequency.setValueAtTime(from,start)
  filter.frequency.exponentialRampToValueAtTime(to,start+duration*.55)
  source.connect(filter)
  envelope(source,filter,start,duration,level,attack)
}
function knock(hz,level,delay=0){
  tone(hz,hz*.78,.155,level,delay,.003)
  tone(hz*2.72,hz*2.45,.082,level*.31,delay,.002)
}
function bell(hz,level,delay=0){
  tone(hz,hz*.997,.93,level,delay,.009)
  tone(hz*2.67,hz*2.66,.38,level*.22,delay)
  tone(hz*4.15,hz*4.12,.18,level*.08,delay)
}
export function pop(kind='tap'){
  if(muted||!ctx||globalThis.document?.hidden)return
  const vary=.96+Math.random()*.08
  switch(kind){
    case 'ribbon':
      brush(1300,3300,.42,.21,0,.067)
      brush(2400,950,.29,.17,.12,.044)
      break
    case 'lid':
      tone(211,518,.33,.205)
      brush(580,1630,.51,.21,0,.09)
      break
    case 'unfold':
      knock(176,.18)
      brush(900,390,.48,.23)
      break
    case 'sparkle':
      brush(1100,3600,.83,.14,0,.17)
      bell(1090,.097,.09)
      break
    case 'gear':
      knock(448*vary,.125)
      break
    case 'launch':
      tone(254,824,.286,.20)
      brush(560,2120,.35,.21,0,.052)
      break
    case 'reveal':
      tone(625,430,.15,.112)
      bell(1210,.094,.036)
      break
    case 'land':
      tone(263,91,.29,.24)
      brush(1630,570,.22,.156)
      knock(305,.076,.105)
      break
    case 'paper':
      brush(2300,880,.26,.19)
      break
    case 'turn':
      knock(392,.14)
      break
    case 'train':
      departure=ctx.currentTime
      blow()
      brush(1290,594,.49,.18,0,.056)
      break
    case 'brake':
      trainPosition(null)
      if(horn){
        horn.level.gain.setTargetAtTime(0,ctx.currentTime,.025)
        horn.stop(ctx.currentTime+.15)
        horn=null
      }
      brush(2700,515,.43,.18)
      knock(224,.15,.092)
      break
    default:
      // 快速连点时保留动画，只合并过密的声音。
      if(ctx.currentTime-lastTap<.115)return
      lastTap=ctx.currentTime
      interact(kind,vary)
  }
}
function interact(id,vary){
  switch(id){
    case 'cat':case 'milk':case 'cocoa':case 'grey':
      tone(462*vary,795*vary,.21,.128,0,.042)
      tone(780*vary,470*vary,.33,.113,.076,.034)
      tone(1540*vary,918*vary,.22,.026,.081,.033)
      break
    case 'rabbit':case 'peach':case 'lemon':case 'mint':
      tone(342*vary,702,.157,.165)
      tone(496*vary,860,.13,.095,.102)
      break
    case 'pudding':case 'cookie':
      tone(490*vary,197,.196,.163,0,.016)
      tone(951*vary,374,.159,.064,0,.015)
      brush(1030,408,.18,.20)
      knock(374*vary,.12,.144)
      break
    case 'fir':case 'tree':
      brush(3300,740,.66,.18,0,.05)
      bell((id==='tree'?992:1350)*vary,.082,.045)
      break
    case 'cabin':case 'cottage':case 'bakery':case 'market':
      knock(324*vary,.19)
      knock(296*vary,.146,.114)
      break
    case 'lamp':case 'starlight':case 'carousel':
      bell(1140*vary,.093)
      break
    default:
      tone(384*vary,676,.19,.143)
      knock(302,.073)
  }
}
function wave(hz,end,duration,volume,delay=0,track=false){
  if(!ctx)return
  const start=ctx.currentTime+delay
  const o=ctx.createOscillator(),v=ctx.createGain()
  o.frequency.setValueAtTime(hz,start)
  o.frequency.exponentialRampToValueAtTime(end,start+duration*.65)
  v.gain.setValueAtTime(.0001,start)
  v.gain.exponentialRampToValueAtTime(volume,start+.008)
  v.gain.exponentialRampToValueAtTime(.0001,start+duration)
  o.connect(v).connect(bus)
  o.start(start)
  o.stop(start+duration+.02)
  if(track)music.push(o)
}
export function stopSong(){
  if(background){
    background.gain.cancelScheduledValues(ctx.currentTime)
    background.gain.setTargetAtTime(.62,ctx.currentTime,.3)
  }
  for(const o of music)o.stop()
  music=[]
}
export function celebrate(){
  if(!ctx||muted)return
  stopSong()
  background?.gain.setTargetAtTime(0,ctx.currentTime,.09)
  // J. Pierpont, The One Horse Open Sleigh (Jingle Bells)，1857 年版主歌，移调为 C 大调。
  // 美国国会图书馆馆藏 https://www.loc.gov/item/2023812429/ 。无录音或第三方编曲。
  const verse='G E D C G-- G G E D C A--- A F E D B--- g g F D E--- G E D C G-- G G E D C A--- A F E D g g g g a g F D C---'
  let tick=0
  for(const token of verse.split(' ')){
    const f={C:523.25,D:587.33,E:659.26,F:698.46,G:392,A:440,B:493.88,g:784,a:880}[token[0]]
    wave(f,f,1.38,.19,.15+tick*.297,true)
    wave(f*2,f*2,.6,.041,.15+tick*.297,true)
    wave(f*3.01,f*3.01,.191,.031,.15+tick*.297,true)
    tick+=token.length
  }
  background?.gain.setTargetAtTime(.62,ctx.currentTime+tick*.297+.45,.55)
}
