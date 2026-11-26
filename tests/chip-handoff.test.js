import test from 'node:test'
import assert from 'node:assert/strict'
import {resilientStorage} from '../src/browser-storage.js'
import {chipLinkToken} from '../src/stickers/chip-link.js'

const root='https://therealbiebs.github.io/IDidTheDishes/',token='00000000-0000-4000-8000-000000000021'
test('chip handoff accepts only the expected app path and extracts only the tag',()=>{
 assert.equal(chipLinkToken(`${root}?tag=${token}&access_token=discarded#ignored`,[root]),token)
 assert.equal(chipLinkToken(token,[root]),token)
 for(const value of [`https://evil.example/?tag=${token}`,`${root}other?tag=${token}`,`${root}?tag=${token}&tag=${token}`,`${root}?tag=invalid`,`https://user@therealbiebs.github.io/IDidTheDishes/?tag=${token}`,'javascript:alert(1)',''])assert.throws(()=>chipLinkToken(value,[root]))
})
test('denied browser storage supports memory-only preferences and removal',()=>{
 const storage=resilientStorage(()=>{throw new Error('denied')})
 assert.equal(storage.getItem('key'),null)
 storage.setItem('key',123);assert.equal(storage.getItem('key'),'123')
 storage.removeItem('key');assert.equal(storage.getItem('key'),null)
 assert.equal(resilientStorage(()=>{throw new Error('denied')}).getItem('key'),null)
})
test('storage fallback cannot resurrect values removed by another tab',()=>{
 const data=new Map(),store={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}
 const storage=resilientStorage(()=>store)
 storage.setItem('key','value');data.delete('key');assert.equal(storage.getItem('key'),null)
 store.setItem=()=>{throw new Error('quota')};storage.setItem('key','memory');assert.equal(storage.getItem('key'),'memory')
 storage.removeItem('key');assert.equal(storage.getItem('key'),null)
})
