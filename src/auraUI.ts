import type {Game} from './game'
import {auraCatalog,auraOffer,equipAura,drawAura,rarityNames,rarityColors} from './auras'
import {auraCrest} from './auraArt'
import {icon} from './icons'
import {marketDay} from './gear'
import {sprite} from './sprites'
import {canvas,glow,line,oval,random,rect} from './pixels'
import './aura.css'

// A moonlit stone dais framed by larches. The landscape is painted once,
// separate from the keeper so the preview can use the current outfit.
let shrine:HTMLCanvasElement|undefined
function backdrop(){
  if(shrine)return shrine
  const p=canvas(224,150),rand=random(390)
  const sky=p.createLinearGradient(0,0,0,150)
  sky.addColorStop(0,'#0c1a41');sky.addColorStop(.31,'#334d80')
  sky.addColorStop(.48,'#ec9893');sky.addColorStop(.58,'#536daf')
  sky.addColorStop(1,'#0a1e36')
  p.fillStyle=sky;p.fillRect(0,0,224,150)
  for(let x=0;x<224;x+=2){
    const y=25+18*Math.sin(x/45)+4*Math.cos(x/8)
    const h=14+rand()*18
    rect(p,'#55e4eb13',x,y-h,3,h)
    rect(p,'#93ffda20',x,y-h*.4,2,h*.45)
    rect(p,'#a5fff74d',x,y,2,2)
  }
  for(let i=0;i<105;i++){
    const x=rand()*224,y=rand()*57
    rect(p,'#cbfaff99',x,y)
    if(i%18===0){
      rect(p,'#a5e0ffd0',x-1,y,3)
      rect(p,'#fffdda',x,y-2,1,5)
    }
  }
  glow(56,27,29,p,'#8bd2fd77')
  oval(p,'#ffc397',56,27,10,10)
  oval(p,'#fff2c4',56,26,10,9)
  oval(p,'#ffe0b9',51,28,2,1)
  rect(p,'#eedafa99',40,32,28)
  function tree(x:number,y:number,h:number,c:string){
    rect(p,c,x,y-h,2,h)
    for(let i=0;i<h-4;i++){
      const n=(1+i*.17)*(i%8<3?.65:1)
      rect(p,c,x-n-rand(),y-h+i,n*2+rand()*2)
    }
  }
  for(let i=0;i<3;i++)for(let x=0;x<224;x++){
    const color=['#6c63a1','#334873','#173558'][i]
    const y=70+i*9-Math.abs(x-112)*.3+6*Math.sin(x/12+i*2)+rand()*3
    rect(p,color,x,y,1,90-y)
    if(i===2&&rand()<.25)tree(x,y+3,4+rand()*15,color)
  }
  for(let i=0;i<170;i++){
    const x=rand()*224,y=91+rand()*59
    rect(p,Math.abs(x-56)<11?'#ffdabda6':'#95b8ef55',x,y,1+rand()*8)
  }
  for(const s of [-1,1]){
    for(const [x,h] of [[108,87],[94,61],[81,38],[69,23]])tree(112+s*x,105,h,'#0a203b')
    for(let i=0;i<70;i++){
      const x=112+s*(76+rand()*45),y=92+rand()*62
      oval(p,'#10233a',x,y,rand()*12,rand()*6)
      rect(p,'#40747c',x,y-3,3)
    }
  }
  for(const [y,w,h] of [[125,90,25],[116,85,24],[109,79,22]]){
    oval(p,'#0c1b33',112,y+4,w,h)
    oval(p,'#6e6472',112,y+1,w,h)
    oval(p,'#d7ad86',112,y,w,h)
    oval(p,'#514969',112,y-1,w-1,h-1)
    oval(p,'#262d4a',112,y-2,w-5,h-2)
    for(let i=0;i<24;i++){
      const t=i*Math.PI/12
      line(p,'#19233c',112+(w-8)*Math.cos(t),y-2+(h-3)*Math.sin(t),112+w*Math.cos(t),y+h*Math.sin(t))
    }
  }
  for(const x of [38,186]){
    rect(p,'#101834',x-7,71,15,37)
    rect(p,'#454969',x-6,73,9,31)
    rect(p,'#ffb96a',x-8,73,17,2)
    rect(p,'#ffb96a',x-8,103,17,2)
    rect(p,'#203150',x-2,78,5,21)
    rect(p,'#edc28a',x,82,1,12)
    oval(p,'#e48768',x,67,5,6)
    oval(p,'#fff5b8',x,66,4,5)
    rect(p,'#24324c',x-6,61,13,2)
    rect(p,'#deaa68',x-1,57,3,4)
    glow(x,67,17,p,'#ff883d85')
  }
  shrine=p.canvas
  return shrine
}

