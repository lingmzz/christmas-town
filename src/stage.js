import * as T from 'three'
import {group,mesh,shadow} from './clay.js'
import {makeBox} from './box.js'
import {pet,pets,surprise,house} from './friends.js'
import {village} from './village.js'
import {railway} from './railway.js'
import {catalog,dimensions,houses,inside,walkable,homes,railRadius} from './collection.js'
import {tree,machine} from './town.js'
import {paint,weather} from './winter.js'
import {greetings} from './gift.js'

const limit=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
const smooth=x=>T.MathUtils.smoothstep(x,0,1)
const mix=T.MathUtils.lerp
const ease=x=>1-(1-limit(x))**3
const tau=Math.PI*2
const machineX=2.594, machineZ=7.38
function lights(p) {
  const sky=new T.HemisphereLight(0xfff2eb,0xffd7e7,1.79)
  const sun=new T.DirectionalLight(0xffecd3,2.13)
  sun.position.set(-8,16,10)
  const rim=new T.DirectionalLight(0xffedbd,1.48)
  rim.position.set(3,5,-5)
  p.add(sky,sun,rim)
  return {sky,sun,rim}
}
export function stage(select,onMove,notify,onSound=()=>{},onTrain=()=>{}) {
  const canvas=document.querySelector('#scene'), hills=document.querySelector('#hills')
  const snow=weather(document.querySelector('#snow'))
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-5,5,5,-5,.1,86)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const {sky,sun,rim}=lights(scene)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-13,right:13,bottom:-13,top:13,near:.2,far:42})
  sun.shadow.bias=-.00035
  sun.shadow.normalBias=.022
  sun.shadow.radius=4
  const floor=mesh(scene,new T.PlaneGeometry(36,36),new T.ShadowMaterial({opacity:.139,color:'#55416f'}))
  floor.receiveShadow=true
  floor.castShadow=false
  floor.rotation.x=-Math.PI/2
  const box=makeBox(scene), town=group(scene)
  let w,h,mode=1,yaw=0,tilt=0,zoom=1,t=0,opened=false,opening=0,roll=0,party=0,pending,air,callback
  const actors=[],visitors=[],portraits={},models=new WeakMap()
  let drag=null,fx=[],focusX=0,focusZ=0,stretchX=1,stretchZ=1
  const marker=group(town)
  marker.visible=false
  const rimMat=new T.MeshBasicMaterial({color:'#188876',transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide})
  const halo=mesh(marker,new T.RingGeometry(.921,1,64),rimMat,0,.085,0)
  halo.rotation.x=-Math.PI/2
  halo.castShadow=false
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  function resize(){
    w=innerWidth;h=innerHeight
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2700000/(w*h))))
    renderer.setSize(w,h,false)
    paint(hills,w,h,mode)
  }
  function lighting(index) {
    mode=index
    sky.color.set(['#e2f1ff','#fff0ef','#c1caff'][index])
    sky.groundColor.set(['#ffe3cd','#ffcfd6','#ccabcd'][index])
    sky.intensity=[1.81,1.71,1.345][index]
    sun.color.set(['#fff4dc','#ffe1bd','#f8daeb'][index])
    sun.intensity=[2.22,2.108,1.47][index]
    rim.color.set(['#dff7ff','#ffedc4','#91fbff'][index])
    if(w)paint(hills,w,h,mode)
  }
  resize()
  window.addEventListener('resize',resize)
  const pickables=[]
  function actor(id,model,x,z,angle,size,say,r) {
    const isPet=!!pets[id]
    const anchor=group(town,x,0,z)
    const bounce=group(anchor)
    bounce.add(model)
    model.scale.setScalar(size)
    model.rotation.y=angle
    const a={id,model,anchor,bounce,size,say,r,isPet,angle,hit:-100,start:-100,wait:1+Math.random()*3,seed:Math.random()*12,home:[x,z]}
    model.traverse(o=>{if(o.isMesh)o.userData.owner=a})
    pickables.push(model)
    actors.push(a)
    if(isPet)visitors.push(a)
    shadow(anchor,0,0,r*3.52,r*2.72,.48)
    return a
  }
  const {strings,obstacles,grove}=village(town)
  const railwayLine=railway(town)
  let engine=null
  for(const {g,size} of grove){
    const a={id:'fir',say:greetings.grove,anchor:g,model:g,size,hit:-100}
    g.traverse(m=>{if(m.isMesh)m.userData.owner=a})
    pickables.push(g)
  }
  function effects(active){
    fx=active
    strings.visible=!!fx[0]
  }
  effects([])
  actor('tree',tree(),0,0,0,1.16,greetings.tree,1.667)
  const machineParts=machine()
  actor('machine',machineParts.model,machineX,machineZ,-.265,1.16,greetings.machine,.967)
  actor('cabin',house('#e7b583','#5b8b77'),-1.788,-7.145,.29,1,greetings.cabin,1.403)
  actor('cottage',house('#f695a2','#ac3b55'),1.704,-6.458,-.282,1,greetings.cottage,1.403)
  const starters=[actor('cat',pet('cat'),-1.535,1.879,.32,.95,greetings.cat,.581),actor('rabbit',pet('rabbit'),1.508,1.883,-.26,.95,greetings.rabbit,.581)]
  const friends=starters.map((a,j)=>{
    const clone=pet(a.id)
    scene.add(clone)
    clone.position.set(j?2.324:-2.33,0,1.301)
    clone.rotation.y=j?-.48:.48
    shadow(clone,0,0,2.351,1.576,.53)
    return clone
  })
  function makePortrait(id) {
    if(portraits[id])return portraits[id]
    const s=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.1,30)
    lights(s)
    const copy=group(s)
    // 只共享几何与材质，图鉴独立布光、取景。
    const preview=surprise(id)
    copy.add(preview)
    const bounds=new T.Box3().setFromObject(copy),span=bounds.getSize(new T.Vector3())
    copy.position.sub(bounds.getCenter(new T.Vector3()))
    const r=Math.max(span.x,span.y,span.z)*.621
    cam.left=cam.bottom=-r;cam.right=cam.top=r
    cam.updateProjectionMatrix()
    cam.position.set(2,2.6,8)
    cam.lookAt(0,0,0)
    const image=document.createElement('canvas')
    image.width=image.height=288
    const original=renderer.getSize(new T.Vector2())
    renderer.setSize(288,288,false)
    renderer.render(s,cam)
    image.getContext('2d').drawImage(canvas,0,0,288,288)
    renderer.setSize(original.x,original.y,false)
    preview.traverse(o=>{if(o.geometry&&o.material.vertexColors)o.geometry.dispose()})
    return portraits[id]=image.toDataURL()
  }
  function fits(a,x,z){
    if(!inside(x,z,a.r))return false
    const radius=Math.hypot(x,z)
    // 预留列车行驶净空，防止抽到火车时覆盖之前已摆好的物品。
    if(Math.abs(radius-railRadius)<a.r+.557)return false
    if(!a.isPet&&radius<railRadius)return false
    if(!a.isPet&&Math.abs(x)>4.45&&Math.abs(z-1.338)<a.r+.104)return false
    if(obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+a.r))return false
    return !actors.some(b=>b!==a&&b!==engine&&!b.isPet&&
      Math.hypot(b.anchor.position.x-x,b.anchor.position.z-z)<b.r+a.r)
  }
  // 点击灯柱旁、围栏边时吸附到邻近空地。不跨越街区或把物品扔到地图外。
  function landing(a,x,z){
    if(fits(a,x,z))return {x,z}
    if(!inside(x,z,-.28))return null
    for(let n=1;n<=10;n++)for(let j=0;j<24;j++){
      const X=x+n*.127*Math.sin(j*tau/24),Z=z+n*.127*Math.cos(j*tau/24)
      if(fits(a,X,Z))return {x:X,z:Z}
    }
    return null
  }
  function spawnFree(a,x,z){
    return fits(a,x,z)&&!visitors.some(b=>{
      if(a===b)return false
      const pt=b.item?.x!=null?b.item:{x:b.home[0],z:b.home[1]}
      return Math.hypot(pt.x-x,pt.z-z)<a.r+b.r
    })
  }
  function slot(a){
    const [X,Z]=homes[a.id]
    if(spawnFree(a,X,Z))return {x:X,z:Z}
    // 被用户移动过的摆件占用了预定位置，按距离就近找一个可用点。
    for(let n=1;n<=30;n++)for(let i=0;i<32;i++){
      const x=X+n*.19*Math.cos(i*tau/32),z=Z+n*.19*Math.sin(i*tau/32)
      if(spawnFree(a,x,z))return {x,z}
    }
    for(let z=8.7;z>-9.5;z-=.42)for(let x=-11.4;x<11.7;x+=.42)if(spawnFree(a,x,z))return {x,z}
  }
  function remove(item){
    const a=models.get(item)
    if(!a||!actors.includes(a))return
    a.anchor.removeFromParent()
    actors.splice(actors.indexOf(a),1)
    pickables.splice(pickables.indexOf(a.model),1)
    if(a.isPet)visitors.splice(visitors.indexOf(a),1)
    delete item.x;delete item.z;delete item.angle
    if(a===engine){railwayLine.root.visible=false;engine=null}
  }
  function addItem(item){
    let a=models.get(item)
    if(a&&actors.includes(a))return a
    const {id}=item
    if(!a){
      const [size,r]=dimensions(id)
      a=actor(id,surprise(id),0,0,item.angle??0,size,catalog.get(id).say,r)
      a.item=item
      models.set(item,a)
    }else{
      town.add(a.anchor)
      actors.push(a)
      if(a.isPet)visitors.push(a)
      pickables.push(a.model)
    }
    if(id==='train'){
      engine=a
      railwayLine.reset()
      railwayLine.root.visible=true
      railwayLine.update(engine,0,stretchZ)
      return a
    }
    const pt=Number.isFinite(item.x)&&Number.isFinite(item.z)&&fits(a,item.x,item.z)?item:slot(a)
    if(!pt){remove(item);return null}
    a.anchor.position.set(pt.x,0,pt.z)
    a.model.rotation.y=a.angle=item.angle??homes[id][2]
    a.model.position.y=0
    a.target=null
    return a
  }
  function savePlace(a){
    const {x,z}=a.anchor.position
    Object.assign(a.item,{x,z,angle:a.model.rotation.y})
    a.wait=6
    a.target=null
    a.home=[x,z]
    a.angle=a.model.rotation.y
    // 自由摆放优先。若宠物散步时原来的家被占了，给它另留一个刷新后出现的位置。
    for(const pet of visitors){
      if(pet===a||pet.item?.x==null)continue
      const {x:px,z:pz}=pet.item
      if(Math.hypot(x-px,z-pz)>=pet.r+a.r)continue
      let pt=null
      for(let i=0;i<60&&!pt;i++){
        const angle=i*2.4,r=pet.r+a.r+.05+i*.025
        const X=px+r*Math.sin(angle),Z=pz+r*Math.cos(angle)
        if(spawnFree(pet,X,Z))pt={x:X,z:Z}
      }
      pt??=slot(pet)
      if(pt){
        Object.assign(pet.item,pt)
        pet.home=[pt.x,pt.z]
        if(pet.anchor.position.distanceTo(a.anchor.position)<a.r+pet.r){
          pet.anchor.position.set(pt.x,0,pt.z)
          pet.target=null
        }
      }
    }
  }
  function land(item,animate=false){
    const a=addItem(item)
    if(a){
      if(a!==engine)savePlace(a)
      else Object.assign(item,{x:0,z:railRadius})
      if(animate){
        a.start=t
        a.landingSound=true
      }
      delete item.stored
    }else item.stored=true
    return !!a
  }
  function mark(a,valid=true){
    const {x,z}=a.anchor.position
    marker.position.set(x,0,z)
    marker.scale.setScalar(a.r*1.16)
    marker.visible=true
    rimMat.color.set(valid?'#128e7e':'#df3d4b')
  }
  function resetView(){
    yaw=tilt=focusX=focusZ=0;zoom=1
  }
  function open(done,immediate=false) {
    resetView()
    if(immediate){opened=true;done();return}
    opening=t+.001;callback=done
    if(!reduce)onSound('ribbon')
  }
  function draw(i,done) {
    resetView()
    roll=t+.001
    onSound('gear')
    pending=i
    callback=done
    const source=machineParts.balls[Math.floor(Math.random()*machineParts.balls.length)]
    air=new T.Group()
    scene.add(air)
    for(const m of source.children)air.add(new T.Mesh(m.geometry,m.material))
    air.visible=false
  }
  function showParty(){
    resetView()
    party=t+.001
    const byAngle=visitors.map(a=>{
      const {x,z}=a.anchor.position
      a.fromAngle=Math.atan2(x,z)
      a.fromRadius=Math.hypot(x,z)
      return a
    }).sort((a,b)=>a.fromAngle-b.fromAngle)
    const step=tau/byAngle.length
    const base=byAngle.reduce((sum,a,i)=>sum+a.fromAngle-step*i,0)/byAngle.length
    byAngle.forEach((a,i)=>a.partyAngle=base+step*i)
  }
  function poke(obj){
    obj.hit=t
    if(obj===engine){
      const paused=railwayLine.toggle()
      obj.say=paused?'到站啦，再点一下出发！':catalog.get('train').say
      onSound(paused?'brake':'train')
    }else onSound(obj.id)
    if(obj.id==='tree'||obj.id==='fir')snowburst(obj)
  }
  const flakes=Array.from({length:18},()=>{
    const m=new T.Mesh(new T.SphereGeometry(.066,8,6),new T.MeshBasicMaterial({color:0xfff4cb}))
    m.visible=false;scene.add(m);return m
  })
  let shimmering
  function snowburst(obj){
    shimmering={from:obj.anchor.getWorldPosition(new T.Vector3()),big:obj.id==='tree',time:t}
  }
  function updatePet(a,delta) {
    const pos=a.anchor.position
    const time=t+a.seed
    let moving=false
    const elapsed=t-party
    if(party){
      if(!Number.isFinite(a.fromRadius))return
      const k=a.partyAngle+elapsed*.43
      const radius=2.381
      pos.x=Math.sin(k)*radius
      pos.z=Math.cos(k)*radius
      a.angle=k+Math.sin(time*3)*.43
      moving=true
      a.target=null
    }else if(a.target){
      const dx=a.target.x-pos.x,dz=a.target.z-pos.z,dist=Math.hypot(dx,dz)
      if(dist<.051 || t>a.target.until){
        a.target=null;a.wait=1.3+Math.random()*3.6
        a.angle=a.look??0
      }else{
        a.angle=Math.atan2(dx,dz)
        const step=Math.min(dist,delta*(.61+.158*Math.sin(a.seed)))
        pos.x+=step*dx/dist;pos.z+=step*dz/dist
        moving=true
      }
    }else if((a.wait-=delta)<=0){
      // 在可行走的雪地选一个路点，优先拜访灯屋或附近的小伙伴。
      const neighbors=actors.filter(b=>houses.has(b.id))
      for(let i=0;i<24;i++){
        const dest=i<7&&neighbors.length?neighbors[Math.floor(Math.random()*neighbors.length)]:i<10?visitors[Math.floor(Math.random()*visitors.length)]:null
        const theta=Math.random()*tau
        const d=dest?dest.r+a.r+.21:1.22+Math.random()*10.47
        const x=(dest?.anchor.position.x??0)+Math.sin(theta)*d
        const z=(dest?.anchor.position.z??0)+Math.cos(theta)*d
        if((engine&&Math.abs(Math.hypot(x,z)-railRadius)<a.r+.558)||!walkable(pos.x,pos.z,x,z,a.r)||Math.hypot(x-pos.x,z-pos.z)<.76)continue
        const segment=new T.Line3(pos,new T.Vector3(x,0,z))
        if(obstacles.some(o=>{
          const point=new T.Vector3(o.x,0,o.z)
          return segment.closestPointToPoint(point,true,new T.Vector3()).distanceTo(point)<o.r+a.r-.04
        }))continue
        if(actors.some(b=>{
          if(a===b||b===engine)return false
          const pt=b.anchor.position
          const clearance=a.r+b.r-.048
          if(b.isPet)return Math.hypot(x-pt.x,z-pt.z)<clearance
          return segment.closestPointToPoint(pt,true,new T.Vector3()).distanceTo(pt)<Math.min(clearance,pos.distanceTo(pt)-.001)
        }))continue
        a.target={x,z,until:t+18}
        a.look=dest?theta+Math.PI:Math.random()*1.1-.55
        break
      }
      a.wait=.507
    }
    const turn=a.angle-a.model.rotation.y
    a.model.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,delta*6)
    const hop=moving?Math.abs(Math.sin(time*5.41))*(party?.235:.113):0
    a.model.position.y=hop
    a.model.rotation.z=moving?Math.sin(time*5.41)*.082:0
    a.model.userData.head.rotation.z=Math.sin(time*1.62)*.092
    a.model.userData.head.position.y=1.05+.023*Math.sin(time*3)
  }
  const ray=new T.Raycaster(), pointer=new T.Vector2(), touches=new Map()
  let moved=false,blocked=false
  function ground(e){
    pointer.set(e.clientX/w*2-1,1-e.clientY/h*2)
    ray.setFromCamera(pointer,camera)
    const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
    if(hit){hit.x/=stretchX;hit.z/=stretchZ}
    return hit
  }
  function shift(e){
    const point=ground(e)
    if(!point)return
    const {a,dx,dz}=drag
    // 短距离保留抓取点，跨街区时让指针直接指向脚下的落点。
    // 否则从屋顶抓起的物体会随视角产生数米的纵深误差。
    const grab=1-smooth(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)/74)
    const x=point.x+dx*grab,z=point.z+dz*grab
    const dest=landing(a,x,z)||landing(a,point.x,point.z)
    drag.valid=!!dest
    if(dest)a.anchor.position.set(dest.x,0,dest.z)
    mark(a,drag.valid)
  }
  function drop(cancel){
    if(!drag)return
    const {a,prev,valid}=drag
    if(cancel||!valid){
      a.anchor.position.copy(prev)
      if(!cancel)notify('这里放不下，换块空地试试')
    }else{
      savePlace(a)
      a.hit=t
      onMove('land')
    }
    drag=null
    marker.visible=false
  }
  function scaleAt(e,factor){
    if(!opened){zoom=limit(zoom*factor,.78,2.22);return}
    const p=ground(e)
    const next=limit(zoom*factor,1,3.5)
    if(p){
      const share=1-zoom/next
      focusX=limit(mix(focusX,p.x*stretchX,share),-11*stretchX,11*stretchX)
      focusZ=limit(mix(focusZ,p.z*stretchZ,share),-9*stretchZ,9*stretchZ)
    }
    zoom=next
    if(zoom===1)focusX=focusZ=0
  }

  function pick(e) {
    pointer.set(e.clientX/w*2-1,1-e.clientY/h*2)
    ray.setFromCamera(pointer,camera)
    if(!opened)return ray.intersectObject(box.root).length?box:null
    for(const hit of ray.intersectObjects(pickables,true)){
      if(hit.object.visible&&hit.object.userData.owner)return hit.object.userData.owner
    }
  }
  function distance(){
    const [a,b]=[...touches.values()]
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  // 双指开始时锁定中心点，即使一帧内收到多次移动事件也不会累计偏移。
  let pinch=null,pressTimer,heldTarget=null
  function pinchState(){
    const [a,b]=[...touches.values()]
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,distance())}
  }
  function beginPinch(){
    const m=pinchState()
    const center=ground({clientX:m.x,clientY:m.y})
    pinch={...m,zoom,focusX,focusZ,center,
      units:(camera.top-camera.bottom)/h,
      sin:Math.sin(yaw+(opened?.128:0)),cos:Math.cos(yaw+(opened?.128:0)),
      slope:Math.max(.14,-camera.getWorldDirection(new T.Vector3()).y)}
  }
  function movePinch(){
    const m=pinchState(),p=pinch
    zoom=limit(p.zoom*m.d/p.d,opened?1:.78,opened?3.6:2.2)
    if(!opened||!p.center)return
    const factor=p.zoom/zoom
    const dx=(m.x-p.x)*p.units*factor,dz=(m.y-p.y)*p.units*factor/p.slope
    const reach=Math.min(1,(zoom-1)*2.5)
    focusX=limit(mix(p.focusX,p.center.x*stretchX,1-factor)-dx*p.cos-dz*p.sin,-11*reach,11*reach)
    focusZ=limit(mix(p.focusZ,p.center.z*stretchZ,1-factor)+dx*p.sin-dz*p.cos,-9*stretchZ*reach,9*stretchZ*reach)
  }
  function cancelPress(){
    clearTimeout(pressTimer)
    heldTarget=null
  }
  function longPress(a){
    if(moved||blocked||touches.size!==1)return
    blocked=true
    if(a===engine){
      railwayLine.reverse()
      notify('小火车调头啦')
    }else{
      a.model.rotation.y+=Math.PI/4
      a.target=null
      a.hit=t
      savePlace(a)
      notify('已转向')
    }
    onMove(a===engine?'train':'turn')
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(opening||roll||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    const target=pick(e)
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,point:ground(e),target})
    moved=blocked=touches.size>1
    cancelPress()
    if(blocked){
      drop(true)
      beginPinch()
    }else if(target?.item){
      heldTarget=target
      pressTimer=setTimeout(()=>longPress(target),510)
    }
  }
  canvas.onpointermove=e=>{
    const p=touches.get(e.pointerId)
    if(!p){
      if(!touches.size&&e.pointerType==='mouse'){
        const a=pick(e)
        canvas.style.cursor=a?.item&&a!==engine?'move':a?'pointer':'grab'
      }
      return
    }
    const wasMoving=moved
    if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>(e.pointerType==='touch'?9:6)){
      moved=true
      cancelPress()
    }
    if(moved&&touches.size===1&&!blocked){
      if(!drag&&p.point&&p.target?.item&&p.target!==engine){
        const a=p.target, prev=a.anchor.position.clone()
        drag={a,prev,dx:prev.x-p.point.x,dz:prev.z-p.point.z,sx:p.sx,sy:p.sy,valid:true}
        a.target=null
      }
      if(drag)shift(e)
      else{
        const dx=e.clientX-(wasMoving?p.x:p.sx),dy=e.clientY-(wasMoving?p.y:p.sy)
        yaw-=dx*(e.pointerType==='touch'?.007:.008)
        const up=opened?-.323:-.132
        tilt=limit(tilt+dy*.0033,up,opened?.419:.46)
      }
    }
    p.x=e.clientX;p.y=e.clientY
    if(touches.size>1&&pinch)movePinch()
  }
  canvas.onpointerup=e=>{
    cancelPress()
    const p=touches.get(e.pointerId)
    touches.delete(e.pointerId)
    if(drag){shift(e);drop(false);return}
    if(!p||moved||blocked||touches.size||Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>9)return
    if(p.target)select(p.target===box?{id:'box'}:p.target)
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(touches.delete(e.pointerId)){drop(true);cancelPress();blocked=moved=true}
  }
  canvas.onwheel=e=>{
    e.preventDefault()
    if(!opening&&!roll&&!drag)scaleAt(e,Math.exp(-e.deltaY*.001))
  }
  canvas.ondblclick=e=>{if(!pick(e)&&!roll)resetView()}
  function zoomBy(factor){scaleAt({clientX:w/2,clientY:h/2},factor)}
  function project(a){
    const pt=a.anchor.getWorldPosition(new T.Vector3())
    pt.y=a.id==='tree'?5.52:a.isPet?1.82:2.32
    pt.project(camera)
    return [limit((pt.x+1)*w/2,112,w-112),limit((1-pt.y)*h/2,131,h-58)]
  }
  const trainPoint=new T.Vector3()
  let last=performance.now(),lastWeather=-1
  function frame(now){
    const dt=Math.min(.085,(now-last)/1000)
    last=now;t+=dt
    // 音效跟随画面跨过的动作节点，减弱动态效果时略去中间的细碎声。
    const step=dt*(reduce?4:1)
    const progress=opening?(t-opening)*(reduce?4:1):0
    if(opening){
      const prev=progress-step
      if(prev<.436&&progress>=.436)onSound('lid')
      if(!reduce&&prev<1.64&&progress>=1.64)onSound('unfold')
      if(prev<1.96&&progress>=1.96)onSound('sparkle')
    }
    if(opening&&progress>2.65){
      opened=true;opening=0
      callback()
    }
    const grow=opened?1:smooth((progress-1.09)/1.48)
    const portrait=w<h*.8
    const short=h<680&&h>605
    // 竖屏延伸南北两条街，保留同一套存档坐标。手办用逆缩放保持原比例。
    const phone=1-smooth((w/h-.51)/.28)
    stretchX=1
    stretchZ=1+.346*phone*grow
    const slope=mix(.286,mix(.492,.709,phone),grow)+tilt
    const bearing=yaw+grow*.128
    // 四片展开的纸板随视角重新投影，让全景始终留在标题和操作区之间。
    const ca=Math.abs(Math.cos(bearing)),sa=Math.abs(Math.sin(bearing))
    const sw=Math.sin(slope),cw=Math.cos(slope)
    const width=2*Math.max(12.14*ca*stretchX+4.4*sa*stretchZ,9.87*sa*stretchZ+4.4*ca*stretchX)
    const depth=Math.max(12.14*sa*stretchX+4.4*ca*stretchZ,9.87*ca*stretchZ+4.4*sa*stretchX)
    const top=Math.max(5.98*cw,depth*sw+2.144*cw)
    const bottom=depth*sw+.75*cw
    const head=portrait?.224:w<=h?.183:.151
    const foot=h<=605?.808:Math.min(.851,1-(h*.046+103)/h)
    const fit=Math.max((top+bottom)/(foot-head),width*h/w*1.044)
    const size=mix(fit,Math.max(17,25.9*h/w),smooth(zoom-1)*.64)
    const v=mix(Math.max((short?9:8.41)+Math.max(0,tilt)*2,6.88*h/w),size,grow)/zoom
    const y=mix(1.99,0,grow)
    camera.top=v/2;camera.bottom=-v/2
    camera.right=v*w/h/2;camera.left=-camera.right
    camera.position.set(focusX+Math.sin(bearing)*28*cw,y+28*sw,focusZ+Math.cos(bearing)*28*cw)
    camera.lookAt(focusX,y,focusZ)
    const center=mix(portrait?.016:.001,(head+foot-1)/2+(top-bottom)/(2*size),grow)
    camera.setViewOffset(w,h,0,-h*center,w,h)
    floor.position.y=-grow*.654-.003
    if(!opened||box.lid.visible){
      const untie=smooth(progress/.614),fly=ease((progress-.436)/1.34),fold=smooth((progress-.915)/.806)
      box.loosen(untie,reduce?0:.011*Math.sin(2.64*t))
      for(const band of box.bands){
        band.scale.x=1-.999*untie
        band.visible=!opened
      }
      box.lid.position.set(fly*3.4,2.25+fly*8,-fly*1.249)
      box.lid.rotation.z=-fly*1.301
      box.root.position.y=-.587*grow
      box.root.rotation.y=-.34*(1-grow)
      box.lid.visible=progress<1.367&&!opened
      box.panels.forEach((wall,i)=>{
        wall.rotation.x=(opened?1:fold)*Math.PI/2
        if(i%2)wall.scale.y=1+.425*grow
      })
      for(const [j,friend] of friends.entries()){
        friend.scale.setScalar((1-smooth((progress-.666)/.618))*[1.177,1.068][j])
        friend.rotation.z=(j?1:-1)*.057+Math.sin(t*1.8+j)*.023
        friend.position.y=reduce?0:Math.max(0,Math.sin(t*2.11+j*2.07))**12*.094
      }
    }
    friends.forEach(o=>o.visible=!opened&&progress<1.296)
    const scale=mix(1,2.72,grow)
    box.root.scale.set(scale*stretchX,scale,scale*stretchZ)
    town.visible=grow>.367
    town.scale.setScalar(mix(1/2.72,1,grow))
    town.scale.x*=stretchX;town.scale.z*=stretchZ
    town.scale.y*=Math.max(.001,smooth((grow-.367)/.633))
    town.position.y=.588*(1-grow)
    town.rotation.y=-.34*(1-grow)
    if(party&&t-party>19){
      party=0
      // 庆典结束，大家回自己的街区继续散步，避免都困在小火车内圈。
      for(const a of visitors){
        if(a===drag?.a)continue
        a.anchor.position.set(a.home[0],0,a.home[1])
        a.start=t-.546
        a.wait=1+Math.random()*3
      }
    }
    strings.visible=!!fx[0]||!!party
    if(engine)railwayLine.update(engine,dt,stretchZ)
    for(const {g,size} of grove){
      const a=g.children.find(o=>o.userData.owner)?.userData.owner
      if(!a)continue
      const age=t-a.hit
      const pulse=age<1?Math.sin(age*18)*Math.exp(-age*3)*.226:0
      g.rotation.z=pulse
      g.scale.set(size*(1-pulse*.5),size*(1+pulse),size*(1-pulse*.5)/stretchZ)
    }
    if(shimmering){
      const {from,time,big}=shimmering
      const u=limit((t-time)/1.04)
      for(const [j,m] of flakes.entries()){
        const a=j*2.4,r=(big?2.16:1.22)*Math.sqrt(u)
        m.visible=u<1
        m.scale.setScalar((1-u)*1.52)
        m.position.set(from.x+r*Math.cos(a),from.y+(big?4.42:1.82)+u*(j%4)*.39-u*u*2.21,from.z+r*Math.sin(a))
      }
      if(u>=1)shimmering=null
    }
    if(town.visible)for(const a of actors){
      a.anchor.scale.set(1/stretchX,1,1/stretchZ)
      const held=a===drag?.a
      if(a.isPet&&opened&&!held&&a!==heldTarget)updatePet(a,dt)
      const rotor=a.model.userData.rotor
      if(rotor&&!reduce)rotor.rotation[a.id==='windmill'?'z':'y']=t*(a.id==='carousel'?.662:1.16)
      const elapsed=t-a.hit
      const bounce=elapsed<1?Math.sin(elapsed*17)*Math.exp(-elapsed*4)*(a.isPet?.194:.097):0
      const drop=limit((t-a.start)/.675)
      if(a.landingSound&&drop>=.83){
        a.landingSound=false
        if(!held)onSound(a===engine?'train':'land')
      }
      a.bounce.position.y=(1-drop)**2*3.81+Math.abs(bounce)*.68+(held?.32+.055*Math.sin(5*t):0)
      a.bounce.scale.set(1-bounce*.501,1+bounce,1-bounce*.501)
      if(drop<1)a.bounce.scale.multiplyScalar(.166+.834*ease(drop))
      a.bounce.rotation.z=bounce*.55
    }
    if(roll){
      const u=(t-roll)*(reduce?4:1)
      const turn=ease(u/.77)
      machineParts.knob.rotation.z=-turn*tau
      if(!reduce&&u<.596&&Math.floor(turn*8)>Math.floor(ease((u-step)/.77)*8))onSound('gear')
      for(const c of machineParts.balls)c.position.y=c.userData.start.y+Math.sin(u*24+c.rotation.z)*.143*(1-smooth(u))
      if(u>.596){
        if(u-step<=.596)onSound('launch')
        const l=limit((u-.596)/.651)
        air.visible=true
        air.position.set(machineX*(1-smooth(l)),.63+2.26*l+2.35*Math.sin(l*Math.PI),machineZ+1-l*5.53)
        air.rotation.z=l*tau
        air.scale.setScalar(1+4*l)
      }
      if(u>=1.266){
        roll=0;scene.remove(air)
        callback(pending)
      }
    }
    if(opened&&!party){
      // 两只小家伙相向而行时各让半步，新房屋落地也会腾出位置。
      for(const a of visitors)for(const b of actors){
        if(a===b||a===drag?.a||b===engine)continue
        const p=a.anchor.position,q=b.anchor.position
        const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)
        const overlap=a.r+b.r-d
        if(overlap>0){
          const push=overlap*(b.isPet?.535:1)
          const x=p.x+(d?push*dx/d:push),z=p.z+(d?push*dz/d:0)
          if(inside(x,z,a.r))p.set(x,0,z)
        }
      }
    }
    if(opened&&!party)for(const a of visitors){
      if(a===drag?.a)continue
      const p=a.anchor.position
      for(const o of obstacles){
        const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)
        if(d>=a.r+o.r||d<.00001)continue
        const k=(a.r+o.r)/d
        if(inside(o.x+dx*k,o.z+dz*k,a.r))p.set(o.x+dx*k,0,o.z+dz*k)
      }
      const r=Math.hypot(p.x,p.z)
      if(engine&&Math.abs(r-railRadius)<a.r+.532){
        p.setLength(railRadius+Math.sign(r-railRadius||1)*(a.r+.542))
        a.target=null
      }
    }
    renderer.render(scene,camera)
    if(t-lastWeather>.029){
      if(engine&&town.visible&&!engine.landingSound&&railwayLine.running){
        engine.anchor.getWorldPosition(trainPoint).project(camera)
        onTrain(limit(trainPoint.x,-1,1),limit((1-trainPoint.y)/2))
      }else onTrain(null)
      snow(reduce?0:t,mode,party?t-party:0,w,h,fx,reduce)
      lastWeather=t
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return {lighting,land,open,draw,poke,project,showParty,makePortrait,resetView,zoomBy,effects,remove}
}
