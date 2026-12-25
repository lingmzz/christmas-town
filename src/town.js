import * as T from 'three'
import {group,block,ball,star,ring,path,mesh,bake,cyl,red,wine,cream,gold,white,sprig,lamp,glow,lit,tempGeo,cloneModel} from './clay.js'

const glassMat=new T.MeshPhongMaterial({color:'#ccf6ff',transparent:true,opacity:.21,shininess:49,specular:0xffffff,depthWrite:false})
const capTopGeo=new T.SphereGeometry(.198,14,8,0,Math.PI*2,0,Math.PI/2)
const TREE_PROFILE=[[0,-.07],[.72,-.11],[.93,-.044],[1,.038],[.994,.123],[.85,.317],[.62,.64],[.32,1.12],[.17,1.31],[0,1.39]]

export function tree(){
  const p=new T.Group();cyl(p,'#925542',0,.5,0,.266,1)
  for(let j=0;j<4;j++){
    const r=1.34-.236*j, layer=group(p,0,.63+j*.761,0)
    const prof=TREE_PROFILE.map(([x,h])=>new T.Vector2(r*x,h*(1-j*.059)))
    mesh(layer,tempGeo(new T.LatheGeometry(prof,28)),j%2?'#418978':'#30776a')
    const snow=TREE_PROFILE.map(([x,h])=>new T.Vector2(r*x*.885,h*(1-j*.059)*.92));snow[1].y=.032;snow[2].y=.038
    mesh(layer,tempGeo(new T.LatheGeometry(snow,28)),white,0,.329,0)
    const chain=[], count=10-j*2
    for(let i=0;i<=count*6;i++){
      const a=i*Math.PI*2/(count*6)+j, h=.046+.08*Math.cos(a*5), x=Math.cos(a)*r, z=Math.sin(a)*r
      chain.push([x,h,z])
      if(i%3===0&&i<count*6){ball(layer,lamp,x,h,z,.048);if(i%6===0)glow(layer,x*1.035,h,z*1.035,.402)}
      else if(i%6===1)ball(layer,[red,gold,'#f59390'][Math.floor(i/6)%3],x*1.02,h-.097,z*1.02,.121)
    }
    path(layer,gold,chain,.018)
  }
  star(p,gold,0,4.41,0,.374);star(p,lamp,0,4.41,.079,.269);glow(p,0,4.41,.149,1.74,'#ffb73a')
  return bake(p)
}
export const capsule=color=>cloneModel('cap:'+color,()=>{
  const c=new T.Group()
  ball(c,color,0,0,0,.194);mesh(c,capTopGeo,cream);ring(c,gold,0,0,0,.197,.015).rotation.x=Math.PI/2;star(c,white,0,-.069,.18,.063)
  return bake(c)
})
export function machine(){
  const p=new T.Group()
  cyl(p,wine,0,.126,0,.812,.168);cyl(p,red,0,.616,0,.762,.929,.611)
  for(const [y,r] of [[.184,.764],[1.04,.652]])ring(p,gold,0,y,0,r,.043).rotation.x=Math.PI/2
  block(p,gold,0,.399,.689,.613,.336,.113);block(p,'#792d3a',0,.385,.713,.532,.243,.123);block(p,red,0,.264,.801,.605,.071,.236)
  for(const k of [-1,1])star(p,cream,k*.395,.83,.544,.104).rotation.y=k*.55
  ball(p,red,0,2.303,0,.564,.15,.564);ring(p,gold,0,2.273,0,.55,.045).rotation.x=Math.PI/2
  star(p,gold,0,2.613,0,.237);sprig(p,0,2.328,.56,.854)
  ball(p,lit('#fffefa'),-.545,2.044,.51,.045,.152,.042).rotation.z=-.56;ball(p,lit('#fffefa'),-.39,2.2,.534,.043)
  bake(p)
  const knob=group(p,0,.806,.669)
  cyl(knob,cream,0,0,0,.23,.114).rotation.x=Math.PI/2;block(knob,gold,0,0,.091,.106,.386,.103,.05).rotation.z=-.5;bake(knob)
  ball(p,glassMat,0,1.692,0,.83).castShadow=false
  const balls=Array.from({length:12},(_,j)=>{
    const c=capsule([red,'#72babc',gold,'#ec85a4'][j%4]), a=j*2.4
    p.add(c);c.position.set(Math.sin(a)*.467,1.317+.341*Math.floor(j/4),Math.cos(a)*.453);c.rotation.z=a;c.userData.start=c.position.clone()
    return c
  })
  return {model:p,knob,balls}
}
