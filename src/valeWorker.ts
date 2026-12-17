import {landscape} from './vale'

// Dedicated clock and canvas. Map generation and shader compilation can
// block the main thread for seconds on lower-end Android devices.
let draw:ReturnType<typeof landscape>|undefined
let frame=0
function animate(now:number){
  draw!(now*.001)
  frame=requestAnimationFrame(animate)
}
onmessage=({data})=>{
  if(data.canvas){
    draw=landscape(data.canvas)
    draw(0)
    postMessage('ready')
  }
  cancelAnimationFrame(frame)
  if(data.run)frame=requestAnimationFrame(animate)
}
