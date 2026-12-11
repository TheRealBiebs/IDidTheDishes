// Keep legacy chip URLs valid, including permanently locked stickers.
export const publicRoot = 'https://chip-in.homes/'
export const legacyRoot = 'https://therealbiebs.github.io/IDidTheDishes/'
const publicRoots = [publicRoot, 'https://www.chip-in.homes/', legacyRoot]
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function isAppUrl(value, localRoot) {
  try {
    const url = new URL(value)
    if (url.username || url.password) return false
    const roots = [...publicRoots]
    // Development previews can scan their own local links as well.
    if (localRoot) {
      const local = new URL(localRoot)
      if (['localhost', '127.0.0.1', '[::1]'].includes(local.hostname)) roots.push(local.href)
    }
    return roots.some(value => {
      const root = new URL(value)
      return url.origin === root.origin && url.pathname === root.pathname
    })
  } catch { return false }
}

export function tokenFromSticker(value, localRoot) {
  if (!isAppUrl(value, localRoot)) return null
  const token = new URL(value).searchParams.get('tag')
  return uuid.test(token || '') ? token : null
}

export const chipUrl = token => `${publicRoot}?tag=${encodeURIComponent(token)}`
