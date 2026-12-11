import {roomItem} from './catalog'
import {TrophyArt} from '../../TrophyCase'
import ChipStackArt from '../../ChipStackArt'
import StickerArt from '../../glass-stickers/StickerArt'
import {cabinetLayout,roomTrophies,trophyKind} from '../../trophy-layout'

export function Box({w=62,d=28,h=35,color='#b68e69',top='#e1ba91',side='#947457'}){return <g stroke="#584739" strokeOpacity=".12" strokeLinejoin="round"><path d={`M${-w/2},${-h-d/2} 0,${-h-d} ${w/2},${-h-d/2} 0,${-h}Z`} fill={top}/><path d={`M${-w/2},${-h-d/2} 0,${-h} 0,0 ${-w/2},${-d/2}Z`} fill={color}/><path d={`M0,${-h} ${w/2},${-h-d/2} ${w/2},${-d/2} 0,0Z`} fill={side}/></g>}

function SageSofa(){
 // Every panel shares one projection, so seats, arms and back meet cleanly.
 const point=([x,y,z])=>`${x-y},${(x+y)/2-z-32}`
 const panel=(vertices,fill)=><polygon points={vertices.map(point).join(' ')} fill={fill}/>
 function upholstered(x1,x2,y1,y2,z1,z2,top,front,side){return <g>
  {panel([[x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2]],top)}
  {panel([[x1,y2,z2],[x2,y2,z2],[x2,y2,z1],[x1,y2,z1]],front)}
  {panel([[x2,y1,z2],[x2,y2,z2],[x2,y2,z1],[x2,y1,z1]],side)}
 </g>}
 return <g stroke="#688573" strokeWidth="1.2" strokeLinejoin="round">
  {[[ -44,18],[44,18],[44,-15]].map(([x,y])=><path key={`${x}:${y}`} d={`M${point([x,y,12])} ${point([x,y,0])}`} stroke="#84694e" strokeWidth="6" strokeLinecap="round"/>)}
  {upholstered(-50,50,-22,-14,16,66,'#adc6b0','#91af9c','#74937e')}
  {panel([[-44,-13,61],[-2,-13,61],[-2,-13,33],[-44,-13,33]],'#b4cbb7')}
  {panel([[2,-13,61],[44,-13,61],[44,-13,33],[2,-13,33]],'#aec6b2')}
  {upholstered(-50,50,-14,22,10,24,'#a9c1ac','#88a68f','#72917b')}
  {upholstered(-52,-42,-18,24,14,44,'#bed2c0','#9cb9a2','#809f89')}
  {upholstered(-41,-1,-11,21,24,32,'#d1dfcb','#b2c9b1','#9bb79e')}
  {upholstered(1,41,-11,21,24,32,'#cadbc5','#acc5ac','#96b398')}
  {upholstered(42,52,-18,24,14,44,'#bed2c0','#9cb9a2','#809f89')}
 </g>
}
export function RoomObject({id,flip=false,layer='all'}){
 const item=roomItem(id),c=item?.color||'#d8c1aa'
 if(layer==='front')return <g transform={flip?'scale(-1 1)':undefined}>
  {id==='box-cardboard'&&<><path d="M-39-22 0-3 39-22V4L0 24-39 4Z" fill={c}/><path d="M0-3v27l39-20v-26Z" fill="#9c7c55"/><path d="m-8-7 8 4 8-4v12L0 9-8 5Z" fill="#d3b98d" opacity=".8"/></>}
  {id.startsWith('bowl-')&&<path d="M-24-18q1 25 24 25t24-25q-24 14-48 0" fill={c}/>}
  {id.startsWith('litter-')&&<><path d="M-38-16 0 2 38-16V0L0 18-38 0Z" fill={c}/>{id!=='litter-sand'&&<><path d="M0-14 38-32V-68L0-48Z" fill={c}/><path d="m-38-75 38-20 38 27-38 20Z" fill={id==='litter-cottage'?'#e4cfae':'#ead0d9'}/></>}</>}
  {(id.startsWith('bed-')||id.startsWith('cushion-'))&&<path d="M-36-13q3 23 36 23t36-23" fill="none" stroke={c} strokeWidth="10" strokeLinecap="round"/>}
 </g>
 return <g transform={flip?'scale(-1 1)':undefined}><ellipse cy={id==='sofa-sage'?-32:-3} rx={id==='sofa-sage'?66:38} ry={id==='sofa-sage'?24:16} fill="#513e34" opacity=".12"/>
 {id==='box-cardboard'?<g><path d="M-39-22 0-42 39-22 0-3Z" fill="#735e43"/><path d="M-39-22 0-3 39-22V4L0 24-39 4Z" fill={c}/><path d="M0-3v27l39-20v-26Z" fill="#9c7c55"/><path d="m-39-22-13-15 36-16 16 11Zm39-20 15-12 38 17-14 15Z" fill="#c5a57b" stroke="#a88a61" strokeWidth="1"/><path d="m-8-7 8 4 8-4v12L0 9-8 5Z" fill="#d3b98d" opacity=".8"/><path d="m14 6 14-7m-11 13 11-6" stroke="#6e5b44" strokeWidth="1.5" opacity=".5"/></g>
 :id.startsWith('bowl-')?<g>{id==='bowl-duo'&&<ellipse cx="19" cy="-11" rx="22" ry="12" fill="#7da997"/>}{id==='bowl-fountain'?<><path d="M-27-20Q-28 7 0 7T27-20" fill={c}/><ellipse cy="-20" rx="27" ry="14" fill="#d2e9ec"/><path d="M-5-21v-22q5-10 10 0v22" fill="none" stroke="#8cbebf" strokeWidth="6"/><path d="M0-40q18 3 16 20" fill="none" stroke="#e3f9f7" strokeWidth="3"/></>:<><path d="M-24-18q1 25 24 25t24-25" fill={c}/><ellipse cy="-18" rx="24" ry="12" fill="#fff0d6"/><ellipse cy="-17" rx="18" ry="8" fill="#9b7451"/>{[-10,1,9].map((x,i)=><ellipse key={x} cx={x} cy={-17+i%2*3} rx="4" ry="2.6" fill="#cc985d"/>)}</>}</g>
 :id.startsWith('litter-')?<g><Box w={76} d={32} h={17} color={c} top="#efe4ce" side={c}/><path d="m-30-32 30 14 30-14-30-14Z" fill="#d6c7aa"/>{[[-13,-31],[2,-26],[17,-31],[-4,-36],[9,-35]].map(([x,y])=><circle key={x} cx={x} cy={y} r="1.5" fill="#aa987d"/>)}{id!=='litter-sand'&&<><path d="M-38-32V-75q0-28 38-12l38 19v36L0-14Z" fill={c}/><path d="M-27-34v-28q12-24 27 0v40" fill="#796e70"/><path d="m-38-75 38-20 38 27-38 20Z" fill={id==='litter-cottage'?'#e4cfae':'#ead0d9'}/></>}</g>
 :id.startsWith('tree-')?<g><Box w={77} d={33} h={9} color={c} top="#e4d7bd"/><path d="M-19-20v-97m38 82v-120" stroke="#c7b38f" strokeWidth="14"/><path d="M-19-24v-70m38 50v-89" stroke="#a78e66" strokeWidth="14" strokeDasharray="2 4" opacity=".5"/><ellipse cx="-19" cy="-102" rx="34" ry="17" fill={c}/><ellipse cx="19" cy="-156" rx="36" ry="17" fill={id==='tree-oak'?'#e0c4a1':c}/><ellipse cx="19" cy="-159" rx="28" ry="11" fill="#fff4de"/>{id!=='tree-oak'&&<><path d="M-34-53q32 30 63-3" fill="none" stroke={c} strokeWidth="19"/><path d="M-35-112q2-28 27-28t28 29" fill={c}/><circle cx="-4" cy="-120" r="11" fill="#736b65"/></>}<path d="m-45-105 0 22" stroke="#b49a76" strokeWidth="2"/><circle cx="-45" cy="-79" r="6" fill="#b6c5a1"/></g>
 :id==='sofa-sage'?<SageSofa/>
 :id==='shelf-books'?<g><Box w={70} d={23} h={100} color={c} side="#7d634f" top="#d6b68c"/>{[-77,-43].map(y=><g key={y}><path d={`M-30 ${y} 0 ${y+15} 0 ${y+31} -30 ${y+16}Z`} fill="#725b4b"/>{[0,1,2,3].map(i=><path key={i} d={`m${-27+i*6} ${y+15+i*3} v-18 l4 2 v18Z`} fill={['#a3b69d','#d4a49d','#decc95','#96aab9'][i]}/>)}<path d={`M-31 ${y+18} 0 ${y+33}`} stroke="#dfbf91" strokeWidth="4"/></g>)}</g>
 :id==='plant-monstera'?<g><path d="M-20-36h40L14 0q-14 10-28 0Z" fill="#dfb4a0"/><ellipse cy="-36" rx="20" ry="9" fill="#9c7a5f"/><path d="M0-33v-63m0 38-22-23m22 12 23-26" stroke="#628568" strokeWidth="4" fill="none"/>{[[-21,-86,-30],[19,-100,30],[-7,-111,-12],[30,-68,40],[-27,-59,-40]].map(([x,y,a])=><g key={y} transform={`translate(${x} ${y}) rotate(${a})`}><ellipse rx="14" ry="24" fill={c}/><path d="M0-19v38" stroke="#c1d1a2" strokeWidth="1.5"/><path d="m-11-8 10 5m13-4L2 0m-15 7 12 3" stroke="#f0e9d2" strokeWidth="3"/></g>)}</g>
 :id==='rug-sun'?<g><ellipse cy="-8" rx="62" ry="31" fill={c}/><ellipse cy="-8" rx="46" ry="23" fill="none" stroke="#f7e3a9" strokeWidth="5"/><ellipse cy="-8" rx="16" ry="8" fill="#d49b51"/>{Array.from({length:10},(_,i)=><ellipse key={i} cx={Math.cos(i*Math.PI/5)*29} cy={-8+Math.sin(i*Math.PI/5)*14} rx="9" ry="5" fill="#f9d784" transform={`rotate(${i*36} ${Math.cos(i*Math.PI/5)*29} ${-8+Math.sin(i*Math.PI/5)*14})`}/>)}</g>
 :id==='toy-fish'?<g><path d="M-27-25h54L22 0q-22 12-44 0Z" fill="#cfb28a"/><path d="M-22-19h44m-42 8h39m-32 9h27" stroke="#ae8c66" strokeWidth="2"/><circle cx="9" cy="-28" r="14" fill="#bba8cb"/><path d="m-18-23q-17-18-21-7l-7-8v17l7-6q6 15 21 4" fill={c}/><circle cx="-24" cy="-29" r="1.5" fill="#484848"/></g>
 :<g><ellipse cy="-12" rx="38" ry="20" fill={c}/><ellipse cy="-16" rx="30" ry="14" fill={id==='bed-peach'?'#f7decc':'#d8c7e5'}/><path d="M-36-18q-3-19 0-21l17 6q19-9 38 0l17-6q5 5 0 21" fill="none" stroke={c} strokeWidth="9" strokeLinecap="round"/></g>}
 </g>
}


