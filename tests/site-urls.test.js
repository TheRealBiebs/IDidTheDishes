import test from 'node:test'
import assert from 'node:assert/strict'
import { publicRoot, legacyRoot, chipUrl, tokenFromSticker, isAppUrl } from '../src/site-urls.js'

const token = '00000000-0000-4000-8000-000000000001'
test('new chips use the custom domain and both generations of stickers still scan', () => {
  assert.equal(chipUrl(token), `https://chip-in.homes/?tag=${token}`)
  for (const root of [publicRoot, legacyRoot, 'https://www.chip-in.homes/']) {
    assert.equal(tokenFromSticker(`${root}?tag=${token}`), token)
    assert.equal(isAppUrl(`${root}?invite=${token}`), true)
  }
})
test('stickers reject lookalike domains, unrelated paths and malformed tokens', () => {
  for (const root of ['https://chip-in.homes.evil.example/', 'https://therealbiebs.github.io/another-app/', 'http://chip-in.homes/', 'https://chip-in.homes:444/', 'https://user@chip-in.homes/']) {
    assert.equal(tokenFromSticker(`${root}?tag=${token}`), null)
  }
  assert.equal(tokenFromSticker(`${publicRoot}?tag=bad`), null)
  assert.equal(tokenFromSticker('invalid'), null)
})
test('local previews can scan local stickers without trusting arbitrary hosting origins', () => {
  const url = `http://127.0.0.1:4173/?tag=${token}`
  assert.equal(tokenFromSticker(url, 'http://127.0.0.1:4173/'), token)
  assert.equal(tokenFromSticker(url), null)
  assert.equal(tokenFromSticker(`https://example.org/?tag=${token}`, 'https://example.org/'), null)
})
