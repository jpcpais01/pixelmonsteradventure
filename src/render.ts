import type {Visitor} from './visitors'
import {starGate} from './town'
import {firmament,gatePitch,smooth,starlight,portal,rebirth} from './celestial'
import {drawPet} from './pets'
import {ridingRank} from './mounts'
import {drawAura} from './auras'
import {volcanicAir} from './southernFX'
import {fountainWater} from './fountain'
import {keepers,townGate,ringCenter} from './adventure'
import {arenaGate,questMark,paintRing} from './ringArt'
import {Rift,dropTime,falling,overture} from './rift'
import {BattleView} from './battleView'
import {keeperScale,keeperCycle} from './runner'
import {circles} from './outlands'
import {needed} from './quests'
import {paintFlight,flightAltitude} from './ride'
import {measureDisplay,screenBox} from './display'
import {coastalAir} from './coastFX'
import {drawSails} from './sunspire'
import {daylight,sun,beacons,paintCastShadows} from './lighting'
import type {Gear} from './gear'
import {ambience} from './nature'
import {heroPortrait,appearanceKey} from './characterArt'
import type {Character} from './progression'
import {starterPortrait} from './starterPortraits'
import {wildPortrait} from './wildPortraits'
import {Scene} from './scene'
import {Lens,floor,cs,sn,spans,fieldPitch} from './depth'
import {deck} from './props'
import {bridgeFront} from './structures'
import type {Quad} from './mesh'
import type {Prop} from './world'
import {impact} from './impact'
import {projectile} from './attacks'
import {Game,starters,type Effect} from './game'
import {H,W,E,south,river,width,road,dist,type Point} from './world'
import {flatSprite,strideLength} from './sprites'
import {actorCast} from './actors/cast'
import {moves,spellInfo} from './keeper'
import {bossAura} from './bossArt'
import {pathOf,evolved,keeperBolt,species,moveTimings,type Fighter} from './combat'
import {canvas,rect,round,oval,line,glow,sin,cos,type Ctx} from './pixels'
import {icon} from './icons'
const hovering=(id:number)=>id===3||id===4||id===8||id===10||id===12||id===16||id===17||id===19||id===20
const colors=['#ff7044','#a4f451','#39cfff','#ffda65','#d473ff','#6bead9','#ffd739','#70dbe6','#ccaffe','#f5b054','#ff92ba','#ff642f','#ffb734','#4ef3da','#8fd9ff','#f7aa39','#ff9637','#cc98fa','#9be74d','#ffdd8a','#ffe74b','#69e6f4']
const portraitCache=new Map<number,HTMLCanvasElement>()
export const portrait=(id:number,evo=false,character?:Character,gear?:Gear)=>{
  const key=id===-1&&character?-1-appearanceKey(character,gear):id+Number(evo)*species.length
  let img=portraitCache.get(key)
  if(!img){
    img=id===-1?heroPortrait(character,gear):id<3?starterPortrait(id,evo):wildPortrait(id,evo)
    if(portraitCache.size>=48)portraitCache.delete(portraitCache.keys().next().value!)
    portraitCache.set(key,img)
  }
  // Each visible control owns its canvas, even when showing the same face.
  const p=canvas(img.width,img.height)
  p.drawImage(img,0,0)
  return p.canvas
}
function sparkle(p:Ctx,x:number,y:number,n:number,c='#fffec0'){
  rect(p,c,x-n,y,n*2+1);rect(p,c,x,y-n,1,n*2+1)
  rect(p,'#fffff8',x,y)
}
function pointer(p:Ctx,x:number,y:number){
  for(let i=0;i<8;i++){
    let w=7-i
    rect(p,'#4a2631',x-w-1,y+i,2*w+3,2)
    if(i>0){rect(p,'#ffb620',x-w,y+i,2*w+1)
    rect(p,'#fff09a',x-w,y+i,w+1)}
  }
}
function ring(p:Ctx,x:number,y:number,r:number,c:string,gap=0){
  for(let i=0;i<r*6;i++){
    if(gap&&i%gap<3)continue
    rect(p,c,x+cos(i/r*1.05)*r,y+sin(i/r*1.05)*r*.38)
  }
}
export class Renderer{
  view=document.querySelector<HTMLCanvasElement>('#world')!
  p=this.view.getContext('2d')!
  x=0;y=0;w=0;h=0;scale=2
  width=0;height=0
  private groundWidth=0
  private groundHeight=0
  coin=icon('coin');potion=icon('potion')
  scene?:Scene
  blockers:{x:number,y:number,w:number,h:number}[]=[]
  lens=new Lens()
  private gait=new WeakMap<Point,{x:number,y:number,distance:number,cycles:number,angle:number,bank:number}>()
  private center={x:0,y:0}
  private aim={x:0,y:0,z:0}
  private reduced=matchMedia('(prefers-reduced-motion: reduce)')
  private battleView=new BattleView()
  // World props are static. Sample their terrain heights once and retain
  // north-to-south order for early rejection during camera movement.
  private scenery:{prop:Prop,z:number}[]=[]
  private terrainHeight=new WeakMap<Point,number>()
  private labelOffsets=new WeakMap<Effect,Point>()
  private occlusion=new WeakMap<Point,number>()
  rail:Parameters<Quad>[1][]=[]
  private lights:ReturnType<typeof beacons>
  private rifts=new Map<Fighter,Rift>()
  private shade=new WeakMap<Point,number>()
  constructor(public game:Game){
    this.lights=beacons(game.world)
    this.scenery=game.world.blockers.map(prop=>{
      const z=floor(prop.x,prop.y)
      this.terrainHeight.set(prop,z)
      return {prop,z}
    })
    try{
      this.scene=new Scene(game.world)
      bridgeFront((_,points)=>this.rail.push(points))
      game.perspective=true
      this.scene.surface.addEventListener('webglcontextlost',event=>{
        event.preventDefault()
        this.fallback()
        this.resize()
        game.render()
        this.paint(0)
      })
    }catch(error){console.warn(error);this.fallback()}
    this.resize()
  }
  fallback(){
    this.scene?.surface.remove()
    this.scene=undefined;this.game.perspective=false
    paintCastShadows(this.game.world)
    for(const a of spans)deck(this.game.world.p,a.x-85,a.y)
  }
  close=false
  private battleWidth=0
  private battleHeight=0
  private inRing=false
  private framing=0
  private opening=0
  private spread=0
  private viewBattle:Game['fight']=null
  private battleAnchor={x:0,y:0}
  private get battleMix(){return this.framing*this.framing*(3-2*this.framing)}
  private wideBuffer=false
  get closeView(){return this.game.save.close&&!this.game.starter}
  resize(){
    this.close=this.closeView
    measureDisplay()
    const w=screenBox.width,h=screenBox.height
    const base=Math.max(w/960,h/620,Math.min(w/267,h/336,Math.max(1.45,w/686,h/461)))
    const field=base*(this.close?1.46:.925),battle=Math.min(base*1.21,w/396,h/314)
    this.groundWidth=round(w/field);this.groundHeight=round(h/field)
    this.battleWidth=round(w/battle);this.battleHeight=round(h/battle)
    this.buffers(!!this.game.fight)
    this.camera(1)
  }
  private buffers(wide:boolean){
    this.wideBuffer=wide
    const w=screenBox.width,h=screenBox.height
    // Use the display pixel grid at rest, including high DPI. Keep dynamic
    // actor compositing bounded on large displays; static scenery is cached.
    const dpr=Math.min(devicePixelRatio,3840/w,3840/h,Math.sqrt(8294400/(w*h)))
    this.width=round(w*dpr);this.height=round(h*dpr)
    const width=Math.max(this.width,2*(wide?this.battleWidth:this.groundWidth))
    const height=Math.max(this.height,2*(wide?this.battleHeight:this.groundHeight))
    if(this.view.width!==width)this.view.width=width
    if(this.view.height!==height)this.view.height=height
    this.p.imageSmoothingEnabled=false
  }
  camera(dt:number){
    const g=this.game
    if(this.inRing!==!!g.trial){
      this.inRing=!!g.trial
      this.framing=this.inRing?1:0
      dt=1
    }
    const flight=g.flight?.sample()
    // Ease focus and zoom together without resetting the follow camera.
    // The first battle frame uses the exact field projection, even in close view.
    if(g.fight)this.framing=Math.min(1,this.framing+Math.min(dt,g.time-g.battleStart)/.92)
    else this.framing=Math.max(0,this.framing-dt/.68)
    const wide=!!g.fight||this.framing>0
    if(wide!==this.wideBuffer)this.buffers(wide)
    const mix=this.battleMix
    const count=g.fight?.fighters.length??0
    if(g.fight&&g.fight!==this.viewBattle){
      this.opening=count>6?14:count>3?12:10
      this.spread=0
      this.battleAnchor={x:g.hero.x,y:g.hero.y}
    }
    this.viewBattle=g.fight
    if(g.trial?.kind==='bond'){
      // Anchor the entire celestial deck in view. Tight tracking on the
      // last survivor would leave the guardian's transformation offscreen.
      this.lens.pitch(gatePitch-(g.save.low||this.reduced.matches?0:11*(1-smooth((g.time-g.battleStart)/1.65))))
      // Reserve space above the far rim for the guardian's crown and bar.
      this.h=Math.max(420,this.battleHeight)
      this.w=this.battleWidth*(this.h/this.battleHeight)
      this.scale=screenBox.width/this.w
      this.x=ringCenter.x-this.w/2;this.y=ringCenter.y-this.h/2-17
      this.lens.focus(ringCenter.x,ringCenter.y,this.w,this.h+34)
      this.lens.cz=0
      return
    }
    this.lens.pitch(fieldPitch+mix*this.opening)
    // Keep the plaza's wide view across the whole map. Only battle and
    // flight ease out of the exploration framing.
    const pullback=!g.starter&&!this.close?(1-mix)*(1-(flight?.height??0)):0
    const zoom=(1+mix*this.spread)*(this.scene?1:1+(flight?.height??0)*(this.reduced.matches?.13:.24))
    this.w=(this.groundWidth*(1+.2*pullback)+(this.battleWidth-this.groundWidth)*mix)*zoom
    this.h=(this.groundHeight*(1+.2*pullback)+(this.battleHeight-this.groundHeight)*mix)*zoom
    this.scale=screenBox.width/this.w
    let x=g.hero.x,y=g.hero.y+(g.starter?(screenBox.height<680?18:4):-7)
    const fieldX=x,fieldY=y
    const headroom=33*pullback
    y-=headroom
    if(g.fight){
      // Frame the action in camera axes. Compensate for slopes and allow
      // the keeper to step out to a flank without dragging the entire shot.
      const c=this.scene?cs:1,s=this.scene?sn:0
      const cot=this.scene?this.lens.pitchCos/this.lens.pitchSin:0
      const z=floor(x,y)
      let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
      for(const fighter of g.fight.fighters){
        if(!fighter.mon.hp)continue
        const a=g.fight.position(fighter),u=a.x*c-a.y*s
        const v=a.x*s+a.y*c+(z-floor(a.x,a.y))*cot
        left=Math.min(left,u);right=Math.max(right,u)
        top=Math.min(top,v);bottom=Math.max(bottom,v)
      }
      if(left<=right){
        const u=(left+right)/2,v=(top+bottom)/2
        const keep=(d:number,margin:number)=>Math.sign(d)*Math.max(0,Math.abs(d)-margin)
        const height=this.scene?this.lens.pitchSin:1
        const du=keep(x*c-y*s-u,this.battleWidth*.32)
        const dv=keep(x*s+y*c-v,this.battleHeight*.31/height)
        // Ease outward when a skirmish spreads. Hold that framing through
        // knockouts so a retreat or a dash never causes zoom pumping.
        const spanX=right-left+Math.abs(du),spanY=(bottom-top+Math.abs(dv))*height
        const fit=Math.min(.62,Math.max((spanX+96)/(this.battleWidth*.77),
          (spanY+128)/(this.battleHeight*.84))-1)
        this.spread+=Math.max(0,fit-this.spread)*(1-Math.exp(-dt*3))
        const ax=(u+du*.5)*c+(v+dv*.5)*s,ay=(v+dv*.5)*c-(u+du*.5)*s
        const damp=1-Math.exp(-dt*5.5)
        const anchor=this.battleAnchor
        anchor.x+=(ax-anchor.x)*(1-mix+mix*damp)
        anchor.y+=(ay-anchor.y)*(1-mix+mix*damp)
      }
    }
    if(mix&&g.pane!=='lose'){
      x+=(this.battleAnchor.x-x)*mix;y+=(this.battleAnchor.y-y)*mix
    }
    if(this.scene){
      const offset=g.starter?(screenBox.height<680?19:2):11-33*mix
      x+=sn*offset;y+=cs*offset
    }
    if(!this.close&&(!g.fight||mix<1)&&(fieldX>850||fieldY>1200)){
      // Look up as the tower or the mill comes into view. Keep the keeper
      // clear of the lower HUD, even on a short landscape display.
      const rise=(u:number,v:number,range:number)=>{
        const t=Math.max(0,1-Math.hypot(fieldX-u,fieldY-v)/range)
        return t*t*(3-2*t)
      }
      const lift=(g.fight?1-mix:1)*(1-(flight?.height??0))*(Math.min(195,this.h*.418)*rise(1540,-52,315)+Math.min(96,this.h*.19)*rise(1190,294,214))
      const peak=fieldY<1200?0:Math.min(this.h*.205,92)*Math.max(rise(-1160,1635,346),rise(534,1873,346),rise(1420,1911,346))*(1-mix)*(1-(flight?.height??0))
      // Landmark framing already includes the space above the keeper.
      const extra=Math.max(0,lift+peak-headroom)
      y-=extra
      if(this.scene)x-=extra*sn
    }
    if(dt===0)return
    if(flight){
      const look=(flight.land?.54:1)*flight.speed*(this.reduced.matches?40:Math.min(89,this.w*.14))
      x+=look*cos(flight.angle)
      y+=look*sin(flight.angle)
    }
    // Give the squad room near the boundary. The 3D terrain continues
    // beyond the playable area, the canvas fallback ends at the map edge.
    const insetX=this.w/2-(this.scene?mix*Math.max(0,this.w/2-150):0)
    const insetY=this.h/2-(this.scene?mix*Math.max(0,this.h/2-118):0)
    const coastInset=this.scene?Math.min(180,insetX):insetX
    const free=this.scene&&flight?1-flight.height:1
    let tx=Math.max(insetX*free-W,Math.min(E-coastInset*free,x))
    let ty=Math.max(insetY*free-H,Math.min(south-insetY*free,y))
    let tz=floor(g.hero.x,g.hero.y)
    if(flight&&g.flight){
      // Move the eye up and back along the lens axis. Both render layers
      // retain their native backing buffers throughout the camera move.
      const lift=flightAltitude(g.flight,flight)-tz+flight.mount*29
      if(this.scene){
        const pull=(this.reduced.matches?115:this.close?282:188)*flight.height
        tx+=sn*(pull-lift*.5);ty+=cs*(pull-lift*.5)
        tz+=pull+lift*.5
      }else ty=Math.max(-H,ty-flight.height*94-flight.mount*21)
    }
    // Integrate an exponentially damped camera over a linearly moving
    // target. A steady walk produces the same follow distance at any Hz.
    const blend=dt>=1?1:1-Math.exp(-dt*11)
    const correction=dt>=1?0:1-blend/(dt*11)-blend
    // Dampen the world-space center. Damping the top-left corner instead
    // would pull the entire world diagonally during changes in magnification.
    this.center.x+=(tx-this.center.x)*blend+(tx-this.aim.x)*correction
    this.center.y+=(ty-this.center.y)*blend+(ty-this.aim.y)*correction
    this.x=this.center.x-this.w/2;this.y=this.center.y-this.h/2
    if(!this.scene){
      this.x=Math.max(-W,Math.min(E-this.w,this.x))
      this.y=Math.max(-H,Math.min(south-this.h,this.y))
    }
    if(this.scene){
      // A forward-looking camera can be over water while the hero is on a bridge.
      const z=this.lens.cz
      this.lens.focus(this.x+this.w/2,this.y+this.h/2,this.w,this.h)
      this.lens.cz=z+(tz-z)*blend+(tz-this.aim.z)*correction
    }
    this.aim.x=tx;this.aim.y=ty;this.aim.z=tz
  }
  at(point:Point){
    if(this.game.fight&&'side' in point)point=this.game.fight.position(point as Fighter)
    if(!this.scene)return {x:point.x,y:point.y,scale:1}
    const q=this.lens.project(point.x,point.y,this.game.trial?.kind==='bond'?0:undefined)
    return {x:q.x+this.x,y:q.y+this.y,scale:q.scale}
  }
  startAt(i:number){
    const a=starters[i]
    if(!this.scene)return {...a,scale:1}
    const origin=this.at(this.game.hero)
    origin.y+=this.h>440?12:3
    return {x:origin.x+a.x,y:origin.y+a.y,scale:1}
  }
  screen(at:Point){
    const i=starters.indexOf(at as typeof starters[number])
    at=i>=0?this.startAt(i):this.at(at)
    return {x:(at.x-this.x)*this.scale,y:(at.y-this.y)*screenBox.height/this.h}}
  fighterAt(x:number,y:number){
    const fighter=this.battleView.pick(this.x+x/this.scale,this.y+y*this.h/screenBox.height)
    return fighter?this.game.fight?.fighters.indexOf(fighter)??-1:-1
  }
  world(x:number,y:number){
    if(this.scene)return this.lens.unproject(x/this.scale,y*this.h/screenBox.height)
    return {x:this.x+x/this.scale,y:this.y+y*this.h/screenBox.height}}
  paint(dt:number){
    const g=this.game,p=this.p,t=g.time
    if(this.close!==this.closeView)this.resize()
    this.camera(g.pane==='lose'?1:dt)
    const sky=g.trial?.kind==='bond',change=sky&&g.fight?.result==='win'?g.endIn:0
    const {night:dark,amber}=sky?{night:.16,amber:0}:daylight(g.save.time)
    const low=g.save.low||this.reduced.matches
    const ride=g.flight?.sample()
    const shake=low?0:g.shake*(g.fight?3:10)
    if(this.scene&&!sky&&dt>0&&shake){
      // Move the entire view together, including the terrain and shadows.
      this.lens.cx+=shake*sin(t*70)
      this.lens.cy+=shake*cos(t*90)
    }
    const fieldAlpha=1-this.battleMix
    const crowded=(g.fight?.fighters.length??0)>3
    this.battleView.layout(g,f=>this.at(f),dt,this.y)
    const x=this.x,y=this.y
    const px=this.view.width/this.w,py=this.view.height/this.h
    p.setTransform(this.view.width/this.w,0,0,this.view.height/this.h,0,0);p.clearRect(0,0,this.w,this.h)
    this.blockers.length=0
    if(this.scene&&!sky){
      const fade=new Set<Prop>()
      const visibleWild=g.starter||!fieldAlpha?[]:g.wild.filter(w=>!w.away&&(!g.fight||!g.group.includes(w))&&dist(w,g.hero)<685)
      const nearbyWild=visibleWild.filter(w=>dist(w,g.hero)<128)
      const members=ride&&ride.height>.28?[]:[g.hero,...(g.fight?.fighters.filter(f=>f.mon.hp)??(g.starter?[]:[g.pet]))].map(a=>this.at(a))
      const teamCount=members.length
      if(!g.fight&&teamCount)for(const w of nearbyWild)members.push(this.at(w))
      // Include the gaps crossed by projectiles and the space above
      // shoulders. A little lead time lets crowns fade before a rush.
      if(g.fight){
        const n=members.length
        for(let i=1;i<n;i++)for(let j=i+1;j<n;j++){
          const a=members[i],b=members[j]
          if(dist(a,b)<68)continue
          members.push({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,scale:(a.scale+b.scale)*.5})
        }
      }
      for(const {prop:a,z} of this.scenery){
        if(a.y>g.hero.y+820)break
        if(a.y<g.hero.y-820||Math.abs(a.x-g.hero.x)>800)continue
        const base=this.lens.project(a.x,a.y,z)
        if(base.scale<=0||base.x< -a.w*base.scale-96||base.x>this.w+a.w*base.scale+96||
          base.y< -100||base.y>this.h+a.h*base.scale+100)continue
        base.x+=this.x;base.y+=this.y
        const pad=this.battleMix*base.scale
        // Compare projected body bounds, including the companion's head.
        // Look a stride ahead so crossing a branch does not hide a runner.
        const tree=a.kind==='tree'||a.kind==='cherry'
        if(members.some((m,i)=>{
          const margin=tree&&i<teamCount?26*m.scale:0
          return m.y<base.y-2+pad*48+margin&&m.y>base.y-a.h*base.scale-15-pad*24-margin&&
            Math.abs(m.x-base.x)<a.w*base.scale*.48+pad*30+margin
        }))fade.add(a)
        else this.blockers.push({x:base.x,y:base.y,w:a.w*.46*base.scale,h:a.h*base.scale})
      }
      const actors:(Point & {shock?:number})[]=[g.hero]
      if(!ride&&!g.fight&&!g.starter)for(const v of g.visitors.values()){
        if(v.status===2||Math.abs(v.x-g.hero.x)>750||Math.abs(v.y-g.hero.y)>750)continue
        actors.push(v)
        if(!v.status)actors.push(v.pet)
      }
      if(ride){
        const shock=ride.time<ride.remaining?ride.time+.06:.12-ride.remaining
        if(ride.height>.15)actors.length=0
        if(!low&&shock>0&&shock<.42)actors.push({x:g.hero.x,y:g.hero.y,shock:shock/.42})
        actors.push(...visibleWild)
      }else if(g.fight){
        actors.push(...visibleWild)
        for(const fighter of g.fight.fighters){
          if(!fighter.mon.hp)continue
          if(fighter.landAt){
            const age=t-g.battleStart-fighter.landAt
            if(age<0)continue
            if(!low&&age<.34)actors.push({x:fighter.x,y:fighter.y,shock:age/.34})
          }
          actors.push(fighter)
        }
        if(!low)for(const e of g.effects){
          if(e.kind==='damage'&&e.age<.26&&(e.move||e.id===keeperBolt||e.special))
            actors.push({...e.target,shock:e.age/.26})
        }
      }else if(!g.starter){
        const pet={x:g.pet.x,y:g.pet.y,mon:g.party[0]}
        actors.push(pet,...visibleWild)
      }
      const width=this.wideBuffer?this.battleWidth:this.groundWidth
      const height=this.wideBuffer?this.battleHeight:this.groundHeight
      this.scene.draw(this.lens,fade,g.save.low?width:this.width,g.save.low?height:this.height,
        t,g.save.low,actors,dark,amber,ride&&ride.height>.15?null:g.hero)
    }
    if(this.scene)p.translate(-x,-y)
    else p.translate(-x+shake*sin(t*70),-y+shake*cos(t*90))
    const spirit=change?g.fight!.fighters.find(f=>f.celestial):undefined
    const focus=spirit?this.at(spirit):undefined
    if(focus&&!low){
      // Push in around the victor's new companion, keeping the edges
      // covered even when the fight ended against the rim.
      const k=smooth(change/1.35),zoom=1+k*.72
      const axis=(d:number,span:number)=>Math.sign(d)*Math.min(Math.abs(d)*zoom*k,(zoom-1)*span*.5)
      const u=x+this.w/2,v=y+this.h/2
      p.translate(u+axis(u-focus.x,this.w),v+axis(v-focus.y+24,this.h))
      p.scale(zoom,zoom);p.translate(-u,-v)
    }
    if(sky){
      if(this.scene){
        this.scene.drawStage(this.lens,low?this.battleWidth:this.width,low?this.battleHeight:this.height)
        if(focus&&!low)p.drawImage(this.scene.surface,x,y,this.w,this.h)
      }
      firmament(p,x,y,this.w,this.h,low?0:t,!this.scene)
    }
    else if(!this.scene)p.drawImage(g.world.p.canvas,-W,-H)
    if(x+this.w>830)coastalAir(p,g,this.scene?this.lens:undefined,x,y,t,dark,low)
    if(this.battleMix&&this.scene&&!sky){
      // A restrained falloff behind the cast keeps the forest visible.
      const r=this.w*.57
      const shade=p.createRadialGradient(x+this.w*.5,y+this.h*.5,r*.22,x+this.w*.5,y+this.h*.5,r)
      shade.addColorStop(0,'#10173526');shade.addColorStop(1,'#0a142d75')
      p.globalAlpha=this.battleMix*(1-dark*.43)
      p.fillStyle=shade;p.fillRect(x,y,this.w,this.h);p.globalAlpha=1
    }
    if(g.trial&&!sky)paintRing(p,a=>this.at(a),low?0:t)
    const visibility=(obj:Point,hidden:boolean)=>{
      const target=hidden?0:1,alpha=this.occlusion.get(obj)??target
      const next=alpha+Math.sign(target-alpha)*Math.min(Math.abs(target-alpha),dt*6)
      this.occlusion.set(obj,next)
      return next
    }
    const inView=(a:Point,margin=40,b=this.at(a))=>{
      return b.scale>0&&b.x>x-margin&&b.x<x+this.w+margin&&b.y>y-margin&&b.y<y+this.h+margin
    }
    if(!this.scene&&x+this.w>70&&x<455){
      for(let i=0;i<270;i++){
        const a=((i*43+t*8)%(2*H))-H,b=river(a)+sin(i*87.3)*(width(a)-5)
        if(spans.some(b=>Math.abs(a-b.y)<38))continue
        const u=b,v=a
        if(v<y||v>y+this.h)continue
        const n=sin(i*61+t*2)
        p.globalAlpha=.44+n*.3
        rect(p,i%2?'#91ead4':'#c3fcf4',u,v,4+n*3)
        if(n>.7)sparkle(p,u-3,v,round(n*2))
      }
      p.globalAlpha=1
    }
    const obscured=(b:Point)=>this.blockers.some(a=>b.y<a.y-8&&b.y>a.y-a.h&&Math.abs(b.x-a.x)<a.w)
    if(!g.starter&&fieldAlpha){
      for(const [i,obj] of g.loot.entries()){
        const a=this.at(obj)
        if(!inView(obj,40,a)||g.save.loot.includes(i))continue
        const alpha=fieldAlpha*visibility(obj,obscured(a))
        if(!alpha)continue
        p.globalAlpha=alpha
        oval(p,'#2936346b',a.x,a.y,7,3)
        p.drawImage(i%3?this.coin:this.potion,a.x-8,a.y-17+sin(t*3+i)*2,16,16)
        sparkle(p,a.x+5,a.y-18,round(1+sin(t*4)))
        p.globalAlpha=1
      }
      if(g.path.length){
        const d=this.at(g.path.at(-1)!)
        const age=t-(g.destination?.since??0)
        const pulse=low?0:Math.max(0,1-age*3)
        if(inView(g.path.at(-1)!,44,d)){
          p.save();p.translate(d.x,d.y);p.scale(d.scale,d.scale)
          glow(0,0,15,p,'#ffe45f',.38)
          ring(p,0,1,11,'#492935');ring(p,0,0,11,'#fffedf');ring(p,0,0,7,'#ffd44a')
          if(pulse){
            p.globalAlpha=pulse
            ring(p,0,0,12+(1-pulse)*16,'#fffeda')
          }
          p.restore()
        }
        let prev:Point=g.hero
        for(const a of g.path){
          const count=dist(a,prev)/15
          for(let j=1;j<count;j++){
            // Anchor trail lights to the destination so they stay planted.
            const q=this.at({x:a.x+(prev.x-a.x)*j/count,y:a.y+(prev.y-a.y)*j/count})
            if(q.scale<=0||q.x<x-5||q.y<y-5||q.x>x+this.w+5||q.y>y+this.h+5)continue
            const light=low?0:Math.max(0,Math.cos(j*.85+t*5))**4
            const u=round(q.x),v=round(q.y)
            p.globalAlpha=(.74+light*.26)*Math.min(1,count-j)
            rect(p,'#402735bb',u-2,v-1,5,3)
            rect(p,'#ffce67',u-1,v-1,3,2)
            rect(p,'#fffada',u,v-1,1,1)
            if(light>.5){rect(p,'#ffef9c',u,v-3,1,6);rect(p,'#fffbe6',u-2,v-1,5,1)}
          }
          p.globalAlpha=1
          prev=a
        }
      }
    }
    if(!low)for(const e of g.effects)if(e.kind==='step'){
      const foot=this.at(e.target),u=e.age/e.life
      const dust=road(e.target.x,e.target.y)<0||e.id===4
      const color=dust?'#ffe9b9':e.id===1?'#ffc345':e.id===3?'#ffc2d6':'#bde969'
      const origin=this.at(e.source)
      p.globalAlpha=(1-u)*(dust?.46:.82)
      for(let j=-1;j<2;j++){
        const x=foot.x+(foot.x-origin.x+j*4)*u,y=foot.y+(foot.y-origin.y)*u
        const rise=(4-j)*4*u*(1-u)
        if(dust)oval(p,color,x,y-rise*.65,round(2-u),1)
        else line(p,color,x,y-rise,x+j*2,y-rise+cos(j+u*5)*2)
      }
      p.globalAlpha=1
    }
    for(const e of g.effects)if(e.kind==='damage'){
      const target=this.at(e.target)
      impact(p,{...e,source:this.at(e.source),target,targetScale:target.scale*actorScale(e.victim)},true,low,crowded?.75:1)
    }
    // Keep cast silhouettes below every actor, including overlapping fighters.
    const cast:{y:number,draw:()=>void}[]=[]
    const actors=actorCast()
    if(actors)actors.batch.length=0
    const watched=g.watched,opponent=watched&&g.fight?.opponentOf(watched)
    const shadows:(()=>void)[]=[]
    const rifts=this.rifts
    rifts.clear()
    if(g.fight)for(const e of g.effects){
      if(e.kind==='summon'&&e.victim?.landAt){
        const age=e.age-e.victim.landAt+dropTime
        if(age>0)rifts.set(e.victim,new Rift(e.target,age,e.id,colors[e.id],low,this.scene?this.lens:undefined,x,y,sky))
      }
    }
    const entity=(a:Point,id:number,angle:number,state:'idle'|'walk'|'attack'|'hit',time:number,evo=false,scale=1,starter=false,move:0|1|2|3=0,alpha=1,boss?:string,descent?:ReturnType<typeof falling>)=>{
      // Preserve the field rig's pose blending, foot phase and orientation.
      const origin=starter?g.hero:a
      const stag=ride?.land&&id===9&&a===g.hero?ride:undefined
      const actor=stag?g.flight!.start:('side' in a?(a as Fighter).field:undefined)??a
      let bank=0,projectionScale=1
      if(!starter){
        const distance='distance' in actor?Number(actor.distance):0
        let run=this.gait.get(actor)
        if(!run){
          run={x:a.x,y:a.y,distance,cycles:hovering(id)?time%1:0,angle:NaN,bank:0}
          this.gait.set(actor,run)
        }
        // Grounded feet use actual travel. Wings keep beating while hovering.
        const flight=id===3||id===12?18:id===4?26:id===8||id===19?16:hovering(id)?12:0
        const travel='distance' in a?distance-run.distance:dist(run,a)
        const advance=state==='walk'?travel/(scale*strideLength(id,evo)):0
        const minimum=state==='walk'?(id===3?1.65:id===8?1.4:2.3):flight/16
        run.cycles+=flight?Math.max(dt*minimum,advance):advance
        run.x=a.x;run.y=a.y;run.distance=distance
        if(stag)time=stag.cycle
        else if(state==='walk')time=id===-1?keeperCycle(distance):run.cycles
        else if(state==='idle'&&flight)time=run.cycles*16/flight
        else if(state==='attack'&&id>=0&&move!==3)time=time*.40/moveTimings[move].duration
        const q=this.at(a)
        projectionScale=q.scale
        scale*=q.scale
        if(this.scene){
          const dx=cos(angle),dy=sin(angle)
          // The 3D keeper projects actual forward and lateral distances
          // onto the same ground plane as the camera.
          const compress=actors&&id===-1?1:this.lens.pitchSin
          angle=Math.atan2(compress*(sn*dx+cs*dy),cs*dx-sn*dy)
        }
        // Follow the shortest arc, including turns through north. A quick
        // change of course can now pass through every intermediate heading.
        const delta=angle-run.angle
        if(actors){
          if(!Number.isFinite(delta)||dt<=0)run.angle=angle
          else{
            const rate=state==='attack'?38:id===-1?28:20
            const gap=Math.atan2(sin(delta),cos(delta))
            if(id===-1){
              const aim=state==='walk'?Math.max(-1,Math.min(1,gap*1.35)):0
              run.bank+=(aim-run.bank)*(1-Math.exp(-dt*13))
              bank=run.bank
            }
            run.angle+=Math.abs(gap)<.005?gap:gap*(1-Math.exp(-dt*rate))
          }
        }else if(!Number.isFinite(delta)||Math.abs(Math.atan2(sin(delta),cos(delta)))>Math.PI/16+.037||state==='attack')
          run.angle=round(angle*8/Math.PI)*Math.PI/8
        angle=run.angle
        a=q
      }
      // Anchor every silhouette on the output grid, independently of
      // the moving camera. Keep the low-resolution sample grid model-local.
      if(actors)scale=round(scale*px*64)/(px*64)
      const side=stag?stag.offset*scale*stag.spread:0
      const groundX=round((a.x+side*sin(angle)-this.x)*px)/px+this.x
      const foot=round((a.y-side*cos(angle)*.454-this.y)*py)/py+this.y
      const grounded=descent?.contact??1
      const footZ=sky?0:floor(origin.x,origin.y)
      const rift=descent?rifts.get(origin as Fighter):undefined
      const groundScale=scale
      let x=groundX,y=foot
      if(descent?.lift){
        if(this.scene){
          const q=this.lens.project(origin.x,origin.y,footZ+descent.lift)
          x=round(q.x*px)/px+this.x
          y=round(q.y*py)/py+this.y
          scale*=q.scale/projectionScale
        }else y-=descent.lift*.72
      }
      const occlusion=sky?0:this.scene?.lighting.shade(origin.x,origin.y,footZ+16)??0
      const shade=occlusion+((this.shade.get(actor)??occlusion)-occlusion)*Math.exp(-dt*13)
      this.shade.set(actor,shade)
      const airborne=(id===2&&!!actors)||hovering(id)
      const radius=(id===-1||id===6?9:id===5||id===7?15:id===4?10:id===3?12:11)*scale
      let warm=0
      if(dark)for(const b of this.lights){
        const dx=b.x-origin.x,dy=b.y-origin.y
        warm=Math.max(warm,1-(dx*dx+dy*dy)/(b.r*b.r))
      }
      const keeper=id===-1||!!stag?.mount
      const npc=id===-1?keepers.find(k=>k===origin):undefined
      const visitor=keeper&&'sid' in origin?origin as Visitor:undefined
      const character=visitor?.character??npc?.character??(keeper?g.save.character:undefined)
      const gear=visitor?.gear??(keeper&&!npc?g.save.gear:undefined)
      const mon=origin===g.pet?g.party[0]:'mon' in origin?(origin as Fighter).mon:undefined
      const crown=mon?.crowned
      const ascension=mon&&pathOf(mon),skin=mon?.skin
      const mute=watched&&'side' in origin&&origin!==watched&&origin!==opponent
      const tint=starter||!this.scene?undefined:{night:dark*(id===0?.48:id===-1?.74:.88),shade:mute?Math.min(1,shade+.48):shade*(a===g.hero||a===g.pet||g.fight?.fighters.some(f=>a===f&&f.side===0)?.58:1),warmth:Math.min(1,amber*.52+warm*dark)}
      // Follow the terrain tangent on slopes and over the bridge crown.
      // Height in the painted silhouette is measured along the screen axis.
      const rise=40
      const endX=origin.x+sun.x*rise,endY=origin.y+sun.y*rise
      const slope=sky?0:Math.max(-.3,Math.min(.3,(floor(endX,endY)-footZ)/rise))
      const dx=this.scene?cs*sun.x-sn*sun.y:sun.x
      const dy=this.scene?this.lens.pitchSin*(sn*sun.x+cs*sun.y)-this.lens.pitchCos*slope:sun.y
      const length=1.13/(1+slope)
      const slot=actors?.add({id,ascension,skin,angle,time,state:stag?'wings':state,travel:stag,evo,skill:move,tint,bank,pitch:this.scene?(id===-1?this.lens.pitchSin:.49+.115*this.battleMix):undefined,site:alpha>.98&&grounded===1?{x,y,scale}:undefined},actor,dt,character,gear)??0
      shadows.push(()=>{
        p.save()
        p.translate(groundX,foot)
        p.globalAlpha=alpha*grounded*(airborne?.24:.42)*(1-.68*shade)*(1-.31*dark)
        p.save()
        if(actors){
          // The light map already projects the pose onto level ground.
          // Only shear the receiver to follow the local terrain gradient.
          p.transform(1,0,-dx*slope,(1-slope)*this.lens.pitchSin*Math.SQRT2,0,0)
          actors.studio.draw(p,slot,0,0,groundScale,true)
        }else{
          p.transform(.92,0,-dx*length,-dy*length,0,0)
          flatSprite(p,id,0,0,groundScale,angle,time,state,evo,true,move,character,gear,undefined,ascension,skin,!!stag)
        }
        p.restore()
        p.scale(radius,radius*(airborne?.43:.37))
        p.globalAlpha=alpha*(.24+.76*grounded)*(airborne?.34:.78)
        const contact=p.createRadialGradient(0,0,.12,0,0,1.35)
        contact.addColorStop(0,'#0c1026');contact.addColorStop(.57,'#10153188');contact.addColorStop(1,'#0c173000')
        p.fillStyle=contact;p.fillRect(-1.4,-1.4,2.8,2.8)
        p.restore()
      })
      cast.push({y:spirit&&origin===spirit?Infinity:a.y,draw:()=>{
        if(focus&&origin===spirit){
          const dim=smooth(change/.54)
          const light=p.createRadialGradient(focus.x,focus.y-22,5,focus.x,focus.y-22,124)
          light.addColorStop(0,'#4261a222');light.addColorStop(1,'#070d2fbf')
          p.globalAlpha=dim;p.fillStyle=light;p.fillRect(this.x,this.y,this.w,this.h)
          p.globalAlpha=1
        }
        const reveal=rift?.active
        if(reveal){
          rift.behind(p)
          p.save()
          rift.clip(p)
        }
        p.globalAlpha=alpha*(mute&&!actors?.82:1)
        if(id===0){
          const flame=actors?.light(slot)
          const side=cos(angle),back=sin(angle)<0
          const offset=(back?side*22:Math.sign(side)*(14+8*Math.abs(side)))*scale
          glow(x+(flame?flame.x*scale:-offset),y+(flame?.y??(back?-12:-18))*scale,19*scale,p,'#ff7024',.24)
        }
        if(!starter&&!reveal&&!stag&&!npc&&!ride){
          drawAura(p,x,foot,scale,t,id,g.save.auras.equipped,low,!!g.fight)
        }
        if(boss||crown)bossAura(p,x,y,scale,id,t,false,boss)
        if(id===-1&&state==='attack')conjure(p,x,y,scale,angle,time,move,false)
        if(actors)actors.studio.draw(p,slot,x,y,scale)
        else{
          flatSprite(p,id,x,y,scale,angle,time,state,evo,false,move,character,gear,tint,ascension,skin,!!stag)
          if(stag?.mount)flatSprite(p,-1,x,y-stag.mount*13*scale,scale*.81,angle,time,'ride',false,false,0,character,gear,tint)
        }
        if(id===-1&&state==='attack')conjure(p,x,y,scale,angle,time,move,true)
        if(boss||crown)bossAura(p,x,y,scale,id,t,true,boss)
        if(reveal){
          p.restore()
          rift.front(p)
        }
        if(!sky&&!starter&&!reveal)this.scene?.grass.foreground(p,origin,x,y)
        p.globalAlpha=1
      }})
    }
    const h=g.hero
    if(!g.fight&&!g.starter&&!ride){
      for(const v of g.visitors.values()){
        if(!inView(v,94)||v.status===2)continue
        const opacity=visibility(v,obscured(this.at(v)))
        if(opacity<.02)continue
        entity(v,-1,v.angle,v.moving?'walk':'idle',t,false,keeperScale,false,0,opacity)
        if(!v.status&&inView(v.pet,56)&&!obscured(this.at(v.pet)))
          entity(v.pet,v.id,v.pet.angle,v.pet.moving?'walk':'idle',t,v.evo,1.04,false,0,opacity)
      }
    }
    const casting=g.keeper?.cast
    let poseTime=t
    if(casting){
      const {windup,recovery}=spellInfo[casting.spell]
      poseTime=.2*(casting.age<=windup?casting.age/windup:1+(casting.age-windup)/recovery)
    }
    if(ride?.land&&ride.spread&&g.flight){
      entity(h,9,ride.angle,'walk',ride.cycle,ridingRank(g.save.adventure,g.flight.mount)>=4,1.42,false,0,ride.spread)
    }
    if(!ride||ride.mount===0)entity(h,-1,g.starter?Math.PI*.38:h.angle,casting?'attack':h.moving?'walk':'idle',poseTime,false,keeperScale,false,
      casting?moves.indexOf(casting.spell) as 0|1|2|3:0)
    if(g.starter){
      for(let i=0;i<3;i++){
        const a=this.startAt(i),selected=i===g.selected
        if(selected){
          glow(a.x,a.y-9,38,p,'#ffda53',.51)
          ring(p,a.x,a.y,24,'#fffbb0');ring(p,a.x,a.y,25,'#ffc635')
          ring(p,a.x,a.y,29,'#fffccd',11)
          for(let j=0;j<6;j++)sparkle(p,a.x+sin(t*1.5+j*7)*24,a.y-((t*13+j*23)%32),1)
        }
        entity(a,starters[i].mon.id,Math.PI*(i===2?.75:.25),'idle',t+i*3,false,selected?1.34:1.23,true)
      }
    }else if(!g.fight){
      const pet=g.pet
      const appear=ride?Math.max(0,1-ride.spread*2):1
      if(appear)entity(pet,g.party[0].id,pet.angle,pet.moving?'walk':'idle',t,evolved(g.party[0]),1.12*appear,false,0,appear)
    }
    if(!sky&&inView(starGate,110)){
      const gx=starGate.x,gy=starGate.y-30,q=this.at({x:gx,y:gy})
      if(!this.scene)cast.push({y:q.y,draw:()=>portal(p,q.x,q.y,q.scale,low?0:t)})
      else if(g.hero.y>=gy||Math.abs(g.hero.x-gx)>52)starlight(p,low?0:t,(dx,dy,z)=>{
        const v=this.lens.project(gx+dx,gy+dy,floor(gx,gy)+z)
        return {x:x+v.x,y:y+v.y,scale:v.scale}
      })
    }
    if(!g.starter&&!g.fight&&!ride){
      if(inView(townGate)){
        const q=this.at({x:townGate.x-52,y:townGate.y+4})
        cast.push({y:q.y,draw:()=>arenaGate(p,q.x,q.y,q.scale)})
      }
      for(const [i,k] of keepers.entries()){
        if(!inView(k,100))continue
        const at=this.at(k)
        entity(k,-1,dist(h,k)<150?Math.atan2(h.y-k.y,h.x-k.x):1.3,'idle',t+i,false,keeperScale)
        if(!(g.save.adventure.clears&1<<i))questMark(p,at.x,at.y-66*at.scale+(low?0:sin(t*3)*2))
      }
      for(const [i,[u,v]] of circles.entries()){
        if(Math.abs(h.x-u)>620||Math.abs(h.y-v)>545)continue
        const at=this.at({x:u,y:v}),lit=g.save.survey&(1<<i)
        const color=lit?'#85ffdb':'#ffce61'
        glow(at.x,at.y,at.scale*(18+3*sin(t*3)),p,color,.54)
        for(let j=0;j<7;j++){
          const a=t*.8+j*2.4,f=(t*.42+j/7)%1
          const x=at.x+cos(a)*at.scale*17,y=at.y+(sin(a)*6-f*28)*at.scale
          p.globalAlpha=sin(f*Math.PI);rect(p,color,x,y,1,2)
        }
        p.globalAlpha=1
      }
    }
    if(!g.starter&&fieldAlpha)for(let a of g.wild){
      if(a.away||g.fight&&g.group.includes(a)||!inView(a,85))continue
      const alpha=fieldAlpha*visibility(a,dist(a,h)>128&&obscured(this.at(a)))
      if(!alpha)continue
      const boss=g.boss(a)
      if(!ride&&!boss&&needed(g.save.quests,a.group)&&g.wild.find(w=>w.group===a.group)===a){
        const q=this.at(a),u=round(q.x),v=round(q.y-60*q.scale+sin(3*t)*2)
        p.globalAlpha=alpha
        glow(u,v,13,p,'#ffd56d',.5)
        for(let j=-7;j<=7;j++){
          const w=round((7-Math.abs(j))*.76)
          rect(p,'#503126',u-w-1,v+j,w*2+3)
          rect(p,'#ffda6f',u-w,v+j,w*2+1)
          if(w>=3)rect(p,'#fffada',u-w+2,v+j,w*2-3)
        }
      }
      p.globalAlpha=1
      entity(a,a.mon.id,a.angle,a.moving?'walk':'idle',t+a.group,!!boss||evolved(a.mon),boss?1.28:1,false,0,alpha,boss)
    }
    const elapsed=t-g.battleStart
    const land=g.fight?.fighters.reduce((n,f)=>Math.max(n,f.landAt??0),0)??0
    const arrival=Math.min(1,Math.max(0,elapsed-land*.81)/.34)
    const summon=arrival*arrival*(3-2*arrival)
    if(g.fight)for(let f of g.fight.fighters){
      if(change&&f.celestial){
        const small=change>=1.14,k=smooth((change-.22)/.92)
        const pulse=small?.2*sin(Math.min(1,(change-1.14)*2.5)*Math.PI):0
        entity(f,f.mon.id,small?Math.PI*.49:f.angle,'idle',t,!small,1.58-.58*k+pulse,false,0,1,small?undefined:f.boss)
        continue
      }
      if(!f.mon.hp)continue
      const descent=f.landAt&&elapsed<f.landAt+.17?falling(elapsed-f.landAt+dropTime,low):undefined
      const appear=descent?.alpha??(f.side&&!f.field?Math.min(1,elapsed/.34):1)
      const size=f.celestial?1.58:f.boss?1.28:f.mon===g.party[0]?1.12:1
      entity(f,f.mon.id,f.angle,f.state,f.time,!!f.boss||evolved(f.mon),size,false,f.move,appear,f.boss,descent)
    }
    for(const e of g.effects)if(e.kind==='ko'&&e.victim&&e.age<.32){
      const f=e.victim
      entity(e.target,e.id,f.angle,'hit',e.age,!!f.boss||evolved(f.mon),f.boss?1.28:1,false,0,1-(e.age/.32)**2)
    }
    if(actors)actors.studio.render(actors.batch)
    for(const draw of shadows)draw()
    if(g.fight)for(const e of g.effects){
      if(e.kind==='overture')overture(p,this.at(e.target),e.age,low)
      if(e.kind==='summon'&&e.victim)rifts.get(e.victim)?.ground(p)
    }
    // Put broad spell wakes behind the bodies in group fights. Impact
    // sparks still land in front, so the recipient stays identifiable.
    const behind=(e:Effect)=>crowded&&e.kind==='attack'&&!!e.move
    const drawEffect=(e:Effect)=>{
      const source=this.at(e.source),target=this.at(e.target)
      const caster=e.caster?this.at(e.caster):undefined
      const scale=(caster?.scale??1)*actorScale(e.caster)
      const important=this.battleView.important(e)
      const strength=g.watched?(important?1:.4):crowded?(e.move?.86:.74):1
      effect(p,{...e,source,target,caster,scale,targetScale:target.scale*actorScale(e.victim??e.target)},low,strength)
      return {target,important}
    }
    for(const e of g.effects)if(behind(e))drawEffect(e)
    if(g.fight&&!change)this.battleView.ground(p,summon,low?0:t)
    // Cut the front rail out of the actor layer, exposing the actual
    // textured geometry beneath. Keep nearby shadows off the post caps.
    if(this.scene)for(const span of spans){
      if(Math.abs(span.x-h.x)>245||Math.abs(span.y-h.y)>165)continue
      const center=this.at(span)
      cast.push({y:center.y+25*center.scale,draw:()=>{
        const path=new Path2D()
        for(const face of this.rail){
          const pts=face.map(([i,j,z])=>this.lens.project(span.x+i,span.y+j,z))
          const [a,b,c]=pts
          if((b.x-a.x)*(c.y-a.y)<(b.y-a.y)*(c.x-a.x))pts.reverse()
          path.moveTo(x+pts[0].x,y+pts[0].y)
          for(let k=1;k<4;k++)path.lineTo(x+pts[k].x,y+pts[k].y)
          path.closePath()
        }
        p.save();p.globalCompositeOperation='destination-out'
        p.fillStyle='#000';p.fill(path);p.restore()
      }})
    }
    cast.sort((a,b)=>a.y-b.y)
    let k=0
    if(!this.scene&&!sky)for(const a of g.world.props){
      if(a.x+a.w/2<x||a.x-a.w/2>x+this.w||a.y<y||a.y-a.h>y+this.h)continue
      while(k<cast.length&&cast[k].y<a.y)cast[k++].draw()
      const faded=(a.kind==='tree'||a.kind==='cherry'||a.kind==='house'||a.kind==='volcano'||a.kind==='stall'||a.kind==='signal'||a.kind==='lighthouse'||a.kind==='windmill')&&
        (h.y<a.y&&h.y>a.y-a.h-4&&Math.abs(h.x-a.x)<a.w*.47||(!g.starter&&!g.fight&&g.wild.some(w=>!w.away&&w.y<a.y&&w.y>a.y-a.h+4&&Math.abs(w.x-a.x)<a.w*.41&&dist(w,h)<185))||g.fight?.fighters.some(f=>f.y<a.y&&f.y>a.y-a.h&&Math.abs(f.x-a.x)<a.w*.48))
      const canopy=a.kind==='tree'||a.kind==='cherry'
      const behind=(m:Point)=>m.y<a.y+12&&m.y>a.y-a.h-23&&Math.abs(m.x-a.x)<a.w*.5+17
      if(canopy&&(behind(h)||(!g.starter&&!g.fight&&behind(g.pet))||g.fight?.fighters.some(behind)))p.globalAlpha=.02
      else if(faded)p.globalAlpha=canopy?.05:.23
      p.drawImage(a.img,round(a.x-a.w/2),a.y-a.h,a.w,a.h)
      if(a.kind==='windmill'){
        p.save();p.translate(a.x,a.y);drawSails(p,low?0:t,undefined,dark);p.restore()
      }
      if(a.kind==='lighthouse'||a.kind==='signal')coastalAir(p,g,undefined,x,y,t,dark,low,a)
      p.globalAlpha=1
      if(a.kind==='lamp')glow(a.x+6,a.y-43,21,p,'#ffb736',.34+.055*sin(t*7))
    }
    if(this.scene&&!sky)for(const b of this.lights){
      const q=this.lens.project(b.x,b.y,b.z)
      if(q.x< -48||q.y< -48||q.x>this.w+48||q.y>this.h+48)continue
      const u=x+q.x,v=y+q.y
      const strength=low?1:.94+.038*sin(t*5+b.x)+.022*cos(t*9+b.y)
      const light=(.15+.84*dark+.34*amber)*strength*b.power
      glow(u,v,34*q.scale,p,'#ffb32d',light*.45)
      glow(u,v,10*q.scale,p,'#ffe490',light*.8)
    }
    while(k<cast.length)cast[k++].draw()
    if(!g.fight&&!g.starter&&!ride&&(g.visitors.size||g.waveUntil>Date.now())){
      const now=Date.now()
      const nameplate=(a:Point,text:string,waving:boolean)=>{
        const q=this.at(a)
        if(!inView(a,36,q)||obscured(q))return
        p.save()
        p.translate(q.x,q.y-68*q.scale);p.scale(q.scale,q.scale)
        p.font='700 10px "Nunito Sans", sans-serif';p.textAlign='center'
        const w=p.measureText(text).width+14
        p.fillStyle='#061422dd';p.strokeStyle=waving?'#ffe9a6':'#6addc7'
        p.beginPath();p.roundRect(-w/2,-11,w,15,4);p.fill();p.stroke()
        p.fillStyle=waving?'#ffde84':'#c3fff4';p.fillText(text,0,0)
        p.restore()
      }
      for(const v of g.visitors.values())if(v.status!==2){
        const waving=now<v.waveUntil
        nameplate(v,v.character.name+(waving?'  ·  Hello!':v.status?'  ·  In battle':'  ·  Lv. '+v.level),waving)
      }
      if(now<g.waveUntil)nameplate(g.hero,'Hello!',true)
    }
    if(!change)drawPet(g,p,a=>this.at(a),dark)
    if(ride&&!ride.land&&g.flight)paintFlight(p,g,g.flight,ride,this.scene?this.lens:undefined,x,y,dark,amber,low)
    const labels:{x:number,y:number,half:number,e:Effect}[]=[]
    for(const e of g.effects){
      if(e.kind==='step'||e.kind==='overture'||e.kind==='summon'&&e.victim?.landAt)continue
      if(behind(e))continue
      const {target,important}=drawEffect(e)
      if(!e.label||!important||e.kind==='buff')continue
      // Give simultaneous hits separate lanes. Keep the chosen lane as
      // earlier hits fade so the label never snaps back to the center.
      const half=Math.max(11,e.label.length*(e.special?4.7:3.9))
      const lift=textRise(e)
      const base=target.y-(e.victim?.boss?112:e.victim&&evolved(e.victim.mon)?80:68)*target.scale
      let shift=this.labelOffsets.get(e)
      if(!shift){
        shift={x:0,y:0}
        let cost=Infinity
        for(const row of [0,-19,19,-38])for(const dx of [0,32,-32,58,-58]){
          const u=target.x+dx,v=base+row
          let score=Math.abs(dx)+Math.abs(row)*1.25+this.battleView.labelCost(u,v-lift,half)
          if(u-half<x||u+half>x+this.w||v<y+43)score+=500
          if(v<y+80&&(u<x+135||u>x+this.w-135||Math.abs(u-x-this.w/2)<34))score+=90
          for(const l of labels)if(Math.abs(l.x-u)<l.half+half&&Math.abs(l.y-v+lift)<18)score+=130
          if(score<cost){shift={x:dx,y:row};cost=score}
        }
        this.labelOffsets.set(e,shift)
      }
      labels.push({x:target.x+shift.x,y:Math.max(y+18,base+shift.y-lift),half,e})
    }
    if(g.fight&&!change)this.battleView.bars(p,summon,g.fight.buffTime>0)
    for(const l of labels)if(!crowded||!this.battleView.labelCost(l.x,l.y,l.half))combatText(p,l.e,l.x,l.y,low)
    if(g.starter){
      const a=this.startAt(g.selected)
      pointer(p,a.x,a.y-(starters[g.selected].mon.id===1?74:61)+sin(t*4)*2)
    }

    if(sky){
      if(focus)rebirth(p,focus.x,focus.y,change,low)
      const fade=Math.max(1-smooth(elapsed/.55),smooth((change-2.85)/.35))
      if(fade){p.fillStyle='rgba(195,237,255,'+fade+')';p.fillRect(x,y,this.w,this.h)}
      return
    }
    if(!this.scene){
      p.save()
      p.globalAlpha=.19*amber
      rect(p,'#ff9944',x,y,this.w,this.h)
      p.globalAlpha=dark*.65
      rect(p,'#061441',x,y,this.w,this.h)
      p.globalAlpha=dark
      if(dark)for(const b of this.lights)glow(b.x,b.y-38,b.r*.75,p,'#ffaf45',b.power*.8)
      p.restore()
    }
    if(!low){
      const project=(a:Point,z=0)=>{
        if(!z)return this.at(a)
        if(!this.scene)return {x:a.x,y:a.y-z,scale:1}
        const q=this.lens.project(a.x,a.y,floor(a.x,a.y)+z)
        return {x:x+q.x,y:y+q.y,scale:q.scale}
      }
      if(this.scene&&g.hero.y>975)volcanicAir(p,t,dark,project,g.hero,!!g.fight)
      if(this.scene&&inView({x:-129,y:-4},90))fountainWater(p,t,dark,project)
      // Blades and petals move, their source trees and flower patches do not.
      // Keep height sampling out of the per-frame visibility test.
      const nearby=(a:Point,margin=40)=>{
        if(!this.scene||!('kind' in a||'region' in a))return inView(a,margin)
        let z=this.terrainHeight.get(a)
        if(z===undefined){z=floor(a.x,a.y);this.terrainHeight.set(a,z)}
        const q=this.lens.project(a.x,a.y,z)
        return q.scale>0&&q.x> -margin&&q.x<this.w+margin&&q.y> -margin&&q.y<this.h+margin
      }
      ambience(p,t,dark,nearby,project,obscured,g.world.props,!!g.fight)
      // Feathered sun through the upper canopy
      if(dark<.6){
        // Narrow shafts through gaps in the canopy travel with the world.
        p.save()
        p.globalCompositeOperation="lighter"
        p.globalAlpha=(1-dark/.6)*(.9+.1*sin(t*.4))
        for(let i=0;i<8;i++){
          const u=x-165+((i*313-x+5184)%1296)+sin(t*.19+i)*6
          const v=y+this.h*.68,w=(i%3)*8+6
          const sunlight=p.createLinearGradient(u,y,u+120,v)
          sunlight.addColorStop(0,'#ffecac13');sunlight.addColorStop(1,'#ffdd7600')
          p.fillStyle=sunlight
          p.beginPath();p.moveTo(u,y);p.lineTo(u+w,y);p.lineTo(u+142+w*2,v);p.lineTo(u+121,v);p.fill()
        }
        const sun=p.createLinearGradient(x,y,x+this.w*.24,y+this.h*.48)
        sun.addColorStop(0,'#ffeb9747');sun.addColorStop(1,'#ffdb6300')
        p.fillStyle=sun;p.fillRect(x,y,this.w,this.h);p.restore()
      }
    }
  }
}

