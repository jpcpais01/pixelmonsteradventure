import {localPoint} from './display'
import type {Game} from './game'
import {icon} from './icons'
import {sprite} from './sprites'
import {gearIcon,marketIcon} from './gearArt'
import {jobs,keeperStats,type KeeperStats} from './progression'
import {type GearItem,buyPotion,dailyStock,equipBest,gearPower,itemName,itemPower,marketDay,maxRank,owned,potionCost,purchase,qualities,slots,upgrade,upgradeCost} from './gear'
import './gear.css'
import {canvas,random,rect,line,oval,glow} from './pixels'

/** Painted once at pixel-art scale. Each new selection only blits the scene. */
let diorama:HTMLCanvasElement|undefined
function stage(){
  if(diorama)return diorama
  const p=canvas(208,104),r=random(1277)
  const sky=p.createLinearGradient(0,0,0,104)
  sky.addColorStop(0,'#091c2c');sky.addColorStop(.38,'#15505c')
  sky.addColorStop(.68,'#77c3a6');sky.addColorStop(1,'#ffb569')
  p.fillStyle=sky;p.fillRect(0,0,208,104)
  for(let i=0;i<120;i++){
    const x=r()*208,y=r()*65
    rect(p,i%4?'#baf9ff70':'#fff9b8',x,y)
    if(i%11===0){glow(x,y,6,p,'#ffeeb177');rect(p,'#ffdf9a',x-1,y,3);rect(p,'#fffada',x,y-2,1,5)}
  }
  // Old brass astrolabe with eight diamond inlays.
  glow(104,42,63,p,'#26c8b3a5')
  for(let i=0;i<460;i++){
    const a=2*Math.PI*i/460
    for(const rad of [35,38,44])rect(p,rad===38?'#ffde9473':'#eaeabb38',104+rad*Math.sin(a),42+rad*Math.cos(a))
  }
  for(let i=0;i<24;i++){
    const x=104+38*Math.sin(i*Math.PI/12),y=42+38*Math.cos(i*Math.PI/12)
    if(i%3===0){
      rect(p,'#f2cd84',x-2,y,5);rect(p,'#ffd688',x,y-3,1,7)
      rect(p,'#fbebae',x-1,y-1,3,3);rect(p,'#1b7d72',x,y)
    }else rect(p,'#ffde90',x,y)
  }
  function pine(x:number,y:number,h:number,c:string){
    rect(p,c,x,y-h,1,h)
    for(let i=3;i<h-2;i++){
      const n=(1+i*.12)*(i%6<2?.65:1)
      rect(p,c,x-n-r(),y-h+i,n*2+r()*2)
    }
  }
  // Overlapping ridges, distant torch lights and pine silhouettes.
  for(let j=0;j<3;j++){
    const c=['#22636a','#174352','#0c2937'][j]
    for(let x=0;x<208;x++){
      const u=Math.abs(x-104)
      const y=70+j*11-u*.26+Math.sin(x*.09+j*2)*4+Math.cos(x*.27)*2+r()*2
      rect(p,c,x,y,1,104-y)
      if(j&&r()<.21)pine(x,y+3,r()*12+5,c)
    }
  }
  for(const [x,y,h] of [[4,97,76],[18,102,61],[26,100,47],[42,103,34],[166,107,39],[179,102,46],[194,102,66],[206,105,87]])pine(x,y,h,'#092131')
  for(let j=0;j<52;j++)rect(p,'#ffc980a5',r()*208,71+r()*27)
  // Tiered basalt dais with carved flutes and an inset ring of light.
  for(const [y,rx,ry] of [[103,67,10],[97,61,9],[87,58,8]]){
    oval(p,'#061523',104,y+3,rx+2,ry)
    oval(p,'#29414b',104,y+1,rx,ry)
    oval(p,'#aa8b56',104,y,rx,ry)
    oval(p,'#192e39',104,y-1,rx-1,ry)
    oval(p,'#435f63',104,y-2,rx-4,ry-1)
    for(let i=0;i<15;i++){
      const a=i/14*Math.PI
      line(p,'#162a34',104+(rx-10)*Math.cos(a),y-2+(ry-2)*Math.sin(a),104+rx*Math.cos(a),y+1+ry*Math.sin(a))
    }
  }
  oval(p,'#0e3940',104,85,47,5)
  oval(p,'#78fff0',104,85,45,4)
  oval(p,'#207377',104,85,43,3)
  oval(p,'#0d3a43',104,85,26,2)
  for(const x of [70,86,104,122,138]){
    const y=x===104?98:96
    rect(p,'#f5c27a',x-3,y,7);rect(p,'#f5c27a',x,y-4,1,9)
    rect(p,'#09202d',x-1,y-1,3,3);rect(p,'#c7ffef',x,y)
    glow(x,83,13,p,'#2bf9df77')
  }
  diorama=p.canvas
  return diorama
}

