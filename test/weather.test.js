import test from 'node:test'
import assert from 'node:assert/strict'
import {weather} from '../src/winter.js'

function sampleSky(){
  const paths=[]
  const gradient={addColorStop(){}}
  const ctx={
    scale(){},clearRect(){},beginPath(){},arc(){},fill(){},fillRect(){},
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    moveTo(x,y){this.head=[x,y]},
    lineTo(x,y){paths.push([...this.head,x,y,this.globalAlpha])},
    stroke(){}
  }
  const canvas=()=>({getContext:()=>ctx})
  const sky=canvas()
  globalThis.document={querySelector:()=>sky}
  globalThis.devicePixelRatio=3
  const render=weather(canvas())
  return (t,w,h,reduce=false)=>{
    paths.length=0
    render(t,1,0,w,h,[false,true,false],reduce)
    return paths.slice()
  }
}

test('流星横竖屏切换后，尾迹始终沿星头来路延伸',()=>{
  const frame=sampleSky()
  for(const [w,h] of [[390,844],[844,390],[360,800],[768,1024],[1440,900]]){
    const before=frame(1,w,h),after=frame(1.04,w,h)
    assert.equal(before.length,6)
    before.forEach(([x,y,X,Y],i)=>{
      const dx=after[i][0]-x,dy=after[i][1]-y
      assert(dx<0&&dy>0)
      const cos=((x-X)*dx+(y-Y)*dy)/(Math.hypot(X-x,Y-y)*Math.hypot(dx,dy))
      assert(cos>.99999,w+'×'+h+' 尾迹偏差 '+Math.round(Math.acos(cos)*180/Math.PI)+'°')
    })
  }
})
test('减弱动态效果时流星保持静止',()=>{
  const frame=sampleSky()
  assert.deepEqual(frame(1,390,844,true),frame(2,390,844,true))
})
test('手机上流星最亮时不会被左右边缘截断',()=>{
  const frame=sampleSky()
  for(const [w,h] of [[390,844],[844,390]]){
    for(let i=0;i<100;i++){
      for(const [x,y,X,Y,alpha] of frame(i/100/.383,w,h)){
        if(alpha>.6)assert(x>=7&&x<=w-7&&y>=7&&y<h*.4,'亮点越界 '+[x,y])
      }
    }
  }
})
