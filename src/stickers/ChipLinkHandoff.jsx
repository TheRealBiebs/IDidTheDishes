import {useRef,useState} from 'react'
import {publicRoot} from '../native'
import {siteRoot,tagLink} from '../platform'
import {chipLinkToken} from './chip-link'
import './chip-link-handoff.css'

export function ChipLinkHandoff({token}){
 const [copied,setCopied]=useState(false),[failed,setFailed]=useState(false)
 const link=tagLink(token)
 async function copy(){setCopied(false);setFailed(false);try{await navigator.clipboard.writeText(link);setCopied(true)}catch{setFailed(true)}}
 return <details className="chip-link-handoff"><summary>Already signed in in another tab or the app?</summary><p>Safari private tabs and the installed app can have separate sign-ins. Copy this chip link, open your signed-in Chip In, then choose <strong>Overview → Open a chip link</strong>.</p><button type="button" className="button secondary" onClick={copy}>Copy chip link</button>{copied&&<p role="status">Copied. Open your signed-in app and paste it under Overview → Open a chip link.</p>}{failed&&<label>Chip link<input readOnly value={link} onFocus={e=>e.target.select()}/><span>Clipboard access wasn’t available. Select and copy this link.</span></label>}</details>
}

export function OpenChipLink({onOpen}){
 const [value,setValue]=useState(''),[error,setError]=useState(''),opening=useRef(false)
 async function paste(){setError('');try{setValue(await navigator.clipboard.readText())}catch{setError('Clipboard access wasn’t available. Tap the field and choose Paste instead.')}}
 function submit(e){e.preventDefault();if(opening.current)return;setError('');try{const token=chipLinkToken(value,[siteRoot(),publicRoot]);opening.current=true;onOpen(token)}catch(e){opening.current=false;setError(e.message)}}
 return <details className="panel open-chip-link"><summary>Open a chip link</summary><p>Use your existing sign-in to open a chip copied from another tab. Opening a configured chip logs its chore under your account; an unclaimed chip opens setup.</p><form onSubmit={submit}><label>Chore Chip link<input type="text" value={value} onChange={e=>setValue(e.target.value)} placeholder="Paste the copied chip link" autoComplete="off" autoCapitalize="none" spellCheck="false" required maxLength={2048}/></label><div><button type="button" className="button secondary" onClick={paste}>Paste from clipboard</button><button type="submit" className="button" disabled={!value.trim()}>Open chip</button></div>{error&&<p className="form-error" role="alert">{error}</p>}</form></details>
}
