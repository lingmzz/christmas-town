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

const limit=(x,min=0,max=1)=>Math.max(min,Math.min(max,x)), smooth=x=>T.MathUtils.smoothstep(x,0,1), mix=T.MathUtils.lerp, ease=x=>1-(1-limit(x))**3, tau=Math.PI*2
const lowItems=new Set(['rink','sled','giftpile','mail','snowman']), visitSpots=new Set(['bakery','cabin','cottage','market','carousel','rink'])
const dir16=Array.from({length:16},(_,j)=>[Math.sin(j*tau/16),Math.cos(j*tau/16)])
const srgbLut=Uint8Array.from({length:256},(_,i)=>Math.round((i/255<=.0031308?12.92*(i/255):1.055*(i/255)**(1/2.4)-.055)*255))
const dummy=new T.Object3D()

function lights(p){
  const sky=new T.HemisphereLight(0xfff2eb,0xffd7e7,1.79), sun=new T.DirectionalLight(0xffecd3,2.13), rim=new T.DirectionalLight(0xffedbd,1.48)
  sun.position.set(-8,16,10);rim.position.set(3,5,-5);p.add(sky,sun,rim);return {sky,sun,rim}
}
function texCanvas(size,draw){
  const c=Object.assign(document.createElement('canvas'),{width:size,height:size});draw(c.getContext('2d'))
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const makeEmoteTex=(sym,ring,fg)=>texCanvas(96,ctx=>{
  ctx.fillStyle='rgba(255,252,244,.92)';ctx.beginPath();ctx.arc(48,48,34,0,tau);ctx.fill()
  ctx.lineWidth=4;ctx.strokeStyle=ring;ctx.stroke();ctx.fillStyle=fg
  ctx.font='bold 38px "Segoe UI Symbol","Apple Color Emoji","Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(sym,48,50)
})
const makePawTex=()=>texCanvas(64,ctx=>{
  ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(32,39,12,10,0,0,tau);ctx.fill()
  for(const [x,y] of [[20,23],[32,18],[44,23]]){ctx.beginPath();ctx.arc(x,y,5.5,0,tau);ctx.fill()}
})
function makeRing(parent,inner,color,opacity,y,segs=36){
  const g=group(parent);g.visible=false
  const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
  const m=mesh(g,new T.RingGeometry(inner,1,segs),mat,0,y,0);m.rotation.x=-Math.PI/2;m.castShadow=false;return {g,mat}
}
const setInst=(inst,i,x,y,z,s,rx=0,rz=0)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,0,rz);dummy.scale.setScalar(s);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)}
function makePool(parent,geo,mat,count){
  const inst=new T.InstancedMesh(geo,mat,count)
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.frustumCulled=inst.castShadow=inst.receiveShadow=false
  for(let i=0;i<count;i++)setInst(inst,i,0,0,0,0)
  inst.instanceMatrix.needsUpdate=true;parent.add(inst);return inst
}
function renderPostcardCanvas(out,photo,{townName='我的圣诞小镇',title='Merry Christmas',caption='',dateText=''}={}){
  const W=1280, H=1040, pad=44, pW=W-pad*2, pH=H-pad-184
  if(out.width!==W||out.height!==H){out.width=W;out.height=H}
  const ctx=out.getContext('2d'), bg=ctx.createLinearGradient(0,0,0,H)
  bg.addColorStop(0,'#fffdf8');bg.addColorStop(1,'#f9efe1');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
  const frame=()=>{ctx.beginPath();ctx.roundRect?.(pad,pad,pW,pH,14)??ctx.rect(pad,pad,pW,pH)}
  ctx.save();frame();ctx.clip();ctx.drawImage(photo,pad,pad,pW,pH);ctx.restore()
  ctx.strokeStyle='#e8cda2';ctx.lineWidth=3;frame();ctx.stroke()
  const y=pad+pH
  ctx.fillStyle='#a63240';ctx.font='400 44px "Great Vibes",Georgia,serif';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(title,pad+8,y+66)
  ctx.fillStyle='#5f3d44';ctx.font='bold 28px "Microsoft YaHei","PingFang SC",sans-serif';ctx.fillText('✦ '+townName,pad+8,y+112)
  if(caption){ctx.fillStyle='#8c625b';ctx.font='600 20px "Microsoft YaHei","PingFang SC",sans-serif';ctx.fillText(caption.slice(0,36),pad+8,y+148)}
  ctx.save();ctx.translate(W-pad-82,y+92);ctx.rotate(-.14);ctx.strokeStyle='#c95b62';ctx.lineWidth=2.5
  ctx.beginPath();ctx.arc(0,0,50,0,tau);ctx.stroke();ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(0,0,41,0,tau);ctx.stroke();ctx.setLineDash([])
  ctx.fillStyle='#c95b62';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 24px sans-serif';ctx.fillText('❄',0,-14);ctx.font='bold 14px "Microsoft YaHei","PingFang SC",sans-serif';ctx.fillText('冬日纪念',0,10);ctx.font='bold 12px monospace';ctx.fillText(dateText,0,28)
  ctx.restore()
}

