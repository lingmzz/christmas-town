import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const red='#d33d4b', wine='#922d40', gold='#ffbe52', cream='#ffefce', pine='#438478', white='#fffafa', cocoa='#502e38'
const mats=new Map(), shapes=new Map()
export function material(c) {
  if(typeof c !== 'string') return c
  if(!mats.has(c)) mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.56}))
  return mats.get(c)
}
export const lit = c => new T.MeshBasicMaterial({color:c})
export const lamp = lit('#fff3a5')
export function add(p,o,x=0,y=0,z=0) {
  o.position.set(x,y,z)
  p.add(o)
  return o
}
export const group=(p,...xyz)=>add(p,new T.Group(),...xyz)
export function mesh(p,geo,c,...xyz) {
  const m=add(p,new T.Mesh(geo,material(c)),...xyz)
  m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial
  return m
}
function cache(key,build) {
  if(!shapes.has(key)) shapes.set(key,build())
  return shapes.get(key)
}
export function ball(p,c,x,y,z,a,b=a,d=a) {
  const o=mesh(p,cache(a>.28?'large':'small',()=>new T.SphereGeometry(1,a>.28?36:16,a>.28?24:12)),c,x,y,z)
  o.scale.set(a,b,d)
  return o
}
export function block(p,c,x,y,z,w,h,d,r=.06) {
  return mesh(p,cache([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,3,r)),c,x,y,z)
}
export function cyl(p,c,x,y,z,r,h,t=r) {
  return mesh(p,cache('c'+[r,h,t],()=>new T.CylinderGeometry(t,r,h,48)),c,x,y,z)
}
export function ring(p,c,x,y,z,r,w) {
  return mesh(p,cache('r'+[r,w],()=>new T.TorusGeometry(r,w,10,48)),c,x,y,z)
}
export function path(p,c,points,r) {
  const curve=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)))
  return mesh(p,new T.TubeGeometry(curve,Math.max(16,points.length*3),r,9,false),c)
}
export function star(p,c,x,y,z,r,n=5) {
  const geo=cache('star'+n,()=>{
    const shape=new T.Shape()
    for(let i=0;i<2*n;i++){
      const a=i*Math.PI/n, s=i%2?(n===4?.3:.54):1
      shape[i?'lineTo':'moveTo'](Math.sin(a)*s,Math.cos(a)*s)
    }
    shape.closePath()
    return new T.ExtrudeGeometry(shape,{depth:.18,bevelSize:.08,bevelThickness:.09,bevelSegments:3})
  })
  const o=mesh(p,geo,c,x,y,z)
  o.scale.setScalar(r)
  return o
}
function radial(glowing) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [at,alpha] of glowing?[[0,1],[.12,.72],[.35,.3],[1,0]]:[[0,.84],[.42,.53],[.76,.13],[1,0]]) g.addColorStop(at,'rgba(255,255,255,'+alpha+')')
  ctx.fillStyle=g
  ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}
const halo=radial(true), shade=radial(false)
export function glow(p,x,y,z,size,color='#ffae44',opacity=.7) {
  const s=add(p,new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,opacity,color,blending:T.AdditiveBlending,depthWrite:false})),x,y,z)
  s.scale.setScalar(size)
  s.renderOrder=3
  return s
}
export function shadow(p,x,z,width,depth,opacity=.46,y=.012) {
  const o=mesh(p,cache('floor',()=>new T.PlaneGeometry(1,1)),new T.MeshBasicMaterial({map:shade,color:'#663952',transparent:true,depthWrite:false,opacity}),x,y,z)
  o.rotation.x=-Math.PI/2
  o.scale.set(width,depth,1)
  return o
}
// 将同一静止组件上的小零件按材质合并，保留各组件的独立动画。
const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.54})
export function bake(root) {
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert(), parts=[]
  root.traverse(o=>{
    if(o.isMesh && o.material.isMeshStandardMaterial && !o.material.map && !o.material.vertexColors && !o.material.transparent) parts.push(o)
  })
  if(!parts.length)return root
  const chunks=parts.map(o=>{
    const g=o.geometry.clone()
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
    const n=g.attributes.position.count, color=new Float32Array(3*n)
    for(let i=0;i<n;i++)o.material.color.toArray(color,i*3)
    g.setAttribute('color',new T.BufferAttribute(color,3))
    o.removeFromParent()
    return g
  })
  mesh(root,mergeGeometries(chunks),clay)
  return root
}
export function sprig(p,x,y,z,s=1) {
  const g=group(p,x,y,z)
  g.scale.setScalar(s)
  for(const k of [-1,1]){
    ball(g,pine,k*.15,.07,0,.18,.075,.052).rotation.z=k*.52
    ball(g,red,k*.055,-.018,.06,.066)
  }
  ball(g,'#f24749',0,.07,.075,.062)
  return g
}
