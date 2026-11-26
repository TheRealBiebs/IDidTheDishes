// Non-auth preferences and retry metadata must not crash the UI when storage is
// denied. This fallback is memory-only and disappears when this page is closed.
export function resilientStorage(getStorage){
 const memory=new Map()
 return {
  getItem(key){if(memory.has(key))return memory.get(key);try{return getStorage().getItem(key)}catch{return null}},
  setItem(key,value){value=String(value);try{getStorage().setItem(key,value);memory.delete(key)}catch{memory.set(key,value)}},
  removeItem(key){try{getStorage().removeItem(key);memory.delete(key)}catch{memory.set(key,null)}},
 }
}
export const localPreferences=resilientStorage(()=>globalThis.localStorage)
export const sessionPreferences=resilientStorage(()=>globalThis.sessionStorage)