function preview(holder:HTMLElement,g:Game,selected:()=>number){
  const scene=backdrop(),p=canvas(scene.width,scene.height)
  holder.append(p.canvas)
  const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!g.save.low
  const paint=()=>{
    const t=animate?performance.now()/1000:1
    p.drawImage(scene,0,0)
    const id=selected()
    glow(112,92,56,p,auraCatalog[id].color,.34)
    oval(p,'#07162988',112,107,26,6)
    drawAura(p,112,106,2.4,t,-1,id,!animate,false)
    sprite(p,-1,112,107,2.05,Math.PI*.39,t,'idle',false,false,0,g.save.character,g.save.gear)
  }
  return {paint,animate}
}

export function mountAuras(modal:HTMLElement,g:Game){
  const s=g.save
  let selected=s.auras.equipped
  const root=document.createElement('section')
  root.className='panel frame auraWindow arrive'
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','aura-title')
  root.innerHTML=`<button class="close" aria-label="Close" data-do="close">×</button>
    <h2 class="fieldTitle" id="aura-title"><i class="auraLogo"></i>Keeper auras<span class="bagCoins"></span></h2>
    <div class="auraSplit">
      <div class="auraLeft">
        <div class="auraPreview" aria-hidden="true"></div>
        <div class="auraIdentity" aria-live="polite"></div>
      </div>
      <div class="auraShelf">
        <div class="auraGrid" role="group" aria-label="Choose an aura"></div>
        <div class="auraNotice" aria-live="polite"></div>
        <button class="auraApply"></button>
      </div>
    </div>`
  modal.replaceChildren(root)
  const find=(name:string)=>root.querySelector<HTMLElement>('.'+name)!
  const grid=find('auraGrid'),apply=find('auraApply') as HTMLButtonElement
  const coins=document.createElement('span')
  find('bagCoins').append(icon('coin'),coins)
  find('auraLogo').append(icon('moon'))
  const buttons=auraCatalog.map((item,id)=>{
    const b=document.createElement('button')
    b.style.setProperty('--tone',item.color)
    b.title=item.name
    b.append(auraCrest(item,id))
    b.onclick=()=>{
      selected=id
      g.sound.play('tap')
      refresh()
    }
    grid.append(b)
    return b
  })
  const {paint,animate}=preview(find('auraPreview'),g,()=>selected)
  let day=marketDay()
  function refresh(){
    day=marketDay()
    coins.innerText=String(s.coins)
    for(const [i,button] of buttons.entries()){
      const offer=auraOffer(s,i,day)!
      const badge=offer.equipped?'Equipped':offer.owned?'Owned':offer.ready&&!offer.price?'Claim':''
      button.setAttribute('aria-label',auraCatalog[i].name+(badge?' · '+badge:''))
      button.setAttribute('aria-pressed',String(i===selected))
      button.dataset.badge=badge
    }
    const a=auraCatalog[selected],offer=auraOffer(s,selected,day)!
    const bonuses=Object.entries(a.stats).map(([k,v])=>'+'+v+' '+k).join(' · ')
    find('auraIdentity').innerHTML=`<h3>${a.name}<small style="color:${rarityColors[a.tier]}">${rarityNames[a.tier]}</small></h3>
      <span>${bonuses||'No stat bonus'}</span>`
    const hint=offer.owned&&a.source!=='starter'?'Unlocked':offer.hint
    find('auraNotice').innerHTML=`<strong>${offer.source}</strong><span>${hint}</span>`
    apply.disabled=!offer.ready||!!g.fight||!!g.flight||!s.created
    apply.classList.toggle('primary',!apply.disabled)
    apply.textContent=offer.equipped?'Equipped':offer.owned?'Equip':offer.price?'Buy & equip · '+offer.price+' coins':
      a.source==='premium'?'Coming soon':offer.ready?'Claim & equip':'Locked'
    paint()
  }
  apply.onclick=()=>{
    if(!g.fight&&!g.flight&&s.created&&equipAura(s,selected)){
      g.persist()
      g.sound.play('xp')
    }
    refresh()
  }
  refresh()
  const timer=setInterval(()=>{
    if(!root.isConnected)clearInterval(timer)
    else if(!document.hidden){
      if(day!==marketDay())refresh()
      else if(animate)paint()
    }
  },animate?1000/24:1000)
}
