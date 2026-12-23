import {localPoint,measureDisplay,nativeAndroid} from './display'
import type {Backend,Snapshot} from './firebase'
import {keeperState} from './account'
import {FrameClock,simulate} from './clock'
import {Game,starters,places} from './game'
import {Renderer} from './render'
import {UI} from './ui'
import {dist} from './world'

export async function play(api:Backend,cloud:Snapshot,step:(text:string,progress:number)=>Promise<void>,
  report:(active:boolean,reason:string)=>void){
  const session=keeperState(api.profile,cloud)
  await step('Growing the forests…',.38)
  const g=new Game(session)
  if(!g.save.created)g.pane='creation'
  await step('Lighting Willowbrook…',.65)
  measureDisplay()
  const r=new Renderer(g),ui=new UI(g,r)
  let active=false
  const stick=document.createElement('div')
  stick.id='stick';stick.innerHTML='<span></span>';document.body.append(stick)
  let touch:{x:number,y:number,id:number,drag:boolean}|undefined
  function cancel(){
    touch=undefined
    g.stick={x:0,y:0}
    stick.style.display='none'
  }
  function point(x:number,y:number){
    if(g.fight){
      // A battlefield tap follows a combatant without issuing orders.
      const unit=r.fighterAt(x,y)
      if(unit>=0)ui.action('watch'+unit)
      else if(g.watched){g.watch(-1);ui.update()}
      return
    }
    const score=(a:{x:number,y:number})=>dist({x,y:y+18*r.scale},r.screen(a))/r.scale
    if(g.starter){
      const i=starters.findIndex(a=>score(a)<34)
      if(i!==-1)g.select(i)
      return
    }
    const pos=r.world(x,y)
    let nearest:typeof g.wild[number]|undefined,range=28
    for(const w of g.wild){
      if(w.away)continue
      const d=score(w)
      if(d<range){range=d;nearest=w}
    }
    const obj=nearest??places.find(a=>{
      if(score(a)<26)return true
      if(a.panel==='starGate')return Math.abs(pos.x-a.x)<55&&pos.y<a.y&&pos.y>a.y-122
      const stall=a.panel==='magic'
      if(!stall&&!['shop','inn','coast','guild','arena','journal'].includes(a.panel))return false
      return Math.abs(pos.x-a.x)<(stall?32:55)&&pos.y<a.y&&pos.y>a.y-(stall?84:132)
    })
    g.go(obj??pos,!!obj,false)
    ui.update()
  }
  r.view.onpointerdown=e=>{
    if(!active||g.pane||touch||g.flight||e.button!==0||!e.isPrimary)return
    g.sound.unlock()
    r.view.setPointerCapture(e.pointerId)
    touch={id:e.pointerId,...localPoint(e),drag:false}
  }
  r.view.onpointermove=e=>{
    if(g.pane||!touch||touch.id!==e.pointerId||g.starter||g.fight)return
    const pos=localPoint(e)
    const dx=pos.x-touch.x,dy=pos.y-touch.y,d=Math.hypot(dx,dy)
    if(d<9&&!touch.drag)return
    if(!touch.drag){
      touch.drag=true
      g.stop()
      stick.style.cssText='display:block;left:'+touch.x+'px;top:'+touch.y+'px'
    }
    const f=Math.min(1,35/d)
    ;(stick.firstChild as HTMLElement).style.transform='translate('+dx*f+'px,'+dy*f+'px)'
    // A small thumb movement gives precise steps, full travel still runs.
    const strength=d<8?0:Math.min(1,.24+(d-8)/31)/d
    g.stick.x=dx*strength;g.stick.y=dy*strength
  }
  r.view.onlostpointercapture=r.view.onpointercancel=e=>{if(e.pointerId===touch?.id)cancel()}
  r.view.onpointerup=e=>{
    if(!touch||touch.id!==e.pointerId)return
    if(!touch.drag&&!g.pane){const {x,y}=localPoint(e);point(x,y)}
    cancel()
  }
  window.onkeydown=e=>{
    if(!active||r.view.inert||g.pane==='creation'||g.flight)return
    if(e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab')return
    const k=e.key.toLowerCase()
    if(e.target instanceof HTMLInputElement&&e.target.type==='range'&&k!=='escape')return
    if(e.target instanceof HTMLButtonElement&&(k==='enter'||k===' '))return
    if(k.startsWith('arrow')||k===' ')e.preventDefault()
    if(e.repeat)return
    g.sound.unlock()
    if(k==='escape'&&!g.pane&&g.path.length)return ui.action('cancelRoute')
    if(k==='escape')return g.pane?ui.close():g.paneTo('settings')
    if(['e','enter',' '].includes(k)){
      if(g.pane)return ui.close()
      return g.interact()
    }
    if(g.pane||g.fight)return
    const menus:Record<string,string>={b:'bag',g:'arena',j:'journal',m:'map',c:'party',l:'guide',q:'quests',i:'equipment'}
    if(menus[k])return ui.action(menus[k])
    if(k==='z'&&!g.starter&&!g.fight)return ui.action('closeView')
    if(g.starter){
      if(k==='a'||k==='arrowleft')g.select(g.selected-1)
      if(k==='d'||k==='arrowright')g.select(g.selected+1)
    }else if(!g.fight)g.keys.add(k)
  }
  window.onkeyup=e=>g.keys.delete(e.key.toLowerCase())
  window.onblur=()=>{g.keys.clear();cancel();g.persist()}
  let resizing=false
  window.onresize=()=>{
    if(resizing)return
    resizing=true
    requestAnimationFrame(()=>{
      resizing=false
      if(!measureDisplay())return
      cancel();r.resize();ui.draw();r.paint(0)
    })
  }
  window.onpagehide=()=>g.persist()
  const clock=new FrameClock()
  document.addEventListener('visibilitychange',()=>{
    clock.reset()
    if(document.hidden&&nativeAndroid){cancel();g.keys.clear();g.persist()}
    if(document.hidden&&g.fight&&!g.pane)g.paneTo('settings')
    requestFrame()
  })
  let hud=0,queued=false
  function requestFrame(){
    if(!active||queued||g.pane||document.hidden)return
    queued=true
    requestAnimationFrame(tick)
  }
  // Keep the scene completely idle behind menus. Each animated menu owns
  // its small preview canvas and stops when the panel is detached.
  g.render=()=>{
    if(g.flight||g.fight)cancel()
    ui.draw()
    if(g.pane)clock.reset()
    else requestFrame()
  }
  function tick(now:number){
    queued=false
    if(!active||document.hidden||g.pane)return
    requestFrame()
    // Share one time scale across physics, animation and camera easing.
    const dt=clock.tick(now,g.save.low)*g.battleRate
    if(!dt)return
    simulate(dt,g)
    r.paint(dt)
    ui.positionSigns()
    if(now>hud){ui.update();hud=now+(g.flight?32:g.fight?100:g.hero.moving?40:280)}
  }
  await step('Preparing your companions…',.82)
  r.paint(0)
  await step('Joining Willow Vale…',.94)
  if(!api.uid||api.profile!==g.profile)throw Error('signed-out')
  ui.account.start(api,cloud,session.state,(online,reason)=>{
    if(active!==online){
      active=online
      clock.reset()
      if(active)requestFrame()
      else {g.keys.clear();cancel()}
      g.sound.setPaused(!active)
    }
    report(active,reason)
  })
  // Native assets are updated atomically by the package installer.
  if(nativeAndroid){
    window.addEventListener('wildkin-back',e=>{
      if(!active||!g.pane||g.pane==='creation')return
      e.preventDefault()
      ui.close()
    })
  }
}
