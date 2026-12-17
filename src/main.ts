import {installDisplay,measureDisplay,nativeAndroid} from './display'
import './styles.css'
import './dialogs.css'
import {AppUpdates} from './updates'
import {version} from '../package.json'
import type {Backend} from './firebase'

const el=(id:string)=>document.getElementById(id)!
const launch=el('launch'),login=el('login'),retry=el('retry'),logout=el('switch')
const status=el('launchStatus'),meter=launch.querySelector<HTMLElement>('.passageMeter')!
const updateButton=el('titleUpdate'),installer=el('installer') as HTMLDialogElement
if(nativeAndroid){
  const updates=new AppUpdates()
  const host={
    fight:null,flight:undefined,pane:'',
    persist(){},
    paneTo(name=''){this.pane=name;this.render()},
    render(){installer.innerHTML=updates.panel('Back')}
  }
  updateButton.onclick=()=>{updates.open(host);installer.showModal()}
  installer.onclose=()=>{host.pane='';installer.replaceChildren()}
  installer.onclick=e=>{
    const action=(e.target as HTMLElement).closest('button')?.dataset.do
    if(action==='close')installer.close()
    if(action==='checkUpdate')void updates.run('check',host)
    if(action==='downloadUpdate')void updates.run('download',host)
    if(action==='installUpdate')void updates.run('install',host)
  }
  window.addEventListener('wildkin-back',e=>{
    if(installer.open){e.preventDefault();installer.close()}
  })
}
launch.hidden=false
const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
el('version').textContent='v'+version
measureDisplay();installDisplay()
window.onresize=measureDisplay
if(!nativeAndroid&&import.meta.env.PROD&&'serviceWorker' in navigator)void navigator.serviceWorker.register('/sw.js')

let running=false,transition=0,timeout=0
let worker:Worker|undefined
let api:Backend|undefined
function block(locked:boolean){
  el('world').inert=el('overlay').inert=locked
  el('hud').inert=locked||el('overlay').classList.contains('show')
}
block(true)

async function paintTitle(){
  let canvas=launch.querySelector('canvas')!
  // A transferred canvas cannot be reused after its worker exits.
  if(launch.hidden){
    const fresh=canvas.cloneNode() as HTMLCanvasElement
    canvas.replaceWith(fresh);canvas=fresh
  }
  if(typeof Worker!=='undefined'&&canvas.transferControlToOffscreen){
    let layer:Worker|undefined
    try{
      const renderer=layer=worker=new Worker(new URL('./valeWorker.ts',import.meta.url),{type:'module'})
      const offscreen=canvas.transferControlToOffscreen()
      await new Promise<void>((resolve,reject)=>{
        const id=setTimeout(reject,4000)
        renderer.onerror=()=>{clearTimeout(id);reject()}
        renderer.onmessage=()=>{clearTimeout(id);resolve()}
        renderer.postMessage({canvas:offscreen,run:motion},[offscreen])
      })
      return
    }catch{
      if(worker!==layer)return
      worker?.terminate()
      worker=undefined
      const fresh=document.createElement('canvas')
      fresh.setAttribute('aria-hidden','true')
      canvas.replaceWith(fresh);canvas=fresh
    }
  }
  const {landscape}=await import('./vale')
  landscape(canvas)(0)
}
const backdrop=paintTitle().then(()=>launch.classList.add('ready')).catch(()=>{})
const afterPaint=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
async function step(text:string,progress:number){
  if(installer.open)installer.close()
  updateButton.hidden=login.hidden=retry.hidden=logout.hidden=true
  meter.hidden=false
  launch.classList.remove('problem')
  status.textContent=text
  meter.style.setProperty('--loaded',String(progress))
  await afterPaint()
}
function menu(text:string,signIn=false){
  clearTimeout(timeout)
  updateButton.hidden=!nativeAndroid
  meter.hidden=true
  launch.classList.toggle('problem',!signIn)
  login.hidden=!signIn
  retry.hidden=signIn
  logout.hidden=signIn||!api?.uid
  status.textContent=text
}
function report(online:boolean,reason:string){
  if(online&&running)return
  running=online
  const token=++transition
  clearTimeout(timeout)
  if(online){
    void step('Welcome to Willow Vale',1)
    setTimeout(()=>{
      if(token!==transition)return
      launch.classList.add('reveal')
      setTimeout(()=>{
        if(token!==transition)return
        launch.hidden=true
        worker?.terminate()
        worker=undefined
        block(false)
      },motion?690:110)
    },motion?360:0)
  }else{
    block(true)
    if(launch.hidden&&motion)void paintTitle().catch(()=>{})
    launch.hidden=false
    launch.classList.remove('reveal')
    if(reason==='Signing out…'){void step(reason,.98);return}
    if(reason){menu(reason);return}
    void step(navigator.onLine?'Joining Willow Vale…':'Connection lost. Reconnecting…',.94)
    timeout=window.setTimeout(()=>menu('Still waiting for Willow Vale. Check your connection.'),12000)
  }
}
function failure(error:unknown){
  const e=error as {code?:string,message?:string}
  const msg:Record<string,string>={
    'permission-denied':'Unable to access your cloud save. Check the Firebase permissions.',
    'invalid':'This cloud save could not be opened safely.',
    'setup':'Willow Vale is unavailable. Check your connection and retry.',
    'auth/unauthorized-domain':'This domain needs to be authorized in Firebase.',
    'auth/popup-blocked':'Allow the Google sign-in window and try again.',
    'auth/popup-closed-by-user':'Sign in to enter Willow Vale.'
  }
  const canLogin=!!api&&!api.uid&&navigator.onLine
  menu(msg[e.code??e.message??'']??(canLogin?'Google sign-in cancelled or unavailable. Try again.':'Unable to reach Willow Vale. Check your connection.'),canLogin)
}
async function enter(){
  if(!api?.uid)return
  const profile=api.profile
  await step('Finding your keeper…',.18)
  timeout=window.setTimeout(()=>menu('Waiting for your cloud save. Check your connection.'),15000)
  const [cloud,{play}]=await Promise.all([api.read(),import('./play'),backdrop])
  clearTimeout(timeout)
  if(!api.uid||api.profile!==profile)throw Error('signed-out')
  await play(api,cloud,step,report)
}
login.onclick=async()=>{
  if(!api)return
  try{
    // Open the account chooser in the original click gesture.
    const action=api.login()
    void step('Signing in…',.12)
    await action
    await enter()
  }catch(e){failure(e)}
}
retry.onclick=()=>location.reload()
logout.onclick=async()=>{
  try{await api?.logout()}finally{location.reload()}
}
async function boot(){
  timeout=window.setTimeout(()=>menu('Connection timed out. Check your network.'),15000)
  try{
    api=await (await import('./firebase')).connect()
    await backdrop
    clearTimeout(timeout)
    if(api.uid)await enter()
    else menu('Multiplayer  ·  Progress saved to your Google account',true)
  }catch(e){failure(e)}
}
void boot()