function conjure(p:Ctx,x:number,y:number,scale:number,angle:number,time:number,move:number,front:boolean){
  const c=['#83f8bc','#ffd05a','#c296ff','#6dfaff'][move]
  const k=time*5,pulse=Math.max(0,1-Math.abs(1-k)),radius=(13+k*9)*scale
  p.save()
  p.globalAlpha=pulse
  if(!front){
    ring(p,x,y,radius,c,8)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+k*1.6
      const u=x+cos(a)*radius,v=y+sin(a)*radius*.5-10*k
      rect(p,i%2?c:'#fff8ca',u,v,1,3)
    }
  }else{
    const u=x+cos(angle)*(10+10*pulse)*scale,v=y+(sin(angle)*9-27)*scale
    glow(u,v,20*scale,p,c,.65*pulse)
    sparkle(p,u,v,1+3*pulse)
  }
  p.restore()
}

function actorScale(a?:Point){
  if(!a)return 1
  if('celestial' in a&&a.celestial)return 1.58
  if('boss' in a&&a.boss)return 1.28
  if('mon' in a)return evolved((a as Fighter).mon)?1.1:1
  return 'moving' in a?1.15:1
}

function textRise(e:Effect){
  return 22*(1-(1-e.age/e.life)**3)
}

function effect(p:Ctx,e:Effect,low:boolean,strength:number){
  let a=e.age/e.life,x=e.target.x,y=e.target.y-15
  const charge=e.kind==='summon',c=charge?'#6dfaff':e.kind==='heal'?'#72ff90':e.kind==='buff'?'#ffbe3e':e.kind==='dodge'?'#cffaff':e.kind==='bolt'?'#af84ff':colors[e.id]
  if(e.kind==='signature'){
    // A converging sight, twin crescents or a falling star at each actual
    // target. Leave the species-specific projectile visible underneath.
    const r=(10+22*(1-a)**2)*(e.targetScale??1)
    p.save()
    p.globalAlpha=strength*Math.min(1,a*6)
    if(low)ring(p,x,e.target.y,15,c)
    else if(e.move===2){
      const u=x+30*(1-a),v=y-106*(1-a*a)
      for(let j=1;j<=6;j++){
        p.globalAlpha=strength*(7-j)/7
        rect(p,c,u+j*2,v-j*4,4,6)
      }
      glow(u,v,17,p,c,.72)
      sparkle(p,u,v,6,'#ffe698')
      sparkle(p,u,v,3,'#fff')
    }else if(e.move===1){
      for(const side of [-1,1])for(let i=0;i<18;i++){
        const theta=a*5-i*.09
        p.globalAlpha=strength*(1-i/18)
        rect(p,i<3?'#fffbd1':c,x+side*r*cos(theta),y+side*r*sin(theta),3,3)
      }
    }else for(let i=0;i<4;i++){
      const angle=Math.PI*(.25+i*.5),dx=cos(angle),dy=sin(angle)
      line(p,c,x+r*dx,y+r*dy,x+(r+7)*dx,y+(r+7)*dy,2)
      sparkle(p,x+r*dx,y+r*dy,2)
    }
    p.restore()
  }else if(e.kind==='healArc'||e.kind==='buffArc'){
    const color=e.kind==='healArc'?'#86ffb5':'#ffd765'
    for(let i=0;i<12;i++){
      const t=a-i*.018
      if(t<0)break
      const u=e.source.x+(x-e.source.x)*t,v=e.source.y-30+(y-e.source.y+30)*t-24*sin(t*Math.PI)
      p.globalAlpha=1-i/12
      rect(p,i<3?'#ffffdd':color,u,v,3,3)
      if(!i)glow(u,v,12,p,color,.65)
    }
    p.globalAlpha=1
  }else if(['attack','bolt'].includes(e.kind)){
    p.globalAlpha=strength;projectile(p,e);p.globalAlpha=1
  }else{
    const alpha=Math.min(1,(1-a)*4,e.kind==='summon'?a*6:1)
    if(e.kind==='damage')impact(p,e,false,low,strength)
    else if(e.kind==='dodge'){
      const dir=e.source.x>x?1:-1
      for(let i=0;i<3;i++){
        p.globalAlpha=(1-a)**3
        const u=x+dir*(6+i*5+12*a),v=y+i*6-7
        line(p,c,u,v,u+dir*11,v-3)
      }
    }else{
      const ko=e.kind==='ko',scale=e.targetScale??1
      const r=(ko?19:26)*scale*Math.sqrt(a)
      p.globalAlpha=alpha
      if(!ko)ring(p,x,e.target.y,r,c)
      if(charge)ring(p,x,y+12-a*44,18,c)
      const n=low?6:strength<1?8:14
      for(let i=0;i<n;i++){
        const angle=i*2.4+a*1.7
        const radius=ko?r:scale*(12+i%4*3)
        const u=x+radius*cos(angle),v=e.target.y+radius*sin(angle)*.42-(10+i%6*7)*a*scale
        p.globalAlpha=alpha*(.7+.3*sin(i+a*7))
        rect(p,i%3?c:'#fffec5',u,v,2,charge?5:2)
        if(i%4===0)sparkle(p,u,v,2)
      }
      glow(x,y,30,p,c,.5*(1-a))
    }
    p.globalAlpha=1
  }
}

function combatText(p:Ctx,e:Effect,x:number,y:number,low:boolean){
  const a=e.age/e.life
  p.globalAlpha=Math.min(1,(1-a)*4)
  const size=(e.special?17:15)+(low?0:round(2*Math.max(0,1-7*a)))
  p.font=`${size}px "Jersey 10"`;p.lineWidth=3;p.strokeStyle='#211532';p.textAlign='center'
  p.fillStyle=e.kind==='heal'?'#86ffb5':e.kind==='buff'?'#ffcf68':e.kind==='dodge'?'#cffaff':e.special?'#ffe846':'white'
  p.strokeText(e.label!,round(x),round(y));p.fillText(e.label!,round(x),round(y))
  p.globalAlpha=1
}
