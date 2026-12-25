import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadProgress, saveProgress } from '../src/storage.js'

function deniedStorage() {
  return {
    getItem() { throw new Error('SecurityError') },
    setItem() { throw new Error('SecurityError') }
  }
}

function memStorage() {
  const map = new Map()
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, String(v)) }
  }
}

test('优先使用 localStorage 存取进度', () => {
  const env = { localStorage: memStorage(), sessionStorage: memStorage(), window: { name: '' } }
  assert.equal(saveProgress('k1', { opened: true, n: 2 }, env), 'local')
  assert.deepEqual(loadProgress('k1', env), { opened: true, n: 2 })
})

test('localStorage 被禁用时自动降级到 sessionStorage', () => {
  const env = { localStorage: deniedStorage(), sessionStorage: memStorage(), window: { name: '' } }
  assert.equal(saveProgress('k1', { opened: true, n: 3 }, env), 'session')
  assert.deepEqual(loadProgress('k1', env), { opened: true, n: 3 })
})

test('localStorage 和 sessionStorage 都被禁用时自动降级到 window.name，且多版本不串档', () => {
  const env = { localStorage: deniedStorage(), sessionStorage: deniedStorage(), window: { name: '' } }
  assert.equal(saveProgress('birthday', { opened: true, items: [{ id: 'milk' }] }, env), 'window')
  assert.equal(saveProgress('orig', { opened: false, items: [] }, env), 'window')
  assert.deepEqual(loadProgress('birthday', env), { opened: true, items: [{ id: 'milk' }] })
  assert.deepEqual(loadProgress('orig', env), { opened: false, items: [] })
})

test('所有存储接口都不可用时平滑退化到内存模式且不抛异常', () => {
  const blockedWin = {}
  Object.defineProperty(blockedWin, 'name', {
    get() { throw new Error('blocked') },
    set() { throw new Error('blocked') }
  })
  const env = { localStorage: deniedStorage(), sessionStorage: deniedStorage(), window: blockedWin }
  assert.equal(saveProgress('k1', { opened: true }, env), 'memory')
  assert.equal(loadProgress('k1', env), null)
})
