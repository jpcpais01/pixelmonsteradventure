import type {Backend,Snapshot} from './firebase'
import type {WorldRoom} from './realtime'
import type {Game} from './game'
import {slotKey} from './save'
import {species} from './combat'
import './account.css'

const escapeText=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const button=(id:string,label:string,primary=false)=>`<button data-do="cloud-${id}" class="${primary?'primary':''}">${label}</button>`

export function keeperState(profile:string,cloud:Snapshot){
  // A local checkpoint is only valid for the authenticated UID and the
  // revision we just obtained from Firestore. A newer cloud save wins.
  const key=slotKey(profile)
  function validate(state:string){
    const save=JSON.parse(state)
    if(!save.created||!Array.isArray(save.party)||save.party.length>species.length||
      !save.party.every((m:{id:number,level:number,hp:number})=>Number.isInteger(m.id)&&species[m.id]&&
        Number.isInteger(m.level)&&m.level>=1&&Number.isFinite(m.hp))||
      !Number.isFinite(save.pos?.x)||!Number.isFinite(save.pos?.y))throw Error('invalid')
  }
  // A full storage quota or a damaged checkpoint must not lock a player
  // out of a valid cloud save.
  try{
    const cached=localStorage.getItem(key)
    if(cached&&localStorage.getItem(key+'/revision')===String(cloud.revision)){
      validate(cached)
      return {profile,state:cached}
    }
  }catch{/* fall through to the authenticated snapshot */}
  if(cloud.state)validate(cloud.state)
  return {profile,state:cloud.state}
}

export class Account {
  private api?:Backend
  private room?:WorldRoom
  private message=''
  private confirm=''
  private g:Game
  private pending?:number
  private writing?:Promise<void>
  private lastWrite=0
  private revision=0
  private baseline=''
  private latest=''
  private leaving=false
  private admitted=false
  private from='settings'
  private report:(active:boolean,reason:string)=>void=()=>{}
  get online(){return !!this.room?.joined&&!!this.api?.uid&&this.api.profile===this.g.profile&&!this.leaving&&navigator.onLine}
  get count(){return this.room?.count??0}

  constructor(g:Game){this.g=g}

