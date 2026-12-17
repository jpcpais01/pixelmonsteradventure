import {equipBest,gearPower,itemName,itemPower,maxRank,qualities,slots,upgrade,upgradeCost} from './gear'
import type {Game} from './game'
import {jobs} from './progression'
import './backpack.css'

const art=(slot:string|number,tier=0)=>`<i data-art="${slot}" data-tier="${tier}" aria-hidden="true"></i>`
const coin=(n:number)=>`<span class="packCoin">${art('coin')}${n}</span>`
const go=(action:string,name:string,pic:string)=>`<button data-do="${action}">${art(pic)}${name}</button>`
const control=(key:string,name:string,style='',off=false)=>`<button data-gear="${key}" class="${style}" ${off?'disabled':''}>${name}</button>`
const modes=['All','Stored','Equipped']
const columns=[[1,2,3,0],[7,6,4,5]]
const labels=['power','stamina','agility','defense'] as const

// The selection is local to this open backpack. Indices always refer to the
// saved gear array, even when a filtered view skips some of its entries.
export function backpack(root:HTMLElement,g:Game,refresh:()=>void){
  const s=g.save,{gear,character}=s,{items,equipped}=gear,{job}=character
  const state=root.dataset
  const list=root.querySelector('.packGrid')
  const scroll=list?.scrollTop??0
  const mode=Number(state.filter??0)
  const total=gearPower(gear)
  const worn=(i:number)=>equipped.includes(i)
  const label=(i:number)=>itemName(job,items[i].slot,items[i].tier)
  const difference=(i:number)=>itemPower(items[i])-itemPower(items[equipped[items[i].slot]])
  const best=(slot:number)=>items.reduce((j,item,i)=>item.slot===slot&&itemPower(item)>itemPower(items[j])?i:j,-1)
  const all=items.map((_,i)=>i)
  const available=all.filter(i=>mode===0||worn(i)===(mode===2))
  const supplies=mode!==2&&s.potions>0
  const count=available.length+Number(supplies)
  const canImprove=all.some(i=>difference(i)>0)
  const selected=Number(state.pick??available.find(i=>difference(i)>0)??available[0]??(supplies?-2:-1))
  const piece=items[selected],equippedNow=!!piece&&worn(selected)
  const slot=piece?.slot??(selected===-2?-1:Number(state.slot??-1))
  const potion=selected===-2
  const fitting=state.fitting==='1'&&!!piece
  const upgradeable=piece&&piece.rank<maxRank
  const cost=upgradeable?upgradeCost(piece):0
  const delta=piece?(equippedNow?(upgradeable?3:0):difference(selected)):0
  const stats=g.keeperStats(total),projected=g.keeperStats(total+delta)
  const choice=(n:number)=>{
    const i=equipped[n],item=items[i],empty=!item
    const name=slots[n]+' · '+(empty?'Empty':label(i))
    const better=itemPower(items[best(n)])>itemPower(item)
    return `<button data-gear="slot${n}" title="${name}" aria-label="${name}" aria-pressed="${n===slot}"
      class="packSlot ${empty?'empty':'g-tier'+item.tier}">${art(n,item?.tier)}<span>${slots[n]}</span>
      ${better?'<b aria-label="Stronger item available">↑</b>':''}</button>`
  }
  const tile=(i:number)=>{
    const item=items[i],active=worn(i)
    const name=label(i)+' · '+qualities[item.tier]+' · '+itemPower(item)+' power · '+(active?'Equipped':'Stored')
    return `<button class="packTile g-tier${item.tier}" data-gear="pick${i}" aria-pressed="${i===selected}"
      title="${name}" aria-label="${name}">${art(item.slot,item.tier)}
      ${active?'<b class="worn">✓</b>':difference(i)>0?'<b>↑</b>':''}
      <small>${itemPower(item)}</small></button>`
  }
  function inspect(){
    if(potion)return `<div class="packDetail">
      ${art('potion')}<div><h3>Berry potion</h3><span>Fully heals one companion · ${s.potions} held</span></div></div>
      ${!g.starter?`<button class="primary" data-do="party" ${s.potions?'':'disabled'}>Choose companion</button>`:''}`
    if(!piece)return `<div class="packDetail empty">
      ${art(slot<0?'bag':slot)}<div><h3>${slot<0?'No equipment':slots[slot]+' · Empty'}</h3>
      <span>Earn gear from quests or visit Willow Market.</span></div></div>`
    const name=label(selected)
    const swapped=equipped[piece.slot]
    const comparison=equippedNow?upgradeable?'After upgrade':'Equipped':swapped>=0?'Replaces '+label(swapped):'When equipped'
    return `<div class="packDetail g-tier${piece.tier}">
        ${art(piece.slot,piece.tier)}
        <div><h3>${name}</h3><span>${qualities[piece.tier]}${piece.rank?' +'+piece.rank:''} · ${itemPower(piece)} power · ${equippedNow?'Equipped':'Stored'}</span></div>
        ${control('tryOn',fitting?'End preview':equippedNow?'Inspect':'Try on','packPreview')}
      </div>
      <div class="packCompare">${comparison}
        <b class="${delta<0?'lower':''}">${delta!==0?(delta>0?'+':'')+delta+' gear power':equippedNow?'Max rank':'Same stats'}</b>
      </div>
      <div class="packActions">
        ${control(equippedNow?'remove':'equip',equippedNow?'Unequip':swapped>=0?'Swap':'Equip',!equippedNow||!upgradeable?'primary':'')}
        ${upgradeable?control('upgrade','Upgrade +3 '+coin(cost),equippedNow?'primary':'',s.coins<cost):''}
      </div>`
  }
  const shortcuts=go('spells','Spells','link')+(g.starter?'':go('retinue','Pets & mounts','paw')+go('quests','Quests','scroll')+go('walkMarket','Market','market'))
  root.innerHTML=`<header>${art('bag')}<h2 id="gear-title">Backpack</h2>
      <div class="packLinks">${shortcuts}</div>${coin(s.coins)}
      <button class="g-close" aria-label="Close" data-gear="close">×</button></header>
    <div class="packBody">
      <section class="packOutfit" aria-label="Equipped items">
        <div class="packBar"><h3>${character.name}</h3>
          <small>${jobs[job]} · Lv. ${g.level}</small><b>${total} gear power</b></div>
        <div class="packFrame">
          <div class="packScene"></div>
          <div class="packRack">${columns[0].map(choice).join('')}</div>
          <div class="packRack">${columns[1].map(choice).join('')}</div>
          ${fitting?`<span class="previewing">${equippedNow?'Equipped':'Preview'}</span>`:''}
        </div>
        <div class="packStats">${labels.map(k=>{
          const n=projected[k]-stats[k]
          return `<span>${k}<b>${stats[k]}${n?`<em class="${n<0?'lower':''}">${n>0?'+':''}${n}</em>`:''}</b></span>`
        }).join('')}</div>
      </section>
      <section class="packInventory" aria-label="Inventory">
        <div class="packBar">
          ${modes.map((name,i)=>`<button data-gear="list${i}" aria-pressed="${mode===i}">${name}</button>`).join('')}
          ${control('best','Equip best','packBest',!canImprove)}
        </div>
        <div class="packGrid" tabindex="0">
          ${available.map(tile).join('')}
          ${supplies?`<button data-gear="supplies" class="packTile packPotion" aria-pressed="${potion}" aria-label="Berry potion × ${s.potions}">${art('potion')}<small>×${s.potions}</small></button>`:''}
          ${count?'<span class="packSpare" aria-hidden="true"></span>'.repeat(Math.max(0,35-count)):
            `<p>No ${mode===2?'equipped':'stored'} items.</p>`}
        </div>
        <div class="packInfo" aria-live="polite">${inspect()}</div>
      </section>
    </div>`
  const grid=root.querySelector<HTMLElement>('.packGrid')!
  grid.scrollTop=scroll
  root.onclick=e=>{
    const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-gear]')
    if(!button||button.disabled)return
    const key=button.dataset.gear!
    if(key==='close'){g.sound.play('tap');g.paneTo();return}
    let changed=false
    delete state.fitting
    if(key==='tryOn'){
      state.fitting=fitting?'0':'1'
      delete state.turn
    }else if(key.startsWith('slot')){
      const n=Number(key.slice(4))
      state.filter='0'
      state.slot=String(n)
      state.pick=String(equipped[n]>=0?equipped[n]:best(n))
    }else if(key.startsWith('list')){
      state.filter=key.slice(4)
      delete state.pick
      delete state.slot
      grid.scrollTop=0
    }else if(key.startsWith('pick'))state.pick=key.slice(4)
    else if(key==='supplies')state.pick='-2'
    else if(key==='best'){
      equipBest(gear)
      state.filter='0'
      delete state.pick
      changed=true
    }else if(key==='upgrade'&&piece){
      state.pick=String(selected)
      changed=upgrade(s,selected)
    }else if(piece&&(key==='equip'||key==='remove')){
      equipped[slot]=key==='equip'?selected:-1
      state.filter='0'
      state.pick=String(selected)
      changed=true
    }else return
    if(changed){
      g.sound.play(key==='upgrade'?'xp':'pickup')
      g.persist()
      g.render()
    }else{
      g.sound.play('tap')
      refresh()
    }
    if(key.startsWith('slot')||key.startsWith('list')||changed){
      root.querySelector('.packGrid [aria-pressed=true]')?.scrollIntoView({block:'nearest'})
    }
    if(e.detail===0||key==='tryOn'){
      const focus=root.querySelector<HTMLButtonElement>('[data-gear="'+key+'"]:enabled')??root.querySelector<HTMLButtonElement>('.packGrid [aria-pressed=true]')
      focus?.focus({preventScroll:true})
    }
  }
  return fitting?piece:undefined
}
