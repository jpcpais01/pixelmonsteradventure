import type {Game} from './game'
import {icon} from './icons'
import {gearIcon,marketIcon} from './gearArt'
import {jobs,keeperStats,type KeeperStats} from './progression'
import {type GearItem,buyPotion,dailyStock,equipBest,gearPower,itemName,itemPower,marketDay,maxRank,owned,potionCost,purchase,qualities,slots,upgrade,upgradeCost} from './gear'
import './gear.css'

const image=(name:string|number,tier=0)=>`<i aria-hidden="true" data-art="${name}" data-tier="${tier}"></i>`
const money=(n:number)=>`<span class="g-cost">${image('coin')}${n}</span>`
const action=(key:string,label:string,cl='',off=false)=>`<button data-gear="${key}" class="${cl}" ${off?'disabled':''}>${label}</button>`
const options=(id:number,items:GearItem[])=>items.map((item,k)=>({item,k})).filter(({item})=>item.slot===id).sort((a,b)=>a.item.tier-b.item.tier)
const grades=(tier?:number)=>tier===undefined?'':`g-tier${tier}`
const quality=(i:GearItem)=>qualities[i.tier]+(i.rank?' +'+i.rank:'')
const bestFor=(items:GearItem[],slot:number)=>options(slot,items).sort((a,b)=>itemPower(b.item)-itemPower(a.item))[0]?.k??-1
const labels: (keyof KeeperStats)[]=['power','stamina','agility','defense']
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
  const power=gearPower(gear),current=keeperStats(job,s.xp,power)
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
    const after=keeperStats(job,s.xp,power+delta)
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
    return `<aside class="g-inspect ${grades(piece.tier)}">
      <div class="g-display">${image(slot,piece.tier)}</div>
      <small>${quality(piece)} · ${itemPower(piece)} gear power</small>
      <h3>${itemName(job,slot,piece.tier)}</h3>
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
      ${gain?'<b aria-label="Upgrade available">↑</b>':''}</button>`
  }
  function selection(){
    return `<div class="g-pick">
      <div class="g-headline">${shop?'Daily selection':jobs[job]+' · Lv. '+g.level}
        ${shop?'<small>Refreshes at 00:00 UTC</small>':'<small>'+power+' gear power</small>'}</div>
      <div class="g-grid">${slots.map(card).join('')}</div>
      ${shop?`<button class="g-potion" data-gear="slot8" aria-pressed="${potion}">${image('potion')} Berry potion ${money(potionCost)}</button>`:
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
  root.innerHTML=`<header>${image(shop?'market':'bag')}<h2 id="gear-title">${shop?'Willow Market':'Equipment'}</h2>${money(s.coins)}
    <button class="g-close" aria-label="Close" data-gear="close">×</button></header>
    ${shop?`<nav>${action('stock','Daily goods',preview?'':'on')}${action('preview','Real-money preview',preview?'on':'')}</nav>`:''}
    ${preview?showcase():`<div class="g-body">${selection()}${detail()}</div>`}`
  for(const node of root.querySelectorAll<HTMLElement>('[data-art]')){
    const name=node.dataset.art!
    node.append(name==='market'?marketIcon():Number.isNaN(+name)?icon(name):gearIcon(job,+name,+node.dataset.tier!))
  }
  root.onclick=e=>{
    e.stopPropagation()
    const target=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-gear]')
    if(!target||target.disabled)return
    const key=target.dataset.gear!
    if(key==='close'){g.sound.play('tap');g.paneTo();return}
    let changed=false,notice=''
    if(key==='stock'||key==='preview')root.dataset.preview=key==='preview'?'1':'0'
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
    const focus=e.detail===0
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
