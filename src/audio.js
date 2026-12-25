// 音效和八音盒共用总音量，按需在首次用户交互后创建 AudioContext。
let ctx, bus, noise, muted=false, lastTap=-Infinity, chimeEnabled=true, songEndAt=0, chimeStep=0
let clips, background, railGain, pan, whistle, horn, departure=-Infinity, rolling=false
const voices=new Set(), music=new Set()
const pentatonic=[523.25,587.33,659.26,783.99,880,1046.5,1174.66,1318.51]
const chimeMap={cabin:0,cottage:1,bakery:2,market:3,windmill:4,carousel:5,rink:6,tree:7,giftpile:1,snowman:2,sled:3,mail:4,lamp:5,fir:6,starlight:7}
const pitchTable={C:523.25,D:587.33,E:659.26,F:698.46,G:392,A:440,B:493.88,g:784,a:880,b:987.77,c:1046.5,d:1174.66,e:1318.51,f:1396.91}

export const songs=[
  {id:'jingle',name:'铃儿响叮当',step:.297,notes:'G E D C G-- G G E D C A--- A F E D B--- g g F D E--- G E D C G-- G G E D C A--- A F E D g g g g a g F D C---'},
  {id:'wish',name:'祝你圣诞快乐',step:.245,notes:'G- C- C D C B A- A- A- D- D E D C B- G- G- E- E F E D C- A- G G A- D- B- C---'},
  {id:'silent',name:'平安夜',step:.265,notes:'g-- a g E---- g-- a g E---- d--- d b---- c--- c g---- a--- a c-- b a g-- a g E---- a--- a c-- b a g-- a g E---- d--- d f-- d b c---- e---- c g E g-- F D C----'}
]
export const configure=files=>{clips=files}
export const setChimeMode=on=>{chimeEnabled=!!on}
export const isPlayingSong=()=>!!ctx&&music.size>0&&ctx.currentTime<songEndAt
export const visibility=sound=>{if(ctx&&sound)document.hidden?ctx.suspend().catch(()=>{}):enable(true)}
const safeStop=(s,t)=>{try{t===undefined?s.stop():s.stop(t)}catch{}}
function decodeB64(b64){
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(b64)
  const bin=atob(b64), out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out
}
async function loadClip(key,url){
  const buffer=await ctx.decodeAudioData(decodeB64(url.split(',')[1]).buffer)
  if(key==='whistle'){whistle=buffer;if(!muted&&rolling&&ctx.currentTime-departure<1)blow();return}
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(key==='winter'?background:railGain);src.start()
}
function startScene(){
  background=ctx.createGain();background.gain.value=0;background.gain.setTargetAtTime(.62,ctx.currentTime,.4);background.connect(bus)
  railGain=ctx.createGain();railGain.gain.value=0;pan=ctx.createStereoPanner?.();if(pan)pan.connect(bus);railGain.connect(pan||bus)
  for(const [k,u] of Object.entries(clips))loadClip(k,u).catch(e=>console.warn('音频解码失败',k,e))
}
export function trainPosition(x,near=0){
  if(!railGain||muted||(x===null&&!rolling))return
  rolling=x!==null;const now=ctx.currentTime
  railGain.gain.setTargetAtTime(rolling?.14+.34*near:0,now,.12);if(rolling)pan?.pan.setTargetAtTime(x*.75,now,.08)
}
function blow(){
  if(!whistle||horn)return
  const src=horn=ctx.createBufferSource(), lvl=ctx.createGain();src.buffer=whistle;lvl.gain.value=.32;src.level=lvl
  src.connect(lvl).connect(pan||bus);voices.add(src);src.onended=()=>{voices.delete(src);if(horn===src)horn=null};src.start(ctx.currentTime)
}
export function enable(on){
  if(!on)trainPosition(null)
  muted=!on
  if(on&&!ctx){
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return
    try{ctx=new AC({latencyHint:'interactive'})}catch{return}
    bus=ctx.createGain();bus.gain.value=.52;bus.connect(ctx.destination);if(clips)startScene()
  }
  if(!ctx)return
  const now=ctx.currentTime;bus.gain.setTargetAtTime(on?.52:0,now,.008)
  if(!on){for(const s of voices)safeStop(s,now+.04);voices.clear();horn=null;departure=-Infinity;lastTap=-Infinity;stopSong()}
  else if(['suspended','interrupted'].includes(ctx.state))ctx.resume().catch(()=>{})
}
function env(src,out,start,dur,vol,atk,pool=voices){
  const v=ctx.createGain();v.gain.setValueAtTime(.0001,start);v.gain.linearRampToValueAtTime(vol,start+atk);v.gain.exponentialRampToValueAtTime(.0001,start+dur)
  out.connect(v).connect(bus);pool.add(src);src.onended=()=>pool.delete(src);src.start(start);src.stop(start+dur+.01)
}
function tone(hz,end,dur,lvl,delay=0,atk=.005,pool=voices){
  const st=ctx.currentTime+delay, osc=ctx.createOscillator()
  osc.frequency.setValueAtTime(hz,st);osc.frequency.exponentialRampToValueAtTime(end,st+dur*(pool===music?.65:.36))
  env(osc,osc,st,dur,lvl,atk,pool)
}
function brush(from,to,dur,lvl,delay=0,atk=.023){
  if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const src=ctx.createBufferSource(), f=ctx.createBiquadFilter(), st=ctx.currentTime+delay
  src.buffer=noise;f.type='bandpass';f.Q.value=.85;f.frequency.setValueAtTime(from,st);f.frequency.exponentialRampToValueAtTime(to,st+dur*.55)
  src.connect(f);env(src,f,st,dur,lvl,atk)
}
const knock=(hz,lvl,d=0)=>{tone(hz,hz*.78,.155,lvl,d,.003);tone(hz*2.72,hz*2.45,.082,lvl*.31,d,.002)}
const bell=(hz,lvl,d=0,dur=.93)=>{tone(hz,hz*.997,dur,lvl,d,.009);tone(hz*2.67,hz*2.66,Math.min(.38,dur*.5),lvl*.22,d);tone(hz*4.15,hz*4.12,Math.min(.18,dur*.3),lvl*.08,d)}
const chime=(i,lvl=.13,d=0)=>{const hz=pentatonic[((i%8)+8)%8];tone(hz,hz*.998,.78,lvl,d,.006);tone(hz*2,hz*1.998,.36,lvl*.26,d,.004);tone(hz*3,hz*2.995,.16,lvl*.08,d,.004)}

