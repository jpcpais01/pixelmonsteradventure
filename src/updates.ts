import {version} from '../package.json'
import type {Game} from './game'

type UpdateHost=Pick<Game,'fight'|'flight'|'pane'|'paneTo'|'render'|'persist'>
interface Release {version:string,bytes:number,available:boolean,ready:boolean}
interface UpdatePlugin {
  check():Promise<Release>
  download():Promise<void>
  install():Promise<void>
  addListener(name:'progress',callback:(data:{percent:number})=>void):unknown
}
type Phase='checking'|'current'|'available'|'downloading'|'ready'|'installing'|'opened'|'error'

export class AppUpdates {
  private plugin=(window as Window & {Capacitor?:{Plugins?:{WildlandsUpdates?:UpdatePlugin}}})
    .Capacitor?.Plugins?.WildlandsUpdates
  private release?:Release
  private phase:Phase='current'
  private percent=0
  private error=''
  private listening=false

  private get busy(){return ['checking','downloading','installing'].includes(this.phase)}

  open(g:UpdateHost){
    if(!this.busy&&!this.release?.ready)void this.run('check',g)
    g.paneTo('updates')
  }

  async run(action:'check'|'download'|'install',g:UpdateHost){
    if(this.busy||g.fight||g.flight)return
    if(action==='install'&&!this.release?.ready)return
    if(action==='download'&&!this.release?.available)return
    this.error=''
    this.percent=0
    this.phase=action==='check'?'checking':action==='download'?'downloading':'installing'
    const redraw=()=>{if(g.pane==='updates')g.render()}
    redraw()
    try{
      const plugin=this.plugin
      if(!plugin)throw Error('Missing native updater')
      if(action==='check'){
        this.release=undefined
        const info=await plugin.check()
        if(!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(info.version)||!Number.isSafeInteger(info.bytes))throw Error()
        this.release=info
        this.phase=info.available?info.ready?'ready':'available':'current'
      }else if(action==='download'){
        if(!this.listening){
          plugin.addListener('progress',({percent})=>{
            if(this.phase!=='downloading')return
            this.percent=Math.max(0,Math.min(100,Math.floor(percent)))
            const bar=document.querySelector<HTMLProgressElement>('.updateCard progress')
            if(bar){
              bar.value=this.percent
              bar.nextElementSibling!.textContent=this.progressText()
            }
          })
          this.listening=true
        }
        await plugin.download()
        this.release!.ready=true
        this.phase='ready'
      }else{
        g.persist()
        await plugin.install()
        this.phase='opened'
      }
    }catch(e){
      this.phase='error'
      const code=(e as {code?:string})?.code
      if(code==='VERIFY'||code==='CHECK')this.release=undefined
      this.error=code==='VERIFY'?'The APK could not be verified. Check again for a fresh copy.':
        code==='PERMISSION'?'Allow installs from Wildlands in Android settings, then try again.':
        action==='install'?'Android could not open the installer. Check your install permissions.':
        action==='download'?'Download interrupted. Check your connection and free space.':
        'Could not reach GitHub. Check your connection and try again.'
    }
    redraw()
  }

  private progressText(){return this.percent===100?'Verifying APK…':this.percent+'%'}

  panel(back='Settings'){
    const info=this.release
    const latest=info?.available?'v'+info.version:''
    const state=this.phase
    const titles:Record<Phase,string>={
      checking:'Checking GitHub…',current:'You’re up to date',available:'Wildlands '+latest,
      downloading:'Downloading '+latest,ready:'Ready to install '+latest,
      installing:'Opening Android installer…',opened:'Installer opened',error:'Update paused'
    }
    const message=this.error||(state==='checking'?'Looking for the latest Android release.':
      state==='current'?'You have the latest Android release.':
      state==='available'?((info!.bytes/1048576).toFixed(1)+' MB · Download now and install when you’re ready.'):
      state==='downloading'?'You can return to the game while the download finishes.':
      state==='opened'?'Confirm the update in Android. If you canceled, you can reopen the installer.':
      'Android may ask you to allow installs from Wildlands.')
    const next=info?.ready?'install':info?.available?'download':'check'
    const label=next==='install'?'Install update':next==='download'?'Download APK':'Check again'
    return `<div class="updateCard" role="status">
      <img src="/icon-192.png" width="60" height="60" alt="">
      <div><small>Installed · v${version}</small><h3>${titles[state]}</h3></div>
      ${state==='downloading'?`<div class="updateProgress"><progress aria-label="Download" max="100" value="${this.percent}"></progress><output>${this.progressText()}</output></div>`:''}
      <p>${message}</p></div>
      <footer class="actions"><button data-do="close">${back}</button>
      ${this.busy?'':`<button class="primary" data-do="${next}Update">${label}</button>`}</footer>`
  }
}
