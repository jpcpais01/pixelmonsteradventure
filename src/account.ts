import type {Backend,Snapshot} from './firebase'
import type {WorldRoom} from './realtime'
import type {Game} from './game'
import {profileKey,slotKey} from './save'
import {species} from './combat'
import {loadCharacter,levelOf,jobs} from './progression'
import './account.css'

function summary(state:string){
  const save=JSON.parse(state)
  if(!save.created||!Array.isArray(save.party)||save.party.length>species.length||
    !save.party.every((m:{id:number,level:number,hp:number})=>Number.isInteger(m.id)&&species[m.id]&&
      Number.isInteger(m.level)&&m.level>=1&&Number.isFinite(m.hp))||
    !Number.isFinite(save.pos?.x)||!Number.isFinite(save.pos?.y))throw Error('invalid')
  const c=loadCharacter(save.character)
  return `${c.name} · ${jobs[c.job]} Lv. ${levelOf(save.xp)} · ${save.party.length} companions`
}
const escapeText=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const button=(id:string,label:string,primary=false)=>`<button data-do="cloud-${id}" class="${primary?'primary':''}">${label}</button>`
const errors:Record<string,string>={
  setup:'Online services are awaiting Firebase setup. Your adventure is saved on this device.',
  'android-setup':'Add the Google web client ID to Firebase configuration for Android sign-in.',
  'auth/popup-closed-by-user':'Sign-in cancelled.',
  'auth/popup-blocked':'Allow the Google sign-in window, then try again.',
  'auth/unauthorized-domain':'Add this site to the authorized domains in Firebase Authentication.',
  'permission-denied':'Access denied. Check the Firebase sign-in provider and database rules.',
  conflict:'The cloud save changed on another device. Choose which adventure to keep.',
  invalid:'This save cannot be opened safely. Your current progress is unchanged.'
}

export class Account {
  private api?:Backend
  private room?:WorldRoom
  private busy=false
  private message=''
  private confirm=''
  private cloud?:Snapshot
  private ready=false
  private synced=false
  private g:Game
  private pending?:number
  private lastWrite=0
  private revision=0
  private baseline=''
  private latest=''
  private leaving=false
  private from='settings'
  private get linked(){return !!this.api?.uid&&this.api.profile===this.g.profile}
  get online(){return this.room?.joined}
  get count(){return this.room?.count??0}

