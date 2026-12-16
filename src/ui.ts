import {channels,type Channel} from './audio'
import {Minimap} from './minimap'
import {Game,starters,moves,places} from './game'
import {Renderer,portrait} from './render'
import {makeMon,stats,nameOf,species,evolved,xpNeeded,movesFor,type Mon,type Fighter} from './combat'
import {icon} from './icons'
import {zones,W,H} from './world'

const pic=(name:string)=>`<i data-pic="${name}"></i>`
const face=(m?:Mon)=>`<i data-pic="face${m?m.id+(evolved(m)?10:0):-1}" role="img" aria-label="${m?nameOf(m):'Rowan'}"></i>`
const key=(k:string)=>`<kbd>${k}</kbd>`
const btn=(id:string,label:string,cl='',disabled=false)=>`<button data-do="${id}" class="${cl}" ${disabled?'disabled':''}>${label}</button>`
const tool=(id:string,name:string,label:string)=>`<button data-do="${id}" class="tool frame" title="${label}" aria-label="${label}">${pic(name)}</button>`
const meter=(n:number,total:number,cl='')=>`<span class="meter ${cl}"><span style="width:${100*n/total}%"></span></span>`
const type=(m:Mon)=>`<span class="type t${m.id}">${pic('type'+m.id)}${species[m.id].type}</span>`
const title=(m:Mon)=>`<span class="row"><strong>${nameOf(m)}</strong><small>Lv. ${m.level}</small></span>`
const movesText=['Mend','Rally','Bolt','Link']
const skillCopy=['Heal your party by 35%','Raise attack and speed for 6s','Strike the marked enemy','Link a wild creature to your team']
const typeIcon=(id:number)=>icon(species[id].type.toLowerCase())
const channelLabels={music:'Music',ambience:'Ambience',sfx:'Sound effects'}
function volumeRow(g:Game,key:Channel){
  const level=g.sound.volume(key),label=channelLabels[key]
  return `<div class="volume-row" style="--level:${level}%">
    <button class="mute" data-do="${key}" aria-label="Mute ${label.toLowerCase()}" aria-pressed="${!level}">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M2 9h4V7h2V5h2V3h2v18h-2v-2H8v-2H6v-2H2z"/>
        <path class="waves" d="M14 8h2v2h2v4h-2v2h-2v-2h2v-4h-2zm4-4h2v3h2v3h1v4h-1v3h-2v3h-2v-3h2V7h-2z"/>
        <path class="cross" fill="none" stroke="currentColor" stroke-width="2.5" d="M15 8l8 8m0-8-8 8"/>
      </svg>
    </button>
    <label for="volume-${key}">${label}</label><output for="volume-${key}">${level}%</output>
    <input id="volume-${key}" type="range" min="0" max="100" step="1" value="${level}" data-volume="${key}" aria-valuetext="${level}%">
  </div>`
}
function drawIcons(el:HTMLElement){
  for(const node of el.querySelectorAll<HTMLElement>('[data-pic]')){
    const name=node.dataset.pic!
    let a:HTMLCanvasElement
    if(name.startsWith('face')){const n=Number(name.slice(4));a=portrait(n%10,n>=10)}
    else if(name.startsWith('type'))a=typeIcon(+name.slice(4))
    else a=icon(name)
    node.replaceChildren(a)
  }
}
function status(m:Mon){
  return `<span class="avatar">${face(m)}</span><span class="meter-block">${title(m)}${meter(m.hp,stats(m).hp,'hp')}${meter(m.xp,xpNeeded(m))}</span>`
}
function formation(fighters:Fighter[],side:0|1){
  const cards=fighters.map(({mon:m,side:team},i)=>{
    if(team!==side)return ''
    return btn((side?'mark':'ally')+i,
      face(m)+`<span class="meter-block">${title(m)}${meter(m.hp,stats(m).hp,side?'danger':'hp')}<span class="action"></span></span>`,
      'fighter frame')
  }).join('')
  return `<div class="formation ${side?'opponents':'allies'}" role="group" aria-label="${side?'Choose a target':'Your companions'}">${cards}</div>`
}
function trackFighter(f:Fighter,button:HTMLButtonElement){
  const m=f.mon,max=stats(m).hp,attacks=movesFor(m.id)
  const bar=button.querySelector<HTMLElement>('.meter span')!
  const label=button.querySelector('.action')!
  let hp=-1,selected=false,lastMove='',until=0
  if(f.side)button.setAttribute('aria-pressed','false')
  return (g:Game)=>{
    if(hp!==m.hp){
      hp=m.hp
      button.disabled=!hp
      bar.style.width=100*hp/max+'%'
      button.title=(f.side?'Target ':'Inspect ')+nameOf(m)+' · '+hp+'/'+max+' HP'
    }
    if(f.side&&selected!==(g.target===f)){
      selected=g.target===f
      button.setAttribute('aria-pressed',String(selected))
    }
    if(f.state==='attack'){
      lastMove=attacks[f.move].name
      until=g.time+.8
    }
    const casting=hp>0&&g.time<until
    const text=!hp?'Out':casting?lastMove:hp+' / '+max+' HP'
    if(label.textContent!==text){
      label.textContent=text
      label.classList.toggle('casting',casting)
    }
  }
}
function trackSpells(hud:HTMLElement){
  const odds=hud.querySelector('.odds')!
  const buttons=Array.from(hud.querySelectorAll('.skill'),button=>({button,time:button.querySelector('em')!}))
  return (g:Game)=>{
    const chance=g.odds
    const percent=chance?chance+'%':''
    if(odds.textContent!==percent)odds.textContent=percent
    buttons.forEach(({button,time},i)=>{
      const value=Math.ceil(g.cooldown[i]),text=value?String(value):''
      if(time.textContent!==text)time.textContent=text
      if(i===3)button.classList.toggle('ready',chance===100&&!value)
    })
  }
}
export class UI{
  hud=document.getElementById('hud')!
  modal=document.getElementById('overlay')!
  toast=document.getElementById('toast')!
  timer=0
  lastZone=-1
  private mini:Minimap
  private showing:Game['fight']=null
  private updates:((game:Game)=>void)[]=[]
  constructor(public g:Game,public r:Renderer){
    this.mini=new Minimap(g)
    g.render=()=>this.draw()
    g.notify=text=>{
      clearTimeout(this.timer);this.toast.textContent=text;this.toast.classList.add('visible')
      this.timer=window.setTimeout(()=>this.toast.classList.remove('visible'),2800)
    }
    const click=(e:MouseEvent)=>{
      const action=(e.target as HTMLElement).closest<HTMLElement>('[data-do]')?.dataset.do
      if(action){this.action(action);(document.activeElement as HTMLElement)?.blur()}
      else if(e.target===this.modal)this.close()
    }
    this.hud.onclick=click;this.modal.onclick=click
    this.modal.oninput=e=>{
      const input=e.target as HTMLInputElement
      const key=input.dataset.volume as Channel|undefined
      if(!key)return
      g.sound.setVolume(key,input.valueAsNumber)
      this.showVolume(key)
    }
    this.modal.onchange=e=>{
      const key=(e.target as HTMLInputElement).dataset.volume
      if(!key)return
      g.sound.remember()
      if(key==='sfx')g.sound.play('tap')
    }
    this.draw()
  }
  private showVolume(key:Channel){
    // Update in place to keep focus and pointer capture throughout a drag.
    const level=this.g.sound.volume(key)
    const input=this.modal.querySelector<HTMLInputElement>('#volume-'+key)!
    const row=input.parentElement!
    row.style.setProperty('--level',level+'%')
    row.querySelector('output')!.value=level+'%'
    row.querySelector('button')!.setAttribute('aria-pressed',String(!level))
    input.value=String(level)
    input.setAttribute('aria-valuetext',level+'%')
  }
  draw(){
    const g=this.g
    if(!g.fight||this.showing!==g.fight)this.drawHud()
    if(g.pane){
      if(!this.modal.childElementCount)this.toast.classList.remove('visible')
      this.modal.className='show'
      this.modal.innerHTML=this.panel()
      drawIcons(this.modal)
      if(g.pane==='map')this.map()
    }else if(this.modal.childElementCount){
      this.modal.className=''
      this.modal.replaceChildren()
    }
    this.update()
  }
  private drawHud(){
    const g=this.g,s=g.save,a=starters[g.selected].mon
    this.showing=g.fight
    this.updates=[]
    this.lastZone=g.area
    const wallet=`<span class="money">${pic('coin')}${s.coins}</span>`
    const profile=`<span class="avatar">${face()}</span><span class="meter-block"><span class="row"><strong>Rowan</strong><small>Lv. ${g.level}</small></span>${meter(3-s.wins%3,3,'energy')}</span>`
    const compass=g.fight||g.starter?'':'<button class="compass" data-do="map" aria-label="Map (M)" title="Map (M)"><span>N</span><i></i></button>'
    let html=`${compass}<div class="profile">${btn('profile',profile,'unit frame')}${wallet}</div>
    <div class="location"><div><b></b>${zones[g.area]}<b></b></div><span>${pic('sun')}<time></time></span></div>
    <div class="tools">${tool('bag','bag','Backpack (B)')}${tool('journal','book','Field guide (J)')}${compass?'':tool('map','map','Map (M)')}${tool('settings','gear','Settings (Esc)')}</div>`
    if(g.starter){
      for(let i=0;i<3;i++){
        const point=this.r.screen(starters[i]),mon=starters[i].mon
        html+=`<button data-do="select${i}" class="tag ${i===g.selected?'on':''}" style="left:${point.x}px;top:${point.y+this.r.scale*9}px">${pic('type'+mon.id)}${nameOf(mon)}</button>`
      }
      html+=`<section class="choice frame">
        <h1>Choose your companion</h1>
        <div class="chooser">${btn('prev','<span role="img" aria-label="Previous companion"></span>','arrow prev')}
          <div class="selection">${face(a)}<div><div class="row"><strong>${nameOf(a)}</strong>${type(a)}</div><span>${species[a.id].move}</span></div></div>
          ${btn('next','<span role="img" aria-label="Next companion"></span>','arrow next')}
          ${btn('choose','Choose '+key('E'),'primary')}
        </div></section>`
    }else{
      if(g.fight){
        html+=formation(g.fight.fighters,0)+formation(g.fight.fighters,1)+'<div class="skills">'
        moves.forEach((name,i)=>{
          html+=`<button class="skill frame" title="${skillCopy[i]}" data-do="skill${i}">${pic(name)}<label>${movesText[i]}${i===3?'<span class="odds"></span>':''}</label>${key(String(i+1))}<em></em></button>`
        })
        html+='</div>'+btn('flee',pic('run')+'<span>Flee</span>','flee frame')
      }else{
        html+=btn('party',status(g.party[0]),'companion unit frame')
        html+=`<div class="explore">${tool('party','paw','Companions (C)')}${tool('guide','link','Link device (L)')}</div>`
        if(g.contact)html+=btn('interact',key('E')+g.contact.name,'interact frame')
        else if(s.wins===0)html+='<div class="hint">Tap to move or use WASD</div>'
      }
    }
    this.hud.className=g.fight?'battle':g.starter?'opening':'roaming'
    this.hud.innerHTML=html;drawIcons(this.hud)
    if(compass)this.mini.attach(this.hud.querySelector('.compass')!)
    if(g.fight){
      this.updates=g.fight.fighters.map((f,i)=>{
        const id=(f.side?'mark':'ally')+i
        return trackFighter(f,this.hud.querySelector<HTMLButtonElement>(`[data-do="${id}"]`)!)
      })
      this.updates.push(trackSpells(this.hud))
    }
  }
  update(){
    const g=this.g
    if(this.showing!==g.fight)return this.draw()
    if(g.fight){
      for(const update of this.updates)update(g)
      return
    }
    if(this.lastZone!==g.area)return this.draw()
    if(!g.starter)this.mini.update()
    const mins=(Math.floor(g.save.time*2.5)+540)%1440,h=Math.floor(mins/60)
    const time=this.hud.querySelector('time')!
    const label=(h%12||12)+':'+String(mins%60).padStart(2,'0')+(h>=12?' PM':' AM')
    if(time.textContent!==label)time.textContent=label
  }
  map(){
    const atlas=this.mini.full(),g=this.g
    this.modal.querySelector('.atlas')!.append(atlas)
    atlas.onclick=e=>{
      if(g.starter||g.fight)return
      const r=atlas.getBoundingClientRect()
      // Resolve the pointer while the map still has a layout box.
      const x=(e.clientX-r.left-atlas.clientLeft)/atlas.clientWidth
      const y=(e.clientY-r.top-atlas.clientTop)/atlas.clientHeight
      g.paneTo();g.go({x:x*W*2-W,y:y*H*2-H})
    }
  }
  panel(){
    const g=this.g,s=g.save
    let heading='',body=''
    const close=btn('close','×','close')
    const coins=pic('coin')+s.coins
    switch(g.pane){
      case 'profile':heading='Rowan';body=`<div class="heroFace">${face()}</div><h3>Keeper · Lv. ${g.level}</h3>
      <p>${s.wins} encounters won · ${s.party.length} of 6 companions</p>
      <p>Win ${3-s.wins%3} more to reach the next Keeper level.</p>${btn('guide','How to play','primary')}`;break
      case 'guide':heading='Link device';body=`<div class="heroFace">${pic('link')}</div><p>Choose your first companion. Tap the ground to walk, drag to steer, or use WASD. Open the map to plot a route.</p>
      <p>Tap a wild creature or press E nearby. Deploy up to three companions. They fight together while you cast spells.</p>
      ${skillCopy.map((t,i)=>`<div class="guide">${pic(moves[i])}<strong>${movesText[i]}</strong> ${t}</div>`).join('')}
      <p>Tap a foe or its portrait to target it. At 30% health or less, a link always succeeds. Repeated links earn coins.</p>
      ${btn('close','Got it','primary')}`;break
      case 'shop':case 'bag':{
        const shop=g.pane==='shop'
        heading=shop?'Willow Market':'Backpack'
        body=`<div class="inventory">${coins}</div><div class="item">${pic('potion')}<div><strong>Berry potion × ${s.potions}</strong><p>Restores a companion to full health.</p></div></div>`
        if(shop)body+=btn('buy','Buy · 20 coins','primary',s.coins<20)
        else body+=`<div class="item">${pic('link')}<div><strong>Link device</strong><p>Summon companions and link with wild creatures.</p></div></div>`+btn('guide','Learn to link')+(g.party.length?btn('party','Use potion','primary',!s.potions||!!g.fight):'')
        break
      }
      case 'inn':heading='Rest by the fire';body='<p>Restore the health of every companion for free.</p>'+btn('rest','Rest','primary');break
      case 'journal':case 'party':{
        const journal=g.pane==='journal'
        heading=journal?'Field guide':'Companions'
        const list=journal?species.map((_,i)=>s.party.find(a=>a.id===i)??makeMon(i)):s.party
        const m=list[g.detail]||list[0],a=species[m.id],vals=stats(m)
        body=`<div class="roster">${list.map((q,i)=>btn('detail'+i,face(q),i===g.detail?'chosen':'')).join('')}</div>
          <div class="dossier">${face(m)}<div>
          <div class="name">${nameOf(m)} ${type(m)}</div>
          <div>Lv. ${m.level} · ${m.xp} / ${xpNeeded(m)} XP</div></div></div>
          <div class="stats">${Object.entries(vals).map(([k,v])=>`<span>${k==='hp'?'HP':k} <strong>${k==='hp'?m.hp+'/':''}${v}${['critical','dodge'].includes(k)?'%':''}</strong></span>`).join('')}</div>
          <div class="techniques">${movesFor(m.id).map((move,i)=>`<div>
            <strong>${move.name}</strong><small>${i?move.cooldown+'s cooldown':'Basic attack'}</small>
            <span>${move.description}</span></div>`).join('')}</div>
          <p class="evolution">${!evolved(m)?'Evolves into '+a.evolution+' at Lv. 4':'Evolved from '+a.name}</p>`
        body+='<div class="actions">'
        if(!journal)body+=btn('potion','Potion × '+s.potions,'',!s.potions||m.hp===vals.hp||!!g.fight)+btn('lead',g.detail===0?'Leading':'Set leader','primary',g.detail===0||!!g.fight)
        else body+=btn('close','Close','primary')
        body+='</div>'
        break
      }
      case 'map':heading='Willow Vale';body=`<div class="atlas"></div><div class="legend">
        <p><span>You</span><span>Wild creatures</span></p>
        ${g.starter?'Choose a companion to start exploring.':g.fight?'':'Tap the map to travel.'}</div>`;break
      case 'settings':
        heading='Settings'
        body=`<div class="mixer">${channels.map(key=>volumeRow(g,key)).join('')}</div>
        <div class="prefs">${[['closeView','Close camera (Z)',s.close],['low','Reduced effects',s.low]].map(([k,l,v])=>btn(String(k),l+'<span>'+(v?'On':'Off')+'</span>')).join('')}</div>
        <p>Move with WASD, arrows or touch. Hold Shift to angle a keyboard step 22.5° clockwise. Press E to interact, C for companions and 1–4 for spells. The close camera applies while exploring.</p>
        <p>Progress saves on this device.</p>${btn('guide','How to play')}${btn('close','Resume','primary')}`;break
      case 'encounter':{
        heading='Wild encounter'
        body=`<div class="foes">${g.group.map((w,i)=>btn('target'+i,face(w.mon)+nameOf(w.mon)+' · Lv. '+w.mon.level,i===g.detail?'chosen':'')).join('')}</div>
        <p>Choose up to three companions</p>
        <div class="roster">${s.party.map((m,i)=>btn('team'+i,face(m),g.team.includes(i)?'chosen':'',!m.hp)).join('')}</div>
        <p>Use Link in battle to recruit a creature. Weaken it first for better odds.</p>
        ${btn('close','Leave')}${btn('fight','Battle '+key('E'),'primary')}`
        break
      }
      case 'win':case 'lose':heading=g.pane==='win'?'Victory!':'Back at the inn';body=`<div class="roster">${g.team.map(i=>face(s.party[i])).join('')}</div><p class="result">${g.result}</p>${btn('close','Continue '+key('E'),'primary')}`;break
    }
    return `<section class="panel frame ${g.pane==='party'||g.pane==='journal'?'bestiary':''}" role="dialog" aria-modal="true" aria-label="${heading}">${close}<h2>${heading}</h2>${body}</section>`
  }
  close(){
    if(this.g.pane==='encounter')this.g.grace=this.g.time+4
    this.g.paneTo()
  }
  action(action:string){
    const g=this.g,s=g.save,i=+action.slice(-1)
    g.sound.unlock()
    if(action==='close')return this.close()
    if(g.fight?.result)return
    if(action.startsWith('mark')||action.startsWith('ally')){
      const f=g.fight?.fighters[i]
      if(!f?.mon.hp)return
      if(!f.side){
        g.detail=g.party.indexOf(f.mon)
        return g.paneTo('party')
      }
      g.mark(f)
      return this.update()
    }
    if(action==='choose')return g.choose()
    if(action==='next'||action==='prev')return g.select(g.selected+(action==='next'?1:-1))
    if(action.startsWith('select'))return g.select(i)
    if(action.startsWith('skill'))return g.cast(i)
    if(action==='interact')return g.interact()
    if(action==='fight')return g.start()
    if(action==='flee')return g.finish('flee')
    if(action==='lead')return g.lead(g.detail)
    if(action==='potion')return g.usePotion(g.detail)
    if(action==='rest')return g.healAll()
    if(action==='closeView'){s.close=!s.close}
    else if(action==='buy'){s.coins-=20;s.potions++;g.sound.play('pickup')}
    else if(action.startsWith('detail')||action.startsWith('target'))g.detail=i
    else if(action.startsWith('team')){
      if(!i)return
      if(g.team.includes(i))g.team=g.team.filter(n=>n!==i)
      else if(g.team.length<3)g.team.push(i)
      else g.notify('Three companions already selected')
    }else if(action==='music'||action==='ambience'||action==='sfx'){
      g.sound.toggle(action)
      g.sound.remember()
      this.showVolume(action)
      g.sound.play('tap')
      return
    }else if(action==='low'){
      s.low=!s.low
    }else{
      if(action==='party'&&g.starter)return
      g.detail=0;return g.paneTo(action)
    }
    g.sound.play('tap');g.persist();g.render()
  }
}
