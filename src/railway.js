import * as T from 'three'
import {railRadius as R} from './collection.js'
import {group,block,ball,cyl,ring,red,gold,pine,cream,wine,bake} from './clay.js'

// 轨道在广场外沿。车体的局部正 X 为车头，在圆弧上始终朝向切线。
export function railway(town){
  const root=group(town)
  const rails=group(root)
  for(const offset of [-.274,.274]){
    const rail=ring(rails,'#b88149',0,.078,0,R+offset,.036)
    rail.rotation.x=Math.PI/2
    rail.geometry=new T.TorusGeometry(R+offset,.036,8,144)
  }
  for(let j=0;j<64;j++){
    const a=j*Math.PI/32
    const sleeper=block(rails,'#a85846',R*Math.sin(a),.04,R*Math.cos(a),.149,.045,.823,.017)
    sleeper.rotation.y=a
  }
  bake(rails)
  const wagon=group(root), cart=group(wagon)
  cart.scale.setScalar(.769)
  block(cart,wine,0,.287,0,1.256,.14,.737)
  for(const k of [-1,1]){
    for(const end of [-1,1])cyl(cart,gold,k*.364,.14,end*.354,.143,.079).rotation.x=Math.PI/2
    block(cart,k<0?red:pine,k*.281,.626,0,.511,.538,.533)
    block(cart,cream,k*.281,.626,0,.129,.561,.56)
    ball(cart,gold,k*.281,.957,0,.098)
  }
  bake(cart)
  const steam=Array.from({length:4},()=>ball(root,new T.MeshBasicMaterial({color:cream,transparent:true,depthWrite:false}),0,0,0,.101))
  const hitch=cyl(root,wine,0,0,0,.041,1)
  const up=new T.Vector3(0,1,0),delta=new T.Vector3()
  root.visible=false
  let phase=.341, direction=1, paused=false
  function point(anchor,car,a,stretch){
    anchor.position.set(R*Math.sin(a),.113,R*Math.cos(a))
    anchor.scale.z=1/stretch
    car.rotation.y=Math.atan2(stretch*Math.sin(a),Math.cos(a))+(direction<0?Math.PI:0)
  }
  function update(engine,dt,stretch){
    if(!paused)phase+=direction*dt*.44
    point(engine.anchor,engine.model,phase,stretch)
    point(wagon,cart,phase-direction*.399,stretch)
    const angle=engine.model.rotation.y
    delta.subVectors(wagon.position,engine.anchor.position)
    hitch.position.copy(engine.anchor.position).addScaledVector(delta,.5)
    hitch.position.y+=.233
    hitch.scale.y=delta.length()
    hitch.quaternion.setFromUnitVectors(up,delta.normalize())
    for(const [j,p] of steam.entries()){
      const u=(Math.abs(phase)*1.6+j/4)%1
      p.visible=!paused
      p.position.copy(engine.anchor.position)
      const offset=.455-.74*u
      p.position.x+=Math.cos(angle)*offset
      p.position.z-=Math.sin(angle)*offset/stretch
      p.position.y+=1.147+u*.809
      p.scale.setScalar(.066+.085*u)
      p.material.opacity=.87*(1-u)
    }
  }
  return {root,wagon,update,get running(){return !paused},
    reset(){paused=false},reverse(){direction*=-1;paused=false},
    toggle(){paused=!paused;return paused}
  }
}
