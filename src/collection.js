import {gifts} from './gift.js'

export const hiddenId='starlight'
export const catalog=new Map(gifts.map(item=>[item.id,item]))
export const animals=new Set(['milk','peach','cocoa','lemon','grey','mint','pudding','cookie'])
export const houses=new Set(['bakery','cabin','cottage'])
export const effects=[
  {name:'星灯巡游',need:2},
  {name:'流星雨',need:4},
  {name:'许愿天灯',need:6}
]
export const owned=s=>[...new Set(s.items.map(item=>item.id))]
export const built=s=>owned(s).filter(id=>!animals.has(id)&&id!==hiddenId).length
export const unlocked=s=>effects.filter(f=>built(s)>=f.need).length
export const festive=s=>owned(s).includes(hiddenId)
export const complete=s=>owned(s).length===catalog.size

export function blank(sound=true){
  return {version:3,opened:false,items:[],mode:1,sound,off:[],pending:null,celebrated:false}
}
export function restore(data){
  if(!data)return blank()
  const s=blank(data.sound!==false)
  s.opened=!!data.opened
  const ids=['milk','peach','bakery','cocoa','snowman','tea','lemon','mail','grey','home','mint','sled']
  const items=Array.isArray(data.items)?data.items:(data.found||[]).map(i=>({id:ids[i]}))
  const pending=items[data.pending]?.id
  // 老存档只保留每款的第一件，并按新地图重新分配位置。
  for(const item of items){
    if(!catalog.has(item?.id)||owned(s).includes(item.id))continue
    s.items.push(data.version===3?item:{id:item.id})
  }
  if(data.found?.length===ids.length&&!festive(s))s.items.push({id:hiddenId})
  const i=s.items.findIndex(o=>o.id===pending)
  s.pending=i<0?null:i
  s.celebrated=festive(s)&&s.pending===null
  s.mode=([0,1].includes(data.mode)||data.mode===2&&festive(s))?data.mode:1
  s.off=Array.isArray(data.off)?data.off:[]
  return s
}

// 隐藏款的出现位置在第 10 至 16 抽之间等概率分布。普通款抽完即从池里移除。
export function drawGift(s,random=Math.random){
  const seen=owned(s)
  const turn=seen.length+1
  if(!seen.includes(hiddenId)&&turn>=10&&(turn>=16||random()<1/(17-turn)))return hiddenId
  const pool=gifts.filter(g=>g.id!==hiddenId&&!seen.includes(g.id))
  return pool.length?pool[Math.floor(random()*pool.length)].id:null
}

export const bounds={half:4.27,side:11.84,end:9.53}
export const railRadius=3.63
export const homes={
  bakery:[-5.82,-1.2,.29], windmill:[-8.795,-1.206,.21],
  carousel:[8.45,-1.99,-.18], market:[5.79,-1.133,-.31],
  rink:[7.89,2.925,-.21], sled:[-6.13,2.95,.29],
  mail:[-2.768,6.84,.25], lamp:[-2.98,-4.923,.12],
  snowman:[1.89,5.80,-.4], starlight:[-1.54,5.46,.29],
  giftpile:[-8.86,2.94,.3], train:[0,railRadius,0],
  milk:[-2.35,.89,.45], peach:[-.4,2.32,.15], lemon:[2.25,.98,-.21],
  mint:[2.24,-.45,-.36], pudding:[-4.48,2.66,.65], cookie:[4.6,2.66,-.62],
  cocoa:[2,-4.52,-.71], grey:[-1.39,-4.669,.367]
}
export function inside(x,z,r=0){
  const {half,side,end}=bounds
  const a=Math.abs(x),b=Math.abs(z)
  return a+r<=side&&b+r<=end&&(a+r<=half||b+r<=half)
}
export function walkable(x,z,X,Z,r){
  const steps=Math.ceil(Math.hypot(X-x,Z-z)/.19)
  for(let i=1;i<=steps;i++)if(!inside(x+(X-x)*i/steps,z+(Z-z)*i/steps,r))return false
  return true
}
export function dimensions(id) {
  if(animals.has(id))return [.82,id==='cookie'||id==='pudding'?.624:.55]
  if(houses.has(id))return [.971,1.412]
  return ({
    windmill:[.917,1.458],carousel:[.982,1.25],market:[.97,1.187],rink:[1,1.2],
    train:[.769,.81],giftpile:[1,.827],lamp:[1,.466],
    starlight:[1.09,.988],sled:[1.078,.981],snowman:[1.075,.75],mail:[1.16,.63]
  })[id]||[1,.8]
}
