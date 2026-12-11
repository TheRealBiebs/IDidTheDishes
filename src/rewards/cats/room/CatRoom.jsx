import {useCallback,useEffect,useRef,useState} from 'react'
import {rpc} from '../../../api'
import TrophyCase from '../../TrophyCase'
import {roomTrophies} from '../../trophy-layout'
import {catDaylight,catProgress} from '../progress'
import {catType} from '../catalog'
import CatArt from '../CatArt'
import CatRoomScene,{useRoomCats} from './CatRoomScene'
import RoomItemPreview from './RoomItemPreview'
import {ROOM_CATEGORIES,STYLE_CATEGORIES,roomItem} from './catalog'
import {placeRoomItem,roomCats,roomCabinet} from './room-logic'
import './cat-room.css'

function RoomDialog({title,onClose,children,wide=false}){
 const ref=useRef(null)
 useEffect(()=>{ref.current.showModal();return()=>ref.current?.close()},[])
 return <dialog className={'cat-room-dialog '+(wide?'room-dialog-wide':'')} ref={ref} onCancel={e=>{e.preventDefault();onClose()}}><header><h2>{title}</h2><button type="button" className="icon-button" aria-label="Close room view" onClick={onClose}>×</button></header>{children}</dialog>
}
export default function CatRoom({household,currentUser,revision,companion,now=new Date()}){
 const [visitor,setVisitor]=useState(currentUser),[room,setRoom]=useState(null),[layout,setLayout]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[editing,setEditing]=useState(false),[dirty,setDirty]=useState(false),[selected,setSelected]=useState(''),[category,setCategory]=useState('furniture'),[paused,setPaused]=useState(false),[expanded,setExpanded]=useState(false),[cabinet,setCabinet]=useState(false),[cat,setCat]=useState(null),[column,setColumn]=useState(3),[row,setRow]=useState(3),[retry,setRetry]=useState(0)
 const identity=household.id+':'+visitor,identityRef=useRef(identity),dirtyRef=useRef(dirty),busyRef=useRef(busy),request=useRef(0),latestVersion=useRef(0);identityRef.current=identity;dirtyRef.current=dirty;busyRef.current=busy
 useEffect(()=>{setVisitor(currentUser)},[household.id,currentUser])
 const accept=useCallback(value=>{if(value.version<latestVersion.current)return;latestVersion.current=value.version;setRoom(value);setLayout(structuredClone(value.layout));setDirty(false)},[])
 useEffect(()=>{
  const id=++request.current;latestVersion.current=0;setRoom(null);setLayout(null);setError('');setNotice('');setEditing(false);setDirty(false);setSelected('');setCabinet(false);setCat(null);setExpanded(false)
  rpc('cat_room',{p_household:household.id,p_user:visitor}).then(value=>{if(id===request.current)accept(value)}).catch(e=>{if(id===request.current)setError(e.message)})
  return()=>{request.current++}
 },[household.id,visitor,retry,accept])
 useEffect(()=>{
  const key=identity;let active=true
  const refresh=()=>{if(document.hidden||dirtyRef.current||busyRef.current)return;rpc('cat_room',{p_household:household.id,p_user:visitor}).then(value=>{if(active&&key===identityRef.current&&!dirtyRef.current&&!busyRef.current)accept(value)}).catch(()=>{})}
  refresh();const timer=setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh)
  return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
 },[identity,household.id,visitor,revision,accept])
 // Care/chores may change the active companion, without resetting decoration.
 const cats=roomCats(room?.cats,visitor===currentUser?companion:room?.companion).map(c=>({...c,sleeping:!c.earned&&catProgress(c).sleeping}))
 const motion=useRoomCats(cats,layout?.items||[],paused||editing,roomCabinet(layout))
 const night=catDaylight(now,room?.timezone||household.timezone).night,owned=new Set(room?.inventory||[]),canEdit=room?.can_edit&&visitor===currentUser
 function change(value){setLayout(value);setDirty(true);setError('');setNotice('')}
 function selectItem(id){setSelected(id);const position=id==='cabinet'?roomCabinet(layout):layout.items.find(i=>i.id===id);if(position){setColumn(position.x+1);setRow(position.y+1)}}
 function showCabinet(){selectItem('cabinet');const c=roomCabinet(layout);try{change(placeRoomItem(layout,'cabinet',c.x,c.y));setNotice('Trophy case restored. Save your room to keep it.')}catch(e){setError(e.message+' Choose an open wall tile for the trophy case, then save your room.')}}
 function place(x,y){if(busy)return;if(!selected){setNotice('Choose a piece of furniture below, then tap an open floor tile.');return}try{change(placeRoomItem(layout,selected,x,y));setColumn(x+1);setRow(y+1);setNotice((selected==='cabinet'?'Trophy case':roomItem(selected)?.name)+' placed. Save your room to keep it.')}catch(e){setError(e.message)}}
 async function save(){const key=identity;setBusy(true);setError('');try{const value=await rpc('save_cat_room',{p_household:household.id,p_version:room.version,p_layout:layout});if(identityRef.current===key){accept(value);setEditing(false);setSelected('');setNotice('Room saved.')}}catch(e){if(identityRef.current===key)setError(e.message)}finally{if(identityRef.current===key)setBusy(false)}}
 async function choose(item){
  if(busy)return
  if(!owned.has(item.id)){
   if(dirty){setError('Save or cancel your room changes before buying another item.');return}
   const key=identity;setBusy(true);setError('')
   try{const value=await rpc('buy_cat_room_item',{p_household:household.id,p_item:item.id});if(identityRef.current!==key)return;accept(value);setNotice(item.name+' is yours. '+(STYLE_CATEGORIES.includes(item.category)?'Select it again to use it.':'Tap an open floor tile to place it.'));if(!STYLE_CATEGORIES.includes(item.category))setSelected(item.id)}catch(e){if(identityRef.current===key)setError(e.message)}finally{if(identityRef.current===key)setBusy(false)}
  }else if(STYLE_CATEGORIES.includes(item.category)){change({...layout,[item.category]:item.id});setNotice(item.name+' selected. Save your room to keep it.')}
  else{setSelected(item.id);const location=layout.items.find(i=>i.id===item.id);if(location){setColumn(location.x+1);setRow(location.y+1)}setNotice('Tap an open floor tile to place '+item.name.toLowerCase()+'.')}
 }
 function cancel(){setLayout(structuredClone(room.layout));setDirty(false);setEditing(false);setSelected('');setError('');setNotice('')}
 const scene=()=>layout&&<CatRoomScene layout={layout} motion={motion} trophies={room.trophies} editing={editing&&!busy} selected={selected} onPlace={place} onSelect={selectItem} onCat={setCat} onCabinet={()=>setCabinet(true)} night={night} paused={paused}/>
 return <section className="cat-room" aria-label="Cat room"><div className="cat-room-heading"><div><span className="room-eyebrow">A little home for your collection</span><h2>{visitor===currentUser?'My cat room':`${room?.name||'Household member'}’s room`}</h2></div>{canEdit&&<div className="room-wallet"><span aria-hidden="true">✿</span><div><strong>{Number(room.balance).toLocaleString()}</strong><small>room points</small></div></div>}</div>
  <div className="room-toolbar"><label>Visit a room<select aria-label="Visit a room" value={visitor} disabled={busy||editing} onChange={e=>setVisitor(e.target.value)}>{(room?.members||[{user_id:currentUser,name:'My room'}]).map(m=><option key={m.user_id} value={m.user_id}>{m.name}{m.user_id===currentUser?' (you)':''}</option>)}</select></label><div>{canEdit&&!editing&&<button className="button room-decorate" onClick={()=>{setEditing(true);setNotice('Choose furniture or a room style below.')}}>Decorate</button>}{room&&<button className="button secondary" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>{paused?'Let cats roam':'Pause cats'}</button>}</div></div>
  {layout?<div className="room-scene-wrap">{scene()}<div className="room-scene-footer"><span>{cats.length} cat{cats.length===1?'':'s'} at home · {night?'Moonlit hours':'Daylight hours'}</span><div><button className="text-button" onClick={()=>setCabinet(true)}>View trophies</button><button className="text-button" onClick={()=>setExpanded(true)}>Expand room</button></div></div></div>:!error?<p role="status">Opening the cat room…</p>:null}
  {room&&!canEdit&&<p className="room-visit-note">You’re visiting {room.name}’s room. Only they can decorate it.</p>}
  {canEdit&&!editing&&<p className="room-points-rule">Chore points become room points, one for one—including your past chores. Decorating uses room points; chore scores and casino chips stay separate.</p>}
  {editing&&canEdit&&<div className="room-editor"><div className="room-editor-heading"><h3>Make yourself at home</h3><div><button className="button secondary" disabled={busy} onClick={cancel}>Cancel</button><button className="button" disabled={busy||!dirty} onClick={save}>{busy?'Saving…':'Save room'}</button></div></div>
   <p>Choose an owned item, then tap a floor tile. Put items away whenever you like; you keep everything you buy.</p>
   <div className="room-case-controls"><strong>Trophy case</strong><div>{roomCabinet(layout).hidden?<button className="button secondary" disabled={busy} onClick={showCabinet}>Show trophy case</button>:<><button className="button secondary" disabled={busy} onClick={()=>selectItem('cabinet')}>Move trophy case</button><button className="text-button" disabled={busy} onClick={()=>{change({...layout,cabinet:{...roomCabinet(layout),hidden:true}});setSelected('');setNotice('Trophy case hidden. Your trophies are still saved. Save your room to keep this change.')}}>Hide trophy case</button></>}</div></div>
   {selected&&<div className="room-placement"><strong>{selected==='cabinet'?'Trophy case':roomItem(selected)?.name}</strong><div><label>Column<select aria-label="Furniture column" value={column} onChange={e=>setColumn(Number(e.target.value))}>{Array.from({length:8},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label><label>Row<select aria-label="Furniture row" value={row} onChange={e=>setRow(Number(e.target.value))}>{Array.from({length:8},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label><button className="button secondary" disabled={busy} onClick={()=>place(column-1,row-1)}>Place here</button>{layout.items.some(i=>i.id===selected)&&<><button className="button secondary" disabled={busy} onClick={()=>change({...layout,items:layout.items.map(i=>i.id===selected?{...i,flip:!i.flip}:i)})}>Flip</button><button className="text-button" disabled={busy} onClick={()=>{change({...layout,items:layout.items.filter(i=>i.id!==selected)});setSelected('')}}>Put away</button></>}</div></div>}
   <div className="room-shop-categories" role="group" aria-label="Room shop categories">{ROOM_CATEGORIES.map(([id,label])=><button type="button" key={id} className={category===id?'active':''} aria-pressed={category===id} disabled={busy} onClick={()=>setCategory(id)}>{label}</button>)}</div>
   <div className="room-shop">{(room.catalog||[]).filter(item=>item.category===category).map(item=>{const isOwned=owned.has(item.id),style=STYLE_CATEGORIES.includes(item.category),equipped=style?layout[item.category]===item.id:layout.items.some(i=>i.id===item.id);return <button className={'room-shop-item '+(equipped?'room-shop-equipped':'')} key={item.id} disabled={busy||(!isOwned&&(dirty||room.balance<item.price))} onClick={()=>choose(item)} aria-label={`${isOwned?(style?'Use':'Place'):'Buy'} ${item.name}${isOwned?'':`, ${item.price} room points`}`}><span className="room-shop-art" style={{'--item-color':item.color}}>{style?<span className={'room-style-swatch swatch-'+item.category}><i/><i/><i/></span>:<RoomItemPreview id={item.id}/>}</span><strong>{item.name}</strong><small>{isOwned?(equipped?'In your room':'Owned · use it'):item.price+' room points'}</small></button>})}</div>
   <p className="room-shopping-note">One of each design. Purchases are permanent; putting an item away does not refund its price.</p>
  </div>}
  {notice&&<p className="room-status" role="status">{notice}</p>}{error&&<div className="room-error" role="alert"><p>{error}</p><button className="text-button" disabled={busy} onClick={()=>setRetry(n=>n+1)}>{dirty?'Discard changes & reload room':'Retry room'}</button></div>}
  {room&&cats.length>0&&<details className="room-residents"><summary>The residents ({cats.length})</summary><div>{cats.map(c=><button key={c.id} type="button" onClick={()=>setCat(c)}><CatArt type={c.variant} sleeping={c.sleeping}/><span>{c.cat_name||catType(c.variant)[0]}<small>{c.earned?'Adopted '+(c.won_on||''):'This week’s companion'}</small></span></button>)}</div></details>}
  {expanded&&<RoomDialog title={visitor===currentUser?'My cat room':`${room.name}’s room`} onClose={()=>setExpanded(false)} wide>{scene()}</RoomDialog>}
  {cabinet&&<RoomDialog title="Trophy cabinet" onClose={()=>setCabinet(false)}><TrophyCase name={room.name} trophies={roomTrophies(room.trophies)} hideName/></RoomDialog>}
  {cat&&<RoomDialog title={cat.cat_name||catType(cat.variant)[0]} onClose={()=>setCat(null)}><div className="room-cat-details"><CatArt type={cat.variant} sleeping={cat.sleeping}/><p>{catType(cat.variant)[0]} · {cat.earned?'Adopted companion':'This week’s companion'}</p>{cat.won_on&&<p>Adopted {cat.won_on} · {cat.points??0} points · {cat.satisfied_days??cat.required_days??7} satisfied days</p>}{!cat.earned&&<p>Complete your daily care goals to make this cat a permanent resident.</p>}</div></RoomDialog>}
 </section>
}