const sfx={
  ribbon:()=>{brush(1300,3300,.42,.21,0,.067);brush(2400,950,.29,.17,.12,.044)},
  lid:()=>{tone(211,518,.33,.205);brush(580,1630,.51,.21,0,.09)},
  unfold:()=>{knock(176,.18);brush(900,390,.48,.23)},
  sparkle:()=>{brush(1100,3600,.83,.14,0,.17);bell(1090,.097,.09)},
  gear:v=>knock(448*v,.125),
  launch:()=>{tone(254,824,.286,.2);brush(560,2120,.35,.21,0,.052)},
  reveal:()=>{tone(625,430,.15,.112);bell(1210,.094,.036)},
  land:()=>{tone(263,91,.29,.24);brush(1630,570,.22,.156);knock(305,.076,.105)},
  paper:()=>brush(2300,880,.26,.19),
  turn:()=>knock(392,.14),
  firework:v=>{brush(720,2500,.24,.12,0,.035);tone(195,64,.22,.16,.24,.004);brush(2900,1050,.36,.15,.26,.02);bell(1568*v,.055,.28,.75)},
  wish:()=>[0,2,3,5].forEach((n,i)=>chime(n,.11+i*.007,i*.08)),
  shutter:()=>{knock(920,.14,0);brush(2600,900,.11,.15,.03,.005);bell(1046.5,.06,.07,.65)},
  train:()=>{departure=ctx.currentTime;blow();brush(1290,594,.49,.18,0,.056)},
  brake:()=>{trainPosition(null);if(horn){horn.level.gain.setTargetAtTime(0,ctx.currentTime,.025);safeStop(horn,ctx.currentTime+.15);horn=null}brush(2700,515,.43,.18);knock(224,.15,.092)}
}
const cats=new Set(['cat','milk','cocoa','grey']), rabbits=new Set(['rabbit','peach','lemon','mint']), dogs=new Set(['pudding','cookie'])
const buildings=new Set(['cabin','cottage','bakery','market']), bells=new Set(['lamp','starlight','carousel'])

export function pop(kind='tap',noteIndex){
  if(muted||!ctx||globalThis.document?.hidden)return
  const v=.96+Math.random()*.08
  if(sfx[kind]){sfx[kind](v);return}
  if(ctx.currentTime-lastTap<.115)return
  lastTap=ctx.currentTime
  const note=fb=>Number.isInteger(noteIndex)?noteIndex:fb
  if(cats.has(kind)){tone(462*v,795*v,.21,.128,0,.042);tone(780*v,470*v,.33,.113,.076,.034);tone(1540*v,918*v,.22,.026,.081,.033)}
  else if(rabbits.has(kind)){tone(342*v,702,.157,.165);tone(496*v,860,.13,.095,.102)}
  else if(dogs.has(kind)){tone(490*v,197,.196,.163,0,.016);tone(951*v,374,.159,.064,0,.015);brush(1030,408,.18,.2);knock(374*v,.12,.144)}
  else if(kind==='fir'||kind==='tree'){brush(3300,740,.52,.15,0,.05);chimeEnabled?chime(note(kind==='tree'?7:(chimeStep++)%8),.125,.035):bell((kind==='tree'?992:1350)*v,.082,.045)}
  else if(buildings.has(kind)){knock(324*v,.15);chimeEnabled?chime(note(chimeMap[kind]??0),.135,.04):knock(296*v,.146,.114)}
  else if(bells.has(kind)){chimeEnabled?chime(note(chimeMap[kind]??5),.14,0):bell(1140*v,.093)}
  else if(chimeEnabled&&kind in chimeMap){knock(310,.06);chime(note(chimeMap[kind]),.135,.02)}
  else{tone(384*v,676,.19,.143);knock(302,.073)}
}
export function stopSong(){
  songEndAt=0
  if(background&&ctx){background.gain.cancelScheduledValues(ctx.currentTime);background.gain.setTargetAtTime(.62,ctx.currentTime,.3)}
  for(const o of music)safeStop(o)
  music.clear()
}
export function celebrate(songIndex=0){
  if(!ctx||muted)return 0
  stopSong();background?.gain.setTargetAtTime(0,ctx.currentTime,.09)
  const song=songs[((songIndex%songs.length)+songs.length)%songs.length]
  let tick=0
  for(const tok of song.notes.split(' ')){
    const f=pitchTable[tok[0]]
    if(f){const d=.15+tick*song.step;tone(f,f,1.38,.19,d,.008,music);tone(f*2,f*2,.6,.041,d,.008,music);tone(f*3.01,f*3.01,.191,.031,d,.008,music)}
    tick+=tok.length
  }
  const total=tick*song.step+.45
  songEndAt=ctx.currentTime+total;background?.gain.setTargetAtTime(.62,songEndAt,.55)
  return total
}
