import {useEffect,useId,useMemo,useRef,useState} from 'react'
import RoomResident from './RoomResident'
import {roomItem,STARTER_LAYOUT} from './catalog'
import {project,createRoomActors,advanceRoomActors,actorPosition,cabinetCell,roomCabinet,DEFAULT_CABINET,cabinetWall} from './room-logic'
import {RoomObject,RoomCabinet} from './RoomArt'

export function useRoomCats(cats,items,paused,cabinet=DEFAULT_CABINET){
 const key=cats.map(c=>c.id).join('|'),layoutKey=JSON.stringify([items,cabinet]),live=useRef(cats);live.current=cats
 const [actors,setActors]=useState([]),[reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches),pauseRef=useRef(paused);pauseRef.current=paused
 const sleepKey=reduced?cats.filter(c=>c.sleeping).map(c=>c.id).join('|'):''
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)'),changed=()=>setReduced(media.matches);media.addEventListener('change',changed);return()=>media.removeEventListener('change',changed)},[])
 useEffect(()=>{
  let turn=0,state=createRoomActors(live.current,items,cabinet);setActors(state)
  if(reduced){for(let i=0;i<24;i++)state=advanceRoomActors(state,live.current,items,0,cabinet);setActors(state);return}
  const timer=setInterval(()=>{
   if(document.hidden||pauseRef.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
   state=advanceRoomActors(state,live.current,items,Math.floor(turn++/12),cabinet);setActors(state)
  },1100)
  return()=>clearInterval(timer)
 },[key,layoutKey,reduced,sleepKey])
 return {actors:actors.map(actor=>({...live.current.find(c=>c.id===actor.id),...actor})),reduced}
}
export default function CatRoomScene({layout=STARTER_LAYOUT,motion={},trophies=[],editing=false,selected,onPlace,onSelect,onCabinet,onCat,night=false,paused=false}){
 const id='catroom-'+useId().replace(/[^a-z0-9]/gi,''),{actors=[],reduced=false}=motion
 const drab=layout.wallpaper==='wall-drywall',bareWindow=layout.curtains==='curtain-none'
 const wall=roomItem(layout.wallpaper)?.color||'#f4e9d7',floor=roomItem(layout.floor)?.color||'#cda578',curtain=roomItem(layout.curtains)?.color||'#eee1c5'
 const floorTiles=useMemo(()=>Array.from({length:64},(_,i)=>({x:i%8,y:Math.floor(i/8)})),[])
 const cabinet=roomCabinet(layout)
 const objects=[...layout.items.map(item=>({kind:'furniture',...item})),...actors.map(cat=>({kind:'cat',...cat,...actorPosition(cat,layout.items),actor:cat})),...(cabinet.hidden?[]:[{kind:'cabinet',id:'cabinet',x:cabinet.x+.75,y:cabinet.y+.75}])].sort((a,b)=>(a.x+a.y)-(b.x+b.y)||(a.kind==='cat'?1:-1))
 const tile=p=>[project(p.x,p.y),project(p.x+1,p.y),project(p.x+1,p.y+1),project(p.x,p.y+1)].map(p=>p.x+','+p.y).join(' ')
 return <svg viewBox="55 5 850 710" className={`cat-room-scene ${night?'room-night':''}`} aria-label="Isometric cat room" role="group" data-reduced-motion={reduced}>
  <defs><radialGradient id={id+'-back'}><stop stopColor={drab?'#d0d1c9':night?'#d2d0e1':'#f8efdc'}/><stop offset="1" stopColor={drab?'#afb3ad':night?'#acaec3':'#e3e8d4'}/></radialGradient><linearGradient id={id+'-sky'} x2="0" y2="1"><stop stopColor={bareWindow?(night?'#38434b':'#adb6b4'):night?'#334d70':'#acd3de'}/><stop offset="1" stopColor={bareWindow?(night?'#69716e':'#c5c8bd'):night?'#a3adc6':'#f5e9c6'}/></linearGradient><linearGradient id={`${id}-gold`}><stop stopColor="#fff0a5"/><stop offset=".5" stopColor="#e7b841"/><stop offset="1" stopColor="#a56b19"/></linearGradient><pattern id={id+'-wall'} width="48" height="48" patternUnits="userSpaceOnUse"><path d="m24 5-5 14 5 13 5-13Zm0 27-7 9 7-3 7 3Z" fill="#fff" opacity=".18"/><circle cx="3" cy="7" r="2" fill="#fff" opacity=".2"/></pattern></defs>
  <rect x="55" y="5" width="850" height="710" rx="38" fill={`url(#${id}-back)`}/><ellipse cx="480" cy="610" rx="325" ry="47" fill="#94816b" opacity=".14"/>
  <path d="M128 434V224L480 40l352 184v210L480 618Z" fill={wall}/><path d="M480 40v210L128 434V224Z" fill="#fff" opacity=".12"/><path d="M480 40v210l352 184V224Z" fill="#534c48" opacity=".08"/>
  {!['wall-cream','wall-drywall'].includes(layout.wallpaper)&&<path d="M128 434V224L480 40l352 184v210L480 250Z" fill={`url(#${id}-wall)`}/>}
  <path d="M128 434 480 250l352 184" stroke={drab?"#8e948b":"#b79c7e"} strokeWidth="12" fill="none"/><path d="M128 424 480 240l352 184" stroke={drab?"#b6b9ad":"#fff6dc"} strokeWidth="5" opacity=".7" fill="none"/>
  {drab&&<g aria-label="Unfinished drywall seams" fill="none" stroke="#a5aaa0"><path d="M380 94v209m204-209v211m-204-96-252 132m456-133 248 131" strokeWidth="4" opacity=".7"/>{[[380,110],[380,180],[380,270],[584,110],[584,180],[584,270],[690,275],[790,326]].map(([x,y])=><path key={x+','+y} d={`m${x-2} ${y}h4`} stroke="#7c857a" strokeWidth="2"/>)}<path d="m790 358 25 14 0 27-16-9 7-13Z" fill="#aaa898" stroke="none"/></g>}
  <g transform="matrix(1 -.522 0 1 262 288)"><rect x="-75" y="-91" width="150" height="137" rx="4" fill={bareWindow?"#8d9693":"#b89872"}/><rect x="-68" y="-84" width="136" height="123" fill={`url(#${id}-sky)`}/>{bareWindow?<g aria-label="A grey brick wall and bins outside the window"><path d="M-68 39V-35H18V-60H68V39Z" fill={night?'#525b5d':'#929a96'}/><path d="M-68-13H18m-86 20H68m-136 20H68m-99-62v22m-20 0v20m42-20v20m20 0v20m-42-20v20m65-67v20m0 0h25m-4 0v20" stroke="#727e78" strokeWidth="2" fill="none"/><rect x="30" y="-48" width="19" height="24" fill="#65716c"/><path d="M-51 16h23v22h-23m10-25v-8m-15 8h32" fill="#65766a" stroke="#5b6860" strokeWidth="2"/><path d="M-65-64 15-70 65-62" stroke="#6f7b77" strokeWidth="2" fill="none"/><path d="M-23-80v116" stroke="#82938c" strokeOpacity=".6" strokeWidth="2"/><path d="m48 9-8 10 5 9-12 11" stroke="#c5cfca" strokeOpacity=".5" fill="none"/></g>:<><circle cx="31" cy="-58" r="17" fill={night?'#f8edc9':'#fff2b7'}/>{night&&<g fill="#fff4db">{[[-45,-65],[-15,-40],[17,-77],[48,5]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2"/>)}</g>}<path d="M-68 24q42-45 75-11t61-6v32H-68Z" fill={night?'#607c81':'#a5bd94'}/></>}<path d="M0-84V39m-68-63H68" stroke={bareWindow?'#a3aaa4':'#f8edda'} strokeWidth={bareWindow?4:6}/><path d="M-68 39H68" stroke={bareWindow?'#8d9690':'#c39e70'} strokeWidth="11"/>
   {!bareWindow&&<>
   <path d="M-86-96H86" stroke="#927254" strokeWidth="5" strokeLinecap="round"/><path d="M-86-92h45q-7 48-31 60l20 78h-34Z" fill={curtain}/><path d="M86-92H41q7 48 31 60L52 46h34Z" fill={curtain}/><path d="M-76-87v65m12-65-6 44M76-87v65m-12-65 6 44" stroke="#fff" opacity=".3" strokeWidth="3"/><path d="m-83-32 15 5m15 61-17-61m153-5-15 5m-15 61 17-61" stroke="#a98b62" strokeWidth="4"/>
   </>}{layout.curtains==='curtain-stars'&&<g fill="#f4e7b6"><path d="m-70-70 2 5 6 0-5 4 1 6-4-4-5 4 2-6-5-4h6Z"/><path d="m67-65 2 5 6 0-5 4 1 6-4-4-5 4 2-6-5-4h6Z"/></g>}
  </g>
  {!drab&&<g transform="matrix(1 .522 0 1 660 215)"><rect x="-39" y="-47" width="78" height="96" rx="6" fill="#c7a47a"/><rect x="-33" y="-41" width="66" height="84" fill="#f7eed8"/><path d="M-17 3q-6-23 0-27l12 9 11-1 12-9q4 14 0 29-4 16-18 16t-17-17" fill="#d3aa83"/><path d="m-9 1 5 3 5-3m7 0 5 3 5-3" stroke="#82654e" fill="none" strokeWidth="2"/><text y="35" textAnchor="middle" fontSize="9" fill="#8e7860" letterSpacing="2">COZY CLUB</text></g>}
  <path d="M128 434 480 618l352-184v17L480 635 128 451Z" fill={layout.floor==='floor-concrete'?'#777f76':'#b18a62'}/>
  {floorTiles.map(p=><polygon key={p.x+','+p.y} points={tile(p)} fill={layout.floor==='floor-checker'&&(p.x+p.y)%2?'#f7e8d1':floor} stroke="#745e42" strokeOpacity={layout.floor==='floor-concrete'?'.04':'.14'} strokeWidth="1"/>)}
  {layout.floor==='floor-terrazzo'&&floorTiles.map(p=>{const t=project(p.x+.5,p.y+.5);return <g key={p.x+','+p.y} opacity=".6"><path d={`m${t.x-9} ${t.y-3} 7-3 2 5-6 1Z`} fill="#b991a2"/><circle cx={t.x+12} cy={t.y+3} r="2.5" fill="#849e94"/></g>})}
  {layout.floor==='floor-concrete'&&<g aria-label="Cracks and stains in the concrete" fill="none"><path d="m220 423 42 24-12 16 39 12 14 24m-41-52 29-1 17-17m280 85-25-19 7-16-30-17 9-19m14 52 28-6 12 11m-172 49-19-19 8-20-27-15" stroke="#6b756d" strokeWidth="2.4" strokeLinejoin="round"/><path d="m222 426 38 22m325 68-24-18" stroke="#d0d2c3" strokeWidth="1"/>{[[343,448,40,17],[538,543,31,12],[686,445,46,18],[428,530,28,10]].map(([x,y,rx,ry])=><ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#6f7c71" opacity=".13"/>)}</g>}

  {editing&&floorTiles.filter(p=>selected==='cabinet'?cabinetWall(p.x,p.y):!cabinetCell(p.x,p.y,cabinet)).map(p=><polygon key={'tile'+p.x+','+p.y} points={tile(p)} className="room-edit-tile" role="button" tabIndex={-1} aria-label={`Place at column ${p.x+1}, row ${p.y+1}`} onClick={()=>onPlace?.(p.x,p.y)}/>)}
  <g className="room-pendant"><path d="M480 42v56" stroke="#a89d83" strokeWidth="3"/>{layout.lighting==='light-bare'?<><path d="M480 90v12" stroke="#696e62" strokeWidth="10"/><path d="M474 100q-16 21 6 31 22-10 6-31Z" fill="#e8dfb9" opacity=".8"/><path d="m477 114 3-5 3 5" stroke="#b5a46d" strokeWidth="2" fill="none"/></>:layout.lighting==='light-moon'?<><circle cx="480" cy="112" r="25" fill="#f6e9b4"/><circle cx="492" cy="100" r="21" fill={wall}/></>:<><path d="M454 110q2-35 26-35t26 35Z" fill="#e4c693"/><ellipse cx="480" cy="111" rx="26" ry="7" fill="#fff1bf"/></>}<ellipse cx="480" cy="355" rx="100" ry="43" fill="#ffeeb9" opacity={night?'.12':'.06'}/></g>
  {layout.lighting==='light-firefly'&&<g><path d="M145 247q160 30 335-175 172 203 335 175" fill="none" stroke="#947c59" strokeWidth="2"/>{[0,1,2,3,4,5,6,7,8].map(i=><circle key={i} className="room-firefly" cx={160+i*80} cy={i<4?250-i*36:i>4?106+(i-4)*36:94} r="6" fill="#ffe9a5" style={{animationDelay:i*.2+'s'}}/>)}</g>}
  {objects.map(obj=>{const p=obj.kind==='cabinet'?project(cabinet.x,cabinet.y):project(obj.x+.5,obj.y+.5);return obj.kind==='cabinet'?<g key="cabinet" className={selected==='cabinet'?'room-selected-object':undefined} transform={`translate(${p.x} ${p.y})`}><RoomCabinet wall={cabinet.x===0?'left':'right'} trophies={trophies} palette={id} editing={editing} onOpen={()=>editing?onSelect?.('cabinet'):onCabinet?.()}/></g>:obj.kind==='furniture'?<g key={obj.id} transform={`translate(${p.x} ${p.y})`} className={selected===obj.id?'room-selected-object':''} role={editing?'button':undefined} tabIndex={editing?0:undefined} aria-label={editing?`Move ${roomItem(obj.id)?.name}`:undefined} onClick={()=>editing&&onSelect?.(obj.id)} onKeyDown={e=>{if(editing&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onSelect?.(obj.id)}}}><title>{roomItem(obj.id)?.name}</title><RoomObject id={obj.id} flip={obj.flip}/></g>:<RoomResident key={obj.id} cat={obj} onInspect={onCat} editing={editing}/>})}
 </svg>
}
