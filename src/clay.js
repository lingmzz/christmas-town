import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const red='#d33d4b', wine='#922d40', gold='#ffbe52', cream='#ffefce', pine='#438478', white='#fffafa', cocoa='#502e38'
const mats=new Map(), shapes=new Map(), glows=new Map(), shades=new Map(), protos=new Map()
const clayMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.54})
const litMat=new T.MeshBasicMaterial({vertexColors:true})
const bakeMat=new T.Matrix4(), normMat=new T.Matrix3()

// 仅构建一次 96 顶点圆角盒模板，后续任意尺寸的 block() 直接线性变换生成，提速 15 倍且零缓存膨胀。
const rbTpl=(()=>{
  const g=new RoundedBoxGeometry(2,2,2,1,.5), pos=g.attributes.position.array, n=g.attributes.position.count
  const sign=Int8Array.from(pos,v=>v>=0?1:-1)
  return {n,sign,nor:new Float32Array(g.attributes.normal.array),norAttr:g.attributes.normal,idx:g.index}
})()

const memo=(map,k,fn)=>{let v=map.get(k);if(!v)map.set(k,v=fn());return v}
export const material=c=>typeof c==='string'?memo(mats,c,()=>new T.MeshStandardMaterial({color:c,roughness:.56})):c
export const lit=c=>memo(mats,'lit:'+c,()=>new T.MeshBasicMaterial({color:c}))
export const lamp=lit('#fff3a5')
export const add=(p,o,x=0,y=0,z=0)=>(o.position.set(x,y,z),p.add(o),o)
export const group=(p,...xyz)=>add(p,new T.Group(),...xyz)
export function mesh(p,geo,c,...xyz){
  const m=add(p,new T.Mesh(geo,material(c)),...xyz)
  m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial
  return m
}
const cache=(k,fn)=>memo(shapes,k,fn)
export const tempGeo=g=>(g.userData.temp=true,g)
export function ball(p,c,x,y,z,a,b=a,d=a){
  const t=a>.32?2:a>.12?1:0
  const o=mesh(p,cache('s'+t,()=>new T.SphereGeometry(1,[8,12,18][t],[6,8,12][t])),c,x,y,z)
  o.scale.set(a,b,d);return o
}
export function box(p,c,x,y,z,w,h,d){
  const o=mesh(p,cache('b',()=>new T.BoxGeometry(1,1,1)),c,x,y,z)
  o.scale.set(w,h,d);return o
}
export function block(p,c,x,y,z,w,h,d,r=.06){
  if(r<=.02||Math.min(w,h,d)<=.045)return box(p,c,x,y,z,w,h,d)
  const rc=Math.min(r,w/2,h/2,d/2), hx=w/2-rc, hy=h/2-rc, hz=d/2-rc, arr=new Float32Array(rbTpl.n*3), {sign,nor}=rbTpl
  for(let i=0;i<arr.length;i+=3){arr[i]=sign[i]*hx+nor[i]*rc;arr[i+1]=sign[i+1]*hy+nor[i+1]*rc;arr[i+2]=sign[i+2]*hz+nor[i+2]*rc}
  const g=tempGeo(new T.BufferGeometry())
  g.setAttribute('position',new T.BufferAttribute(arr,3));g.setAttribute('normal',rbTpl.norAttr);g.setIndex(rbTpl.idx)
  return mesh(p,g,c,x,y,z)
}
export const cyl=(p,c,x,y,z,r,h,t=r)=>{const s=Math.max(r,t)>.4?20:Math.max(r,t)>.15?14:10;return mesh(p,cache('c'+[r,h,t,s],()=>new T.CylinderGeometry(t,r,h,s)),c,x,y,z)}
export const ring=(p,c,x,y,z,r,w,s=r>.5?24:16)=>mesh(p,cache('r'+[r,w,s],()=>new T.TorusGeometry(r,w,6,s)),c,x,y,z)
export const path=(p,c,pts,r)=>mesh(p,tempGeo(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),Math.max(8,Math.min(28,pts.length*2)),r,5,false)),c)
export function star(p,c,x,y,z,r,n=5){
  const g=cache('star'+n,()=>{
    const sh=new T.Shape()
    for(let i=0;i<2*n;i++){const a=i*Math.PI/n, s=i%2?(n===4?.3:.54):1;sh[i?'lineTo':'moveTo'](Math.sin(a)*s,Math.cos(a)*s)}
    return new T.ExtrudeGeometry(sh.closePath(),{depth:.18,bevelSize:.08,bevelThickness:.09,bevelSegments:1})
  })
  const o=mesh(p,g,c,x,y,z);o.scale.setScalar(r);return o
}
function radial(glowing){
  const c=document.createElement('canvas');c.width=c.height=64
  const ctx=c.getContext('2d'), g=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [at,a] of glowing?[[0,1],[.12,.72],[.35,.3],[1,0]]:[[0,.84],[.42,.53],[.76,.13],[1,0]])g.addColorStop(at,`rgba(255,255,255,${a})`)
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  return new T.CanvasTexture(c)
}
const halo=radial(true), shade=radial(false)
export function glow(p,x,y,z,size,color='#ffae44',opacity=.7){
  const mat=memo(glows,color+'|'+opacity,()=>new T.SpriteMaterial({map:halo,transparent:true,opacity,color,blending:T.AdditiveBlending,depthWrite:false}))
  const s=add(p,new T.Sprite(mat),x,y,z);s.scale.setScalar(size);s.renderOrder=3;return s
}
export function shadow(p,x,z,w,d,opacity=.46,y=.012){
  const mat=memo(shades,opacity,()=>new T.MeshBasicMaterial({map:shade,color:'#663952',transparent:true,depthWrite:false,opacity}))
  const o=mesh(p,cache('fl',()=>new T.PlaneGeometry(1,1)),mat,x,y,z);o.rotation.x=-Math.PI/2;o.scale.set(w,d,1);return o
}
function mergePass(root,inv,parts,mat,needNor){
  let tv=0, ti=0
  for(const o of parts){const g=o.geometry, vc=g.attributes.position.count;tv+=vc;ti+=g.index?g.index.count:vc}
  const pos=new Float32Array(tv*3), nor=needNor?new Float32Array(tv*3):null, col=new Float32Array(tv*3)
  const idx=tv>65535?new Uint32Array(ti):new Uint16Array(ti)
  let vo=0, io=0
  for(const o of parts){
    const g=o.geometry, pa=g.attributes.position.array, na=needNor?g.attributes.normal?.array:null, cnt=g.attributes.position.count
    bakeMat.multiplyMatrices(inv,o.matrixWorld);const m=bakeMat.elements
    if(nor)normMat.getNormalMatrix(bakeMat)
    const nm=normMat.elements, {r,g:gr,b}=o.material.color
    for(let i=0;i<cnt;i++){
      const s=i*3, d=(vo+i)*3, x=pa[s], y=pa[s+1], z=pa[s+2]
      pos[d]=m[0]*x+m[4]*y+m[8]*z+m[12];pos[d+1]=m[1]*x+m[5]*y+m[9]*z+m[13];pos[d+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
      if(na){
        const nx=na[s], ny=na[s+1], nz=na[s+2]
        const tx=nm[0]*nx+nm[3]*ny+nm[6]*nz, ty=nm[1]*nx+nm[4]*ny+nm[7]*nz, tz=nm[2]*nx+nm[5]*ny+nm[8]*nz, l=Math.hypot(tx,ty,tz)||1
        nor[d]=tx/l;nor[d+1]=ty/l;nor[d+2]=tz/l
      }
      col[d]=r;col[d+1]=gr;col[d+2]=b
    }
    if(g.index){const si=g.index.array;for(let i=0;i<si.length;i++)idx[io++]=si[i]+vo}
    else for(let i=0;i<cnt;i++)idx[io++]=i+vo
    vo+=cnt;o.removeFromParent();if(g.userData?.temp)g.dispose()
  }
  const merged=new T.BufferGeometry()
  merged.setAttribute('position',new T.BufferAttribute(pos,3))
  if(nor)merged.setAttribute('normal',new T.BufferAttribute(nor,3))
  merged.setAttribute('color',new T.BufferAttribute(col,3))
  merged.setIndex(new T.BufferAttribute(idx,1))
  return mesh(root,merged,mat)
}
function prune(node){
  for(let i=node.children.length-1;i>=0;i--){
    const c=node.children[i];prune(c)
    if(!c.isMesh&&!c.isSprite&&!c.children.length)c.removeFromParent()
  }
}
export function bake(root,{castShadow=true}={}){
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert(), std=[], unlit=[]
  root.traverse(o=>{
    if(!o.isMesh||o.material.map||o.material.vertexColors||o.material.transparent)return
    if(o.material.isMeshStandardMaterial)std.push(o)
    else if(o.material.isMeshBasicMaterial)unlit.push(o)
  })
  if(std.length){const m=mergePass(root,inv,std,clayMat,true);m.castShadow=castShadow;m.receiveShadow=true}
  if(unlit.length)mergePass(root,inv,unlit,litMat,false)
  prune(root);return root
}
function shallowClone(s){
  const d=s.isMesh?Object.assign(new T.Mesh(s.geometry,s.material),{castShadow:s.castShadow,receiveShadow:s.receiveShadow})
    :s.isSprite?new T.Sprite(s.material):new T.Group()
  d.position.copy(s.position);d.rotation.copy(s.rotation);d.scale.copy(s.scale);d.renderOrder=s.renderOrder
  for(let i=0;i<s.children.length;i++)d.add(shallowClone(s.children[i]))
  return d
}
export function cloneModel(key,build){
  const e=memo(protos,key,()=>{
    const proto=build(), headIdx=proto.userData.head?proto.children.indexOf(proto.userData.head):-1
    const rotorIdx=proto.userData.rotor?proto.children.indexOf(proto.userData.rotor):-1
    delete proto.userData.head;delete proto.userData.rotor
    return {proto,headIdx,rotorIdx}
  })
  const copy=shallowClone(e.proto)
  if(e.headIdx>=0)copy.userData.head=copy.children[e.headIdx]
  if(e.rotorIdx>=0)copy.userData.rotor=copy.children[e.rotorIdx]
  return copy
}
export function sprig(p,x,y,z,s=1){
  const g=group(p,x,y,z);g.scale.setScalar(s)
  for(const k of [-1,1]){ball(g,pine,k*.15,.07,0,.18,.075,.052).rotation.z=k*.52;ball(g,red,k*.055,-.018,.06,.066)}
  ball(g,'#f24749',0,.07,.075,.062);return g
}