export function stage(select,onMove,notify,onSound=()=>{},onTrain=()=>{},onFollow=()=>{},{opened:startOpened=false,mode:startMode=1}={}){
  const canvas=document.querySelector('#scene'), hills=document.querySelector('#hills'), skyCv=document.querySelector('#sky'), snowCv=document.querySelector('#snow')
  const snow=weather(snowCv), renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-5,5,5,-5,.1,86)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
  const {sky,sun,rim}=lights(scene)
  sun.castShadow=true;sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-13,right:13,bottom:-13,top:13,near:.2,far:42})
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.026;sun.shadow.radius=2
  const floor=mesh(scene,new T.PlaneGeometry(36,36),new T.ShadowMaterial({opacity:.139,color:'#55416f'}))
  floor.receiveShadow=true;floor.castShadow=false;floor.rotation.x=-Math.PI/2
  const box=makeBox(scene,{openOnly:startOpened}), town=group(scene), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  town.visible=false

  let w=0,h=0,mode=startMode,yaw=0,tilt=0,zoom=1,t=0,opened=false,opening=0,roll=0,party=0,pending,air,callback
  let drag=null,fx=[],focusX=0,focusZ=0,stretchX=1,stretchZ=1,hovered=null,follow=null,lastSocial=0,modalOpen=false
  let lastHoverAt=0, pendingDragPt=null, shadowDirty=true, lastShadowAt=0, rafId=0, contextLost=false
  let bubbleTarget=null, bubbleEl=null, bubbleUntil=0, pawCursor=0, pawsActive=false, emoteCursor=0, shimmering=null
  let strings=null, obstacles=[], grove=[], railwayLine=null, engine=null, machineParts=null, machineActor=null, townBuilt=false
  const rollFrom=new T.Vector3(), rollTo=new T.Vector3(), actors=[], visitors=[], chimneys=[], portraits={}, models=new WeakMap()

  const {g:marker,mat:rimMat}=makeRing(town,.88,'#188876',.94,.088,48)
  const dot=mesh(marker,new T.CircleGeometry(.16,16),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.65,depthWrite:false}),0,.085,0);dot.rotation.x=-Math.PI/2;dot.castShadow=false
  const {g:snapMarker}=makeRing(town,.86,'#18a389',.48,.076), {g:hoverMarker,mat:hoverMat}=makeRing(town,.91,'#f4a738',.62,.072)

  // 3 组 InstancedMesh 粒子池（脚印 / 暖烟 / 雪花）：共 3 次 draw call
  const pawMat=new T.MeshBasicMaterial({map:makePawTex(),color:'#887ea8',transparent:true,opacity:.36,depthWrite:false})
  const pawInst=makePool(town,new T.PlaneGeometry(.24,.24),pawMat,48), paws=Array.from({length:48},()=>({x:0,z:0,a:0,born:-100}))
  const smokeInst=makePool(town,new T.SphereGeometry(.095,6,5),new T.MeshBasicMaterial({color:'#fff9f2',transparent:true,opacity:.42,depthWrite:false}),16)
  const flakeInst=makePool(scene,new T.SphereGeometry(.066,6,5),new T.MeshBasicMaterial({color:0xfff4cb}),16)
  const emoteTex={heart:makeEmoteTex('♥','#f49aa8','#e6546a'),note:makeEmoteTex('♪','#f4c56a','#d98424'),cocoa:makeEmoteTex('☕','#e8b382','#8d4b32')}
  const emotes=Array.from({length:8},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:emoteTex.heart,transparent:true,opacity:0,depthWrite:false}));s.visible=false;s.renderOrder=6;town.add(s);return {sprite:s,born:-100,x:0,y:0,z:0}})
  const spawnEmote=(kind,x,y,z)=>{if(reduce)return;const e=emotes[emoteCursor++%8];e.sprite.material.map=emoteTex[kind]||emoteTex.heart;e.sprite.material.needsUpdate=true;Object.assign(e,{x,y,z,born:t});e.sprite.visible=true}

  const resize=()=>{w=innerWidth;h=innerHeight;if(w<=0||h<=0)return;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1,Math.sqrt(1800000/(w*h))));renderer.setSize(w,h,false);paint(hills,w,h,mode)}
  function lighting(i){
    mode=i;sky.color.set(['#e2f1ff','#fff0ef','#c1caff'][i]);sky.groundColor.set(['#ffe3cd','#ffcfd6','#ccabcd'][i]);sky.intensity=[1.81,1.71,1.345][i]
    sun.color.set(['#fff4dc','#ffe1bd','#f8daeb'][i]);sun.intensity=[2.22,2.108,1.47][i];rim.color.set(['#dff7ff','#ffedc4','#91fbff'][i])
    pawMat.color.set(i===2?'#505b8e':'#887ea8');paint(hills,w,h,mode)
  }
  resize();window.addEventListener('resize',resize)

  function actor(id,model,x,z,angle,size,say,r){
    const isPet=!!pets[id], anchor=group(town,x,0,z), bounce=group(anchor);bounce.add(model);model.scale.setScalar(size);model.rotation.y=angle
    const a={id,model,anchor,bounce,size,say,r,isPet,angle,hit:-100,start:-100,wait:1+Math.random()*3,seed:Math.random()*12,home:[x,z],stepDist:0,pawSide:1,socialCd:4+Math.random()*5,active:true}
    model.traverse(o=>{if(o.isMesh)o.userData.owner=a});actors.push(a);if(isPet)visitors.push(a)
    if(houses.has(id))chimneys.push({a,phases:[0,.25,.5,.75].map(v=>v+Math.random()*.15)})
    shadow(anchor,0,0,r*3.52,r*2.72,.48);return a
  }
  function ensureTown(){
    if(townBuilt)return;townBuilt=true
    const built=village(town);strings=built.strings;obstacles=built.obstacles;grove=built.grove;strings.visible=!!fx[0]
    for(const it of grove){const a=it.a={id:'fir',say:greetings.grove,anchor:it.g,model:it.g,size:it.size,r:.85*it.size,hit:-100,active:true};it.g.traverse(m=>{if(m.isMesh)m.userData.owner=a})}
    actor('tree',tree(),0,0,0,1.16,greetings.tree,1.667)
    machineParts=machine();machineActor=actor('machine',machineParts.model,2.594,7.38,-.265,1.16,greetings.machine,.967)
    actor('cabin',house('#e7b583','#5b8b77'),-1.788,-7.145,.29,1,greetings.cabin,1.403);actor('cottage',house('#f695a2','#ac3b55'),1.704,-6.458,-.282,1,greetings.cottage,1.403)
    actor('cat',pet('cat'),-1.535,1.879,.32,.95,greetings.cat,.581);actor('rabbit',pet('rabbit'),1.508,1.883,-.26,.95,greetings.rabbit,.581);shadowDirty=true
  }
  const effects=active=>{fx=active;if(strings)strings.visible=!!fx[0]};effects([])
  const friends=startOpened?[]:['cat','rabbit'].map((id,j)=>{const c=pet(id);scene.add(c);c.position.set(j?2.324:-2.33,0,1.301);c.rotation.y=j?-.48:.48;shadow(c,0,0,2.351,1.576,.53);return c})
  if(startOpened)ensureTown()

  const pSize=256;let pRT, pBuf, pCv, pCtx, pImg, pScene, pCam, pHolder
  function makePortrait(id){
    if(portraits[id])return portraits[id]
    if(!pRT){
      pRT=new T.WebGLRenderTarget(pSize,pSize);pBuf=new Uint8Array(pSize*pSize*4)
      pCv=Object.assign(document.createElement('canvas'),{width:pSize,height:pSize});pCtx=pCv.getContext('2d');pImg=pCtx.createImageData(pSize,pSize)
      pScene=new T.Scene();lights(pScene);pHolder=group(pScene);pCam=new T.OrthographicCamera(-1,1,1,-1,.1,30);pCam.position.set(2,2.6,8);pCam.lookAt(0,0,0)
    }
    pHolder.clear();pHolder.position.set(0,0,0);pHolder.add(surprise(id))
    const b=new T.Box3().setFromObject(pHolder), span=b.getSize(new T.Vector3()), r=Math.max(span.x,span.y,span.z)*.621
    pHolder.position.sub(b.getCenter(new T.Vector3()));pCam.left=pCam.bottom=-r;pCam.right=pCam.top=r;pCam.updateProjectionMatrix()
    const ps=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;renderer.setRenderTarget(pRT);renderer.setClearColor(0,0)
    renderer.clear();renderer.render(pScene,pCam);renderer.readRenderTargetPixels(pRT,0,0,pSize,pSize,pBuf);renderer.setRenderTarget(null);renderer.shadowMap.enabled=ps;pHolder.clear()
    const dst=pImg.data, row=pSize*4
    for(let y=0;y<pSize;y++){const sr=(pSize-1-y)*row, dr=y*row;for(let x=0;x<row;x+=4){dst[dr+x]=srgbLut[pBuf[sr+x]];dst[dr+x+1]=srgbLut[pBuf[sr+x+1]];dst[dr+x+2]=srgbLut[pBuf[sr+x+2]];dst[dr+x+3]=pBuf[sr+x+3]}}
    pCtx.putImageData(pImg,0,0);return portraits[id]=pCv.toDataURL('image/png')
  }

  const hitsCircle=(ax,az,bx,bz,lim)=>{const dx=ax-bx, dz=az-bz;return dx*dx+dz*dz<lim*lim}
  function fits(a,x,z){
    if(!inside(x,z,Math.max(.32,a.r*.86)))return false
    const r2=x*x+z*z, pad=a.r*.88+.5, rMin=railRadius-pad, rMax=railRadius+pad
    if((r2>rMin*rMin&&r2<rMax*rMax)||(!a.isPet&&r2<railRadius*railRadius))return false
    if(!a.isPet&&!lowItems.has(a.id)&&Math.abs(x)>4.65&&Math.abs(x)<10.4&&Math.abs(z-1.338)<.62)return false
    for(const o of obstacles)if(hitsCircle(o.x,o.z,x,z,(o.r+a.r)*.85))return false
    for(const b of actors)if(b!==a&&b!==engine&&!b.isPet&&hitsCircle(b.anchor.position.x,b.anchor.position.z,x,z,(b.r+a.r)*.86))return false
    return true
  }
  function landing(a,x,z,rings=10){
    if(fits(a,x,z))return {x,z};if(!inside(x,z,-1.4))return null
    for(let n=1;n<=rings;n++)for(const [sx,sz] of dir16){const X=x+n*.21*sx, Z=z+n*.21*sz;if(fits(a,X,Z))return {x:X,z:Z}}
    return null
  }
  const spawnFree=(a,x,z)=>fits(a,x,z)&&visitors.every(b=>b===a||!hitsCircle(b.item?.x??b.home[0],b.item?.z??b.home[1],x,z,(a.r+b.r)*.9))
  function slot(a){
    const [X,Z]=homes[a.id];if(spawnFree(a,X,Z))return {x:X,z:Z}
    for(let n=1;n<=30;n++)for(let i=0;i<32;i++){const x=X+n*.19*Math.cos(i*tau/32), z=Z+n*.19*Math.sin(i*tau/32);if(spawnFree(a,x,z))return {x,z}}
    for(let z=8.7;z>-9.5;z-=.42)for(let x=-11.4;x<11.7;x+=.42)if(spawnFree(a,x,z))return {x,z}
  }
  const stopFollow=()=>{if(follow){follow=null;onFollow(null)}}, resetView=()=>{stopFollow();yaw=tilt=focusX=focusZ=0;zoom=1}
  function remove(item){
    const a=models.get(item);if(!a||!a.active)return
    if(follow===a)stopFollow();if(hovered===a){hovered=null;hoverMarker.visible=false}
    a.active=false;a.anchor.removeFromParent();actors.splice(actors.indexOf(a),1);if(a.isPet)visitors.splice(visitors.indexOf(a),1)
    delete item.x;delete item.z;delete item.angle;if(a===engine){if(railwayLine)railwayLine.root.visible=false;engine=null};shadowDirty=true
  }
  function addItem(item){
    ensureTown();let a=models.get(item);if(a&&a.active)return a
    const {id}=item
    if(!a){const [sz,r]=dimensions(id);a=actor(id,surprise(id),0,0,item.angle??0,sz,catalog.get(id).say,r);a.item=item;models.set(item,a)}
    else{a.active=true;town.add(a.anchor);actors.push(a);if(a.isPet)visitors.push(a)}
    shadowDirty=true
    if(id==='train'){const line=railwayLine||(railwayLine=railway(town));engine=a;line.reset();line.root.visible=true;line.update(engine,0,stretchZ);return a}
    const pt=Number.isFinite(item.x)&&Number.isFinite(item.z)&&fits(a,item.x,item.z)?item:slot(a)
    if(!pt){remove(item);return null}
    a.anchor.position.set(pt.x,0,pt.z);a.model.rotation.y=a.angle=item.angle??homes[id][2];a.model.position.y=0;a.target=null;return a
  }
  function savePlace(a){
    const {x,z}=a.anchor.position;Object.assign(a.item,{x,z,angle:a.model.rotation.y});a.wait=6;a.target=null;a.home=[x,z];a.angle=a.model.rotation.y;shadowDirty=true
    for(const p of visitors){
      if(p===a||p.item?.x==null||!hitsCircle(x,z,p.item.x,p.item.z,p.r+a.r))continue
      let pt=null
      for(let i=0;i<60&&!pt;i++){const ang=i*2.4, r=p.r+a.r+.05+i*.025, X=p.item.x+r*Math.sin(ang), Z=p.item.z+r*Math.cos(ang);if(spawnFree(p,X,Z))pt={x:X,z:Z}}
      pt??=slot(p)
      if(pt){Object.assign(p.item,pt);p.home=[pt.x,pt.z];if(p.anchor.position.distanceTo(a.anchor.position)<a.r+p.r){p.anchor.position.set(pt.x,0,pt.z);p.target=null}}
    }
  }
  function land(item,animate=false){
    const a=addItem(item)
    if(a){a!==engine?savePlace(a):Object.assign(item,{x:0,z:railRadius});if(animate){a.start=t;a.landingSound=true}delete item.stored}else item.stored=true
    return !!a
  }
  function mark(a,valid=true,snap=null){
    marker.position.set(a.anchor.position.x,0,a.anchor.position.z);marker.scale.setScalar(a.r*1.12);marker.visible=true;rimMat.color.set(valid?'#128e7e':'#df3d4b')
    snapMarker.visible=!valid&&!!snap;if(snapMarker.visible){snapMarker.position.set(snap.x,0,snap.z);snapMarker.scale.setScalar(a.r*1.06)}
  }
  function toggleTrainRide(){if(!engine||!opened)return false;if(follow===engine){resetView();return false}follow=engine;if(!railwayLine.running)railwayLine.toggle();onSound('train');onFollow(engine);return true}
  function open(done,immediate=false){ensureTown();resetView();if(immediate){opened=true;done();return}opening=t+.001;callback=done;if(!reduce)onSound('ribbon')}
  function draw(i,done){
    ensureTown();stopFollow();if(air){scene.remove(air);air=null}
    roll=t+.001;onSound('gear');pending=i;callback=done
    const b=yaw+.128, invZ=1/Math.max(1,zoom)
    machineActor.anchor.getWorldPosition(rollFrom);rollFrom.y=.65;rollFrom.z+=.8
    rollTo.set(focusX+Math.sin(b)*3.4*invZ,2.75/Math.sqrt(Math.max(1,zoom)),focusZ+Math.cos(b)*3.4*invZ)
    const src=machineParts.balls[Math.floor(Math.random()*machineParts.balls.length)]
    air=new T.Group();scene.add(air);for(const m of src.children)air.add(new T.Mesh(m.geometry,m.material));air.visible=false
  }
  function showParty(){
    resetView();party=t+.001;if(!visitors.length)return
    const byA=visitors.map(a=>{const {x,z}=a.anchor.position;a.fromAngle=Math.atan2(x,z);a.fromRadius=Math.hypot(x,z);return a}).sort((a,b)=>a.fromAngle-b.fromAngle)
    const step=tau/byA.length, base=byA.reduce((s,a,i)=>s+a.fromAngle-step*i,0)/byA.length
    byA.forEach((a,i)=>a.partyAngle=base+step*i)
  }
  function poke(obj){
    obj.hit=t
    if(obj===engine){const p=railwayLine.toggle();obj.say=p?'到站啦，再点一下出发！':catalog.get('train').say;onSound(p?'brake':'train')}
    else onSound(obj.id,Math.abs(Math.round((obj.anchor.position.x+obj.anchor.position.z)*.7))%8)
    if(obj.id==='tree'||obj.id==='fir')shimmering={from:obj.anchor.getWorldPosition(new T.Vector3()),big:obj.id==='tree',time:t}
  }

  const petEnd=new T.Vector3(), petPt=new T.Vector3(), petClose=new T.Vector3(), petSeg=new T.Line3()
  function updatePet(a,delta){
    const pos=a.anchor.position, time=t+a.seed;let moving=false
    if(party){if(!Number.isFinite(a.fromRadius))return;const k=a.partyAngle+(t-party)*.43;pos.x=Math.sin(k)*2.381;pos.z=Math.cos(k)*2.381;a.angle=k+Math.sin(time*3)*.43;moving=true;a.target=null}
    else if(a.target){
      const dx=a.target.x-pos.x, dz=a.target.z-pos.z, dist=Math.hypot(dx,dz)
      if(dist<.051||t>a.target.until){
        const vis=a.target.visitId;a.target=null;a.wait=1.5+Math.random()*3.4;a.angle=a.look??0
        if(vis&&t>a.socialCd){a.socialCd=t+10+Math.random()*6;a.hit=t;spawnEmote(vis==='market'||vis==='bakery'?'cocoa':vis==='carousel'||vis==='rink'?'note':'heart',pos.x,1.72,pos.z)}
      }else{
        a.angle=Math.atan2(dx,dz);const step=Math.min(dist,delta*(.61+.158*Math.sin(a.seed)))
        pos.x+=step*dx/dist;pos.z+=step*dz/dist;moving=true;a.stepDist+=step
        if(a.stepDist>.28){a.stepDist=0;a.pawSide*=-1;Object.assign(paws[pawCursor++%48],{x:pos.x+Math.cos(a.angle)*a.pawSide*.13,z:pos.z-Math.sin(a.angle)*a.pawSide*.13,a:-a.angle,born:t});pawsActive=true}
      }
    }else if((a.wait-=delta)<=0){
      const spots=actors.filter(b=>visitSpots.has(b.id))
      for(let i=0;i<20;i++){
        const dest=i<7&&spots.length?spots[Math.floor(Math.random()*spots.length)]:i<11?visitors[Math.floor(Math.random()*visitors.length)]:null
        const th=Math.random()*tau, d=dest?dest.r+a.r+.21:1.22+Math.random()*10.47, x=(dest?.anchor.position.x??0)+Math.sin(th)*d, z=(dest?.anchor.position.z??0)+Math.cos(th)*d
        if((engine&&Math.abs(Math.hypot(x,z)-railRadius)<a.r+.558)||!walkable(pos.x,pos.z,x,z,a.r)||Math.hypot(x-pos.x,z-pos.z)<.76)continue
        petEnd.set(x,0,z);petSeg.set(pos,petEnd);let bad=false
        for(const o of obstacles){petPt.set(o.x,0,o.z);if(petSeg.closestPointToPoint(petPt,true,petClose).distanceTo(petPt)<o.r+a.r-.04){bad=true;break}}
        if(bad)continue
        for(const b of actors){
          if(a===b||b===engine)continue;const pt=b.anchor.position, clr=a.r+b.r-.048
          if(b.isPet?Math.hypot(x-pt.x,z-pt.z)<clr:petSeg.closestPointToPoint(pt,true,petClose).distanceTo(pt)<Math.min(clr,pos.distanceTo(pt)-.001)){bad=true;break}
        }
        if(bad)continue
        a.target={x,z,until:t+18,visitId:dest&&!dest.isPet?dest.id:null};a.look=dest?th+Math.PI:Math.random()*1.1-.55;break
      }
      a.wait=.507
    }
    const turn=a.angle-a.model.rotation.y
    a.model.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,delta*6)
    a.model.position.y=moving?Math.abs(Math.sin(time*5.41))*(party?.235:.113):0;a.model.rotation.z=moving?Math.sin(time*5.41)*.082:0
    a.model.userData.head.rotation.z=Math.sin(time*1.62)*.092;a.model.userData.head.position.y=1.05+.023*Math.sin(time*3)
  }

  const ray=new T.Raycaster(), pointer=new T.Vector2(), touches=new Map()
  const groundPlane=new T.Plane(new T.Vector3(0,1,0),0), groundHit=new T.Vector3(), screenTmp=new T.Vector3(), sphereC=new T.Vector3(), dirTmp=new T.Vector3()
  let moved=false, blocked=false, pinch=null, pressTimer, heldTarget=null

  function ground(e,out=new T.Vector3()){pointer.set(e.clientX/w*2-1,1-e.clientY/h*2);ray.setFromCamera(pointer,camera);const hit=ray.ray.intersectPlane(groundPlane,out);if(hit){hit.x/=stretchX;hit.z/=stretchZ};return hit}
  function nearestByScreen(e,onlyItems,hitPxItem){
    const g=ground(e,groundHit);let bDrag=null, sDrag=Infinity, bAny=null, sAny=Infinity
    for(const a of actors){
      if(onlyItems&&!a.item)continue
      a.anchor.getWorldPosition(screenTmp);screenTmp.y=a.id==='tree'?2.2:.7;screenTmp.project(camera)
      const px=Math.hypot((screenTmp.x+1)*w/2-e.clientX,(1-screenTmp.y)*h/2-e.clientY), wd=g?Math.hypot(a.anchor.position.x-g.x,a.anchor.position.z-g.z):Infinity
      const lp=a.item?hitPxItem:26, lw=Math.max(a.r*1.12,.72)
      if(px<lp||wd<lw){const sc=Math.min(px/lp,wd/lw);if(a.item&&a!==engine){if(sc<sDrag){sDrag=sc;bDrag=a}}else if(sc<sAny){sAny=sc;bAny=a}}
    }
    return bDrag||bAny
  }
  function pick(e){
    pointer.set(e.clientX/w*2-1,1-e.clientY/h*2);ray.setFromCamera(pointer,camera)
    if(!opened)return ray.intersectObject(box.root).length?box:null
    const cands=[]
    for(const a of actors){a.anchor.getWorldPosition(sphereC);sphereC.y=a.id==='tree'?2.2:1.1;const r=a.r*1.75+1.1;if(ray.ray.distanceSqToPoint(sphereC)<=r*r)cands.push(a.model)}
    for(const {g,size} of grove){g.getWorldPosition(sphereC);sphereC.y=1.1*size;const r=size*1.6+.6;if(ray.ray.distanceSqToPoint(sphereC)<=r*r)cands.push(g)}
    let first=null, draggable=null
    if(cands.length)for(const hit of ray.intersectObjects(cands,true)){
      const own=hit.object.visible?hit.object.userData.owner:null;if(!own)continue
      if(!first)first=own;if(own.item&&!draggable){draggable=own;break}
    }
    if(draggable&&(first===draggable||first?.id==='fir'||!first?.item))return draggable
    return first&&first.id!=='fir'?first:nearestByScreen(e,true,e.pointerType==='touch'?34:26)||first
  }
  function shift(e){
    const pt=ground(e,groundHit);if(!pt)return
    const {a,dx,dz}=drag, grab=1-smooth(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)/64)
    const rx=limit(pt.x+dx*grab,-12.5,12.5), rz=limit(pt.z+dz*grab,-10.2,10.2)
    if(drag.lastX!=null&&Math.abs(rx-drag.lastX)<.025&&Math.abs(rz-drag.lastZ)<.025)return
    drag.lastX=rx;drag.lastZ=rz
    if(fits(a,rx,rz)){drag.valid=true;drag.dest={x:rx,z:rz};a.anchor.position.set(rx,0,rz);mark(a,true);return}
    const near=landing(a,rx,rz,10), ok=near&&(near.x-rx)**2+(near.z-rz)**2<.85
    drag.valid=!!ok;drag.dest=near;a.anchor.position.set(ok?near.x:rx,0,ok?near.z:rz);mark(a,!!ok,ok?null:near)
  }
  function drop(cancel){
    pendingDragPt=null;if(!drag)return
    const {a,prev,dest}=drag
    if(cancel||!dest){a.anchor.position.copy(prev);if(!cancel)notify('这里放不下，换块空地试试')}
    else{a.anchor.position.set(dest.x,0,dest.z);savePlace(a);a.hit=t;onMove('land')}
    drag=null;marker.visible=snapMarker.visible=false
  }
  function scaleAt(e,factor){
    if(!opened){zoom=limit(zoom*factor,.78,2.22);return}
    const p=ground(e,groundHit), next=limit(zoom*factor,1,3.5)
    if(p&&!follow){const sh=1-zoom/next;focusX=limit(mix(focusX,p.x*stretchX,sh),-11*stretchX,11*stretchX);focusZ=limit(mix(focusZ,p.z*stretchZ,sh),-9*stretchZ,9*stretchZ)}
    zoom=next;if(zoom===1&&!follow)focusX=focusZ=0
  }
  function rotateActor(a){
    if(!a?.item)return
    if(a===engine){railwayLine.reverse();notify('小火车调头啦');onMove('train');return}
    a.model.rotation.y+=Math.PI/4;a.angle=a.model.rotation.y;a.target=null;a.hit=t
    if(drag?.a!==a){savePlace(a);onMove('turn')}else onSound('turn');notify('已转向')
  }
  const pinchState=()=>{const [a,b]=[...touches.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}}
  function beginPinch(){stopFollow();const m=pinchState();pinch={...m,zoom,focusX,focusZ,center:ground({clientX:m.x,clientY:m.y}),units:(camera.top-camera.bottom)/h,sin:Math.sin(yaw+(opened?.128:0)),cos:Math.cos(yaw+(opened?.128:0)),slope:Math.max(.14,-camera.getWorldDirection(dirTmp).y)}}
  function movePinch(){
    const m=pinchState(), p=pinch;zoom=limit(p.zoom*m.d/p.d,opened?1:.78,opened?3.6:2.2);if(!opened||!p.center)return
    const f=p.zoom/zoom, dx=(m.x-p.x)*p.units*f, dz=(m.y-p.y)*p.units*f/p.slope, r=Math.min(1,(zoom-1)*2.5)
    focusX=limit(mix(p.focusX,p.center.x*stretchX,1-f)-dx*p.cos-dz*p.sin,-11*r,11*r);focusZ=limit(mix(p.focusZ,p.center.z*stretchZ,1-f)+dx*p.sin-dz*p.cos,-9*stretchZ*r,9*stretchZ*r)
  }
  const cancelPress=()=>{clearTimeout(pressTimer);heldTarget=null}, clearPointers=()=>{drop(true);cancelPress();touches.clear();pinch=null;moved=blocked=false}

  canvas.oncontextmenu=e=>{e.preventDefault();if(opened&&!opening&&!roll&&!drag){const a=pick(e);if(a?.item)rotateActor(a)}}
  window.addEventListener('keydown',e=>{if((e.key==='r'||e.key==='R')&&!modalOpen&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){const tg=drag?.a||hovered;if(tg?.item)rotateActor(tg)}})
  window.addEventListener('blur',clearPointers)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;notify('渲染上下文恢复中…')})
  canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;shadowDirty=true;resize()})
  canvas.onpointerdown=e=>{
    if(opening||roll||e.button!==0)return
    canvas.setPointerCapture(e.pointerId);const target=pick(e)
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,point:ground(e),target});moved=blocked=touches.size>1;cancelPress()
    if(blocked){drop(true);if(touches.size===2)beginPinch()}
    else if(target?.item){heldTarget=target;pressTimer=setTimeout(()=>{if(!moved&&!blocked&&touches.size===1){blocked=true;rotateActor(target)}},420)}
  }
  canvas.onpointermove=e=>{
    const p=touches.get(e.pointerId)
    if(!p){
      if(!touches.size&&e.pointerType==='mouse'&&!modalOpen&&opened&&performance.now()-lastHoverAt>=45){
        lastHoverAt=performance.now();const a=nearestByScreen(e,false,28)
        hovered=a?.item&&a!==engine?a:null;hoverMarker.visible=!!hovered&&!drag
        if(hovered){hoverMarker.position.set(hovered.anchor.position.x,0,hovered.anchor.position.z);hoverMarker.scale.setScalar(hovered.r*1.08)}
        canvas.style.cursor=hovered?'move':a?'pointer':(mode===2&&e.clientY<h*.7||mode===1&&e.clientY<h*.45)?'crosshair':'grab'
      }
      return
    }
    const was=moved;if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>(e.pointerType==='touch'?8:5)){moved=true;cancelPress()}
    if(moved&&touches.size===1&&!blocked){
      if(!drag&&p.point&&p.target?.item&&p.target!==engine){
        const a=p.target, prev=a.anchor.position.clone();let dx=prev.x-p.point.x, dz=prev.z-p.point.z
        const gm=Math.max(.35,a.r*.65), gl=Math.hypot(dx,dz);if(gl>gm){dx=dx*gm/gl;dz=dz*gm/gl}
        drag={a,prev,dx,dz,sx:p.sx,sy:p.sy,valid:true,dest:{x:prev.x,z:prev.z},lastX:null,lastZ:null};a.target=null;hoverMarker.visible=false
      }
      if(drag)pendingDragPt={clientX:e.clientX,clientY:e.clientY}
      else{stopFollow();yaw-=(e.clientX-(was?p.x:p.sx))*(e.pointerType==='touch'?.007:.008);tilt=limit(tilt+(e.clientY-(was?p.y:p.sy))*.0033,opened?-.323:-.132,opened?.419:.46)}
    }
    p.x=e.clientX;p.y=e.clientY;if(touches.size>=2&&pinch)movePinch()
  }
  canvas.onpointerup=e=>{
    cancelPress();const p=touches.get(e.pointerId);touches.delete(e.pointerId)
    if(touches.size===2){beginPinch();return}
    if(drag){shift(e);drop(false);return}
    if(!p||moved||blocked||touches.size||Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>9)return
    if(p.target){select(p.target===box?{id:'box'}:p.target);return}
    if(opened&&(mode===2&&e.clientY<h*.72||mode===1&&e.clientY<h*.46)){snow.firework(e.clientX/w,e.clientY/h);onSound('firework')}
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(touches.delete(e.pointerId)){drop(true);cancelPress();blocked=moved=true;if(touches.size===2)beginPinch()}}
  canvas.onwheel=e=>{e.preventDefault();if(!opening&&!roll&&!drag)scaleAt(e,Math.exp(-e.deltaY*.001))}
  canvas.ondblclick=e=>{if(roll)return;const tg=pick(e);if(!tg)resetView();else if(tg===engine)toggleTrainRide();else if(tg.isPet){follow=tg;onFollow(tg);notify('正在跟着小家伙逛小镇')}}

  const project=a=>{const pt=a.anchor.getWorldPosition(screenTmp);pt.y=a.id==='tree'?5.52:a.isPet?1.82:2.32;pt.project(camera);return [limit((pt.x+1)*w/2,112,w-112),limit((1-pt.y)*h/2,131,h-58)]}
  function capturePhoto(){
    renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera)
    const pW=1192, pH=812, out=Object.assign(document.createElement('canvas'),{width:pW,height:pH}), ctx=out.getContext('2d'), sr=w/h, dr=pW/pH
    for(const el of [hills,skyCv,canvas,snowCv]){
      if(!el?.width||!el?.height)continue
      const [sx,sy,sw,sh]=sr>dr?[(el.width-el.height*dr)/2,0,el.height*dr,el.height]:[0,(el.height-el.width/dr)/2,el.width,el.width/dr]
      ctx.drawImage(el,sx,sy,sw,sh,0,0,pW,pH)
    }
    return out
  }
  const pushOut=(p,qx,qz,sum,scale,r)=>{const dx=p.x-qx, dz=p.z-qz, d2=dx*dx+dz*dz;if(d2>=sum*sum||d2<1e-10)return;const d=Math.sqrt(d2), push=(sum-d)*scale, x=p.x+push*dx/d, z=p.z+push*dz/d;if(inside(x,z,r))p.set(x,0,z)}

  const trainPoint=new T.Vector3()
  let last=performance.now(), lastWeather=-1, lastModalRender=0
  function frame(now){
    if(document.hidden){rafId=0;return}
    rafId=requestAnimationFrame(frame);if(contextLost)return
    if(modalOpen&&!opening&&!roll){if(now-lastModalRender<110)return;lastModalRender=now}
    const dt=Math.min(.085,(now-last)/1000);last=now;t+=dt
    if(drag&&pendingDragPt){shift(pendingDragPt);pendingDragPt=null}

    const step=dt*(reduce?4:1), prog=opening?(t-opening)*(reduce?4:1):0
    if(opening){
      const prev=prog-step
      if(prev<.436&&prog>=.436)onSound('lid')
      if(!reduce&&prev<1.64&&prog>=1.64)onSound('unfold')
      if(prev<1.96&&prog>=1.96)onSound('sparkle')
      if(prog>2.65){opened=true;opening=0;box.disposeLid();friends.forEach(f=>f.removeFromParent());friends.length=0;shadowDirty=true;callback()}
    }
    const grow=opened?1:smooth((prog-1.09)/1.48), portrait=w<h*.8, short=h<680&&h>605, phone=1-smooth((w/h-.51)/.28)
    stretchX=1;stretchZ=1+.346*phone*grow
    if(follow&&opened&&!opening&&!roll&&!party){
      if(!follow.active)stopFollow()
      else{
        const k=1-Math.exp(-dt*4.8), fp=follow.anchor.position;focusX=mix(focusX,fp.x*stretchX,k);focusZ=mix(focusZ,fp.z*stretchZ,k)
        if(zoom<2.15)zoom=mix(zoom,2.48,k)
        if(follow===engine){const ty=Math.atan2(fp.x,fp.z)-.55;yaw+=Math.atan2(Math.sin(ty-yaw),Math.cos(ty-yaw))*Math.min(1,dt*2.4);tilt=mix(tilt,.08,k)}
      }
    }
    const slope=mix(.286,mix(.492,.709,phone),grow)+tilt, bearing=yaw+grow*.128
    const ca=Math.abs(Math.cos(bearing)), sa=Math.abs(Math.sin(bearing)), sw=Math.sin(slope), cw=Math.cos(slope)
    const width=2*Math.max(12.14*ca*stretchX+4.4*sa*stretchZ,9.87*sa*stretchZ+4.4*ca*stretchX), depth=Math.max(12.14*sa*stretchX+4.4*ca*stretchZ,9.87*ca*stretchZ+4.4*sa*stretchX)
    const top=Math.max(5.98*cw,depth*sw+2.144*cw), bottom=depth*sw+.75*cw
    const head=portrait?.224:w<=h?.183:.151, foot=h<=605?.808:Math.min(.851,1-(h*.046+103)/h)
    const size=mix(Math.max((top+bottom)/(foot-head),width*h/w*1.044),Math.max(17,25.9*h/w),smooth(zoom-1)*.64)
    const v=mix(Math.max((short?9:8.41)+Math.max(0,tilt)*2,6.88*h/w),size,grow)/zoom, y=mix(1.99,0,grow)
    camera.top=v/2;camera.bottom=-v/2;camera.right=v*w/h/2;camera.left=-camera.right
    camera.position.set(focusX+Math.sin(bearing)*28*cw,y+28*sw,focusZ+Math.cos(bearing)*28*cw);camera.lookAt(focusX,y,focusZ)
    camera.setViewOffset(w,h,0,-h*mix(portrait?.016:.001,(head+foot-1)/2+(top-bottom)/(2*size),grow),w,h);floor.position.y=-grow*.654-.003

    if(!opened){
      const untie=smooth(prog/.614), fly=ease((prog-.436)/1.34), fold=smooth((prog-.915)/.806)
      box.loosen(untie,reduce?0:.011*Math.sin(2.64*t));for(const b of box.bands){b.scale.x=1-.999*untie;b.visible=true}
      box.lid.position.set(fly*3.4,2.25+fly*8,-fly*1.249);box.lid.rotation.z=-fly*1.301;box.lid.visible=prog<1.367
      box.root.position.y=-.587*grow;box.root.rotation.y=-.34*(1-grow)
      box.panels.forEach((wall,i)=>{wall.rotation.x=fold*Math.PI/2;if(i%2)wall.scale.y=1+.425*grow})
      friends.forEach((f,j)=>{f.visible=prog<1.296;f.scale.setScalar((1-smooth((prog-.666)/.618))*[1.177,1.068][j]);f.rotation.z=(j?1:-1)*.057+Math.sin(t*1.8+j)*.023;f.position.y=reduce?0:Math.max(0,Math.sin(t*2.11+j*2.07))**12*.094})
    }
    const sc=mix(1,2.72,grow);box.root.scale.set(sc*stretchX,sc,sc*stretchZ);town.visible=grow>.367
    const ts=mix(1/2.72,1,grow);town.scale.set(ts*stretchX,ts*Math.max(.001,smooth((grow-.367)/.633)),ts*stretchZ);town.position.y=.588*(1-grow);town.rotation.y=-.34*(1-grow)

    if(party&&t-party>19){party=0;for(const a of visitors){if(a===drag?.a)continue;const s=landing(a,a.home[0],a.home[1],6)||slot(a)||{x:a.home[0],z:a.home[1]};a.anchor.position.set(s.x,0,s.z);a.start=t-.546;a.wait=1+Math.random()*3}}
    if(strings)strings.visible=!!fx[0]||!!party
    if(engine&&railwayLine)railwayLine.update(engine,dt,stretchZ)
    for(const {g,size:gs,a} of grove){const age=t-a.hit, p=age<1?Math.sin(age*18)*Math.exp(-age*3)*.226:0;g.rotation.z=p;g.scale.set(gs*(1-p*.5),gs*(1+p),gs*(1-p*.5)/stretchZ)}
    if(shimmering){
      const {from,time,big}=shimmering, u=limit((t-time)/1.04)
      for(let j=0;j<16;j++){const ang=j*2.4, r=(big?2.16:1.22)*Math.sqrt(u);setInst(flakeInst,j,from.x+r*Math.cos(ang),from.y+(big?4.42:1.82)+u*(j%4)*.39-u*u*2.21,from.z+r*Math.sin(ang),u<1?(1-u)*1.52:0)}
      flakeInst.instanceMatrix.needsUpdate=true;if(u>=1)shimmering=null
    }
    if(town.visible&&!reduce&&chimneys.length){
      let idx=0
      for(const {a,phases} of chimneys){
        const ap=a.anchor.position, ang=a.model.rotation.y, ca0=Math.cos(ang), sa0=Math.sin(ang)
        for(const ph of phases){
          if(idx>=16)break
          if(!a.active)setInst(smokeInst,idx++,0,0,0,0)
          else{const u=(t*.26+ph)%1, lx=.496+Math.sin(u*5+a.seed)*.12+u*.22, lz=-.282+Math.cos(u*4+a.seed)*.09-u*.1;setInst(smokeInst,idx++,ap.x+(lx*ca0+lz*sa0)*a.size,(2.14+u*1.28)*a.size,ap.z+(-lx*sa0+lz*ca0)*a.size,(.45+u*.95)*Math.sin(u*Math.PI))}
        }
      }
      smokeInst.instanceMatrix.needsUpdate=true
    }
    if(hoverMarker.visible&&hovered){hoverMarker.position.set(hovered.anchor.position.x,0,hovered.anchor.position.z);hoverMat.opacity=.44+.22*Math.sin(t*5.5)}
    if(pawsActive){
      let any=false
      for(let i=0;i<48;i++){const p=paws[i], age=t-p.born;if(age>=5.5||age<0)setInst(pawInst,i,0,0,0,0);else{any=true;setInst(pawInst,i,p.x,.018,p.z,1-(age/5.5)**2,-Math.PI/2,p.a)}}
      pawInst.instanceMatrix.needsUpdate=true;pawsActive=any
    }
    for(const e of emotes){
      if(!e.sprite.visible)continue;const u=(t-e.born)/2.1;if(u>=1){e.sprite.visible=false;continue}
      e.sprite.position.set(e.x+Math.sin(u*5)*.08,e.y+u*.92,e.z);e.sprite.scale.setScalar(.62*(u<.18?ease(u/.18):1-.15*u));e.sprite.material.opacity=u<.15?u/.15:1-smooth((u-.65)/.35)
    }
    if(town.visible)for(const a of actors){
      const held=a===drag?.a;a.anchor.scale.set(1/stretchX,1,1/stretchZ)
      if(a.isPet&&opened&&!held&&a!==heldTarget)updatePet(a,dt)
      const rotor=a.model.userData.rotor;if(rotor&&!reduce)rotor.rotation[a.id==='windmill'?'z':'y']=t*(a.id==='carousel'?.662:1.16)
      const el=t-a.hit, bnc=el<1?Math.sin(el*17)*Math.exp(-el*4)*(a.isPet?.194:.097):0, drp=limit((t-a.start)/.675)
      if(a.landingSound&&drp>=.83){a.landingSound=false;if(!held)onSound(a===engine?'train':'land')}
      a.bounce.position.y=(1-drp)**2*3.81+Math.abs(bnc)*.68+(held?.36+.055*Math.sin(5*t):0)
      a.bounce.scale.set(1-bnc*.501,1+bnc,1-bnc*.501);if(drp<1)a.bounce.scale.multiplyScalar(.166+.834*ease(drp));a.bounce.rotation.z=bnc*.55
    }
    if(opened&&!party&&!reduce&&t-lastSocial>.45){
      lastSocial=t
      for(let i=0;i<visitors.length;i++){
        const a=visitors[i];if(a===drag?.a||t<a.socialCd)continue
        for(let j=i+1;j<visitors.length;j++){
          const b=visitors[j];if(b===drag?.a||t<b.socialCd)continue
          const pa=a.anchor.position, pb=b.anchor.position
          if(Math.hypot(pa.x-pb.x,pa.z-pb.z)<a.r+b.r+.62){
            a.target=b.target=null;a.wait=b.wait=2.5;a.angle=Math.atan2(pb.x-pa.x,pb.z-pa.z);b.angle=Math.atan2(pa.x-pb.x,pa.z-pb.z)
            a.hit=b.hit=t;a.socialCd=b.socialCd=t+12+Math.random()*8;spawnEmote(Math.random()<.7?'heart':'note',(pa.x+pb.x)/2,1.76,(pa.z+pb.z)/2);break
          }
        }
      }
    }
    if(roll){
      const u=(t-roll)*(reduce?4:1), turn=ease(u/.77);machineParts.knob.rotation.z=-turn*tau
      if(!reduce&&u<.596&&Math.floor(turn*8)>Math.floor(ease((u-step)/.77)*8))onSound('gear')
      for(const c of machineParts.balls)c.position.y=c.userData.start.y+Math.sin(u*24+c.rotation.z)*.143*(1-smooth(u))
      if(u>.596){
        if(u-step<=.596)onSound('launch')
        const l=limit((u-.596)/.651), sl=smooth(l), sz=Math.sqrt(Math.max(1,zoom))
        air.visible=true;air.position.set(mix(rollFrom.x,rollTo.x,sl),mix(rollFrom.y,rollTo.y,l)+2.1*Math.sin(l*Math.PI)/sz,mix(rollFrom.z,rollTo.z,sl));air.rotation.z=l*tau;air.scale.setScalar((1+3.6*l)/sz)
      }
      if(u>=1.266){roll=0;scene.remove(air);air=null;callback(pending)}
    }
    if(opened&&!party)for(const a of visitors){
      if(a===drag?.a)continue;const p=a.anchor.position
      for(const b of actors)if(a!==b&&b!==engine)pushOut(p,b.anchor.position.x,b.anchor.position.z,a.r+b.r,b.isPet?.535:1,a.r)
      for(const o of obstacles)pushOut(p,o.x,o.z,a.r+o.r,1,a.r)
      if(engine){const r=Math.hypot(p.x,p.z);if(Math.abs(r-railRadius)<a.r+.532){p.setLength(railRadius+Math.sign(r-railRadius||1)*(a.r+.542));a.target=null}}
    }
    if(shadowDirty||opening||drag||roll||(!modalOpen&&opened&&!reduce&&now-lastShadowAt>66)){renderer.shadowMap.needsUpdate=true;shadowDirty=false;lastShadowAt=now}
    renderer.render(scene,camera)
    if(bubbleTarget&&bubbleEl){
      if(now>bubbleUntil||!bubbleTarget.active){bubbleTarget=null;bubbleEl.hidden=true}
      else{const [bx,by]=project(bubbleTarget);bubbleEl.style.transform=`translate3d(${bx}px,${by}px,0) translate(-50%,-100%)`}
    }
    if(t-lastWeather>.032){
      if(engine&&railwayLine&&town.visible&&!engine.landingSound&&railwayLine.running){engine.anchor.getWorldPosition(trainPoint).project(camera);onTrain(limit(trainPoint.x,-1,1),limit((1-trainPoint.y)/2))}
      else onTrain(null)
      snow(t,mode,party?t-party:0,w,h,fx,reduce);lastWeather=t
    }
  }
  const wake=()=>{if(!document.hidden&&!rafId){last=performance.now();rafId=requestAnimationFrame(frame)}}
  document.addEventListener('visibilitychange',()=>{document.hidden?clearPointers():wake()});wake()

  return {
    lighting,land,open,draw,poke,project,showParty,getPortrait:id=>portraits[id]||null,makePortrait,resetView,
    zoomBy:f=>scaleAt({clientX:w/2,clientY:h/2},f),effects,remove,toggleTrainRide,stopFollow,
    hasTrain:()=>!!engine,isFollowing:()=>!!follow,launchWishLantern:text=>snow.wishLantern(.32+Math.random()*.36,text),
    capturePhoto,renderPostcard:renderPostcardCanvas,captureSnapshot:opts=>{const c=document.createElement('canvas');renderPostcardCanvas(c,capturePhoto(),opts);return c.toDataURL('image/png')},
    setModalOpen:v=>{modalOpen=!!v},setBubble:(obj,el,dur=2400)=>{bubbleTarget=obj;bubbleEl=el;bubbleUntil=obj?performance.now()+dur:0;if(!obj&&el)el.hidden=true}
  }
}
