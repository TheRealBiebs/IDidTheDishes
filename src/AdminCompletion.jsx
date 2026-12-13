import {useRef,useState} from 'react'
import {rpc} from './api'
import {traitDelta} from './stickers/trait-rewards'
import './admin-completion.css'

export default function AdminCompletion({completion,timezone,today,onSaved,onRemoved}){
 const [editing,setEditing]=useState(false),[confirming,setConfirming]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [chore,setChore]=useState(completion.chore),[date,setDate]=useState(completion.chore_date),[points,setPoints]=useState(completion.base_points??completion.points),[comment,setComment]=useState(completion.comment||'')
 const expected=useRef(completion)
 function startEdit(){expected.current=completion;setChore(completion.chore);setDate(completion.chore_date);setPoints(completion.base_points??completion.points);setComment(completion.comment||'');setEditing(true);setError('')}
 async function save(e){e.preventDefault();if(busy)return;setBusy(true);setError('');try{
  const updated=await rpc('admin_edit_completion',{p_completion:completion.id,p_chore:chore.trim(),p_date:date,p_base_points:Number(points),p_comment:comment.trim()||null,p_expected:expected.current})
  onSaved(updated);setEditing(false);window.dispatchEvent(new CustomEvent('chore-completion-updated',{detail:updated}))
 }catch(e){setError(e.message)}finally{setBusy(false)}}
 async function remove(){if(busy)return;setBusy(true);setError('');try{await rpc('admin_delete_completion',{p_completion:completion.id,p_expected:expected.current});onRemoved();window.dispatchEvent(new CustomEvent('chore-completion-removed',{detail:completion.id}))}catch(e){setError(e.message)}finally{setBusy(false)}}
 const ratings=editing?expected.current:completion,adjustment=traitDelta(ratings.trait_adjustments,ratings.quality)+traitDelta(ratings.trait_adjustments,ratings.starting_condition)
 return <section className="admin-completion" aria-label="Admin completion controls"><h3>Manage completed chore</h3>{!editing&&!confirming&&<div className="admin-completion-actions"><button className="button secondary" type="button" onClick={startEdit}>Edit completion</button><button type="button" className="text-button" onClick={()=>{expected.current=completion;setConfirming(true);setError('')}}>Delete completion</button></div>}
 {editing&&<form onSubmit={save}><label>Chore description<input required maxLength={160} value={chore} disabled={busy} onChange={e=>setChore(e.target.value)}/></label><div className="admin-completion-grid"><label>Completion date<input type="date" required max={today} value={date} disabled={busy} onChange={e=>setDate(e.target.value)}/></label><label>Base points<input type="number" required min="0" max="1000" step="1" value={points} disabled={busy} onChange={e=>setPoints(e.target.value)}/></label></div><p>Dates use {timezone}. Points and cat satisfaction move to the selected day, including past weeks. Existing quality and effort adjustments remain applied.</p><p role="status">Total points: {Math.max(0,Number(points)+adjustment)}</p><label>Completion comment<textarea maxLength={2000} rows={3} value={comment} disabled={busy} onChange={e=>setComment(e.target.value)}/></label><div className="admin-completion-actions"><button className="button" disabled={busy}>{busy?'Saving…':'Save completion'}</button><button type="button" className="text-button" disabled={busy} onClick={()=>setEditing(false)}>Cancel edit</button></div></form>}
 {confirming&&<div className="admin-completion-confirm"><p>Delete “{completion.chore}” from {completion.chore_date}? Its {completion.points} points, comments and likes will be removed. Cat satisfaction and affected weekly rewards will be recalculated. The chore definition and sticker stay available.</p><div className="admin-completion-actions"><button className="button secondary" type="button" disabled={busy} onClick={remove}>{busy?'Deleting…':'Confirm delete completion'}</button><button type="button" className="text-button" disabled={busy} onClick={()=>setConfirming(false)}>Cancel delete</button></div></div>}
 {error&&<p className="form-error" role="alert">{error}</p>}</section>
}