const filigree=`<svg aria-hidden="true" class="g-corner" viewBox="0 0 42 42" fill="none" stroke="currentColor">
  <path d="M1 41V7L7 1H41M6 32V16L16 6H32M1 27L6 22 11 27 6 32ZM27 1L22 6 27 11 32 6Z"/>
  <path d="M4 10L10 4 16 10 10 16Z" fill="#153d3f"/><path d="M7 10L10 7 13 10 10 13Z" fill="#f3d994"/>
</svg>`


const image=(name:string|number,tier=0)=>`<i aria-hidden="true" data-art="${name}" data-tier="${tier}"></i>`
const money=(n:number)=>`<span class="g-cost">${image('coin')}${n}</span>`
const action=(key:string,label:string,cl='',off=false)=>`<button data-gear="${key}" class="${cl}" ${off?'disabled':''}>${label}</button>`
const options=(id:number,items:GearItem[])=>items.map((item,k)=>({item,k})).filter(({item})=>item.slot===id).sort((a,b)=>a.item.tier-b.item.tier)
const grades=(tier?:number)=>tier===undefined?'':`g-tier${tier}`
const quality=(i:GearItem)=>qualities[i.tier]+(i.rank?' +'+i.rank:'')
const bestFor=(items:GearItem[],slot:number)=>options(slot,items).sort((a,b)=>itemPower(b.item)-itemPower(a.item))[0]?.k??-1
const labels: (keyof KeeperStats)[]=['power','stamina','agility','defense']

const hanger=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <path d="M9 6a3 3 0 1 1 3 3v2L2 17v2h20v-2l-10-6"/></svg>`
const itemView=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
  <path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10"/></svg>`

/** Previewing a market offer must never buy it, and trying on an owned
 * piece must never modify the live outfit. Only the slot shown changes. */
