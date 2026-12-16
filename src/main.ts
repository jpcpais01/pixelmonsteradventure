import './styles.css'
import {Game,starters,places} from './game'
import {Renderer} from './render'
import {UI} from './ui'
import {dist} from './world'

const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
const stick=document.createElement('div')
stick.id='stick';stick.innerHTML='<span></span>';document.body.append(stick)
let touch:{x:number,y:number,id:number,drag:boolean}|undefined
function cancel(){
  touch=undefined
  g.stick={x:0,y:0}
  stick.style.display='none'
}
function point(x:number,y:number){
  const pos=r.world(x,y)
  const score=(a:{x:number,y:number})=>dist({x,y:y+18*r.scale},r.screen(a))/r.scale
  if(g.starter){
    const i=starters.findIndex(a=>score(a)<34)
    if(i!==-1)g.select(i)
    return
  }
  if(g.fight){
    const target=g.fight.fighters.filter(a=>a.side&&a.mon.hp>0&&score(a)<34).sort((a,b)=>score(a)-score(b))[0]
    if(target){g.target=target;g.sound.play('tap');ui.update()}
    return
  }
  const obj=g.wild.find(w=>!w.away&&score(w)<28)??places.find(a=>score(a)<26||(a.panel==='shop'||a.panel==='inn')&&Math.abs(pos.x-a.x)<55&&pos.y<a.y&&pos.y>a.y-104)
  g.go(obj??pos,!!obj)
}
r.view.onpointerdown=e=>{
  if(g.pane||touch)return
  g.sound.unlock()
  r.view.setPointerCapture(e.pointerId)
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false}
}
r.view.onpointermove=e=>{
  if(g.pane||!touch||touch.id!==e.pointerId||g.starter||g.fight)return
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y,d=Math.hypot(dx,dy)
  if(d<9&&!touch.drag)return
  touch.drag=true
  stick.style.cssText='display:block;left:'+touch.x+'px;top:'+touch.y+'px'
  const f=Math.min(1,35/d)
  ;(stick.firstChild as HTMLElement).style.transform='translate('+dx*f+'px,'+dy*f+'px)'
  g.stick=d<8?{x:0,y:0}:{x:dx/d,y:dy/d}
}
r.view.onpointercancel=cancel
r.view.onpointerup=e=>{
  if(!touch||touch.id!==e.pointerId)return
  if(!touch.drag&&!g.pane)point(e.clientX,e.clientY)
  cancel()
}
window.onkeydown=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab')return
  const k=e.key.toLowerCase()
  if(e.target instanceof HTMLButtonElement&&(k==='enter'||k===' '))return
  if(k.startsWith('arrow')||k===' ')e.preventDefault()
  if(e.repeat)return
  g.sound.unlock()
  if(k==='escape')return g.pane?ui.close():g.paneTo('settings')
  if(['e','enter',' '].includes(k)){
    if(g.pane&&g.pane!=='encounter')return ui.close()
    return g.interact()
  }
  if(g.pane)return
  const menus:Record<string,string>={b:'bag',j:'journal',m:'map',c:'party',l:'guide'}
  if(menus[k])return ui.action(menus[k])
  if(k==='z'&&!g.starter&&!g.fight)return ui.action('closeView')
  if(g.fight&&/^[1-4]$/.test(k))return g.cast(Number(k)-1)
  if(g.starter){
    if(k==='a'||k==='arrowleft')g.select(g.selected-1)
    if(k==='d'||k==='arrowright')g.select(g.selected+1)
  }else if(!g.fight)g.keys.add(k)
}
window.onkeyup=e=>g.keys.delete(e.key.toLowerCase())
window.onblur=()=>{g.keys.clear();cancel();g.persist()}
window.onresize=()=>{r.resize();ui.draw();r.paint(0)}
window.onpagehide=()=>g.persist()
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&g.fight&&!g.pane)g.paneTo('settings')
})
let previous=performance.now(),hud=0,painted=false
function tick(now:number){
  requestAnimationFrame(tick)
  const elapsed=now-previous
  if(document.hidden||elapsed<1000/(g.save.low?31:65))return
  const dt=Math.min(.05,elapsed*.001)
  previous=now
  if(g.pane&&painted)return
  for(let n=dt;n>0;n-=1/60)g.update(Math.min(n,1/60))
  r.paint(dt);painted=true
  if(now>hud){ui.update();hud=now+(g.fight?120:500)}
}
r.paint(0)
requestAnimationFrame(tick)
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
