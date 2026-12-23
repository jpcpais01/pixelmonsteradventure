import type {Fighter} from './combat'
import {evolved} from './combat'
import type {Game,Effect} from './game'
import type {Point} from './world'
import {rect,oval,line,round,type Ctx} from './pixels'

const ink='#10182a',gold='#ffd879',mint='#55f6d4',coral='#ff7964'
type Site=Point & {scale:number}
interface Badge extends Site{
  f:Fighter
  top:number
  barX:number
  bar:number
  trail:number
  lane:number
  offsetX:number
  offsetY:number
}
const lanes=[[0,0],[0,-12],[0,9],[-29,6],[29,6],[-42,12],[42,12],[0,-24],[-42,-6],[42,-6]]

// Screen-space information only. Neither following a portrait nor
// resolving overlapping health bars can influence a fighter's decisions.
export class BattleView{
  private history=new WeakMap<Fighter,Badge>()
  private badges:Badge[]=[]
  private watched?:Fighter
  private other?:Fighter
  private priority?:Fighter
  private crowded=false
  layout(g:Game,project:(f:Fighter)=>Site,dt:number,top:number){
    const battle=g.fight
    this.badges.length=0
    this.watched=g.watched
    this.other=this.watched?battle?.opponentOf(this.watched):undefined
    this.priority=g.target
    this.crowded=!!battle&&battle.fighters.length>3
    if(!battle)return
    for(const f of battle.fighters){
      if(!f.mon.hp)continue
      const {x,y,scale}=project(f)
      const health=f.mon.hp/f.maxHP
      const height=f.celestial?122:f.boss?83:(evolved(f.mon)?58:51)+(f.mon.id===9?7:0)
      const b=this.history.get(f)??{f,trail:health,lane:0,offsetX:0,offsetY:0,x,y,bar:0,barX:0,top:0,scale}
      b.trail=Math.max(health,b.trail-dt*.68)
      b.x=round(x);b.y=round(y);b.scale=scale
      b.top=round(y-height*scale)
      this.history.set(f,b)
      this.badges.push(b)
    }
    // Keep a stable slot until something actually crosses the bar.
    // Prefer a small vertical shift, avoiding faces as well as other bars.
    const blend=1-Math.exp(-dt*21)
    for(const [i,b] of this.badges.entries()){
      let best=Infinity,slot=0
      for(let lane=0;lane<lanes.length;lane++){
        const [dx,dy]=lanes[lane]
        const x=b.x+dx,y=b.top+dy
        let cost=Math.abs(dx)*.48+Math.abs(dy)+(lane===b.lane?0:10)
        if(y<top+10)cost+=120
        if(!dx&&dy>0)cost+=8
        for(let j=0;j<this.badges.length;j++){
          const a=this.badges[j]
          if(i===j)continue
          if(j<i&&Math.abs(a.barX-x)<(b.f.boss||a.f.boss?49:42)&&Math.abs(a.bar-y)<(this.watched?17:12))cost+=180
          if(Math.abs(a.x-x)<39&&y>a.top+6&&y<a.y-7)cost+=70
        }
        if(cost<best){best=cost;slot=lane}
        if(cost===0)break
      }
      b.lane=slot
      // Only ease the displacement. Anchors must track the actual fighter
      // even during knockback, camera zooms and a change of heading.
      b.offsetX+=(lanes[slot][0]-b.offsetX)*blend
      b.offsetY+=(lanes[slot][1]-b.offsetY)*blend
      b.bar=round(Math.max(top+9,b.top+b.offsetY))
      b.barX=b.x+round(b.offsetX)
    }
  }
  pick(x:number,y:number){
    let best:Fighter|undefined,score=1
    for(const b of this.badges){
      if(!b.f.mon.hp)continue
      const rx=Math.max(16,(b.f.boss?30:20)*b.scale)
      const ry=Math.max(19,(b.y-b.top)*.52)
      const d=((b.x-x)/rx)**2+((b.y-ry-y)/ry)**2
      const bar=((b.barX-x)/(b.f.boss?24:20))**2+((b.bar-y)/7)**2
      if(Math.min(d,bar)<score){score=Math.min(d,bar);best=b.f}
    }
    return best
  }
  // Draw only one intent line, and only on request. The arrow remains
  // on the ground behind the sprites, underneath the actual attack.
  ground(p:Ctx,alpha:number,time:number){
    const a=this.watched&&this.history.get(this.watched)
    const b=this.other&&this.history.get(this.other)
    p.save()
    if(a&&b){
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
      if(d>39){
        p.save();p.translate(a.x,a.y);p.rotate(Math.atan2(dy,dx))
        p.globalAlpha=alpha
        p.lineWidth=3;p.strokeStyle='#11152599';p.beginPath();p.moveTo(16,0);p.lineTo(d-18,0);p.stroke()
        p.strokeStyle='#fff4c2';p.lineWidth=1.5;p.setLineDash([4,3]);p.lineDashOffset=-time*19;p.stroke()
        const tip=d-15
        p.fillStyle=gold;p.beginPath();p.moveTo(tip,0);p.lineTo(tip-7,4);p.lineTo(tip-7,-4);p.fill()
        p.restore()
      }
    }
    for(const q of this.badges){
      const chosen=q===a,lit=chosen||q===b
      const color=chosen?gold:q.f.side?coral:mint
      const r=(q.f.boss?23:18)*q.scale
      if(lit){
        p.globalAlpha=alpha*(.17+.035*Math.sin(time*5))
        p.fillStyle=color;p.beginPath();p.ellipse(q.x,q.y,r+2,(r+2)*.53,0,0,Math.PI*2);p.fill()
      }
      p.beginPath()
      p.ellipse(q.x,q.y,r,r*.53,0,lit?0:.15,lit?Math.PI*2:Math.PI-.15)
      p.globalAlpha=alpha*(lit?1:a?.23:.62)
      p.lineWidth=lit?4:3;p.strokeStyle=ink;p.stroke()
      p.lineWidth=lit?2.3:1.55;p.strokeStyle=color;p.stroke()
    }
    p.restore()
  }
  bars(p:Ctx,alpha:number,buffed:boolean){
    p.save()
    for(const b of this.badges){
      const {barX:x,y,bar,f}=b,ally=!f.side,selected=f===this.watched
      const focus=selected||f===this.other
      p.globalAlpha=alpha*(this.watched&&!focus?.52:1)
      const color=ally?mint:coral
      const w=f.boss?40:28,u=x-w/2
      if(Math.abs(x-b.x)>19||bar<b.top-16){
        const edge=x+Math.sign(b.x-x)*w*.45
        line(p,ink,edge,bar,b.x,b.top+15,2)
        line(p,color,edge,bar,b.x,b.top+15)
      }
      if(selected||(!this.watched&&f===this.priority))rect(p,gold,u-2,bar-4,w+4,8)
      rect(p,ink,u-1,bar-3,w+2,6)
      rect(p,'#492d40',u,bar-2,w,4)
      rect(p,'#ffdea3',u,bar-2,w*b.trail,4)
      const width=Math.max(1,round(w*f.mon.hp/f.maxHP))
      rect(p,color,u,bar-2,width,4)
      rect(p,ally?'#b4fff3':'#ffc4a0',u,bar-2,width)
      const sign=ally?u-3:u+w+3
      if(ally){
        oval(p,ink,sign,bar,5,5);oval(p,mint,sign,bar,3,3)
      }else{
        for(let k=-5;k<=5;k++){
          const n=5-Math.abs(k)
          rect(p,ink,sign-n,bar+k,n*2+1)
          if(n>1)rect(p,coral,sign-n+2,bar+k,n*2-3)
        }
      }
      // Repeated notches make health loss readable on short bars.
      if(f.boss)for(let tick=1;tick<4;tick++)rect(p,'#1f162aa8',u+tick*w/4,bar-2,1,4)
      if(f.guardTime>0)rect(p,'#76edff',u,bar+4,w*Math.min(1,f.guardTime/2),2)
      if(f.markTime>0)rect(p,'#ffc1ff',u,bar-6,w*Math.min(1,f.markTime/3),2)
      if(buffed&&ally)rect(p,gold,u+w-4,bar+4,4,2)
      if(f.rootTime>0)rect(p,'#acf760',x-4,y+4,8,2)
      if(focus){
        const c=selected?gold:'#fffad9'
        for(let i=0;i<5;i++)rect(p,c,x-5+i,bar-13+i,11-2*i)
      }
    }
    p.restore()
  }
  important(e:Effect){
    if(!this.watched)return !this.crowded||e.special||e.kind==='heal'||e.kind==='dodge'
    return e.caster===this.watched||e.victim===this.watched||e.target===this.watched
  }
  labelCost(x:number,y:number,half:number){
    for(const a of this.badges){
      if(Math.abs(x-a.barX)<half+21&&Math.abs(y-a.bar-5)<14)return 180
      if(Math.abs(x-a.x)<half+21&&y>a.top&&y<a.y+9)return 180
    }
    return 0
  }
}
