import { DishesNative, isIOS, isNative } from '../native'
import { chipUrl } from '../site-urls'

export const issuedStickerUrl = chipUrl
export async function writeIssuedSticker(token, { lock = false, confirmed = false, verifyOnly = false, batchMode = false, signal } = {}) {
  if (!isNative || isIOS) throw new Error('Use the Android app’s Tag workshop to turn on writing mode and prepare NFC stickers.')
  if (lock && !confirmed) throw new Error('Confirm that permanent locking cannot be undone.')
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
  const cancel = () => DishesNative.cancelWrite().catch(() => {})
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    const receipt=await DishesNative.writeTag({ url: issuedStickerUrl(token), blankOnly: true, verifyOnly, batchMode, lock, lockConfirmed: confirmed })
    if(!receipt||typeof receipt.verified!=='boolean')throw new Error('This Android build cannot verify batch writes. Install your next rebuilt app before provisioning tags.')
    return receipt
  }
  finally { signal?.removeEventListener('abort', cancel) }
}
