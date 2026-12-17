import {currentProfile} from './save'
import {localPoint} from './display'
import type {Gear} from './gear'
import './creation.css'
import {canvas,line,oval,random,rect,round} from './pixels'
import {sprite} from './sprites'
import {HAIR_COLORS,HAIR_STYLES,SKIN_COLORS,drawHeroPortrait} from './characterArt'
import {gearIcon} from './gearArt'
import {jobs,type Character} from './progression'

const {sin,cos,min,max,abs,PI}=Math
const roles=[
  'Shield your team and turn defense into damage.',
  'Amplify healing spells and chain lightning between foes.',
  'Mark prey, land critical hits and finish weakened foes.'
]

// The preview looks across the valley from an old hilltop. Paint the scenery
// only at mount and on aspect-ratio changes. All coordinates are native pixels.
function valley(w:number,h:number){
  const p=canvas(w,h),cx=round(w/2),rand=random(910),base=round(h*.72)
  const horizon=round(h*.46)
  rect(p,"#142c36",0,0,w,h)
  const sky=p.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#2c79ac')
  sky.addColorStop(.4,'#74caca')
  sky.addColorStop(.8,'#ffecba')
  sky.addColorStop(1,'#ffb16e')
  p.fillStyle=sky;p.fillRect(0,0,w,h)
  const sx=round(w*.31),sy=round(h*.24)
  const glow=p.createRadialGradient(sx,sy,7,sx,sy,h*.39)
  glow.addColorStop(0,'#fffbbb')
  glow.addColorStop(.39,'#ffeb9488')
  glow.addColorStop(1,'#ffc48200')
  p.fillStyle=glow;p.fillRect(0,0,w,horizon)
  oval(p,'#ffffe0',sx,sy,12,12)
  // Long bands are broken up where the sun shines through.
  for(let i=0;i<15;i++){
    const x=round(rand()*w),y=round(horizon*(.14+rand()*.65))
    const bright=y>sy?'#fff5c8':'#fffad9'
    for(let n=0;n<10;n++){
      const dx=round((rand()-.5)*43),r=round(4+rand()*11)
      oval(p,'#fff7d286',x+dx,y-1,r,1)
      if(n%3===0)oval(p,bright,x+dx,y-2,r,round(r*.34))
    }
    rect(p,'#fffcd398',x-24,y+2,43)
    rect(p,'#ffefc199',x-13,y+4,18)
  }
  // Folded mountain ranges with snow and gold reflected light.
  for(let layer=0;layer<3;layer++){
    const tones=[['#afbbc1','#fbe1b9','#fffed7'],['#7495aa','#c9cad0','#f5eeca'],['#467b91','#85a9af','#cddfcc']][layer]
    for(let u=-30;u<w+40;u+=29+round(rand()*34)){
      const peak=round(horizon*(.56+.12*layer+rand()*.29)),span=round(rand()*22+28)
      for(let x=-span;x<=span;x++){
        const d=abs(x)/span,y=round(peak+d*(horizon+4-peak)+sin(x*.6)*1.5+rand()*2)
        const bright=x<0||x<sin(x*.3)*4
        const snowy=max(0,round((.24-d)*(horizon-peak)+sin(x*.7)*3))
        rect(p,bright?tones[1]:tones[0],x+u,y,1,horizon+5-y)
        if(snowy>0)rect(p,bright?tones[2]:tones[1],x+u,y,1,snowy)
        if(bright&&rand()<.15)line(p,tones[0]+'72',x+u,y+snowy+1,x+u-10,y+snowy+16)
      }
    }
  }
  // A distant ridge, with pine silhouettes picked out against the haze.
  for(let x=0;x<w;x++){
    const ridge=round(horizon-2-(4+sin(x*.07)*4+sin(x*.18)*2+rand()*4))
    rect(p,'#4e808c',x,ridge,1,horizon-ridge+2)
  }
  // Mist and the river winding between the foothills.
  rect(p,'#ffe9c037',0,horizon-12,w,14)
  for(let y=horizon;y<=base+3;y++){
    const f=(y-horizon)/(base-horizon)
    rect(p,f>.55?'#3c7b7f':f>.18?'#589492':'#669e97',0,y,w)
    const x=round(cx+sin(f*6+2)*w*(.18+f*.08))
    const radius=round(3+f*f*29)
    rect(p,'#9bdfcb',x-radius,y,radius*2)
    rect(p,'#fff2b0',x-radius+rand()*radius,y,rand()*radius)
  }
  // A windblown pennant on a distant keep.
  const towerX=round(w*.745),ledge=round(horizon*.99)
  for(const [offset,height,r] of [[-7,14,2],[6,17,3],[0,26,4]]){
    const x=towerX+offset,y=ledge-height
    rect(p,'#678392',x-r,y,r*2+1,height)
    rect(p,'#b5b4a1',x-r,y,r,height)
    rect(p,'#e1c497',x-r-1,y,2*r+3,1)
    rect(p,'#577484',x-1,y+3,1,3)
    for(let i=0;i<r*3;i++){
      const n=round(i*.42)
      rect(p,'#545d83',x-n,y-r*3+i,n*2+1)
      rect(p,'#a38181',x-n,y-r*3+i,n)
    }
  }
  rect(p,'#62647d',towerX,ledge-46,1,8)
  rect(p,'#d15a4f',towerX+1,ledge-45,6,3)
  rect(p,'#ee8661',towerX+6,ledge-44,5,2)
  rect(p,'#edc473',towerX,ledge-47)
  for(let i=-21;i<=21;i++){
    const y=ledge-3+round(abs(i)*.45+sin(i*.67)*1.6)
    rect(p,'#536886',towerX+i,y,1,14+round(cos(i/5)*7))
    rect(p,'#74958b',towerX+i,y,1,3+round(cos(i*1.5)*3))
    rect(p,'#97b48e',towerX+i,y,1,2)
    if(i> -14&&i< -10){
      rect(p,'#8bd2d6',towerX+i,y,1,22)
      rect(p,'#ebebcc',towerX+i,y,1,3+i+14)
    }
  }
  // Pair of swifts in the light.
  for(const [x,y] of [[sx-9,sy-10],[sx+3,sy-18],[sx+23,sy-8]]){
    line(p,'#617484',x-3,y,x,y+2)
    line(p,'#617484',x,y+2,x+3,y-1)
  }
  function fir(x:number,y:number,n:number,dark:string,mid:string,lit:string){
    rect(p,dark,x-1,y-n,2,n+1)
    for(let v=n-4;v>0;v-=max(3,round(v*.11))){
      const r=round((v*.2+1)*(.76+rand()*.45)),rise=round(v*.09+rand()*2)
      for(let d=-r;d<=r;d++){
        const fy=round(y-n+v-rise*(1-abs(d)/r))
        const len=round((1-abs(d)/r)*v*.14+rand()*2+1)
        rect(p,dark,x+d,fy,1,len)
        if(rand()<.86)rect(p,mid,x+d,fy-1,1,len*.48+1)
        if(rand()<.58&&d<0)rect(p,lit,x+d,fy-1,1,1+rand())
      }
    }
  }
  for(const [color,shadow,light] of [['#417574','#386677','#7fa983'],['#246064','#204e62','#5a9a70']]){
    for(let i=0;i<w/3;i++){
      const x=round(rand()*w)
      const y=round(base-4-abs(cx-x)*.24+sin(x*.083)*6)
      rect(p,shadow,x-5,y,11,base-y+8)
      fir(x,y,round(10+rand()*17),shadow,color,light)
    }
  }
  // Near rock ledges and old evergreens frame the character.
  for(const d of [-1,1]){
    for(let i=0;i<7;i++){
      const x=round(d<0?rand()*w*.21:w-rand()*w*.21)
      const y=base-3-round(rand()*h*.12)
      const n=round((1-min(x,w-x)/w*3)*h*(.26+rand()*.37))
      fir(x,y,n,'#152f40','#1a4743','#32745b')
    }
    for(let j=0;j<w*.24;j++){
      const x=d<0?j:w-j-1
      const y=base-round((w*.24-j)*.37+sin(j*.32)*2)
      rect(p,'#1d3c42',x,y,1,h-y)
      rect(p,'#48835a',x,y,1,6)
      rect(p,'#a4bd54',x,y-1,1,rand()*3+1)
    }
  }
  // Broken circular sandstone plinth.
  const radius=min(72,round(w*.36))
  oval(p,'#263843',cx,base+9,radius+4,15)
  oval(p,'#425762',cx,base+6,radius+4,15)
  oval(p,'#8e8d7a',cx,base+3,radius+4,15)
  oval(p,'#f8dda0',cx,base+1,radius+4,15)
  oval(p,'#c7b589',cx,base,radius,14)
  for(let i=0;i<260;i++){
    const a=rand()*PI*2,r=rand()*.96
    rect(p,rand()<.5?'#a8977b':'#dac796',cx+cos(a)*r*radius,base+sin(a)*r*13,1+rand()*3)
  }
  for(let i=0;i<20;i++){
    const a=i*PI/10,c=cos(a),s=sin(a)
    line(p,'#766b60',cx+c*radius*.7,base+s*9,cx+c*(radius+3),base+s*15)
    if(s>0)line(p,'#29353d',cx+c*(radius+3),base+s*15,cx+c*(radius+3),base+s*15+7)
    rect(p,'#fff8b6',cx+c*radius*.88,base+s*12,2,1)
  }
  oval(p,'#696761',cx,base,radius*.73,11)
  oval(p,'#ffdf84',cx,base,radius*.69,10)
  oval(p,'#b1aa91',cx,base,radius*.65,9)
  oval(p,'#37405599',cx,base,radius*.45,5)
  oval(p,'#1b243888',cx,base,radius*.31,3)
  // A carpet of sunlit grasses, small daisies and pink bellflowers.
  for(let y=base-10;y<h;y++)for(let i=0;i<w*.3;i++){
    const x=round(rand()*w)
    if(abs(cx-x)<radius+14-(y-base)*1.06)continue
    const n=round(1+rand()*6)
    line(p,'#254934',x,y,x+1,y-n,2)
    line(p,rand()<.5?'#7ea63e':'#437748',x,y-1,x-1,y-n)
    rect(p,'#cbd65f',x-1,y-n)
    if(rand()<.09){
      rect(p,rand()<.6?'#eb6681':'#fff5bb',x-1,y-n-2,3,2)
      rect(p,'#fffaa6',x,y-n-3)
    }
  }
  return p.canvas
}

