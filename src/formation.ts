// Cells run left (rear) to right (front), looking down on the team.
// The array is indexed by lineup slot. Vacant slots keep their positions.
export const formations = [
  {name:'Wedge', cells:[5,1,7,0,6]},
  {name:'Wall', cells:[5,2,8,1,7]},
  {name:'Split', cells:[3,2,8,0,6]},
]

export function loadFormation(value?:unknown):number[]{
  const cells=Array.isArray(value)?value.slice(0,5):[]
  const used=new Set<number>()
  const fallback=[...formations[0].cells,3,4,2,8]
  return formations[0].cells.map((_,slot)=>{
    const cell=cells[slot]
    const next=Number.isInteger(cell)&&cell>=0&&cell<9&&!used.has(cell)
      ?cell:fallback.find(n=>!used.has(n))!
    used.add(next)
    return next
  })
}

export function moveSlot(cells:number[],slot:number,cell:number){
  const other=cells.indexOf(cell)
  if(other!==-1)cells[other]=cells[slot]
  cells[slot]=cell
}

export function station(cell:number){
  return {forward:cell%3-1,lateral:Math.floor(cell/3)-1}
}

// Keep even a back corner inside the playable disc. Mirror enemy ranks
// through the centre so both teams see their own front facing the other.
export function ringSpawn(center:{x:number,y:number},cell:number,side:1|-1){
  const post=station(cell)
  return {station:post,x:center.x+side*(75-39*post.forward),y:center.y-side*50*post.lateral}
}
