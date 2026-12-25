import {gifts} from './gift.js'

export const hiddenId='starlight', bounds={half:4.27,side:11.84,end:9.53}, railRadius=3.63
export const catalog=new Map(gifts.map(i=>[i.id,i]))
export const animals=new Set(['milk','peach','cocoa','lemon','grey','mint','pudding','cookie'])
export const houses=new Set(['bakery','cabin','cottage'])
export const effects=[{name:'星灯巡游',need:2},{name:'流星雨',need:4},{name:'许愿天灯',need:6}]
export const owned=s=>[...new Set(s.items.map(i=>i.id))]
export const built=s=>owned(s).filter(id=>!animals.has(id)&&id!==hiddenId).length
export const unlocked=s=>effects.filter(f=>built(s)>=f.need).length
export const festive=s=>owned(s).includes(hiddenId)
export const complete=s=>owned(s).length===catalog.size
export const blank=(sound=true)=>({version:3,opened:false,items:[],mode:1,sound,off:[],pending:null,celebrated:false,autoTime:false,chime:true,song:0,wishes:[]})

function cleanItem(item,keep){
  const o={id:item.id}
  if(!keep)return o
  if(Number.isFinite(item.x)&&Number.isFinite(item.z)){o.x=item.x;o.z=item.z}
  if(Number.isFinite(item.angle))o.angle=item.angle
  if(item.stored)o.stored=true
  return o
}
export function restore(data){
  if(!data||typeof data!=='object'||Array.isArray(data))return blank()
  const s=blank(data.sound!==false), ids=['milk','peach','bakery','cocoa','snowman','tea','lemon','mail','grey','home','mint','sled']
  const items=Array.isArray(data.items)?data.items:(Array.isArray(data.found)?data.found.map(i=>({id:ids[i]})):[])
  const pending=Number.isInteger(data.pending)?items[data.pending]?.id:null, seen=new Set()
  s.opened=!!data.opened
  for(const it of items)if(catalog.has(it?.id)&&!seen.has(it.id)){seen.add(it.id);s.items.push(cleanItem(it,data.version===3))}
  if(Array.isArray(data.found)&&data.found.length===ids.length&&!seen.has(hiddenId))s.items.push({id:hiddenId})
  const pi=pending?s.items.findIndex(o=>o.id===pending):-1
  s.pending=pi<0?null:pi;s.celebrated=festive(s)&&s.pending===null
  s.mode=[0,1,2].includes(data.mode)?data.mode:1;s.autoTime=!!data.autoTime;s.chime=data.chime!==false
  s.off=Array.isArray(data.off)?[...new Set(data.off.filter(n=>Number.isInteger(n)&&n>=0&&n<effects.length))]:[]
  s.song=Number.isInteger(data.song)&&data.song>=0&&data.song<3?data.song:0
  s.wishes=Array.isArray(data.wishes)?data.wishes.filter(w=>w&&typeof w.text==='string'&&w.text.trim()).slice(0,50).map(w=>({text:w.text.trim().slice(0,120),date:typeof w.date==='string'?w.date.slice(0,32):''})):[]
  return s
}
export function drawGift(s,random=Math.random){
  const seen=new Set(owned(s)), turn=seen.size+1
  if(!seen.has(hiddenId)&&turn>=10&&(turn>=16||random()<1/(17-turn)))return hiddenId
  const pool=gifts.filter(g=>g.id!==hiddenId&&!seen.has(g.id))
  return pool.length?pool[Math.floor(random()*pool.length)].id:null
}
export const homes={
  bakery:[-5.82,-1.2,.29],windmill:[-8.795,-1.206,.21],carousel:[8.45,-1.99,-.18],market:[5.79,-1.133,-.31],
  rink:[7.89,2.925,-.21],sled:[-6.13,2.95,.29],mail:[-2.768,6.84,.25],lamp:[5.85,2.85,-.25],
  snowman:[1.89,5.8,-.4],starlight:[-1.54,5.46,.29],giftpile:[-8.86,2.94,.3],train:[0,railRadius,0],
  milk:[-2.35,.89,.45],peach:[-.4,2.32,.15],lemon:[2.25,.98,-.21],mint:[2.24,-.45,-.36],
  pudding:[-4.48,2.66,.65],cookie:[4.6,2.66,-.62],cocoa:[2,-4.52,-.71],grey:[-1.39,-4.669,.367]
}
export const inside=(x,z,r=0)=>{const a=Math.abs(x), b=Math.abs(z);return a+r<=bounds.side&&b+r<=bounds.end&&(a+r<=bounds.half||b+r<=bounds.half)}
export function walkable(x,z,X,Z,r){
  const steps=Math.ceil(Math.hypot(X-x,Z-z)/.19)
  for(let i=1;i<=steps;i++)if(!inside(x+(X-x)*i/steps,z+(Z-z)*i/steps,r))return false
  return true
}
const DIMS={windmill:[.917,1.458],carousel:[.982,1.25],market:[.97,1.187],rink:[1,1.2],train:[.769,.81],giftpile:[1,.827],lamp:[1,.466],starlight:[1.09,.988],sled:[1.078,.981],snowman:[1.075,.75],mail:[1.16,.63]}
export const dimensions=id=>animals.has(id)?[.82,id==='cookie'||id==='pudding'?.624:.55]:houses.has(id)?[.971,1.412]:DIMS[id]||[1,.8]
