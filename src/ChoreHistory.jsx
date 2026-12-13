import { useEffect, useState } from 'react'
import { api } from './api'
import { completionReward } from './rewards/registry'
import { CompletionDetailView } from './stickers/CompletionDetails'
import './chore-history.css'

const dayLabel = day => new Date(day+'T12:00:00Z').toLocaleDateString(undefined, {timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})

export default function ChoreHistory({selection,members,reward,groupBy='none',canAdmin=false,onInspect,revision}) {
  const [offset,setOffset]=useState(0),[data,setData]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0)
  useEffect(()=>{const refresh=()=>setRetry(n=>n+1);window.addEventListener('chore-completion-removed',refresh);window.addEventListener('chore-completion-updated',refresh);return()=>{window.removeEventListener('chore-completion-removed',refresh);window.removeEventListener('chore-completion-updated',refresh)}},[])
  useEffect(()=>{
    let active=true;setBusy(true);setError('')
    api.choreHistory({...selection,offset}).then(rows=>{if(active){if(offset>0&&offset>=rows.total)setOffset(Math.max(0,Math.floor((rows.total-1)/50)*50));else setData(rows)}})
      .catch(e=>{if(active)setError(e.message||'Unable to load chores.')})
      .finally(()=>{if(active)setBusy(false)})
    return()=>{active=false}
  },[selection,offset,retry,revision])
  const names=new Map(members.map(m=>[m.user_id,m.display_name]))
  const groups=[]
  for(const chore of data?.chores||[]){
    const key=groupBy==='date'?chore.chore_date:groupBy==='person'?chore.user_id:'all'
    let group=groups.at(-1)
    if(!group||group.key!==key){group={key,title:groupBy==='date'?dayLabel(chore.chore_date):groupBy==='person'?names.get(chore.user_id)||'Former household member':null,chores:[]};groups.push(group)}
    group.chores.push(chore)
  }
  return <div className="chore-history">
    <p className="muted">{!selection.from&&!selection.through?'All dates':`${selection.from?dayLabel(selection.from):'All earlier dates'}${selection.from!==selection.through?` – ${selection.through?dayLabel(selection.through):'latest'}`:''}`} · {selection.timezone}</p>
    {busy?<p role="status">Loading chores…</p>:error?<div role="alert"><p className="form-error">{error}</p><button className="button secondary" onClick={()=>setRetry(n=>n+1)}>Retry loading chores</button></div>:<>
      <p className="history-count" role="status">{data.total} completed chore{data.total===1?'':'s'}</p>
      {groups.map(group=><section className="history-group" key={group.key||'former'}>{group.title&&<h2>{group.title}</h2>}<ol className="chore-history-list">{group.chores.map(chore=><HistoryEntry key={chore.id} chore={chore} member={names.get(chore.user_id)||'Former household member'} timezone={selection.timezone} reward={reward} canAdmin={canAdmin} onInspect={onInspect}/>)}</ol></section>)}
      {!data.chores.length&&<p className="empty-inline">No chores logged for this selection.</p>}
      {data.total>50&&<nav className="chore-history-pagination" aria-label="Chore history pages">
        <button className="button secondary" disabled={offset===0} onClick={()=>setOffset(n=>Math.max(0,n-50))}>Previous</button>
        <span>{data.chores.length?`${offset+1}–${offset+data.chores.length} of ${data.total}`:'0 chores'}</span>
        <button className="button secondary" disabled={offset+50>=data.total} onClick={()=>setOffset(n=>n+50)}>Next</button>
      </nav>}
    </>}
  </div>
}

function HistoryEntry({chore,member,timezone,reward,canAdmin,onInspect}) {
  const [expanded,setExpanded]=useState(false)
  return <li>
    <div className="chore-history-entry"><strong>{chore.chore}</strong><span>{completionReward(reward,chore.points)}</span></div>
    <small>{member} · {dayLabel(chore.chore_date)} · Logged {new Date(chore.completed_at).toLocaleString(undefined,{timeZone:timezone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</small>
    {onInspect?<button type="button" className="text-button history-inspect" aria-label={`${canAdmin?'View and edit':'View'} ${chore.chore} by ${member}`} onClick={()=>onInspect(chore)}>{canAdmin?'View / edit completion':'View completion'}</button>:<details onToggle={e=>setExpanded(e.currentTarget.open)}><summary>Details</summary>{expanded&&<CompletionDetailView completion={chore}/>}</details>}
  </li>
}
