import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { DishesNative, appScheme, isIOS, isNative, stickerToken } from './native'
import { chipUrl, isAppUrl } from './site-urls'
import { supabase } from './supabase'
import { initializeNativePush } from './native-push'

let lastUrl = '', lastTime = 0
let scanHandler = null
export function setNativeScanHandler(handler) { scanHandler = handler }
function report(message) { window.dispatchEvent(new CustomEvent('native-error', { detail: message })) }
async function handleUrl(value) {
  if (!value || (value === lastUrl && Date.now() - lastTime < 2000)) return
  lastUrl = value; lastTime = Date.now()
  try {
    const url = new URL(value)
    if (url.protocol === appScheme && url.host === 'auth' && url.pathname === '/callback') {
      if (url.searchParams.has('error')) throw new Error(url.searchParams.get('error_description') || 'Sign-in was cancelled.')
      const code = url.searchParams.get('code')
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) throw error
      }
      await Browser.close().catch(() => {})
      return
    }
    // iOS Shortcuts can open the app with ://scan?tag=<uuid>; treat it as the matching sticker link.
    const link = url.protocol === appScheme && url.host === 'scan' ? new URL(chipUrl(url.searchParams.get('tag') || '')) : url
    if (!isAppUrl(link.href)) return
    const token = stickerToken(link.href)
    if (scanHandler && token) { scanHandler(token); return }
    const target = new URL(location.href); target.search = ''; target.hash = ''
    for (const key of ['tag', 'invite', 'household', 'completion']) {
      const v = link.searchParams.get(key)
      if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v || '')) target.searchParams.set(key, v)
    }
    if (['notifications','workshop'].includes(link.searchParams.get('view'))) target.searchParams.set('view', link.searchParams.get('view'))
    history.pushState(null, '', target); window.dispatchEvent(new PopStateEvent('popstate'))
  } catch (error) { report(error.message) }
}
export async function initializeNative() {
  if (!isNative) return
  const pushReady = initializeNativePush(handleUrl).catch(error => report(error.message))
  await App.addListener('appUrlOpen', ({ url }) => handleUrl(url))
  await DishesNative.addListener('tagScanned', ({ url }) => handleUrl(url))
  await DishesNative.addListener('scanError', ({ message }) => report(message))
  await App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh()
  })
  // iOS delivers the launch link through appUrlOpen. Its getLaunchUrl keeps returning the
  // last link, which would log a chore again whenever iOS reloads the web view.
  if (!isIOS) {
    const launch = await App.getLaunchUrl()
    if (launch?.url) await handleUrl(launch.url)
  }
  await pushReady
}