export function RoomCabinet({trophies=[],onOpen,palette,editing=false,wall='left'}){
 const awards=roomTrophies(trophies),layout=cabinetLayout(awards),left=wall==='left',slope=left?-23/44:23/44,ax=left?-55:-24.2,ay=left?58.65:17.25,depth=left?-28.6:28.6,W=84,H=144
 const at=(x,y)=>[ax+x,ay+slope*x+y],points=rows=>rows.map(p=>p.join(',')).join(' '),a=at(0,-H),b=at(W,-H),c=at(left?0:W,0),d=at(left?0:W,-H)
 return <g role="button" tabIndex={0} aria-label={editing?'Move trophy case':`Open trophy cabinet, ${awards.length} rewards`} onClick={onOpen} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onOpen?.()}}} className="room-cabinet-target" data-wall={wall}><title>{editing?'Move trophy case':'Open your trophy cabinet'}</title>
  <polygon points={points([at(0,0),at(W,0),[at(W,0)[0]+depth,at(W,0)[1]-14.95],[ax+depth,ay-14.95]])} fill="#655342" opacity=".15"/>
  <polygon points={points([a,b,[b[0]+depth,b[1]-14.95],[a[0]+depth,a[1]-14.95]])} fill="#d8b88e" stroke="#9d7956" strokeWidth="1"/>
  <polygon points={points([c,d,[d[0]+depth,d[1]-14.95],[c[0]+depth,c[1]-14.95]])} fill={left?'#9b7957':'#ac8861'} stroke="#927050" strokeWidth="1"/>
  <g transform={`matrix(1 ${slope} 0 1 ${ax} ${ay})`}>
   <rect y={-H} width={W} height={H} rx="2" fill="#bc986d" stroke="#927050" strokeWidth="1"/>
   <rect x="6" y="-137" width="72" height="126" fill="#e0d2b6"/>
   <svg x="6" y="-137" width="72" height="126" viewBox={`0 0 300 ${layout.height}`} preserveAspectRatio="none" className="room-cabinet-layout" overflow="hidden">
    {layout.shelves.map((y,i)=><rect key={i} x="0" y={y} width="300" height="5" fill="#ad895e"/>)}
    {layout.items.map(item=>{const t=awards[item.index];return <svg key={item.key} x={item.x-item.w/2} y={item.y-item.h} width={item.w} height={item.h} viewBox={`0 0 ${item.w} ${item.h}`} overflow="visible" data-reward-id={t.id} data-shelf={item.shelf}>{t.kind==='poker_bank'?<ChipStackArt layers={item.layers} value={item.value} color={item.color} ink={item.ink}/>:<TrophyArt kind={trophyKind(t.mode)} palette={palette} appearance={t}/>}</svg>})}
    {!awards.length&&<text x="150" y={layout.height/2} textAnchor="middle" fill="#8f7c62" fontSize="20">Your keepsakes</text>}
    <rect width="300" height={layout.height} fill="#f6ffff" opacity=".12"/>
    {awards.filter(t=>t.kind==='glass_sticker'&&t.placement).map((t,i)=><g key={t.id||i} transform={`translate(${t.placement.x*3} ${t.placement.y*layout.height/100}) rotate(${t.placement.angle||0})`} data-glass-sticker={t.id}><svg x="-19" y="-19" width="38" height="38"><StickerArt design={t.design}/></svg></g>)}
   </svg>
   <path d="M42-137V-11" stroke="#b5966f" strokeWidth="1"/><path d="m10-133 20 0-20 70m37-70 20 0-25 75" fill="#fff" opacity=".14"/><circle cx="38" cy="-73" r="1.5" fill="#a77d46"/><circle cx="46" cy="-73" r="1.5" fill="#a77d46"/>
   <rect x="3" y="-8" width="78" height="6" fill="#a6825d"/>
  </g>
 </g>
}
