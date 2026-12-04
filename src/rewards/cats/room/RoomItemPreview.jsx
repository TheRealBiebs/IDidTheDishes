import {useLayoutEffect,useRef,useState} from 'react'
import {RoomObject} from './RoomArt'

// Room objects are drawn around a floor anchor. Frame their actual artwork for
// shop thumbnails instead of leaving short objects at the bottom of a tall room.
export default function RoomItemPreview({id}){
 const art=useRef(null),[frame,setFrame]=useState('-65 -190 130 210')
 useLayoutEffect(()=>{
  const bounds=art.current.getBBox(),padding=10
  if(bounds.width&&bounds.height)setFrame(`${bounds.x-padding} ${bounds.y-padding} ${bounds.width+padding*2} ${bounds.height+padding*2}`)
 },[id])
 return <svg viewBox={frame} preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g ref={art}><RoomObject id={id}/></g></svg>
}
