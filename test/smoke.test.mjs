import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createRecoveryCodes,
  hashRecoveryCode,
  hashSecret,
  normalizeCode,
  verifyRecoveryCode,
  verifySecret,
} from '../lib/vault.js'
import { overlayRows } from '../lib/overlay.js'
import { resolveLang, stringsFor } from '../lib/i18n.js'
import * as plugin from '../index.js'

test('password hashes verify only the original secret', () => {
  const record = hashSecret('correct horse battery')
  assert.equal(verifySecret('correct horse battery', record), true)
  assert.equal(verifySecret('wrong password', record), false)
  assert.equal(verifySecret('correct horse battery', undefined), false)
  assert.equal(verifySecret('correct horse battery', { algo: 'scrypt' }), false)
  assert.equal(record.algo, 'scrypt')
  assert.ok(record.salt.length > 0)
})

test('recovery codes are unique, one-time shaped, and case-insensitive', () => {
  const codes = createRecoveryCodes()
  assert.equal(codes.length, 10)
  assert.equal(new Set(codes).size, 10)
  for (const code of codes) assert.match(code, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/)

  const stored = hashRecoveryCode(codes[3])
  assert.equal(verifyRecoveryCode(codes[3], stored), true)
  assert.equal(verifyRecoveryCode(codes[3].toLowerCase(), stored), true)
  assert.equal(verifyRecoveryCode(normalizeCode(codes[3]), stored), true)
  assert.equal(verifyRecoveryCode(codes[4], stored), false)
})

test('the overlay injects a style, a container, and a runnable script', () => {
  for (const lang of ['zh', 'en']) {
    const rows = overlayRows(stringsFor(lang))
    assert.deepEqual(rows.map(row => row.kind), ['style', 'html', 'script'])
    assert.ok(rows[0].text.includes('#dsh-workspace-lock'))
    assert.ok(rows[1].html.includes('id="dsh-workspace-lock"'))
    const script = rows[2].text
    assert.ok(!script.includes('${'), 'generated script must not keep template placeholders')
    assert.ok(script.includes('api/lock/state'))
    assert.ok(script.includes('data-action="copy"'))
    new Function(script) // must parse in the page
  }
})

test('language resolution falls back to Chinese', () => {
  assert.equal(resolveLang('zh-CN'), 'zh')
  assert.equal(resolveLang('en-US'), 'en')
  assert.equal(resolveLang(undefined), 'zh')
})

test('the host plugin exports the expected shape', () => {
  assert.equal(plugin.name, 'workspace-lock')
  assert.equal(typeof plugin.apply, 'function')
})