  constructor(g:Game){
    this.g=g
    window.addEventListener('storage',e=>{
      if(this.leaving)return
      if(e.key===profileKey){
        g.switchingProfile=this.leaving=true
        location.reload()
      }else if(g.profile&&e.key===g.localKey&&e.newValue!==this.latest){
        // A second tab took over. Pause this one instead of letting two
        // game loops write alternating snapshots and reload each other.
        g.switchingProfile=this.leaving=true
        void this.room?.leave()
        const dialog=document.createElement('dialog')
        dialog.className='otherTab'
        dialog.innerHTML='<p>Your adventure is open in another tab.</p><button>Continue here</button>'
        dialog.querySelector('button')!.onclick=()=>location.reload()
        dialog.oncancel=e=>e.preventDefault()
        document.body.append(dialog)
        dialog.showModal()
      }
    })
    if(!g.profile)return
    this.latest=localStorage.getItem(g.localKey)||''
    this.revision=Number(localStorage.getItem(g.localKey+'/revision'))||0
    g.onSave=state=>{
      this.latest=state
      if(this.leaving||state===this.baseline)return
      this.queue()
    }
    window.addEventListener('online',()=>this.retry())
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){
        if(!g.flight&&!g.fight)g.persist()
        void this.flush()
      }else this.retry()
    })
    void this.run('init')
  }
  private retry(){
    if(!this.busy&&!this.leaving&&(!this.synced||!this.ready))void this.run('init')
  }
  private queue(){
    if(this.pending!==undefined)return
    this.pending=window.setTimeout(()=>{
      this.pending=undefined
      void this.flush()
    },Math.max(3000,35000-(Date.now()-this.lastWrite)))
  }
  private async flush(){
    if(!this.linked||!this.synced||this.leaving||!this.latest||this.latest===this.baseline)return
    if(this.busy){this.queue();return}
    await this.run('save')
  }
  private redraw=()=>{
    if(this.g.pane==='account')this.g.render()
    const badge=document.querySelector<HTMLElement>('.worldBadge')
    if(badge){
      badge.hidden=!this.online
      badge.textContent=`●  ${this.count} / 10`
    }
  }
  open(){
    if(this.g.fight||this.g.flight)return
    this.from=this.g.pane==='creation'?'creation':this.g.pane==='settings'?'settings':''
    this.confirm=''
    this.g.persist()
    this.g.paneTo('account')
    if(!this.api&&!this.busy)void this.run('init')
  }
  close(){
    if(this.confirm){this.confirm='';this.redraw();return}
    this.g.paneTo(this.from)
  }
  private remember(profile:string,state:string,revision:number){
    const key=slotKey(profile)
    localStorage.setItem(key+'/revision',String(revision))
    this.revision=revision
    this.baseline=state
    this.lastWrite=Date.now()
    this.synced=true
  }
  private change(profile:string,state:string,revision:number){
    if(state)summary(state)
    const key=slotKey(profile)
    const old=localStorage.getItem(key)
    if(old&&old!==state)localStorage.setItem(key+'/previous',old)
    if(state)localStorage.setItem(key,state)
    this.remember(profile,state,revision)
    localStorage.setItem(profileKey,profile)
    this.g.switchingProfile=this.leaving=true
    location.reload()
  }
  private async inspect(){
    const api=this.api!
    this.ready=false
    const saved=await api.read()
    if(saved)summary(saved.state)
    this.cloud=saved
    this.ready=true
    if(this.linked){
      if((saved?.revision??0)!==this.revision&&saved?.state!==this.latest){
        this.synced=false
        void this.room?.leave()
        this.message=errors.conflict
        this.g.notify('Cloud save changed · Open Account')
        return
      }
      this.synced=true
      this.revision=saved?.revision??0
      this.baseline=saved?.state??''
      if(this.latest!==this.baseline)this.queue()
    }
  }
  private async setup(){
    if(this.api)return
    const api=this.api=await (await import('./firebase')).connect()
    const identity=api.uid
    let first=true
    api.watch(()=>{
      if(first){first=false;return}
      if(!this.leaving&&this.g.profile&&identity&&api.uid!==identity){
        void this.room?.leave()
        this.synced=false
        localStorage.removeItem(profileKey)
        location.reload()
      }
    })
  }
  async run(action:string){
    if(this.busy||this.leaving)return
    if(action==='back'){this.confirm='';this.redraw();return}
    if(/^meet[0-9]$/.test(action)){
      const v=this.g.visitors.get(Number(action.at(-1)))
      if(!v)return this.g.notify('That keeper has left.')
      this.g.paneTo()
      this.g.go({x:v.tx,y:v.ty})
      return
    }
    if(action==='roster'){this.confirm='roster';this.redraw();return}
    if(action==='wave'){this.room?.wave();this.g.paneTo();return}
    if(action==='join'){
      if(!this.linked||!this.synced||this.g.starter)return
      this.room??=this.api!.room(this.g,this.redraw)
      this.room.join();return
    }
    if(action==='leave'){void this.room?.leave();return}
    if(action==='replace'||action==='logout'||action==='restore'){
      this.confirm=action;this.redraw();return
    }
    this.confirm=''
    this.busy=true;this.message=''
    this.redraw()
    try{
      if(action==='signout'){
        this.leaving=true
        if(this.room)await Promise.race([this.room.leave(),new Promise(resolve=>setTimeout(resolve,2000))])
        if(this.linked&&this.synced&&this.latest&&this.latest!==this.baseline&&navigator.onLine){
          const state=this.latest,api=this.api!
          try{
            const revision=await api.write(state,this.revision)
            this.remember(api.profile,state,revision)
          }catch{/* The local account slot retains unsynced progress. */}
        }
        if(this.api)await this.api.logout()
        localStorage.removeItem(profileKey)
        location.reload();return
      }
      await this.setup()
      const api=this.api!
      if(action==='login')await api.login()
      if(!api.uid)return
      if(action==='init'||action==='login'||action==='check')await this.inspect()
      if(action==='load'&&this.ready&&this.cloud){
        const fresh=await api.read()
        if(!fresh||fresh.revision!==this.cloud.revision)throw Error('conflict')
        this.change(api.profile,fresh.state,fresh.revision)
      }
      if(action==='copy'&&this.ready){
        const local=localStorage.getItem(this.g.localKey)||''
        if(local){
          summary(local)
          const version=await api.write(local,this.cloud?.revision??0)
          this.change(api.profile,local,version)
        }else if(!this.cloud)this.change(api.profile,'',0)
      }
      if(action==='save'&&this.linked&&this.synced&&this.latest){
        if(this.latest===this.baseline){this.message='Already saved to your Google account.';return}
        const state=this.latest
        const revision=await api.write(state,this.revision)
        if(this.leaving)return
        this.cloud={state,revision}
        this.remember(api.profile,state,revision)
        this.message='Progress saved to your Google account.'
      }
    }catch(error){
      this.leaving=false
      const e=error as {code?:string,message?:string}
      if(e.message==='conflict'){
        this.synced=false
        try{await this.inspect()}catch{this.ready=false}
      }
      this.message=errors[e.code??'']??errors[e.message??'']??(action==='login'?'Google sign-in failed or was cancelled. Try again.':'Cloud unavailable. Progress stays on this device. Retry when connected.')
      if(action==='save'){
        this.g.notify(this.synced?'Cloud save delayed · Progress saved locally':'Save conflict · Open Account')
        if(this.synced){this.lastWrite=Date.now();this.queue()}
      }
    }finally{
      this.busy=false
      this.redraw()
    }
  }
  panel(){
    const api=this.api,room=this.room,g=this.g
    const wrap=(title:string,body:string,actions='')=>`<div class="accountBody"><h3>${title}</h3>${body}
      ${this.message?`<p role="status">${this.message}</p>`:''}</div>${actions?`<footer class="actions">${actions}</footer>`:''}`
    if(this.busy)return wrap('Connecting…','<p>Checking your account and save.</p>')
    if(this.confirm==='roster'){
      const list=Array.from(g.visitors,([i,v])=>button('meet'+i,escapeText(v.character.name)+' · Lv. '+v.level+'  ›')).join('')
      return wrap('Meet another keeper',`<p>Travel to their last known location.</p><div class="visitorList">${list||'No other keepers online.'}</div>`,button('back','Back'))
    }
    if(this.confirm){
      const out=this.confirm==='logout',restore=this.confirm==='restore'
      const detail=out?'Return to guest play on this device. Unsynced progress stays in this account’s local slot.':
        restore?'Open the cloud adventure on this device. The guest save stays separate.':'This replaces your current cloud adventure with the save on this device.'
      return wrap(out?'Sign out?':restore?'Load cloud save?':'Replace cloud save?',`<p>${detail}</p>`,
        button('back','Cancel')+button(out?'signout':restore?'load':'copy',out?'Sign out':restore?'Load adventure':'Replace cloud save',true))
    }
    if(!api?.uid)return wrap('Take your adventure with you',
      '<p>Save across devices and meet other keepers in Willow Vale. Your guest adventure stays on this device.</p>',
      (g.profile?button('logout','Guest play'):'')+(!api?button('init','Retry'):button('login','Sign in with Google',true)))
    const email=escapeText(api.email)
    const out=button('logout','Sign out')
    if(!this.ready)return wrap(email,'',out+button('check','Retry',true))
    if(!this.linked||!this.synced){
      const local=localStorage.getItem(g.localKey)
      const row=(label:string,text:string)=>`<div class="saveRow"><b>${label}</b>${text}</div>`
      return wrap('Choose your adventure',`<p>${email}</p>${row('Device',local?summary(local):'New adventure')}${row('Cloud',this.cloud?summary(this.cloud.state):'No save yet')}`,
        out+(this.cloud?(local?button('replace','Use device'):'')+button('restore','Load cloud',true):button('copy',local?'Link device save':'Start adventure',true)))
    }
    const label=room?.joined?`Willow Vale · ${room.count} / 10`:room?.started?'Connecting to Willow Vale…':'Willow Vale · 10 players'
    return wrap(email,`<div class="valeRoom"><strong>${label}</strong>
      <p>${room?.error||(g.starter?'Choose a companion to unlock multiplayer.':'Share your hero name, appearance and location. Explore together and wave. Battles stay personal.')}</p>
      ${g.starter?'':room?.joined?button('leave','Leave world')+(g.visitors.size?button('roster','Meet'):'')+button('wave','Wave',true):room?.started?button('leave','Cancel'):button('join','Join world',true)}</div>`,
      out+button('check','Check cloud')+button('save','Save now'))
  }
}