function tryOn(root:HTMLElement,display:HTMLElement,g:Game,piece:GearItem){
  const {gear,character}=g.save
  const outfit={items:[...gear.items,piece],equipped:gear.equipped.slice()}
  outfit.equipped[piece.slot]=gear.items.length
  // Start a little off axis to show depth. Capes are best seen from behind.
  let step=Number(root.dataset.turn??(piece.slot===6||piece.slot===0?10:3))
  const p=canvas(208,158)
  const model=p.canvas
  model.className='g-model'
  model.setAttribute('role','img')
  model.setAttribute('aria-label','Outfit preview · drag to turn')
  display.append(model)
  function draw(){
    p.clearRect(0,0,208,158)
    oval(p,'#0313217d',105,131,40,7)
    oval(p,'#031321bd',105,131,29,5)
    // The lit brass inlay follows the keeper's facing around the platform.
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,x=104+65*Math.cos(angle),y=129+7*Math.sin(angle)
      if(i===(Math.round(step)&15)){
        glow(x,y,9,p,'#ffd775aa')
        for(let j=-3;j<=3;j++)rect(p,'#ffb944',x-3+Math.abs(j),y+j,7-2*Math.abs(j))
        rect(p,'#ffffcd',x-1,y-1,3,3)
      }else rect(p,i%4?'#64eee1':'#fff19c',x-1,y,3)
    }
    sprite(p,-1,104,129,2,step*Math.PI/8,animate?performance.now()/1000:0,'idle',false,false,0,character,outfit)
  }
  // The world simulation is paused behind the popup. Paint this one small
  // canvas while trying on equipment, stopping on detachment.
  const animate=!g.save.low&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  draw()
  if(animate){
    const timer=window.setInterval(()=>{
      if(!model.isConnected)clearInterval(timer)
      else if(!document.hidden)draw()
    },1000/24)
  }
  function turn(target:number){
    step=(target%16+16)%16
    root.dataset.turn=String(step)
    draw()
  }
  for(const delta of [1,-1]){
    const side=delta===1?'left':'right'
    const button=document.createElement('button')
    button.className='g-rotate '+side
    button.title='Turn '+side
    button.setAttribute('aria-label',button.title)
    button.onclick=e=>{
      e.stopPropagation()
      turn(Math.round(step)+delta)
      g.sound.play('tap')
    }
    display.append(button)
  }
  root.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    turn(Math.round(step)+(e.key==='ArrowLeft'?1:-1))
  }
  let origin=0,start=0
  model.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    model.setPointerCapture(e.pointerId)
    origin=localPoint(e).x
    start=step
  }
  model.onpointermove=e=>{
    if(!model.hasPointerCapture(e.pointerId))return
    turn(start-(localPoint(e).x-origin)/14)
  }
}
function refreshAtMidnight(modal:HTMLElement,g:Game,root:HTMLElement){
  let timer:number
  const schedule=()=>{
    timer=window.setTimeout(()=>{
      if(!modal.contains(root))return
      mountGear(modal,g,'shop')
      schedule()
    },(marketDay()+1)*86400000-Date.now()+10)
  }
  const observer=new MutationObserver(()=>{
    if(modal.contains(root))return
    clearTimeout(timer)
    observer.disconnect()
  })
  observer.observe(modal,{childList:true})
  schedule()
}

