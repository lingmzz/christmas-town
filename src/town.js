import * as T from 'three'
import {group,block,ball,star,ring,path,mesh,bake,cyl,red,wine,pine,cream,gold,white,sprig,lamp,glow,shadow,lit} from './clay.js'

export function tree(){
  const p=new T.Group()
  cyl(p,'#925542',0,.5,0,.266,1)
  for(let j=0;j<4;j++){
    const y=.63+j*.761, r=1.34-.236*j
    const layer=group(p,0,y,0)
    const outline=[[0,-.07],[.72,-.11],[.93,-.044],[1,.038],[.994,.123],[.85,.317],[.62,.64],[.32,1.12],[.17,1.31],[0,1.39]]
    const profile=outline.map(([x,h])=>new T.Vector2(r*x,h*(1-j*.059)))
    mesh(layer,new T.LatheGeometry(profile,48),j%2?'#418978':'#30776a')
    const snow=outline.map(([x,h])=>new T.Vector2(r*x*.885,h*(1-j*.059)*.92))
    snow[1].y=.032
    snow[2].y=.038
    mesh(layer,new T.LatheGeometry(snow,48),white,0,.329,0)
    const chain=[]
    const count=10-j*2
    for(let i=0;i<=count*6;i++){
      const a=i*Math.PI*2/(count*6)+j
      const h=.046+.08*Math.cos(a*5)
      const x=Math.cos(a)*r,z=Math.sin(a)*r
      chain.push([x,h,z])
      if(i%3===0 && i<count*6){
        ball(layer,lamp,x,h,z,.048)
        if(i%6===0)glow(layer,x*1.035,h,z*1.035,.402)
      } else if(i%6===1){
        ball(layer,[red,gold,'#f59390'][Math.floor(i/6)%3],x*1.02,h-.097,z*1.02,.121)
      }
    }
    path(layer,gold,chain,.018)
  }
  star(p,gold,0,4.41,0,.374)
  star(p,lamp,0,4.41,.079,.269)
  glow(p,0,4.41,.149,1.74,'#ffb73a')
  return bake(p)
}
export function capsule(color){
  const c=new T.Group()
  ball(c,color,0,0,0,.194)
  mesh(c,new T.SphereGeometry(.198,20,12,0,Math.PI*2,0,Math.PI/2),cream)
  ring(c,gold,0,0,0,.197,.015).rotation.x=Math.PI/2
  star(c,white,0,-.069,.18,.063)
  return bake(c)
}
export function machine(){
  const p=new T.Group()
  cyl(p,wine,0,.126,0,.812,.168)
  cyl(p,red,0,.616,0,.762,.929,.611)
  for(const y of [.184,1.04])ring(p,gold,0,y,0,y===.184?.764:.652,.043).rotation.x=Math.PI/2
  block(p,gold,0,.399,.689,.613,.336,.113)
  block(p,'#792d3a',0,.385,.713,.532,.243,.123)
  block(p,red,0,.264,.801,.605,.071,.236)
  for(const k of [-1,1])star(p,cream,k*.395,.83,.544,.104).rotation.y=k*.55
  ball(p,red,0,2.303,0,.564,.15,.564)
  ring(p,gold,0,2.273,0,.55,.045).rotation.x=Math.PI/2
  star(p,gold,0,2.613,0,.237)
  sprig(p,0,2.328,.56,.854)
  bake(p)
  const knob=group(p,0,.806,.669)
  cyl(knob,cream,0,0,0,.23,.114).rotation.x=Math.PI/2
  block(knob,gold,0,0,.091,.106,.386,.103,.05).rotation.z=-.5
  const shell=ball(p,new T.MeshPhongMaterial({color:'#ccf6ff',transparent:true,opacity:.21,shininess:49,specular:0xffffff,depthWrite:false}),0,1.692,0,.83)
  shell.castShadow=false
  ball(p,lit('#fffefa'),-.545,2.044,.51,.045,.152,.042).rotation.z=-.56
  ball(p,lit('#fffefa'),-.39,2.2,.534,.043)
  const balls=[]
  for(let j=0;j<12;j++){
    const c=capsule([red,'#72babc',gold,'#ec85a4'][j%4])
    const a=j*2.4
    const row=Math.floor(j/4)
    p.add(c)
    c.position.set(Math.sin(a)*.467,1.317+.341*row,Math.cos(a)*.453)
    c.rotation.z=a
    c.userData.start=c.position.clone()
    balls.push(c)
  }
  return {model:p,knob,balls}
}
