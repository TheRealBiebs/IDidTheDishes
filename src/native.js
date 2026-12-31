import { Capacitor, registerPlugin } from '@capacitor/core'
import { tokenFromSticker } from './site-urls'
export { publicRoot } from './site-urls'

export const isNative = Capacitor.isNativePlatform()
export const isIOS = Capacitor.getPlatform() === 'ios'
export const ChipInNative = registerPlugin('ChipInNative')
const SystemBars = registerPlugin('SystemBars')
export function setNativeBarStyle(theme) {
  if (isNative) SystemBars.setStyle({ style: theme === 'wizard' ? 'DARK' : 'LIGHT' }).catch(() => {})
}
export const appScheme = 'io.github.therealbiebs.ididthedishes:'
export const authRedirectUrl = () => isNative ? `${appScheme}//auth/callback` : new URL(import.meta.env.BASE_URL, location.href).href
export const nativeStorage = {
  async getItem(key) { return (await ChipInNative.getSecure({ key })).value ?? null },
  async setItem(key, value) { await ChipInNative.setSecure({ key, value }) },
  async removeItem(key) { await ChipInNative.removeSecure({ key }) },
}
export function stickerToken(value) {
  return tokenFromSticker(value, isNative ? undefined : new URL(import.meta.env.BASE_URL, location.href).href)
}
