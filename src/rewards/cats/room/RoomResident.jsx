import CatArt from '../CatArt'
import {catType} from '../catalog'
import {project} from './room-logic'
import {RoomObject} from './RoomArt'

export default function RoomResident({cat,onInspect,editing}){
 const using=cat.phase==='using',eating=using&&cat.activity==='eating',litter=using&&cat.activity==='using the litter box',bed=using&&cat.activity==='napping',box=using&&cat.station?.id==='box-cardboard',climbing=box&&cat.activity==='climbing',playing=box&&!climbing,sleeping=bed||(cat.activity==='sleeping'&&!cat.path.length)
 const p=project(cat.x+.5,cat.y+.5),closedBox=litter&&cat.station?.id!=='litter-sand',width=closedBox?55:bed?74:80,height=closedBox?44:bed?48:64
 const offset=climbing?{x:0,y:-37}:playing?{x:0,y:-10}:eating?{x:12,y:0}:bed?{x:0,y:-15}:litter?{x:closedBox?(cat.station.flip?15:-15):0,y:closedBox?-4:-8}:{x:0,y:0}
 const name=cat.cat_name||catType(cat.variant)[0],activity=cat.phase==='walking'?'walking':cat.activity
 const facing=(litter&&closedBox&&cat.station.flip)||(!using&&cat.path[0]?.x<cat.actor.x)
 const animation=climbing?'room-cat-climbing':playing?'room-cat-box-play':eating?'room-cat-eating':litter?'room-cat-litter':sleeping?'room-cat-sleeping':''
 const stationPosition=cat.station&&project(cat.station.x+.5,cat.station.y+.5)
 return <><g className={`room-roaming-cat ${animation}`} data-activity={activity} data-station={cat.stationId||undefined} data-phase={cat.phase} style={{transform:`translate(${p.x}px, ${p.y}px)`,transition:editing?'none':'transform 1.05s linear'}} role="button" tabIndex={0} aria-label={`${name}, ${activity}`} onClick={()=>onInspect?.(cat)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onInspect?.(cat)}}}>
  <title>{name} · {activity}</title>
  <g transform={`translate(${offset.x-width/2} ${offset.y-height+6}) ${facing?`translate(${width} 0) scale(-1 1)`:''}`}><g className={cat.phase==='walking'?'room-cat-walk':'room-cat-idle'}><svg width={width} height={height} overflow="visible"><CatArt type={cat.variant} sleeping={sleeping} pose={eating?'eat-floor':''}/></svg></g></g>
  {eating&&<g className="room-eating-crumbs" fill="#b18a55"><circle cx="-7" cy="-19" r="1.5"/><circle cx="4" cy="-21" r="1.3"/></g>}
  {litter&&<g className="room-litter-grains" fill="#b5a384"><circle cx="-14" cy="-21" r="2"/><circle cx="12" cy="-18" r="1.5"/><circle cx="4" cy="-24" r="1.4"/></g>}
 </g>{using&&cat.station&&!climbing&&<g className="room-station-foreground" data-station={cat.station.id} transform={`translate(${stationPosition.x} ${stationPosition.y})`} pointerEvents="none"><RoomObject id={cat.station.id} flip={cat.station.flip} layer="front"/></g>}</>
}

