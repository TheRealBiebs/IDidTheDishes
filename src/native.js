import { Capacitor, registerPlugin } from '@capacitor/core'
import { tokenFromSticker } from './site-urls'
export { publicRoot } from './site-urls'

export const isNative = Capacitor.isNativePlatform()
export const DishesNative = registerPlugin('DishesNative')
const SystemBars = registerPlugin('SystemBars')
export function setNativeBarStyle(theme) {
  if (isNative) SystemBars.setStyle({ style: theme === 'wizard' ? 'DARK' : 'LIGHT' }).catch(() => {})
}
export const authRedirectUrl = () => isNative ? 'io.github.therealbiebs.ididthedishes://auth/callback' : new URL(import.meta.env.BASE_URL, location.href).href
export const nativeStorage = {
  async getItem(key) { return (await DishesNative.getSecure({ key })).value ?? null },
  async setItem(key, value) { await DishesNative.setSecure({ key, value }) },
  async removeItem(key) { await DishesNative.removeSecure({ key }) },
}
export function stickerToken(value) {
  return tokenFromSticker(value, isNative ? undefined : new URL(import.meta.env.BASE_URL, location.href).href)
}
