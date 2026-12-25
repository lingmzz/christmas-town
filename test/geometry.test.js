import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {gifts} from '../src/gift.js'
import {dimensions} from '../src/collection.js'

// 造型检查只需要占位的光晕纹理，不依赖显卡或浏览器。
globalThis.document={createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){}
})})}
const {surprise}=await import('../src/friends.js')
const {village}=await import('../src/village.js')
const {makeBox}=await import('../src/box.js')

test('所有款式都能生成实体，旋转摆件的转轴正常',()=>{
  for(const {id} of gifts){
    const obj=surprise(id)
    const [size]=dimensions(id)
    obj.scale.setScalar(size)
    const box=new T.Box3().setFromObject(obj)
    const extent=box.getSize(new T.Vector3())
    assert(extent.toArray().every(value=>value>.25&&Number.isFinite(value)),id)
    if(['windmill','carousel','rink','starlight'].includes(id)){
      const axis=obj.userData.rotor
      assert(axis?.parent===obj&&axis.children.length>0,id)
    }
  }
})
test('真实礼盒有四块可展开的盒壁，大镇保留街灯和入口',()=>{
  const scene=new T.Scene()
  const box=makeBox(scene)
  assert.equal(box.panels.length,4)
  assert.equal(box.bands.length,4)
  const town=village(scene)
  assert(town.obstacles.length>10)
  assert(town.strings.children.length>10)
})

import {homes,inside,railRadius} from '../src/collection.js'
const {railway}=await import('../src/railway.js')

function vertices(group,relativeTo,fn){
  group.updateWorldMatrix(true,true)
  const inv=relativeTo.matrixWorld.clone().invert()
  group.traverse(o=>{
    if(!o.isMesh)return
    const matrix=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)
    const pos=o.geometry.attributes.position,v=new T.Vector3()
    for(let j=0;j<pos.count;j++)fn(v.fromBufferAttribute(pos,j).applyMatrix4(matrix),o)
  })
}
test('解开礼盒时的 41 个姿态，检查垂带、金边与环结是否切入盒盖',()=>{
  const box=makeBox(new T.Scene())
  for(let i=0;i<=40;i++){
    box.loosen(i/40,i%2?.011:-.011)
    for(const part of [...box.tails,box.bow]){
      vertices(part,box.lid,({x,y,z})=>{
        const a=Math.abs(x),b=Math.abs(z)
        assert(y>.295||Math.max(a,b)>1.715,'盒盖')
        assert(y>.379||Math.max(a,b)>1.755||Math.min(a,b)>.339,'交叉绑带')
      })
    }
  }
})
test('风车叶片背面清空屋檐，并在旋转一周内保持间隙',()=>{
  const mill=surprise('windmill'),rotor=mill.userData.rotor
  for(let j=0;j<24;j++){
    rotor.rotation.z=j*Math.PI/12
    vertices(rotor,mill,v=>assert(v.z>.91))
  }
})
test('各款式的实体外沿不超过预留空间，默认落点之间有间距并避开轨道',()=>{
  const slots=[]
  for(const {id} of gifts){
    const [x,z]=homes[id],[size,r]=dimensions(id)
    const model=surprise(id)
    vertices(model,model,(p,mesh)=>{
      const dy=id==='windmill'&&mesh.parent===model.userData.rotor?p.y-1.73:0
      assert(Math.hypot(p.x,p.z,dy)*size<=r,id)
    })
    assert(inside(x,z,r),id)
    if(id==='train')continue
    assert(Math.abs(Math.hypot(x,z)-railRadius)>r+.55,id)
    for(const b of slots)assert(Math.hypot(x-b.x,z-b.z)>r+b.r,id+' / '+b.id)
    slots.push({x,z,id,r})
  }
})
test('车头与车厢在横竖屏转弯时都沿轨道移动，点击可暂停',()=>{
  const track=railway(new T.Group())
  assert(!track.root.visible)
  const engine={anchor:new T.Group(),model:surprise('train')}
  for(const stretch of [1,1.346]){
    for(let i=0;i<200;i++){
      track.update(engine,.08,stretch)
      const a=engine.anchor.position,b=track.wagon.position
      assert(Math.abs(Math.hypot(a.x,a.z)-railRadius)<1e-6)
      assert(Math.abs(Math.hypot(b.x,b.z)-railRadius)<1e-6)
      assert(a.distanceTo(b)>1.3)
    }
  }
  track.toggle()
  const saved=engine.anchor.position.clone()
  track.update(engine,.1,1)
  assert(engine.anchor.position.equals(saved))
})
