import {H,W,mapHeight,mapWidth} from './bounds'
import {screenBox} from './display'
import {circles,lodges} from './outlands'
import {storefronts} from './town'
import {keepers} from './adventure'
import {signals} from './coastStory'
import {needed} from './quests'
import {hero,type Minimap} from './minimap'
import {icon} from './icons'
import {marketIcon} from './gearArt'
import type {Game} from './game'
import type {Point} from './world'
import './atlas.css'

const regions:[string,number,number][]=[
  ['Willowbrook',-215,-243],['Ashfall Reach',-1030,1325],['Crown Isles',650,2020],
  ['Sunspire Coast',1275,62],['Rimepine Heights',-104,-891],['Copperwood',-1500,-168],
  ['Bloomfen',620,142],['Cinder Pass',-1570,-724],['Starwatch Head',1280,-671],
  ['Starfall Ridge',-78,-614],['Foxglove Orchards',-1460,652],['Reedwater',-165,788],
  ['Heron Downs',1280,662],['Iris Fields',630,1128],['Ember Strait',560,1530],['Amberwood',-850,-374]
]

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi))
const maxZoom=8
const defaultView=()=>({zoom:1,left:0,top:0,wild:false,survey:true})
// Keep the camera and filters when changing mounts or rotating the phone.
const views=new WeakMap<Minimap,ReturnType<typeof defaultView>>()
const unit=(p:Point)=>({x:(p.x+W)/mapWidth,y:(p.y+H)/mapHeight})
const delta=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const shortNames:Record<string,string>={shop:'Market',magic:'Magic',starGate:'Star Gate',inn:'Inn',guild:'Guild',journal:'Library'}
const shops=storefronts.map(place=>({place,art:place.icon==='market'?marketIcon():icon(place.icon)}))

