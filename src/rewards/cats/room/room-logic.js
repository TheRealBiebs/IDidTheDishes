export const ROOM_SIZE=8
export const DEFAULT_CABINET={x:0,y:0,hidden:false}
export const roomCabinet=layout=>layout?.cabinet||DEFAULT_CABINET
export const cabinetCell=(x,y,cabinet=DEFAULT_CABINET)=>!cabinet.hidden&&[[0,0],[1,0],[0,1]].some(([dx,dy])=>x===cabinet.x+dx&&y===cabinet.y+dy)
export const project=(x,y)=>({x:480+(x-y)*44,y:250+(x+y)*23})
export const cellKey=(x,y)=>x+','+y
export const inRoom=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<ROOM_SIZE&&y<ROOM_SIZE
export const cabinetWall=(x,y)=>inRoom(x,y)&&x<ROOM_SIZE-1&&y<ROOM_SIZE-1&&(x===0||y===0)
export function openCells(items=[],cabinet=DEFAULT_CABINET){const occupied=new Set(items.map(i=>cellKey(i.x,i.y)));return Array.from({length:64},(_,i)=>({x:i%8,y:Math.floor(i/8)})).filter(p=>!cabinetCell(p.x,p.y,cabinet)&&!occupied.has(cellKey(p.x,p.y)))}
export function placeRoomItem(layout,id,x,y){
 if(id==='cabinet'){
  const cabinet={...roomCabinet(layout),x,y,hidden:false}
  if(!inRoom(x,y)||x>=ROOM_SIZE-1||y>=ROOM_SIZE-1)throw Error('The trophy case needs room for its full footprint. Choose a column and row from 1 to 7.')
  if(!cabinetWall(x,y))throw Error('Place the trophy case against either back wall (column 1 or row 1).')
  if(layout.items.some(i=>cabinetCell(i.x,i.y,cabinet)))throw Error('The trophy case would overlap furniture. Choose another spot.')
  return {...layout,cabinet}
 }
 if(!inRoom(x,y)||cabinetCell(x,y,roomCabinet(layout)))throw Error('Choose an open floor tile away from the cabinet.')
 if(layout.items.some(i=>i.id!==id&&i.x===x&&i.y===y))throw Error('There’s already something on that tile.')
 const previous=layout.items.find(i=>i.id===id)
 return {...layout,items:[...layout.items.filter(i=>i.id!==id),{id,x,y,flip:previous?.flip||false}]}
}
// Four-neighbour paths keep cats on the floor and out of furniture. An isolated
// cat stays put rather than teleporting through an obstacle.
export function roomPath(start,goal,items=[],cabinet=DEFAULT_CABINET){
 const allowed=new Set(openCells(items,cabinet).map(p=>cellKey(p.x,p.y))),target=cellKey(goal.x,goal.y),first=cellKey(start.x,start.y)
 if(!allowed.has(first)||!allowed.has(target))return []
 const queue=[[start]],seen=new Set([first]);for(let i=0;i<queue.length;i++){const path=queue[i],last=path.at(-1);if(cellKey(last.x,last.y)===target)return path;for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const p={x:last.x+dx,y:last.y+dy},key=cellKey(p.x,p.y);if(allowed.has(key)&&!seen.has(key)){seen.add(key);queue.push([...path,p])}}}return []
}
export function roomCats(earned=[],companion){
 const cats=earned.filter(t=>t.mode==='cats').map(t=>({...t,id:String(t.id),variant:t.cat_type??t.variant??0,cat_name:t.cat_name||'Cat',earned:true}))
 if(companion&&!cats.some(c=>c.id===String(companion.id)))cats.push({...companion,id:String(companion.id),earned:false})
 return cats
}

export function createRoomActors(cats,items=[],cabinet=DEFAULT_CABINET){
 const cells=openCells(items,cabinet)
 return cells.length?cats.map((c,i)=>({...cells[(i*13+8)%cells.length],id:c.id,seed:i+1,path:[],phase:'idle',activity:'exploring',trips:0,dwell:i%4,stationId:null})):[]
}
const stationKind=id=>id.startsWith('bowl-')?'eating':id.startsWith('litter-')?'using the litter box':id.startsWith('tree-')?'scratching':id.startsWith('bed-')||id.startsWith('cushion-')?'napping':null
const stationActivities=id=>id==='box-cardboard'?['climbing','playing in the box']:[stationKind(id)]
// A station is reserved for the entire approach + interaction. Occupants release
// it when they leave. In particular, there can never be two cats in one bed.
export function advanceRoomActors(actors,cats,items,turn=0,cabinet=DEFAULT_CABINET){
 const reserved=new Map(actors.filter(a=>a.stationId).map(a=>[a.stationId,a.id])),cells=openCells(items,cabinet)
 function release(actor){if(reserved.get(actor.stationId)===actor.id)reserved.delete(actor.stationId);return {...actor,stationId:null,phase:'idle',activity:'exploring',path:[],dwell:2,forcedSleep:false}}
 function trip(actor,kind,forcedSleep=false){
  const choices=items.filter(i=>stationActivities(i.id).includes(kind)&&!reserved.has(i.id))
  for(let n=0;n<choices.length;n++){
   const station=choices[(actor.seed+n+actor.trips)%choices.length]
   const routes=cells.filter(p=>Math.abs(p.x-station.x)+Math.abs(p.y-station.y)===1).map(p=>roomPath(actor,p,items,cabinet)).filter(path=>path.length).sort((a,b)=>a.length-b.length)
   if(!routes.length)continue
   const path=routes[0].slice(1);reserved.set(station.id,actor.id)
   return {...actor,stationId:station.id,path,phase:path.length?'walking':'using',activity:kind,dwell:kind==='napping'?14:kind==='using the litter box'?9:7,forcedSleep,trips:actor.trips+1}
  }
  return null
 }
 return actors.map(original=>{
  const cat=cats.find(c=>c.id===original.id);if(!cat)return original
  let actor={...original}
  if(actor.stationId&&!items.some(i=>i.id===actor.stationId))actor=release(actor)
  if(actor.forcedSleep&&!cat.sleeping)actor=release(actor)
  if(cat.sleeping&&!actor.forcedSleep){actor=release(actor);return trip(actor,'napping',true)||{...actor,activity:'sleeping',dwell:0}}
  if(actor.phase==='walking'){
   if(!actor.path.length)return {...actor,phase:actor.stationId?'using':'idle'}
   const next=actor.path[0],path=actor.path.slice(1)
   return {...actor,...next,path,phase:!path.length?(actor.stationId?'using':'idle'):'walking',dwell:actor.stationId?actor.dwell:2}
  }
  if(actor.phase==='using'){
   if(actor.forcedSleep&&cat.sleeping)return actor
   if(actor.dwell>0)return {...actor,dwell:actor.dwell-1}
   return release(actor)
  }
  if(actor.dwell>0)return {...actor,dwell:actor.dwell-1}
  const kind=['exploring','eating','using the litter box','playing in the box','napping','scratching','climbing'][(actor.trips+actor.seed+turn)%7]
  const assigned=kind!=='exploring'&&trip(actor,kind)
  if(assigned)return assigned
  const goal=cells[(actor.seed*7+actor.trips*11+turn*3)%cells.length],path=roomPath(actor,goal,items,cabinet).slice(1)
  return {...actor,path,phase:path.length?'walking':'idle',activity:'exploring',dwell:2,trips:actor.trips+1}
 })
}

export function actorPosition(actor,items){
 const station=actor.phase==='using'&&items.find(i=>i.id===actor.stationId)
 return station?{x:station.x,y:station.y,station}:actor
}
