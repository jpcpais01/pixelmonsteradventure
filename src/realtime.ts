import {ref,onValue,onDisconnect,get,remove,set,update,serverTimestamp,type Database,type DatabaseReference} from 'firebase/database'
import type {Game} from './game'
import {capacity,lease,packet,receive} from './visitors.ts'

export class WorldRoom {
  private seat?:DatabaseReference
  private roster?:()=>void
  private subscriptions:(()=>void)[]=[]
  private timer?:ReturnType<typeof setInterval>
  private offset=0
  private last=0
  private previous?:ReturnType<typeof packet>
  private connected=false
  private claiming=false
  private sending=false
  private sid=crypto.randomUUID()
  private generation=0
  private waveAt=0
  private users:Record<string,{uid:string,sid:string,at:number,avatar:string,pose:string,wave:number}>={}
  count=0
  error=''
  private db:Database
  private uid:string
  private g:Game
  private changed:()=>void

  constructor(db:Database,uid:string,g:Game,changed:()=>void){
    this.db=db;this.uid=uid;this.g=g;this.changed=changed
  }
  get joined(){return !!this.seat&&this.connected}
  get started(){return this.timer!==undefined}
  get now(){return Date.now()+this.offset}
  join(){
    if(this.started)return
    this.error='';this.sid=crypto.randomUUID();this.waveAt=0
    this.timer=setInterval(()=>this.tick(),160)
    this.subscriptions=[
      onValue(ref(this.db,'.info/serverTimeOffset'),snap=>this.offset=Number(snap.val())||0),
      onValue(ref(this.db,'.info/connected'),snap=>{
        this.connected=snap.val()===true
        if(!this.connected){
          this.generation++;this.roster?.();this.seat=undefined;this.g.visitors.clear()
          this.changed()
        }else void this.claim()
      })
    ]
    this.changed()
  }
  // Security rules arbitrate simultaneous claims, including clients which
  // both observed the same empty slot. Never trust a local player count.
  private async claim(){
    if(this.claiming||!this.connected||!this.started||this.seat)return
    this.claiming=true
    const generation=this.generation
    const active=()=>generation===this.generation&&this.started&&this.connected
    try{
      const root=ref(this.db,'world')
      const seats=(await get(root)).val()??{}
      const available=Object.keys(seats).filter(i=>seats[i].at>this.now-lease)
      if(!active())return
      this.count=available.length
      if(available.some(i=>seats[i].uid===this.uid&&seats[i].sid!==this.sid))
        return this.fail('This account is already in Willow Vale. Leave on the other device or wait a moment.')
      for(let i=0;i<capacity&&active();i++){
        const user=seats[i]
        if(user&&user.sid!==this.sid&&user.at>this.now-lease)continue
        const seat=ref(this.db,'world/'+i)
        const state=packet(this.g,0)
        const sid=this.sid
        try{
          await set(seat,{uid:this.uid,sid,at:serverTimestamp(),...state})
        }catch(e){
          if(String(e).toLowerCase().includes('permission')&&active()){
            if((await get(seat)).exists())continue
          }
          throw e
        }
        try{await onDisconnect(seat).remove()}catch(e){void remove(seat).catch(()=>{});throw e}
        if(!active()){void remove(seat).catch(()=>{});return}
        this.seat=seat;this.last=Date.now();this.previous=state
        this.roster=onValue(root,snap=>{
          if(this.seat!==seat)return
          const previous=this.users
          this.users=snap.val()??{}
          if(this.users[i]?.sid!==this.sid)return this.fail('Your seat expired. Join again to reconnect.')
          this.refresh(previous)
        },()=>this.fail('World access denied. Check the Realtime Database rules.'))
        this.changed()
        return
      }
      if(active())this.fail('Willow Vale is full. All ten places are taken.')
    }catch{if(active())this.fail('Cannot join Willow Vale. Check the database URL, rules and connection.')}
    finally{this.claiming=false}
  }
  private refresh(previous:typeof this.users){
    let count=0,rosterChanged=false
    const now=this.now
    for(let i=0;i<capacity;i++){
      const data=this.users[i]
      if(data&&data.at>now-lease){
        count++
        if(data.sid!==this.sid){
          const old=this.g.visitors.get(i),last=previous[i]
          if(old&&old.sid===data.sid&&last?.pose===data.pose&&old.avatar===data.avatar&&last.wave===data.wave)continue
          const changed=!old||old.sid!==data.sid||old.avatar!==data.avatar,prior=old?.status
          const visitor=receive(old,data,now)
          if(visitor){
            if(changed||prior!==visitor.status)rosterChanged=true
            visitor.waveUntil-=this.offset
            this.g.visitors.set(i,visitor)
            continue
          }
        }
      }
      if(this.g.visitors.delete(i))rosterChanged=true
    }
    if(rosterChanged||this.count!==count){this.count=count;this.changed()}
  }
  private tick(){
    if(!this.seat){void this.claim();return}
    if(Date.now()-this.last>lease){
      this.fail('Your place expired. Reconnect to Willow Vale.')
      return
    }
    if(this.sending||!this.connected)return
    const next=packet(this.g,this.waveAt)
    const patch:Record<string,unknown>={}
    for(const key of ['pose','avatar','wave'] as const)if(this.previous?.[key]!==next[key])patch[key]=next[key]
    if(!Object.keys(patch).length&&Date.now()-this.last<12000)return
    this.sending=true
    const seat=this.seat
    update(seat,{...patch,at:serverTimestamp()}).then(()=>{
      this.previous=next;this.last=Date.now()
    }).catch(()=>{if(this.seat===seat)this.fail('Connection lost. Join again to reconnect.')})
      .finally(()=>{this.sending=false})
  }
  wave(){
    this.waveAt=Math.round(this.now)
    this.g.waveUntil=Date.now()+2700
    this.tick()
  }
  private fail(message:string){
    this.error=message
    void this.leave()
  }
  async leave(){
    const seat=this.seat
    this.generation++
    clearInterval(this.timer);this.timer=undefined
    this.roster?.();this.roster=undefined
    this.subscriptions.splice(0).forEach(stop=>stop())
    this.connected=false;this.seat=undefined;this.g.visitors.clear()
    this.changed()
    if(seat)try{await remove(seat);await onDisconnect(seat).cancel()}catch{/* Lease expires even on network loss. */}
  }
}
