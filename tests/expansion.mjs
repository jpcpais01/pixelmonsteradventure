import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {Game,saveKey,lighthouseDoor,places}=await import('/src/game.ts')
    const {route,clear,nearby}=await import('/src/navigation.ts')
    const {dist,river}=await import('/src/world.ts')
    const {circles,lodges}=await import('/src/outlands.ts')
    const {cover,coastal}=await import('/src/biome.ts')
    const g=new Game()
    g.save.created=true;g.choose();g.grace=Infinity
    const newStops=places.filter(p=>p.panel==='arena'||p.panel.startsWith('rival'))
    const sites=[...newStops,...g.wild.map(w=>w.home),...circles.map(([x,y])=>({x,y})),...lodges.map(a=>({x:a.x,y:a.y+15}))]
    const bad=[]
    for(const to of sites){
      let point=g.hero
      for(const next of route(g.world,point,to)){
        if(!clear(g.world,point,next))throw Error('Blocked path to '+JSON.stringify(to))
        point=next
      }
      if(dist(point,to)>12)bad.push([to,point])
    }
    const walk=(start,target)=>{
      Object.assign(g.hero,nearby(g.world,start));g.resetPet()
      g.go(target)
      let n=0
      while(g.path.length&&n++<3600)g.update(1/60)
      if(dist(g.hero,target)>10)throw Error(JSON.stringify({start,target,hero:g.hero,pane:g.pane,step:g.path[0]}))
      return +(n/60).toFixed(1)
    }
    const times=[walk({x:-1920,y:0},lighthouseDoor),walk({x:-1860,y:1040},{x:1450,y:-960})]
    g.save.survey=0;g.loot=[]
    const coins=g.save.coins
    for(let i=0;i<2;i++)for(const [x,y] of circles){
      Object.assign(g.hero,{x,y})
      g.update(1/60)
    }
    const habitats=new Set()
    let blends=0
    for(let y=-1180;y<=1180;y+=12)for(let x=-1950;x<=1200;x+=12){
      const k=cover(x,y,river(y))
      let key=k,sum=0
      while(key){sum+=key&15;key>>>=4}
      if(sum>15||coastal(x,y)<0||coastal(x,y)>1)throw Error('Invalid climate weight')
      if(k===0)habitats.add(0)
      else if(k%15===0&&Number.isInteger(Math.log2(k/15)/4))habitats.add(k)
      else blends++
    }
    return {sites:sites.length,bad,times,coins:g.save.coins-coins,survey:JSON.parse(localStorage.getItem(saveKey)).survey,habitats:habitats.size,blends}
  })
  console.log(result)
  assert.deepEqual(result.bad,[])
  assert.equal(result.sites,116+10+4+5) // wild homes, compasses, lodges, arena and keepers
  assert.ok(result.times.every(t=>t>28&&t<55))
  assert.equal(result.coins,660)
  assert.equal(result.survey,1023)
  assert.equal(result.habitats,8)
  assert.ok(result.blends>12000)

  // Exercise different approach angles on actual terrain, including narrow
  // passes. A deployed support should never land inside another combatant.
  const placements=await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {nearby}=await import('/src/navigation.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {formations}=await import('/src/formation.ts')
    localStorage.clear()
    const g=new Game()
    Object.assign(g.save,{created:true,xp:3400,party:[0,1,2,3,4].map(i=>makeMon(i,20)),support:[1,2,3,4]})
    let count=0
    for(const {name,cells} of formations)for(const w of g.wild){
      const t=w.group*2.39
      Object.assign(g.hero,nearby(g.world,{x:w.x-80*Math.cos(t),y:w.y-80*Math.sin(t)}))
      Object.assign(g.pet,nearby(g.world,{x:g.hero.x-42*Math.cos(t),y:g.hero.y-42*Math.sin(t)}))
      g.save.formation=cells
      g.startBattle(w)
      const fighters=g.fight.fighters
      for(const f of fighters){
        if(f.field){
          if(f.x!==f.field.x||f.y!==f.field.y)throw Error('Field actor jumped')
        }else if(!f.side){
          if(!g.world.walkable(f.x,f.y)||fighters.some(a=>a!==f&&Math.hypot(f.x-a.x,f.y-a.y)<26))
            throw Error(name+' blocked drop at group '+w.group)
          count++
        }
      }
      g.effects=[];g.fight=null
    }
    return count
  })
  assert.equal(placements,116*3*4)
}finally{await browser.close()}
