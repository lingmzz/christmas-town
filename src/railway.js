import * as T from 'three'
import {railRadius as R} from './collection.js'
import {group,block,box,ball,cyl,ring,red,gold,pine,cream,wine,bake} from './clay.js'

export function railway(town){
  const root=group(town), rails=group(root)
  for(const o of [-.274,.274])ring(rails,'#b88149',0,.078,0,R+o,.036,64).rotation.x=Math.PI/2
  for(let j=0;j<64;j++){const a=j*Math.PI/32;box(rails,'#a85846',R*Math.sin(a),.04,R*Math.cos(a),.149,.045,.823).rotation.y=a}
  bake(rails,{castShadow:false})
  const wagon=group(root), cart=group(wagon);cart.scale.setScalar(.769)
  block(cart,wine,0,.287,0,1.256,.14,.737)
  for(const k of [-1,1]){
    for(const e of [-1,1])cyl(cart,gold,k*.364,.14,e*.354,.143,.079).rotation.x=Math.PI/2
    block(cart,k<0?red:pine,k*.281,.626,0,.511,.538,.533);block(cart,cream,k*.281,.626,0,.129,.561,.56);ball(cart,gold,k*.281,.957,0,.098)
  }
  bake(cart)
  const steam=Array.from({length:4},()=>ball(root,new T.MeshBasicMaterial({color:cream,transparent:true,depthWrite:false}),0,0,0,.101))
  const hitch=cyl(root,wine,0,0,0,.041,1), up=new T.Vector3(0,1,0), delta=new T.Vector3()
  root.visible=false
  let phase=.341, direction=1, paused=false
  const place=(anchor,car,a,st)=>{anchor.position.set(R*Math.sin(a),.113,R*Math.cos(a));anchor.scale.z=1/st;car.rotation.y=Math.atan2(st*Math.sin(a),Math.cos(a))+(direction<0?Math.PI:0)}
  return {
    root,wagon,get running(){return !paused},
    reset(){paused=false},reverse(){direction*=-1;paused=false},toggle(){return paused=!paused},
    update(engine,dt,st){
      if(!paused)phase+=direction*dt*.44
      place(engine.anchor,engine.model,phase,st);place(wagon,cart,phase-direction*.399,st)
      delta.subVectors(wagon.position,engine.anchor.position)
      hitch.position.copy(engine.anchor.position).addScaledVector(delta,.5);hitch.position.y+=.233
      hitch.scale.y=delta.length();hitch.quaternion.setFromUnitVectors(up,delta.normalize())
      const ang=engine.model.rotation.y
      for(let j=0;j<4;j++){
        const p=steam[j], u=(Math.abs(phase)*1.6+j/4)%1;p.visible=!paused;if(paused)continue
        const off=.455-.74*u
        p.position.set(engine.anchor.position.x+Math.cos(ang)*off,engine.anchor.position.y+1.147+u*.809,engine.anchor.position.z-Math.sin(ang)*off/st)
        p.scale.setScalar(.066+.085*u);p.material.opacity=.87*(1-u)
      }
    }
  }
}
