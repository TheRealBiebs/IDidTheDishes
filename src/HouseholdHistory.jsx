import {useMemo,useState} from 'react'
import ChoreHistory from './ChoreHistory'
import {localDate,weekStart} from './api'
import './chore-history.css'

export default function HouseholdHistory({household,members,reward,canAdmin,onInspect,revision}){
 const [from,setFrom]=useState(''),[through,setThrough]=useState(''),[person,setPerson]=useState(''),[groupBy,setGroupBy]=useState('date')
 const today=localDate(household.timezone),invalid=Boolean(from&&through&&from>through)
 const selection=useMemo(()=>({householdId:household.id,timezone:household.timezone,from:from||undefined,through:through||undefined,userId:person&&person!=='former'?person:undefined,excludeUserIds:person==='former'?members.map(m=>m.user_id):undefined,groupBy}),[household.id,household.timezone,from,through,person,members,groupBy])
 function period(value){setThrough(value==='all'?'':today);setFrom(value==='all'?'':value==='today'?today:value==='week'?weekStart(household.timezone):today.slice(0,8)+'01')}
 return <section className="panel household-history" aria-label="Household chore history">
  <div className="history-presets" aria-label="History date shortcuts">{[['all','All dates'],['today','Today'],['week','This week'],['month','This month']].map(([id,label])=><button type="button" className="button secondary" key={id} onClick={()=>period(id)}>{label}</button>)}</div>
  <div className="history-filters">
   <label>From date<input aria-label="From date" type="date" value={from} max={today} onChange={e=>setFrom(e.target.value)}/></label>
   <label>Through date<input aria-label="Through date" type="date" value={through} max={today} onChange={e=>setThrough(e.target.value)}/></label>
   <label>Person<select aria-label="Person" value={person} onChange={e=>setPerson(e.target.value)}><option value="">Everyone</option>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}<option value="former">Former household members</option>{person&&person!=='former'&&!members.some(m=>m.user_id===person)&&<option value={person}>Former household member</option>}</select></label>
   <label>Group by<select aria-label="Group by" value={groupBy} onChange={e=>setGroupBy(e.target.value)}><option value="date">Date</option><option value="person">Person</option></select></label>
  </div>
  {invalid?<p className="form-error" role="alert">From date must be on or before through date.</p>:<ChoreHistory key={JSON.stringify(selection)} selection={selection} members={members} reward={reward} groupBy={groupBy} canAdmin={canAdmin} onInspect={onInspect} revision={revision}/>}
 </section>
}