const hairNames=['Chestnut','Raven','Copper','Honey','Silver','Amethyst']
const skinNames=['Warm','Fair','Golden','Bronze','Deep']
function swatches(key:string,label:string,colors:string[],names:string[]){
  return `<div class="cc-shades" role="group" aria-label="${label}"><span>${label}</span>
    <div>${colors.map((c,i)=>`<button type="button" data-choice="${key}" value="${i}" title="${names[i]}" aria-label="${names[i]}" style="--dye:${c}"></button>`).join('')}</div></div>`
}
function turns(dir:number,style=false){
  return `<button type="button" class="cc-turn" data-turn="${dir}" aria-label="${style?(dir<0?'Previous hairstyle':'Next hairstyle'):(dir<0?'Rotate left':'Rotate right')}"></button>`
}

export function mountCreation(modal:HTMLElement,initial:Character,onDone:(c:Character)=>void,gear?:Gear){
  const character={...initial}
  const form=document.createElement('form')
  form.className='creation frame'
  form.setAttribute('role','dialog')
  form.setAttribute('aria-modal','true')
  form.setAttribute('aria-labelledby','cc-title')
  form.innerHTML=`
    <div class="cc-land">
      <canvas aria-label="Hero preview"></canvas>
      <div class="cc-banner"><span class="wordmark">Wildlands</span></div>
      <button type="button" class="cc-account" data-do="account">${currentProfile()?"Account":"Sign in"}</button>
      ${turns(-1)}${turns(1)}
      <div class="cc-class" aria-live="polite"><strong></strong><p></p></div>
    </div>
    <div class="cc-fields">
      <h1 id="cc-title">Create your hero</h1>
      <label class="cc-name"><span></span><input aria-label="Hero name" placeholder="Hero name" maxlength="14" autocomplete="off" spellcheck="false"><i></i></label>
      <div class="cc-jobs" role="group" aria-label="Class">
        ${jobs.map((name,i)=>`<button type="button" data-choice="job" value="${i}">${name}</button>`).join('')}
      </div>
      <div class="cc-style" role="group" aria-label="Hairstyle">
        <span>Hairstyle</span>
        <div>${turns(-1,true)}<output></output>${turns(1,true)}</div>
      </div>
      ${swatches('hair','Hair color',HAIR_COLORS,hairNames)}
      ${swatches('skin','Skin tone',SKIN_COLORS,skinNames)}
      <button class="primary" data-do="create" type="submit">Begin adventure</button>
    </div>`
  modal.replaceChildren(form)
  const input=form.querySelector('input')!
  input.value=character.name
  input.onfocus=()=>input.select()
  const scene=form.querySelector('canvas')!,p=scene.getContext('2d')!
  const portrait=form.querySelector('.cc-name span')!
  const heading=form.querySelector('.cc-class strong')!
  const description=form.querySelector('.cc-class p')!
  const style=form.querySelector('output')!
  const choices=form.querySelectorAll<HTMLButtonElement>('[data-choice]')
  form.querySelectorAll('.cc-jobs button').forEach((el,i)=>el.prepend(gearIcon(i,0,2)))
  let direction=3,submitted=false
  let backdrop:HTMLCanvasElement
  function redraw(){
    if(!backdrop)return
    const t=performance.now()/1000
    const w=scene.width,h=scene.height
    p.drawImage(backdrop,0,0)
    // A few glints suspended in the updraft.
    for(let i=1;i<=16;i++){
      const x=round(w*(i*.617%1)+sin(i+t)*4)
      const y=round(h*(.16+((i*.413+t*.036)%1)*.52))
      p.globalAlpha=.5+.46*cos(t*2+i)
      rect(p,'#ffffbc',x,y,i%3?1:2)
      if(i%3===0)rect(p,'#ffffe2',x,y-1,1,3)
    }
    p.globalAlpha=1
    sprite(p,-1,round(w/2),round(h*.72),2,direction*PI/8,t,'idle',false,false,0,character,gear)
  }
  // Drag in display coordinates so this also works in rotated mobile mode.
  let start=0,initialAngle=0
  scene.style.touchAction='none'
  scene.style.cursor='grab'
  scene.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    scene.setPointerCapture(e.pointerId)
    start=localPoint(e).x
    initialAngle=direction
  }
  scene.onpointermove=e=>{
    if(!scene.hasPointerCapture(e.pointerId))return
    direction=(initialAngle-(localPoint(e).x-start)/16)%16
    redraw()
  }
  function fit(){
    const bounds=scene.getBoundingClientRect()
    if(!bounds.width||!bounds.height)return
    const ratio=bounds.width/bounds.height
    const h=ratio>1.2?188:ratio>.85?216:245
    const w=min(550,round(ratio*h))
    if(scene.width===w&&scene.height===h&&backdrop)return
    scene.width=w;scene.height=h;p.imageSmoothingEnabled=false
    backdrop=valley(w,h)
    redraw()
  }
  function refresh(){
    for(const button of choices){
      const key=button.dataset.choice as 'hair'|'skin'|'job'
      button.setAttribute('aria-pressed',String(+button.value===character[key]))
    }
    const name=jobs[character.job],text=roles[character.job]
    heading.textContent=name;description.textContent=text
    style.textContent=HAIR_STYLES[character.style]
    portrait.replaceChildren(drawHeroPortrait(character,gear))
    redraw()
  }
  form.onclick=e=>{
    const button=(e.target as HTMLElement).closest('button')
    if(button?.dataset.do==='account'){
      Object.assign(initial,character,{name:input.value})
      return // Bubble to the account handler on the modal.
    }
    e.stopPropagation()
    if(!button||button.type==='submit')return
    const key=button.dataset.choice as 'hair'|'skin'|'job'|undefined
    if(key==='job')character.job=+button.value as Character['job']
    else if(key)character[key]=+button.value
    else if(button.closest('.cc-land')){
      direction=(Math.round(direction)+Number(button.dataset.turn)+16)%16
      return redraw()
    }else character.style=(character.style+Number(button.dataset.turn)+HAIR_STYLES.length)%HAIR_STYLES.length
    refresh()
  }
  form.onkeydown=e=>{
    e.stopPropagation()
    if(e.target!==input&&['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault()
      direction=(Math.round(direction)+(e.key==='ArrowRight'?1:-1)+16)%16
      redraw()
    }
  }
  fit()
  refresh()
  const resize=new ResizeObserver(fit)
  resize.observe(scene)
  const timer=window.setInterval(()=>{
    if(!form.isConnected)return dispose()
    if(!document.hidden)redraw()
  },1000/24)
  function dispose(){
    window.clearInterval(timer)
    resize.disconnect()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    e.stopPropagation()
    if(submitted)return
    submitted=true
    dispose()
    character.name=input.value
    onDone(character)
  }
}
