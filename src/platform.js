import { isStandalone } from './pwa'
import { rpc } from './api'
import config from './push-config.json'
import { isIOS, isNative, ChipInNative, publicRoot, stickerToken } from './native'
import { chipUrl } from './site-urls'
import { setNativeScanHandler } from './native-lifecycle'
import { enableNativePush, disableNativePush, hasNativePush } from './native-push'

export const siteRoot = () => isNative ? publicRoot : new URL(import.meta.env.BASE_URL, location.href).href
export const tagLink = chipUrl
export const inviteLink = code => `${publicRoot}?invite=${encodeURIComponent(code)}`

// Browser adapter. Future native NFC/push adapters can use the same API contracts.
export async function writeSticker(token, signal) {
  if (isNative) {
    const cancel = () => ChipInNative.cancelWrite().catch(() => {})
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
    signal?.addEventListener('abort', cancel, { once: true })
    try { await ChipInNative.writeTag({ url: tagLink(token) }); return }
    finally { signal?.removeEventListener('abort', cancel) }
  }
  if (!('NDEFReader' in window)) throw new Error('Use an NFC-writing app to write the sticker link shown below. Browser writing requires a supported Android browser.')
  const writer = new window.NDEFReader()
  await writer.write({ records: [{ recordType: 'url', data: tagLink(token) }] }, { signal })
}

export async function scanSticker(onToken, signal) {
  if (isNative) {
    if (signal?.aborted) return
    setNativeScanHandler(onToken)
    signal?.addEventListener('abort', () => setNativeScanHandler(null), { once: true })
    // iOS reads stickers itself and hands the app their link.
    if (isIOS) return
    try { await ChipInNative.checkNfc() } catch (error) { setNativeScanHandler(null); throw error }
    return
  }
  if (!('NDEFReader' in window)) throw new Error('Tap a programmed sticker with your phone. To set up a blank sticker on iPhone, copy its link into an NFC-writing app.')
  const reader = new window.NDEFReader()
  reader.onreading = event => {
    for (const record of event.message.records) {
      if (record.recordType !== 'url') continue
      try {
        const token = stickerToken(new TextDecoder(record.encoding || 'utf-8').decode(record.data))
        if (token) { onToken(token); return }
      } catch { /* Ignore unrelated stickers. */ }
    }
  }
  reader.onreadingerror = () => onToken(null)
  await reader.scan({ signal })
}

export async function enablePush() {
  if (isIOS) throw new Error('Phone notifications are not available in the iPhone app yet.')
  if (isNative) return enableNativePush()
  const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  if(appleMobile&&!isStandalone())throw new Error('Add Chip In to your Home Screen, open it from its icon, then enable notifications here.')
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('On iPhone, add this site to your Home Screen, open it there, then enable notifications. Otherwise use a browser with Web Push support.')
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Notifications were not enabled. For installed Chip In on iPhone, open Settings → Notifications → Chip In. In a browser, check its site notification settings.')
  await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
  const registration = await navigator.serviceWorker.ready
  const bytes = Uint8Array.from(atob(config.publicKey.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4-config.publicKey.length%4)%4)), c => c.charCodeAt(0))
  let subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
  try { await rpc('save_subscription', { p_subscription: subscription.toJSON() }) }
  catch (error) {
    if (!error.message.includes('belongs to another account')) throw error
    await subscription.unsubscribe()
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
    await rpc('save_subscription', { p_subscription: subscription.toJSON() })
  }
  return true
}

export async function disablePush() {
  if (isIOS) return
  if (isNative) return disableNativePush()
  const registration = await navigator.serviceWorker?.getRegistration(import.meta.env.BASE_URL)
  const subscription = await registration?.pushManager.getSubscription()
  if (subscription) {
    await rpc('remove_subscription', { p_endpoint: subscription.endpoint })
    await subscription.unsubscribe()
  }
}

export async function hasPush(userId, supabase) {
  if (isIOS) return false
  if (isNative) return hasNativePush(userId)
  const registration = await navigator.serviceWorker?.getRegistration(import.meta.env.BASE_URL)
  const subscription = await registration?.pushManager.getSubscription()
  if (!subscription) return false
  const { data } = await supabase.from('push_subscriptions').select('id').eq('user_id', userId).eq('endpoint', subscription.endpoint).maybeSingle()
  return Boolean(data)
}
