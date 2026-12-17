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
  assert.equal(result.sites,132+10+4+5) // wild homes, compasses, lodges, arena and keepers
  assert.ok(result.times.every(t=>t>28&&t<55))
  assert.equal(result.coins,660)
  assert.equal(result.survey,1023)
  assert.equal(result.habitats,8)
  assert.ok(result.blends>12000)
}finally{await browser.close()}
