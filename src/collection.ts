import type {Game} from './game'
import {evolved,pathOf,species,nameOf,xpNeeded,stats,type Mon} from './combat'
import {rarityOf,rarityNames,rarityColors} from './auras'
import {stable,ridingXP,ridingRank,mountStats} from './mounts'
import {pets} from './pets'
import {preview,fuse,earnedXP,investXP,resetMon,baseLevel,canDonate,setPath} from './enhancement'
import {flatSprite} from './sprites'
import './collection.css'

const pic=(name:string)=>`<i data-pic="${name}"></i>`
const face=(m:Mon)=>pic('face'+(m.id+(evolved(m)?species.length:0)))
const action=(id:string,label:string,disabled=false,style='')=>`<button data-do="collect:${id}" class="${style}" ${disabled?'disabled':''}>${label}</button>`
const nav=(labels:string[],index:number)=>`<nav>${labels.map((v,i)=>`<button data-do="collect:tab${i}" aria-pressed="${index===i}">${v}</button>`).join('')}</nav>`
const skins=['Original','Aurora','Rosegold']
const wrap=(name:string,aside:string,art:string,body:string)=>`<section class="frame panel collection" role="dialog" aria-modal="true" aria-label="${name}">
  <header><h2>${name}</h2><span>${aside}</span><button class="close" aria-label="Close" data-do="close">×</button></header>
  <div class="collectionBody"><aside>${art}</aside><div class="collectionSheet">${body}</div></div></section>`
const xpLine=(current:number,needed:number)=>`<div class="collectXP"><span style="width:${Math.min(100,current/needed*100)}%"></span></div>`
export function mountPreview(id:number){
  const c=document.createElement('canvas')
  c.width=320;c.height=200
  const p=c.getContext('2d')!
  p.imageSmoothingEnabled=false
  flatSprite(p,id,160,169,id===3?2.45:2.8,Math.PI*.32,.12,'idle',false,false,0,undefined,undefined,undefined,undefined,0,true)
  return c
}

