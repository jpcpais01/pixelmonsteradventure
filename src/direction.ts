export const stepAngle=Math.PI/8
export const heading=(angle:number)=>Math.round(angle/stepAngle)&15
export const facing=(angle:number)=>heading(angle)*stepAngle
export function keyboardHeading(x:number,y:number,offset:boolean){
  return facing(Math.atan2(y,x)+(offset?stepAngle:0))
}
