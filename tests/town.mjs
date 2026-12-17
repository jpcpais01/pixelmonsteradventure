import {xiaomi17} from './xiaomi17.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const desktop=process.env.DESKTOP==='1'
  const viewport=desktop?{width:1440,height:900}:xiaomi17.viewport
  const page=await browser.newPage(desktop?{viewport}:xiaomi17)
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {storefronts}=await import('/src/town.ts')
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    document.querySelector('#launch').remove()
    g.save.created=true;g.choose();g.save.wins=1
    window.town={g,r,ui,storefronts}
    document.querySelector('#toast').className=''
    await document.fonts.ready
  })
  const shot=async name=>{
    if(shots)await page.screenshot({path:shots+'/'+name+'.png'})
  }
  const w=viewport.width
  for(const [x,y] of [[0,0],[-353,28],[-339,153]]){
    const signs=await page.evaluate(([x,y])=>{
      const {g,r,ui}=town
      Object.assign(g.hero,{x,y})
      g.resetPet()
      r.resize();r.paint(.04);ui.draw()
      const visible=[...document.querySelectorAll('.shopSign:not([hidden])')]
      return visible.map((b,i)=>{
        const a=b.getBoundingClientRect()
        if(a.height>(innerWidth<=680?15:21))throw Error('Oversized town label '+b.textContent)
        if(parseFloat(getComputedStyle(b,'::before').height)<40)throw Error('Small tap area '+b.textContent)
        for(const other of visible.slice(i+1)){
          const t=other.getBoundingClientRect()
          if(a.left<t.right&&a.right>t.left&&a.top<t.bottom&&a.bottom>t.top)throw Error('Overlapping signs '+b.textContent+' / '+other.textContent)
        }
        return [b.textContent,!!document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)?.closest('.shopSign')]
      })
    },[x,y])
    console.log(w,x,y,signs)
    if(x===0)assert.deepEqual(signs.filter(s=>s[1]).map(s=>s[0]),['Willow Market','Magic Market','Star Gate','Willow Inn'])
    await shot('Town' +w+'_'+x+'_'+y)
  }
  const visited=await page.evaluate(()=>{
    const {g,ui,storefronts}=town
    return storefronts.map((door,i)=>{
      Object.assign(g.hero,{x:0,y:0});g.resetPet()
      if(!g.world.walkable(door.x,door.y))throw Error('Blocked entrance '+door.name)
      ui.action('visit'+i)
      for(let j=0;j<1200&&!g.pane;j++)g.update(1/60)
      if(g.pane!==door.panel)throw Error('Failed to reach '+door.name+' '+g.pane)
      ui.close()
      return door.panel
    })
  })
  assert.deepEqual(visited,['shop','magic','starGate','inn','arena','guild','journal'])
  assert.deepEqual(errors,[])
  console.log('Walked to each shop and utility from spawn',visited)
}finally{await browser.close()}