// Keep the selection on the live dialogue, never in the save. Closing and
// reopening a market starts on an affordable upgrade when one is available.
export function mountGear(modal:HTMLElement,g:Game,mode:'equipment'|'shop'){
  const shop=mode==='shop',s=g.save,{job}=s.character,{gear}=s,{items,equipped}=gear
  const day=marketDay(),stock=dailyStock(day)
  const power=gearPower(gear),current=keeperStats(job,s.xp,power,s.talents)
  const existing=modal.querySelector<HTMLElement>('.gear-window[data-mode="'+mode+'"]')
  const root=existing??document.createElement('section')
  if(!existing){
    root.className='frame gear-window'
    root.dataset.mode=mode
    root.setAttribute('role','dialog')
    root.setAttribute('aria-modal','true')
    root.setAttribute('aria-labelledby','gear-title')
    modal.replaceChildren(root)
    if(shop)refreshAtMidnight(modal,g,root)
  }
  const equippedPower=(slot:number)=>itemPower(items[equipped[slot]])
  const isOwned=(i:GearItem)=>owned(gear,i.slot,i.tier)>=0
  const suggested=stock.filter(i=>!isOwned(i)&&i.price<=s.coins&&itemPower(i)>equippedPower(i.slot)).sort((a,b)=>b.price-a.price)[0]
  const slot=Number(root.dataset.slot??(shop?suggested?.slot??0:0))
  const preview=shop&&root.dataset.preview==='1'
  const fitting=root.dataset.fitting==='1'
  const potion=shop&&slot===8
  const offer=stock[slot]
  const variants=options(slot,items)
  const worn=equipped[slot]
  const pick=Number(root.dataset.pick??(worn>=0?worn:bestFor(items,slot)))
  const selected=shop?owned(gear,slot,offer?.tier):pick
  const piece=items[selected]??offer
  const hasItem=selected>=0&&!!items[selected]
  const active=hasItem&&selected===worn
  const equipDelta=itemPower(piece)-equippedPower(slot)
  const canImprove=items.some(i=>itemPower(i)>equippedPower(i.slot))
  const details=(delta:number)=>{
    const after=keeperStats(job,s.xp,power+delta,s.talents)
    return `<div class="g-stats">${labels.map(k=>{
      const n=after[k]-current[k]
      return `<div>${k}<b>${current[k]}${n?`<em class="${n<0?'minus':''}">${n>0?'+':''}${n}</em>`:''}</b></div>`
    }).join('')}</div>`
  }

  function detail(){
    if(potion)return `<aside class="g-inspect g-tier3">
      <div class="g-display">${image('potion')}</div><small>Consumable · ${s.potions} held</small><h3>Berry potion</h3>
      <p>Fully restores one companion’s health. Use it outside battle from your backpack.</p>
      ${action('potion','Buy potion '+money(potionCost),'primary',s.coins<potionCost)}</aside>`
    if(!shop&&!hasItem)return `<aside class="g-inspect">
      <div class="g-display g-empty">${image(slot)}</div><small>Empty slot</small><h3>${slots[slot]}</h3>
      <p>Complete quests or visit Willow Market in town to find equipment for this slot.</p>
      ${details(0)}</aside>`
    const next=active&&piece.rank<maxRank&&!shop
    const caption=next?'After upgrade':active?'Equipped':equipDelta?'When equipped':'Same stats'
    const cost=upgradeCost(piece)
    const costHint=shop&&!hasItem?offer.price:!shop&&piece.rank<maxRank?cost:0
    return `<aside class="g-inspect g-wearable ${grades(piece.tier)} ${fitting?'g-fitting':''}">
      <div class="g-display">${fitting?'':image(slot,piece.tier)}</div>
      <small>${quality(piece)} · ${itemPower(piece)} gear power</small>
      <h3>${itemName(job,slot,piece.tier)}</h3>
      ${action('tryOn',fitting?itemView+'Item view':hanger+'Try on','g-toggle')}
      <div class="g-predict">${caption}</div>
      ${details(next?3:active?0:equipDelta)}
      <div class="g-actions">
      ${shop&&!hasItem?action('buy','Buy '+money(offer.price),'primary',s.coins<offer.price):
        shop&&active?'<span class="g-owned">Equipped</span>':action(active?'remove':'equip',active?'Unequip':'Equip',active?'g-sub':'primary')}
      ${shop?'':piece.rank<maxRank?action('upgrade','Upgrade +3 '+money(cost),active?'primary':'g-sub',s.coins<cost):'<span class="g-owned">Fully upgraded</span>'}
      </div>
      ${s.coins<costHint?`<div class="g-short">Need ${costHint-s.coins} more coins</div>`:''}
    </aside>`
  }
  function card(name:string,id:number){
    const equippedItem=items[equipped[id]],candidate=items[bestFor(items,id)]
    const item=shop?stock[id]:equippedItem??candidate
    const empty=!shop&&!equippedItem
    const gain=!shop&&itemPower(candidate)>equippedPower(id)
    const text=shop?(isOwned(stock[id])?'Owned':money(stock[id].price)):empty?(candidate?'In bag':'Empty'):quality(item)
    return `<button class="g-card ${grades(item?.tier)} ${empty?'g-empty':''}" data-gear="slot${id}" aria-pressed="${slot===id}">
      <span>${name}</span>${image(id,item?.tier)}<small>${text}</small>
      ${gain?'<b aria-label="Upgrade available"></b>':''}</button>`
  }
  function selection(){
    return `<div class="g-pick">
      <div class="g-headline">${shop?'Daily selection':jobs[job]+' · Lv. '+g.level}
        ${shop?'<small>Refreshes at 00:00 UTC</small>':'<small>'+power+' gear power</small>'}</div>
      <div class="g-grid">${slots.map(card).join('')}</div>
      ${shop?`<button class="g-potion" data-gear="slot8" aria-pressed="${potion}">${image('potion')} Berry potion <small>${s.potions} held</small> ${money(potionCost)}</button>`:
        `<div class="g-headline">${slots[slot]} in bag ${action('best','Equip best','g-sub',!canImprove)}</div>
        <div class="g-variants">${variants.map(({item,k})=>
          `<button class="${grades(item.tier)}" data-gear="pick${k}" aria-pressed="${k===selected}" aria-label="${itemName(job,slot,item.tier)}">
            ${image(slot,item.tier)}<span>${quality(item)}<small>${k===worn?'Worn':itemPower(item)+' power'}</small></span></button>`
        ).join('')||'<span>No items in this slot yet.</span>'}</div>`}
    </div>`
  }
  function showcase(){
    return `<div class="g-preview">
      <div class="g-headline">Cosmetic previews</div>
      <div class="g-samples">${[6,1,7].map((id,i)=>`<div class="g-tier3"><div class="g-display">${image(id,4)}</div>
      <h3>${['Dawn mantle','Dawn headwear','Dawn charm'][i]}</h3>
      <small>USD ${['3.99','2.99','1.99'][i]}</small></div>`).join('')}</div>
      <p>Real-money previews only. These items are unavailable for purchase and have no effect on stats.</p></div>`
  }
  root.innerHTML=`<div class="g-edges" aria-hidden="true">${filigree.repeat(4)}</div><header>${image(shop?'market':'bag')}<h2 id="gear-title">${shop?'Willow Market':'Equipment'}</h2>${money(s.coins)}
    <button class="g-close" aria-label="Close" data-gear="close">×</button></header>
    ${shop?`<nav>${action('stock','Daily',preview?'':'on')}${g.starter?'':action('magic','Magic')+action('pets','Pets')}${action('preview','Preview',preview?'on':'')}</nav>`:''}
    ${preview?showcase():`<div class="g-body">${selection()}${detail()}</div>`}`
  for(const node of root.querySelectorAll<HTMLElement>('.g-display')){
    const art=canvas(208,104)
    art.canvas.setAttribute('aria-hidden','true')
    art.drawImage(stage(),0,0)
    node.prepend(art.canvas)
  }
  for(const node of root.querySelectorAll<HTMLElement>('[data-art]')){
    const name=node.dataset.art!
    node.append(name==='market'?marketIcon():Number.isNaN(+name)?icon(name):gearIcon(job,+name,+node.dataset.tier!))
  }
  root.onkeydown=null
  const modelStage=root.querySelector<HTMLElement>('.g-fitting .g-display')
  if(modelStage)tryOn(root,modelStage,g,piece)
  root.onclick=e=>{
    e.stopPropagation()
    const target=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-gear]')
    if(!target||target.disabled)return
    const key=target.dataset.gear!
    if(key==='magic'||key==='pets')return g.paneTo(key)
    if(key==='close'){g.sound.play('tap');g.paneTo();return}
    let changed=false,notice=''
    if(key==='tryOn'){
      root.dataset.fitting=fitting?'0':'1'
      delete root.dataset.turn
    }else if(key==='stock'||key==='preview')root.dataset.preview=key==='preview'?'1':'0'
    else if(key.startsWith('slot')){
      root.dataset.slot=key.slice(4)
      delete root.dataset.pick
    }else if(key.startsWith('pick'))root.dataset.pick=key.slice(4)
    else if(key==='best'){
      equipBest(gear)
      delete root.dataset.pick
      changed=true
      notice='Best equipment applied'
    }else if(key==='potion'&&potion)changed=buyPotion(s)
    else if(key==='buy'&&offer&&shop){
      if(day!==marketDay())notice='The market has refreshed'
      else if(purchase(s,offer)){
        root.dataset.slot=String(slot)
        changed=true
        notice=itemName(job,slot,offer.tier)+' added to your bag'
      }
    }else if(key==='upgrade'&&hasItem)changed=upgrade(s,selected)
    else if((key==='equip'||key==='remove')&&hasItem){
      equipped[slot]=key==='equip'?selected:-1
      root.dataset.slot=String(slot)
      root.dataset.pick=String(selected)
      changed=true
    }
    const focus=e.detail===0||key==='tryOn'
    if(changed){
      g.sound.play(key==='upgrade'?'xp':'pickup')
      g.persist()
      g.render()
    }else{
      g.sound.play('tap')
      mountGear(modal,g,mode)
    }
    if(notice)g.notify(notice)
    if(focus)(root.querySelector<HTMLButtonElement>('[data-gear="'+key+'"]:enabled')??root.querySelector<HTMLButtonElement>('.g-close'))?.focus()
  }
}
