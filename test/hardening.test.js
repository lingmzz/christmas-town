import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { restore, blank, effects } from '../src/collection.js'
import { buildPreset, resolveGift, exportStandaloneHtml } from '../src/custom.js'
import { paint, weather } from '../src/winter.js'
import * as audio from '../src/audio.js'

globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      createRadialGradient: () => ({ addColorStop() {} }),
      createLinearGradient: () => ({ addColorStop() {} }),
      fillRect() {}, fillText() {}, beginPath() {}, arc() {}, ellipse() {},
      fill() {}, stroke() {}, save() {}, restore() {}, translate() {}, scale() {},
      moveTo() {}, lineTo() {}, quadraticCurveTo() {}, clearRect() {}, drawImage() {}
    })
  })
}
const { surprise } = await import('../src/friends.js')
const { makeBox } = await import('../src/box.js')
const { tree } = await import('../src/town.js')

test('安全防注入：exportStandaloneHtml 彻底转义 script 闭合、HTML 注释、换行与行分隔符', () => {
  globalThis.window = { __GIFT_SINGLE__: { packed: 'AA==', favicon: 'data:image/svg+xml;base64,', body: '<div id="world"></div>' } }
  const html = exportStandaloneHtml({
    recipient: '小雪"\n--><script>alert(1)</script>',
    townName: '测试</script><!--小镇',
    intro: 'hello\u2028world\u2029',
    preset: 'christmas'
  })
  assert(!html.includes('</script><!--'))
  assert(!html.includes('<script>alert(1)'))
  assert(!html.includes('\u2028') && !html.includes('\u2029'))
  assert(html.includes('\\u003c/script\\u003e'))
})

test('安全防污染与容错：resolveGift 过滤非法类型、拒绝原型污染与超大 hash、兼容数组 gifts', () => {
  const prevLoc = globalThis.location
  const prevDoc = globalThis.document
  try {
    // 1. 超大非法 hash 应安全忽略
    globalThis.location = { hash: '#gift=' + 'A'.repeat(100000) }
    globalThis.document = { querySelector: () => null, getElementById: () => null }
    const base = { presetId: 'christmas', recipient: '', savePrefix: 't-', legacyPrefix: null, build: f => buildPreset('christmas', f) }
    const r1 = resolveGift(base)
    assert.equal(r1.customSource, null)
    assert.equal(r1.title, 'Merry Christmas')

    // 2. 嵌入式配置中包含非字符串字段、数组 gifts 及 __proto__ 键
    const malicious = JSON.stringify({
      recipient: '小雪',
      title: { bad: true },
      letter: ['有效段落', 123, null, '   '],
      gifts: [{ id: 'milk', heading: '新标题', text: 999 }],
      greetings: { cat: ['not-string'], rabbit: '自定义兔兔' }
    })
    globalThis.location = { hash: '' }
    globalThis.document = {
      querySelector: () => null,
      getElementById: id => id === 'gift-config' ? { textContent: malicious } : null
    }
    const r2 = resolveGift(base)
    assert.equal(r2.title, 'Merry Christmas')
    assert.deepEqual(r2.letter, ['有效段落'])
    assert.equal(r2.gifts.find(g => g.id === 'milk').heading, '新标题')
    assert.equal(typeof r2.gifts.find(g => g.id === 'milk').text, 'string')
    assert.equal(r2.greetings.rabbit, '自定义兔兔')
    assert.equal(typeof r2.greetings.cat, 'string')

    // 3. 手动改导出 HTML 的 meta[name=recipient] 时，自动跟随更新默认含名文案，同时保留用户自改字段
    const embedded = JSON.stringify({
      preset: 'christmas',
      recipient: '小雪',
      title: 'My Custom Title',
      intro: '送给 小雪 的圣诞礼物',
      townName: '小雪 的圣诞小镇',
      letter: buildPreset('christmas', '小雪').letter
    })
    globalThis.document = {
      querySelector: sel => sel === 'meta[name=recipient]' ? { content: '小红' } : null,
      getElementById: id => id === 'gift-config' ? { textContent: embedded } : null
    }
    const r3 = resolveGift(base)
    assert.equal(r3.friend, '小红')
    assert.equal(r3.title, 'My Custom Title')
    assert.equal(r3.townName, '小红 的圣诞小镇')
    assert.equal(r3.intro, '送给 小红 的圣诞礼物')
    assert(r3.letter.at(-1).includes('小红'))
  } finally {
    globalThis.location = prevLoc
    globalThis.document = prevDoc
  }
})

