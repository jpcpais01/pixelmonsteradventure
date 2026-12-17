import './levelUp.css'
import type {Game} from './game'
import {capacity} from './adventure'
import {evolved,pathOf,species,specialAttacks,stats,xpNeeded,type Mon} from './combat'
import {progressOf} from './progression'
import {talentBudget} from './talents'
import {canvas,line,oval,rect} from './pixels'
import {portrait} from './render'
import {icon} from './icons'

type Gain={mon?:Mon,from:number,to:number}

// A gilded laurel clasp, drawn over the portrait. The two branches frame
// the emblem without covering the face even on the smallest medal.
function clasp(color:string){
  const p=canvas(49,23)
  for(const d of [-1,1]){
    for(let i=0;i<5;i++){
      const a=i*.285+.14,x=24+d*19*Math.cos(a),y=18*Math.sin(a)-2
      const u=x+d*(4-i*.5),v=y+i-4
      line(p,'#3b2130',x-1,y+1,u-1,v,3)
      line(p,'#bc7335',x,y,u,v,2)
      line(p,'#ffe095',x,y,u,v)
      rect(p,'#fffecd',u,v)
      line(p,'#ffb84f',x,y+1,x-d*(1+i),y+3)
    }
  }
  for(const [r,c] of [[6,'#342138'],[5,'#c98035'],[4,'#fff3ad'],[3,'#392b3b'],[2,color]] as const){
    for(let i=-r;i<=r;i++){
      const w=r-Math.abs(i)
      rect(p,c,24-w,16+i,2*w+1)
    }
  }
  rect(p,'#fff',24,15)
  return p.canvas
}

// One tiny, transient texture per medal. Only transforms and opacity
// animate. There is no second rendering loop running over the game.
function starlight(color:string){
  const p=canvas(91,91)
  for(let i=0;i<32;i++){
    const a=2.4*i,r=26+i%7*2.6
    const x=45+r*Math.cos(a),y=45+r*Math.sin(a)
    if(i%4===0){
      rect(p,color,x-2,y,5);rect(p,color,x,y-3,1,7)
      oval(p,'#fffddd',x,y,1,1)
    }else rect(p,i%2?color:'#fffde7',x,y)
  }
  return p.canvas
}

function details({mon,from,to}:Gain){
  if(!mon){
    const points=talentBudget(to)-talentBudget(from)
    if(points)return '+'+points+' talent point'+(points===1?'':'s')
    if(capacity(to)>capacity(from))return 'Team of '+capacity(to)
    const n=(to-from)*4+Math.floor(to/2)-Math.floor(from/2)
    return '+'+n+' total stats'
  }
  const special=specialAttacks.findLast(s=>from<s.level&&s.level<=to)
  if(special)return special.name+' learned'
  const a=stats({...mon,level:from}),b=stats(mon)
  return '+'+(b.hp-a.hp)+' HP · +'+(b.attack-a.attack)+' ATK'
}

function card(g:Game,gain:Gain,index:number,motion:boolean){
  const {mon,from,to}=gain
  const path=mon&&pathOf(mon)
  const ascends=path&&from<12
  const evolves=mon&&from<4&&evolved(mon)
  const kind=path||(evolves?'evolution':mon?'companion':'keeper')
  const color={Sun:'#ffc356',Moon:'#bfadff',evolution:'#66f7ae',companion:'#6ee4ff',keeper:'#ffdf92'}[kind]
  const label=ascends?'Ascended':evolves?'Evolved':'Level up'
  const name=mon?species[mon.id][evolved(mon)?'evolution':'name']:g.save.character.name
  const {current,needed}=mon?{current:mon.xp,needed:xpNeeded(mon)}:progressOf(g.save.xp)
  const detail=ascends?path+' path':details(gain)
  const el=document.createElement('div')
  el.className='levelCard'
  el.dataset.kind=kind
  if(name.length>9)el.classList.add('longName')
  if(to>=100)el.classList.add('highLevel')
  el.style.setProperty('--gem',color)
  el.style.setProperty('--xp',String(current/needed))
  el.style.setProperty('--delay',motion?index*105+'ms':'0s')
  el.setAttribute('aria-label',name+', '+label+', level '+from+' to '+to+', '+detail+', '+current+' of '+needed+' XP')
  el.innerHTML=`
    <div class="levelMedal"><div class="levelFace"></div></div>
    <div class="levelText">
      <div class="levelTitle">${label}</div>
      <div class="levelName"></div>
      <div class="levelTrack"><div></div></div>
      <div class="levelPerk">${detail}</div>
    </div>
    <div class="levelNumber"><span>Lv. </span><span>${from} › </span><b>${to}</b></div>`
  el.querySelector('.levelName')!.textContent=name
  const frame=el.querySelector('.levelMedal')!,face=el.querySelector('.levelFace')!
  face.append(mon?portrait(mon.id,evolved(mon)):portrait(-1,false,g.save.character,g.save.gear))
  if(motion&&evolves)face.append(portrait(mon.id))
  frame.append(clasp(color))
  if(path)frame.append(icon(path.toLowerCase()))
  if(motion){
    const stars=starlight(color)
    stars.className='levelStars'
    frame.append(stars)
  }
  return el
}

/** Display a whole reward together without taking focus or intercepting taps. */
export function showLevels(g:Game,gains:Gain[]):void{
  const gained=gains.filter(({from,to})=>to>from)
    .map(gain=>({...gain,mon:gain.mon&&{...gain.mon}}))
  if(!gained.length)return
  document.getElementById('levelUp')?.remove()
  const motion=!g.save.low&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const layer=document.createElement('div')
  layer.id='levelUp'
  layer.setAttribute('role','status')
  layer.setAttribute('aria-atomic','true')
  if(motion)layer.classList.add('celebrate')
  // An outcome leaves room for three medals on either side. Other menus
  // keep their controls visible by using a single row, paged for harvests.
  const sides=g.pane==='win'&&document.body.clientWidth>=620
  if(sides)layer.classList.add('flank')
  const size=sides?6:Math.max(1,Math.floor((document.body.clientWidth-112)/182))
  function next(){
    const batch=gained.splice(0,size)
    const row=document.createElement('div')
    row.className='levelRow'
    row.style.setProperty('--hold',2850+batch.length*120+'ms')
    row.append(...batch.map((gain,i)=>card(g,gain,i,motion)))
    layer.replaceChildren(row)
    row.onanimationend=e=>{
      if(e.target!==row)return
      if(gained.length)next()
      else layer.remove()
    }
  }
  next()
  document.body.append(layer)
}
