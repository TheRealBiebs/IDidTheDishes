import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { PwaStatus } from './PwaSetup'
import { isIOS, isNative } from './native'
import './native.css'
import { initializeNative } from './native-lifecycle'
const query=new URLSearchParams(location.search)
const welcome=!isNative&&query.get('view')==='welcome'&&!query.has('tag')
const Welcome=lazy(()=>import('./marketing/Welcome'))
if (isNative) document.documentElement.classList.add('native-app')
if (isIOS) {
  document.documentElement.classList.add('native-ios')
  // Without viewport-fit=cover, WebKit reports every safe-area inset as zero.
  document.querySelector('meta[name="viewport"]').content += ', viewport-fit=cover'
}
if(!welcome)initializeNative().catch(error => console.error('Native initialization:', error.message))

createRoot(document.getElementById('root')).render(<StrictMode><Suspense fallback={<p role="status" style={{padding:30}}>Opening Chip In…</p>}>{welcome?<Welcome/>:<App/>}</Suspense><PwaStatus /></StrictMode>)
