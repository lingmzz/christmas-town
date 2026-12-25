import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getTimeMode, weather } from '../src/winter.js'
import { blank, restore } from '../src/collection.js'
import { buildPreset, presetList, encodeShareUrl, exportStandaloneHtml } from '../src/custom.js'
import { gifts as origGifts } from '../src/gift.js'
import * as audio from '../src/audio.js'

test('getTimeMode 按小时正确划分白天、傍晚与雪夜', () => {
  assert.equal(getTimeMode(new Date('2026-12-25T09:00:00')), 0)
  assert.equal(getTimeMode(new Date('2026-12-25T15:59:00')), 0)
  assert.equal(getTimeMode(new Date('2026-12-25T17:30:00')), 1)
  assert.equal(getTimeMode(new Date('2026-12-25T20:00:00')), 2)
  assert.equal(getTimeMode(new Date('2026-12-25T03:00:00')), 2)
})

test('weather 支持手动放烟花与星星邮筒心愿天灯', () => {
  let drewFirework = false, drewWish = false
  const gradient = { addColorStop() {} }
  const ctx = {
    scale() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, fillRect() {},
    save() {}, restore() {},
    createLinearGradient: () => gradient, createRadialGradient: () => gradient,
    moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    stroke() { drewFirework = true },
    fillText(txt) { if (String(txt).includes('平安')) drewWish = true }
  }
  const c = () => ({ getContext: () => ctx })
  globalThis.document = { querySelector: () => c() }
  globalThis.devicePixelRatio = 1
  const render = weather(c())
  render(1, 2, 0, 800, 600, [false, false, false], false)
  render.firework(0.5, 0.3)
  render.wishLantern(0.5, '平安顺遂')
  render(1.8, 2, 0, 800, 600, [false, false, false], false)
  assert(drewFirework, '应当绘制手动烟花')
  assert(drewWish, '应当绘制心愿天灯文字')
})

test('存档支持跟随时间、叮咚琴、八音盒曲目和心愿列表', () => {
  const s = blank()
  s.autoTime = true
  s.chime = false
  s.song = 2
  s.mode = 2
  s.wishes = [{ text: '明年去海边', date: '2026.12.25' }]
  const restored = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(restored, s)
})

test('3 套主题预设均保留全部 20 个模型编号，且支持链接编码和离线 HTML 导出', () => {
  const expectedIds = origGifts.map(g => g.id)
  assert.deepEqual(presetList.map(p => p.id), ['christmas', 'birthday', 'spring'])
  for (const { id } of presetList) {
    const preset = buildPreset(id, '小雪')
    assert(preset, `预设 ${id} 不存在`)
    assert.deepEqual(preset.gifts.map(g => g.id), expectedIds, `预设 ${id} 编号不一致`)
    assert(preset.letter.length >= 3)
  }
  const link = encodeShareUrl({ preset: 'birthday', recipient: '小雪', title: 'Happy Birthday' }, 'https://demo.example/?edit=1')
  assert(link.includes('#gift='))
  assert(!link.includes('edit=1'))

  globalThis.window = { __GIFT_SINGLE__: { packed: 'AA==', favicon: 'data:image/svg+xml;base64,', body: '<div id="world"></div>' } }
  const html = exportStandaloneHtml({ recipient: '小雪', townName: '测试</script>小镇', preset: 'spring' })
  assert(html.includes('<meta name="recipient" content="小雪">'))
  assert(html.includes('id="gift-config"'))
  assert(!html.includes('测试</script>小镇'), '必须转义脚本闭合标签')
})

test('八音盒包含 3 首曲目，叮咚琴与新音效正常工作', () => {
  assert.equal(audio.songs.length, 3)
  const sources = []
  const param = () => ({ setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { assert(v > 0) } })
  const connect = t => t
  let mockCtx
  class MockAudio {
    constructor() { mockCtx = this }
    currentTime = 1
    sampleRate = 44100
    state = 'running'
    resume() { return Promise.resolve() }
    createBuffer() { return { getChannelData: () => new Float32Array(this.sampleRate) } }
    createGain() { return { connect, gain: { ...param(), cancelScheduledValues() {} } } }
    createBiquadFilter() { return { connect, frequency: param(), Q: param() } }
    createBufferSource() { return { connect, start(t) { this.from = t; sources.push(this) }, stop(t) { this.until = t } } }
    createOscillator() { return { ...this.createBufferSource(), frequency: param() } }
  }
  globalThis.document = { hidden: false }
  globalThis.window = { AudioContext: MockAudio }
  audio.enable(true)
  audio.setChimeMode(true)
  for (const kind of ['firework', 'wish', 'shutter', 'lamp', 'bakery']) {
    const before = sources.length
    mockCtx.currentTime += 1
    audio.pop(kind, 3)
    assert(sources.length > before, kind)
  }
  for (let i = 0; i < audio.songs.length; i++) {
    const dur = audio.celebrate(i)
    assert(dur > 5, `曲目 ${i} 时长异常`)
    audio.stopSong()
  }
})