export function mountAtlas(root:HTMLElement,mini:Minimap,g:Game){
  const panel=root.parentElement!,legend=panel.querySelector<HTMLElement>('.legend')!
  panel.classList.add('atlasPanel')
  const view=views.get(mini)??defaultView()
  views.set(mini,view)
  const target=g.starter?undefined:g.questTarget
  const chart=mini.terrain()
  const map=document.createElement('canvas')
  map.tabIndex=0
  map.style.aspectRatio=mapWidth+' / '+mapHeight
  map.setAttribute('aria-label','World map. Scroll or pinch to zoom, drag to pan, tap to travel.')
  root.append(map)
  const controls=document.createElement('div')
  controls.className='mapControls'
  controls.innerHTML=`
    <div class="mapZoom">
      <button data-map="out" aria-label="Zoom out">−</button>
      <button data-map="fit" title="Show the whole world" aria-label="Fit whole map"><output></output> Fit</button>
      <button data-map="in" aria-label="Zoom in">+</button>
    </div>
    <div class="mapLinks">
      <button data-map="locate"><i></i>You</button>
      <button data-map="quest" ${target?'':'disabled'}><i></i>Quest</button>
      <button data-map="town"><i></i>Town</button>
      <button data-map="wild" aria-pressed="${view.wild}"><i></i>Wild packs</button>
      <button data-map="survey" aria-pressed="${view.survey}"><i>✦</i>Compasses · ${g.surveyCount}/${circles.length}</button>
    </div>
    <div class="mapHint">${g.starter?'Drag to pan':'Drag to pan · Tap to travel'}</div>`
  legend.prepend(controls)
  const button=(name:string)=>controls.querySelector<HTMLButtonElement>('[data-map="'+name+'"]')!
  const output=controls.querySelector('output')!
  const p=map.getContext('2d',{alpha:false})!
  // Draw only the visible rectangle of the shared terrain. Markers stay the
  // same physical size at every zoom, including on high-density phones.
  const w=Math.max(1,map.clientWidth),h=w*mapHeight/mapWidth
  const density=Math.min(2.5,Math.max(1.5,devicePixelRatio))
  map.width=Math.round(w*density)
  map.height=Math.round(h*density)
  p.setTransform(map.width/w,0,0,map.height/h,0,0)
  const project=(point:Point)=>{
    const a=unit(point)
    return {x:(a.x-view.left)*w*view.zoom,y:(a.y-view.top)*h*view.zoom}
  }
  const inView=({x,y}:Point,r=10)=>x>=-r&&x<=w+r&&y>=-r&&y<=h+r
  const pin=(a:Point,r:number,c:string,stroke='#182536')=>{
    p.beginPath()
    p.arc(a.x,a.y,r,0,2*Math.PI)
    p.fillStyle=c;p.fill()
    p.strokeStyle=stroke;p.lineWidth=1.6;p.stroke()
  }
  const occupied:{x:number,y:number,rx:number,ry:number}[]=[]
  const block=(a:Point,r:number)=>occupied.push({...a,rx:r,ry:r})
  const compact=w<580
  function label(name:string,a:Point,offset=0,color='#fff9dc'){
    if(!inView(a,0))return
    const size=offset?(compact?11:14):compact?12:Math.min(20,Math.round(w*.023))
    p.font=offset?'700 '+size+'px "Nunito Sans", sans-serif':'600 '+size+'px "Crimson Pro", serif'
    const rx=p.measureText(name).width/2+4,ry=size*.61+1
    const x=clamp(a.x,rx+2,w-rx-2)
    for(const dy of offset?[-offset,offset]:[0,-size*1.35,size*1.35]){
      const y=a.y+dy
      if(y<ry||y>h-ry||occupied.some(b=>Math.abs(x-b.x)<b.rx+rx&&Math.abs(y-b.y)<b.ry+ry))continue
      occupied.push({x,y,rx,ry})
      p.strokeStyle='#112334f5';p.fillStyle=color;p.lineWidth=offset?3.5:4
      p.strokeText(name,x,y);p.fillText(name,x,y)
      break
    }
  }
  // Raster changes are restricted to the open map and coalesced during drags.
  let frame=0
  function draw(){
    frame=0
    const {zoom,left,top}=view
    output.textContent=Number(zoom.toFixed(1))+'×'
    button('out').disabled=zoom<=1
    button('in').disabled=zoom>=maxZoom
    map.style.cursor=zoom>1?'grab':'crosshair'
    p.imageSmoothingEnabled=zoom*w<chart.width
    p.imageSmoothingQuality='medium'
    p.drawImage(chart,chart.width*left,chart.height*top,chart.width/zoom,chart.height/zoom,0,0,w,h)
    p.fillStyle='#1328382b';p.fillRect(0,0,w,h)
    p.textAlign='center';p.textBaseline='middle';p.lineJoin='round'
    occupied.length=0
    const here=project(g.hero)
    block(here,11)
    if(view.survey)for(const [i,[x,y]] of circles.entries()){
      const a=project({x,y})
      if(!inView(a))continue
      const found=g.save.survey&(1<<i)
      const tone=found?'#74ffcf':'#ffedb9'
      const r=compact?5:7
      pin(a,r,'#172c3c',tone)
      p.fillStyle=tone
      p.beginPath()
      for(let j=0;j<8;j++){
        const d=j%2?r*.35:r
        p.lineTo(a.x+Math.sin(j*Math.PI/4)*d,a.y+Math.cos(j*Math.PI/4)*d)
      }
      p.closePath();p.fill()
      block(a,r)
    }
    const quests:Point[]=[],seen=new Set<number>()
    if(target&&inView(project(target))){
      quests.push(project(target));seen.add(target.group)
    }
    for(const wild of g.wild){
      if(seen.has(wild.group))continue
      const a=project(wild)
      if(!inView(a))continue
      if(!g.starter&&needed(g.save.quests,wild.group)){
        quests.push(a);seen.add(wild.group)
      }else if(view.wild&&!wild.away){
        const r=compact&&zoom<2?2.5:3.5
        pin(a,r+1,'#ffecb6','#501929');pin(a,r,'#f33435','#ae2429')
        seen.add(wild.group)
      }
    }
    if(zoom>=1.8){
      for(const [i,place] of [...keepers,...signals,...lodges].entries()){
        const a=project(place)
        if(!inView(a))continue
        const keeper=i<keepers.length,signal=!keeper&&i<keepers.length+signals.length
        const found=keeper?g.save.adventure.clears&1<<i:signal&&g.save.lights&1<<(i-keepers.length)
        pin(a,7,found?'#347858':keeper?'#075460':signal?'#a24938':'#4a3650','#ffedb1')
        p.fillStyle='#fff5d5';p.font='700 11px "Nunito Sans", sans-serif'
        p.fillText(found?'✓':keeper?'!':signal?'◆':'☾',a.x,a.y+.5)
        block(a,8)
        if(zoom>2.65)label(place.name,a,keeper?-18:18)
      }
    }
    const showShops=zoom>=3
    if(showShops){
      const size=compact?16:21
      for(const {place:shop,art} of shops){
        const a=project(shop)
        if(!inView(a))continue
        pin(a,size*.61,'#132432',shop.color);block(a,size*.65)
        p.drawImage(art,a.x-size/2,a.y-size/2,size,size)
      }
      for(const {place} of shops){
        const name=w*zoom<1880?shortNames[place.panel]??place.name:place.name
        label(name,project(place),size*.65+11,'#ffecbf')
      }
    }
    for(const a of quests){
      p.save();p.translate(a.x,a.y);p.rotate(Math.PI/4)
      for(const [r,c] of [[8,'#492d20'],[6.5,'#ffda4e'],[4,'#604120'],[2.7,'#fff6b0']] as const){
        p.fillStyle=c;p.fillRect(-r,-r,r*2,r*2)
      }
      p.restore();block(a,11)
    }
    for(const v of g.visitors.values()){
      const a=project({x:v.tx,y:v.ty})
      if(!inView(a))continue
      pin(a,7,'#064e50','#65ffe2');block(a,8)
      label(v.character.name,a,20,'#9bffec')
    }
    for(const [name,x,y] of regions)label(name,project({x,y}))
    if(inView(here)){
      pin(here,11,'#145fc89c','#99e7ff')
      hero(p,here.x,here.y,g.hero.angle,false)
    }
  }
  function focus(zoom:number,center:Point,anchor={x:.5,y:.5}){
    view.zoom=clamp(zoom,1,maxZoom)
    view.left=clamp(center.x-anchor.x/view.zoom,0,1-1/view.zoom)
    view.top=clamp(center.y-anchor.y/view.zoom,0,1-1/view.zoom)
    if(!frame)frame=requestAnimationFrame(draw)
  }
  const worldAt=({x,y}:Point)=>({x:view.left+x/view.zoom,y:view.top+y/view.zoom})
  function step(direction:number){
    const center=view.zoom===1?unit(g.hero):worldAt({x:.5,y:.5})
    focus(view.zoom*(direction>0?1.6:1/1.6),center)
  }
  button('out').onclick=()=>step(-1)
  button('in').onclick=()=>step(1)
  button('fit').onclick=()=>focus(1,{x:.5,y:.5})
  button('locate').onclick=()=>focus(Math.max(3,view.zoom),unit(g.hero))
  button('town').onclick=()=>focus(5,unit({x:-175,y:0}))
  if(target)button('quest').onclick=()=>focus(3.5,unit(target))
  for(const name of ['survey','wild'] as const)button(name).onclick=()=>{
    view[name]=!view[name]
    button(name).setAttribute('aria-pressed',String(view[name]))
    draw()
  }
  function pointer(e:MouseEvent){
    const r=map.getBoundingClientRect()
    const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
    return screenBox.turned?{x:v,y:1-u}:{x:u,y:v}
  }
  map.onwheel=e=>{
    e.preventDefault()
    const a=pointer(e)
    focus(view.zoom*Math.exp(clamp(-e.deltaY*(e.deltaMode ? .04 : .002),-.6,.6)),worldAt(a),a)
  }
  map.onkeydown=e=>{
    if(e.key==='+'||e.key==='=')step(1)
    else if(e.key==='-')step(-1)
    else if(e.key==='0')button('fit').click()
    else return
    e.preventDefault()
  }
  const points=new Map<number,Point>()
  let moved=false,anchor={x:0,y:0},initial=anchor,startZoom=1,span=1
  const midpoint=()=>{
    const [a,b]=points.values()
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:a
  }
  const distance=()=>{
    const [a,b]=points.values()
    return b?Math.max(.001,Math.hypot(a.x-b.x,(a.y-b.y)*h/w)):1
  }
  function begin(){
    initial=midpoint();anchor=worldAt(initial);startZoom=view.zoom;span=distance()
  }
  map.onpointerdown=e=>{
    if(e.button!==0)return
    moved=points.size>0
    map.setPointerCapture(e.pointerId)
    points.set(e.pointerId,pointer(e));begin()
  }
  map.onpointermove=e=>{
    if(!points.has(e.pointerId))return
    points.set(e.pointerId,pointer(e))
    const at=midpoint()
    if(!moved&&delta(at,initial)*w<6)return
    moved=true
    focus(startZoom*distance()/span,anchor,at)
  }
  map.onpointerup=map.onpointercancel=map.onlostpointercapture=e=>{
    if(points.delete(e.pointerId)&&points.size)begin()
  }
  map.onclick=e=>{
    if(moved||g.starter||g.fight)return
    const a=pointer(e),pos=worldAt(a)
    const tap={x:a.x*w,y:a.y*h}
    if(target&&view.zoom>1.8&&delta(project(target),tap)<12)return g.trackQuest()
    if(view.zoom>=3){
      let shop,nearest=17
      for(const s of storefronts){
        const d=delta(project(s),tap)
        if(d<nearest){shop=s;nearest=d}
      }
      if(shop)return g.travel(shop,shop.name)
    }
    g.paneTo()
    g.go({x:pos.x*mapWidth-W,y:pos.y*mapHeight-H})
  }
  draw()
}
