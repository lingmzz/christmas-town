import {test} from 'node:test'
import assert from 'node:assert/strict'
import {enable,pop} from '../src/audio.js'

// 记录 Web Audio 的调度，不使用测试机的扬声器。
function parameter(){
  return {
    setValueAtTime(value){this.value=value},
    setTargetAtTime(value){this.value=value},
    linearRampToValueAtTime(){},
    exponentialRampToValueAtTime(value){assert(value>0)}
  }
}
const sources=[]
const connect=target=>target
let ctx
class TestAudio {
  constructor(){ctx=this}
  currentTime=0
  sampleRate=44100
  state='suspended'
  resume(){this.state='running';return Promise.resolve()}
  createBuffer(){return {getChannelData:()=>new Float32Array(this.sampleRate)}}
  createGain(){return {connect,gain:parameter()}}
  createBiquadFilter(){return {connect,frequency:parameter(),Q:parameter()}}
  createBufferSource(){
    return {connect,start(t){this.from=t;sources.push(this)},stop(t){this.until=t}}
  }
  createOscillator(){return {...this.createBufferSource(),frequency:parameter()}}
}
test('音效按需启动，连点限频，静音清除后续声音，恢复后可再次交互',()=>{
  globalThis.window={AudioContext:TestAudio}
  enable(false)
  pop('ribbon')
  assert.equal(ctx,undefined)
  enable(true)
  assert.equal(ctx.state,'running')
  pop('rabbit')
  const count=sources.length
  assert(count>0 && sources.some(s=>s.from>0))
  for(let i=0;i<20;i++)pop('rabbit')
  assert.equal(sources.length,count)
  enable(false)
  assert(sources.every(s=>s.until<=.04))
  pop('reveal')
  assert.equal(sources.length,count)
  enable(true)
  for(const sound of ['ribbon','lid','unfold','sparkle','gear','launch','reveal','land','cat',
    'rabbit','cookie','tree','cottage','train','brake','starlight','turn','paper','tap']){
    const start=sources.length
    ctx.currentTime+=1
    pop(sound)
    const batch=sources.slice(start)
    assert(batch.length>0,sound)
    for(const s of batch){
      assert(s.from>=ctx.currentTime && s.until>s.from && s.until<ctx.currentTime+1.2,sound)
      s.onended()
    }
  }
  globalThis.document={hidden:true}
  const end=sources.length
  pop('gear')
  assert.equal(sources.length,end)
})

test('背景曲只启动一次，火车声跟随位置并在刹车或静音时淡出',async()=>{
  const audio=await import('../src/audio.js?scene')
  const gains=[]
  let pan
  globalThis.document={hidden:false}
  globalThis.window={AudioContext:class extends TestAudio{
    createGain(){
      const node=super.createGain()
      node.gain.cancelScheduledValues=()=>{}
      gains.push(node.gain)
      return node
    }
    createStereoPanner(){pan=parameter();return {pan,connect}}
    async decodeAudioData(bytes){return new Uint8Array(bytes)[0]}
  }}
  sources.length=0
  audio.configure({winter:'data:audio/mpeg;base64,AQ==',rails:'data:audio/mpeg;base64,Ag==',whistle:'data:audio/mpeg;base64,Aw=='})
  audio.enable(true)
  audio.enable(true)
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(sources.filter(s=>s.loop).map(s=>s.buffer),[1,2])
  const [master,music,rail]=gains
  assert(music.value>0)
  assert.equal(rail.value,0)
  audio.trainPosition(-1,.1)
  const far=rail.value
  assert(pan.value<0)
  audio.trainPosition(1,.9)
  assert(pan.value>0&&rail.value>far)
  audio.pop('train')
  audio.pop('train')
  assert.equal(sources.filter(s=>s.buffer===3).length,1)
  audio.pop('brake')
  assert.equal(rail.value,0)
  assert(sources.find(s=>s.buffer===3).until<.2)
  audio.pop('train')
  assert.equal(sources.filter(s=>s.buffer===3).length,2)
  audio.enable(false)
  assert.equal(master.value,0)
  audio.enable(true)
  assert(master.value>0)
  assert.equal(sources.filter(s=>s.loop).length,2)
})
