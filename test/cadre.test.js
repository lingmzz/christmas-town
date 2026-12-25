import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as orig from '../src/gift.js'
import * as cadre from '../src/gift-cadre.js'

test('村干部版保留全部 20 个模型编号，且所有文案与原版完全不同、彼此不重复', () => {
  assert.deepEqual(cadre.gifts.map(g => g.id), orig.gifts.map(g => g.id))
  assert.notEqual(cadre.saveId, orig.saveId)
  assert.notEqual(cadre.intro, orig.intro)
  assert.notEqual(cadre.townName, orig.townName)
  assert.notEqual(cadre.gateLabel, orig.gateLabel)

  for (const key of Object.keys(orig.greetings)) {
    assert(cadre.greetings[key], `缺少 greetings.${key}`)
    assert.notEqual(cadre.greetings[key], orig.greetings[key], `greetings.${key} 与原版重复`)
  }

  const origHeadings = new Set(orig.gifts.map(g => g.heading))
  const origTexts = new Set(orig.gifts.map(g => g.text))
  const origSays = new Set(orig.gifts.map(g => g.say))
  const seenHeadings = new Set()
  const seenTexts = new Set()
  const seenSays = new Set()

  for (const g of cadre.gifts) {
    assert(!origHeadings.has(g.heading), `${g.id} heading 与原版重复`)
    assert(!origTexts.has(g.text), `${g.id} text 与原版重复`)
    assert(!origSays.has(g.say), `${g.id} say 与原版重复`)
    assert(!seenHeadings.has(g.heading), `${g.id} heading 内部重复`)
    assert(!seenTexts.has(g.text), `${g.id} text 内部重复`)
    assert(!seenSays.has(g.say), `${g.id} say 内部重复`)
    assert(g.say.length <= 14, `${g.id} 气泡过长 (${g.say.length}): ${g.say}`)
    seenHeadings.add(g.heading)
    seenTexts.add(g.text)
    seenSays.add(g.say)
  }

  assert.equal(cadre.letter.length, 4)
  const origLetter = new Set(orig.letter)
  for (const p of cadre.letter) {
    assert(p.trim().length > 20)
    assert(!origLetter.has(p), '信件段落与原版重复')
  }
})