export class CollectionMenu{
  private tab=0
  private pet=0
  private steed=0
  private donors=new Set<number>()
  private confirm=''
  private message=''
  private amount=0
  open(g:Game){
    this.tab=0;this.confirm='';this.message='';this.donors.clear()
    this.pet=Math.max(0,g.save.petId)
    this.steed=Math.max(0,stable.findIndex(m=>m===g.mount))
    this.amount=g.save.xpBank
  }
  retinue(g:Game){
    const s=g.save,a=s.adventure
    const mount=stable[this.steed],pet=pets[this.pet],isMount=this.tab===1
    const selected=isMount?mount:pet
    const active=isMount?g.mount===mount:s.petId===this.pet
    const owned=isMount?g.mounts.includes(mount):s.pets.includes(this.pet)
    const train=ridingXP(a,mount),rank=ridingRank(a,mount)
    const visual=`<div class="scenic" data-land="${isMount?mount.id===3?9:4:[0,11,7][this.pet]}">
      <div class="showpiece ${isMount?'riding':''}">${pic(isMount?'steed'+mount.id:'buddy'+this.pet)}</div>
      <span class="artTag">${isMount?mount.skill:'Battle assist'}</span></div>
      <div class="namebar"><h3>${selected.name}</h3><b>${active?'Equipped':owned?'Owned':isMount?'Locked':pet.price+' coins'}</b></div>
      <p>${selected.description}</p>`
    const shelf=isMount?stable.map((m,i)=>[m.name,pic('steed'+m.id),g.mount===m]):
      pets.map((v,i)=>[v.name,pic('buddy'+i),s.petId===i])
    const choices=`<div class="showcase">${shelf.map(([name,art,equipped],i)=>action('pick'+i,art+'<span>'+name+(equipped?' ✓':'')+'</span>',false,i===(isMount?this.steed:this.pet)?'chosen':'')).join('')}</div>`
    const info=isMount?
      `<div class="benefit"><strong>+${mountStats(a,mount)[mount.stat]} keeper ${mount.stat}</strong>
      ${owned?`<span>Riding rank ${rank} · ${train} XP</span>${xpLine(rank===10?200:train%200,200)}
        <small>40 XP per minute ridden · 600 bonus every 30 minutes</small>`:
        `<span>Unlock at keeper Lv. ${mount.level}${mount.id===9?' or defeat a daily boss':''}.</span>`}</div>`:
      `<div class="benefit"><strong style="color:${pet.color}">${pet.skill}</strong><span>${pet.assist}</span></div>`
    const label=isMount?(active?'Selected':owned?'Select mount':'Locked'):active?'Unequip pet':owned?'Equip pet':'Buy & equip · '+pet.price+' coins'
    return wrap('Pets & mounts',pic('coin')+s.coins,visual,nav(['Pets','Mounts'],this.tab)+choices+info+
      `<div class="collectFoot"><button data-do="auras">Auras</button>${action('use',label,isMount?active||!owned:!owned&&s.coins<pet.price,active?'':'primary')}</div>`)
  }
  growth(g:Game,scene:number){
    const s=g.save,i=g.detail,m=g.party[i]
    const path=pathOf(m),tier=rarityOf(m.id),trained=earnedXP(m),bank=s.xpBank
    const ids=[...this.donors],reset=this.confirm==='reset'
    const after=reset?{...m,level:baseLevel(m),xp:0}:this.tab===2?preview(s,i,ids):this.tab===1?preview(s,i,[],this.amount):m
    const stage=`<div class="scenic" data-land="${scene}">
      <canvas width="240" height="168" data-actor="${m.id}" data-skin="${m.skin||0}" data-path="${pathOf(after)||''}" ${evolved(after)?'data-evo':''}></canvas>
      <span class="artTag" style="color:${rarityColors[tier]}">${rarityNames[tier]}</span></div>
      <div class="namebar"><h3>${nameOf(after)}</h3><b>Lv. ${m.level}${after.level!==m.level?' → '+after.level:''}</b></div>
      ${xpLine(after.xp,xpNeeded(after))}<div class="namebar"><span>${after.xp} / ${xpNeeded(after)} XP</span><span>${after.level!==m.level?'Preview':'Trained · '+trained+' XP'}</span></div>`
    const tabs=nav(['Evolution','Training','Fusion'],this.tab)
    const delta=()=>{
      const a=stats(m),b=stats(after)
      return `<dl class="growthStats">${(['hp','attack','speed','defense'] as const).map(k=>`<div><dt>${k==='hp'?'HP':k}</dt><dd>${a[k]}${b[k]!==a[k]?' → '+b[k]:''}</dd></div>`).join('')}</dl>`
    }
    let body=''
    if(this.confirm){
      const lost=ids.map(n=>g.party[n])
      body=`<h3>${reset?'Reset training?':'Confirm fusion?'}</h3>
        <div class="benefit">${reset?`Return ${trained} XP to your bank. ${nameOf(m)} will return to its original level (${baseLevel(m)}).`:
        `<strong>These creatures will disappear permanently.</strong><div class="lostList">${lost.map(n=>`<span>${nameOf(n)} · Lv. ${n.level}</span>`).join('')}</div>
        <span>Transfer ${lost.reduce((sum,n)=>sum+earnedXP(n),0)} trained XP to ${nameOf(m)}. Innate levels and crowns do not transfer.</span>`}</div>
        ${delta()}<div class="collectFoot">${action('cancel','Cancel')}${action('confirm',reset?'Reset training':'Fuse permanently',false,'risk')}</div>`
    }else if(this.tab===0){
      body=`<div class="evoLine">${[['1',species[m.id].name],['4',species[m.id].evolution],['12','Ascended']].map(([lvl,name])=>
        `<span class="${m.level>=+lvl?'reached':''}">Lv. ${lvl}<b>${name}</b></span>`).join('')}</div>
        <div class="sunMoon">${(['Sun','Moon'] as const).map(k=>action(k,pic(k.toLowerCase())+k,!path,path===k?'chosen':'')).join('')}</div>
        <p>${path==='Moon'?'+12% defense and +4 dodge. The first ability hit heals the weakest ally for 12% HP.':path==='Sun'?'+8% attack and +4 critical. The first ability hit marks its target for 3 seconds.':'Choose Sun for attack or Moon for protection at Lv. 12. Switch paths freely.'}</p>
        ${tier>=3?`<div class="swatches">${skins.map((label,j)=>action('skin'+j,`<em class="tint${j}"></em>${label}`,false,j===(m.skin||0)?'chosen':'')).join('')}</div>`:'<small>Appearance options unlock on Rare and higher species.</small>'}`
    }else if(this.tab===1){
      body=`<div class="benefit"><strong role="status">${this.message||bank+' XP available'}</strong><span>Reset a creature to recover its trained XP. Spend it here on any creature.</span></div>
        <div class="sunMoon">${action('next','Next level',bank<xpNeeded(m)-m.xp,this.amount===xpNeeded(m)-m.xp?'chosen':'')}${action('all','All XP',!bank,this.amount===bank&&bank?'chosen':'')}</div>
        ${delta()}<div class="collectFoot">${action('reset','Reset · '+trained+' XP',!trained)}${action('invest','Invest '+this.amount+' XP',!this.amount,'primary')}</div>`
    }else{
      const eligible=g.party.map((mon,n)=>canDonate(s,i,n)?action('donor'+n,face(mon)+`<span>${nameOf(mon)}<small>+${earnedXP(mon)} XP</small></span>`,false,this.donors.has(n)?'chosen':''):'').join('')
      body=`<p>Transfer trained XP. Selected reserves are consumed.</p>
       ${eligible?`<div class="donors">${eligible}</div>`:'<div class="benefit">No eligible reserves. Train a creature, then remove it from the active team to use it here.</div>'}
       <div class="collectFoot"><span>+${ids.reduce((sum,n)=>sum+earnedXP(g.party[n]),0)} XP</span>${action('fuse','Review fusion · '+ids.length,!ids.length,'primary')}</div>`
    }
    return wrap('Enhancement','XP bank · '+bank,stage,(this.confirm?'':tabs)+body)
  }
  action(g:Game,key:string){
    if(g.fight||g.flight||g.starter)return
    this.message=''
    const n=Number(key.match(/\d+$/)?.[0])
    if(key.startsWith('tab'))this.tab=n
    else if(g.pane==='retinue'){
      if(key.startsWith('pick')){
        if(this.tab)this.steed=n
        else this.pet=n
      }else if(key==='use')return this.tab?g.selectMount(stable[this.steed].id):g.selectPet(this.pet)
    }else if(g.pane==='enhance'){
      const i=g.detail,m=g.party[i],s=g.save
      if(!m)return
      if(key==='Sun'||key==='Moon')setPath(m,key)
      if(key.startsWith('skin')&&rarityOf(m.id)>=3&&skins[n])m.skin=n
      if(key==='next')this.amount=Math.min(s.xpBank,xpNeeded(m)-m.xp)
      if(key==='all')this.amount=s.xpBank
      if(key.startsWith('donor')&&canDonate(s,i,n)){
        if(this.donors.has(n))this.donors.delete(n)
        else this.donors.add(n)
      }
      if(key==='cancel')this.confirm=''
      if((key==='reset'&&earnedXP(m))||(key==='fuse'&&this.donors.size))this.confirm=key
      if(key==='invest'||key==='confirm'&&this.confirm){
        const training=key==='invest',reset=!training&&this.confirm==='reset'
        const gain=training?investXP(s,i,this.amount):reset?resetMon(s,i):fuse(s,i,[...this.donors])
        if(gain){
          g.detail=g.party.indexOf(m)
          g.recruit=undefined
          this.amount=s.xpBank;this.donors.clear();this.tab=1
          this.message=(reset?'Banked ':'Transferred ')+gain+' XP'
          g.sound.play('xp')
        }
        this.confirm=''
      }
      g.persist()
    }
    g.sound.play('tap')
    g.render()
  }
}