test('存档容错：restore 清洗 NaN 坐标、越界 pending/off/song 与残缺心愿条目', () => {
  assert.deepEqual(restore(null), blank())
  assert.deepEqual(restore('corrupt'), blank())
  assert.deepEqual(restore([]), blank())
  const s = restore({
    version: 3,
    opened: true,
    mode: 99,
    song: -5,
    pending: 999,
    off: [-1, 0, 0, 1, 99, 'bad'],
    items: [
      { id: 'bakery', x: NaN, z: 2, angle: Infinity },
      { id: 'milk', x: 1.5, z: -1, angle: 0.5, extra: 'ignore' },
      { id: 'unknown-id', x: 0, z: 0 }
    ],
    wishes: [
      { text: '   ' },
      { text: '健康平安' },
      { text: 'a'.repeat(200), date: '2026.12.25' }
    ]
  })
  assert.equal(s.mode, 1)
  assert.equal(s.song, 0)
  assert.equal(s.pending, null)
  assert.deepEqual(s.off, [0, 1])
  assert.equal(s.items.length, 2)
  assert.deepEqual(s.items[0], { id: 'bakery' })
  assert.deepEqual(s.items[1], { id: 'milk', x: 1.5, z: -1, angle: 0.5 })
  assert.equal(s.wishes.length, 2)
  assert.equal(s.wishes[0].date, '')
  assert.equal(s.wishes[1].text.length, 120)
  assert(s.off.every(i => i >= 0 && i < effects.length))
})

test('天气引擎边界：0 尺寸安全返回，极光无非法 7 位色值，减弱动效下手动烟花与心愿天灯仍能推进与消散', () => {
  const colors = []
  let drewWish = 0, drewStroke = 0
  const grad = { addColorStop(_, c) { colors.push(c) } }
  const ctx = {
    scale() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, fillRect() {},
    save() {}, restore() {}, createLinearGradient: () => grad, createRadialGradient: () => grad,
    moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    stroke() { drewStroke++ },
    fillText() { drewWish++ }
  }
  const prevDoc = globalThis.document
  const c = () => ({ getContext: () => ctx })
  try {
    globalThis.document = { querySelector: () => c() }
    globalThis.devicePixelRatio = 1
    const render = weather(c())
    // 0 尺寸不应抛异常
    render(1, 2, 0, 0, 0, [true, true, true], false)
    paint(c(), 0, 0, 2)
    // 极光色值均应为标准 8 位 hex (#rrggbbaa)
    render(1, 2, 0, 400, 300, [false, false, false], false)
    assert(colors.every(col => /^#[0-9a-f]{8}$/i.test(col)), '存在非法色值: ' + colors.find(col => !/^#[0-9a-f]{8}$/i.test(col)))
    // 减弱动效下手动放烟花与心愿天灯可随真实时间演进并正常消散
    render(10, 2, 0, 800, 600, [false, false, false], true)
    render.firework(0.5, 0.3)
    render.wishLantern(0.5, '心想事成')
    drewWish = 0; drewStroke = 0
    render(10.8, 2, 0, 800, 600, [false, false, false], true)
    assert(drewWish > 0 && drewStroke > 0, '减弱动效下用户触发的烟花与天灯应正常显示')
    drewWish = 0
    render(30, 2, 0, 800, 600, [false, false, false], true)
    assert.equal(drewWish, 0, '心愿天灯应在 13 秒后自动清理')
  } finally {
    globalThis.document = prevDoc
  }
})

test('音频容错：未启用时 stopSong 不抛错，异常曲目索引自动取模，播放结束释放节点', async () => {
  const mod = await import('../src/audio.js?hardening')
  assert.doesNotThrow(() => mod.stopSong())
  const sources = []
  const param = () => ({ setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { assert(v > 0) } })
  const connect = t => t
  class MockAudio {
    currentTime = 1; sampleRate = 44100; state = 'running'
    resume() { return Promise.resolve() }
    createBuffer() { return { getChannelData: () => new Float32Array(this.sampleRate) } }
    createGain() { return { connect, gain: { ...param(), cancelScheduledValues() {} } } }
    createBiquadFilter() { return { connect, frequency: param(), Q: param() } }
    createBufferSource() { return { connect, start() { sources.push(this) }, stop() {} } }
    createOscillator() { return { ...this.createBufferSource(), frequency: param() } }
  }
  const prevDoc = globalThis.document
  try {
    globalThis.document = { hidden: false }
    globalThis.window = { AudioContext: MockAudio }
    mod.enable(true)
    assert(mod.celebrate(-1) > 5)
    assert.equal(mod.isPlayingSong(), true)
    for (const s of sources) s.onended?.()
    assert.equal(mod.isPlayingSong(), false, '所有音符结束后音乐集合应已清空')
  } finally {
    globalThis.document = prevDoc
  }
})

test('3D 引擎：双通道合批、原型缓冲共享、独立变换节点与礼盒拆封后幂等释放', () => {
  const tr = tree()
  let meshes = 0
  tr.traverse(o => { if (o.isMesh) meshes++ })
  assert.equal(meshes, 2, '圣诞树应合批为 2 个网格（标准材质 + 自发光灯珠）')

  const m1 = surprise('carousel'), m2 = surprise('carousel')
  assert.notEqual(m1, m2)
  assert.notEqual(m1.userData.rotor, m2.userData.rotor)
  const g1 = [], g2 = []
  m1.traverse(o => { if (o.isMesh) g1.push(o.geometry) })
  m2.traverse(o => { if (o.isMesh) g2.push(o.geometry) })
  assert.deepEqual(g1, g2, '二次克隆应 100% 共享底层 BufferGeometry')

  const scene = new T.Scene()
  const b = makeBox(scene)
  assert(b.lid.parent === b.root)
  b.disposeLid()
  b.disposeLid()
  assert.equal(b.lid.parent, null, '拆盒后盒盖应已从场景摘除')
})