  start(api:Backend,cloud:Snapshot,state:string,report:(active:boolean,reason:string)=>void){
    const g=this.g
    this.api=api
    this.report=report
    this.revision=cloud.revision
    this.baseline=cloud.state
    this.latest=state
    g.switchingProfile=true
    const room=this.room=api.room(g,this.connection)
    let rosterSize=g.party.length,wins=g.save.wins,chapter=g.save.quests.index
    g.onSave=state=>{
      this.latest=state
      const important=rosterSize!==g.party.length||wins!==g.save.wins||chapter!==g.save.quests.index
      rosterSize=g.party.length;wins=g.save.wins;chapter=g.save.quests.index
      if(important&&this.online){
        // Keep a first companion, victory or quest claim safe across device changes.
        void this.saveLatest()
      }else if(this.online&&state!==this.baseline)this.queue()
    }
    api.watch(()=>{
      if(!this.leaving&&(!api.uid||api.profile!==g.profile))this.block('Account changed. Reconnect to load your keeper.')
    })
    window.addEventListener('storage',e=>{
      if(!this.leaving&&this.admitted&&e.key===g.localKey&&e.newValue!==this.latest)
        this.block('This adventure is open in another tab.')
    })
    window.addEventListener('offline',this.connection)
    window.addEventListener('online',this.connection)
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&this.online){
        g.persist()
        void this.saveLatest()
      }else if(!document.hidden)this.connection()
    })
    window.addEventListener('pagehide',()=>{
      g.switchingProfile=true
      this.leaving=true
      clearTimeout(this.pending)
      void room.leave()
    })
    window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
    room.join()
  }
  private block(reason:string){
    this.g.switchingProfile=this.leaving=true
    clearTimeout(this.pending)
    this.report(false,reason)
    void this.room?.leave()
  }
  private checkpoint(){
    const key=this.g.localKey
    try{
      // Commit the revision last. Never bless an older cached state after
      // an interrupted write, storage quota error or cross-device conflict.
      localStorage.removeItem(key+'/revision')
      if(this.latest)localStorage.setItem(key,this.latest)
      else localStorage.removeItem(key)
      localStorage.setItem(key+'/revision',String(this.revision))
    }catch{this.message='Device storage unavailable. Cloud saves are still active.'}
  }
  private connection=()=>{
    if(this.leaving)return
    const online=this.online
    const g=this.g
    if(online&&!this.admitted){
      this.admitted=true
      this.checkpoint()
    }
    g.switchingProfile=!online
    this.report(online,this.room?.error??'')
    if(online&&this.latest!==this.baseline)this.queue()
    this.redraw()
  }
  private queue(){
    if(this.pending!==undefined)return
    this.pending=window.setTimeout(()=>{
      this.pending=undefined
      void this.flush()
    },Math.max(900,30000-(Date.now()-this.lastWrite)))
  }
  private async saveLatest(){
    if(this.writing)await this.writing
    await this.flush()
  }
  private async flush(){
    if(this.writing)return this.writing
    if(!this.online||!this.latest||this.latest===this.baseline)return
    const state=this.latest
    const write=async()=>{
      try{
        const revision=await this.api!.write(state,this.revision)
        this.baseline=state
        this.revision=revision
        this.message='Progress saved to your Google account.'
        if(!this.leaving)this.checkpoint()
      }catch(error){
        if((error as Error).message==='conflict'){
          try{localStorage.setItem(this.g.localKey+'/previous',this.latest)}catch{/* cloud takes priority */}
          this.block('Your adventure changed on another device. Reconnect to load the latest save.')
          return
        }
        this.message='Cloud save delayed. Retrying automatically.'
        this.g.notify(this.message)
      }finally{
        this.lastWrite=Date.now()
        this.writing=undefined
        if(this.online&&this.latest!==this.baseline)this.queue()
      }
    }
    this.writing=write()
    await this.writing
  }
  private redraw=()=>{
    if(this.g.pane==='account')this.g.render()
    const badge=document.querySelector<HTMLElement>('.worldBadge')
    if(badge){
      badge.hidden=!this.online
      badge.querySelector('span')!.textContent=`${this.count} / 10`
    }
  }
  open(){
    if(this.g.fight||this.g.flight)return
    this.from=this.g.pane==='creation'?'creation':this.g.pane==='settings'?'settings':''
    this.confirm=this.message=''
    this.g.persist()
    this.g.paneTo('account')
  }
  close(){
    if(this.confirm){this.confirm='';this.redraw();return}
    this.g.paneTo(this.from)
  }
  async run(action:string){
    if(!this.online||!this.api)return
    if(action==='back'){this.confirm='';this.redraw();return}
    if(/^meet[0-9]$/.test(action)){
      const v=this.g.visitors.get(Number(action.at(-1)))
      if(!v)return this.g.notify('That keeper has left.')
      this.g.paneTo()
      this.g.go({x:v.tx,y:v.ty})
      return
    }
    if(action==='roster'||action==='logout'){this.confirm=action;this.redraw();return}
    if(action==='wave'){this.room?.wave();this.g.paneTo();return}
    if(action==='save'||action==='signout'){
      this.confirm='saving'
      this.redraw()
      await this.saveLatest()
      if(this.latest===this.baseline)this.message='Progress saved to your Google account.'
      this.confirm=''
      if(action==='signout'&&this.online&&this.latest===this.baseline){
        this.g.switchingProfile=this.leaving=true
        this.report(false,'Signing out…')
        await Promise.race([this.room!.leave(),new Promise(resolve=>setTimeout(resolve,2000))])
        try{await this.api.logout()}finally{location.reload()}
      }
      this.redraw()
    }
  }
  panel(){
    const g=this.g
    const wrap=(title:string,body:string,actions='')=>`<div class="accountBody"><h3>${title}</h3>${body}
      ${this.message?`<p role="status">${this.message}</p>`:''}</div>${actions?`<footer class="actions">${actions}</footer>`:''}`
    if(this.confirm==='saving')return wrap('Saving progress…','')
    if(this.confirm==='roster'){
      const list=Array.from(g.visitors,([i,v])=>button('meet'+i,
        `<i data-pic="visitor${i}"></i><span><b>${escapeText(v.character.name)}</b><small>Lv. ${v.level} · ${v.status===2?'Traveling':v.status?'In battle':Math.round(Math.hypot(v.tx-g.hero.x,v.ty-g.hero.y)/10)+' m away'}</small></span><i data-pic="face${v.id+(v.evo?species.length:0)}"></i>›`)).join('')
      return wrap('Meet another keeper',`<p>Travel to their last known location.</p><div class="visitorList">${list||'No other keepers online.'}</div>`,button('back','Back'))
    }
    if(this.confirm==='logout')return wrap('Sign out?','<p>Save your progress and leave Willow Vale.</p>',
      button('back','Cancel')+button('signout','Sign out',true))
    return wrap(escapeText(this.api?.email??'Willow Vale'),`<div class="valeRoom"><strong>Willow Vale · ${this.count} / 10</strong>
      <p>${g.starter?'Choose a companion to start exploring.':'Other keepers can see your name, appearance and location.'}</p>
      ${g.starter?'':(g.visitors.size?button('roster','Meet'):'')+button('wave','Wave',true)}</div>`,
      button('logout','Sign out')+(g.save.created?button('save','Save now'):''))
  }
}
