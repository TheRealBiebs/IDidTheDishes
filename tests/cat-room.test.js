import test from 'node:test'
import assert from 'node:assert/strict'
import {ROOM_CATALOG,STARTER_LAYOUT,STYLE_CATEGORIES} from '../src/rewards/cats/room/catalog.js'
import {project,placeRoomItem,openCells,roomPath,roomCats,cabinetCell,roomCabinet,createRoomActors,advanceRoomActors,actorPosition} from '../src/rewards/cats/room/room-logic.js'

test('a moved trophy case reserves its whole footprint and releases its old corner',()=>{
 const original=structuredClone(STARTER_LAYOUT),next=placeRoomItem(original,'cabinet',0,4)
 assert.deepEqual(roomCabinet(original),{x:0,y:0,hidden:false})
 assert.ok(openCells(next.items,next.cabinet).some(p=>p.x===0&&p.y===0))
 for(const [x,y] of [[0,4],[1,4],[0,5]])assert.throws(()=>placeRoomItem(next,'sofa-sage',x,y))
 assert.throws(()=>placeRoomItem(original,'cabinet',0,3)) // Footprint overlaps the box.
 for(const [x,y] of [[7,0],[0,7],[-1,2],[2.5,2],[3,3]])assert.throws(()=>placeRoomItem(original,'cabinet',x,y))
 const path=roomPath({x:0,y:3},{x:0,y:6},next.items,next.cabinet)
 assert.ok(path.length);assert.ok(path.every(p=>!cabinetCell(p.x,p.y,next.cabinet)))
 assert.deepEqual(original,STARTER_LAYOUT)
})

test('hiding a case frees its floor and restoring it cannot cover furniture',()=>{
 const hidden={...structuredClone(STARTER_LAYOUT),cabinet:{x:0,y:0,hidden:true}}
 assert.ok(openCells(hidden.items,hidden.cabinet).some(p=>p.x===0&&p.y===0))
 assert.ok(roomPath({x:0,y:0},{x:2,y:0},hidden.items,hidden.cabinet).length)
 const occupied=placeRoomItem(hidden,'sofa-sage',0,0)
 assert.throws(()=>placeRoomItem(occupied,'cabinet',0,0))
 const restored=placeRoomItem(occupied,'cabinet',4,0)
 assert.equal(restored.cabinet.hidden,false)
 let actors=createRoomActors([{id:'cat',sleeping:false}],restored.items,restored.cabinet)
 for(let i=0;i<40;i++){
  actors=advanceRoomActors(actors,[{id:'cat',sleeping:false}],restored.items,i,restored.cabinet)
  assert.ok(actors.every(a=>!cabinetCell(a.x,a.y,restored.cabinet)&&a.path.every(p=>!cabinetCell(p.x,p.y,restored.cabinet))))
 }
})

test('room catalog offers every requested category and a usable free starter room',()=>{
 assert.equal(new Set(ROOM_CATALOG.map(i=>i.id)).size,ROOM_CATALOG.length)
 for(const category of ['furniture','trees','bowls','litter',...STYLE_CATEGORIES])assert.ok(ROOM_CATALOG.some(i=>i.category===category))
 for(const item of STARTER_LAYOUT.items)assert.equal(ROOM_CATALOG.find(i=>i.id===item.id).price,0)
 for(const category of STYLE_CATEGORIES)assert.equal(ROOM_CATALOG.find(i=>i.id===STARTER_LAYOUT[category]).price,0)
 assert.deepEqual(project(0,0),{x:480,y:250})
})
test('placement rejects collisions, fractional/outside tiles and the cabinet, preserving saved data',()=>{
 const original=structuredClone(STARTER_LAYOUT)
 for(const [x,y] of [[0,0],[1,0],[0,1],[-1,3],[8,3],[2.5,2],[1,3]])assert.throws(()=>placeRoomItem(original,'sofa-sage',x,y))
 const next=placeRoomItem(original,'bed-peach',2,3)
 assert.equal(next.items.filter(i=>i.id==='bed-peach').length,1)
 assert.equal(next.items.find(i=>i.id==='bed-peach').x,2)
 assert.deepEqual(original,STARTER_LAYOUT)
})
test('cats route around furniture using adjacent floor tiles rather than walking through it',()=>{
 const items=[{id:'sofa-sage',x:3,y:3},{id:'tree-oak',x:3,y:4}]
 const path=roomPath({x:2,y:3},{x:4,y:3},items)
 assert.ok(path.length>3)
 path.forEach((p,i)=>{assert.ok(!cabinetCell(p.x,p.y));assert.ok(!items.some(item=>item.x===p.x&&item.y===p.y));if(i)assert.equal(Math.abs(p.x-path[i-1].x)+Math.abs(p.y-path[i-1].y),1)})
 assert.deepEqual(roomPath({x:0,y:0},{x:4,y:3},items),[])
 const trapped=[{x:1,y:2},{x:2,y:1},{x:3,y:2},{x:2,y:3}]
 assert.deepEqual(roomPath({x:2,y:2},{x:4,y:3},trapped),[])
})
test('earned cats retain names and breeds, current companion appears once, other rewards stay out',()=>{
 const awards=[{id:'old',mode:'cats',cat_name:'Mochi',cat_type:7},{id:'cup',mode:'points'}],companion={id:'current',cat_name:'Noodle',variant:2}
 const cats=roomCats(awards,companion)
 assert.equal(cats.length,2);assert.equal(cats[0].cat_name,'Mochi');assert.equal(cats[0].variant,7);assert.equal(cats[0].earned,true)
 assert.equal(cats[1].earned,false);assert.equal(roomCats(awards,{id:'old'}).length,1)
})

