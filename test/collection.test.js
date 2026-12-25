import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,catalog,hiddenId,restore,festive,unlocked,drawGift,walkable,inside,owned} from '../src/collection.js'
import {gifts} from '../src/gift.js'

test('每轮抽完即止，隐藏款只能落在第 10 至 16 抽',()=>{
  for(const target of [10,11,12,13,14,15,16]){
    const state=blank()
    for(let i=1;i<=gifts.length;i++){
      const id=drawGift(state,()=>i===target?0:.99999)
      assert(catalog.has(id))
      assert(!owned(state).includes(id))
      assert.equal(id===hiddenId,i===target)
      state.items.push({id})
    }
    assert.equal(drawGift(state),null)
    assert.equal(owned(state).length,gifts.length)
  }
  assert.equal(catalog.size,gifts.length)
})
test('摆件去重计数，宠物、隐藏款不计入 2、4、6 种门槛',()=>{
  const state=blank()
  for(const id of ['starlight','milk','mint','cabin','cabin'])state.items.push({id})
  assert.equal(unlocked(state),0)
  for(const [id,level] of [['bell',1],['sled',1],['rink',2],['tea',2],['market',3]]){
    state.items.push({id})
    assert.equal(unlocked(state),level)
  }
})
test('礼盒边界、四块展开的侧板以及缺角处的路径',()=>{
  for(const [x,z] of [[0,0],[10,0],[-10,0],[0,-8],[0,8],[4.2,0]]){
    assert(inside(x,z,1))
    assert(walkable(0,0,x,z,.5))
  }
  assert(!inside(5,5))
  assert(!inside(11.5,0,.5))
  assert(!walkable(10,0,0,8,.5))
})
test('保留旧庆典，合并历史重复款，新版保留布局、待领纸条和方向',()=>{
  const old=restore({opened:true,found:Array.from({length:12},(_,i)=>i),sound:false})
  assert.equal(old.celebrated,true)
  assert(festive(old))
  assert.equal(old.sound,false)
  const s=blank()
  s.items=[{id:'bakery',x:6,z:-2,angle:.79},{id:'train'}]
  s.pending=1
  s.off=[0]
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s)
  assert.deepEqual(restore({version:2,items:[{id:'bakery'},{id:'bakery'}]}).items,[{id:'bakery'}])
})
