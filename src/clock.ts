// Saved world time counts seconds since 9 AM. Animation time stays separate.
const secondsPerHour=24
export const restHours=6
export const restDuration=restHours*secondsPerHour
const worldMinutes=(seconds:number)=>(seconds*(60/secondsPerHour)+9*60)%(24*60)
export const worldHour=(seconds:number)=>worldMinutes(seconds)/60
export function isNight(seconds:number){
  const hour=worldHour(seconds)
  return hour>=18||hour<6
}
export function timeLabel(seconds:number){
  const minutes=Math.floor(worldMinutes(seconds)),hour=Math.floor(minutes/60)
  return (hour%12||12)+':'+String(minutes%60).padStart(2,'0')+(hour>=12?' PM':' AM')
}

/** Native refresh in normal mode. Carry fractional time across the optional
 * 30 Hz cap instead of discarding a display refresh whenever a callback is early. */
export class FrameClock {
  private last?:number
  private next=0
  reset(){this.last=undefined;this.next=0}
  tick(now:number,low:boolean){
    if(this.last===undefined){this.last=now;this.next=now+1000/30;return 0}
    if(low&&now+.5<this.next)return 0
    const elapsed=now-this.last
    if(elapsed<=0)return 0
    this.last=now
    const interval=1000/30
    this.next=low&&this.next&&now-this.next<interval?this.next+interval:low?now+interval:0
    return Math.min(.0833333333,elapsed/1000)
  }
}
export function simulate(dt:number,game:{update:(step:number)=>void}){
  // Identical substeps avoid a microscopic final step resetting walk state.
  const steps=Math.ceil(dt*60-1e-8)
  for(let i=0;i<steps;i++)game.update(dt/steps)
}
