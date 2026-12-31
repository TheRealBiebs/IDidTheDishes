import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

// Exercise the real lifecycle module against isolated native and auth adapters.
let fixture, revision = 0
const adapters = {
  '@capacitor/app': `export const App={addListener:async(n,f)=>{globalThis.nativeFixture.listeners[n]=f},getLaunchUrl:async()=>{globalThis.nativeFixture.launchReads++;return {url:globalThis.nativeFixture.launch}}}`,
  '@capacitor/browser': `export const Browser={close:async()=>{globalThis.nativeFixture.closed++}}`,
  './native': `export const isNative=true,isIOS=globalThis.nativeFixture.ios,appScheme='io.github.therealbiebs.ididthedishes:';export const stickerToken=u=>new URL(u).searchParams.get('tag');export const ChipInNative={addListener:async(n,f)=>{globalThis.nativeFixture.listeners[n]=f}}`,
  './supabase': `export const supabase={auth:{exchangeCodeForSession:async(code)=>{globalThis.nativeFixture.codes.push(code);return {error:globalThis.nativeFixture.authError}},startAutoRefresh:()=>{globalThis.nativeFixture.refreshing=true},stopAutoRefresh:()=>{globalThis.nativeFixture.refreshing=false}}}`,
  './native-push': `export const initializeNativePush=async(f)=>{globalThis.nativeFixture.pushHandler=f}`,
}
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.includes('/src/native-lifecycle.js')) {
      if (adapters[specifier]) return { url: `data:text/javascript,${encodeURIComponent(adapters[specifier])}#${revision}`, shortCircuit: true }
      if (specifier === './site-urls') return nextResolve('./site-urls.js', context)
    }
    return nextResolve(specifier, context)
  },
})
async function initialize({ ios = false, launch } = {}) {
  fixture = globalThis.nativeFixture = { ios, launch, launchReads: 0, closed: 0, codes: [], listeners: {}, errors: [], routes: [] }
  globalThis.location = { href: 'https://localhost/' }
  globalThis.history = { pushState: (_, __, url) => { location.href = url.href; fixture.routes.push(url.href) } }
  globalThis.PopStateEvent = class extends Event {}
  globalThis.window = { dispatchEvent: e => { if (e.type === 'native-error') fixture.errors.push(e.detail) } }
  const lifecycle = await import(`../src/native-lifecycle.js?test=${++revision}`)
  await lifecycle.initializeNative()
  return lifecycle
}
const tag = '00000000-0000-4000-8000-000000000001'
const canonical = `https://chip-in.homes/?tag=${tag}`

test('Android handles cold-launch and legacy stickers, deduplicating duplicate native callbacks', async () => {
  await initialize({ launch: canonical })
  assert.equal(fixture.launchReads, 1)
  assert.equal(new URL(location.href).searchParams.get('tag'), tag)
  await fixture.listeners.tagScanned({ url: canonical })
  assert.equal(fixture.routes.length, 1)
  await fixture.listeners.appUrlOpen({ url: `https://therealbiebs.github.io/IDidTheDishes/?tag=${tag}` })
  assert.equal(fixture.routes.length, 2)
  await fixture.listeners.appUrlOpen({ url: `https://evil.example/?tag=${tag}` })
  assert.equal(fixture.routes.length, 2)
  assert.deepEqual(fixture.errors, [])
})

test('iOS uses delivered launch events without replaying the cached launch URL', async () => {
  const lifecycle = await initialize({ ios: true, launch: canonical })
  assert.equal(fixture.launchReads, 0)
  assert.equal(fixture.routes.length, 0)
  await fixture.listeners.appUrlOpen({ url: `io.github.therealbiebs.ididthedishes://scan?tag=${tag}` })
  assert.equal(new URL(location.href).searchParams.get('tag'), tag)
  const scanned = []
  lifecycle.setNativeScanHandler(token => scanned.push(token))
  await fixture.listeners.appUrlOpen({ url: canonical })
  assert.deepEqual(scanned, [tag])
  assert.equal(fixture.routes.length, 1)
})

test('both native platforms preserve the auth callback, code exchange and refresh lifecycle', async () => {
  for (const ios of [false, true]) {
    await initialize({ ios })
    await fixture.listeners.appUrlOpen({ url: 'io.github.therealbiebs.ididthedishes://auth/callback?code=test-code' })
    assert.deepEqual(fixture.codes, ['test-code'])
    assert.equal(fixture.closed, 1)
    assert.equal(fixture.routes.length, 0)
    fixture.listeners.appStateChange({ isActive: true })
    assert.equal(fixture.refreshing, true)
    fixture.listeners.appStateChange({ isActive: false })
    assert.equal(fixture.refreshing, false)
    fixture.authError = new Error('Expired code')
    await fixture.listeners.appUrlOpen({ url: 'io.github.therealbiebs.ididthedishes://auth/callback?code=expired' })
    assert.deepEqual(fixture.errors, ['Expired code'])
  }
})