test('the starter is drab and cozy architectural finishes must be earned',()=>{
 assert.ok(STARTER_LAYOUT.items.some(i=>i.id==='box-cardboard'));assert.ok(!STARTER_LAYOUT.items.some(i=>i.id.startsWith('tree-')));assert.equal(ROOM_CATALOG.find(i=>i.id==='tree-oak').price,40);
 assert.equal(STARTER_LAYOUT.wallpaper,'wall-drywall');assert.equal(STARTER_LAYOUT.floor,'floor-concrete');assert.equal(STARTER_LAYOUT.curtains,'curtain-none');assert.equal(STARTER_LAYOUT.lighting,'light-bare')
 for(const id of ['wall-cream','floor-oak','curtain-linen','light-warm'])assert.ok(ROOM_CATALOG.find(i=>i.id===id).price>0)
})

test('cats reserve a bed exclusively, sleep on it, and free it when their day resets',()=>{
 const cats=[{id:'a',sleeping:true},{id:'b',sleeping:true}],items=STARTER_LAYOUT.items
 let actors=createRoomActors(cats,items)
 for(let tick=0;tick<40;tick++){
  actors=advanceRoomActors(actors,cats,items,tick)
  const reserved=actors.filter(a=>a.stationId==='bed-peach')
  assert.equal(reserved.length,1)
 }
 const occupant=actors.find(a=>a.phase==='using'&&a.stationId==='bed-peach'),waiting=actors.find(a=>a.id!==occupant.id)
 assert.ok(occupant);assert.equal(waiting.activity,'sleeping');assert.equal(waiting.stationId,null)
 const positioned=actorPosition(occupant,items),bed=items.find(i=>i.id==='bed-peach')
 assert.equal(positioned.x,bed.x);assert.equal(positioned.y,bed.y)
 const awake=cats.map(c=>c.id===occupant.id?{...c,sleeping:false}:c)
 for(let tick=0;tick<20;tick++)actors=advanceRoomActors(actors,awake,items,tick)
 assert.equal(actors.find(a=>a.id===waiting.id).stationId,'bed-peach')
})

test('feeding and litter animations are anchored to the placed station, without overlapping occupants',()=>{
 const cats=Array.from({length:8},(_,i)=>({id:'cat-'+i,sleeping:false})),items=[...STARTER_LAYOUT.items,{id:'tree-oak',x:4,y:4}],seen=new Set()
 let actors=createRoomActors(cats,items)
 for(let tick=0;tick<200;tick++){
  actors=advanceRoomActors(actors,cats,items,Math.floor(tick/12))
  const reservations=actors.map(a=>a.stationId).filter(Boolean)
  assert.equal(reservations.length,new Set(reservations).size)
  for(const actor of actors.filter(a=>a.phase==='using')){
   const p=actorPosition(actor,items),item=items.find(i=>i.id===actor.stationId)
   assert.equal(p.x,item.x);assert.equal(p.y,item.y);seen.add(actor.activity)
  }
 }
 for(const activity of ['eating','using the litter box','napping','scratching','climbing','playing in the box'])assert.ok(seen.has(activity),activity)
})
