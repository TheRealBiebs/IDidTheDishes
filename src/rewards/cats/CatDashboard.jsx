import {useEffect,useRef,useState} from 'react'
import {rpc} from '../../api'
import CatRoom from './room/CatRoom'
import {catType} from './catalog'
import {catProgress} from './progress'
import './cats.css'

export default function CatDashboard({household,currentUser,revision}){
 const [naming,setNaming]=useState(false),[catName,setCatName]=useState(''),[now,setNow]=useState(()=>new Date())
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[pose,setPose]=useState(''),[retry,setRetry]=useState(0)
 const timer=useRef(null),identity=useRef('');identity.current=household.id+currentUser
 useEffect(()=>()=>clearTimeout(timer.current),[])
 useEffect(()=>{const clock=setInterval(()=>setNow(new Date()),30000);const visible=()=>{if(!document.hidden)setNow(new Date())};document.addEventListener('visibilitychange',visible);return()=>{clearInterval(clock);document.removeEventListener('visibilitychange',visible)}},[])
 useEffect(()=>{let active=true;const refresh=()=>rpc('cat_dashboard',{p_household:household.id}).then(value=>{if(active){setData(value);setError('')}}).catch(e=>{if(active)setError(e.message)});refresh();const interval=setInterval(refresh,60000);const visible=()=>{if(!document.hidden)refresh()};document.addEventListener('visibilitychange',visible);return()=>{active=false;clearInterval(interval);document.removeEventListener('visibilitychange',visible)}},[household.id,currentUser,revision,retry])
 async function saveName(e){e.preventDefault();setBusy(true);setError('');try{setData(await rpc('name_cat',{p_household:household.id,p_name:catName}));setNaming(false)}catch(e){setError(e.message)}finally{setBusy(false)}}
 const cat=data?.cats.find(c=>c.user_id===currentUser),progress=catProgress(cat),sleeping=progress.sleeping&&!pose
 async function care(action){const key=identity.current;setBusy(true);setError('');try{const value=await rpc('care_for_cat',{p_household:household.id,p_action:action});if(key!==identity.current)return;setData(value);setPose(action);clearTimeout(timer.current);timer.current=setTimeout(()=>setPose(''),3500)}catch(e){if(key===identity.current)setError(e.message)}finally{if(key===identity.current)setBusy(false)}}
 const status=pose?({feed:'Munch munch!',play:'Playtime!',cuddle:'Prrrr…'}[pose]):sleeping?'Satisfied · asleep until tomorrow':progress.satisfied?'Day counted · finish your cat’s activities':progress.mode==='chores'?'Complete the linked chores to unlock care time':'Do chores to unlock care time'
 return <section className="panel cat-dashboard"><div className="cat-panel-heading"><h2>{cat?.cat_name||'My cat'}</h2>{cat&&<span className="pill">{catType(cat.variant)[0]}</span>}</div>
  {cat?<><button className="text-button" onClick={()=>{setCatName(cat.cat_name||'');setNaming(!naming)}}>{cat.cat_name?'Rename cat':'Name cat'}</button>{naming&&<form className="cat-name-form" onSubmit={saveName}><label>Cat name<input aria-label="Cat name" value={catName} onChange={e=>setCatName(e.target.value)} required maxLength={40}/></label><button className="button secondary" disabled={busy}>Save cat name</button></form>}<CatRoom household={household} currentUser={currentUser} revision={data} companion={cat} now={now}/>
   <div className="cat-daily-heading"><strong>{progress.mode==='chores'?`${progress.value} / 3 activity chores today`:`${cat.points} / ${cat.target} points today`}</strong><span role="status">{status}</span></div>
   <div className="cat-progress" role="progressbar" aria-label="Daily cat satisfaction" aria-valuemin={0} aria-valuemax={progress.maximum} aria-valuenow={progress.value}><span style={{width:`${Math.min(100,progress.value/progress.maximum*100)}%`}}/>{(progress.mode==='chores'?[100/3,200/3]:[25,50,75]).map(n=><i key={n} style={{left:n+'%'}}/>)}</div>
   <div className="cat-care-actions">{progress.activities.map(a=><button className="button secondary" key={a.action} disabled={busy||!a.unlocked||a.done} onClick={()=>care(a.action)}><span>{a.label}{a.done?' ✓':''}</span><small>{progress.mode==='chores'?a.chore:`${Math.ceil(cat.target*a.fraction)} points · ${a.fraction*100}%`}</small></button>)}</div>
   <div className="cat-week-heading"><h3>This week</h3><strong>{cat.days.filter(d=>d.satisfied).length} / {cat.required_days||7} required days</strong></div><div className="cat-week">{cat.days.map(day=><div key={day.day} className={`${day.satisfied?'satisfied':''} ${day.day===data.day?'today':''}`} aria-label={`${day.day}: ${day.satisfied?'satisfied':!day.eligible?'before adoption':day.day>data.day?'upcoming':'not yet satisfied'}`}><span>{new Date(day.day+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'short',timeZone:'UTC'})}</span><b>{day.satisfied?'♥':!day.eligible?'—':'○'}</b></div>)}</div>
   <p className="cat-rule">Satisfy this cat to welcome them into your room</p>{cat.eligible_from>data.week_start&&<p className="cat-rule">Days before adoption do not count. If you do not earn this cat this week, its name and appearance carry into next week.</p>}
  </>:!error?<p>Finding your weekly companion…</p>:null}
  {error&&<div role="alert"><p className="form-error">{error}</p><button className="text-button" onClick={()=>setRetry(n=>n+1)}>Retry cat progress</button></div>}
 </section>
}
